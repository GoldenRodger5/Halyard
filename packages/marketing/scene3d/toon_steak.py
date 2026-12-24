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
    at(0.02, 'swish', 0, until=on[0])                    # the tape goes up
    song(on[0], off[5] + 0.05)
    at(off[6] + 0.04, 'gulp', 0, until=on[7])             # Bruno keeps it down
    song(on[7], on[9] - 0.25, -2)
    at(off[10] + 0.02, 'ding', -4, until=on[11])
    at(off[11] + 0.06, 'bench-thud', 0, until=on[12] + 0.05)  # both fists on the table
    song(on[14] - 0.05, off[14] + 0.05), song(on[16], on[17] - 0.05, -2)
    at(off[17] + 0.10, 'sizzle', 2, until=on[18])         # it is getting hot in here
    song(off[17] + 0.6, off[18] + 0.1, -2)
    song(on[20] - 0.05, on[22] - 0.10)
    at(off[22] + 0.03, 'rimshot', -1, until=on[23])
    song(on[23], off[23] - 0.05)
    at(off[23] + 0.20, 'fridge-door', 11, skip=1.15, until=on[24])  # somebody in the doorway
    at(off[24] + 0.05, 'cricket', 0, until=on[25])
    song(on[25] - 0.1, on[26] - 0.2, -3)
    at(off[27] + 0.40, 'swish', -3)                       # and the hat goes straight
    song(off[27] + 0.70, END)
