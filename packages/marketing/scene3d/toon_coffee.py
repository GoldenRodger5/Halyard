"""The Coffee, in the cartoon. Pip's first breakfast shift, a mug who sits in somebody else's chair, and Milk has to cook.

The pictures are flat/pip/coffee.js. What is claimed, and where it comes from, is in facts/pip-x7-coffee.md.
"""
from drawn import film

FPS = 24
TITLE = 'The Coffee'
LINES, SHOTS, NOTES, END, cut, say = film('toon_coffee', start=0.45, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'dirty-shoes-blues', 0.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[3] - 0.05)
    song(on[4] - 0.2, on[7] - 0.1)
    at(off[8] + 0.18, 'gulp', -3, until=on[9] - 0.05)
    song(on[9], on[11] - 0.05, 2)
    song(on[12], on[13] - 0.1, 2)
    song(on[15], on[16] - 0.2)
    song(on[18], on[19] - 0.05)
    at(on[20] - 0.30, 'swish', -5)
    at(off[21] + 0.35, 'bag-rustle', 1)
    at(off[21] + 0.75, 'bag-rustle', 2)
    at(off[21] + 1.15, 'bag-rustle', -2)
    song(on[23], on[25] - 0.1)
    song(on[26] - 0.6, on[28] - 0.2)
    at(off[26] + 0.50, 'pour', -2, until=on[27] - 0.05)
    at(off[30] + 0.02, 'bag-rustle', -2, until=on[31] - 0.03)
    song(on[31], on[32] - 0.4)
    at(on[33] - 0.36, 'splash', -3)
    song(off[34] + 0.15, END)
