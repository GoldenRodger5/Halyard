"""It's Always the Egg, in the cartoon. The cook's hand licked the cookie dough spoon, and everybody blames Pip.

The pictures are flat/pip/always.js. What is claimed, and where it comes from, is in facts/pip-x1-always.md.
"""
from drawn import film

FPS = 24
TITLE = "It's Always the Egg"
LINES, SHOTS, NOTES, END, cut, say = film('toon_always', start=0.35, hold=2.5, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'other-quest', 4.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[3] - 0.20)
    song(on[4], off[7])
    at(off[3] + 0.12, 'cricket', -5, until=on[4])     # everyone looks at the egg
    at(off[11] + 0.02, 'rimshot', -5, until=on[12])
    at(off[17] + 0.02, 'scratch', -6)                 # flour is what?
    song(on[9], on[16] - 0.20, -1)
    song(on[18], on[20] - 0.25)
    at(off[19] + 0.05, 'big-swish', -3, until=on[20] + 0.04)
    song(on[20], off[25], -1)
    at(off[25] + 0.10, 'swish', -5, until=on[26])
    at(on[28] - 0.62, 'bell', -9, until=on[28])       # the spoon, handed over
    song(on[26], on[27] - 0.25)
    song(on[31] + 1.45, on[32] - 1.0, -5)
    at(on[32] - 0.60, 'wood-knock', 4)
    song(off[33] + 0.10, END)
