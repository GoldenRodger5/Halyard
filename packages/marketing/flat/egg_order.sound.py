"""The voices, every sound and a little accordion for egg_order. The music stops dead when the cook speaks.

    ../scene3d/.venv/bin/python egg_order.sound.py VOICE_DIR OUT_DIR TRACK.mp3      also writes egg_order.timing.js
"""
import json
import os
import subprocess
import sys

import numpy as np
import soundfile as sf

HERE, SR = os.path.dirname(os.path.abspath(__file__)), 48000
voices, out, track = sys.argv[1:4]
subprocess.run([sys.executable, os.path.join(HERE, '..', 'toycast', 'sound.py'), '../flat/egg_order', voices, out, '6.3'], check=True)
T = json.load(open(os.path.join(out, 'T.json')))
with open(os.path.join(HERE, 'egg_order.timing.js'), 'w') as f:
    f.write('window.TIMING = ' + json.dumps(dict(end=T['T'], lines=T['lines'], fx=T['fx'])) + ';\n')
mix, L = sf.read(os.path.join(out, 'raw.wav'))[0], T['lines']
after = lambda i: L[i]['at'] + L[i]['dur']  # noqa: E731
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', track, '-ac', '1', '-ar', str(SR), os.path.join(out, 'track.wav')], check=True)
x = sf.read(os.path.join(out, 'track.wav'))[0]
x = x / np.sqrt((x ** 2).mean()) * 0.115


def play(a, b, db, start=0.0, fade_in=0.05, fade_out=0.03):
    m = x[int(start * SR):][:int((b - a) * SR)].copy()
    i, o = int(fade_in * SR), int(fade_out * SR)
    m[:i] *= np.linspace(0, 1, i)
    m[-o:] *= np.linspace(1, 0, o)
    k = int(a * SR)
    said = np.convolve(np.abs(mix[k:k + len(m)])[::480], np.ones(25) / 25, 'same')  # a step back while somebody speaks
    duck = 1 - 0.45 * np.clip(np.interp(np.arange(len(m)), np.arange(len(said)) * 480, said) / 0.03, 0, 1)
    mix[k:k + len(m)] += m * duck * 10 ** (db / 20)


play(L[2]['at'] + 0.2, L[9]['at'] - 0.62, -12)            # her list
play(after(14) + 1.5, T['T'], -7, 0.0, 0.02, 0.9)         # the card
real = sf.read(os.path.join(HERE, '..', 'scene3d', 'real', 'fx', 'swish.wav'))[0]
k = int((after(14) + 1.5) * SR)
real = (real if real.ndim == 1 else real.mean(1))[:len(mix) - k]
mix[k:k + len(real)] += real / np.abs(real).max() * 0.10
sf.write(os.path.join(out, 'raw.wav'), np.clip(mix, -1, 1), SR)
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', os.path.join(out, 'raw.wav'), '-af', 'acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120,loudnorm=I=-14:TP=-1.5:LRA=9', '-ar', str(SR), '-ac', '2', os.path.join(out, 'mix.wav')], check=True)
