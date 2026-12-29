"""A drawn film in the bold cartoon, from the words to the finished file.

    python make.py onion star_01 OUT --stills 1,9,20     a sheet of pictures to look at first
    python make.py onion star_01 OUT                     the film, every check, and a packet for a fresh reviewer
    python make.py onion star_01 OUT --voices DIR        with lines that are recorded already
    python make.py onion star_01 OUT --draft [--stills]  before anything is recorded: a silent film, or pictures, timed by `wpm`

Run it with scene3d/.venv/bin/python. `onion` is the drawing (onion.js beside this
file) and `star_01` the scene3d episode that holds the words, the silences and the
sounds. Lines are acted once and kept in OUT/voice; delete one to act it again.
"""
import argparse
import atexit
import glob
import json
import math
import os
import re
import shutil
import subprocess
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
STUDIO = os.path.join(HERE, '..', '..', 'scene3d')
MODELS = os.environ.get('HALYARD_MODELS') or os.path.expanduser('~/.halyard-models')

a = argparse.ArgumentParser()
a.add_argument('drawing')
a.add_argument('episode')
a.add_argument('out')
a.add_argument('--voices', help='a folder of recorded lines: 00.wav, 01.wav ...')
a.add_argument('--stills', help='seconds, comma separated: draw only these')
a.add_argument('--draft', action='store_true', help='stand-ins for lines nobody has recorded, and no sound')
a.add_argument('--look', default='cartoon', help='cartoon, photo, anime, riso, or any look file beside this one')
a.add_argument('--show', default='pip', help='the card in scene3d/shows/')
o = a.parse_args()
out = os.path.abspath(o.out)
recorded = os.path.abspath(o.voices) if o.voices else os.path.join(out, 'voice')
voice = os.path.join(out, 'voice-draft') if o.draft else recorded
for d in (out, voice):
    os.makedirs(d, exist_ok=True)


def run(*cmd, ok=(0,), log=None):
    """`log` keeps a noisy program's stderr in a file. Whoever reads this pays for every line, so it is shown only when it matters."""
    with open(log or os.devnull, 'w') as f:
        code = subprocess.run([str(c) for c in cmd], cwd=STUDIO, stderr=f if log else None).returncode
    # A Python crash also ends with 1, the same as a check that failed
    if log and (code not in ok or 'Traceback (most recent call last)' in open(log).read()):
        print(open(log).read()[-3000:], file=sys.stderr)
        code = code if code not in ok else 'crash'
    if code not in ok:
        sys.exit(f'stopped: {os.path.basename(str(cmd[1]))} failed')
    return code


lines = json.load(open(os.path.join(STUDIO, o.episode + '.lines.json')))
if o.draft:
    for i, n in enumerate(lines):
        have, stand = os.path.join(recorded, f'{i:02d}.wav'), os.path.join(voice, f'{i:02d}.wav')
        if os.path.exists(have):
            shutil.copy(have, stand)
        else:  # a hum that opens and shuts, as long as the line should take
            t = np.arange(int(48000 * 60 * len(n['say'].split()) / n.get('wpm', 180))) / 48000
            sf.write(stand, 0.4 * np.sin(2 * np.pi * 200 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 4 * t)), 48000)
missing = [i for i in range(len(lines)) if not os.path.exists(os.path.join(voice, f'{i:02d}.wav'))]
if missing and o.voices:
    sys.exit(f'{voice} has no recording of lines {missing}')
if missing:
    acting = os.path.join(STUDIO, '.venv-acting', 'bin', 'python')
    if not os.path.exists(acting):
        sys.exit('no acting voices here yet: scene3d/setup.sh --acting')
    run(acting, 'perform.py', o.episode, voice, '--only', ','.join(map(str, missing)), log=os.path.join(out, 'acting.log'))

