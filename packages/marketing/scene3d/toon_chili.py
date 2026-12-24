"""The Chili, in the cartoon. Everybody agrees that he is hot. Pip would like some proof.

The pictures are flat/pip/chili.js. What is claimed, and where it comes from, is in facts/pip-st2-chili.md.
"""
from drawn import film

FPS = 24
TITLE = 'The Chili'
LINES, SHOTS, NOTES, END, cut, say = film('toon_chili', start=0.45, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'harsh-love', 0.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[3] - 0.05), song(on[4] - 0.10, off[5] + 0.02, -2)
    at(off[6] + 0.22, 'soft-chop', -3)
    song(on[9], on[10] - 0.12, -2)
    at(on[11] - 0.05, 'spray', -16)
    song(on[13] - 0.32, on[15] - 0.05), song(on[16] - 0.08, on[17] - 0.15, -2)
    song(on[19] - 0.05, on[21] - 0.05, -2), song(on[22] - 0.10, off[24] - 0.12)
    at(off[24] - 0.10, 'soft-chop', -3)
    song(on[26] - 0.12, off[26] + 0.10)
    song(off[27] + 0.64, END)
    # The gags, each with one real sound (the owner, December 23: "some fitting sound effects")
    at(on[0] - 0.02, 'crowd-gasp', -14)
    at(on[8] - 0.10, 'gasp', -9)
    at(off[10] + 0.02, 'rimshot', -10)
    at(on[13] - 0.20, 'scratch', -6)
    at(off[22] + 0.02, 'bell', -13)
    at(off[25] + 0.02, 'cricket', -8)
