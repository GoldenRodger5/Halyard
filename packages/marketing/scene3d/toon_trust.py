"""Trust Issues, in the cartoon. The cast iron pan has not let anybody near her with soap since 1987.

The pictures are flat/pip/trust.js. What is claimed, and where it comes from, is in facts/pip-trust.md.
"""
from drawn import film

FPS = 24
TITLE = 'Nothing Sticks'
SHOW, FACTS = 'pip', 'facts/pip-trust.md'
UNDERSTAND = ['the pan will not be washed', 'it was the water in the sink that hurt her, not the soap', 'a little mild soap is fine on cast iron, but dry it right away', 'Pip earns the good pan']
LINES, SHOTS, NOTES, END, cut, say = film('toon_trust', start=0.12, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'yippee', 0.0


def cues(real):
    """The song stops for a joke, a sad line and the fact. A sound only where the thing is seen."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[2] - 0.3, -1)
    at(on[6] - 0.28, 'pops', 9, until=on[6])              # up he comes
    song(on[6], on[7] - 0.1)
    at(off[9] + 0.55, 'splash', -2, until=on[10])        # one drop
    song(on[10], on[12] - 0.2, -2)
    at(off[12] + 0.02, 'one-gasp', 0, skip=0.2, until=on[13])
    at(on[14] - 0.45, 'splash', 4, until=on[14])          # into the sink
    at(off[15] + 0.05, 'pour', -1, until=on[16] - 0.05)   # and nobody turns the tap off
    song(on[19], on[21] - 0.1, -3)
    song(on[21], on[22] - 0.2)
    at(off[23] + 0.10, 'rimshot', -5, until=on[24] - 0.3)
    song(on[24] - 0.1, on[25] - 0.1, -1)
    song(off[26] + 0.4, END)
