"""Both of Them, in the cartoon. Onion and Garlic, two people Pip has a past with, have to share one pan.

The pictures are flat/pip/both.js. What is claimed, and where it comes from, is in facts/pip-both.md.
"""
from drawn import film

FPS = 24
TITLE = 'Both of Them'
SHOW, FACTS = 'pip', 'facts/pip-both.md'
UNDERSTAND = ["both of Pip's exes are in one pan", 'Garlic goes first and burns', 'onion goes in first, garlic for the last minute', 'Onion does not ask for Pip back']
LINES, SHOTS, NOTES, END, cut, say = film('toon_both', start=0.35, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'ragtime-getdown', 0.0


def cues(real):
    """The song stops for a joke, a sad line and the fact. A sound only where the thing is seen."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, END)
