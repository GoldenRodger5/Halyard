"""Short 4: The Disguise. One minute to eight, and Pip has a plan.

The champagne corks are real; see facts/pip-s4-disguise.md. The rest is Pip.
"""
import math

from kit import TAU, Cut, Mouths, ball, box, clamp, empty, hop, lathe, lerp, mat, settle, show, smooth, text, track, tube
from cast import Egg
from episode_01 import Stage as First, blink, shiver

FPS = 24
TITLE = 'The Disguise'

LINES = [  # on the story clock; `cut` below sets when they are heard
    (0.40, 'Nobody eats a ping-pong ball.'),
    (2.65, 'Big fella!'),
    (7.10, "I'm a genius."),
    (8.85, 'Before us, they used champagne corks!'),
    (13.05, 'Ha! What happened to the corks?'),
    (16.00, "It's game day! Game day!"),
    (18.05, 'What happens on game day?'),
    (19.95, 'They hit us! They hit us!'),
    (21.75, "I'm an egg! I'm an egg! I'm an egg!"),
    (27.55, 'Oh.'),
]
SPEAKERS = {1: 'ball', 3: 'ball', 5: 'ball', 7: 'ball'}
say = Mouths('short_04', LINES, SPEAKERS)
PUNCH = {'ping-pong', 'big', 'genius', 'champagne', 'corks', 'happened', 'game', 'hit', 'egg'}
OLD_FILM = {'corks': 'After dinner, 1880s'}  # finish.py ages this shot and writes on it
NOTES = []

X, FRONT, BACK = -1.6, 0.0, 0.98
SEATS = [(X - 1.06, FRONT), (X + 1.06, FRONT), (X - 1.02, BACK), (X + 0.02, BACK), (X + 1.04, BACK)]
R = 0.76  # a ball, in the units an egg is one tall in


class Pong(Egg):
    """A ping-pong ball. Same face as the eggs, no idea what a frying pan is."""

    radius = staticmethod(lambda z: math.sqrt(max(0.0, R * R - z * z)))

    def _shell(self, shell):
        ball((0, 0, 0), R, shell, self.mid, 64)


