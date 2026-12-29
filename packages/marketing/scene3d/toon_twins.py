"""The Twins, in the cartoon. Pip's cake is flat, because Baking Soda went in where her brother Baking Powder should have.

The pictures are flat/pip/twins.js. What is claimed, and where it comes from, is in facts/pip-twins.md.
"""
from drawn import film

FPS = 24
TITLE = 'The Twins'
SHOW, FACTS = 'pip', 'facts/pip-twins.md'
UNDERSTAND = ["Pip's cake is flat and the rival is watching", 'soda and powder get mixed up', 'baking soda needs something sour to rise, like buttermilk', 'Milk and her sister are talking again']
LINES, SHOTS, NOTES, END, cut, say = film('toon_twins', start=0.35, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'swingin-richards', 10.0


def cues(real):
    """The song stops for a joke, a sad line and the fact. A sound only where the thing is seen."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    at(on[0] - 0.25, 'bench-thud', 0, until=on[0])        # the flat cake
    song(on[1], on[2] - 0.1, -1)
    song(on[3], on[9] - 0.2)
    at(off[9] + 0.04, 'pops', 9, until=on[10])            # he rises alone
    song(on[12], on[15] - 0.4, -2)
    song(on[16], on[17] - 0.2, -2)
    at(off[17] + 0.06, 'pour', 2, until=on[18])
    song(on[18], off[19] + 0.4, 1)
    song(on[22], on[24] - 0.3, -3)
    song(on[25] + 0.2, END)
