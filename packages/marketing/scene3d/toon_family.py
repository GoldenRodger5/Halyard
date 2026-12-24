"""Who Drugged the Family?, in the cartoon. Everybody is asleep, Turkey confesses, and nobody is at the stove.

The pictures are flat/pip/family.js. What is claimed, and where it comes from, is in facts/pip-x3-family.md.
"""
from drawn import film

FPS = 24
TITLE = 'Who Drugged the Family?'
LINES, SHOTS, NOTES, END, cut, say = film('toon_family', start=0.40, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'zubaida', 20.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[2] - 0.45)
    song(on[4], on[11] - 0.55, -1)
    at(off[12] + 0.05, 'rimshot', -13)
    song(on[15], on[16] - 0.55)
    song(on[16] - 0.05, on[22] - 0.60, -1)
    song(on[27], on[28] - 0.24, -3)
    at(off[28] + 0.55, 'steel', -13)
    song(off[28] + 0.62, on[31] - 0.50)
    at(off[31] + 1.24, 'press-through', -5)
    at(off[31] + 1.50, 'press-through', -7)
    song(on[32] - 0.10, on[33] - 0.34)
    song(off[34] + 0.10, END)
