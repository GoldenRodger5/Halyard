"""Don't Microwave the Egg, in the cartoon. Pearl thinks it is a stage, Bruno is right for once, and he has to run.

The pictures are flat/pip/microwave.js. What is claimed, and where it comes from, is in facts/pip-x6-microwave.md.
"""
from drawn import film

FPS = 24
TITLE = "Don't Microwave the Egg"
LINES, SHOTS, NOTES, END, cut, say = film('toon_microwave', start=0.35, hold=2.6, calm=True)
PUNCH = set()

TRACK, TRACK_FROM = 'fight-run', 30.0


def cues(real):
    """Only what is seen, recorded from the real thing."""
    at, song = real.at, lambda a, b, db=0.0: real.music(a, b, db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    song(0, on[1] - 0.2)
    song(on[2], on[3] - 0.2)
    song(on[4], on[5] - 0.2)
    at(on[5] - 0.34, 'swish', -6)
    song(on[7] - 0.2, on[8] - 0.3)
    song(on[9], on[10] - 0.2)
    song(on[12], on[14] - 0.15)
    at(on[13] - 0.50, 'swish', -4, until=on[13] - 0.03)
    at(on[15] - 0.36, 'microwave-beep', -4)
    at(off[15] + 0.04, 'microwave-hum', -3, until=on[16] - 0.04)
    song(on[17], off[20] + 0.05)
    song(on[21], off[21] + 1.28)
    at(off[21] + 0.12, 'big-swish', -4)
    at(off[21] + 1.20, 'microwave-door', -1)
    song(on[26], on[27] - 0.1)
    at(off[26] + 0.02, 'swish', -6)
    at(off[27] + 0.16, 'microwave-hum', -9, until=off[27] + 1.7)
    for u, skip in ((0.42, 0), (0.58, 1.2), (0.70, 3.7), (0.82, 4.7), (0.94, 2.2), (1.06, 4.2)):  # one recording, thick with pops
        at(off[27] + u, 'pops', 1, skip=skip, until=off[27] + 1.7)
    at(off[27] + 1.70, 'microwave-ding', -4, until=on[28] - 0.03)
    song(on[29] - 0.3, on[31] - 0.4)
    at(on[32] - 0.38, 'swish', -5)
    song(off[33] + 0.15, END)
