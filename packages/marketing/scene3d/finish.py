"""Join drawn frames, captions and sound into the finished film.

    python finish.py episode_01 FRAMES VOICE_DIR sound.wav out.mp4 [--step 1]
    python finish.py episode_01 FRAMES VOICE_DIR - still.png --at 20.9

VOICE_DIR may be `-` for a rough cut: captions are then timed by word length.
"""
import argparse
import importlib
import math
import os
import subprocess
import sys
import types
import wave

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
W, H = 1080, 1920
CAPTION_Y = 1440  # above TikTok's own caption and clear of its buttons


def font(name, size):
    return ImageFont.truetype(os.path.join(HERE, 'fonts', name + '.ttf'), size)


def chunks(ep, voices):
    """Split each line into short groups, timed by their share of the audio."""
    out = []
    for i, (at, words) in enumerate(ep.LINES):
        if voices == '-':  # a rough cut, before anybody has recorded it
            length = 0.25 + 0.068 * len(words)
        else:
            with wave.open(os.path.join(voices, f'{i:02d}.wav')) as w:
                length = w.getnframes() / w.getframerate()
        ws = words.split()
        cost = [len(w) + 1.5 + (4 if w[-1] in ',.!?' else 0) for w in ws]
        cost[-1] -= 4
        scale, t = length / sum(cost), at
        i = 0
        while i < len(ws):
            # One phrase at a time, shared out evenly, so no word is left on its own.
            j = next(k for k in range(i, len(ws)) if ws[k][-1] in ',.!?' or k == len(ws) - 1) + 1
            parts = math.ceil((j - i) / 4)
            for p in range(parts):
                lo, hi = i + (j - i) * p // parts, i + (j - i) * (p + 1) // parts
                spoken = sum(cost[lo:hi]) * scale
                out.append([t, t + spoken, ws[lo:hi]])
                t += spoken
            i = j
    cuts = [shot[1] for shot in ep.SHOTS]
    for a, b in zip(out, out[1:]):  # hold through small gaps, never overlap or outlive the picture
        a[1] = min([a[1] + 0.35, b[0]] + [c for c in cuts if c >= a[1] - 0.05])
    return out


def draw_caption(ep, group):
    f = font('lilita-one', 104)
    pad = 40
    space = f.getlength(' ')
    widths = [f.getlength(w) for w in group]
    total = sum(widths) + space * (len(group) - 1)
    k = min(1, 900 / total)
    im = Image.new('RGBA', (int(total) + pad * 2, 190), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    x = pad
    for w, n in zip(group, widths):
        hot = w.strip('.,!?').lower() in ep.PUNCH
        d.text((x, 40), w, font=f, fill=(255, 205, 64) if hot else (255, 250, 240), stroke_width=9, stroke_fill=(38, 18, 14))
        x += n + space
    return im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS) if k < 1 else im


def draw_note(lines):
    f = font('caveat-brush', 84)
    w = int(max(f.getlength(s) for s in lines)) + 110
    h = 92 * len(lines) + 62
    im = Image.new('RGBA', (w + 60, h + 60), (0, 0, 0, 0))
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rectangle((34, 40, 30 + w, 36 + h), fill=(10, 14, 30, 130))
    im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(10)))
    d = ImageDraw.Draw(im)
    d.rectangle((26, 26, 26 + w, 26 + h), fill=(250, 240, 214, 255))
    return im, f


