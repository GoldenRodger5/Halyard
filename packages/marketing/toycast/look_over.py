"""What an eye misses in a finished film: specks, burnt or crushed pictures, and moments where nothing moves.

    python3 look_over.py FILM [--still 1.2]        prints one line for each find, with its second; needs numpy and ffmpeg

It only says where to look. A held face after the strange line is meant to be still.
"""
import json
import subprocess
import sys

import numpy as np

film, still = sys.argv[1], float(sys.argv[sys.argv.index('--still') + 1]) if '--still' in sys.argv else 1.2
info = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate', '-of', 'json', film], capture_output=True, check=True).stdout)['streams'][0]
w, h = 540, int(info['height'] * 540 / info['width'] / 2) * 2
fps = 12
raw = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', film, '-vf', f'fps={fps},scale={w}:{h}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], stdout=subprocess.PIPE)
last, quiet, found, n = None, 0, [], 0
tell = lambda what, t, much: found.append((what, t, much))
while len(b := raw.stdout.read(w * h)) == w * h:
    x, t = np.frombuffer(b, np.uint8).reshape(h, w).astype(np.int16), n / fps
    n += 1
    if n % 4 == 1:
        # A speck: one bright point with nothing bright on either side of it, up, down, left or right
        c = x[2:-2, 2:-2]
        ring = np.maximum.reduce([x[:-4, 2:-2], x[4:, 2:-2], x[2:-2, :-4], x[2:-2, 4:]])
        specks = int(((c > 215) & (c - ring > 70)).sum())
        if specks > 60:
            tell('specks', t, specks)
        burnt, crushed = float((x > 250).mean()), float((x < 6).mean())
        if burnt > 0.10:
            tell('burnt out', t, f'{burnt:.0%} of the picture')
        if crushed > 0.45:
            tell('all black', t, f'{crushed:.0%} of the picture')
    if last is not None:
        quiet = quiet + 1 if np.abs(x - last).mean() < 0.12 else 0
        if quiet == int(still * fps):
            tell('nothing moves', t - still, f'for {still} s or more')
    last = x
shown = {}
for what, t, much in found:  # one line for each run of the same thing
    if what in shown and t - shown[what] < 1.0:
        shown[what] = t
        continue
    shown[what] = t
    print(f'{t:6.1f} s  {what}: {much}')
print(f'{n / fps:.1f} s looked over, {len(found)} finds')
