"""Star 4: The Banana. He only tells people to grow up.

What is claimed, and where it comes from, is in facts/pip-st4-banana.md. He has no
device: the cloud is his breath, because it really is, and because an app that
sees a vape may show the film to nobody.
"""
import math
import random

import bpy

from kit import TAU, Cut, Mouths, ball, box, clamp, empty, hop, lathe, lerp, mat, settle, show, smooth, text, track, tube
from cast import S, Egg, reach
from episode_01 import Stage as First, blink, shiver
from fruit import GREEN, Avocado

FPS = 24
TITLE = 'The Banana'

LINES = [
    (0.30, 'When I grow up, I wanna be a'),
    (2.90, 'I have a mortgage.'),
    (5.00, 'He was a BABY! Ten seconds ago!'),
    (7.60, 'My KNEES!'),
    (9.40, 'Where is that coming from?'),
    (11.60, 'Heyyy.'),
    (13.20, 'Are you VAPING?'),
    (14.60, "That's just my breath, bro."),
    (17.00, "It's a gas! It's called ethylene."),
    (19.40, 'And it tells every fruit around him to ripen. NOW!'),
    (23.00, 'I just... tell people to grow up.'),
    (25.60, 'Out of the bowl! Goodbye!'),
    (27.90, 'Cold, man.'),
    (30.00, "I'm never going to be ready."),
    (32.00, 'Tacos are in TWO DAYS!'),
    (34.60, '...Hey. Breath guy.'),
    (36.60, 'One ripe banana. One paper bag. Fold it shut!'),
    (40.60, 'So. What do you do?'),
    (42.00, "I'm hard to get to know."),
    (44.80, "I'm ready."),
    (47.30, 'Heyyy.'),
    (49.00, 'Oh, no.'),
]
SPEAKERS = {0: 'baby', 1: 'grown', 3: 'peach', 5: 'banana', 7: 'banana', 10: 'banana', 12: 'banana', 13: 'rock', 17: 'banana', 18: 'rock', 19: 'rock', 20: 'banana'}
say = Mouths('star_04', LINES, SPEAKERS)
PUNCH = {'mortgage', 'baby', 'knees', 'heyyy', 'vaping', 'breath', 'gas', 'ethylene', 'ripen', 'now', 'out', 'goodbye', 'cold', 'never', 'tacos', 'days', 'banana', 'bag', 'shut', 'hard', 'ready', 'no'}
NOTES = [(36.6, 40.3, [(36.6, 'Ripe banana + paper bag'), (38.2, 'Took a test kitchen under two days')])]

X = -1.6
FAR = X + 6.0   # the far end of the counter
BAG = 40.0      # inside the bag
GAS = 70.0      # where a smell can be seen


# ── Who is in it ──────────────────────────────────────────────────────────
def bend(z):
    return 0.20 * z * z - 0.10


def stout(z):
    u = clamp((z + 1.45) / 2.95)
    return 0.60 * smooth(u, -0.10, 0.22) * (1 - 0.72 * smooth(u, 0.70, 1.0)) + 0.02


class Banana(Egg):
    """Has nowhere to be."""

    radius = staticmethod(stout)

    def skin(self, x, z, lift=0.0):
        r = self.radius(z)
        return (x + bend(z), -math.sqrt(max(0.0, r * r - x * x)) - lift, z)

    def _shell(self, shell):
        self.peel = shell
        o = lathe([(0, -1.46)] + [(stout(-1.45 + 2.95 * k / 70), -1.45 + 2.95 * k / 70) for k in range(71)] + [(0, 1.5)], shell, self.mid, seg=90)
        for v in o.data.vertices:
            x, y, z = v.co
            k = 1 + 0.045 * math.cos(5 * math.atan2(y, x) + math.pi / 2)  # five soft edges
            v.co = (x * k + bend(z), y * k, z)
        stem = mat('stem', (0.34, 0.30, 0.07), 0.6)
        tube([(bend(1.42), 0, 1.40), (bend(1.60), 0, 1.62), (bend(1.75) + 0.06, 0, 1.86)], 0.13, stem, self.mid, [1.2, 0.85, 1.1])
        tip = mat('tip', (0.06, 0.04, 0.03), 0.7)
        ball((bend(-1.45), 0, -1.45), (0.10, 0.10, 0.08), tip, self.mid, 16)
        rnd = random.Random(4)
        for _ in range(46):
            z, x = rnd.uniform(-1.25, 1.15), rnd.uniform(-0.5, 0.5)
            r = stout(z)
            if abs(x) > r * 0.92 or (abs(x) < 0.46 and -0.45 < z < 0.50):
                continue
            k = rnd.uniform(0.012, 0.045)
            ball(self.skin(x, z, -0.003), (k, 0.008, k * rnd.uniform(0.7, 1.8)), tip, self.mid, 8)

    def __init__(self, name, shell, **more):
        super().__init__(name, shell, **more)
        self.mid.location.z = 1.45
        dark = mat('shades', (0.012, 0.012, 0.016), 0.06, coat=1)
        self.shades = empty('shades', self.mid)
        for s in (-1, 1):
            o = ball((s * 0.25, -0.60, 0), (0.215, 0.05, 0.155), dark, self.shades, 32)
            o.rotation_euler = (0, s * 0.12, 0)
        tube([(-0.10, -0.63, 0.04), (0, -0.65, 0.06), (0.10, -0.63, 0.04)], 0.022, dark, self.shades)
        for s in (-1, 1):
            tube([(s * 0.42, -0.58, 0.04), (s * 0.60, -0.36, 0.06), (s * 0.60, 0.0, 0.08)], 0.022, dark, self.shades)

    def wear(self, down):
        """Shades: 1 over the eyes, 0 pushed up on what would be his forehead."""
        show(self.shades, not self.hidden)
        z = lerp(0.62, 0.15, down)
        self.shades.location = (bend(z), lerp(0.03, -0.04, down), z)
        self.shades.rotation_euler = (lerp(-0.45, 0, down), 0, 0)