class Cork(Egg):
    """Straight from the bottle: a narrow stem, a wide head, and the same smile."""

    radius = staticmethod(lambda z: 0.60 + 0.20 * smooth(z, 0.30, 0.62) if z < 0.72 else 0.80 * math.sqrt(max(0.0, 1 - ((z - 0.72) / 0.30) ** 2)))

    def _shell(self, shell):
        zs = [-0.95 + 1.67 * i / 40 for i in range(41)] + [0.72 + 0.30 * math.sin(math.pi / 2 * i / 12) for i in range(1, 13)]
        lathe([(0, -0.95), (0.55, -0.95)] + [(self.radius(z), z) for z in zs[1:]], shell, self.mid, seg=72)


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

        self._parlour()

    def _parlour(self):
        """A dining table after the plates have gone, some time in the 1880s."""
        bark = mat('cork', (0.62, 0.42, 0.24), 0.95, bump=(24, 0.5), vary=(9, (0.34, 0.20, 0.10), 0.35, (1, 1, 1)))
        self.cork = Cork('Cork', bark)
        self.crumbs = [ball((0, 0, -9), (0.05 + 0.05 * ((i * 0.37) % 1), 0.05, 0.04 + 0.05 * ((i * 0.61) % 1)), bark, None, 10) for i in range(26)]
        g = self.parlour = empty('parlour', None, (X, 0, 0))
        box((0, 1.42, 4), (16, 0.1, 12), mat('wallpaper', (0.20, 0.14, 0.12), 0.95), 0.01, g)
        for i in range(-7, 8):
            box((i * 0.8, 1.36, 4), (0.10, 0.03, 12), mat('wall stripe', (0.33, 0.25, 0.20), 0.95), 0.01, g)
        frame = mat('gilt', (0.60, 0.42, 0.16), 0.4, metal=0.6)
        box((0, 1.34, 3.95), (1.5, 0.10, 1.8), frame, 0.06, g)
        box((0, 1.28, 3.95), (1.2, 0.06, 1.5), mat('portrait dark', (0.07, 0.05, 0.05), 0.7), 0.02, g)
        sit = empty('ancestor', g, (0, 1.22, 3.90))  # an ancestor, who is also an egg
        ball((0, 0, 0), (0.46, 0.05, 0.60), mat('ancestor', (0.86, 0.80, 0.70), 0.6), sit)
        for side in (-1, 1):
            ball((side * 0.15, -0.05, 0.12), (0.045, 0.02, 0.06), mat('ink', (0.03, 0.018, 0.03), 0.16, coat=1), sit, 12)
            tube([(side * 0.02, -0.06, -0.12), (side * 0.18, -0.07, -0.18), (side * 0.32, -0.05, -0.08)], 0.045, mat('whiskers', (0.12, 0.08, 0.06), 0.9), sit)
        box((0, -0.5, -0.02), (16, 5.0, 0.10), mat('table linen', (0.88, 0.86, 0.80), 0.95, bump=(40, 0.15)), 0.02, g)
        for i, (h, c) in enumerate(((1.02, (0.34, 0.06, 0.05)), (0.86, (0.08, 0.18, 0.12)), (1.10, (0.12, 0.10, 0.24)), (0.92, (0.40, 0.24, 0.10)), (1.05, (0.22, 0.05, 0.08)))):
            y = 0.95 - i * 0.42
            box((0, y, 0.03 + h / 2), (0.62, 0.34, h), mat(f'book {i}', c, 0.7), 0.03, g, (0, 0, 0.06 * (-1) ** i))
            for z in (0.22, 0.80):
                box((0, y, h * z), (0.645, 0.36, 0.04), frame, 0.01, g, (0, 0, 0.06 * (-1) ** i))
        glass = mat('bottle', (0.03, 0.09, 0.04), 0.12, coat=1)
        lathe([(0, 0), (0.42, 0), (0.44, 0.1), (0.44, 1.15), (0.34, 1.50), (0.17, 1.85), (0.15, 2.30), (0.19, 2.32), (0.19, 2.42), (0.13, 2.42)], glass, g, (-1.55, 0.75, 0.03))
        lathe([(0.445, 0.40), (0.445, 0.95)], mat('bottle label', (0.86, 0.80, 0.66), 0.8), g, (-1.55, 0.75, 0.03))
        wax = mat('candle', (0.92, 0.88, 0.76), 0.6, sss=0.2)
        lathe([(0, 0), (0.40, 0), (0.36, 0.08), (0.09, 0.16), (0.08, 0.90), (0.18, 0.95), (0.18, 1.02), (0, 1.02)], frame, g, (1.55, 0.75, 0.03))
        lathe([(0, 1.0), (0.10, 1.0), (0.10, 1.75), (0, 1.77)], wax, g, (1.55, 0.75, 0.03))
        ball((1.55, 0.75, 1.96), (0.06, 0.06, 0.13), mat('flame', (1.0, 0.75, 0.35), 0.5, emit=12), g, 16)
        lid = mat('cigar lid', (0.50, 0.28, 0.12), 0.7, bump=(14, 0.2))
        self.lids = []
        for side in (-1, 1):
            h = empty('player', None)
            box((0, 0, 0.92), (0.10, 0.95, 1.25), lid, 0.02, h)
            text('CIGARS', 0.25, mat('ink', (0.03, 0.018, 0.03), 0.16, coat=1), h, (-side * 0.056, 0, 0.92), 'lilita-one', 'CENTER', (math.pi / 2, 0, -side * math.pi / 2))
            ball((0, 0, 0.12), (0.26, 0.24, 0.24), mat('glove', (0.95, 0.92, 0.86), 0.55, sss=0.1), h, 32)
            tube([(side * 0.08, 0, 0.02), (side * 0.36, 0, -0.22)], 0.24, mat('shirt cuff', (0.95, 0.94, 0.90), 0.8), h)
            tube([(side * 0.34, 0, -0.20), (side * 2.6, 0, -1.2)], 0.34, mat('evening coat', (0.03, 0.03, 0.04), 0.9), h)
            self.lids.append(h)

    def only(self, *things):
        super().only(*things)
        self.cork.show(self.cork in things)
        old = self.parlour in things
        for g in (self.parlour, *self.lids, *self.crumbs):
            show(g, old)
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
    told = 1.88  # the ball next door has something to be proud of
    s.pip.act(lambda q: {**NEST, 'sq': track(q, (0, 0.05), (0.12, 0.06), (0.35, -0.06), (0.6, 0)), 'lid': lerp(0.42, 0.12, smooth(q, told, told + 0.15)) + blink(q, 0.15, told), 'browa': 0.1, 'browr': 0.7 - 0.7 * smooth(q, told, told + 0.2), 'browh': lerp(0.1, 0.5, smooth(q, told, told + 0.2)), 'smile': lerp(1.0, 0.5, smooth(q, told, told + 0.2)), 'mw': 0.15, 'mx': 0.05 * (1 - smooth(q, told, told + 0.2)), 'open': 0.35 * say(6.90 + q), 'teeth': 1, 'lookx': -0.9 * smooth(q, told, told + 0.13), 'yaw': -0.22 * smooth(q, told, told + 0.2)}, t)
    grin(s, t)
    lean = smooth(t, told - 0.12, told + 0.1)
    s.ball(0, 0.10 * abs(math.sin((t - told) * 8)) * lean, yaw=0.10 + 0.5 * lean, lookx=0.6 * lean, lid=0.05, open=0.42 * say(6.90 + t, 'ball'), teeth=1, smile=1.2, browh=0.5 + 0.4 * lean)
    s.k.light('day', centre=(X, 0))
    d = smooth(t, told - 0.2, told + 0.2)
    return (lerp(X, X - 0.45, d), lerp(-3.9, -4.6, d), 1.25), (lerp(X, X - 0.45, d), 0, 0.74), 41, 2.6, None


