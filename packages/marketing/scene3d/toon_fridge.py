"""Fridge or Counter, in the cartoon. An American egg and a British egg, and they are both right.

The pictures are flat/pip/fridge.js. What is claimed, and where it comes from, is in facts/pip-st7-fridge.md.
"""
from drawn import film

FPS = 24
TITLE = 'Fridge or Counter'
LINES, SHOTS, NOTES, END, cut, say = film('toon_fridge', start=0.45, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'dirty-shoes-blues', 0.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(on[1] - 0.05, on[2] - 0.05, -3), song(on[3], on[4] - 0.05, -3)
    at(on[6] - 0.05, 'spray', -14), at(on[8], 'spray', -14)
    song(on[7], off[7] + 0.05, -2)
    song(on[10], off[10] + 0.10, -2)
    at(on[13] - 0.14, 'swish', -8)
    song(on[13], on[14] - 0.05)
    at(on[15] + 0.40 * (off[15] - on[15]), 'fridge-door', -8)
    at(off[15] + 0.12, 'fridge-hum', -12)
    song(on[17], on[19] - 0.05, -3), song(on[20], off[24] + 0.05, -2)
    song(off[25] + 0.30, END)
    # The gags, each with one real sound (the owner, December 23: "some fitting sound effects")
    at(off[3] + 0.02, 'crowd-gasp', -14)
    at(on[11] - 0.05, 'gasp', -10)
    at(off[12] + 0.02, 'cricket', -8)
    at(on[13] - 0.30, 'knock', -5)
    at(off[24] + 0.02, 'rimshot', -10)
