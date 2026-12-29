"""Act a script with free, local voices. CPU is enough.

Two engines. Whoever has voices/<who>.txt speaks through human.py (Qwen3-TTS), the
more human of the two: run this with .venv-human. Everybody else is Chatterbox
(MIT, Resemble AI): run it with .venv-acting. One film, one of them.

    python perform.py quick_01 VOICE_DIR [--only 3,7] [--takes 4]

`voice.py` reads a line clearly. This one acts it: anger comes out higher and
louder, a sulk comes out low. Use it for characters, `voice.py` for narrators.

quick_01.lines.json is a list, one entry a line:

    {"who": "gus", "say": "Do WHAT to me?!", "heat": 1.0, "wpm": 230, "db": 4}

    heat   0.3 flat, 0.5 ordinary, 0.8 worked up, 1.1 shouting. Above 1.2 it loses words
    wpm    words a minute to aim for: 250 panic or argument, 200 talk, 120 drama
    db     loudness against an ordinary line: +4 a shout, -4 muttered
    semis  whole line moved up or down, in semitones
    then   true: always in one breath with the next line of the same speaker
    alone  true: never in one breath with the line before it

Lines of one speaker that follow each other are said in one breath, up to 36
words, and cut apart afterwards at the pause between them. A voice that starts
again at every line sounds like a machine. A long `gap` starts a new breath.
Pauses are only ever made shorter, never longer, and nothing is stretched: until
December 29, 2026 this file filled pauses with dead silence to slow a line down,
and Isaac heard the voice "cut out". If a line should wait, give it a `gap`.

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
from faster_whisper import WhisperModel

HERE = os.path.dirname(os.path.abspath(__file__))
RATE = 48000
NUMBERS = {'1': 'one', '3': 'three', '5': 'five', '12': 'twelve', '335': 'three thirty five', '365': 'three sixty five', '4': 'four', '4-5': 'four to five', '1st': 'first'}


ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split()


def spoken(n):
    """40 -> forty: the checker writes digits where the actor said words"""
    return ONES[n] if n < 20 else ' '.join([TENS[n // 10 - 2]] + ([ONES[n % 10]] if n % 10 else [])) if n < 100 else ONES[n // 100] + ' hundred' + (' ' + spoken(n % 100) if n % 100 else '') if n < 1000 else str(n)


def plain(s):
    s = re.sub(r'\$(\d+)', lambda m: spoken(int(m[1])) + ' dollars', s)
    words = [w.strip('.,!?') for w in s.lower().replace('-', ' ').split()]
    s = ' '.join(NUMBERS.get(w) or (spoken(int(w)) if w.isdecimal() else w) for w in words)
    return re.sub(r"[^a-z ]", '', s).split()


def soft(x, sr, a=0.012, b=0.050):
    """A start and an end nobody hears."""
    x, a, b = x.copy(), min(len(x) // 3, int(a * sr)), min(len(x) // 3, int(b * sr))
    x[:a] *= 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, a))
    x[-b:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, b))
    return x


def trimmed(x, sr):
    """Without the silence around it. The last sound of a word is far quieter than its middle, so it gets room to die away."""
    e = librosa.feature.rms(y=x, frame_length=1024, hop_length=256)[0]
    on = np.flatnonzero(e > e.max() * 0.02)
    a, b = max(0, on[0] * 256 - int(0.03 * sr)), min(len(x), on[-1] * 256 + int(0.10 * sr))
    return soft(x[a:b], sr)


def pauses(x, sr, floor=0.03):
    """[(from, to)] in samples: where nobody speaks."""
    hop = sr // 100
    e = np.array([np.sqrt((x[i:i + hop] ** 2).mean()) for i in range(0, len(x) - hop, hop)])
    q = np.r_[0, (e < np.percentile(e, 95) * floor).astype(int), 0]
    return [(a * hop, b * hop) for a, b in zip(np.flatnonzero(np.diff(q) == 1), np.flatnonzero(np.diff(q) == -1))]


def settled(x, sr, most=0.30):
    """No pause inside a line longer than `most`. The middle of a longer one is taken out and what is left slides together."""
    fade = int(0.030 * sr)
    for a, b in reversed(pauses(x, sr)):
        out = (b - a) - int(most * sr)
        if out > 0 and a > 0 and b < len(x) - sr // 50:
            m = (a + b - out) // 2
            k = min(fade, m, len(x) - m - out)
            w = np.linspace(0, 1, k)
            x = np.r_[x[:m - k // 2], x[m - k // 2:m - k // 2 + k] * (1 - w) + x[m - k // 2 + out:m - k // 2 + out + k] * w, x[m - k // 2 + out + k:]]
    return x


def breaths(lines, only, words=36, wait=0.75):
    """Which lines are said together: [[0, 1], [2], [3, 4]]"""
    out = []
    for i, n in enumerate(lines):
        p, size = lines[i - 1] if i else {}, sum(len(lines[k]['say'].split()) for k in out[-1]) if out else 0
        same = i and p['who'] == n['who'] and p.get('semis', 0) == n.get('semis', 0) and not n.get('alone')
        if same and (p.get('then') or (n.get('gap', 0) <= wait and size + len(n['say'].split()) <= words)):
            out[-1].append(i)
        else:
            out.append([i])
    return [b for b in out if set(b) & set(only)]


def apart(x, sr, said, heard):
    """One breath, cut into its lines in the quietest spot between the last word of one and the first of the next. heard: [(word, from, to)] in seconds."""
    want = [(k, w) for k, s in enumerate(said) for w in plain(s)]
    got = [(w, a, b) for q, a, b in heard for w in plain(q)]
    at = {a + k: b + k for a, b, n in difflib.SequenceMatcher(None, [w for _, w in want], [w for w, *_ in got]).get_matching_blocks() for k in range(n)}
    cuts, hop = [0], sr // 200
    for k in range(1, len(said)):
        i = next(j for j, (q, _) in enumerate(want) if q == k)
        if i not in at or i - 1 not in at:
            return None  # not sure enough of the words on both sides: another take
        a, b = int((got[at[i - 1]][1] + got[at[i - 1]][2]) / 2 * sr), int((got[at[i]][1] + 0.08) * sr)
        e = np.convolve([np.sqrt((x[j:j + hop] ** 2).mean()) for j in range(a, max(a + hop * 2, b), hop)], np.ones(5) / 5, 'same')
        cuts.append(a + int(np.argmin(e)) * hop)
    return [x[a:b] for a, b in zip(cuts, cuts[1:] + [len(x)])]


def height(x, sr):
    """How high a voice sits, in semitones."""
    p, on, _ = librosa.pyin(x, fmin=70, fmax=900, sr=sr, frame_length=2048, hop_length=512)
    p = p[on]
    return 12 * np.log2(np.median(p)) if len(p) else 0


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


class Chatter:
    def __init__(self):
        from chatterbox.tts import ChatterboxTTS
        self.model, self.known = ChatterboxTTS.from_pretrained('cpu'), {}
        self.sr = self.model.sr
        quicker(self.model)

    def takes(self, who, text, seeds, heat):
        m = self.model
        if who not in self.known:
            m.prepare_conditionals(os.path.join(HERE, 'voices', who + '.wav'))
            self.known[who] = m.conds
        m.conds = self.known[who]
        for x in takes(m, text, heat, max(0.25, 0.6 - 0.3 * heat), seeds):
            yield m.watermarker.apply_watermark(x, sample_rate=m.sr)


@torch.inference_mode()
def takes(model, text, heat, weight, seeds, limit=1000):
    """Several takes of a line side by side: reading the network from memory is what takes the time, and that is done once for all of them. Same model, same settings as model.generate."""
    from chatterbox.models.t3.modules.cond_enc import T3Cond
    from chatterbox.tts import punc_norm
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
    human = {n['who']: os.path.exists(os.path.join(HERE, 'voices', n['who'] + '.txt')) for n in lines}
    if len(set(human.values())) > 1:
        raise SystemExit('one film, one engine, or they sound like two films. No voices/<who>.txt: ' + ', '.join(w for w, h in human.items() if not h))
    human = human[lines[0]['who']]
    if human:
        from human import Human
    model, ears = Human() if human else Chatter(), WhisperModel('small.en', device='cpu', compute_type='int8')
    tmp, usual = os.path.join(o.out, 'take.wav'), {}
    for w in {n['who'] for n in lines}:
        usual[w] = height(*librosa.load(os.path.join(HERE, 'voices', w + '.wav'), sr=24000))
    for group in breaths(lines, only):
        ns = [lines[i] for i in group]
        n, i, text = ns[0], group[0], ' '.join(q['say'] for q in ns)
        want, best = plain(text), None
        heat, wpm = np.mean([q.get('heat', 0.6) for q in ns]), len(want) / sum(len(plain(q['say'])) / q.get('wpm', 200) for q in ns)
        say = (lambda seeds: model.takes(n['who'], text, seeds)) if human else (lambda seeds: model.takes(n['who'], text, seeds, heat))
        many = (x for b in range(4) for x in say([100 * i + b * o.takes + k + 1 for k in range(o.takes)]))
        for k, x in enumerate(many):  # more tries, only for a breath it keeps mumbling
            x = settled(trimmed(x, model.sr), model.sr)
            sf.write(tmp, np.r_[np.zeros(model.sr // 4), x, np.zeros(model.sr // 4)], model.sr)
            heard = [(w.word, w.start - 0.25, w.end - 0.25) for s in ears.transcribe(tmp, beam_size=3, word_timestamps=True)[0] for w in s.words]
            parts = apart(x, model.sr, [q['say'] for q in ns], heard)
            text_heard = plain(' '.join(w for w, *_ in heard))
            right = difflib.SequenceMatcher(None, ''.join(want), ''.join(text_heard)).ratio()
            pace, lift = len(want) / (len(x) / model.sr) * 60, spread(x, model.sr)
            # Right words first, then a pace close to the one asked for, then ups and downs. Past 18 semitones it is a cracked voice
            # A take that sits well above or below the voice's own height sounds like somebody else
            off = max(0, abs(height(x, model.sr) - usual[n['who']]) - 1.5)
            score = 12 * right - 0.8 * off - 12 * abs(np.log2(wpm / pace)) + 0.3 * min(lift, 14) - 0.3 * max(0, lift - 18) - (0 if parts else 20)
            if best is None or score > best[0]:
                best = (score, right, pace, parts, text_heard, lift)
            if k + 1 >= o.takes and k % o.takes == o.takes - 1 and best[3] and best[1] > 0.93 and (0.75 < best[2] / wpm < 1.35 or len(want) < 4):
                break
        _, right, pace, parts, heard, lift = best
        if not parts:
            raise SystemExit(f'lines {group}: cannot find where one ends and the next begins. Give one of them "alone": true')
        up = 2 ** (n.get('semis', 0) / 12)
        for j, part in zip(group, parts):
            path = os.path.join(o.out, f'{j:02d}.wav')
            sf.write(tmp, trimmed(part, model.sr), model.sr, subtype='FLOAT')
            how = (f'rubberband=pitch={up}:transients=crisp:formant=preserved,' if up != 1 else '') + 'highpass=f=70'
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-af', how, '-ar', str(RATE), '-ac', '1', path], check=True)
            x, _ = sf.read(path)
            sf.write(path, x * 0.9 / np.abs(x).max(), RATE)
        print(f"{group[0]:02d}-{group[-1]:02d} {n['who']:7} {pace:4.0f} of {wpm:.0f} wpm  words {right:.2f}  range {lift:4.1f}  {' '.join(heard)}", flush=True)
    os.path.exists(tmp) and os.remove(tmp)
    lips = [mouth(sf.read(os.path.join(o.out, f'{i:02d}.wav'))[0]) for i in range(len(lines)) if os.path.exists(os.path.join(o.out, f'{i:02d}.wav'))]
    json.dump(lips, open(os.path.join(HERE, o.episode + '.mouth.json'), 'w'))


if __name__ == '__main__':
    main()