# ── 4. After dinner, some time in the 1880s ───────────────────────────────
HITS = (0.42, 0.98, 1.54, 2.10)


def shot_corks(s, t):
    """Three rallies, and then no more cork."""
    s.only(s.parlour, s.cork)
    side = 1.05
    for k, h in enumerate(s.lids):
        sx = -1 if k == 0 else 1
        swing = sum(track(t, (c - 0.26, 0), (c - 0.08, -0.45), (c + 0.03, 0.42), (c + 0.32, 0)) if c - 0.26 < t < c + 0.32 else 0 for n, c in enumerate(HITS) if n % 2 == k)
        h.location = (X + sx * (side + 0.55 - 0.34 * max(0, swing)), -1.05, 1.05)
        h.rotation_euler = (0, sx * (0.25 - swing), sx * 0.55)
    n = sum(t >= c for c in HITS)
    a, b = (HITS[n - 1] if n else -0.14), (HITS[n] if n < 4 else 9)
    u = clamp((t - a) / (0.56 if n < 4 else 1))
    way = 1 if n % 2 else -1  # off the left lid it flies right
    x = X + way * lerp(-side, side, u) * 0.78
    z = 1.02 + 1.10 * 4 * u * (1 - u) * 0.62 + 0.25
    hurt = n / 3
    if n < 4:
        since = t - a if n else 9
        roll = way * (0.5 + 1.0 * u) * min(1, n) * 0.45
        s.cork.pose(x=x, y=-1.05, z=z, seated=True, roll=roll, yaw=0.15 * way, smile=1.1, mw=0.20, teeth=1, open=0.16, lid=0.05 + 0.25 * hurt * (n > 1), lidr=0.05 + 0.55 * hurt * (n > 1), browh=0.6, browa=-0.5 * hurt, eye=1.05, lookx=0.7 * way, sq=-0.28 * math.exp(-since * 16) * (n > 0))
    else:
        s.cork.show(False)
    for i, c in enumerate(s.crumbs):  # a few at a time, then the lot
        born = HITS[0] if i < 2 else HITS[1] if i < 5 else HITS[2] if i < 9 else HITS[3]
        q = t - born
        if q < 0:
            c.location = (0, 0, -9)
            continue
        sx = -1 if born in HITS[::2] else 1
        big = born == HITS[3]
        vx, vz = -sx * (0.5 + 2.6 * ((i * 0.618) % 1)) * (1.0 if not big else 0.9), 0.6 + 3.0 * ((i * i * 0.271 + 0.1) % 1)
        c.location = (X + sx * side * 0.78 + vx * q, -1.15 - 0.4 * ((i * 0.71) % 1), max(0.08, 1.75 + vz * q - 4.2 * q * q))
        c.rotation_euler = (q * 5 + i, q * 7, i)
        k = 1.0 if not big else 1.7
        c.scale = tuple(k * v for v in (0.05 + 0.05 * ((i * 0.37) % 1), 0.05, 0.04 + 0.05 * ((i * 0.61) % 1)))
    s.k.light('day', to='dawn', u=0.4, centre=(X, 0))
    return (X, -8.9, 2.35), (X, 0, 1.90), 40, 4.0, None


