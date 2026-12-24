"""Act a script with Chatterbox (MIT, Resemble AI): free, local, CPU is enough.

    python perform.py quick_01 VOICE_DIR [--only 3,7] [--takes 4]

`voice.py` reads a line clearly. This one acts it: anger comes out higher and
louder, a sulk comes out low. Use it for characters, `voice.py` for narrators.

quick_01.lines.json is a list, one entry a line:

    {"who": "gus", "say": "Do WHAT to me?!", "heat": 1.0, "wpm": 230, "db": 4}

    heat   0.3 flat, 0.5 ordinary, 0.8 worked up, 1.1 shouting. Above 1.2 it loses words
    wpm    words a minute to aim for: 250 panic or argument, 200 talk, 120 drama
    db     loudness against an ordinary line: +4 a shout, -4 muttered
    semis  whole line moved up or down, in semitones
    then   true: said in one breath with the next line of the same speaker, and cut
           apart at the pause. A sentence recorded in two halves has no rhythm

Each line is recorded several times. A speech recogniser throws out the takes
with wrong words, and the liveliest of the rest is kept. It cannot say whether
a take is funny; a person has to hear it.

Who sounds like what is in voices/cast.json, and voices/<who>.wav is ten seconds
of that voice. Those were made with Kokoro (Apache 2.0), so no real person is
copied. Setup is in docs/PIP_VOICES.md.
"""
import argparse
import difflib
import json
import os
import re
import subprocess

import librosa
import numpy as np
import soundfile as sf
import torch
from chatterbox.tts import ChatterboxTTS
from faster_whisper import WhisperModel

HERE = os.path.dirname(os.path.abspath(__file__))
RATE = 48000
NUMBERS = {'1': 'one', '3': 'three', '5': 'five', '12': 'twelve', '335': 'three thirty five', '365': 'three sixty five', '4': 'four', '4-5': 'four to five', '1st': 'first'}


ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split()


