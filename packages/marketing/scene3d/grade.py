"""Take the grey and the yellow out of drawn frames: `python grade.py FROM TO`.

AgX leaves a brown table and cream paper flat, and the owner read that as washed
out and old. This sets a true black and white, opens the shadows a little, and
cools the paper without touching the hue of the pen. Needs opencv-python-headless.
"""
import os
import sys

import cv2
import numpy as np

LUMA = np.float32([.114, .587, .299])


def fresh(x):
    f = x.astype(np.float32) / 255 * np.float32([1.10, 1.02, .985])  # blue, green, red
    y = f @ LUMA
    c = np.clip((y - .03) / .90, 0, 1) ** .86
    c += .28 * c * (1 - c) * (2 * c - 1)
    f *= (c / np.maximum(y, 1e-3))[..., None]
    grey = (f @ LUMA)[..., None]
    return (np.clip(grey + (f - grey) * 1.16, 0, 1) * 255 + .5).astype(np.uint8)


if __name__ == '__main__':
    src, out = sys.argv[1:]
    os.makedirs(out, exist_ok=True)
    for name in sorted(os.listdir(src)):
        if name.endswith('.jpg'):
            cv2.imwrite(os.path.join(out, name), fresh(cv2.imread(os.path.join(src, name))), [cv2.IMWRITE_JPEG_QUALITY, 95])