# ── 5. Nobody says a word ─────────────────────────────────────────────────
def shot_smiles(s, t):
    s.only(s.box, s.pip, *s.balls)
    s.pip.wear(False)
    asked = 1.95
    s.pip.act(lambda q: {**NEST, 'lid': 0.12 + blink(q, 0.10, 2.05, 2.85), 'browr': 0.6 * (1 - smooth(q, 2.0, 2.2)), 'browa': -0.6 * smooth(q, 2.0, 2.3), 'browh': 0.4 + 0.3 * smooth(q, 2.0, 2.3), 'smile': lerp(0.25, -0.25, smooth(q, 1.9, 2.3)), 'mw': 0.14, 'open': 0.34 * say(12.80 + q), 'teeth': 1,
                             'lookx': track(q, (0, -0.9), (1.95, -0.9), (2.08, 0.9), (2.62, 0.9), (2.74, 0.0)), 'yaw': track(q, (0, -0.22), (1.95, -0.22), (2.15, 0.20), (2.62, 0.20), (2.80, 0))}, t)
    grin(s, t, lid=0.06, lookx=0.0)
    front = smooth(t, asked - 0.1, asked + 0.15)  # five heads turn to the front, and stay there
    stare = 1 - front
    s.ball(0, yaw=0.10 + 0.5 * stare, lookx=0.6 * stare, lid=0.06 + blink(t, 2.45), open=0.0, smile=1.1)
    s.ball(1, lid=0.06, smile=1.1, sq=0.0, looky=track(t, (2.45, 0), (2.55, 0.0)), pupil=1)
    if t > 3.12:
        up = smooth(t, 3.15, 3.25)
        for i in range(5):
            s.ball(i, 0.24 * abs(math.sin((t - 3.15) * 9)) * up, open=max(0.28 * up, 0.44 * say(12.80 + t, 'ball')), teeth=1, smile=1.2, lid=0.05, looky=0.3 * up)
    s.k.light('day', centre=(X, 0))
    d = smooth(t, 0.2, 3.1)
    return (X, lerp(-5.9, -5.2, d), 1.5), (X, 0, 1.0), 41, 2.6, None


