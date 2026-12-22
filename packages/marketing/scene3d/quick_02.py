"""Quick 2: The Spin Test. Two eggs, one lamp, and somebody has been in hot water.

What is claimed, and where it comes from, is in facts/pip-q2-spin-test.md.
"""
import math

import bpy

from kit import TAU, Cut, Mouths, box, clamp, empty, lathe, lerp, mat, settle, show, smooth, text, track, tube
from cast import LEG, S, Egg, reach
from lamp import LampStage, sway
from episode_01 import blink, shiver

FPS = 24
TITLE = 'The Spin Test'

LINES = [  # on the story clock; `cut` below sets when they are heard
    (0.75, 'One of you... has been in hot water.'),
    (3.90, 'It was him! It was him!'),
    (5.40, 'Only one way to find out.'),
    (9.00, 'Freeze! Nobody MOVE!'),
    (10.55, "I am frozen! I'm not moving!"),
    (12.65, "Your shell stopped. Your insides didn't!"),
    (15.15, "You're raw."),
    (16.75, 'Twelve minutes.'),
    (18.90, "You don't come back the same."),
    (21.95, 'Okay! Spin it. Stop it. Let go!'),
    (24.30, 'If it moves again, do not peel it.'),
    (27.05, "Wrong egg! Wrong egg! I'm raw! I'm raw!"),
    (32.05, "See? I'm raw."),
    (35.05, "I've been through worse."),
]
SPEAKERS = {1: 'raw', 4: 'raw', 7: 'boiled', 8: 'boiled', 13: 'boiled'}
say = Mouths('quick_02', LINES, SPEAKERS)
PUNCH = {'hot', 'him', 'out', 'freeze', 'move', 'moving', 'shell', 'insides', 'raw', 'twelve', 'minutes', 'same', 'spin', 'stop', 'go', 'again', 'peel', 'worse', 'wrong'}
NOTES = [(21.95, 26.45, [(21.95, 'On its side:'), (24.30, 'moves again = raw'), (25.10, 'stays still = boiled')])]

X = -1.6
SIDE = 1.12


class Stage(LampStage):
    def __init__(self):
        super().__init__()
        shell = lambda n: mat(n, (0.90, 0.80, 0.64), 0.42, sss=0.15, bump=(9, 0.07))
        self.raw, self.boiled = Egg('Raw', shell('raw')), Egg('Boiled', shell('boiled'))
        self.eggs += [self.raw, self.boiled]
        card, ink = mat('tag card', (0.98, 0.66, 0.03), 0.7), mat('tag ink', (0.04, 0.03, 0.04), 0.7)
        self.tags = []
        for word in ('RAW', 'BOILED'):  # evidence markers, so nobody has to remember which is which
            g = empty(word.lower())
            box((0, 0, 0.16), (0.86, 0.03, 0.32), card, 0.02, g)
            text(word, 0.23 if word == 'BOILED' else 0.26, ink, g, (0, -0.022, 0.08 if word == 'BOILED' else 0.07), 'lilita-one', 'CENTER')
            g.rotation_euler = (-0.22, 0, 0)
            self.tags.append(g)

    def tag(self, raw=None, boiled=None, y=-1.55):
        for g, side in zip(self.tags, (raw, boiled)):
            g.location = (X + (side if side is not None else 40), y, 0.0)

    def only(self, *things):
        super().only(*things)
        self.raw.show(self.raw in things)
        self.boiled.show(self.boiled in things)
        for g in self.tags:
            show(g, g in things)


def spot(side, **p):
    return {**dict(x=X + side * SIDE, y=-0.25, z=0, seated=True), **p}


