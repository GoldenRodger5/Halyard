"""Clay or felt frames and their sound into a film. Each picture is held, never blended.

    python join.py FRAMES sound.wav out.mp4 [--rate 12] [--patches butter_felt.timing.js]

Clay says its words in clay, inside the scene. Felt has them sewn on here: `--patches`.
"""
import argparse
import glob
import json
import os
import re
import subprocess
import tempfile

from PIL import Image, ImageDraw, ImageFont

a = argparse.ArgumentParser()
a.add_argument('frames')
a.add_argument('sound')
a.add_argument('out')
a.add_argument('--rate', type=int, default=12)
a.add_argument('--patches')
a.add_argument('--rich', type=float, default=1.0, help='colour, 1 leaves it alone')
o = a.parse_args()
n = len(glob.glob(os.path.join(o.frames, '*.jpg')))
assert os.path.exists(os.path.join(o.frames, f'{n - 1:05d}.jpg')), 'a picture is missing'
frames = o.frames
if o.patches:
    keep = tempfile.TemporaryDirectory()
    frames = keep.name
    lines = json.loads(open(o.patches).read().split('=', 1)[1].strip().rstrip(';'))['lines']
    font = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'scene3d', 'fonts', 'lilita-one.ttf')
    fonts = {False: ImageFont.truetype(font, 84), True: ImageFont.truetype(font, 118)}
    loud = lambda w: bool(re.search('[A-Z]{4,}', w))  # noqa: E731

    def patch(word):
        """One word on a scrap of felt, sewn round the edge."""
        big = loud(word)
        x0, _, x1, _ = fonts[big].getbbox(word)
        w, h = x1 - x0 + 56, 168 if big else 124
        im = Image.new('RGBA', (w + 16, h + 20))
        d = ImageDraw.Draw(im)
        cloth, thread, ink = ((196, 52, 38), (255, 226, 170), (255, 244, 220)) if big else ((250, 240, 216), (196, 72, 52), (58, 34, 30))
        d.rounded_rectangle((8, 14, w + 6, h + 14), 26, fill=(0, 0, 0, 90))
        d.rounded_rectangle((4, 4, w + 2, h + 4), 26, fill=cloth)
        for k in range(28, w - 30, 24):
            for y in (14, h - 7):
                d.line((k, y, k + 13, y), fill=thread, width=5)
        for k in range(30, h - 28, 24):
            for x in (14, w - 9):
                d.line((x, k, x, k + 13), fill=thread, width=5)
        d.text((4 + w / 2, 4 + h / 2), word, font=fonts[big], fill=ink, anchor='mm')
        return im.rotate((sum(map(ord, word)) % 7 - 3) * 0.7, expand=True, resample=Image.BICUBIC)

    for i in range(n):
        t = i / o.rate
        im = Image.open(os.path.join(o.frames, f'{i:05d}.jpg')).convert('RGB').resize((1080, 1920), Image.LANCZOS)
        for k, line in enumerate(lines):
            until = min(line['at'] + line['dur'] + 0.35, lines[k + 1]['at'] - 0.12 if k + 1 < len(lines) else 1e9)
            if not line['at'] - 0.05 <= t < until:
                continue
            rows = [[]]
            for w in line['words']:
                p = patch(w['text'])
                if rows[-1] and sum(q.width for q, _ in rows[-1]) + p.width > 900:
                    rows.append([])
                rows[-1].append((p, w['at']))
            y = 1330
            for row in rows:
                x, tall = 500 - sum(q.width for q, _ in row) // 2, max(q.height for q, _ in row)
                for p, at in row:
                    if t >= at - 0.05:
                        im.paste(p, (x, y + (tall - p.height) // 2), p)
                    x += p.width
                y += tall - 8
        im.save(os.path.join(frames, f'{i:05d}.jpg'), quality=95)
said = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', o.sound, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, check=True).stderr
gain = -14 - float(re.findall(r'I:\s+(-?[\d.]+) LUFS', said)[-1])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(o.rate), '-i', os.path.join(frames, '%05d.jpg'), '-i', o.sound,
                '-vf', 'scale=1080:1920:flags=lanczos,unsharp=5:5:0.5,fps=30,format=yuv420p' if o.rich == 1 else f'scale=1080:1920:flags=lanczos,unsharp=5:5:0.5,eq=saturation={o.rich}:contrast=1.04,fps=30,format=yuv420p', '-af', f'volume={gain:.2f}dB,alimiter=limit=0.84:attack=3:release=60:level=0',
                '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-c:v', 'libx264', '-crf', '17', '-preset', 'fast', '-t', str(n / o.rate), '-movflags', '+faststart', o.out], check=True)
