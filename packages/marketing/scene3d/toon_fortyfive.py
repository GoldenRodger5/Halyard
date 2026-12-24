"""Forty-Five Minutes, in the cartoon. Onion is back, and he says he has changed.

The pictures are flat/pip/fortyfive.js. What is claimed, and where it comes from, is in facts/pip-n4-fortyfive.md.
"""
from drawn import film

FPS = 24
TITLE = 'Forty-Five Minutes'
LINES, SHOTS, NOTES, END, cut, say = film('toon_fortyfive', start=0.45, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'sad-walk', 8.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, off[4] + 0.05, -1)
    at(off[4] + 0.20, 'ding', -7)                    # ten minutes
    song(on[6], on[7] - 0.05, -1)
    at(off[7] + 0.20, 'press-through', -10)          # all the way up
    song(on[8] - 0.05, off[9])
    at(off[9] + 0.10, 'spray', -16)
    song(on[10], off[11] + 0.10, -2)
    at(on[13] - 0.18, 'scratch', -10)
    song(off[14] + 0.20, on[15] - 0.40)              # the long wait; then he says it to nobody
    at(off[15] + 0.40, 'ding', -9)
    song(off[15] + 0.60, on[19] - 0.30, -2)
    song(on[20], off[20])
    song(on[21] - 0.60, on[22] - 0.10, -1)
    song(off[22] + 0.70, END)
