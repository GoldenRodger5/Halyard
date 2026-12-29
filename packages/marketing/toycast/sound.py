"""When every word is said, and everything that is heard, for a toy-cast story.

    ../scene3d/.venv/bin/python sound.py thin_walls VOICE_DIR OUT_DIR

Reads NAME.lines.json and the recordings perform.py made. Writes OUT_DIR/T.json for shoot.mjs and
OUT_DIR/mix.wav. Beside what perform.py reads, a line may have

    "gap"      silence before it, in seconds
    "through"  "wall": heard from the next room, "speaker": out of an intercom or a phone
    "room"     a recording from scene3d/real/fx that hums under this line, very low
    "fx"       [{"name": "clap", "word": 6, "plus": 0.4, "db": -4}]: a recording from scene3d/real/fx,
               `plus` seconds after that word starts (no word: after the line starts). The film finds the times in T.fx
"""
import difflib
import json
import os
import re
import subprocess
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
REAL = os.path.join(HERE, '..', 'scene3d', 'real', 'fx')
SR = 48000
name, voices, out = sys.argv[1:4]
tail = sys.argv[4] if len(sys.argv) > 4 else str(json.load(open(os.path.join(HERE, name + '.lines.json')))[-1].get('tail', 2.4))  # seconds after the last word
os.makedirs(out, exist_ok=True)
subprocess.run([sys.executable, os.path.join(HERE, '..', 'flat', 'timing.py'), '../toycast/' + name, voices, '--tail', tail], check=True)
made = os.path.join(HERE, name + '.timing.js')
timing = json.loads(open(made).read().split('=', 1)[1].rstrip().rstrip(';'))
os.remove(made)
if os.path.exists(os.path.join(voices, 'heard.json')):  # made by hear.py. timing.py only shares a line out by letters
    heard, bare = json.load(open(os.path.join(voices, 'heard.json'))), lambda w: re.sub(r'\W', '', w.lower())
    for i, l in enumerate(timing['lines']):
        h, w = heard.get(f'{i:02d}', []), l['words']
        known = {0: 0.0}
        for a, b, n in difflib.SequenceMatcher(None, [bare(q['text']) for q in w], [bare(q) for q, _ in h]).get_matching_blocks():
            known.update({a + k: h[b + k][1] for k in range(n) if a + k})
        known[len(w)] = l['dur']
        for k, q in enumerate(w):
            q['at'] = round(l['at'] + float(np.interp(k, sorted(known), [known[j] for j in sorted(known)])), 3)
lines, T = json.load(open(os.path.join(HERE, name + '.lines.json'))), timing['end']
mix, fx = np.zeros(int(T * SR)), {}


def put(t, x, db=0.0):
    k = max(0, int(t * SR))
    n = min(len(x), len(mix) - k)
    if n > 0:
        mix[k:k + n] += x[:n] * 10 ** (db / 20)


def real(which):
    x, sr = sf.read(os.path.join(REAL, which + '.wav'))
    x = x if x.ndim == 1 else x.mean(1)
    if sr != SR:
        x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x)
    return x / np.abs(x).max() * 0.5


