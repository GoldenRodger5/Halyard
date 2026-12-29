"""It's Fine, in the cartoon. Pip wants one kind word from Pearl, and the soup wants something nobody has asked.

The pictures are flat/pip/fine.js. What is claimed, and where it comes from, is in facts/pip-fine.md.
"""
from drawn import film

FPS = 24
TITLE = "It's Fine"
SHOW, FACTS = 'pip', 'facts/pip-fine.md'
UNDERSTAND = ['Pip wants Pearl to say it is good', 'the soup is dull and everybody reaches for salt', 'if it tastes dull, try lemon before more salt', 'Pearl says it is fine and Pip is overjoyed']
LINES, SHOTS, NOTES, END, cut, say = film('toon_fine', start=0.35, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'robot-gypsy-jazz', 0.0


def cues(real):
    """The song stops for a joke, a sad line and the fact. A sound only where the thing is seen."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[1] - 0.1)
    song(on[2], on[8] - 0.4, -1)
    at(on[8] - 0.5, 'bag-rustle', 0, until=on[8])         # Salt leans in
    song(on[8], on[10] - 0.1, -1)
    song(on[12], on[14] - 0.2, -2)
    at(off[17] + 0.08, 'splash', 0, until=on[18] - 0.05)  # the squeeze
    song(on[18], on[20] - 0.3)
    song(on[22], on[24] - 0.1, 1)
    song(on[25], on[27] - 0.1, -1)
    song(off[28] + 0.1, END)
