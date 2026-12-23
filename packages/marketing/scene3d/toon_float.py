"""Sink or Float, in the cartoon. An old egg has a bath, and a mob with forks takes it badly.

The pictures are flat/pip/float.js. What is claimed, and where it comes from, is in facts/pip-q1-sink-or-float.md.
"""
from drawn import film

FPS = 24
TITLE = 'Sink or Float'
LINES, SHOTS, NOTES, END, cut, say = film('toon_float', start=0.45, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'walking-shoes', 18.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[4] - 0.10)
    at(on[3] - 0.06, 'swish', -12)
    song(on[5], on[7] - 0.05), song(on[8], off[9] + 0.10, -2)
    at(on[9] + 0.15, 'splash', -12)
    song(on[11], on[13] - 0.05)
    at(on[13] - 0.02, 'splash', -7)
    song(on[14], on[17] - 0.05, -2)
    at(on[16] - 0.05, 'gasp', -12)
    for u in (0.50, 0.58, 0.66):
        at(on[16] + u * (off[16] - on[16]), 'wood-knock', -10)
    at(off[17] + 0.02, 'scratch', -6)
    song(on[18], on[19] - 0.05, -2)
    at(on[19] - 0.05, 'crowd-gasp', -14)
    at(off[19] + 0.05, 'rimshot', -10)
    song(on[20], off[22] - 0.6)
    at(on[23] - 0.02, 'splash', -8)
    at(on[24] - 0.40, 'swish', -10)
    song(off[25] + 0.30, END)
    at(off[10] + 0.02, 'rimshot', -12)         # "So I'm full of hot air."
    at(on[13] - 0.05, 'gasp', -10)             # "You have to do what to me?!"
    at(off[25] + 0.90, 'cricket', -8)
