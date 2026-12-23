"""The sound of "The Pan": acted voices, one finished song, real recordings, on a loop with no join.

    python sound.py VOICES out.wav

Everything is laid on a circle as long as the film, so a tail that runs past the end is heard at the start.
The song stops when time stops, and again when he thinks he is safe.
"""
import os
import re
import subprocess
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
REAL = os.path.join(HERE, '../scene3d/real')
SR, B, LEAD = 48000, 60 / 128, 0.25
T = 36 * B
N = round(T * SR)
rng = np.random.default_rng(3)


def load(path, extra=()):
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', path, *extra, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)


bus = {k: np.zeros((N, 2)) for k in ('voice', 'fx', 'music')}


def put(where, t, x, pan=0.0):
    a = (pan + 1) * np.pi / 4
    np.add.at(bus[where], (round((t + LEAD) * SR) + np.arange(len(x))) % N, x * [np.cos(a) * 1.414, np.sin(a) * 1.414])


def fx(t, name, db=0.0, pan=0.0, take=None):
    x = load(f'{REAL}/fx/{name}.wav')
    x = x[: int(take * SR)] if take else x
    x = x / np.abs(x).max() * 0.5 * 10 ** (db / 20)
    n = min(len(x) // 3, SR // 8)
    x[-n:] *= np.linspace(1, 0, n)[:, None]
    put('fx', t + 1 / 60, x, pan)  # a sound just after its picture feels right; before it feels wrong


voices, out = sys.argv[1:3]
said = [float(a) for a in re.findall(r"who: '\w+', at: ([\d.]+)", open(os.path.join(HERE, 'loop.js')).read())]
talk = np.zeros(N)
for i, t in enumerate(said):
    x, r = sf.read(f'{voices}/{i:02d}.wav')
    assert r == SR
    x = np.stack([x, x], 1) * (0.13 / np.sqrt((x[np.abs(x) > 0.02] ** 2).mean())) * [1.25, 0.95, 1.25, 1.0, 1.25, 1.0, 1.0][i]
    put('voice', t, x, [0, -0.35, 0, 0, 0, 0, -0.3][i])
    talk[(round((t + LEAD - 0.06) * SR) + np.arange(len(x) + SR // 8)) % N] = 1

# The Pan bites on every beat of the chase, and never twice the same
bites = ['pan-bite-1', 'pan-bite-3', 'pan-bite-2', 'pan-bite-3']
for b in [*range(0, 10), *range(33, 36)]:
    fx(b * B, bites[b % 4], (-9 if b % 2 else -6) - (5 if 6 <= b <= 9 else 0) + rng.uniform(-1, 1), 0.3 if 6 <= b <= 9 else 0.1)
fx(1.66, 'swish', -9); fx(2.40, 'swish', -10); fx(6 * B, 'bench-thud', -4); fx(1.98, 'wood-knock', -3, -0.2)
fx(10 * B, 'bench-thud', 0); fx(10 * B, 'lid-shut', -12, take=0.5); fx(10 * B + 0.03, 'swish', -8); fx(11 * B, 'toaster-spring', -4)
fx(14 * B, 'pan-big', 0); fx(14 * B, 'toaster-spring', 0); fx(14 * B + 0.05, 'big-swish', -3)
s = load(f'{REAL}/fx/pan-sizzle.wav')[: int(3.45 * SR)]
s = s / np.sqrt((s ** 2).mean()) * 0.012 * np.minimum(1, np.minimum(np.arange(len(s)) / SR / 0.5, (len(s) - np.arange(len(s))) / SR / 0.15))[:, None]
put('fx', 15 * B, s)
fx(22 * B, 'swish', -2); fx(23 * B, 'pan-big', -1, take=0.9); fx(23 * B + 0.02, 'toast-crunch', -5, take=0.4); fx(23 * B + 0.12, 'big-swish', -8)
fx(25 * B, 'bench-thud', 2); fx(25 * B, 'wood-knock', -5); fx(11.95, 'pan-drop', -9, 0.35, take=0.8)
fx(12.20, 'toast-crunch', -11, 0.35, take=0.85)
fx(13.62, 'crowd-gasp', -9, take=0.9)
fx(30 * B, 'swish', -2); fx(31 * B + 0.05, 'big-swish', -5); fx(31 * B, 'bench-thud', -5); fx(32 * B, 'pan-big', -1); fx(32 * B, 'bench-thud', 0)

song = load(f'{REAL}/music/roller-fever.mp3', ['-af', f'atempo={128 / 130:.6f}'])
start = (0.033 + 10 * 60 / 130) * 130 / 128  # two beats before the band comes in, so it comes in as the Pan lands


def play(a, b, frm, rise=0.004, fall=0.03):
    n = round((b - a) * SR)
    x = song[round(frm * SR): round(frm * SR) + n].copy() * (0.075 / 0.19)
    e = np.minimum(1, np.minimum(np.arange(n) / SR / rise, (n - np.arange(n)) / SR / fall))
    put('music', a, x * e[:, None])


play(30 * B, 36 * B + 15 * B, start)
play(22 * B, 25 * B, start + 28 * B)

w = np.hanning(SR // 8)
duck = 1 - 0.50 * np.convolve(np.r_[talk[-SR:], talk, talk[:SR]], w / w.sum(), 'same')[SR:-SR]
mix = bus['voice'] + bus['fx'] * (0.55 + 0.45 * duck[:, None]) + bus['music'] * duck[:, None]
for k, v in bus.items():
    print(k, 'peak', round(np.abs(v).max(), 2))
ring3 = np.concatenate([mix, mix, mix])
sf.write(out + '.tmp.wav', ring3.astype('float32'), SR, subtype='FLOAT')
meter = lambda f: float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
gain = -14 - meter(out + '.tmp.wav')
for _ in range(3):
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', out + '.tmp.wav', '-af', f'volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.82:attack=3:release=60:level=0:latency=1,aresample=48000', '-c:a', 'pcm_s24le', out + '.l.wav'], check=True)
    x = sf.read(out + '.l.wav')[0][N:2 * N]
    sf.write(out, x, SR, subtype='PCM_24')
    gain += -14 - meter(out)
print('loudness', meter(out), 'peak', round(20 * np.log10(np.abs(x).max()), 1), 'seconds', len(x) / SR)
os.remove(out + '.tmp.wav'); os.remove(out + '.l.wav')
