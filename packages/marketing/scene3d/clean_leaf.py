"""Clean a scanned cut-out: close small tears, replace the pale rim with the colour inside it, trim the edge.

    python clean_leaf.py real/leaf/maple_0.webp ...

Overwrites the files. Run it once on a fresh scan; every run takes a little off the edge.
"""
import sys

import numpy as np
from PIL import Image, ImageFilter

ROUND = ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1))


def clean(path):
    im = Image.open(path).convert('RGBA')
    n = max(1, round(min(im.size) / 300))  # how much edge goes
    gap = 13 if n > 2 else 6  # half the widest tear that is closed
    pad = Image.new('L', (im.width + 80, im.height + 80))
    pad.paste(im.getchannel('A').point(lambda v: 255 * (v > 127)), (40, 40))
    box = (40, 40, 40 + im.width, 40 + im.height)

    def grow(m, k):
        return m.filter(ImageFilter.MaxFilter(2 * k + 1))

    def shrink(m, k):
        return m.filter(ImageFilter.MinFilter(2 * k + 1))
    edge = np.asarray(shrink(shrink(grow(pad, gap), gap), n).crop(box))
    known = np.asarray(shrink(pad, n + 1).crop(box)) > 0
    out = np.asarray(im.convert('RGB'), float).copy()
    for step in range(80):  # the inside colour grows outwards
        w, c = np.zeros(known.shape), np.zeros(out.shape)
        for d in ROUND:
            k = np.roll(known, d, (0, 1))
            w += k
            c += np.roll(out, d, (0, 1)) * k[..., None]
        new = (w > 0) & ~known
        out[new] = c[new] / w[new][:, None]
        known |= new
        if step > 4 * n and (known | (edge == 0)).all():
            break
    Image.fromarray(np.dstack([out.clip(0, 255).astype(np.uint8), edge]), 'RGBA').save(path, quality=92, method=6)


for p in sys.argv[1:]:
    clean(p)