# ── 1. The room ───────────────────────────────────────────────────────────
def shot_suspects(s, t):
    s.only(s.raw, s.boiled, s.pip)
    on = 0.22
    lamp = (1.0 if t > on else 0) * (0.25 if on + 0.07 < t < on + 0.14 else 1)
    s.room(lamp, sway(t) + 0.10 * math.exp(-t) * math.sin(t * 6))
    squint = track(t, (on, 1.0), (on + 0.5, 0.62), (1.3, 0.15))
    s.raw.pose(**spot(-1), lid=squint * 0.9 + blink(t, 2.0, 2.2), eye=1.08, lookx=track(t, (1.3, 0), (1.45, 0.8), (2.4, 0.8), (2.5, -0.5), (2.9, 0.9)), browa=-0.8, browh=0.5, smile=-0.5, mw=0.13, sq=shiver(t, 0.006), roll=shiver(t + 2, 0.008))
    s.boiled.pose(**spot(1), lid=max(squint * 0.95, 0.52) + 0.4 * blink(t, 2.6), browa=0.15, browh=-0.2, smile=-0.12, mw=0.13)
    s.pip.act(lambda q: dict(x=X + track(q, (0.5, -0.22), (3.0, 0.22)), y=0.95, z=0.05 * abs(math.sin(q * 5.2)), yaw=track(q, (0.6, 0.5), (1.5, 0.5), (1.75, -0.5), (3.0, -0.5)), pitch=0.10, lookx=track(q, (1.0, 0.5), (1.5, 0.5), (1.7, -0.5)), looky=-0.35, lid=0.38 + 0.5 * blink(q, 1.6), browa=0.45, browh=0.1, browr=0.5, smile=0.1, mw=0.15, open=0.34 * say(q), teeth=1, hl=(-0.35, 0.55, -0.30), hr=(0.35, 0.55, -0.30)), t)
    d = smooth(t, 0, 3.6)
    return (X, -9.0 + 0.9 * d, 1.75), (X, 0, 1.95), 40, 3.0, None


# ── 2. The first to talk ──────────────────────────────────────────────────
def shot_accuse(s, t):
    s.only(s.raw, s.boiled)
    s.room(1, sway(3.6 + t))
    s.raw.pose(**spot(-0.62), lid=0.06 + blink(t, 0.12), eye=1.14, lookx=track(t, (0.2, 0), (0.3, 0.9), (1.0, 0.9), (1.12, 0), (1.45, 0), (1.55, 0.6)), browa=-0.9, browh=0.8, smile=track(t, (1.1, -0.3), (1.3, 0.7)), mw=0.15, open=0.44 * say(3.6 + t, 'raw'), teeth=1, yaw=track(t, (0.2, 0), (0.35, 0.35), (1.0, 0.35), (1.2, 0)), sq=settle(t, 0.3, 0.07) if t > 0.3 else 0)
    s.boiled.pose(**spot(0.62), lid=0.52, yaw=track(t, (0.75, 0), (1.5, -0.55)), lookx=track(t, (0.6, 0), (0.9, -0.8)), browa=0.2, browh=-0.15, browr=0.35 * smooth(t, 1.0, 1.3), smile=-0.15, mw=0.13)
    return (X, -5.4 + 0.12 * t, 1.25), (X, 0, 0.98), 41, 2.4, None


def shot_decide(s, t):
    s.only(s.pip)
    s.room(1, sway(5.2 + t))
    crack = smooth(t, 0.2, 0.4)
    s.pip.act(lambda q: dict(x=X, y=-0.5, lid=0.34 + 0.6 * blink(q, 0.25, 1.7), browa=0.4, browr=0.6, smile=0.55, mx=0.04, mw=0.16, open=0.34 * say(5.2 + q), teeth=1, roll=0.05 * math.sin(q * 3), pitch=0.05, hl=(-0.20 - 0.10 * math.sin(q * 11) * crack, -1.02, -0.42), hr=(0.20 + 0.10 * math.sin(q * 11) * crack, -1.02, -0.42), sq=0.03 * math.sin(q * 11) * crack), t)
    return (X, -4.7 + 0.25 * t, 1.12), (X, 0, 1.12), 41, 2.4, None


