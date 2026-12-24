"""Forty-Five Minutes, in the cartoon. Onion is back, and he says he has changed.

The pictures are flat/pip/fortyfive.js. What is claimed, and where it comes from, is in facts/pip-n4-fortyfive.md.
"""
from drawn import film

FPS = 24
TITLE = 'Forty-Five Minutes'
LINES, SHOTS, NOTES, END, cut, say = film('toon_fortyfive', start=1.0, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'sad-walk', 8.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    at(0.0, 'knock', 3, until=on[0] - 0.05)              # at the door, in the rain
    song(on[0], off[4] + 0.05, -1)
    at(off[4] + 0.20, 'ding', -4, until=on[5])       # ten minutes
    song(on[6], on[7] - 0.05, -1)
    at(off[7] + 0.20, 'press-through', 1, until=on[8])   # all the way up
    song(on[8] - 0.05, off[9])
    at(off[9] + 0.08, 'sizzle', 2, until=on[10])
    song(on[10], off[11] + 0.10, -2)
    at(off[12] + 0.02, 'scratch', -4, until=on[13])
    song(off[14] + 0.20, on[15] - 0.40)              # the long wait; then he says it to nobody
    at(off[14] + 0.20 + 0.58 * (on[15] - off[14] - 0.65), 'yawn', -4, until=on[15] - 0.1)
    at(off[15] + 0.40, 'ding', -4, until=on[16])
    song(off[15] + 0.60, on[19] - 0.30, -2)
    at(off[17] + 0.20, 'sniff', 0, until=on[18])
    song(on[20], off[20])
    song(on[21] - 0.60, on[22] - 0.10, -1)
    at(off[22] + 0.45, 'bell', -5, until=on[23])          # the note on the fridge
    song(on[23] - 0.05, END, 1)
