"""Take It Slow, in the cartoon. Coffee asks Milk out. Last time he was too hot, and she fell apart.

The pictures are flat/pip/slow.js. What is claimed, and where it comes from, is in facts/pip-slow.md.
"""
from drawn import film

FPS = 24
TITLE = 'Take It Slow'
SHOW, FACTS = 'pip', 'facts/pip-slow.md'
UNDERSTAND = ['Milk is on a date with Coffee', 'last time she curdled', 'hot acidic coffee curdles milk, so let it cool first', 'something is living in the fridge']
LINES, SHOTS, NOTES, END, cut, say = film('toon_slow', start=0.35, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'dirty-shoes-blues', 0.0


def cues(real):
    """The song stops for a joke, a sad line and the fact. A sound only where the thing is seen."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[1] - 0.1)
    song(on[2] - 0.3, on[4] - 0.4, -2)
    at(off[8] + 0.02, 'rimshot', -7, until=on[9])
    song(on[13], on[14] - 1.0, -4)
    at(off[16] + 0.10, 'pour', 3, until=on[17] - 0.1)     # slowly
    song(on[20] - 0.4, on[22] - 0.4, -2)
    song(on[22], off[22] + 0.3)
    at(on[23] - 0.40, 'big-swish', -2, until=on[23])
    song(off[25] + 0.35, END)
