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
    at(0.02, 'phone-buzz', -4, skip=0.40, until=on[0])
    song(0.45, off[1] + 0.05)
    at(off[1] + 0.40, 'ding', -6)                    # sent
    at(on[4] - 0.42, 'wood-knock', 4)               # he is at the window
    song(on[4], on[5] - 0.05, -1)
    song(on[6] - 0.05, off[6] + 0.45)
    at(off[6] + 0.62, 'yawn', -6, until=on[7])        # the yawn that lets him out
    song(on[7] - 0.05, on[10] - 0.05)                # the morning after
    song(on[11], off[11] + 0.20, -2)
    at(on[12] - 0.36, 'splash', -2, until=on[12] + 0.04)                 # into the river
    song(off[11] + 0.55, on[15] - 0.10)
    song(on[17], off[17] + 0.10, -2)
    song(on[19] - 0.10, off[19] + 0.10)              # then nothing at all, while he is sad
    at(off[19] + 0.10, 'cricket', -6, until=on[20])
    song(on[22], on[23] - 0.05, -2)
    song(on[24] - 0.10, on[25] - 0.10, -1)
    at(off[26] + 0.06, 'rimshot', -5, until=off[26] + 0.72)
    at(off[26] + 0.72, 'knock', 0, until=on[27])
    song(on[27] - 0.45, on[28] - 0.15, -1)
    at(off[27] + 0.06, 'crowd-gasp', -8, until=on[28])
    song(off[28] + 0.10, END)
