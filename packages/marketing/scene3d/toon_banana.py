"""The Banana, in the cartoon. Somebody in the fruit bowl is making everybody old.

The pictures are flat/pip/banana.js. What is claimed, and where it comes from, is in facts/pip-st4-banana.md.
"""
from drawn import film

FPS = 24
TITLE = 'The Banana'
LINES, SHOTS, NOTES, END, cut, say = film('toon_banana', start=0.45, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'friend-to-friend', 15.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, off[0] + 0.05)
    song(on[2] - 0.05, on[3] - 0.10, -2)
    song(on[5] - 0.38, on[6] - 0.05), song(on[7] - 0.08, on[8] - 0.05, -2)
    song(on[10] - 0.10, off[10] + 0.05, -2)
    at(off[13] + 0.24, 'wood-knock', 4), at(off[13] + 0.40, 'wood-knock', 3)
    at(off[17] + 0.03, 'swish', -5, until=on[18])
    at(off[18] + 0.02, 'bag-rustle', -5, until=on[19])         # into the bag
    song(on[19] - 0.26, on[22] - 0.25)
    song(on[22] - 0.20, off[23] + 0.05), song(on[24] - 0.12, off[25] + 0.05, -2)
    song(off[26] + 0.30, END)
    # The gags, each with one real sound (the owner, December 23: "some fitting sound effects")
    at(off[1] + 0.02, 'scratch', -6)
    at(off[2] + 0.02, 'gasp', -9, skip=0.22, until=on[3])
    at(off[19] + 0.02, 'rimshot', -5, until=on[20])
    at(on[22] - 0.33, 'bell', -9, until=on[22] + 0.02)
