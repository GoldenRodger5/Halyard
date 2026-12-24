"""Turn drawn 3D frames into printed comic panels: flat inks, dots in the shade, a black line where a shape ends.

    python render.py EPISODE IN --lines --width 720 --samples 3 --at ...
    python comic.py IN OUT --chop 4.875
"""
import argparse
import glob
import math
import os
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 1080, 1920
INK = np.array([22, 10, 40], np.float32)


def outline(path):
    """How much ink: thick where one thing ends in front of another, thin where a surface only turns."""
    im = Image.open(path).convert('RGB').resize((W, H), Image.BICUBIC)
    a = np.asarray(im, np.float32) / 255
    step = 3
    jump = lambda x: np.maximum(np.abs(np.roll(x, step, 0) - np.roll(x, -step, 0)), np.abs(np.roll(x, step, 1) - np.roll(x, -step, 1)))
    turn = jump(a[..., 0]) + jump(a[..., 1])
    deep = jump(a[..., 2])
    near = a[..., 2] < 0.60  # the cast and the table, not the wall behind them
    line = np.clip((turn - 0.30) * 5, 0, 1) * np.where(near, 1, 0.35)
    fat = Image.fromarray((np.clip((deep - 0.012) * 60, 0, 1) * near * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.4))
    thin = Image.fromarray((line * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.1))
    return np.clip(np.maximum(np.asarray(fat, np.float32), np.asarray(thin, np.float32)) / 255 * 1.5, 0, 1), a[..., 2]


def dots(size, angle):
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    c, s = math.cos(angle), math.sin(angle)
    u, v = (x * c + y * s) / size, (y * c - x * s) / size
    return np.sqrt((u - np.round(u)) ** 2 + (v - np.round(v)) ** 2)


def words(im, text, xy, size, fill, tilt, burst=False):
    f = ImageFont.truetype(os.path.join(HERE, 'fonts', 'lilita-one.ttf'), size)
    box = Image.new('RGBA', (1080, 900))
    d = ImageDraw.Draw(box)
    if burst:
        pts = [(540 + (500 if i % 2 else 330) * (0.85 + 0.3 * math.sin(i * 9.1) ** 2) * math.cos(i / 24 * math.tau), 450 + (330 if i % 2 else 205) * math.sin(i / 24 * math.tau)) for i in range(24)]
        d.polygon(pts, fill=(255, 226, 40, 255)), d.line(pts + pts[:2], fill=(22, 10, 40, 255), width=16, joint='curve')
    d.text((540 + 9, 450 + 11), text, font=f, anchor='mm', fill=(22, 10, 40), stroke_width=16, stroke_fill=(22, 10, 40))
    d.text((540, 450), text, font=f, anchor='mm', fill=fill, stroke_width=11, stroke_fill=(22, 10, 40))
    box = box.rotate(tilt, Image.BICUBIC)
    im.paste(box, (xy[0] - 540, xy[1] - 450), box)


def panel(job):
    src, out, chop = job
    f = int(os.path.basename(src)[:5])
    t = f / 24
    pic = Image.open(src).convert('RGB').resize((W, H), Image.LANCZOS).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(3))
    a = np.asarray(pic, np.float32) / 255
    ink, depth = outline(src[:-4] + '.lines.png')
    lum = a.max(-1)
    hue = a / (lum[..., None] + 1e-4)
    hue = np.clip(1 - (1 - hue) * 1.30, 0, 1)  # full inks
    # Three values only, and dots where the middle one turns to shade
    level = np.where(lum > 0.90, 1.0, np.where(lum > 0.52, 0.93, 0.60))
    r = dots(13, 0.42)
    shade = np.clip((0.74 - lum) / 0.42, 0, 1)
    level = np.where((lum > 0.40) & (lum < 0.74), np.where(r < 0.62 * np.sqrt(shade), 0.62, 0.97), level)
    x = hue * level[..., None] * 255
    # The wall is one flat color with big pale dots, so the cast stands off it
    back = depth > 0.60
    y = np.linspace(0, 1, H, dtype=np.float32)[:, None]
    wall = np.where((dots(30, 0.42) < 0.46 * np.clip(1.15 - 1.5 * y, 0, 1))[..., None], np.array([120, 235, 240], np.float32), np.array([0, 178, 205], np.float32))
    x = np.where(back[..., None], wall * (0.55 + 0.45 * np.clip(lum * 1.4, 0, 1))[..., None], x)
    # Cheap printing: the red plate sits a little off
    x[..., 0] = np.roll(x[..., 0], 5, 1)
    x = x * (1 - ink[..., None]) + INK * ink[..., None]
    # Water is printed last, over the black, or a small drop would be nothing but outline
    raw = np.asarray(Image.open(src).convert('RGB').resize((W, H), Image.LANCZOS), np.float32) / 255
    wet = np.clip((np.minimum(raw[..., 1], raw[..., 2]) - raw[..., 0] - 0.20) * 9, 0, 1) * ~back
    edge = np.asarray(Image.fromarray((wet * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1)), np.float32)[..., None] / 255
    x = x * (1 - edge) + INK * edge
    x = x * (1 - wet[..., None]) + np.array([90, 225, 255], np.float32) * wet[..., None]
    since = t - chop
    if -0.02 < since < 0.07:  # one white-hot frame
        x = 255 - x
    im = Image.fromarray(np.clip(x, 0, 255).astype(np.uint8))
    if 0 <= since < 0.56:
        k = 1 + 0.5 * math.exp(-14 * since)
        words(im, 'CHOP!', (600, 400), int(250 * k / 1.0), (240, 30, 60), 9, burst=True)
    im.save(os.path.join(out, os.path.basename(src)), quality=94)


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('frames'), p.add_argument('out')
    p.add_argument('--chop', type=float, default=-9)
    o = p.parse_args()
    os.makedirs(o.out, exist_ok=True)
    with ProcessPoolExecutor(4) as pool:
        list(pool.map(panel, [(s, o.out, o.chop) for s in sorted(glob.glob(os.path.join(o.frames, '*.jpg')))]))
