"""Breakfast, in the cartoon. The family wants Pip for breakfast, the recipe wants an egg, and Applesauce steps up.

The pictures are flat/pip/breakfast.js. What is claimed, and where it comes from, is in facts/pip-x4-breakfast.md.
"""
from drawn import film

FPS = 24
TITLE = 'Breakfast'
SHOW, FACTS = 'pip', 'facts/pip-x4-breakfast.md'
UNDERSTAND = ['Pip is cooking, and the recipe wants an egg', 'nobody will volunteer', 'a quarter cup of applesauce can stand in for one egg, because it holds things together too', 'Pip is hired']
LINES, SHOTS, NOTES, END, cut, say = film('toon_breakfast', start=0.35, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'other-quest', 40.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[2] - 0.25)
    at(off[2] + 0.30, 'swish', -5, until=on[3])
    at(off[7] + 0.05, 'cricket', -5, until=on[8])     # any volunteers?
    at(off[11] + 0.02, 'rimshot', -5, until=on[12])
    at(off[23] + 0.65, 'sizzle', -3, until=off[23] + 1.90)     # into the pan
    song(on[4], on[8] - 0.45)
    song(on[9], off[11])
    song(on[12], on[13] - 0.2)
    song(on[14], on[15] - 0.55)
    song(on[20], on[22] - 0.3, -2)
    song(on[23], on[27] - 0.25)
    song(on[28] - 0.3, off[28] + 0.1)
    at(on[29] - 0.60, 'phone-buzz', -3, skip=0.40, until=on[29])
    song(off[31] + 0.15, END)
