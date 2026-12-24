"""Christmas 1: The Eggnog. Pip is on the guest list. It is not a guest list.

Drawn in the cartoon only: the pictures are flat/pip/eggnog.js, this file holds the words and when they
are said. What is claimed, and where it comes from, is in facts/pip-x1-eggnog.md.
"""
from drawn import film

FPS = 24
TITLE = 'The Eggnog'
LINES, SHOTS, NOTES, END, cut, say = film('xmas_01', start=0.45, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'joy-to-the-world', 19.0  # an old carol over a lazy beat, from where the beat is in


def cues(real):
    """Only what is seen, recorded from the real thing. The song stops when the party does."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[4] - 0.55)
    at(on[2] + 0.02, 'swish', -14)
    song(off[4] + 0.05, off[5] + 0.02, -2)
    at(on[8] - 0.06, 'soft-chop', -8), at(on[8] + 0.02, 'press-through', -12)
    song(on[8], on[9] - 0.02), song(on[11] - 0.02, off[11] + 0.10)
    at(off[11] + 0.18, 'big-swish', -12, 0.4), at(off[11] + 0.46, 'wood-knock', -8)
    song(on[12] - 0.05, off[12] + 0.10, -2)
    at(off[12] + 0.40, 'splash', -5)
    song(on[13] - 0.15, off[13] + 0.12)
    at(on[17] + 0.05, 'wood-knock', -14)
    song(off[17] + 0.10, off[18] + 0.10, -4)
    at(off[19] + 0.32, 'spray', -9)
    at(off[21] + 0.16, 'fridge-door', -4), at(off[21] + 0.24, 'big-swish', -14)
    song(off[21] + 0.30, on[23] - 0.02), song(on[24], off[24] + 0.05, -3)
    song(on[27] - 0.30, on[28] - 0.05)
    at(on[28] - 0.04, 'swish', -10), at(off[28] + 0.12, 'wood-knock', -7)
    song(off[29] + 0.30, END)
    # The gags, each with one real sound (the owner, December 23: "some fitting sound effects")
    at(off[1] + 0.02, 'scratch', -5)           # "That's the ingredient list."
    at(on[5] - 0.05, 'gasp', -10)
    at(on[8] - 0.05, 'crowd-gasp', -13)        # "Did somebody say raw?!"
    at(off[14] + 0.05, 'rimshot', -10)         # "That has never happened before."
    at(off[21] - 0.02, 'gasp', -9)             # "You, honey."
    at(off[26] + 0.05, 'cricket', -7)          # "Nobody needs you."
    at(off[27] + 0.02, 'bell', -15)            # the nicest thing anyone ever said
    at(on[28] + 0.05, 'ding', -9)              # another list
