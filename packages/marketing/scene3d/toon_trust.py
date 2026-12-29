"""Trust Issues, in the cartoon. The cast iron pan has not let anybody near her with soap since 1987.

The pictures are flat/pip/trust.js. What is claimed, and where it comes from, is in facts/pip-trust.md.
"""
from drawn import film

FPS = 24
TITLE = 'Nothing Sticks'
SHOW, FACTS = 'pip', 'facts/pip-trust.md'
UNDERSTAND = ['the pan will not be washed', 'it was the water in the sink that hurt her, not the soap', 'a little mild soap is fine on cast iron, but dry it right away', 'Pip earns the good pan']
LINES, SHOTS, NOTES, END, cut, say = film('toon_trust', start=0.35, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'yippee', 0.0


def cues(real):
    """The song stops for a joke, a sad line and the fact. A sound only where the thing is seen."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[2] - 0.1, -1)
    song(on[3], on[4] - 0.3, -2)
    at(on[8] - 0.28, 'pops', 9, until=on[8])              # up he comes
    song(on[8], on[9] - 0.1)
    at(off[11] + 0.55, 'splash', -2, until=on[12])        # one drop
    song(on[12], on[14] - 0.2, -2)
    at(off[14] + 0.02, 'one-gasp', 0, skip=0.2, until=on[15])
    at(on[16] - 0.45, 'splash', 4, until=on[16])          # into the sink
    at(off[17] + 0.05, 'pour', -1, until=on[18] - 0.05)   # and nobody turns the tap off
    song(on[21], on[23] - 0.1, -3)
    song(on[23], on[24] - 0.2)
    at(off[25] + 0.10, 'rimshot', -5, until=on[26] - 0.3)
    song(on[26] - 0.1, on[27] - 0.1, -1)
    song(off[28] + 0.4, END)
