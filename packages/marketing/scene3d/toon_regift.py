"""The Regift, in the cartoon. Fruitcake has never been eaten, and Pip would like to know how he does it.

The pictures are flat/pip/regift.js. What is claimed, and where it comes from, is in facts/pip-x2-regift.md.
"""
from drawn import film

FPS = 24
TITLE = 'The Regift'
LINES, SHOTS, NOTES, END, cut, say = film('toon_regift', start=0.35, hold=2.5, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'never-get-old', 5.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[1] - 0.45)
    at(on[1] - 0.42, 'wood-knock', 4)
    song(on[2], on[5] - 0.25)
    song(on[6], off[13] - 0.05, -1)
    at(off[13] + 0.60, 'swish', -4, until=on[14])
    song(on[14], on[21] - 0.35, -1)
    song(on[22], on[24] - 0.35, -3)
    song(on[26], off[27])
    at(off[27] + 0.20, 'sizzle', -3, until=off[27] + 1.18)     # into the butter
    at(off[28] + 0.02, 'bell', -10, until=on[29])
    at(off[4] + 0.02, 'cricket', -5, until=on[5])     # she knows him
    at(off[25] + 0.02, 'rimshot', -5, until=on[26])
    song(on[29] - 0.1, on[31] - 0.10)
    at(on[32] - 0.45, 'big-swish', -3, until=on[32] + 0.02)
    song(off[32] + 0.15, END)
