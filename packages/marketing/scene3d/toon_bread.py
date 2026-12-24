"""The Bread, in the cartoon. He is vain, he has slept in the fridge, and it shows.

The pictures are flat/pip/bread.js. What is claimed, and where it comes from, is in facts/pip-st3-bread.md.
"""
from drawn import film

FPS = 24
TITLE = 'The Bread'
LINES, SHOTS, NOTES, END, cut, say = film('toon_bread', start=0.45, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'enby', 12.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, off[0] + 0.05, -4)
    at(off[1] + 0.02, 'scratch', -3, until=on[2])
    song(on[3], on[8] - 0.05, -4)
    at(off[8] + 0.34, 'wood-knock', 7, until=on[9])      # his eyebrow
    song(on[10] - 0.05, off[10] + 0.05, -2)
    at(off[11] + 0.02, 'chop-2', -2, until=on[12])        # his back
    song(on[14], on[15] - 0.05, -4)
    at(off[15] + 0.10, 'press-through', 5, until=on[16] - 0.42)
    at(on[16] - 0.44, 'toaster-spring', 3, skip=0.30, until=on[16])
    song(on[16] - 0.08, off[17] + 0.05, -2)
    song(on[19], off[20] + 0.1, -4)
    at(off[23] + 0.18, 'fridge-door', 4, skip=4.25, until=on[24])
    at(off[23] + 0.70, 'fridge-hum', -8, until=on[24])
    at(off[26] + 0.05, 'cricket', 0, until=on[27])        # somebody has to tell him
    at(off[27] + 0.55, 'wood-knock', 6), at(off[27] + 0.80, 'wood-knock', 5)
    song(off[27] + 1.1, END, -2)