# ── 3. The test ───────────────────────────────────────────────────────────
GO, HALT, FREE = 0.45, 1.95, 2.85


def turned(t):
    """How far round the raw one and the boiled one are."""
    fast = lambda q, top: top * (q - GO) if q > GO else 0
    boiled = fast(min(t, HALT), 4 * TAU / (HALT - GO))
    raw = fast(min(t, HALT), 3 * TAU / (HALT - GO))
    if t > FREE:  # the inside is still going, and takes the shell with it
        raw += 1.75 * (t - FREE) * smooth(t, FREE, FREE + 0.5)
    return raw, boiled


def shot_spin(s, t):
    s.only(s.pip, s.raw, s.boiled)
    s.room(1, sway(7.2 + t))
    a, b = turned(t)
    going = GO < t < HALT
    s.raw.pose(**spot(-1), yaw=a, roll=0.10 * math.sin(t * 13) * going, lid=0.05, eye=1.14, browa=-0.9, browh=0.8, smile=-0.35 if t < FREE else 0.2, mw=0.14, open=max(0.3 * going, 0.42 * say(7.2 + t, 'raw')), teeth=1, looky=0.2, sq=settle(t, HALT, 0.06, 20, 7) if t > HALT else 0)
    s.boiled.pose(**spot(1), yaw=b, lid=0.52 + 0.4 * blink(t, 3.9), browh=-0.15, smile=-0.12, mw=0.13, lookx=track(t, (3.3, 0), (3.6, -0.9)))

    def f(q):
        held = smooth(q, HALT - 0.10, HALT) * (1 - smooth(q, FREE, FREE + 0.12))
        flick = smooth(q, 0.15, 0.30) * (1 - smooth(q, GO, GO + 0.15))
        p = dict(x=X, y=0.35, lid=0.12 + blink(q, 1.2, 3.1), lookx=track(q, (0.6, 0), (0.75, -0.8), (1.2, -0.8), (1.35, 0.8), (1.75, 0.8), (1.88, 0), (3.0, 0), (3.12, -0.8)), looky=-0.15, browh=0.3 + 0.5 * smooth(q, 3.1, 3.3), browa=0.35 * held, browr=0.6 * smooth(q, 3.2, 3.5), smile=lerp(0.4, 0.1, held), mw=0.16, open=0.46 * say(7.2 + q), teeth=1, sq=-0.10 * flick + (settle(q, HALT, -0.10) if q > HALT else 0), yaw=-0.18 * smooth(q, 3.1, 3.4))
        for k, side in (('hl', -1), ('hr', 1)):
            rest = (side * 0.72, -0.72, -0.10)
            touch = reach(p, (X + side * (SIDE - 0.42), -0.42, 0.95))
            k_ = max(held, flick)
            p[k] = tuple(lerp(u, v, k_) for u, v in zip(rest, touch))
        return p

    s.pip.act(f, t)
    d = smooth(t, 2.7, 3.5)
    return (X - 0.35 * d, -7.9 + 0.9 * d, 1.75), (X - 0.35 * d, 0, 1.35), 41, 2.8, None


def shot_verdict(s, t):
    s.only(s.pip, s.raw, s.tags[0])
    s.tag(raw=-0.42 if t > 2.80 else None)
    s.tags[0].location.z = 0.5 * (1 - smooth(t, 2.80, 2.90))
    s.room(1, sway(12.4 + t))
    a = turned(5.2 + t)[0]
    told = 2.75
    s.raw.pose(**spot(-0.62), yaw=a * (1 - 0) if t < told else a, lid=0.06, eye=1.10, browa=-0.8, browh=0.7, smile=0.15, mw=0.12, looky=0.2)
    s.pip.act(lambda q: dict(x=X + 0.62, y=-0.25, yaw=-0.35, lookx=track(q, (0, -0.8), (2.4, -0.8), (2.55, 0), (3.6, 0)), lid=0.16 + blink(q, 1.2, 2.5) + 0.2 * smooth(q, 2.7, 2.9), browh=0.3, browr=0.5, browa=0.1, smile=0.35, mw=0.15, open=0.34 * say(12.4 + q), teeth=1, hl=(-0.75, -0.65, -0.05 + 0.10 * math.sin(q * 6)), hr=(0.62, 0.40, -0.35), roll=-0.05), t)
    return (X, -5.5 + 0.1 * t, 1.30), (X, 0, 0.74), 41, 2.4, None