class Peach(Egg):
    radius = staticmethod(lambda z: 0.92 * math.sqrt(max(0.0, 1 - (z / 0.88) ** 2)) if abs(z) < 0.88 else 0.0)

    def _shell(self, shell):
        self.peel = shell
        o = ball((0, 0, 0), (0.92, 0.92, 0.88), shell, self.mid, 80)
        leaf = mat('leaf', (0.12, 0.34, 0.06), 0.5, sss=0.2)
        tube([(0, 0, 0.82), (0.03, 0, 1.02)], 0.05, mat('stem', (0, 0, 0)), self.mid)
        l = ball((0.24, -0.02, 1.04), (0.27, 0.11, 0.035), leaf, self.mid, 24)
        l.rotation_euler = (0.3, -0.35, 0)

    def __init__(self, name, shell, **more):
        super().__init__(name, shell, **more)
        self.years = empty('years', self.mid)
        line = mat('peach line', (0.50, 0.14, 0.06), 0.8)
        for z in (0.55, 0.62):
            tube([self.skin(-0.28 + 0.08 * j, z + 0.012 * math.sin(j * 2.1), 0.004) for j in range(8)], 0.013, line, self.years)
        for s in (-1, 1):
            tube([self.skin(s * 0.13, -0.10, 0.004), self.skin(s * 0.27, -0.20, 0.004), self.skin(s * 0.30, -0.36, 0.004)], 0.014, line, self.years)
            tube([self.skin(s * 0.13, -0.06, 0.02), self.skin(s * 0.25, -0.11, 0.03), self.skin(s * 0.37, -0.06, 0.02)], 0.022, line, self.years)
        bruise = mat('bruise', (0.30, 0.09, 0.03), 0.6)
        for x, z, k in ((-0.62, 0.35, 0.12), (0.60, -0.42, 0.15), (-0.45, -0.58, 0.10)):
            ball(self.skin(x, z, -0.03), (k, 0.05, k * 0.8), bruise, self.years, 18)
        glass = mat('specs', (0.75, 0.55, 0.20), 0.2, metal=1)
        for s in (-1, 1):
            tube([(s * 0.25 + 0.20 * math.cos(a), -0.93, -0.02 + 0.13 * math.sin(a)) for a in [TAU * k / 20 for k in range(21)]], 0.016, glass, self.years)


class Stage(First):
    def __init__(self):
        super().__init__()
        self.banana = Banana('Banana', mat('peel', (0.93, 0.60, 0.05), 0.42, sss=0.15, coat=0.15, bump=(5, 0.08)), blush=(0.95, 0.42, 0.08))
        self.baby = Avocado('Baby', mat('avocado', GREEN, 0.42, coat=0.35, bump=(17, 0.55)), blush=(0.42, 0.55, 0.12))
        self.rock = Avocado('Rock', mat('hard avocado', GREEN, 0.42, coat=0.35, bump=(17, 0.55)), blush=(0.42, 0.55, 0.12), limbs=True)
        self.peach = Peach('Peach', mat('peach', (0.92, 0.17, 0.10), 0.75, sss=0.2, sheen=0.4, vary=(1.6, (0.96, 0.46, 0.10), 0.4, (1, 1, 1))), blush=(0.95, 0.20, 0.10))
        self.eggs += [self.banana, self.baby, self.rock, self.peach]
        self.bunch = empty('bunch')
        self.crowd = []
        for i in range(4):
            b = Banana(f'Banana {i}', self.banana.peel, blush=(0.95, 0.42, 0.08))
            self.crowd.append(b)
        self.eggs += self.crowd
        self._bowl(), self._bag(), self._gas()
        fog = mat('ethylene', (0.93, 0.92, 0.70), 1.0, alpha=0.17, emit=0.05)
        self.puffs = [ball((0, 0, -9), 0.2, fog, seg=14) for _ in range(60)]
        rnd = random.Random(6)
        self.seeds = [tuple(rnd.random() for _ in range(4)) for _ in self.puffs]

    def _bowl(self):
        g = self.dish = empty('fruit bowl', None, (X, 0.2, 0))
        glaze = mat('fruit bowl', (0.10, 0.22, 0.42), 0.18, coat=1, vary=(4, (0.14, 0.32, 0.55), 0.25, (1, 1, 1)))
        lathe([(0, 0.0), (0.75, 0.0), (0.80, 0.05), (0.72, 0.12), (1.25, 0.20), (1.68, 0.42), (1.80, 0.62), (1.74, 0.64), (1.60, 0.46), (1.20, 0.28), (0, 0.20)], glaze, g, seg=96)
        lathe([(1.81, 0.60), (1.805, 0.66), (1.74, 0.665)], mat('bowl rim', (0.92, 0.80, 0.55), 0.3, coat=0.8), g, seg=96)

    def _bag(self):
        g = self.bag = empty('bag')
        paper = mat('kraft', (0.52, 0.32, 0.16), 0.9, bump=(3.2, 0.7))
        inner = mat('kraft inside', (0.20, 0.11, 0.05), 0.95)
        for y in (-0.62, 0.62):
            box((0, y, 1.0), (2.3, 0.03, 2.0), paper, 0.0, g)
        for x in (-1.15, 1.15):
            box((x, 0, 1.0), (0.03, 1.24, 2.0), paper, 0.0, g)
        box((0, 0, 0.03), (2.3, 1.24, 0.04), inner, 0.0, g)
        n = 46  # pinked along the top
        for y in (-0.62, 0.62):
            for i in range(n):
                x = -1.15 + 2.3 * (i + 0.5) / n
                o = box((x, y, 2.00), (0.036, 0.028, 0.036), paper, 0.0, g)
                o.rotation_euler = (0, math.pi / 4, 0)
        self.fold = box((0, 0, 2.0), (2.34, 1.28, 0.14), paper, 0.03, g)
        text('TACO NIGHT', 0.42, mat('marker', (0.04, 0.03, 0.05), 0.7), g, (0, -0.642, 1.0), 'caveat-brush', 'CENTER')
        h = self.inbag = empty('in bag', None, (BAG, 0, 0))
        box((0, 1.1, 2), (7, 0.1, 7), inner, 0, h)
        for s in (-1, 1):
            o = box((s * 1.9, 0, 2), (0.1, 5, 7), inner, 0, h)
        box((0, 0, -0.05), (7, 6, 0.1), inner, 0, h)

    def _gas(self):
        """A smell with a message."""
        g = self.gas = empty('gas', None, (GAS, 0, 0))
        box((0, 2.6, 2), (16, 0.2, 14), mat('gas back', (0.035, 0.12, 0.10), 0.9), 0, g)
        box((0, -4, -0.05), (16, 14, 0.1), mat('gas floor', (0.05, 0.15, 0.12), 0.5), 0, g)
        ink = mat('gas ink', (1.0, 0.86, 0.30), 0.6, emit=1.2)
        self.words = []
        for i in range(9):
            w = empty('word', g)
            text(('RIPEN', 'NOW', 'GROW UP')[i % 3], 0.30, ink, w, (0, -0.35, 0), 'lilita-one', 'CENTER')
            self.words.append(w)

    def only(self, *things):
        super().only(*things)
        for g in (self.dish, self.bag, self.inbag, self.gas):
            show(g, g in things)
        for p in self.puffs:
            p.location.z = -9
        for w in self.words:
            w.location.z = -9
        for b in (self.banana, *self.crowd):
            b.wear(0)
        self.baby.ripe(0), self.rock.ripe(0), self.age(0)
        self.fold.hide_render = True
        self.baby.root.scale = (S * 0.66,) * 3
        self.k.light('day', centre=(X, 0))

    def age(self, u):
        show(self.peach.years, u > 0.5 and not self.peach.hidden)

    def breath(self, t, src, to, start=0.0, stop=99.0, n=60, size=1.0, life=2.0, spread=0.5):
        """A cloud that leaves one place and arrives at another."""
        for p, (a, b, c, d) in list(zip(self.puffs, self.seeds))[:n]:
            q = (t - start + a * life) % life
            born = t - q
            if born < start or born > stop:
                continue
            u = q / life
            wide = spread * (0.25 + u)
            p.location = (lerp(src[0], to[0], u) + wide * (b - 0.5) * 2, lerp(src[1], to[1], u) + wide * (c - 0.5), lerp(src[2], to[2], u) + 0.35 * math.sin(math.pi * u) + wide * (d - 0.5))
            r = size * (0.10 + 0.36 * u) * (0.6 + 0.7 * d) * smooth(u, 0, 0.08) * (1 - smooth(u, 0.72, 1.0))
            p.scale = (r, r, r * 0.85)


