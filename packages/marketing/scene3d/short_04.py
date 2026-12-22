"""Short 4: The Disguise. One minute to eight, and Pip has a plan.

Nothing in this one is a fact, and nothing needs a source.
"""
import math

from kit import TAU, Mouths, ball, box, clamp, empty, hop, lathe, lerp, mat, settle, show, smooth, text, track, tube
from cast import Egg
from episode_01 import Stage as First, blink, shiver

FPS = 24
TITLE = 'The Disguise'

LINES = [
    (0.55, 'Nobody eats a ping-pong ball.'),
    (2.60, 'Big fella.'),
    (7.15, "I'm a genius."),
    (9.00, 'Why is everyone so happy?'),
    (10.75, "It's game day!"),
    (12.45, 'What happens on game day?'),
    (14.35, 'They hit us!'),
    (16.15, "I'm an egg! I'm an egg!"),
    (20.35, 'Oh.'),
]
SPEAKERS = {1: 'ball', 4: 'ball', 6: 'ball'}
say = Mouths('short_04', LINES, SPEAKERS)
PUNCH = {'ping-pong', 'big', 'genius', 'game', 'hit', 'egg'}
NOTES = []

X, FRONT, BACK = -1.6, 0.0, 0.98
SEATS = [(X - 1.06, FRONT), (X + 1.06, FRONT), (X - 1.02, BACK), (X + 0.02, BACK), (X + 1.04, BACK)]
R = 0.76  # a ball, in the units an egg is one tall in


class Pong(Egg):
    """A ping-pong ball. Same face as the eggs, no idea what a frying pan is."""

    radius = staticmethod(lambda z: math.sqrt(max(0.0, R * R - z * z)))

    def _shell(self, shell):
        ball((0, 0, 0), R, shell, self.mid, 64)


class Stage(First):
    def __init__(self):
        super().__init__()
        white = mat('ball white', (0.93, 0.92, 0.88), 0.55, sss=0.1)
        orange = mat('ball orange', (0.95, 0.36, 0.05), 0.55, sss=0.1)
        self.balls = [Pong(f'Ball {i}', (white, orange, orange, white, white)[i]) for i in range(5)]
        kraft = mat('kraft', (0.52, 0.32, 0.16), 0.9, bump=(30, 0.25), vary=(6, (0.58, 0.38, 0.20), 0.3, (1, 1, 1)))
        dark = mat('kraft dark', (0.30, 0.17, 0.08), 0.95)
        g = self.box = empty('box')
        box((X, 0.48, 0.04), (3.42, 2.20, 0.06), dark, 0.01, g)
        box((X, FRONT - 0.62, 0.27), (3.42, 0.06, 0.50), kraft, 0.015, g)
        for sx in (-1, 1):
            box((X + sx * 1.71, 0.48, 0.36), (0.06, 2.24, 0.68), kraft, 0.015, g)
        box((X, 1.58, 0.80), (3.42, 0.06, 1.55), kraft, 0.015, g)
        text('PING-PONG', 0.40, mat('box ink', (0.62, 0.05, 0.03), 0.8), g, (X, FRONT - 0.655, 0.12), 'lilita-one', 'CENTER')
        b = self.bat = empty('bat')
        for y, c in ((-0.07, (0.70, 0.04, 0.03)), (0.07, (0.05, 0.04, 0.05))):
            lathe([(0, -0.05), (1.30, -0.05), (1.33, 0), (1.30, 0.05), (0, 0.05)], mat('rubber red' if y < 0 else 'rubber black', c, 0.75, bump=(60, 0.25)), b, (0, y, 0)).rotation_euler = (math.pi / 2, 0, 0)
        wood = mat('bat wood', (0.70, 0.45, 0.20), 0.5)
        lathe([(0, -0.04), (1.34, -0.04), (1.34, 0.04), (0, 0.04)], wood, b).rotation_euler = (math.pi / 2, 0, 0)
        box((0, 0, 1.95), (0.36, 0.22, 1.50), wood, 0.08, b)

    def only(self, *things):
        super().only(*things)
        for g in (self.box, self.bat):
            show(g, g in things)
        for b in self.balls:
            b.show(b in things)

    def ball(self, i, up=0.0, **p):
        x, y = SEATS[i]
        self.balls[i].pose(**{**dict(x=x, y=y, z=0.21 + 0.24 * (y > 0.5) + up, yaw=0.10 * (X - x), smile=1.0, mw=0.17, browh=0.5, lid=0.08), **p})