# ── 4. What he saw ────────────────────────────────────────────────────────
def shot_boiled(s, t):
    s.only(s.boiled, s.tags[1])
    # The sign slides off before the camera is close enough to put it under the caption; his eyes follow it
    s.tag(boiled=3.2 * smooth(t, 1.75, 2.35) if t < 2.35 else None)
    s.room(lerp(1, 0.75, smooth(t, 1.5, 3.5)), sway(16.4 + t))
    s.boiled.pose(x=X, y=-0.2, seated=True, lid=track(t, (0, 0.52), (1.9, 0.52), (2.6, 0.34)) + 0.5 * blink(t, 1.75, 4.95), lookx=track(t, (0, 0), (1.6, 0.0), (2.0, 0.45)), looky=track(t, (1.6, 0), (2.0, 0.25)), pupil=lerp(1, 0.75, smooth(t, 2.0, 3.0)), browh=lerp(-0.1, 0.25, smooth(t, 1.8, 2.6)), browa=lerp(0.15, -0.35, smooth(t, 1.8, 2.6)), smile=-0.15, mw=0.14, open=0.32 * say(16.4 + t, 'boiled'), teeth=1, yaw=0.12 * smooth(t, 1.6, 2.4))
    d = smooth(t, 0.2, 4.8)
    return (X, lerp(-4.6, -3.0, d), 0.95), (X + 0.02, 0, lerp(0.40, 0.42, d)), 41, 2.4, None


# ── 5. How to do it at home ───────────────────────────────────────────────
def shot_home(s, t):
    """The real thing: an egg on its side, a hand, nothing up the sleeve."""
    s.only(s.pip, s.raw)
    s.room(0.3, sway(21.7 + t), dark=0.0)
    spin, stop, free = 0.35, 1.12, 1.95
    a = 2.5 * TAU * (min(t, stop) - spin) / (stop - spin) if t > spin else 0
    if t > free:
        a += 2.1 * (t - free) * smooth(t, free, free + 0.5)
    ex, ey = X + 0.55, -0.55
    # Lying down: the egg turns about the middle of its long side
    roll = math.pi / 2
    s.raw.pose(x=ex - S * math.cos(a), y=ey - S * math.sin(a), z=S * 0.82, roll=roll, yaw=a, lid=0.08, eye=1.1, browa=-0.7, browh=0.6, smile=-0.2, mw=0.12, open=0.15 * (spin < t < stop))

    def f(q):
        on = smooth(q, 0.12, 0.28) * (1 - smooth(q, spin + 0.05, spin + 0.2)) + smooth(q, stop - 0.10, stop) * (1 - smooth(q, free, free + 0.12))
        p = dict(x=X - 0.72, y=-0.25, yaw=0.22, lid=0.13 + blink(q, 1.5, 3.4), lookx=track(q, (0, 0.8), (2.35, 0.8), (2.5, 0.0), (3.3, 0), (3.45, 0.8), (4.0, 0.8), (4.15, 0)), looky=track(q, (0, -0.6), (2.35, -0.6), (2.5, 0), (3.3, 0), (3.45, -0.6), (4.0, -0.6), (4.15, 0)), browh=0.4, smile=0.5, mw=0.16, open=0.34 * say(21.7 + q), teeth=1, hl=(-0.85, -0.45, -0.30), roll=0.04 * math.sin(q * 4))
        rest, touch = (0.85, -0.62, 0.05), reach(p, (ex - 0.10, ey - 0.35, 1.02))
        p['hr'] = tuple(lerp(u, v, clamp(on)) for u, v in zip(rest, touch))
        return p

    s.pip.act(f, t)
    return (X - 0.02, -5.9 + 0.08 * t, 2.25), (X - 0.02, -0.2, 0.98), 41, 2.6, None


