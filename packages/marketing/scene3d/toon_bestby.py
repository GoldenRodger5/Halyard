"""Best By, in the cartoon. New Year's Eve, and the date on Milk's carton is tonight.

The pictures are flat/pip/bestby.js. What is claimed, and where it comes from, is in facts/pip-n2-bestby.md.
"""
from drawn import film

FPS = 24
TITLE = 'Best By'
LINES, SHOTS, NOTES, END, cut, say = film('toon_bestby', start=0.45, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'big-person', 10.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[4] - 0.05)
    at(off[4] + 0.02, 'crowd-gasp', -8, until=on[5])
    song(on[5], on[8] - 0.05, -1)
    song(on[10], on[11] - 0.45, -1)
    at(on[11] - 0.45, 'scratch', -6)                 # that came out wrong
    at(off[15] + 0.06, 'cricket', -5, until=on[16])                # there he is
    song(on[16] - 0.05, off[16])
    at(off[16] + 0.05, 'ding', -4)                   # midnight, and nothing
    song(on[18], on[20] - 0.05, -1)
    at(off[20] + 0.02, 'rimshot', -5, until=on[21])
    at(off[21] + 0.30, 'sniff', -8), at(off[21] + 0.85, 'sniff', -8)   # the chef checks
    song(on[22], off[25] + 0.05, -2)
    at(off[25] + 0.38, 'fridge-door', 5, skip=1.15, until=on[26])
    at(off[26] + 0.04, 'crowd-gasp', -8, until=on[27])
    song(off[27] + 0.10, END)
