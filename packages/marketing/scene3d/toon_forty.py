"""Dinner for Forty, in the cartoon. Pip says yes to forty people, makes one enormous pot, and it will not cool.

The pictures are flat/pip/forty.js. What is claimed, and where it comes from, is in facts/pip-forty.md.
"""
from drawn import film

FPS = 24
TITLE = 'Dinner for Forty'
SHOW, FACTS = 'pip', 'facts/pip-forty.md'
UNDERSTAND = ['Pip said yes to cooking for forty', 'the big pot of soup will not cool and a germ moves in', 'a big pot cools too slowly, so split it into shallow tubs and refrigerate', 'the family has bought a backup for Pip']
LINES, SHOTS, NOTES, END, cut, say = film('toon_forty', start=0.35, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'beach', 0.0


def cues(real):
    """The song stops for a joke, a sad line and the fact."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[3] - 0.1)
    song(on[4] - 0.4, on[6] - 0.1, -1)
    at(on[4] - 0.40, 'bench-thud', -2)                    # he lands
    at(off[5] + 0.40, 'splash', 4, until=on[6])
    song(on[7], on[10] - 0.1, -2)
    at(off[11] + 0.04, 'sizzle', 2, until=on[12] - 0.28)  # he never cools off
    at(on[12] - 0.28, 'splash', 4, until=on[12] + 0.05)
    song(on[12], on[18] - 0.4, -1)
    at(off[19] + 0.03, 'fridge-door', 3, skip=4.25, until=on[20])
    song(on[24] - 0.15, off[24])
    at(off[24] + 0.04, 'pour', 3, until=on[25] - 0.04)    # into the tubs
    song(on[25], on[27] - 0.1)
    at(on[31] - 0.38, 'big-swish', -1, until=on[31])
    song(off[31] + 0.15, END)
