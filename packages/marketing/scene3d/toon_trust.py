"""Trust Issues, in the cartoon. The cast iron pan has not let anybody near her with soap since 1987.

The pictures are flat/pip/trust.js. What is claimed, and where it comes from, is in facts/pip-trust.md.
"""
from drawn import film

FPS = 24
TITLE = 'Trust Issues'
SHOW, FACTS = 'pip', 'facts/pip-trust.md'
UNDERSTAND = ['the pan will not be washed', 'it was the water in the sink that hurt her, not the soap', 'a little mild soap is fine on cast iron, but dry it right away', 'Pip earns the good pan']
LINES, SHOTS, NOTES, END, cut, say = film('toon_trust', start=0.35, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'yippee', 0.0


def cues(real):
    """The song stops for a joke, a sad line and the fact. A sound only where the thing is seen."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, END)
