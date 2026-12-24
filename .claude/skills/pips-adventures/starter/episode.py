"""EPISODE_TITLE, in the cartoon. ONE SENTENCE: what Pip wants, and what goes wrong.

The pictures are flat/pip/NAME.js. What is claimed, and where it comes from, is in facts/pip-NAME.md.
"""
from drawn import film

FPS = 24
TITLE = 'EPISODE_TITLE'
SHOW, FACTS = 'pip', 'facts/pip-NAME.md'
UNDERSTAND = ['WHO wants WHAT', 'what goes wrong', 'the one fact, and why it is true', 'where this leaves Pip']  # what a stranger must be able to say back
LINES, SHOTS, NOTES, END, cut, say = film('toon_NAME', start=0.35, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'SONG', 0.0  # from real/sources.json, and one no other episode has: `pip.py status` lists the free ones


def cues(real):
    """The song stops for a joke, a sad line and the fact. A sound only where the thing is seen."""
    song = lambda a, b, db=0.0: real.music(a, b, db - 3)  # noqa: E731
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[2] - 0.4)
    # real.at(off[6] + 0.1, 'splash', -5, until=on[7] - 0.05)   # in the gap, then check it with effects.py
    song(on[5], on[6] - 0.1, -2)
    song(off[7] + 0.15, END)