# ── 6. The wrong egg ──────────────────────────────────────────────────────
def shot_wrong(s, t):
    s.only(s.pip, s.raw, s.boiled, s.mitt.root, *s.tags)
    s.room(0.3, sway(26.5 + t), dark=0.0)
    s.tag(raw=-1.18, boiled=1.18)
    grab, lift, drop = 0.42, 0.62, 2.55
    up = track(t, (lift, 0), (1.15, 1.35, 'back'), (drop, 1.45), (drop + 0.45, 0, 'in'))
    s.mitt.pose(x=X + 0.55 + 0.05 * math.sin(t * 23) * (up > 0.4), y=-0.35, z=track(t, (0, 6.5), (grab, 2.75, 'out'), (lift, 2.72)) + up, tilt=0.10 + 0.06 * math.sin(t * 9) * (up > 0.4), yaw=0.15, grip=track(t, (0, -0.4), (grab, -0.4), (grab + 0.08, 0.9, 'back')))
    held = t > grab
    flail = math.sin(t * 27) * held
    s.pip.act(lambda q: dict(x=X + 0.05 * math.sin(q * 23) * (up > 0.4), y=-0.30, z=up, roll=0.12 * math.sin(q * 9) * (up > 0.4), lid=0.04, eye=1.16, pupil=0.85, browa=-0.9, browh=0.9, looky=track(q, (0.15, 0), (0.3, 0.9), (0.75, 0.9), (0.9, 0.2)), smile=-0.3, mw=0.17, open=max(0.50 * say(26.5 + q), 0.16 * held), teeth=1, hl=(-0.98, -0.3, 0.2 + 0.5 * flail), hr=(0.98, -0.3, 0.2 - 0.5 * flail), fl=(0, 0.16 * flail, 0.10 * abs(flail)), fr=(0, -0.16 * flail, 0.10 * abs(flail)), sq=track(q, (grab, 0), (grab + 0.08, -0.12), (lift + 0.1, 0.10), (1.3, 0.03))), t)
    look = clamp(0.3 + up * 0.5)
    s.raw.pose(**spot(-1.18), lid=0.06, eye=1.1, lookx=0.6, looky=look, browa=-0.8, browh=0.7, smile=-0.3, mw=0.12, open=0.10)
    s.boiled.pose(**spot(1.18), lid=0.50, lookx=-0.6, looky=look, browh=-0.1, smile=-0.12, mw=0.13)
    return (X, -8.0, 1.85), (X, 0, 1.60), 40, 3.0, None


SPUN, HELD = 0.25, 1.05


