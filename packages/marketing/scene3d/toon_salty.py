"""Too Salty, in the cartoon. Pip's first dinner party, and the lid comes off the salt.

The pictures are flat/pip/salty.js. What is claimed, and where it comes from, is in facts/pip-n6-salty.md.
"""
from drawn import film

FPS = 24
TITLE = 'Too Salty'
LINES, SHOTS, NOTES, END, cut, say = film('toon_salty', start=0.45, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'fight-run', 5.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[2] - 0.05, -1)
    at(off[2] + 0.45, 'splash', -6)                  # all of it
    at(off[2] + 0.62, 'crowd-gasp', -12)
    song(on[3] - 0.10, off[5], -1)
    song(on[6], on[7] - 0.05, -2)
    at(off[8] + 0.02, 'rimshot', -12)
    at(on[9] - 0.55, 'gasp', -12)
    song(on[10], off[11], -1)
    out, back = off[15] + 0.20, on[16] - 0.55        # the big finish has the song to itself
    run = lambda k: out + (back - out) * k
    song(on[15] + 0.50, run(0.68), 2)
    at(run(0.19) + 0.80, 'splash', -5)
    at(run(0.53) + 0.05, 'big-swish', -12)
    at(run(0.85) + 0.40, 'ding', -9)
    song(on[16], on[18] - 1.30, -1)
    at(on[18] - 1.25, 'swish', -11)                  # and on the back
    song(off[18] + 0.20, END)
