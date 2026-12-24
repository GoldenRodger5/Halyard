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
    at(off[3] + 0.02, 'crowd-gasp', -2, until=on[4])
    song(on[4] - 0.10, off[6], -2)
    at(off[6] + 0.08, 'gasp', -5, skip=0.1, until=on[7])
    song(on[8], on[10] - 0.10)
    at(off[10] + 0.02, 'rimshot', -1, until=on[11])
    song(on[11], off[12], -1)
    for i in (0.10, 0.40):
        at(off[12] + i, 'chop', 3, until=off[12] + i + 0.28)  # snip, snip
    song(on[13], off[18], -1)
    at(off[18] + 0.06, 'crowd-gasp', -2, until=on[19])
    song(on[20], off[21] + 0.65, -1)
    at(off[21] + 0.10, 'big-swish', -3, until=on[22])
    at(off[24] + 0.04, 'bell', -5, until=on[25])          # another guest
    song(on[25] - 0.10, on[26] - 0.05)
    at(off[26] + 0.85, 'bench-thud', -4)                  # he hugs anyway
    song(off[26] + 1.2, END)