def old_film(im, f, title):
    """Brown it, scratch it, shake it and write on it, as if it had been in a drawer since."""
    rng = np.random.default_rng(f // 2)  # a new print every other frame
    grey = np.asarray(im.convert('L').resize((W // 2, H // 2), Image.BILINEAR), np.float32) / 255
    grey = np.roll(np.clip((grey - 0.04) * 1.18, 0, 1) ** 0.88, tuple(rng.integers(-1, 2, 2)), (0, 1))
    grey = grey * rng.uniform(0.94, 1.03) + rng.normal(0, 0.045, grey.shape)
    y, x = np.ogrid[-1:1:grey.shape[0] * 1j, -1:1:grey.shape[1] * 1j]
    grey *= 1 - 0.55 * np.clip(x * x * 0.7 + y * y * 0.75 - 0.35, 0, 1)
    for c in rng.integers(0, grey.shape[1] - 2, 2):
        grey[:, c:c + 1] += 0.22
    rgb = np.clip(grey, 0, 1)[..., None] * (np.array([255, 226, 178]) - np.array([28, 12, 6])) + np.array([28, 12, 6])
    out = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).resize((W, H), Image.BILINEAR)
    d = ImageDraw.Draw(out)
    fnt = font('caveat-brush', 112)
    d.text(((W - fnt.getlength(title)) // 2, 165), title, font=fnt, fill=(255, 238, 204), stroke_width=4, stroke_fill=(48, 26, 14))
    return out


_edge = None


def grade(im):
    """The last coat: bright things bleed a little, shadows cool, corners fall away."""
    global _edge
    if _edge is None:
        y, x = np.ogrid[-1:1:H * 1j, -1:1:W * 1j]
        k = 1 - 0.30 * np.clip(x * x * 0.55 + (y + 0.12) ** 2 * 0.75 - 0.22, 0, 1)
        _edge = Image.fromarray((k * 255).astype(np.uint8)).convert('L')
        _edge = Image.merge('RGB', (_edge,) * 3)
    small = im.resize((W // 4, H // 4), Image.BILINEAR)
    glow = small.point([max(0, int((v - 176) * 1.5)) for v in range(256)] * 3).filter(ImageFilter.GaussianBlur(14)).resize((W, H), Image.BILINEAR)
    im = ImageChops.screen(im, glow.point([int(v * 0.42) for v in range(256)] * 3))
    s = [v / 255 for v in range(256)]
    curve = lambda lift, top: [int(255 * min(1, max(0, lift * (1 - v) ** 3 + top * (v + 0.10 * (v - 0.45) * 4 * v * (1 - v))))) for v in s]
    im = im.point(curve(0.0, 1.02) + curve(0.006, 1.0) + curve(0.022, 0.965))
    return ImageChops.multiply(im, _edge)


def main():
    a = argparse.ArgumentParser()
    for n in ('episode', 'frames', 'voices', 'sound', 'out'):
        a.add_argument(n)
    a.add_argument('--step', type=int, default=1)
    a.add_argument('--at', type=float)
    o = a.parse_args()
    for m in ('bpy', 'mathutils'):
        sys.modules.setdefault(m, types.SimpleNamespace(Vector=None, Euler=None, Matrix=None))
    ep = importlib.import_module(o.episode)
    caps = chunks(ep, o.voices)
    art = [draw_caption(ep, g) for _, _, g in caps]
    last = round(ep.SHOTS[-1][2] * ep.FPS)

    def compose(f):
        t = f / ep.FPS
        if f >= last:
            return Image.new('RGB', (W, H), (0, 0, 0))
        src = f - f % o.step
        im = Image.open(os.path.join(o.frames, f'{src:05d}.jpg')).convert('RGB').resize((W, H), Image.LANCZOS)
        im = grade(im.filter(ImageFilter.UnsharpMask(2, 40, 2)))
        for name, start, end, _ in ep.SHOTS:
            if start <= t < end and name in getattr(ep, 'OLD_FILM', {}):
                im = old_film(im, f, ep.OLD_FILM[name])
        for start, end, lines in ep.NOTES:
            if start <= t < end:
                note, fnt = draw_note([s for _, s in lines])
                d = ImageDraw.Draw(note)
                for i, (at, s) in enumerate(lines):
                    if t >= at:
                        d.text((26 + 55, 44 + 92 * i), s, font=fnt, fill=(178, 28, 18) if i == 0 and len(lines) > 2 else (34, 34, 66))
                u = min(1, (t - start) / 0.2)
                note = note.rotate(-2.2, expand=True, resample=Image.BICUBIC)
                im.paste(note, ((W - note.width) // 2 - 20, int(215 - 420 * (1 - u) ** 3)), note)
        for (start, end, _), c in zip(caps, art):
            if start <= t < end:
                u = min(1, (t - start) / 0.10)
                k = 0.82 + 0.18 * (1 - (1 - u) ** 2)
                c = c.resize((int(c.width * k), int(c.height * k)), Image.BICUBIC) if k < 1 else c
                im.paste(c, ((W - c.width) // 2, CAPTION_Y - c.height // 2), c)
        return im

    if o.at is not None:
        compose(round(o.at * ep.FPS)).save(o.out)
        return
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(ep.FPS), '-i', '-', '-i', o.sound,
                          '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-af', 'volume=2.4dB,alimiter=limit=0.84:level=false', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', o.out], stdin=subprocess.PIPE)
    for f in range(round(ep.END * ep.FPS)):
        p.stdin.write(np.asarray(compose(f)).tobytes())
    p.stdin.close()
    sys.exit(p.wait())


if __name__ == '__main__':
    main()
