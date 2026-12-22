"""Speak a script with a local voice, free and offline.

    python voice.py lines.json OUT --model kokoro.onnx --voices voices.bin [--voice af_heart] [--pitch 1.13]

lines.json is [["text", speed], ...], or ["text", speed, "voice", pitch] for a
line somebody else says. Files come out as OUT/00.wav, 01.wav ...,
48 kHz mono, which is what sound.py and `mk app-demo` read. A pitch above 1
makes the speaker smaller: read slowly, then raise it, so the words stay clear.

OUT/mouth.json is the loudness of each line, 24 values a second. Copy it beside
the episode as episode_NN.mouth.json and `kit.Mouths` moves the lips with it.
"""
import argparse
import json
import os
import subprocess

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

a = argparse.ArgumentParser()
a.add_argument('lines')
a.add_argument('out')
a.add_argument('--model', required=True)
a.add_argument('--voices', required=True)
a.add_argument('--voice', default='af_heart')
a.add_argument('--pitch', type=float, default=1.0)
a = a.parse_args()

mouths = []
speaker = Kokoro(a.model, a.voices)
os.makedirs(a.out, exist_ok=True)
for i, (text, speed, *who) in enumerate(json.load(open(a.lines))):
    voice, pitch = who or (a.voice, a.pitch)
    x, sr = speaker.create(text, voice=voice, speed=speed, lang='en-us' if voice[0] == 'a' else 'en-gb')
    loud = np.where(np.abs(x) > 0.01)[0]
    x = x[max(0, loud[0] - int(0.02 * sr)):loud[-1] + int(0.06 * sr)]
    raw = os.path.join(a.out, f'{i:02d}.raw.wav')
    out = os.path.join(a.out, f'{i:02d}.wav')
    sf.write(raw, x, sr)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', f'asetrate={sr}*{pitch},aresample=48000', '-ac', '1', out], check=True)
    os.remove(raw)
    y, rate = sf.read(out)  # how wide the mouth is, 24 times a second
    step = rate // 24
    loud = [float(np.sqrt((y[k:k + step] ** 2).mean())) for k in range(0, len(y), step)]
    mouths.append([round(min(1, v / (0.8 * max(loud))), 2) for v in loud])
    print(f'{i:02d}  {sf.info(out).duration:.2f} s  {text}')
json.dump(mouths, open(os.path.join(a.out, 'mouth.json'), 'w'))
