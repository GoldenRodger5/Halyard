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
    song(0, off[1] + 0.05, -1)
    at(off[1] + 0.03, 'steel', -4, until=on[2])           # the forks
    at(off[2] + 0.42, 'splash', 2, until=on[3])          # all of it
    song(on[3] - 0.10, off[5], -1)
    at(off[5] + 0.12, 'splash', 2, until=on[6])          # he gets in
    song(on[6], on[7] - 0.05, -2)
    at(off[8] + 0.30, 'gulp', 1, until=on[9])
    song(on[10], off[11], -1)
    out, back = off[15] + 0.20, on[16] - 0.55        # the big finish has the song to itself
    run = lambda k: out + (back - out) * k
    song(on[15] + 0.50, run(0.68), 0)
    at(run(0.02), 'pour', 2, until=run(0.19))
    at(run(0.19) + 0.80, 'splash', 3, until=run(0.40))
    at(run(0.53) + 0.05, 'big-swish', -2, until=run(0.68))
    at(run(0.85) + 0.40, 'ding', -4, until=on[16])
    song(on[16], on[18] - 1.30, -1)
    at(on[18] - 1.05, 'swish', 0, until=on[18])          # and on the back
    song(on[18] - 0.05, off[18] + 0.35, -1)
    at(off[18] + 0.42, 'swish', -2, until=on[19])         # and under the fold
    at(off[19] + 0.25, 'cricket', -1, until=off[19] + 1.1)
    song(off[19] + 1.1, END)