def grin(s, t, up=lambda i: 0.0, **p):
    """All five, wearing exactly the same expression."""
    for i in range(5):
        s.ball(i, up(i), **p)


NEST = dict(x=X, y=FRONT, z=0.31, seated=True)


# ── 1. Nobody will ever know ──────────────────────────────────────────────
def shot_hide(s, t):
    s.only(s.box, s.pip, *s.balls)
    duck = track(t, (0.10, 0), (0.24, -0.34), (0.30, -0.34), (0.46, 0, 'back'))
    s.pip.wear(t < 0.27)
    glance = track(t, (2.35, 0), (2.50, -0.9), (3.2, -0.9), (3.35, 0.1))
    s.pip.act(lambda q: {**NEST, 'sq': duck, 'yaw': track(q, (0.9, 0), (1.1, 0.12), (2.35, 0.08), (2.5, -0.22), (3.2, -0.22), (3.35, 0)), 'lookx': track(q, (0.5, 0), (0.62, 0.8), (0.95, 0.8), (1.05, -0.8), (1.45, -0.8), (1.55, 0), (2.35, 0), (2.48, -0.9), (3.2, -0.9), (3.32, 0)), 'lid': 0.14 + blink(q, 1.0, 1.5, 3.3), 'browa': -0.25, 'browh': 0.3 + 0.5 * smooth(q, 2.45, 2.6), 'smile': track(q, (2.3, 0.45), (2.6, -0.2), (3.2, -0.2), (3.4, 1.0)), 'mw': 0.15, 'mx': 0.04, 'open': 0.34 * say(q), 'teeth': 1}, t)
    turn = smooth(t, 2.2, 2.38) * (1 - smooth(t, 3.25, 3.4))
    grin(s, t)
    s.ball(0, yaw=0.10 + 0.55 * turn, lookx=0.7 * turn, looky=track(t, (2.4, 0), (2.7, 0.6), (3.0, -0.6), (3.2, 0)), lid=0.08 + blink(t, 2.3), open=0.38 * say(t, 'ball'), teeth=1)
    s.k.light('day', centre=(X, 0))
    d = smooth(t, 0, 3.6)
    return (X, -5.9 + 0.35 * d, 1.55), (X, 0, 0.98), 41, 2.8, None


# ── 2. The hand ───────────────────────────────────────────────────────────
def shot_hand(s, t):
    s.only(s.box, s.pip, s.mitt.root, *s.balls)
    s.pip.wear(False)
    mx = track(t, (0, X + 2.4), (0.45, X + 1.1, 'out'), (0.95, X + 1.1), (1.35, X + 0.15), (2.45, X + 0.10), (3.2, X - 3.4, 'in'))
    mz = track(t, (0, 6.4), (0.45, 3.95, 'out'), (1.35, 3.75), (1.75, 3.52), (2.45, 3.54), (3.2, 4.9, 'in'))
    s.mitt.pose(x=mx, y=-0.1, z=mz, tilt=track(t, (0, 0.25), (0.45, 0.04, 'back'), (1.0, 0.02), (1.35, 0.10), (1.75, -0.06), (2.10, 0.09), (2.45, 0.0), (2.75, 0.35)), swing=settle(t, 0.45, 0.05, 15, 4), yaw=0.15, grip=track(t, (0, 0), (1.4, 0), (1.75, -0.45), (2.45, -0.35), (2.6, 0)))
    # Everyone holds the same smile. One of them is working for it
    tense = smooth(t, 0.25, 0.5) * (1 - smooth(t, 2.75, 3.0))
    s.pip.act(lambda q: {**NEST, 'x': X + shiver(q, 0.006) * tense, 'smile': 1.25, 'mw': 0.21, 'open': 0.10 * tense, 'teeth': 1, 'browh': 0.5 + 0.4 * tense, 'browa': -0.7 * tense, 'lid': 0.06, 'eye': 1 + 0.12 * tense, 'lookx': track(q, (1.2, 0), (1.45, 0), (2.5, 0), (2.7, -0.8)), 'looky': track(q, (0.2, 0), (0.4, 0.9), (0.7, 0.9), (0.85, 0.0), (1.75, 0), (1.85, 0.95), (2.05, 0.95), (2.15, 0)), 'sq': -0.05 * tense}, t)
    grin(s, t, looky=0.35 * smooth(t, 0.2, 0.5), lookx=clamp((mx - X) * 0.4, -0.8, 0.8))
    s.k.light('day', centre=(X, 0))
    return (X + 0.05, -7.6, 1.25), (X + 0.05, 0, 1.72), 39, 2.8, None


