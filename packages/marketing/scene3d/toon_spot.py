"""The Spot, in the cartoon. Cheddar has something on him, and nobody is calm about it.

The pictures are flat/pip/spot.js. What is claimed, and where it comes from, is in facts/pip-n5-spot.md.
"""
from drawn import film

FPS = 24
TITLE = 'The Spot'
LINES, SHOTS, NOTES, END, cut, say = film('toon_spot', start=0.45, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'tough', 5.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[2] - 0.20, -1)
    at(on[3] - 0.03, 'crowd-gasp', -11)
    song(on[4] - 0.10, off[6], -2)
    song(on[8], on[10] - 0.10)
    at(off[10] + 0.02, 'rimshot', -11)
    song(on[11], off[12], -1)
    for i in (0.12, 0.40):
        at(off[12] + i, 'steel', -13)                # snip, snip
    song(on[13], off[17], -1)
    at(off[17] + 0.10, 'crowd-gasp', -9)
    song(on[19], off[20] + 0.65, -1)
    at(off[20] + 0.10, 'big-swish', -12)
    song(on[24] - 0.45, on[25] - 0.05)
    song(off[25] + 0.25, END)