def shot_prove(s, t):
    """He tests himself, because nobody else is going to."""
    s.only(s.pip, s.mitt.root)
    s.room(0.3, sway(30.0 + t), dark=0.0)
    s.mitt.pose(x=X + 0.95 + 0.9 * smooth(t, 2.9, 3.6), y=0.25, z=4.55 + 2.5 * smooth(t, 2.9, 3.6), tilt=0.22 + 0.10 * smooth(t, 1.9, 2.3), yaw=0.15, grip=0.1)

    def turn(q):
        a = 4 * TAU * (min(q, HELD) - SPUN) / (HELD - SPUN) if q > SPUN else 0
        return a + (TAU * smooth(q, HELD + 0.35, HELD + 0.35 + 1.15) if q > HELD + 0.35 else 0)

    def f(q):
        going = SPUN < q < HELD
        still = HELD <= q
        proud = smooth(q, 2.05, 2.25)
        out = 1.0 if going else 0.9 if still else 0
        return dict(x=X, y=-0.3, yaw=turn(q), lid=lerp(0.05, 0.36, proud) + blink(q, 2.0), eye=1.08, browa=-0.4 * (1 - proud), browh=0.6, browr=0.6 * proud, smile=lerp(0.0, 0.8, proud), mw=0.15, open=max(0.34 * say(30.0 + q), 0.2 * going), teeth=1, hl=(lerp(-0.7, -1.05, out), lerp(-0.6, -0.1, out), lerp(0, 0.15, out)), hr=(lerp(0.7, 1.05, out), lerp(-0.6, -0.1, out), lerp(0, 0.15, out)), sq=settle(q, HELD, -0.12) if still else (-0.12 * smooth(q, 0.05, SPUN - 0.02) if q < SPUN else 0.05), roll=0.05 * math.sin(q * 21) * going)

    p = f(t)
    s.pip.pose(**p, sway=(0.38 * (SPUN < t < HELD) + 0.03 * math.sin(t * 5), 0.02))
    return (X, -5.9 + 0.12 * t, 1.65), (X, 0, 1.45), 41, 2.6, None


# ── 7. The right egg ──────────────────────────────────────────────────────
def shot_right(s, t):
    """The hand has been paying attention. Not that one. That one."""
    s.only(s.pip, s.raw, s.boiled, s.mitt.root, *s.tags)
    s.room(0.3, sway(33.6 + t), dark=0.0)
    s.tag(raw=-1.18, boiled=1.18)
    grab, lift = 1.12, 1.30
    rx = X + 1.18
    up = 3.6 * smooth(t, lift + 0.25, 3.0) ** 1.6 + 0.35 * smooth(t, lift, lift + 0.2)
    s.mitt.pose(x=track(t, (0, X - 1.6), (0.32, X - 0.72, 'out'), (0.66, X - 0.72), (grab - 0.12, rx + 0.55, 'back')), y=-0.35, z=track(t, (0, 5.5), (0.32, 3.45, 'out'), (0.66, 3.45), (0.86, 3.9), (grab - 0.12, 3.3), (grab, 2.72, 'in')) + up, tilt=0.10, yaw=0.15, grip=track(t, (0, -0.3), (grab, -0.4), (grab + 0.08, 0.9, 'back')))
    safe = smooth(t, 0.95, 1.35)
    s.raw.pose(**spot(-1.18), lid=lerp(0.04, 0.45, smooth(t, 1.5, 1.9)) + 0.4 * blink(t, 1.45), eye=1.16 - 0.12 * safe, lookx=track(t, (0.66, 0.2), (0.9, 0.9), (2.6, 0.9)), looky=track(t, (0.1, 0.5), (0.3, 0.95), (0.66, 0.95), (1.0, 0.3), (1.4, 0.1), (2.2, 0.8)), browa=-0.9 + 0.4 * safe, browh=0.9 - 0.4 * safe, smile=lerp(-0.5, 0.55, smooth(t, 1.4, 1.8)), mw=0.13, open=0.18 * (1 - safe), sq=track(t, (0.2, 0), (0.36, -0.12), (0.66, -0.12), (0.9, 0), (1.4, 0.05), (1.9, -0.05)), roll=shiver(t, 0.012 * (1 - safe)) + 0.10 * math.sin(3.2 * (t - 3.0)) * smooth(t, 3.0, 3.3))
    s.boiled.pose(**{**spot(1.18), 'z': up, 'seated': t < lift}, lid=0.50 + 0.4 * blink(t, 0.9), lookx=track(t, (0.3, -0.8), (0.8, -0.8), (1.0, 0)), looky=track(t, (0.9, 0), (1.05, 0.7), (1.25, 0.7), (1.4, 0)), browh=-0.1, browa=0.15, smile=-0.10, mw=0.14, open=0.34 * say(33.6 + t, 'boiled'), teeth=1, sq=track(t, (grab, 0), (grab + 0.08, -0.12), (lift + 0.1, 0.08), (1.8, 0)))
    s.pip.act(lambda q: dict(x=X, y=0.05, yaw=track(q, (0.3, -0.25), (0.7, -0.25), (1.05, 0.25), (3.0, 0.25)), lookx=track(q, (0.1, -0.7), (0.66, -0.7), (0.95, 0.8), (2.75, 0.8), (2.88, 0), (3.50, 0), (3.62, -0.75), (4.10, -0.75), (4.22, 0)), looky=track(q, (0, 0.7), (0.66, 0.7), (1.0, 0.4), (1.5, 0.2), (2.6, 0.9), (2.75, 0.9), (2.88, 0)), lid=0.12 + blink(q, 0.72, 2.80, 3.55) + 0.10 * smooth(q, 3.9, 4.2), browh=0.4 + 0.3 * smooth(q, 2.8, 2.95), browr=0.5 * smooth(q, 2.8, 2.95), smile=lerp(0.1, 0.55, smooth(q, 1.1, 1.4)), mw=0.14, hl=(-0.80, -0.62, -0.25), hr=(lerp(0.80, 0.95, smooth(q, 0.62, 0.8)), lerp(-0.62, -0.45, smooth(q, 0.62, 0.8)), lerp(-0.25, 0.30, smooth(q, 0.62, 0.8) * (1 - smooth(q, 1.2, 1.5))))), t)
    return (X, -8.0 + 0.3 * smooth(t, 0, 2.6), 1.85), (X, 0, 1.38), 40, 3.0, None