def dude(**p):
    return {**dict(x=X - 0.9, y=0.2, z=0.30, seated=True, roll=-0.34, lid=0.52, lidr=0.56, browa=-0.05, browh=0.35, smile=0.7, mw=0.16, teeth=1), **p}


def kid(**p):
    return {**dict(x=X - 0.05, y=-0.50, z=0.56, seated=True, lid=0.02, eye=1.12, pupil=1.15, browh=0.5, smile=0.9, mw=0.15), **p}


def fuzz(**p):
    return {**dict(x=X + 0.92, y=-0.25, z=0.44, seated=True, lid=0.10, smile=0.6, browh=0.2), **p}


def dad(t, **p):
    return {**kid(lid=0.40, eye=0.98, pupil=0.95, browh=-0.15, browa=-0.35, smile=-0.35, mw=0.13), **p}


# ── 1. Ten seconds ago ────────────────────────────────────────────────────
TURN = 2.15


def shot_growup(s, t):
    """One breath."""
    s.only(s.dish, s.baby, s.peach)
    s.breath(t, (X - 2.6, 0.0, 1.5), (X + 1.5, -0.55, 1.55), 1.05, 2.0, 60, 1.75, 1.75, 0.55)
    done = t > TURN
    grow = settle(t, TURN, 0.12, 16, 6) if done else 0
    k = S * (0.66 + 0.20 * smooth(t, TURN, TURN + 0.10) + grow)
    s.baby.root.scale = (k, k, k)
    s.baby.ripe(smooth(t, TURN - 0.35, TURN + 0.1), done)
    if not done:
        s.baby.pose(**kid(roll=0.13 * math.sin(t * 7), z=0.56 + 0.06 * abs(math.sin(t * 7)), looky=0.4, open=0.44 * say(t, 'baby') + 0.2 * smooth(t, 1.9, 2.1), lid=0.02 + smooth(t, 1.95, 2.10)))
    else:
        s.baby.pose(**dad(t, lid=track(t, (TURN, 1), (TURN + 0.35, 1), (TURN + 0.6, 0.42)), open=0.34 * say(t, 'grown'), lookx=0))
    s.peach.pose(**fuzz(lookx=-0.8, lid=0.10 + blink(t, 0.7), eye=1 + 0.18 * smooth(t, 3.0, 3.15), browh=0.2 + 0.7 * smooth(t, 3.0, 3.15), smile=0.6 - 0.9 * smooth(t, 3.0, 3.15)))
    s.age(0)
    d = track(t, (0, 0), (2.2, 0.35), (3.0, 1))
    return (X + 0.02, -6.4 + 1.5 * d, 1.65 - 0.2 * d), (X + 0.02, 0, 1.12), 41, 2.8, None


