"""The sound of leaf_dragon: wings, wind and leaves from real recordings, and one piece of music in time with the wings.

    python leaf_dragon_sound.py MUSIC START OUT.wav

The music was made with ACE-Step 1.5 at 115 beats a minute, because the dragon beats its
wings once every two beats of that. START is the second of it that plays under the first picture,
chosen so the brass comes in as they break through the clouds.
"""
import math
import subprocess
import sys

import numpy as np

from foley import HERE, SR, load

END, HOLD, CUTS = 13.0, 0.75, (0.0, 3.0, 6.4, 9.2, 13.0)
N = int((END + HOLD) * SR)


def ease(t, a, b, x, y):
    k = np.clip((t - a) / (b - a), 0, 1)
    return x + (y - x) * k * k * (3 - 2 * k)


def pull(t):
    return 6 * t - 0.35 * math.sin(6 * t)


# How far through a wing beat each shot is, and how close the wings are to the lens (dB). Same numbers as the pictures
BEATS = [
    (lambda t: pull(t + 0.1), lambda t: -15 + 13 * min(1, t / 2.6)),
    (lambda t: pull(t + 0.35), lambda t: -5),
    (lambda t: pull(1.12 * t + 0.2), lambda t: -4),
    (lambda t: float(ease(t, 0, 3.8, 0.2, 12.2)), lambda t: -5 - 6 * min(1, t / 2.5)),
]


def strokes():
    """The middle of every downstroke, which is when a wing is heard."""
    for (a, b), (phase, near) in zip(zip(CUTS, CUTS[1:]), BEATS):
        t = np.arange(0, b - a, 0.002)
        k = np.floor((np.array([phase(x) for x in t]) - math.pi) / math.tau)
        for i in np.flatnonzero(np.diff(k) > 0):
            yield a + t[i + 1], near(t[i + 1])


def main():
    music, start, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
    fx = np.zeros((N, 2))

    def at(t, name, db, slow=1.0, pan=0.0, fade=0.05, length=None):
        x = load(f'{HERE}/fx/{name}.wav')[:, 0]
        x = np.interp(np.arange(0, len(x), 1 / slow), np.arange(len(x)), x)  # slower is bigger
        x = x[: int(length * SR)] if length else x
        x = x / np.abs(x).max() * 10 ** (db / 20)
        k = min(int(fade * SR), len(x) // 2)
        x[:k] *= np.linspace(0, 1, k)
        x[-k:] *= np.linspace(1, 0, k)
        i = int(t * SR)
        a, x = max(i, 0), x[max(-i, 0):][: N - max(i, 0)]
        fx[a:a + len(x)] += x[:, None] * np.array([math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)]) * 1.2

    for i, (t, db) in enumerate(strokes()):
        name = ('cloth-flap', 'cloth-flap-3', 'cloth-flap-2')[i % 3]
        at(t - 0.16, name, db - 3, 1.7, -0.25)
        at(t - 0.13, name, db - 5, 2.1, 0.25)
        at(t - 0.20, 'big-swish', db - 9, 1.5)
    at(0, 'leaves-rustle', -21, fade=0.3, length=3.1)
    at(3.0, 'leaves-rustle', -17, fade=0.1, length=3.5)
    at(0, 'wind-gust', -17, fade=0.4)
    at(6.0, 'wind-gust', -11, 0.9, fade=0.4)
    at(9.0, 'winter-wind', -20, 1.4, fade=0.8)
    at(1.70, 'dragon-roar', -1, 1.25, fade=0.06, length=1.6)  # a paper tube, played as a throat
    at(1.74, 'lion-call', -3, 1.35, fade=0.10, length=1.6)
    at(2.50, 'big-swish', -3, 1.6, fade=0.02)  # straight over our heads
    at(2.72, 'leaf-pile', -8, 1.3)
    at(6.38, 'big-swish', -4, 2.0)  # out through the cotton
    at(7.95, 'lion-call', -9, 1.6, 0.2, fade=0.15, length=1.7)  # the whole sky, and an answer to it
    at(11.9, 'big-swish', -14, 2.2, fade=0.2)  # up into the sun

    song = load(music, 2)[int(start * SR):][:N]
    song = np.pad(song, ((0, N - len(song)), (0, 0)))
    song *= 0.5 / np.abs(song).max()
    tail = np.clip((END + HOLD - np.arange(N) / SR) / 0.5, 0, 1)[:, None]
    mix = (song + fx * 0.55) * tail
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=14,aresample=48000', out], input=mix.astype(np.float32).tobytes(), check=True)
    print('wings at', ', '.join(f'{t:.2f}' for t, _ in strokes()))


if __name__ == '__main__':
    main()