# ── 3. A genius, briefly ──────────────────────────────────────────────────
def shot_genius(s, t):
    s.only(s.box, s.pip, *s.balls)
    s.pip.wear(False)
    party = 1.30

    def bounce(i, q=t):
        at = party + (0.0, 0.42, 0.18, 0.28, 0.10)[i]
        if q < at:
            return 0.0
        return 0.30 * abs(math.sin((q - at) * 7.2)) * min(1, (q - at) * 2)

    worry = smooth(t, 1.55, 1.85)
    s.pip.act(lambda q: {**NEST, 'sq': track(q, (0, 0.05), (0.12, 0.06), (0.35, -0.06), (0.6, 0)), 'lid': lerp(0.42, 0.06, worry) + blink(q, 0.15, 1.6), 'browa': lerp(0.1, -0.7, worry), 'browr': lerp(0.7, -0.7, worry), 'browh': lerp(0.1, 0.6, worry), 'smile': lerp(1.0, -0.2, worry), 'mw': 0.15, 'mx': 0.05 * (1 - worry), 'open': 0.35 * say(6.90 + q), 'teeth': 1,
                             'lookx': track(q, (1.45, 0), (1.6, -0.9), (1.95, -0.9), (2.1, 0.9), (2.55, 0.9), (2.7, 0), (3.6, 0), (3.75, -0.9)), 'looky': 0.35 * worry, 'yaw': track(q, (1.5, 0), (1.65, -0.15), (1.95, -0.15), (2.15, 0.15), (2.55, 0.15), (2.7, 0), (3.6, 0), (3.8, -0.25)), 'roll': 0.05 * math.sin(q * 9) * worry}, t)
    for i in range(5):
        up = bounce(i)
        s.ball(i, up, sq=0.10 * min(1, up * 8) - 0.06, open=0.22 * (t > party + 0.3), looky=0.4, lid=0.05, roll=0.16 * math.sin(t * 7.2 + i) * (t > party))
    hush = smooth(t, 3.55, 3.7)
    s.ball(0, bounce(0) * (1 - 0.6 * hush), yaw=0.10 + 0.5 * hush, lookx=0.6 * hush, lid=0.05, open=max(0.20 * (1 - hush) * (t > party), 0.42 * say(6.90 + t, 'ball')), teeth=1, smile=1.2)
    s.k.light('day', centre=(X, 0))
    d = smooth(t, 0.9, 1.6)
    return (X, lerp(-3.9, -5.6, d), lerp(1.2, 1.5, d)), (X, 0, lerp(0.92, 1.02, d)), 41, 2.6, None