def shot_baby(s, t):
    s.only(s.dish, s.baby, s.peach, s.pip)
    g = 4.8
    s.baby.root.scale = (S * 0.86,) * 3
    s.baby.ripe(1, True)
    s.age(1)
    s.breath(t + 1, (X - 2.6, 0.4, 1.6), (X + 1.8, 0.3, 1.9), 0, 99, 34, 1.3, 2.6, 0.6)
    s.baby.pose(**dad(t, x=X + 0.15, lookx=-0.6, lid=0.42 + 0.5 * blink(t, 1.6), roll=0.02))
    creak = smooth(t, 2.6, 2.8)
    s.peach.pose(**fuzz(roll=0.16 * creak + shiver(t, 0.012), lid=lerp(0.45, 0.05, creak), lookx=-0.3, browa=-0.7, browh=0.6 * creak, smile=-0.5, open=0.52 * say(g + t, 'peach'), mw=0.19, sq=-0.10 * creak))
    zip_ = track(t, (0, 0), (0.28, 1, 'out'))
    s.pip.act(lambda q: dict(x=X - 1.05 - 1.6 * (1 - track(q, (0, 0), (0.28, 1, 'out'))), y=-1.75, yaw=track(q, (0, 0.5), (0.3, 0.45), (1.0, 0.45), (1.15, 0.0), (2.5, 0.0), (2.7, 0.6)), roll=settle(q, 0.28, 0.20, 13, 6) * (q > 0.28), lookx=track(q, (1.0, 0.8), (1.1, 0), (2.5, 0), (2.62, 0.9)), looky=0.2, lid=0.06, eye=1.10, browa=-0.5, browh=0.9, smile=-0.3, mw=0.17, open=0.50 * say(g + q), teeth=1, hl=(-0.90, -0.5, 0.1 + 0.25 * math.sin(q * 14)), hr=(0.92, -0.55, 0.35 + 0.12 * math.sin(q * 15))), t)
    return (X + 0.02, -7.6 + 0.5 * zip_, 1.70), (X + 0.02, 0, 1.18), 41, 3.4, None


def shot_where(s, t):
    """He follows it back."""
    s.only(s.dish, s.pip)
    s.breath(t + 2, (X - 2.2, -0.5, 1.75), (X + 2.0, -0.5, 1.75), 0, 99, 44, 1.1, 2.2, 0.35)
    s.pip.act(lambda q: dict(x=X + 0.55 - 0.75 * smooth(q, 0.35, 1.9), y=-1.25, z=0.05 * abs(math.sin(q * 11)) * (0.35 < q < 1.9), yaw=-0.75, lookx=-0.8, looky=track(q, (0, 0.8), (1.7, 0.3)), lid=0.28, squint=0.6, browa=0.7, browr=0.1, smile=-0.2, mw=0.13, open=0.32 * say(9.2 + q), teeth=1, pitch=0.10, hl=(-0.80, -0.65, 0.05 + 0.1 * math.sin(q * 11)), hr=(0.55, -0.80, -0.35), fl=(0, 0, 0.10 * max(0, math.sin(q * 11)) * (0.35 < q < 1.9)), fr=(0, 0, 0.10 * max(0, -math.sin(q * 11)) * (0.35 < q < 1.9))), t)
    return (X - 0.1 - 0.35 * smooth(t, 0.35, 1.9), -6.3, 1.45), (X - 0.1 - 0.35 * smooth(t, 0.35, 1.9), 0, 1.20), 41, 2.8, None


def shot_hey(s, t):
    s.only(s.dish, s.banana)
    s.k.light('dawn', centre=(X, 0))
    s.breath(t, (X - 0.35, -0.55, 1.42), (X + 1.9, -1.1, 2.3), 0.0, 0.45, 60, 1.2, 1.5, 0.30)
    down = track(t, (0.35, 1), (0.60, 0.28))
    s.banana.pose(**dude(x=X - 0.15, roll=-0.30 + 0.05 * smooth(t, 0.3, 1.2), open=max(0.26 * (1 - smooth(t, 0.25, 0.4)), 0.36 * say(11.4 + t, 'banana')), mw=lerp(0.07, 0.17, smooth(t, 0.3, 0.45)), lid=0.50, browr=0.4 * smooth(t, 0.6, 0.8)))
    s.banana.wear(down)
    return (X + 0.05, -5.4 + 0.5 * smooth(t, 0, 1.4), 1.35), (X + 0.02, 0, 1.45), 41, 2.4, None


def shot_vaping(s, t):
    s.only(s.dish, s.banana, s.pip)
    g = 12.9
    s.breath(t, (X - 0.62, -0.5, 1.5), (X + 1.2, -1.5, 1.75), 0.9, 1.25, 60, 1.0, 1.5, 0.25)
    cough = smooth(t, 2.3, 2.45) * (1 - smooth(t, 3.4, 3.6))
    s.banana.pose(**dude(x=X - 0.70, lookx=0.7, looky=-0.2, lid=0.50 + 0.5 * blink(t, 1.2), roll=-0.24 + 0.04 * math.sin(t * 2), open=max(0.40 * say(g + t, 'banana'), 0.25 * smooth(t, 0.9, 0.95) * (1 - smooth(t, 1.2, 1.3)))))
    s.banana.wear(0)
    s.pip.act(lambda q: dict(x=X + 0.92, y=-1.35, yaw=-0.55, roll=0.05 * math.sin(q * 30) * cough + settle(q, 0.02, 0.15, 12, 6), lookx=-0.8, looky=0.3, lid=0.06 + 0.8 * cough, eye=1.08, browa=lerp(0.6, -0.7, cough), browh=0.5, smile=-0.3, mw=0.17, open=max(0.52 * say(g + q), 0.35 * cough * abs(math.sin(q * 15))), teeth=1, hl=(-0.95, -0.62, 0.42 + 0.45 * math.sin(q * 26) * cough), hr=(0.70, -0.62, -0.40)), t)
    return (X + 0.08, -7.2 + 0.15 * t, 1.60), (X + 0.08, 0, 1.35), 41, 3.2, None


