"""Both of Them, in the cartoon. Onion and Garlic, two people Pip has a past with, have to share one pan.

The pictures are flat/pip/both.js. What is claimed, and where it comes from, is in facts/pip-both.md.
"""
from drawn import film

FPS = 24
TITLE = 'Both Exes'
SHOW, FACTS = 'pip', 'facts/pip-both.md'
UNDERSTAND = ["both of Pip's exes are in one pan", 'Garlic goes first and burns', 'onion goes in first, garlic for the last minute', 'Onion does not ask for Pip back']
LINES, SHOTS, NOTES, END, cut, say = film('toon_both', start=0.35, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'ragtime-getdown', 0.0


def cues(real):
    """The song stops for a joke, a sad line and the fact. A sound only where the thing is seen."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    at(on[0] - 0.05, 'sizzle', -9, until=on[1])
    song(0, on[3] - 0.1, -1)
    song(on[4], on[6] - 0.1, -3)
    at(off[6] + 0.03, 'sizzle', 2, until=on[7] - 0.03)    # in he goes
    at(off[8] + 0.03, 'sizzle', 2, until=on[9] - 0.03)
    at(off[9] + 0.02, 'cricket', -5, until=on[10])
    song(on[12], on[13] - 0.1, -4)
    at(on[17] - 1.2, 'sizzle', 3, until=on[17] - 0.05)    # one minute
    song(on[17], off[17] + 0.3)
    song(on[21], on[23] - 0.4, -2)
    at(on[25] - 0.80, 'phone-buzz', 2, skip=0.40, until=on[25] - 0.03)
    at(on[27] - 0.45, 'phone-buzz', 1, skip=0.40, until=on[27] - 0.03)
    song(off[28] + 0.35, END)
