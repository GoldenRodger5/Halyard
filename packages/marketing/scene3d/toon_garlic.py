"""Garlic, in the cartoon. One night, and then he is on the breath, because he is in the blood.

The pictures are flat/pip/garlic.js. What is claimed, and where it comes from, is in facts/pip-n1-garlic.md.
"""
from drawn import film

FPS = 24
TITLE = 'Garlic'
LINES, SHOTS, NOTES, END, cut, say = film('toon_garlic', start=0.55, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'my-hobby', 5.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    at(0.02, 'phone-buzz', -6)
    song(0.45, off[1] + 0.05)
    at(off[1] + 0.40, 'ding', -9)                    # sent
    at(on[4] - 0.32, 'wood-knock', -5)               # he is at the window
    song(on[4], on[5] - 0.05, -1)
    song(on[6] - 0.05, off[6] + 0.45)
    song(on[7] - 0.05, on[10] - 0.05)                # the morning after
    song(on[11], off[11] + 0.20, -2)
    at(off[11] + 0.42, 'splash', -9)                 # into the river
    song(off[11] + 0.55, on[15] - 0.10)
    at(on[14] - 0.10, 'swish', -14)
    at(on[15] - 0.02, 'gasp', -12)
    song(on[17], off[17] + 0.10, -2)
    song(on[18] - 0.10, off[18] + 0.10)              # then nothing at all, while he is sad
    at(off[18] + 0.45, 'cricket', -12)
    song(on[21], on[22] - 0.05, -2)
    song(on[23] - 0.10, on[24] - 0.10, -1)
    at(off[25] + 0.10, 'rimshot', -11)
    at(off[25] + 0.72, 'knock', -5)
    song(on[26] - 0.45, on[27] - 0.15, -1)
    at(off[26] + 0.06, 'crowd-gasp', -14)
    song(off[27] + 0.10, END)