def spoken(n):
    """40 -> forty: the checker writes digits where the actor said words"""
    return ONES[n] if n < 20 else ' '.join([TENS[n // 10 - 2]] + ([ONES[n % 10]] if n % 10 else [])) if n < 100 else str(n)


def plain(s):
    words = [w.strip('.,!?') for w in s.lower().replace('-', ' ').split()]
    s = ' '.join(NUMBERS.get(w) or (spoken(int(w)) if w.isdecimal() else w) for w in words)
    return re.sub(r"[^a-z ]", '', s).split()


def trimmed(x, sr):
    """Without the silence around it, or the breath Chatterbox likes to end on."""
    e = librosa.feature.rms(y=x, frame_length=1024, hop_length=256)[0]
    on = np.flatnonzero(e > e.max() * 0.05)
    a, b = max(0, on[0] * 256 - int(0.02 * sr)), min(len(x), on[-1] * 256 + int(0.06 * sr))
    return x[a:b]


def paced(x, sr, seconds, least=0.11, most=0.45):
    """Take time out of the pauses inside a line, or give them more. Never touch the words: stretched speech sounds like a tape."""
    hop = sr // 100
    e = np.array([np.sqrt((x[i:i + hop] ** 2).mean()) for i in range(0, len(x) - hop, hop)])
    quiet, spare, i = e < e.max() * 0.03, [], 0
    while i < len(quiet):
        j = i
        while j < len(quiet) and quiet[j]:
            j += 1
        if (j - i) * 0.01 > least:
            spare.append((i * hop, j * hop, (j - i) * 0.01 - least))
        i = j + 1
    if len(x) / sr < seconds and spare:  # a slow line is one that waits, not one that drags
        add = min(most, (seconds - len(x) / sr) / len(spare))
        for a, b, _ in reversed(spare):
            x = np.r_[x[:(a + b) // 2], np.zeros(int(add * sr)), x[(a + b) // 2:]]
        return x
    much = min(1, max(0, len(x) / sr - seconds) / (sum(s for *_, s in spare) + 1e-9))
    fade = int(0.004 * sr)
    for a, b, s in reversed(spare):
        cut, mid = int(s * much * sr), (a + b) // 2
        if cut > fade * 2:
            left, right = x[:mid - cut // 2].copy(), x[mid - cut // 2 + cut:].copy()
            left[-fade:] *= np.linspace(1, 0, fade)
            right[:fade] *= np.linspace(0, 1, fade)
            x = np.r_[left, right]
    return x


def halves(x, sr):
    """Two sentences said in one breath, cut in the middle of the longest pause between them."""
    hop = sr // 100
    e = np.array([np.sqrt((x[i:i + hop] ** 2).mean()) for i in range(0, len(x) - hop, hop)])
    quiet, best, i = e < e.max() * 0.05, (0, len(e) // 2), 0
    while i < len(quiet):
        j = i
        while j < len(quiet) and quiet[j]:
            j += 1
        best, i = max(best, (j - i, (i + j) // 2)), j + 1
    return trimmed(x[:best[1] * hop], sr), trimmed(x[best[1] * hop:], sr)


def spread(x, sr):
    f = librosa.yin(x, fmin=70, fmax=800, sr=sr)
    e = librosa.feature.rms(y=x)[0][: len(f)]
    f = f[: len(e)][e > e.max() * 0.2]
    s = 12 * np.log2(f / np.median(f))
    return float(np.percentile(s, 85) - np.percentile(s, 15))


def mouth(x):
    """Loudness, 24 values a second, which is what the lips follow."""
    n = RATE // 24
    e = np.array([np.sqrt((x[i:i + n] ** 2).mean()) for i in range(0, len(x), n)] + [0.0])
    return [round(float(v), 3) for v in np.clip(e / (np.percentile(e, 92) + 1e-9), 0, 1)]


def main():
    a = argparse.ArgumentParser()
    a.add_argument('episode')
    a.add_argument('out')
    a.add_argument('--only')
    a.add_argument('--takes', type=int, default=4)
    o = a.parse_args()
    lines = json.load(open(os.path.join(HERE, o.episode + '.lines.json')))
    os.makedirs(o.out, exist_ok=True)
    only = [int(v) for v in o.only.split(',')] if o.only else range(len(lines))
    model, ears = ChatterboxTTS.from_pretrained('cpu'), WhisperModel('small.en', device='cpu', compute_type='int8')
    model.DEC_COND_LEN = 5 * model.sr  # the decoder redraws the whole reference with every take: 5 s is enough voice, at half the wait
    known = {}  # who -> what the model has learned of that voice, so it listens to each one once
    only = [i for i in only if not (i and lines[i - 1].get('then'))]
    for i in only:
        n = dict(lines[i])
        if n.get('then'):
            n['say'] += ' ' + lines[i + 1]['say']
        want, best = plain(n['say']), None
        heat = n.get('heat', 0.6)
        if n['who'] not in known:
            model.prepare_conditionals(os.path.join(HERE, 'voices', n['who'] + '.wav'))
            known[n['who']] = model.conds
        model.conds = known[n['who']]
        for k in range(o.takes * 3):  # more tries, only for a line it keeps mumbling
            torch.manual_seed(100 * i + k + 1)
            x = model.generate(n['say'], exaggeration=heat, cfg_weight=max(0.25, 0.6 - 0.3 * heat))[0].numpy()
            x = trimmed(x, model.sr)
            tmp = os.path.join(o.out, 'take.wav')
            sf.write(tmp, np.r_[np.zeros(model.sr // 4), x, np.zeros(model.sr // 4)], model.sr)
            heard = plain(' '.join(s.text for s in ears.transcribe(tmp, beam_size=3)[0]))
            right = difflib.SequenceMatcher(None, ''.join(want), ''.join(heard)).ratio()
            x = x if n.get('then') else paced(x, model.sr, len(want) / n.get('wpm', 200) * 60)
            wpm = len(want) / (len(x) / model.sr) * 60
            hurry = n.get('wpm', 200) / wpm
            # Right words first, then a pace close to the one asked for, then ups and downs. Past 18 semitones it is a cracked voice
            score = 12 * right - 6 * abs(np.log2(hurry)) + 0.15 * min(lift := spread(x, model.sr), 14) - 0.3 * max(0, lift - 18)
            if best is None or score > best[0]:
                best = (score, right, wpm, hurry, x, ' '.join(heard))
            if k + 1 >= o.takes and best[1] > 0.88 and (0.7 < best[3] < 1.4 or len(want) < 4):
                break
        _, right, wpm, hurry, x, heard = best
        tempo, up = 1.0 if n.get('then') else float(np.clip(hurry, 0.95, 1.06)), 2 ** (n.get('semis', 0) / 12)
        for j, part in enumerate(halves(x, model.sr) if n.get('then') else (x,)):
            path = os.path.join(o.out, f'{i + j:02d}.wav')
            sf.write(tmp, part, model.sr)
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-af', f'rubberband=tempo={tempo}:pitch={up}:transients=crisp:formant=preserved,highpass=f=70', '-ar', str(RATE), '-ac', '1', path], check=True)
            x, _ = sf.read(path)
            x = trimmed(x, RATE)
            sf.write(path, x * 0.9 / np.abs(x).max(), RATE)
        print(f"{i:02d} {n['who']:7} {len(x) / RATE:5.2f}s  {len(want) / (len(x) / RATE) * 60:4.0f} wpm  tempo {tempo:.2f}  words {right:.2f}  range {spread(x, RATE):4.1f}  {heard}", flush=True)
    os.path.exists(tmp) and os.remove(tmp)
    lips = [mouth(sf.read(os.path.join(o.out, f'{i:02d}.wav'))[0]) for i in range(len(lines)) if os.path.exists(os.path.join(o.out, f'{i:02d}.wav'))]
    json.dump(lips, open(os.path.join(HERE, o.episode + '.mouth.json'), 'w'))


if __name__ == '__main__':
    main()