# ── 2. What the smell says ────────────────────────────────────────────────
def shot_gas(s, t):
    s.only(s.gas, s.banana, s.rock)
    s.k.light('day', centre=(GAS, 0))
    s.k.beam_in.data.energy = 0
    hear = track(t, (2.8, 0), (5.2, 1))
    s.banana.pose(**dude(x=GAS - 0.85, y=0.4, z=0.0, roll=-0.20, lookx=0.6, lid=0.52, mw=0.09, open=0.18, smile=0.2))
    s.banana.wear(0)
    s.breath(t + 1.2, (GAS - 0.52, -0.1, 1.50), (GAS + 1.0, 0.0, 1.0), 0, 99, 60, 0.85, 1.9, 0.30)
    s.rock.root.scale = (S * 0.98,) * 3
    s.rock.ripe(hear)
    s.rock.pose(x=GAS + 0.88, y=0.2, yaw=-0.30, seated=True, lid=0.05 + 0.35 * hear, lookx=-0.8, looky=0.3, browh=0.8 - 0.9 * hear, browa=-0.5, smile=-0.2, mw=0.12, open=0.12 * (1 - hear), roll=shiver(t, 0.02) * smooth(t, 2.6, 2.8), sq=0.06 * hear)
    if t > 2.45:
        for i, w in enumerate(s.words):  # one after another, each louder than the last
            u = (t - 2.45 - i * 0.72) / 1.15
            if not 0 < u < 1:
                continue
            w.location = (lerp(-0.45, 0.78, u), -0.75, 1.62 + 0.75 * math.sin(math.pi * u) - 0.30 * u)
            k = smooth(u, 0, 0.15) * (1 - smooth(u, 0.85, 1.0)) * (0.9 + 0.09 * i)
            w.scale = (k + 0.001,) * 3
            w.rotation_euler = (0, 0.18 * math.sin(i * 2.3 + t * 3), 0)
    return (GAS, -6.6 + 0.10 * t, 1.75), (GAS, 0, 1.35), 41, 4.0, None


def shot_tell(s, t):
    s.only(s.dish, s.banana, s.baby, s.peach)
    g = 22.8
    s.baby.root.scale = (S * 0.86,) * 3
    s.baby.ripe(1, True), s.age(1)
    s.banana.pose(**dude(x=X - 0.72, roll=-0.24, lookx=track(t, (0.9, 0), (1.05, 0.7)), lid=0.50 + 0.5 * blink(t, 0.5), browr=0.5, browh=0.5, open=0.34 * say(g + t, 'banana')))
    s.banana.wear(0)
    glare = smooth(t, 1.2, 1.35)
    s.baby.pose(**dad(t, x=X + 0.30, lookx=-0.85 * glare, browa=0.7 * glare - 0.35, lid=0.42 - 0.12 * glare))
    s.peach.pose(**fuzz(x=X + 1.10, lookx=-0.9 * glare, browa=0.9 * glare, lid=0.35, smile=-0.6, roll=0.10 + shiver(t, 0.01)))
    return (X + 0.05, -6.7, 1.70), (X + 0.05, 0, 1.30), 41, 3.0, None


def shot_out(s, t):
    """Shoulder down, and push."""
    s.only(s.pip, s.banana)
    g = 25.4
    path = lambda q: X - 0.45 + 0.35 * smooth(q, 0.1, 0.5) + 4.2 * clamp((q - 0.45) / 1.5) ** 1.6
    px = path(t)
    s.banana.pose(**dude(x=px + 0.62, y=-0.50, z=0.02, roll=-0.52 + 0.04 * math.sin(t * 30), lookx=-0.6, lid=0.45, browh=0.8, smile=0.1, open=0.12))
    s.banana.wear(0)
    run = lambda q: math.sin(q * 24)
    s.pip.act(lambda q: dict(x=path(q) - 0.55, y=-0.55, yaw=0.95, roll=0.34, pitch=0.05, lid=0.10, lookx=0.5, browa=0.95, browh=0.1, smile=-0.4, mw=0.19, open=0.52 * say(g + q), teeth=1, hl=(-0.05, -1.05, 0.10), hr=(0.55, -0.95, 0.15), fl=(-0.1, 0.25 * run(q), 0.12 * max(0, run(q))), fr=(0.1, -0.25 * run(q), 0.12 * max(0, -run(q)))), t)
    cam = lerp(X, px, 0.85) + 0.15
    s.k.light('day', centre=(cam, 0))
    return (cam, -7.0, 1.45), (cam, 0, 1.15), 41, 3.0, None


def shot_cold(s, t):
    s.only(s.banana)
    s.k.light('day', to='night', u=0.35, centre=(FAR, 0))
    s.banana.pose(**dude(x=FAR, y=-0.2, z=0.0, roll=-0.10 + settle(t, 0.0, 0.10, 9, 3), lookx=track(t, (0.2, 0), (0.5, -0.7), (1.0, -0.7), (1.2, 0)), lid=0.55 + 0.4 * blink(t, 0.4), browa=-0.7, browh=0.1, smile=-0.35, open=0.28 * say(27.6 + t, 'banana')))
    s.banana.wear(0)
    s.breath(t, (FAR + 0.1, -0.5, 1.2), (FAR + 0.3, -0.7, 2.3), 1.25, 1.35, 50, 0.4, 1.2, 0.10)
    return (FAR, -6.8 - 0.3 * t, 1.30), (FAR, 0, 1.15), 41, 3.0, None


# ── 3. Unless you need him ────────────────────────────────────────────────
def shot_never(s, t):
    s.only(s.pip, s.rock)
    g = 29.8
    knock = [0.12, 0.30, 0.48]
    k = sum(max(0, 1 - abs(t - a) / 0.07) for a in knock)
    s.rock.pose(x=X + 0.62, y=-0.35, yaw=-0.15, roll=0.02 - 0.04 * k, lid=0.40 + 0.4 * blink(t, 1.9), lookx=-0.2, looky=track(t, (0.6, 0), (0.8, 0.7), (2.0, 0.7), (2.2, 0)), browa=-0.95, browh=0.5, smile=-0.8, mw=0.13, open=0.34 * say(g + t, 'rock'), hl=(-0.80, -0.35, -0.55), hr=(0.80, -0.40, -0.55))

    def f(q):
        kk = sum(max(0, 1 - abs(q - a) / 0.07) for a in knock)
        p = dict(x=X - 0.80, y=-0.55, yaw=track(q, (0, 0.55), (2.0, 0.55), (2.15, 0.0)), lookx=track(q, (0, 0.8), (2.0, 0.8), (2.1, 0)), lid=0.10 + blink(q, 0.9), eye=1 + 0.10 * smooth(q, 2.1, 2.2), browa=lerp(0.2, -0.6, smooth(q, 2.1, 2.2)), browh=0.3 + 0.6 * smooth(q, 2.1, 2.2), smile=lerp(-0.1, -0.4, smooth(q, 2.1, 2.2)), mw=0.18, open=0.52 * say(g + q), teeth=1, hl=lerp((-0.80, -0.5, -0.45), (-0.62, -0.72, 0.42), smooth(q, 2.05, 2.2)))
        p['hr'] = reach(p, (X + 0.32 - 0.28 * (1 - kk), -0.86, 1.05)) if q < 0.75 else lerp((0.85, -0.6, 0.1), (0.62, -0.72, 0.42), smooth(q, 2.05, 2.2))
        return p

    s.pip.act(f, t)
    d = track(t, (2.05, 0), (2.2, 1, 'back'))
    return (X - 0.05 - 0.35 * d, -6.4 + 0.9 * d, 1.45), (X - 0.05 - 0.35 * d, 0, 1.15), 41, 3.0, None