# The lips always come from the voices in use, by the same sum as perform.py
lips = []
for i in range(len(lines)):
    x, _ = sf.read(os.path.join(voice, f'{i:02d}.wav'))
    e = np.array([np.sqrt((x[j:j + 2000] ** 2).mean()) for j in range(0, len(x), 2000)] + [0.0])
    lips.append([round(float(v), 3) for v in np.clip(e / (np.percentile(e, 92) + 1e-9), 0, 1)])
mouth = os.path.join(STUDIO, o.episode + '.mouth.json')
if o.draft and os.path.exists(mouth):  # a hum must not leave its lips behind in a film that has voices
    atexit.register(lambda was=open(mouth).read(): open(mouth, 'w').write(was))
json.dump(lips, open(mouth, 'w'))

timing, sound, film = (os.path.join(out, n) for n in ('timing.json', 'sound.wav', 'film.mp4'))
frames = os.path.join(out, 'stills' if o.stills else 'frames')
shutil.rmtree(frames, ignore_errors=True)
run(sys.executable, os.path.join(HERE, 'timing.py'), o.episode, voice, timing)
hands = 1 if o.stills else max(1, min(4, (os.cpu_count() or 2) - 1))  # several browsers share the drawing
draw = ['node', os.path.join(HERE, 'shoot.mjs'), o.drawing, o.look, timing, frames, *(['--at', o.stills] if o.stills else [])]
if any([p.wait() for p in [subprocess.Popen(draw, env={**os.environ, 'PART': f'{k}/{hands}'}) for k in range(hands)]]):
    sys.exit('stopped: the drawing has a mistake, printed above')

if o.stills:
    from PIL import Image
    shots = [Image.open(p).resize((360, 640)) for p in sorted(glob.glob(os.path.join(frames, '*.jpg')))]
    sheet = Image.new('RGB', (min(6, len(shots)) * 366, math.ceil(len(shots) / 6) * 646), (20, 20, 24))
    for k, im in enumerate(shots):
        sheet.paste(im, (k % 6 * 366, k // 6 * 646))
    sheet.save(os.path.join(out, 'stills.jpg'), quality=90)
    sys.exit(print(os.path.join(out, 'stills.jpg')))

if o.draft:
    run('ffmpeg', '-v', 'error', '-y', '-framerate', 24, '-i', os.path.join(frames, '%05d.jpg'), '-c:v', 'libx264', '-crf', 23, '-preset', 'veryfast', '-pix_fmt', 'yuv420p', film)
    sys.exit(print(film, '(a silent draft)'))

run(sys.executable, 'sound.py', o.episode, voice, sound, '--music')
# One gain for the whole film, so a whisper stays a whisper, and a limiter for the shouts
heard = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', sound, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
gain = -14 - float(re.findall(r'I:\s+(-?[\d.]+) LUFS', heard)[-1])
run('ffmpeg', '-v', 'error', '-y', '-framerate', 24, '-i', os.path.join(frames, '%05d.jpg'), '-i', sound,
    '-af', f'volume={gain:.2f}dB,alimiter=limit=0.84:level=false', '-ar', 48000,
    '-c:v', 'libx264', '-crf', 18, '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', film)
# How loud each line lands in the finished mix, so nobody has to print a loudness meter to find a weak one
x, rate = sf.read(sound)
said = json.load(open(timing))['lines']
level = [x[int(n['at'] * rate):int((n['at'] + len(n['m']) / 24) * rate)] for n in said]
print('loudness by line, dB:', ', '.join(f"{i} {n['who']} {20 * np.log10(np.sqrt((v ** 2).mean()) + 1e-9) + gain:.0f}" for i, (n, v) in enumerate(zip(said, level))))
code = run(sys.executable, 'check_film.py', o.episode, voice, '--show', o.show, '--film', film, '--music', sound + '.music.wav',
           '--packet', os.path.join(out, 'packet'), '--ears', os.path.join(MODELS, 'sherpa-onnx-whisper-base.en'), ok=(0, 1), log=os.path.join(out, 'check.log'))
print(film)
sys.exit(code)
