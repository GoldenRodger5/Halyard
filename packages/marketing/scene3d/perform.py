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
import torch.nn.functional as F
from chatterbox.models.t3.modules.cond_enc import T3Cond
from chatterbox.tts import ChatterboxTTS, punc_norm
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


def quicker(model):
    """The same voice in less time. The two big networks run in the half precision this processor multiplies in hardware, where it has it."""
    if not (torch.backends.cpu.get_cpu_capability().startswith('AVX512') and torch.amp.is_autocast_available('cpu') and 'amx_bf16' in open('/proc/cpuinfo').read() if os.path.exists('/proc/cpuinfo') else False):
        return
    half = lambda v: v.to(torch.bfloat16) if torch.is_tensor(v) and v.is_floating_point() else v
    net = model.s3gen.flow.decoder.estimator.to(torch.bfloat16)
    was = net.forward
    net.forward = lambda *a, **k: was(*map(half, a), **{n: half(v) for n, v in k.items()}).float()
    model.t3.tfmr.to(torch.bfloat16)


@torch.inference_mode()
def takes(model, text, heat, weight, seeds, limit=1000):
    """Several takes of a line side by side: reading the network from memory is what takes the time, and that is done once for all of them. Same model, same settings as model.generate."""
    t3, n = model.t3, len(seeds)
    if heat != model.conds.t3.emotion_adv[0, 0, 0]:
        c = model.conds.t3
        model.conds.t3 = T3Cond(speaker_emb=c.speaker_emb, cond_prompt_speech_tokens=c.cond_prompt_speech_tokens, emotion_adv=heat * torch.ones(1, 1, 1)).to(device='cpu')
    ids = model.tokenizer.text_to_tokens(punc_norm(text)).repeat(2, 1)
    ids = F.pad(F.pad(ids, (1, 0), value=t3.hp.start_text_token), (0, 1), value=t3.hp.stop_text_token).long()
    start = torch.full((2, 1), t3.hp.start_speech_token, dtype=torch.long)
    x, _ = t3.prepare_input_embeds(t3_cond=model.conds.t3, text_tokens=ids, speech_tokens=start, cfg_weight=weight)
    x = torch.cat([x, (t3.speech_emb(start[:1]) + t3.speech_pos_emb.get_fixed_embedding(0)).expand(2, -1, -1)], 1).repeat_interleave(n, 0)
    dice, said, done, past = [torch.Generator().manual_seed(s) for s in seeds], [[t3.hp.start_speech_token] for _ in seeds], [False] * n, None
    for i in range(limit):
        o = t3.tfmr(inputs_embeds=x.to(t3.tfmr.dtype), past_key_values=past, use_cache=True)
        past, y = o.past_key_values, t3.speech_head(o.last_hidden_state[:, -1].to(t3.speech_head.weight.dtype)).float()
        y = y[:n] + weight * (y[:n] - y[n:])
        for k in range(n):
            if done[k]:
                said[k].append(t3.hp.stop_speech_token)
                continue
            q, seen = y[k], torch.tensor(sorted(set(said[k])))
            q[seen] = torch.where(q[seen] < 0, q[seen] * 1.2, q[seen] / 1.2)
            p = torch.softmax(q / 0.8, -1)
            p = torch.where(p < 0.05 * p.max(), 0, p)
            said[k].append(int(torch.multinomial(p / p.sum(), 1, generator=dice[k])))
            done[k] = said[k][-1] == t3.hp.stop_speech_token
        if all(done):
            break
        x = (t3.speech_emb(torch.tensor([[v[-1]] for v in said])) + t3.speech_pos_emb.get_fixed_embedding(i + 1)).repeat(2, 1, 1)
    for v in said:
        v = torch.tensor([q for q in v[1:] if q < 6561])
        yield model.s3gen.inference(speech_tokens=v, ref_dict=model.conds.gen)[0].squeeze(0).numpy()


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
    quicker(model)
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
        weight = max(0.25, 0.6 - 0.3 * heat)
        many = (x for b in range(3) for x in takes(model, n['say'], heat, weight, [100 * i + b * o.takes + k + 1 for k in range(o.takes)]))
        for k, x in enumerate(many):  # more tries, only for a line it keeps mumbling
            x = model.watermarker.apply_watermark(x, sample_rate=model.sr)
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
