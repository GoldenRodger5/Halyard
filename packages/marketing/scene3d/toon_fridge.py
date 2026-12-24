"""Fridge or Counter, in the cartoon. An American egg and a British egg, and they are both right.

The pictures are flat/pip/fridge.js. What is claimed, and where it comes from, is in facts/pip-st7-fridge.md.
"""
from drawn import film

FPS = 24
TITLE = 'Fridge or Counter'
LINES, SHOTS, NOTES, END, cut, say = film('toon_fridge', start=0.75, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'dirty-shoes-blues', 0.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    at(0.0, 'fridge-door', 11, skip=1.15, until=on[0])     # he opens it, and there is somebody out there
    song(on[1] - 0.05, on[2] - 0.05, -3), song(on[3], on[4] - 0.05, -3)
    at(off[3] + 0.02, 'crowd-gasp', -3, until=on[4])
    song(on[7], off[7] + 0.05, -2)
    at(off[7] + 0.02, 'spray', -2, until=on[8])
    song(on[10], off[10] + 0.10, -2)
    at(off[10] + 0.02, 'gasp', -5, skip=0.15, until=on[11])
    at(off[12] + 0.05, 'cricket', 0, until=on[13] - 0.14)  # they had all noticed
    song(on[13], on[14] - 0.05)
    at(off[15] + 0.06, 'fridge-door', 2, skip=4.25, until=on[16])
    at(off[16] + 0.05, 'yawn', -5, until=on[17])
    song(on[17], on[19] - 0.05, -3), song(on[20], off[26] + 0.05, -2)
    at(off[26] + 0.04, 'rimshot', -1, until=on[27])
    at(off[27] + 0.72, 'fridge-door', 11, skip=1.15, until=on[28])
    at(off[28] + 0.50, 'fridge-door', 4, skip=4.25)
    song(off[28] + 1.00, END)