def shot_breathguy(s, t):
    """The slow turn of someone about to be a hypocrite."""
    s.only(s.pip, s.rock)
    s.rock.pose(x=X + 1.0, y=0.5, lid=0.35, lookx=-0.6, browa=-0.7, smile=-0.4)
    s.pip.act(lambda q: dict(x=X - 0.15, y=-0.75, yaw=track(q, (0.1, 0.0), (0.9, 0.55)), lookx=track(q, (0.0, 0), (0.35, 0.95)), lid=0.36 + 0.4 * blink(q, 0.55), browa=0.1, browr=track(q, (0.6, 0), (0.85, 0.9)), browh=0.2, smile=track(q, (0.6, -0.1), (1.0, 0.75)), mw=0.15, open=0.32 * say(34.3 + q), teeth=1, hl=(-0.30, -0.92, -0.30), hr=(0.30, -0.92, -0.24)), t)
    return (X, -4.7 + 0.35 * smooth(t, 0, 1.4), 1.22), (X - 0.05, 0, 1.12), 41, 2.3, None


SHUT = 3.05


def shot_bag(s, t):
    s.only(s.bag, s.banana, s.rock, s.pip)
    g = 36.2
    s.bag.location = (X + 0.38, 0.15, 0)
    bx = X + 0.38
    inn, rk = track(t, (0.25, 0), (0.75, 1)), track(t, (0.95, 0), (1.45, 1))
    s.banana.pose(**dude(x=bx + 0.50, y=0.15, z=lerp(3.6, 0.45, inn ** 2), roll=-0.12 + settle(t, 0.75, 0.10, 12, 5) * (t > 0.75), lookx=-0.5, lid=0.50, smile=0.6, looky=0.1))
    s.banana.wear(0)
    s.rock.pose(x=bx - 0.50, y=0.12, z=lerp(3.6, 0.95, rk ** 2), roll=settle(t, 1.45, 0.12, 12, 5) * (t > 1.45), lid=0.12, eye=1.05, lookx=0.5, browa=-0.8, browh=0.6, smile=-0.4, hl=(-0.75, -0.35, 0.2), hr=(0.75, -0.35, 0.2))
    for e in (s.banana, s.rock):  # and down they go
        e.root.location.z -= 1.6 * smooth(t, SHUT - 0.35, SHUT)
        if t > SHUT:
            e.show(False)
    s.banana.wear(0) if t <= SHUT else show(s.banana.shades, False)
    s.fold.hide_render = t < SHUT
    s.fold.scale.z = 1 + settle(t, SHUT, 1.0, 16, 7) if t > SHUT else 1
    s.bag.scale = (1, 1, 1 - 0.05 * settle(t, SHUT, 1, 14, 6) * (t > SHUT))
    slam = smooth(t, SHUT - 0.30, SHUT - 0.02)
    s.pip.act(lambda q: dict(x=X - 1.12 + 0.30 * smooth(q, SHUT - 0.5, SHUT - 0.3), y=-0.75, z=hop(q, SHUT - 0.45, SHUT + 0.05, 1.0), yaw=track(q, (0, 0.0), (2.2, 0.0), (2.4, 0.6), (3.5, 0.6), (3.7, 0.1)), lookx=track(q, (0.2, 0), (0.4, 0.8), (0.9, 0.0), (1.1, 0.8), (1.6, 0)), lid=0.10 + blink(q, 1.9), browa=0.3, browh=0.4, smile=0.5, mw=0.17, open=0.46 * say(g + q), teeth=1, hl=(-0.75, -0.62, 0.05 + 0.25 * abs(math.sin(q * 7))), hr=lerp((0.80, -0.62, 0.30 + 0.25 * abs(math.sin(q * 7 + 1))), (0.95, -0.55, 0.55 - 0.7 * smooth(q, SHUT - 0.1, SHUT)), smooth(q, 2.3, 2.5) * (1 - smooth(q, 3.4, 3.6)))), t)
    return (X - 0.12, -7.6, 1.70), (X - 0.12, 0, 1.28), 41, 3.2, None


def shot_inbag(s, t):
    """A first date."""
    s.only(s.inbag, s.banana, s.rock)
    g = 40.3
    s.k.light('night', to='dawn', u=0.55, centre=(BAG, 0), key=(-1.2, -4.0, 6.5))
    s.k.key.data.color = (1.0, 0.62, 0.34)
    s.k.beam_in.data.energy = 0
    s.k.fill.data.energy *= 2.2
    s.breath(t + 1, (BAG + 0.3, -0.4, 1.5), (BAG - 0.6, -0.5, 1.9), 0, 99, 40, 0.8, 2.2, 0.5)
    s.banana.pose(**dude(x=BAG + 0.58, y=-0.1, z=0.0, roll=-0.14 - 0.10 * smooth(t, 0.1, 0.7), yaw=-0.25, lookx=-0.8, looky=-0.1, lid=0.50 + 0.5 * blink(t, 1.9), browr=0.8, browh=0.5, open=0.34 * say(g + t, 'banana')))
    s.banana.wear(0)
    s.rock.pose(x=BAG - 0.68, y=-0.2, yaw=track(t, (1.0, -0.10), (1.25, 0.15), (3.0, 0.15)), lookx=track(t, (0.0, -0.6), (1.15, -0.6), (1.35, 0.8), (3.0, 0.8), (3.2, 0)), lid=0.36 + 0.5 * blink(t, 0.7), browa=-0.3, browh=0.1, smile=track(t, (2.4, -0.25), (3.0, 0.25)), mw=0.12, open=0.32 * say(g + t, 'rock'), hl=(-0.45, -0.82, -0.40), hr=(0.40, -0.84, -0.42))
    s.rock.ripe(0.35 * smooth(t, 2.0, 4.0))
    return (BAG, -5.7 + 0.12 * t, 1.40), (BAG, 0, 1.22), 41, 2.6, None