SHOTS = [
    ('suspects', 0.0, 3.60, shot_suspects),
    ('accuse', 3.60, 5.20, shot_accuse),
    ('decide', 5.20, 7.20, shot_decide),
    ('spin', 7.20, 12.40, shot_spin),
    ('verdict', 12.40, 16.40, shot_verdict),
    ('boiled', 16.40, 21.70, shot_boiled),
    ('home', 21.70, 26.50, shot_home),
    ('wrong', 26.50, 30.00, shot_wrong),
    ('prove', 30.00, 33.60, shot_prove),
    ('right', 33.60, 38.60, shot_right),
]
END = 38.75  # room after the last line: the boiled egg leaves, the raw one breathes out, Pip looks at us
cut = Cut(say, start=0.70, beats={3.60: 0.05, 5.20: 0.05, 7.20: 0.08, 7.65: 0.25, 10.05: 0.30, 12.40: 0.02, 16.40: 0.55, 21.70: 0.9500, 26.50: 0.10, 26.92: 0.26, 29.05: 0.10, 30.00: 0.45, 31.05: 0.75, 33.60: 0.30, 34.72: 0.70, 36.60: 0.35}, gaps=[
    0.0, 0.02, 0.05, 1.25, 0.15, 0.05, 0.40, 0.40, 0.55, 0.05, 0.02, 0.0, 0.50, 0.15])
LINES, SHOTS, NOTES, END = cut.apply(LINES, SHOTS, NOTES, END)