def next_room(x):
    """Plaster takes the top off, and the empty kitchen gives a little back."""
    x = np.r_[x, np.zeros(SR // 2)]
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-3
    y = np.fft.irfft(np.fft.rfft(x) / np.sqrt((1 + (f / 1500) ** 6) * (1 + (170 / f) ** 4)), len(x))
    for d, g in ((0.019, 0.42), (0.037, 0.30), (0.061, 0.20), (0.093, 0.12), (0.131, 0.07)):
        k = int(d * SR)
        y[k:] += g * y[:-k]
    return y


def small_speaker(x):
    """An intercom: nothing low, nothing high, a little rough."""
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-3
    y = np.fft.irfft(np.fft.rfft(x) / np.sqrt((1 + (f / 3200) ** 8) * (1 + (480 / f) ** 6)), len(x))
    return np.tanh(3 * y / (np.abs(y).max() + 1e-9))


def lip_shape(x):
    """0.6 for an oo, 1 for plain, 1.3 for an ee, 24 times a second: how much of the voice sits high (1.6 to 3.2 kHz) against low."""
    n, f = SR // 24, np.fft.rfftfreq(4096, 1 / SR)
    hi, lo, out = (f > 1600) & (f < 3200), (f > 250) & (f < 1000), []
    for k in range(0, len(x), n):
        p = np.abs(np.fft.rfft(x[max(0, k - n // 2):k + n * 3 // 2] * 1.0, 4096)) ** 2
        out.append(np.log10((p[hi].sum() + 1e-9) / (p[lo].sum() + 1e-9)) if p.sum() > 1e-3 else np.nan)
    out = np.array(out)
    if np.isnan(out).all():
        return [1.0] * len(out)
    a, b = np.nanpercentile(out, [10, 90])
    out = np.where(np.isnan(out), 1.0, 0.62 + 0.68 * np.clip((out - a) / max(b - a, 0.2), 0, 1))
    return [round(float(v), 2) for v in np.convolve(np.pad(out, 1, 'edge'), [0.25, 0.5, 0.25], 'valid')]


for i, (n, l) in enumerate(zip(lines, timing['lines'])):
    x, _ = sf.read(os.path.join(voices, f'{i:02d}.wav'))
    l['shape'] = lip_shape(x if x.ndim == 1 else x.mean(1))
    if n.get('through') == 'wall':
        x = next_room(x)
    elif n.get('through') == 'speaker':
        x = small_speaker(x)
    loud = np.abs(x) > 0.02
    put(l['at'], x * 0.115 / (np.sqrt((x[loud] ** 2).mean()) + 1e-9), n.get('db', 0))
    for f in n.get('fx', []):
        t = (l['words'][f['word']]['at'] if 'word' in f else l['at']) + f.get('plus', 0)
        put(t, real(f['name']), f.get('db', 0))
        fx.setdefault(f['name'], []).append(round(t, 3))


def under(a, b, bed, db, ramp=0.35):
    """A bed of sound from a to b that slides in and out, over half a ramp on either side."""
    a, b, k = max(0, a - ramp / 2), min(T, b + ramp / 2), int(ramp * SR)
    x = np.tile(bed, 1 + int(b * SR) // len(bed))[int(a * SR):int(b * SR)].copy()
    k = min(k, len(x) // 2)
    x[:k] *= np.sin(np.linspace(0, np.pi / 2, k))
    x[-k:] *= np.cos(np.linspace(0, np.pi / 2, k))
    put(a, x, db)


# One room under neighbouring lines, not one a line: it must never stop between two words
i = 0
while i < len(lines):
    j = i
    while j + 1 < len(lines) and lines[j + 1].get('room') == lines[i].get('room'):
        j += 1
    if lines[i].get('room'):
        under(max(0, timing['lines'][i]['at'] - lines[i].get('gap', 0)), timing['lines'][j + 1]['at'] - lines[j + 1].get('gap', 0) if j + 1 < len(lines) else T, real(lines[i]['room']), -30)
    i = j + 1
# And the air of a quiet room under the whole film. Without it every pause is a hole, and the voice seems to cut out
air = np.fft.rfft(np.random.default_rng(1).standard_normal(SR * 20))
f = np.fft.rfftfreq(SR * 20, 1 / SR) + 1e-3
air = np.fft.irfft(air / np.sqrt((1 + (60 / f) ** 4) * (1 + f / 250) * (1 + (f / 5000) ** 4)), SR * 20)
under(0, T, air / np.sqrt((air ** 2).mean()), -56)
sf.write(os.path.join(out, 'raw.wav'), np.clip(mix, -1, 1), SR)
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', os.path.join(out, 'raw.wav'), '-af', 'acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120,loudnorm=I=-14:TP=-1.5:LRA=9', '-ar', str(SR), '-ac', '2', os.path.join(out, 'mix.wav')], check=True)
json.dump(dict(T=T, lines=timing['lines'], fx=fx), open(os.path.join(out, 'T.json'), 'w'))
print(f'{T:.1f} s, sounds: ' + ', '.join(f'{k} {v}' for k, v in fx.items()))