# ── 4. The shadow of the bat ──────────────────────────────────────────────
def shot_bat(s, t):
    s.only(s.box, s.pip, s.bat, *s.balls)
    s.pip.wear(False)
    s.bat.location = (track(t, (0, X - 0.1), (0.9, X - 0.25, 'out'), (3.7, X - 0.30)), 0.35, track(t, (0, 6.2), (0.9, 3.05, 'out'), (2.70, 3.03), (3.7, 2.90)))
    s.bat.scale = (0.72, 0.72, 0.72)
    s.bat.rotation_euler = (0.10, track(t, (0, 1.2), (0.9, 0.72, 'back'), (2.4, 0.72), (2.62, 1.05), (2.85, 0.45, 'back')) + settle(t, 0.9, 0.05, 12, 4), 0.12)
    dread = smooth(t, 0.35, 0.8)
    s.pip.act(lambda q: {**NEST, 'lid': 0.05 + blink(q, 1.85), 'eye': 1 + 0.12 * dread, 'pupil': 1 - 0.25 * smooth(q, 2.9, 3.05), 'lookx': track(q, (0.3, 0), (0.45, 0.2), (0.85, 0.2), (1.0, -0.8), (2.6, -0.8), (3.0, -0.8), (3.15, 0)), 'looky': track(q, (0.3, 0), (0.5, 0.95), (0.85, 0.95), (1.0, 0.1), (3.0, 0.1), (3.2, 0)), 'browa': -0.8, 'browh': 0.5 + 0.3 * smooth(q, 2.9, 3.05), 'smile': -0.35, 'mw': 0.13, 'open': max(0.32 * say(11.50 + q), 0.10 * smooth(q, 2.95, 3.1)), 'teeth': 1, 'yaw': track(q, (0.85, 0), (1.05, -0.22), (3.0, -0.22), (3.2, 0)), 'sq': -0.05 * dread}, t)
    cheer = smooth(t, 3.02, 3.2)
    for i in range(1, 5):
        s.ball(i, 0.26 * abs(math.sin((t - 3.0) * 9 + i * 0.4)) * cheer, looky=0.7 * (1 - cheer), open=0.30 * cheer, lid=0.05)
    s.ball(0, 0.26 * abs(math.sin((t - 3.0) * 9)) * cheer, yaw=0.10 + 0.5 * (1 - cheer), lookx=0.6 * (1 - cheer), open=max(0.44 * say(11.50 + t, 'ball'), 0.3 * cheer), teeth=1, smile=1.3, lid=0.05)
    s.k.light('day', centre=(X, 0))
    return (X + 0.05, -7.4, 1.35), (X + 0.05, 0, 1.72), 39, 2.8, None


# ── 5. A change of plan ───────────────────────────────────────────────────
def shot_egg(s, t):
    s.only(s.box, s.pip, *s.balls)
    on = 0.78
    s.pip.wear(t > on)
    go = 2.12

    def f(q):
        shout = smooth(q, on + 0.05, on + 0.2)
        return dict(x=X, y=FRONT - 0.05, z=0.31 - 0.18 * (q > on) + (3.4 * ((q - go) / 0.3) if q > go else 0), seated=q < on, sq=track(q, (on - 0.22, 0), (on - 0.02, -0.20), (on + 0.14, 0.05, 'back'), (go - 0.18, 0), (go - 0.03, -0.24), (go + 0.05, 0.16)),
                    lid=lerp(0.03, 0.05, shout), eye=1.10 + 0.08 * shout, pupil=0.8, browa=-0.9, browh=0.7, smile=lerp(-0.2, 0.3, shout), mw=lerp(0.10, 0.17, shout), open=max(0.46 * say(15.20 + q), 0.12 * (1 - shout)), teeth=1, looky=0.5 * shout, lookx=track(q, (0.35, 0), (0.45, 0.25), (0.6, -0.25)) * (1 - shout),
                    hl=(-0.95, -0.3, 0.75 + 0.25 * math.sin(q * 24)) if q > on + 0.1 else (-0.70, -0.35, 0.60), hr=(0.95, -0.3, 0.75 - 0.25 * math.sin(q * 24)) if q > on + 0.1 else (0.70, -0.35, 0.60), roll=0.06 * math.sin(q * 24) * shout)

    s.pip.act(f, t)
    turn = smooth(t, on + 0.25, on + 0.45)
    for i in range(5):  # they have never seen one before
        side = 1 if SEATS[i][0] < X else -1
        s.ball(i, yaw=0.55 * side * turn, lookx=0.7 * side * turn, looky=0.3 * turn, smile=lerp(1.0, 0.0, turn), mw=lerp(0.17, 0.08, turn), open=0.14 * turn, lid=0.06 + blink(t, on + 0.3), browh=0.5 + 0.4 * turn)
    s.k.light('day', centre=(X, 0))
    d = smooth(t, on, on + 0.25)
    return (X, lerp(-4.0, -5.4, d), lerp(1.25, 1.55, d)), (X, 0, lerp(0.95, 1.22, d)), 41, 2.6, None