# ── 6. The shadow of the bat ──────────────────────────────────────────────
def shot_bat(s, t):
    s.only(s.box, s.pip, s.bat, *s.balls)
    s.pip.wear(False)
    s.bat.location = (track(t, (0, X - 0.1), (0.9, X - 0.25, 'out'), (3.7, X - 0.30)), 0.35, track(t, (0, 6.2), (0.9, 3.05, 'out'), (2.70, 3.03), (3.7, 2.90)))
    s.bat.scale = (0.72, 0.72, 0.72)
    s.bat.rotation_euler = (0.10, track(t, (0, 1.2), (0.9, 0.72, 'back'), (2.4, 0.72), (2.62, 1.05), (2.85, 0.45, 'back')) + settle(t, 0.9, 0.05, 12, 4), 0.12)
    dread = smooth(t, 0.35, 0.8)
    s.pip.act(lambda q: {**NEST, 'lid': 0.05 + blink(q, 1.85), 'eye': 1 + 0.12 * dread, 'pupil': 1 - 0.25 * smooth(q, 2.9, 3.05), 'lookx': track(q, (0.3, 0), (0.45, 0.2), (0.85, 0.2), (1.0, -0.8), (2.6, -0.8), (3.0, -0.8), (3.15, 0)), 'looky': track(q, (0.3, 0), (0.5, 0.95), (0.85, 0.95), (1.0, 0.1), (3.0, 0.1), (3.2, 0)), 'browa': -0.8, 'browh': 0.5 + 0.3 * smooth(q, 2.9, 3.05), 'smile': -0.35, 'mw': 0.13, 'open': max(0.32 * say(17.10 + q), 0.10 * smooth(q, 2.95, 3.1)), 'teeth': 1, 'yaw': track(q, (0.85, 0), (1.05, -0.22), (3.0, -0.22), (3.2, 0)), 'sq': -0.05 * dread}, t)
    cheer = smooth(t, 3.02, 3.2)
    for i in range(1, 5):
        s.ball(i, 0.26 * abs(math.sin((t - 3.0) * 9 + i * 0.4)) * cheer, looky=0.7 * (1 - cheer), open=0.30 * cheer, lid=0.05)
    s.ball(0, 0.26 * abs(math.sin((t - 3.0) * 9)) * cheer, yaw=0.10 + 0.5 * (1 - cheer), lookx=0.6 * (1 - cheer), open=max(0.44 * say(17.10 + t, 'ball'), 0.3 * cheer), teeth=1, smile=1.3, lid=0.05)
    s.k.light('day', centre=(X, 0))
    return (X + 0.05, -7.4, 1.35), (X + 0.05, 0, 1.72), 39, 2.8, None


# ── 7. A change of plan ───────────────────────────────────────────────────
def shot_egg(s, t):
    s.only(s.box, s.pip, *s.balls)
    on = 0.78
    s.pip.wear(t > on)
    go = 3.78

    def f(q):
        shout = smooth(q, on + 0.05, on + 0.2)
        return dict(x=X, y=FRONT - 0.05, z=0.31 - 0.18 * (q > on) + (3.4 * ((q - go) / 0.3) if q > go else 0), seated=q < on, sq=track(q, (on - 0.22, 0), (on - 0.02, -0.20), (on + 0.14, 0.05, 'back'), (go - 0.18, 0), (go - 0.03, -0.24), (go + 0.05, 0.16)),
                    lid=lerp(0.03, 0.05, shout), eye=1.10 + 0.08 * shout, pupil=0.8, browa=-0.9, browh=0.7, smile=lerp(-0.2, 0.3, shout), mw=lerp(0.10, 0.17, shout), open=max(0.46 * say(20.80 + q), 0.12 * (1 - shout)), teeth=1, looky=0.5 * shout, lookx=track(q, (0.35, 0), (0.45, 0.25), (0.6, -0.25)) * (1 - shout),
                    hl=(-0.95, -0.3, 0.75 + 0.25 * math.sin(q * 24)) if q > on + 0.1 else (-0.70, -0.35, 0.60), hr=(0.95, -0.3, 0.75 - 0.25 * math.sin(q * 24)) if q > on + 0.1 else (0.70, -0.35, 0.60), roll=0.06 * math.sin(q * 24) * shout)

    s.pip.act(f, t)
    turn = smooth(t, on + 0.25, on + 0.45)
    for i in range(5):  # they have never seen one before
        side = 1 if SEATS[i][0] < X else -1
        s.ball(i, yaw=0.55 * side * turn, lookx=0.7 * side * turn, looky=0.3 * turn, smile=lerp(1.0, 0.0, turn), mw=lerp(0.17, 0.08, turn), open=0.14 * turn, lid=0.06 + blink(t, on + 0.3), browh=0.5 + 0.4 * turn)
    s.k.light('day', centre=(X, 0))
    d = smooth(t, on, on + 0.25)
    return (X, lerp(-4.0, -5.4, d), lerp(1.25, 1.55, d)), (X, 0, lerp(0.95, 1.22, d)), 41, 2.6, None


