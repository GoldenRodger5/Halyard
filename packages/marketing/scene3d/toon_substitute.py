"""The Substitute, in the cartoon. A guest is allergic to eggs, so the family gives Pip's apron to a carton of egg substitute, who is made of egg.

The pictures are flat/pip/substitute.js. What is claimed, and where it comes from, is in facts/pip-substitute.md.
"""
from drawn import film

FPS = 24
TITLE = 'The Substitute'
SHOW, FACTS = 'pip', 'facts/pip-substitute.md'
UNDERSTAND = ['Pip is being replaced because a guest is allergic to eggs', 'the substitute turns out to be made of egg', 'most egg substitute is real egg white, so read the label', 'Pip gets the apron back, and a rival']
LINES, SHOTS, NOTES, END, cut, say = film('toon_substitute', start=0.12, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'roller-fever', 0.0


def cues(real):
    """The song stops for a joke, a sad line and the fact. A sound only where the thing is seen."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[3] - 0.1)
    at(on[3] - 0.45, 'swish', 0, until=on[3])             # he turns round
    song(on[4], on[6] - 0.1, -1)
    song(on[8], off[9] + 0.2, -3)
    song(on[10], on[11] - 0.1, -1)
    at(on[14] - 0.5, 'one-gasp', 1, skip=0.2, until=on[14])   # the label
    song(on[16] - 0.1, off[16], 0)
    at(off[16] + 0.05, 'steel', -1, until=on[17])         # the fork stops
    at(off[19] + 0.05, 'splash', 0, until=on[20])         # a clean pan
    song(on[20], on[22] - 0.3)
    song(on[24], END, -2)