# ── 6. Safe ───────────────────────────────────────────────────────────────
def shot_hug(s, t):
    s.only(s.mitt.root, s.pip, s.k.clock)
    k = s.k
    land, ring_at = 0.28, 1.45
    k.clock.location = (X + 1.15, 1.25, 0)
    ring = smooth(t, ring_at + 0.06, ring_at + 0.12)
    k.minute.rotation_euler = (0, track(t, (ring_at - 0.14, -0.105), (ring_at, 0, 'back')), 0)
    k.hour.rotation_euler = (0, TAU * 8 / 12 - 0.008, 0)
    k.hammer.rotation_euler = (0, 0.62 * math.sin(t * 75) * ring, 0)
    k.clockbody.rotation_euler = (0, 0.045 * math.sin(t * 62) * ring, 0)
    k.clockbody.location = (0, 0, 1.35 + 0.035 * abs(math.sin(t * 44)) * ring)
    sag = settle(t, land, -0.10, 12, 5) if t > land else 0
    s.mitt.pose(x=X - 0.75, y=0.25, z=2.55 + sag, tilt=-0.06 + settle(t, land, 0.06, 12, 5) * (t > land), yaw=0.25, grip=track(t, (2.55, 0), (3.1, 0.35)))
    known = smooth(t, ring_at + 0.25, ring_at + 0.40)

    def f(q):
        u = clamp(q / land)
        p = dict(x=lerp(X + 1.7, X - 0.42, u), y=-0.62, z=lerp(0.55, 0.62, u) + hop(q, 0, land, 0.7) + sag, yaw=track(q, (land, -0.55), (ring_at + 0.9, -0.55), (ring_at + 1.15, 0.0)), roll=lerp(-0.35, -0.16, smooth(q, land, land + 0.15)),
                 lid=1 - 0.94 * known + 0.0, looky=0.55 * known * (1 - smooth(q, ring_at + 0.8, ring_at + 0.95)), lookx=track(q, (ring_at + 0.3, 0), (ring_at + 0.42, 1.0), (ring_at + 0.8, 1.0), (ring_at + 0.95, 0.0)), browh=0.2 + 0.4 * known, browa=-0.5, smile=lerp(1.2, 0.0, known), mw=lerp(0.18, 0.09, known), open=0.28 * say(17.60 + q), eye=1 + 0.10 * known,
                 hl=(-1.0, 0.30, 0.10), hr=(0.55, 0.05 - 0.75 * (1 - known), 0.05), fl=(0, 0.1, 0.05 * math.sin(q * 6)), fr=(0, 0.1, -0.05 * math.sin(q * 6)), sq=settle(q, land, -0.12) if q > land else 0.06)
        return p

    s.pip.act(f, t)
    s.pip.wear(True)
    s.k.light('day', centre=(X, 0))
    d = smooth(t, 1.9, 3.4)
    return (X + 0.05, -6.3 + 0.7 * d, 1.55), (X - 0.02, 0, 1.45), 41, 2.8, None


SHOTS = [
    ('hide', 0.0, 3.60, shot_hide),
    ('hand', 3.60, 6.90, shot_hand),
    ('genius', 6.90, 11.50, shot_genius),
    ('bat', 11.50, 15.20, shot_bat),
    ('egg', 15.20, 17.60, shot_egg),
    ('hug', 17.60, 21.15, shot_hug),
]
END = 21.3


