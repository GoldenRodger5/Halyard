"""The Steak, in the cartoon. A red puddle, a detective, and a victim who talks too much.

The pictures are flat/pip/steak.js. What is claimed, and where it comes from, is in facts/pip-st5-steak.md.
"""
from drawn import film

FPS = 24
TITLE = 'The Steak'
LINES, SHOTS, NOTES, END, cut, say = film('toon_steak', start=0.45, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'the-candle', 12.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, off[4] + 0.05)
    at(on[2] - 0.05, 'swish', -12)
    song(on[6], on[7] - 0.25, -2)
    at(on[10], 'wood-knock', -4)
    song(on[12] - 0.05, off[12] + 0.05), song(on[14], on[15] - 0.05, -2)
    song(off[15] + 0.2, off[16] + 0.1, -2)
    song(on[18] - 0.05, on[20] - 0.10)
    at(on[20], 'steel', -14)
    song(on[21], off[21] - 0.05)
    at(off[21] + 0.20, 'fridge-door', -6)
    song(on[23] - 0.3, on[24] - 0.2, -3)
    song(off[25] + 0.30, END)
    # The gags, each with one real sound (the owner, December 23: "some fitting sound effects")
    at(on[4] - 0.05, 'crowd-gasp', -13)
    at(off[8] + 0.02, 'ding', -9)
    at(off[9] + 0.02, 'scratch', -7)
    at(off[20] + 0.02, 'rimshot', -10)
    at(off[22] + 0.02, 'cricket', -8)
    at(on[23] - 0.05, 'crowd-gasp', -15)
