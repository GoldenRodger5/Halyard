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
    song(0, END)