# ── 8. Safe ───────────────────────────────────────────────────────────────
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
                 lid=1 - 0.94 * known + 0.0, looky=0.55 * known * (1 - smooth(q, ring_at + 0.8, ring_at + 0.95)), lookx=track(q, (ring_at + 0.3, 0), (ring_at + 0.42, 1.0), (ring_at + 0.8, 1.0), (ring_at + 0.95, 0.0)), browh=0.2 + 0.4 * known, browa=-0.5, smile=lerp(1.2, 0.0, known), mw=lerp(0.18, 0.09, known), open=0.28 * say(24.80 + q), eye=1 + 0.10 * known,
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
    ('genius', 6.90, 10.00, shot_genius),
    ('corks', 10.00, 12.80, shot_corks),
    ('smiles', 12.80, 17.10, shot_smiles),
    ('bat', 17.10, 20.80, shot_bat),
    ('egg', 20.80, 24.80, shot_egg),
    ('hug', 24.80, 28.35, shot_hug),
]
END = 28.5
cut = Cut(say, start=0.3, beats={3.6: 0.35, 6.9: 2.2, 10.0: -1.1, 12.8: 0.45, 17.1: 0.1, 20.8: 0.1, 24.8: 0.45, 28.35: 0.9}, gaps=[0, 0.25, 0.05, 0.05, 0.05, 0.35, 0.45, 0.05, 0.05, 1.5])
LINES, SHOTS, NOTES, END = cut.apply(LINES, SHOTS, NOTES, END)

BAND = dict(low='tenor recorder', lead='alto recorder', top='glockenspiel', bed='bowed vibes')  # a spy film made at school


def score(m, a):
    m = cut.mix(m)
    # Each sound is placed against its own shot: (where it was drawn, where the shot is now)
    drawn = ((0.0, 0.0), (11.5, 17.1), (15.2, 20.8), (17.2, 24.4), (17.6, 24.8))

    def on(t):
        old, new = max(d for d in drawn if t >= d[0] - 0.02)
        return t - old + new

    straight = lambda bus: (lambda t, x, g=1.0, p=0.0: m.put(bus, t, x, g, p))
    mu = lambda t, x, g=1.0, p=0.0: m.put('music', on(t), x, g, p)
    fx = lambda t, x, g=1.0, p=0.0: m.put('fx', on(t), x, g, p)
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
    old, was = straight('music'), straight('fx')
    fx(8.80, a.plop(1, 700), 0.14, -0.4), mu(8.82, a.marimba(76), 0.10, -0.4)
    # Old film: a projector, a parlour piano, and a rally
    for i in range(int(2.75 / 0.083)):
        was(10.02 + i * 0.083, a.tick(), 0.035, 0.1)
    for i, n in enumerate((60, 67, 64, 67, 60, 67, 64, 67, 59, 67)):
        if 10.05 + i * 0.28 < 12.05:
            old(10.05 + i * 0.28, a.marimba(n + 12), 0.10, 0.2), old(10.05 + i * 0.28, a.pizz(n - 12), 0.16, -0.2)
    for i, h in enumerate(HITS):
        was(10.0 + h, a.clack(1, (1300, 1150, 1000, 800)[i]), (0.34, 0.36, 0.38, 0.55)[i], -0.4 if i % 2 == 0 else 0.4), was(10.0 + h, a.brush(), 0.12)
    was(12.12, a.thump(), 0.30)
    for i in range(6):
        was(12.35 + i * 0.07, a.tick(), 0.10, 0.4 * (-1) ** i)
    # Silence, and one clock
    for i in range(3):
        was(14.80 + i * 0.36, a.tick(), 0.12)
    was(15.10, a.squeak(520, 560, 0.10), 0.04)
    for i in range(6):
        was(16.0 + i * 0.349 / 2, a.plop(1, 620 + 70 * i), 0.08, 0.4 * (-1) ** i), old(16.0 + i * 0.349 / 2, a.marimba((76, 81, 73, 85, 78, 81)[i]), 0.06)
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
    for i in range(22):
        old(21.65 + i * 0.125, a.pizz((57, 64, 60, 64)[i % 4]), 0.24, 0.3 * (-1) ** i)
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
