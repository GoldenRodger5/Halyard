"""The Spaghetti, in the cartoon. Pip's first dinner as the chef: the sauce won't stay on the pasta, and Garlic won't let go of Pip.

The pictures are flat/pip/spaghetti.js. What is claimed, and where it comes from, is in facts/pip-x5-spaghetti.md.
"""
from drawn import film

FPS = 24
TITLE = 'The Spaghetti'
LINES, SHOTS, NOTES, END, cut, say = film('toon_spaghetti', start=0.35, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'sexy-time', 0.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[4] - 0.2)
    song(on[6], on[7] - 0.1)
    at(off[7] + 0.02, 'splash', -5, until=on[8] - 0.05)
    song(on[8] - 0.4, on[12] - 0.2, -2)
    at(on[12] - 0.60, 'pour', -3, until=on[12] - 0.03)
    song(on[15], off[15] + 0.2, -2)
    song(on[18] - 0.35, on[22] - 0.35)
    at(off[18] + 0.12, 'pour', -2, until=off[18] + 1.0)
    at(off[18] + 0.45, 'sizzle', -4, until=on[19] - 0.05)
    at(off[18] + 1.14, 'swish', -5)
    song(on[25], on[26] - 0.25)
    at(off[27] + 1.50, 'swish', -5)
    at(off[27] + 1.95, 'splash', -3)
    at(off[27] + 2.05, 'sizzle', -5, until=on[28] - 0.05)
    song(off[27] + 1.95, on[31] - 0.35)
    song(off[33] + 0.15, END)