def score(m, a):
    mu = lambda t, x, g=1.0, p=0.0: m.put('music', t, x, g, p)
    fx = lambda t, x, g=1.0, p=0.0: m.put('fx', t, x, g, p)
    # A spy, in cardboard
    fx(0.08, a.scrub(0.14), 0.24), fx(0.30, a.pop(420), 0.22)
    for i, n in enumerate((45, 48, 51, 50, 45, 48, 51)):
        mu(0.0 + i * 0.36, a.pizz(n), 0.28, -0.2)
        if i % 2:
            mu(i * 0.36, a.brush(), 0.06, 0.2)
    fx(2.38, a.squeak(520, 640, 0.10), 0.07, -0.4), mu(3.20, a.marimba(63), 0.12)
    # The hand: everything stops but the held note
    fx(3.60, a.whoosh(0.45, 90, 900), 0.55), mu(3.72, a.pad([33, 39, 45], 3.0), 0.44)
    for i in range(6):
        fx(4.15 + i * 0.36, a.tick(), 0.20)
    fx(5.35, a.squeak(300, 330, 0.30), 0.05)
    fx(6.12, a.whoosh(0.75, 200, 2600), 0.40, -0.4)
    # Genius
    mu(6.95, a.pad([57, 61, 64], 1.3), 0.26)
    for i, n in enumerate((69, 73, 76, 81)):
        mu(6.98 + i * 0.06, a.celesta(n), 0.10)
    # Balls. Each has one note and is delighted with it
    period = math.pi / 7.2
    for i, at in enumerate((0.0, 0.42, 0.18, 0.28, 0.10)):
        t = 8.20 + at + period
        while t < 11.35:
            fx(t, a.plop(1, 620 + 70 * i), 0.10, (-0.5, 0.5, -0.4, 0.0, 0.4)[i]), mu(t, a.marimba((76, 81, 73, 85, 78)[i]), 0.055, (-0.5, 0.5, -0.4, 0.0, 0.4)[i])
            t += period
    for i in range(7):
        mu(8.30 + i * period, a.pizz((45, 52, 50, 52, 45, 52, 50)[i]), 0.20, -0.2)
    # The bat
    fx(11.50, a.whoosh(0.9, 70, 700), 0.60), mu(12.05, a.pad([32, 38, 44], 2.6), 0.48), fx(12.38, a.thump(), 0.35)
    fx(13.98, a.whoosh(0.30, 300, 3400), 0.36, 0.3), fx(14.24, a.clack(1, 900), 0.30)
    fx(14.60, a.cheer(0.55), 0.20)
    for i in range(3):
        fx(14.72 + i * 0.17, a.plop(1, 760), 0.14, -0.4 + 0.4 * i)
    # One second of understanding
    for i in range(3):
        fx(15.32 + i * 0.16, a.tick(), 0.18)
    fx(15.96, a.pop(560), 0.40)
    for i in range(10):
        mu(16.05 + i * 0.125, a.pizz((57, 64, 60, 64)[i % 4]), 0.24, 0.3 * (-1) ** i)
    fx(17.28, a.boing(280), 0.26), fx(17.30, a.whoosh(0.35, 300, 4200), 0.36)
    # Safe
    fx(17.86, a.thump(), 0.40), fx(17.88, a.squeak(420, 520, 0.12), 0.07)
    mu(17.95, a.pad([57, 61, 64, 69], 1.2), 0.40)
    for i, n in enumerate((69, 73, 76, 81, 85)):
        mu(17.95 + i * 0.13, a.celesta(n), 0.10, -0.3 + 0.15 * i)
    # Eight
    ring = 19.11
    fx(ring, a.bell(1.15), 0.42, 0.35)
    mu(20.30, a.pizz(45), 0.34), mu(20.50, a.pizz(39), 0.36), fx(21.13, a.thump(), 0.7)