def shot_ready(s, t):
    """Two days later, he steps out of the bag like it is a nightclub."""
    s.only(s.bag, s.rock, s.pip)
    s.k.light('dawn', centre=(X, 0))
    s.rock.ripe(1)
    up = track(t, (0.15, 0), (0.55, 1, 'back'))
    s.bag.location = (X + 0.25, 0.55, 0)
    s.breath(t, (X + 0.25, 0.4, 1.6), (X + 0.25, 0.2, 3.2), 0.1, 0.7, 60, 1.5, 1.6, 0.9)
    land = track(t, (0.15, 0), (0.62, 1))
    s.rock.pose(x=X + 0.35, y=lerp(0.5, -0.65, land), z=lerp(0.3, 0, land) + hop(t, 0.15, 0.62, 1.5), sq=settle(t, 0.62, -0.16) if t > 0.62 else 0.08, roll=-0.10 * smooth(t, 0.8, 1.0), lid=0.44 + 0.5 * blink(t, 1.0), browr=0.8, browh=0.3, browa=0.0, smile=0.75, mw=0.16, mx=0.03, teeth=1, open=0.32 * say(44.5 + t, 'rock'), hl=(-0.62, -0.70, -0.42), hr=lerp((0.9, -0.3, 0.5), (0.62, -0.72, 0.30), smooth(t, 0.6, 0.9)))
    s.pip.act(lambda q: dict(x=X - 1.05, y=-0.5, yaw=0.5, lookx=0.8, looky=0.2, lid=0.04, eye=1.12, pupil=1.0 + 0.3 * smooth(q, 1.5, 1.7), browh=0.9, browa=-0.5, smile=track(q, (1.4, 0.0), (1.8, 0.8)), mw=0.13, open=0.16, hl=(-0.55, -0.80, -0.30), hr=(0.40, -0.90, -0.28)), t)
    return (X - 0.12, -6.8 + 0.5 * smooth(t, 0.6, 2.2), 1.50), (X - 0.12, 0, 1.25), 41, 3.0, None


def shot_bunch(s, t):
    """Somebody has been to the shop."""
    g = 46.9
    s.only(s.dish, s.pip, s.mitt.root, s.banana, *s.crowd)
    s.k.light('day', to='night', u=0.25 * smooth(t, 2.0, 3.4), centre=(X, 0))
    drop = 0.42
    s.mitt.pose(x=X + 0.5, y=0.75, z=track(t, (0, 4.9), (drop, 3.6, 'in'), (drop + 0.15, 3.6), (0.95, 7.8, 'in')), tilt=0.10, yaw=0.15, grip=track(t, (0, 0.8), (drop, 0.8), (drop + 0.1, -0.4)))
    fall = track(t, (0, 1.35), (drop, 0, 'in'))
    turn = 0.95
    for i, b in enumerate([s.banana, *s.crowd]):
        x = X + (-1.02, -0.50, 0.02, 0.54, 1.06)[i]
        wake = smooth(t, turn + 0.07 * i, turn + 0.15 + 0.07 * i)
        b.pose(**dude(x=x, y=0.35 + 0.12 * (i % 2), z=0.35 + fall, roll=-0.20 + 0.11 * i + settle(t, drop, 0.05, 15, 6) * (t > drop), lid=lerp(1.0, 0.50, wake), open=0.36 * say(g + t, 'banana') * wake, browr=0.5 * wake, browh=0.4 * wake, mw=0.15, lookx=0.0, looky=-0.2 * wake))
        b.wear(0)
    s.breath(t, (X, -0.1, 1.5), (X, -4.6, 1.75), 2.05, 9, 60, 2.6, 2.0, 1.3)
    s.pip.act(lambda q: dict(x=X - 0.05, y=-1.9, yaw=track(q, (0.5, 0.0), (0.7, 0.5), (1.9, 0.5), (2.1, 0.0)), z=0.12 * hop(q, drop, drop + 0.18, 1), lookx=track(q, (0.4, 0), (0.55, 0.9), (1.95, 0.9), (2.1, 0)), looky=track(q, (0.5, 0), (0.6, 0.6), (1.95, 0.6), (2.1, 0)), lid=0.10 + blink(q, 1.7), eye=1.06, browa=-0.7, browh=0.6, smile=-0.35, mw=0.12, open=0.30 * say(g + q), teeth=1, hl=(-0.72, -0.62, -0.42), hr=(0.72, -0.62, -0.42)), t)
    return (X, -8.4 + 0.5 * smooth(t, 0.9, 3.5), 1.85), (X, 0, 1.35), 41, 3.6, None


