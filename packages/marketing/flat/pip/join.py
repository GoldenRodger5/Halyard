"""Put the words on 3D frames drawn twelve times a second, and join them to the sound at 24.

    python join.py FRAMES TIMING.json SOUND.wav OUT.mp4 comic|clay
"""
import glob
import json
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

frames, timing, sound, out, style = sys.argv[1:6]
FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'scene3d', 'fonts', 'lilita-one.ttf')
caps = json.load(open(timing))['caps']
pipe = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '1080x1920', '-r', '24', '-i', '-', '-i', sound,
                         '-c:v', 'libx264', '-crf', '18', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', out], stdin=subprocess.PIPE)
for path in sorted(glob.glob(os.path.join(frames, '*.jpg'))):
    first = int(os.path.basename(path)[:5])
    base = Image.open(path).convert('RGB').resize((1080, 1920), Image.LANCZOS)
    for f in (first, first + 1):  # each picture is held for two
        im, t = base.copy(), f / 24
        words = next((c[2] for c in caps if c[0] <= t < c[1]), None)
        if words:
            d, text, size = ImageDraw.Draw(im), ' '.join(words), 104
            if style == 'comic':
                text, size = text.upper(), 88
            font = ImageFont.truetype(FONT, size)
            while font.getlength(text) > 900:
                size -= 4
                font = ImageFont.truetype(FONT, size)
            if style == 'comic':  # a narrator's box, taped on
                w = font.getlength(text) / 2 + 38
                d.rectangle((540 - w + 10, 1420, 540 + w + 10, 1560), fill=(22, 10, 40))
                d.rectangle((540 - w, 1408, 540 + w, 1548), fill=(255, 232, 70), outline=(22, 10, 40), width=8)
                d.text((540, 1478), text, font=font, anchor='mm', fill=(22, 10, 40))
            else:
                d.text((540, 1490), text, font=font, anchor='mm', fill=(255, 248, 230), stroke_width=12, stroke_fill=(52, 22, 40))
        pipe.stdin.write(im.tobytes())
pipe.stdin.close()
sys.exit(pipe.wait())
