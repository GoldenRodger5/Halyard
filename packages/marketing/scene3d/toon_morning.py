"""The Morning After, in the cartoon. New Year's Day: Pizza slept on the counter, and not alone.

The pictures are flat/pip/morning.js. What is claimed, and where it comes from, is in facts/pip-n3-morning.md.
"""
from drawn import film

FPS = 24
TITLE = 'The Morning After'
LINES, SHOTS, NOTES, END, cut, say = film('toon_morning', start=0.45, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'childhood-scene', 0.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[5] - 0.30, -1)
    at(off[6] + 0.03, 'swish', -5, until=on[7])                  # up he sits
    song(on[8], off[9])
    song(on[10], on[14] - 0.05, -1)
    song(on[14], off[14], -2)
    at(off[14] + 0.02, 'scratch', -6)
    at(off[15] + 0.05, 'knock', -1, until=on[16])                  # she packed for a week
    song(on[16] - 0.10, on[17] - 0.05, -1)
    song(on[18], on[20] - 0.05, -1)
    at(off[19] + 0.02, 'ding', -6, until=on[20])               # time's up
    at(off[22] + 0.34, 'fridge-door', 5, skip=1.15, until=on[23])
    song(off[22] + 0.50, off[23] + 0.10)
    at(off[24] + 0.02, 'rimshot', -5, until=on[25])
    song(on[25] - 0.30, on[26] - 0.10, -1)
    song(off[26] + 0.10, END)
