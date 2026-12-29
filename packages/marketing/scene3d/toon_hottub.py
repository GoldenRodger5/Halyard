"""The Hot Tub, in the cartoon. The job goes to somebody young and fresh, and he will not let go of his shell.

The pictures are flat/pip/hottub.js. What is claimed, and where it comes from, is in facts/pip-hottub.md.
"""
from drawn import film

FPS = 24
TITLE = 'The Hot Tub'
SHOW, FACTS = 'pip', 'facts/pip-hottub.md'
UNDERSTAND = ['Pip picks the new egg over the older one', 'the fresh egg peels in chunks', 'older eggs peel more easily when boiled', 'Dolores gets the job']
LINES, SHOTS, NOTES, END, cut, say = film('toon_hottub', start=0.35, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'sweet-you', 0.0


def cues(real):
    """The song stops for a joke, a sad line and the fact. A sound only where the thing is seen."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[3] - 0.1)
    song(on[4], off[4] + 0.1, -1)
    at(on[6] - 0.42, 'splash', 4, until=on[6])            # in he gets
    song(on[6], on[9] - 0.6, -1)
    at(off[8] + 0.06, 'ding', -3, until=on[9])            # ten minutes
    at(off[10] + 0.04, 'crunch', 1, until=on[11])         # the first piece of shell
    at(off[12] + 0.02, 'crunch', 3, until=on[13])
    song(on[14] - 0.4, on[15] - 0.1, -4)
    song(on[19], off[20] + 0.4, -3)
    at(off[21] + 0.08, 'crunch', 3, until=on[22] - 0.2)   # hers, in one go
    song(on[22] - 0.1, on[23] - 0.3)
    song(on[24], on[26] - 0.2, -1)
    at(on[28] - 0.55, 'bench-thud', 1, until=on[28])      # the pan sits down
    song(off[29] + 0.35, END)