SHOTS = [
    ('growup', 0.0, 4.80, shot_growup),
    ('baby', 4.80, 9.20, shot_baby),
    ('where', 9.20, 11.40, shot_where),
    ('hey', 11.40, 12.90, shot_hey),
    ('vaping', 12.90, 16.80, shot_vaping),
    ('gas', 16.80, 22.80, shot_gas),
    ('tell', 22.80, 25.40, shot_tell),
    ('out', 25.40, 27.60, shot_out),
    ('cold', 27.60, 29.80, shot_cold),
    ('never', 29.80, 34.30, shot_never),
    ('breathguy', 34.30, 36.20, shot_breathguy),
    ('bag', 36.20, 40.30, shot_bag),
    ('inbag', 40.30, 44.50, shot_inbag),
    ('ready', 44.50, 46.90, shot_ready),
    ('bunch', 46.90, 51.60, shot_bunch),
]
END = 51.8
cut = Cut(say, start=0.15, beats={2.15: 0.0, 4.80: 0.35, 7.40: 0.0, 9.20: 0.25, 11.40: 0.10, 11.75: -0.05, 12.90: 0.10, 16.80: 0.05, 22.80: 0.20, 25.40: 0.30, 27.60: 0.10, 29.80: 0.45, 30.40: 0.95, 34.30: 0.15, 36.20: 0.10, 39.25: -0.1, 40.30: 0.60, 44.50: 0.75, 46.90: 0.75, 47.85: 1.6, 51.60: 1.35}, gaps=[
    0.0, 0.65, 0.30, 0.10, 0.35, 0.40, 0.15, 0.40, 0.10, 0.05, 0.20, 0.35, 0.40, 1.15, -0.25, 0.45, 0.25, 0.55, 0.25, 1.20, 1.55, 0.30])
LINES, SHOTS, NOTES, END = cut.apply(LINES, SHOTS, NOTES, END)

BAND = dict(low='marimba', lead='alto recorder', top='vibes', bed='bowed vibes')  # a beach, somewhere, always


def score(m, a):
    m = cut.mix(m)
    mu = lambda t, x, g=1.0, p=0.0: m.put('music', t, x, g, p)
    fx = lambda t, x, g=1.0, p=0.0: m.put('fx', t, x, g, p)
    walk = lambda t, notes, gap, g=0.22: [mu(t + i * gap, a.pizz(n), g, -0.2) for i, n in enumerate(notes) if n]
    lounge = lambda t, n=6, g=0.16: [mu(t + i * 0.36, a.marimba(k), g, 0.3) for i, k in enumerate((57, 64, 67, 62, 60, 55, 57, 64)[:n])]
    [mu(0.1 + 0.24 * i, a.celesta(n), 0.10, 0.3) for i, n in enumerate((76, 79, 83, 79, 76, 79, 84))]
    fx(1.05, a.whoosh(1.1, 300, 1500), 0.34, -0.4), fx(2.15, a.boing(110), 0.26), mu(2.75, a.pizz(33), 0.34), mu(2.75, a.pad([45, 48, 52], 1.6), 0.26)
    fx(4.85, a.whoosh(0.25, 300, 3400), 0.30, -0.4), fx(5.08, a.scrub(0.2), 0.22), walk(5.0, (45, 52, 48, 52, 45, 52), 0.36)
    fx(7.45, a.squeak(300, 180, 0.3), 0.08, 0.4), fx(7.6, a.boing(170), 0.14)
    walk(9.3, (45, 0, 51, 0, 50, 0, 49, 0), 0.26), [fx(9.6 + 0.285 * i, a.pop(500 + 60 * (i % 2)), 0.07) for i in range(5)]
    fx(11.4, a.whoosh(0.7, 500, 1700), 0.30), lounge(11.5, 4), fx(11.8, a.tick(), 0.24)
    lounge(13.8, 8), fx(13.8, a.whoosh(0.6, 500, 1700), 0.26), [fx(15.25 + 0.21 * i, a.pop(300), 0.12, 0.3) for i in range(5)]
    mu(16.8, a.pad([45, 52, 57, 60], 5.6), 0.34), [fx(19.3 + 0.17 * i, a.pop(420 + 45 * (i % 6)), 0.12, 0.6 * math.sin(i)) for i in range(18)]
    [mu(19.3 + 0.22 * i, a.celesta(69 + (0, 3, 7, 10, 12)[i % 5]), 0.08, 0.3) for i in range(14)]
    lounge(22.9, 5), mu(24.1, a.pizz(44), 0.24), mu(24.1, a.pizz(45), 0.16)
    walk(25.5, (57, 60, 57, 63, 57, 60, 57, 64, 57, 60, 57, 66), 0.15, 0.28), fx(25.8, a.scrub(1.5), 0.30), fx(27.5, a.thump(), 0.24, 0.6)
    fx(27.7, a.whoosh(1.6, 200, 500), 0.14), mu(27.9, a.pad([52, 55, 59], 1.8), 0.20), mu(29.2, a.celesta(64), 0.10)
    [fx(29.92 + 0.18 * i, a.clack(1, 420), 0.50) for i in range(3)], mu(30.6, a.pad([45, 48, 53], 1.3), 0.20)
    fx(31.9, a.thump(), 0.34), walk(32.0, (57, 64, 57, 64, 57, 65, 57, 65, 57, 66), 0.17, 0.26)
    mu(34.35, a.pizz(45), 0.24), mu(34.75, a.pizz(46), 0.24), lounge(35.1, 3, 0.12)
    walk(36.3, (45, 57, 52, 57, 50, 57, 48, 57, 45, 57, 52, 57), 0.24, 0.24), fx(36.95, a.thump(), 0.36, 0.3), fx(37.65, a.clack(1, 400), 0.44, 0.1), fx(37.65, a.thump(), 0.34)
    fx(39.2, a.scrub(0.30), 0.40), fx(39.25, a.thump(), 0.44)
    lounge(40.4, 8, 0.13), mu(40.4, a.pad([45, 52, 55, 60], 3.8), 0.24)
    fx(44.55, a.whoosh(0.4, 300, 3000), 0.32), fx(45.1, a.thump(), 0.36), [mu(45.05 + 0.08 * i, a.celesta(n), 0.13) for i, n in enumerate((69, 73, 76, 81))], lounge(45.3, 4)
    fx(47.32, a.thump(), 0.60), [fx(47.36 + 0.05 * i, a.clack(1, 500 + 90 * i), 0.20) for i in range(4)], [fx(47.85 + 0.07 * i, a.pop(500 + 70 * i), 0.12, -0.5 + 0.25 * i) for i in range(5)]
    fx(48.95, a.whoosh(2.0, 150, 900), 0.44), mu(48.95, a.pad([33, 39, 45], 2.6), 0.40), mu(51.2, a.pizz(33), 0.36)
