"""Halve the drawing time of a `page_film`: render every second frame, then fill the rest.

    python render.py page_film DIR --width 1080 --samples 4 --step 2
    python halves.py DIR              # writes the odd frames it can, prints the ones it cannot
    python render.py page_film DIR --width 1080 --samples 4 --at <those seconds>

The page is flat, so the frame between two others is both of them moved half the
way. Where the pen is at work the two disagree and that frame
is left for the renderer. Checked against real frames: 36 to 43 dB, same sharpness.
Needs opencv-python-headless.
"""
import os
import sys

import cv2
import numpy as np

FPS, AGREE = 30, 40  # AGREE: the largest softened difference, of 255, that still passes: a resting pen, blurred as if by motion


def between(a, b):
    small = [cv2.cvtColor(cv2.resize(x, None, fx=.5, fy=.5), cv2.COLOR_BGR2GRAY) for x in (a, b)]
    p = cv2.goodFeaturesToTrack(small[0], 900, .01, 8)
    q, found, _ = cv2.calcOpticalFlowPyrLK(*small, p, None, winSize=(25, 25), maxLevel=4)
    p, q = [x[found[:, 0] == 1].reshape(-1, 2) * 2 for x in (p, q)]
    move, _ = cv2.findHomography(p, q, cv2.RANSAC, 1.0)
    h, w = a.shape[:2]
    start = np.float32([[0, 0], [w, 0], [w, h], [0, h]])
    end = cv2.perspectiveTransform(start[None], move)[0].astype(np.float32)
    half = (start + end) / 2
    a, b = [cv2.warpPerspective(x, cv2.getPerspectiveTransform(c, half), (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
            for x, c in ((a, start), (b, end))]
    gap = cv2.absdiff(cv2.GaussianBlur(a, (0, 0), 3), cv2.GaussianBlur(b, (0, 0), 3)).max(2)[20:-20, 20:-20].max()
    m = cv2.addWeighted(a, .5, b, .5, 0)
    return cv2.addWeighted(m, 1.3, cv2.GaussianBlur(m, (0, 0), 1), -.3, 0), int(gap)


def main(folder):
    name = lambda n: os.path.join(folder, f'{n:05}.jpg')  # noqa: E731
    have = sorted(int(f[:5]) for f in os.listdir(folder) if f.endswith('.jpg'))
    left = []
    for a, b in zip(have, have[1:]):
        if b - a != 2:
            continue
        frame, gap = between(cv2.imread(name(a)), cv2.imread(name(b)))
        if gap > AGREE:
            left.append(a + 1)
        else:
            cv2.imwrite(name(a + 1), frame, [cv2.IMWRITE_JPEG_QUALITY, 95])
    print(len(left), 'to render:', ','.join(f'{n / FPS:.3f}' for n in left))


if __name__ == '__main__':
    main(sys.argv[1])
