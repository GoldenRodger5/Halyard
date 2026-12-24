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
    song(on[3], off[5] + 0.05, -4)
    at(off[6] + 0.34, 'wood-knock', -14)
    song(on[8] - 0.05, off[8] + 0.05, -2)
    at(off[9], 'chop-2', -8)
    at(on[10] + 0.42 * (off[10] - on[10]), 'steel', -12)
    song(on[12], on[13] - 0.05, -4)
    at(off[13] + 0.12, 'press-through', -8), at(on[14] - 0.10, 'wood-knock', -4)
    song(on[14] - 0.08, off[15] + 0.05, -2)
    song(on[17], off[18] + 0.1, -4)
    at(off[21] + 0.20, 'fridge-door', -4), at(off[21] + 0.30, 'fridge-hum', -14)
    at(off[25] + 0.55, 'wood-knock', -7), at(off[25] + 0.80, 'wood-knock', -8)
    song(off[25] + 1.0, END, -2)
    # The gags, each with one real sound (the owner, December 23: "some fitting sound effects")
    at(off[1] + 0.02, 'scratch', -6)
    at(on[3] - 0.05, 'gasp', -10)
    at(on[7] - 0.05, 'ding', -9)
    at(on[14] - 0.02, 'bell', -13)
    at(off[21] + 0.02, 'rimshot', -10)
    at(off[24] + 0.02, 'cricket', -8)