def score(m, a):
    from grooves import Groove  # needs the recordings, which drawing does not
    g = Groove(m, 60 / 112, 0.64)
    at = cut.play  # the band keeps its own time and only has to know when to stop
    night = lambda t, notes, gain=0.17, **k: g.line('saxello', at(t), notes, gain, 0.1, **k)
    # An office at midnight, until somebody has to answer a question
    g.noir(at(0.30), at(7.55))
    night(3.0, [(74, 0.4), (73, 0.3), (74, 0.8)], 0.13)
    g.chase(at(7.65), at(9.10))
    g.note('vibes', at(9.95), 50, 2.0, 0.20)
    g.noir(at(12.40), at(15.05), drums=False)
    # What he saw. No drums, and a saxophone that saw it too
    g.m.put('music', at(16.45), g.band('vibes').chord((53, 57, 60, 64), 3.0, roll=0.10), 0.30)
    night(17.95, [(69, 1.0), (68, 0.6), (65, 2.2)], 0.15, bend=-0.7)
    g.m.put('music', at(18.80), g.band('vibes').chord((53, 56, 60, 63), 3.2, roll=0.10), 0.28)
    # Lights on
    day = Groove(m, 60 / 126, 0.5)
    day.pool(at(21.75), at(26.45), full=False)
    g.chase(at(26.95), at(29.45), 65)
    g.note('vibes', at(30.10), 74, 1.6, 0.16)
    g.note('vibes', at(32.05), 81, 1.6, 0.18)
    # It knows which one it wants. The band knew all along
    g.noir(at(33.70), at(34.68), walk=False)
    g.noir(at(35.02), at(36.55))
    g.note('vibes', at(37.45), 74, 2.2, 0.14)
    night(36.50, [(62, 0.35), (57 + 12, 0.35), (74, 1.4)], 0.20, bend=-0.5)
    m = cut.mix(m)
    fx = lambda t, x, g=1.0, p=0.0: m.put('fx', t, x, g, p)
    # A lamp, a table
    fx(0.22, a.clack(1, 2200), 0.40), fx(0.24, a.squeak(240, 220, 0.5), 0.03)
    fx(3.90, a.squeak(700, 980, 0.12), 0.07, -0.3), fx(4.86, a.tick(), 0.18)
    [fx(5.55 + i * 0.28, a.clack(1, 2600 - 200 * i), 0.10) for i in range(4)]
    # Two tops
    s = 7.2
    fx(s + GO, a.whoosh(0.5, 300, 2600), 0.34, -0.3), fx(s + GO, a.whoosh(0.5, 260, 2400), 0.34, 0.3)
    for i in range(12):
        fx(s + GO + i * 0.125, a.scrub(0.09), 0.14, 0.5 * (-1) ** i)
    fx(s + HALT, a.thump(), 0.42)
    for i in range(3):
        fx(s + HALT + 0.28 + i * 0.28, a.tick(), 0.14)
    for i in range(20):  # the one that will not lie still
        fx(s + FREE + 0.30 + i * 0.29, a.scrub(0.16), 0.055, -0.4)
    fx(16.05, a.boing(200), 0.10)
    # Twelve minutes
    for i in range(9):
        fx(17.95 + i * 0.36, a.plop(1, 240 + 40 * (i % 3)), 0.05, 0.4 * (-1) ** i)
    # Lights on: the useful part
    fx(21.70, a.clack(1, 2000), 0.34)
    fx(22.05, a.whoosh(0.5, 300, 2400), 0.26, 0.2), fx(22.82, a.thump(), 0.26)
    for i in range(8):
        fx(23.80 + i * 0.30, a.scrub(0.16), 0.06, 0.2)
    # The hand
    fx(26.50, a.whoosh(0.42, 90, 900), 0.55), fx(26.92, a.thump(), 0.50)
    fx(29.50, a.thump(), 0.36)
    p = 30.0
    fx(p + SPUN, a.whoosh(0.7, 300, 4200), 0.40)
    fx(p + HELD, a.thump(), 0.38), fx(p + HELD + 0.4, a.scrub(0.9), 0.07)
    fx(p + 2.95, a.whoosh(0.5, 200, 2600), 0.24, 0.4)
    # And it comes back
    h = 33.6
    fx(h, a.whoosh(0.35, 90, 900), 0.45, -0.4)
    for i in range(3):
        fx(h + 0.38 + i * 0.13, a.tick(), 0.18)
    fx(h + 0.72, a.whoosh(0.28, 200, 1800), 0.34, 0.3), fx(h + 1.12, a.thump(), 0.55)
