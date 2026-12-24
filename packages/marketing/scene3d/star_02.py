"""Star 2: The Chili. Everybody says he's hot. Pip wants evidence.

What is claimed, and where it comes from, is in facts/pip-st2-chili.md.
"""
import math
import random

import bpy

from kit import TAU, Cut, Mouths, aim, ball, box, clamp, empty, lathe, lerp, link, mat, settle, show, smooth, text, track, tube
from cast import S, Egg
from episode_01 import Stage as First, blink, shiver

FPS = 24
TITLE = 'The Chili'

LINES = [  # on the story clock; `cut` below sets when they are heard
    (0.55, 'Who is that?!'),
    (1.85, "He's so... hot."),
    (3.85, 'I know.'),
    (5.15, "He's a pepper!"),
    (6.35, "Careful. I'm hot."),
    (8.30, 'Yeah, yeah, everyone says that.'),
    (10.90, "Huh. That's not even..."),
    (14.65, 'Water! Water! Water! Water!'),
    (17.55, 'I told you I was hot.'),
    (19.95, 'Why is it spreading?!'),
    (21.30, "I'll be honest. I barely help."),
    (24.25, 'Step away from the water!'),
    (26.10, 'Skim, or whole?'),
    (27.40, 'Does it matter?!'),
    (28.55, 'No! They tested it.'),
    (32.80, 'So... what was burning?'),
    (34.45, 'Nothing! Your mouth has an alarm for heat.'),
    (37.20, 'And he just... leans on it.'),
    (39.35, 'I lean on everything.'),
    (41.40, "Relax! I'm way more chill than him."),
    (44.40, 'Oh, thank goodness!'),
    (46.45, 'Usually.'),
]
SPEAKERS = {0: 'pearl', 1: 'bruno', 2: 'chili', 4: 'chili', 8: 'chili', 10: 'water', 11: 'milk', 12: 'milk', 14: 'milk', 16: 'milk', 17: 'milk', 18: 'chili', 19: 'shy', 21: 'shy'}
say = Mouths('star_02', LINES, SPEAKERS)
PUNCH = {'that', 'hot', 'know', 'pepper', 'water', 'told', 'spreading', 'barely', 'away', 'whole', 'matter', 'tested', 'burning', 'nothing', 'alarm', 'heat', 'leans', 'everything', 'chill', 'goodness', 'usually'}
NOTES = [(28.6, 32.4, [(28.6, 'Mouth on fire?'), (29.2, 'Milk beats water.'), (29.9, 'Skim works as well as whole.')])]

X = -1.6

SHAPE = [(-1.55, 0.02), (-1.40, 0.09), (-1.15, 0.19), (-0.80, 0.33), (-0.45, 0.47), (-0.10, 0.58), (0.20, 0.64), (0.45, 0.63), (0.65, 0.55), (0.80, 0.42), (0.90, 0.22)]


def width(z):
    return track(z, *SHAPE)


def curl(z):
    """The tail kicks out to one side. He stands on it as if that were easy."""
    return -0.42 * (clamp((-0.45 - z) / 1.1)) ** 2


class Pepper(Egg):
    radius = staticmethod(width)
    HANG = 1.56

    def __init__(self, name, shell, crease=0.0, gold=False, **more):
        self.crease, self.gold = crease, gold
        super().__init__(name, shell, **more)
        self.mid.location.z = self.HANG

    def _shell(self, shell):
        zs = [-1.55 + 2.45 * k / 60 for k in range(61)]
        o = lathe([(0, -1.56)] + [(width(z), z) for z in zs] + [(0, 0.92)], shell, self.mid, seg=96)
        for v in o.data.vertices:
            x, y, z = v.co
            k = 1 + self.crease * math.cos(6 * math.atan2(y, x) + 2.5 * z) * smooth(z, -1.3, -0.5) * (0.25 if y < 0 and z > -0.5 else 1)
            v.co = (x * k + curl(z), y * k, z)
        green = mat('calyx', (0.10, 0.26, 0.05), 0.45, coat=0.3)
        cap = lathe([(0, 1.02), (0.16, 1.0), (0.34, 0.92), (0.50, 0.76), (0.55, 0.66), (0.50, 0.70), (0.30, 0.86), (0, 0.90)], green, self.mid, seg=64)
        for v in cap.data.vertices:
            a = math.atan2(v.co.y, v.co.x)
            v.co.z -= 0.07 * max(0, math.cos(5 * a + 0.6)) * smooth(math.hypot(v.co.x, v.co.y), 0.3, 0.55)
        tube([(0, 0, 0.98), (0.03, 0, 1.20), (0.16, 0, 1.40), (0.36, 0, 1.46)], 0.085, green, self.mid, [1.2, 0.9, 0.85, 1.15])  # the quiff
        if self.gold:
            brass = mat('brass', (0.78, 0.50, 0.18), 0.25, metal=1)
            ring = [(0.485 * math.cos(a) + curl(-0.5), 0.485 * math.sin(a), -0.50 - 0.10 * max(0, -math.sin(a))) for a in [TAU * k / 32 for k in range(33)]]
            tube(ring, 0.026, brass, self.mid)
            ball((0.0, -0.50, -0.68), (0.07, 0.03, 0.09), brass, self.mid, 16)


class Pour(Egg):
    """Something to drink, with opinions."""

    radius = staticmethod(lambda z: 0.72 + 0.05 * z)

    def _shell(self, shell):
        glass = mat('tumbler', (0.70, 0.90, 0.95), 0.04, coat=1, alpha=0.30)
        water = mat('drink', (0.30, 0.66, 0.86), 0.05, coat=1, alpha=0.62)
        lathe([(0, -1), (0.67, -1), (0.72, -0.95), (0.83, 1.02), (0.80, 1.05), (0.77, 1.02), (0.68, -0.88), (0, -0.88)], glass, self.mid)
        lathe([(0, -0.87), (0.66, -0.87), (0.725, 0.62), (0, 0.62)], water, self.mid)


def _bottle(z):
    return 0.70 if z < 0.55 else lerp(0.70, 0.30, smooth(z, 0.55, 1.05))


class Milk(Egg):
    """First on the scene. Has seen this before."""

    radius = staticmethod(_bottle)

    def _shell(self, shell):
        zs = [-0.94 + 2.3 * k / 50 for k in range(51)]
        lathe([(0, -1), (0.62, -1), (0.69, -0.97)] + [(_bottle(z), z) for z in zs] + [(0.34, 1.38), (0, 1.38)], shell, self.mid)
        red = mat('medic', (0.80, 0.04, 0.05), 0.35, coat=0.4)
        lathe([(0, 1.62), (0.36, 1.62), (0.39, 1.58), (0.39, 1.30), (0.34, 1.28)], red, self.mid)
        o = box((0, 0, 0), (0.32, 0.03, 0.11), red, 0.01, self.mid)
        q = box((0, 0, 0), (0.11, 0.03, 0.32), red, 0.01, self.mid)
        o.location = q.location = (0, -0.705, -0.74)


class Stage(First):
    def __init__(self):
        super().__init__()
        self.chili = Pepper('Chili', mat('chili', (0.72, 0.018, 0.012), 0.10, coat=1, vary=(1.5, (0.55, 0.01, 0.01), 0.3, (1, 1, 1))), gold=True, blush=(0.95, 0.12, 0.05))
        self.shy = Pepper('Shishito', mat('shishito', (0.20, 0.44, 0.06), 0.22, coat=0.7, vary=(2.0, (0.32, 0.56, 0.10), 0.3, (1, 1, 1))), crease=0.10, blush=(0.45, 0.62, 0.12))
        self.shy.root.scale = (S * 0.86,) * 3
        self.water = Pour('Water', mat('water lid', (0.52, 0.80, 0.90), 0.1, coat=1), blush=(0.60, 0.80, 0.92))
        self.water.root.scale = (S * 1.55,) * 3
        self.milk = Milk('Milk', mat('milk', (0.93, 0.92, 0.88), 0.18, coat=0.8, sss=0.2), blush=(1.0, 0.62, 0.55))
        self.milk.root.scale = (S * 1.12,) * 3
        self.eggs += [self.chili, self.shy, self.water, self.milk]
        self.tongue = ball((0, 0, 0), (0.12, 0.30, 0.045), mat('lick', (0.88, 0.22, 0.24), 0.2, coat=1), self.pip.mid, 24)
        # Heat
        ramp = [n for n in mat('pip', None).node_tree.nodes if n.type == 'VALTORGB'][0].color_ramp.elements
        self.ramp = [(e, tuple(e.color)) for e in ramp]
        fire = lambda n, c, e: mat(n, c, 0.6, emit=e)
        self.fire = empty('fire', self.pip.mid, (0, 0, 0.86))
        self.flames = []
        for x, k in ((-0.26, 0.75), (0.0, 1.15), (0.25, 0.85)):
            f = empty('flame', self.fire, (x, 0.0, -0.10 * abs(x) * 4))
            lathe([(0, 0), (0.15, 0.06), (0.20, 0.20), (0.13, 0.40), (0.05, 0.58), (0, 0.70)], fire('flame', (1.0, 0.26, 0.02), 3.0), f, seg=20)
            lathe([(0, 0.02), (0.09, 0.07), (0.12, 0.17), (0.06, 0.32), (0, 0.42)], fire('flame core', (1.0, 0.72, 0.12), 5.0), f, (0, -0.13, 0.0), 16)
            self.flames.append((f, k))
        fog = mat('smoke', (0.80, 0.78, 0.76), 1.0, alpha=0.20)
        self.puffs = [ball((0, 0, -9), 0.2, fog, seg=14) for _ in range(34)]
        steam = random.Random(6)
        self.seeds = [tuple(steam.random() for _ in range(4)) for _ in self.puffs]
        heart = mat('heart', (0.95, 0.10, 0.22), 0.25, coat=0.8, emit=0.3)
        self.hearts = []
        for _ in range(7):
            h = empty('heart')
            for s in (-1, 1):
                b = ball((s * 0.055, 0, 0.05), (0.085, 0.05, 0.085), heart, h, 14)
            lathe([(0, -0.14), (0.125, 0.02), (0, 0.04)], heart, h, seg=20).scale = (1, 0.42, 1)
            self.hearts.append(h)
        self.bath = lathe([(0, 0.02), (1.02, 0.0)], mat('milk', (0, 0, 0)), None, (X, -0.4, 0.80))
        d = bpy.data.lights.new('beam', 'AREA')
        d.size = 1.4
        self.beam = link(bpy.data.objects.new('beam', d))
        self._mouth()

    def _mouth(self):
        """Behind the teeth. One tongue, one alarm, one man leaning."""
        g = self.inside = empty('inside', None, (X, 0, 0))
        gum = mat('gum', (0.62, 0.10, 0.13), 0.30, sss=0.3, coat=0.7, bump=(2.5, 0.25))
        box((0, 1.55, 3), (9, 0.2, 9), gum, 0, g)
        for s in (-1, 1):
            ball((s * 3.1, 0.6, 2.2), (1.5, 1.6, 3.6), gum, g)
        ball((0, 0.6, 5.2), (3.6, 1.6, 1.5), gum, g)
        tongue = mat('tongue floor', (0.86, 0.24, 0.27), 0.35, sss=0.3, coat=0.6, bump=(16, 0.5))
        box((0, -3.2, 0.0), (10, 8.4, 0.05), gum, 0, g)
        ball((0, -1.9, -0.30), (2.7, 3.4, 0.52), tongue, g, 64)
        tooth = mat('molar', (0.96, 0.94, 0.86), 0.15, coat=1, sss=0.15)
        for i in range(7):
            x = (i - 3) * 0.72
            box((x, 0.35 - 0.05 * abs(i - 3), 3.62 + 0.03 * abs(i - 3)), (0.66, 0.55, 0.85), tooth, 0.18, g)
        red = mat('alarm', (0.78, 0.03, 0.02), 0.25, coat=0.8)
        a = self.alarm = empty('alarm', g, (0.72, 1.28, 1.72))
        box((0, 0, 0), (1.05, 0.26, 1.35), red, 0.06, a)
        text('HEAT', 0.30, mat('alarm text', (0.98, 0.95, 0.88), 0.5), a, (0, -0.145, 0.36), 'lilita-one', 'CENTER')
        self.knob = lathe([(0, 0.20), (0.20, 0.18), (0.24, 0.10), (0.24, 0)], mat('knob', (0.96, 0.93, 0.85), 0.3, coat=0.6), a, (0, -0.13, -0.12))
        self.knob.rotation_euler = (math.pi / 2, 0, 0)
        self.bulb = mat('alarm bulb', (1.0, 0.10, 0.04), 0.3, emit=0.2)
        ball((0, -0.02, 0.80), (0.22, 0.20, 0.20), self.bulb, a, 24)

    def only(self, *things):
        super().only(*things)
        for o in (self.inside, self.bath):
            show(o, o in things)
        for p in self.puffs:
            p.location.z = -9
        for h in self.hearts:
            h.location.z = -9
        self.lick(0), self.heat(0)
        self.beam.data.energy = 0
        self.k.light('day', centre=(X, 0))

    def lick(self, u):
        """Tongue out, 0 to 1."""
        self.tongue.hide_render = u <= 0.02 or self.pip.hidden
        self.tongue.location = (0.02, -0.72 - 0.26 * u, -0.36 - 0.02 * u)
        self.tongue.rotation_euler = (0.18 - 0.35 * u, 0, 0)

    def heat(self, u, t=0.0, flames=0.0):
        for e, c in self.ramp:
            e.color = tuple(lerp(a, b, u) for a, b in zip(c, (0.80, 0.045, 0.02, 1)))
        show(self.fire, flames > 0.02 and not self.pip.hidden)
        for i, (f, k) in enumerate(self.flames):
            s = flames * k * (1 + 0.22 * math.sin(t * 23 + i * 2.1))
            f.scale = (0.9 * s + 0.01, 0.9 * s + 0.01, s * (1 + 0.20 * math.sin(t * 31 + i)) + 0.01)
            f.rotation_euler = (0, 0.20 * math.sin(t * 17 + i * 1.7), 0)

    def smoke(self, t, src, n=34, rise=1.5, size=1.0, spread=0.25, drift=0.0, life=1.3):
        """`src` is a point, or a function of the time a puff was born."""
        for p, (a, b, c, d) in list(zip(self.puffs, self.seeds))[:n]:
            q = (t + a * life) % life
            born = t - q
            if born < 0:
                continue
            x, y, z = src(born) if callable(src) else src
            p.location = (x + spread * (b - 0.5) + drift * q, y + spread * (c - 0.5), z + rise * q)
            r = 0.62 * size * (0.35 + 1.0 * q / life) * (0.6 + 0.6 * d) * (1 - smooth(q, life * 0.6, life))
            p.scale = (r * 0.8, r * 0.8, r * 0.8)

    def swoon(self, t, *spots):
        for i, h in enumerate(self.hearts):
            x, y, z = spots[i % len(spots)]
            q = (t + i * 0.31) % 1.5
            if t - q < -0.4:
                continue
            h.location = (x + 0.25 * math.sin(i * 2 + q * 3), y - 0.2, z + 0.95 * q)
            k = 1.3 * smooth(q, 0, 0.2) * (1 - smooth(q, 1.1, 1.5))
            h.scale = (k, k, k)

    def spot(self, colour, energy, at, loc=(-2.6, -3.4, 4.2)):
        self.beam.data.color, self.beam.data.energy = colour, energy
        self.beam.location = (at[0] + loc[0], at[1] + loc[1], loc[2])
        aim(self.beam, (at[0], at[1], 1.0))


def him(**p):
    """He has never stood up straight in his life."""
    return {**dict(x=X, y=-0.3, lid=0.44, browa=-0.05, browr=0.45, browh=0.05, smile=0.55, mw=0.17, mx=0.03, teeth=1, roll=-0.10), **p}


# ── 1. An entrance ────────────────────────────────────────────────────────
def shot_enter(s, t):
    s.only(s.chili)
    s.k.light('dawn', centre=(X, 0))
    s.spot((1.0, 0.30, 0.12), 420, (X, -0.3))
    go = smooth(t, 0, 1.35)
    s.chili.pose(**him(x=X + lerp(1.9, 0.0, go), z=0.05 * abs(math.sin(t * 6)) * (1 - go), roll=0.13 * math.sin(t * 6) * (1 - go) - 0.10 * go, yaw=lerp(-0.7, 0, go), lookx=lerp(-0.6, 0, go), lid=lerp(0.6, 0.44, go)))
    s.smoke(t, (X + 0.4, 1.3, 0.0), 26, 0.25, 1.3, 3.6, 0, 2.2)
    return (X + 0.1, -4.9 + 0.2 * t, 0.62), (X + 0.1, 0, 1.25), 41, 2.6, None


def shot_swoon(s, t):
    s.only(s.pearl, s.bruno, s.blue)
    s.k.light('dawn', centre=(X, 0))
    s.swoon(t + 0.6, (X - 0.75, -0.2, 1.3), (X + 0.7, -0.2, 1.3), (X, 0.8, 1.5))
    melt = lambda o: dict(seated=True, lid=0.30 + 0.05 * math.sin(t * 3 + o), browa=-0.6, browh=0.6, smile=0.8, mw=0.13, pupil=1.25, lookx=0.55, looky=0.15, roll=0.08 * math.sin(t * 2.4 + o))
    s.pearl.pose(**{**melt(0), 'x': X - 0.70, 'y': -0.2, 'open': 0.12})
    s.bruno.pose(**{**melt(1.5), 'x': X + 0.62, 'y': -0.2, 'open': 0.36 * say(1.65 + t, 'bruno'), 'sq': -0.10 * smooth(t, 1.5, 1.9)})
    s.blue.pose(**{**melt(3), 'x': X - 0.05, 'y': 0.95, 'z': 0.25, 'roll': lerp(0, 1.2, smooth(t, 1.0, 1.45)), 'lid': lerp(0.3, 1, smooth(t, 0.9, 1.0))})  # gone
    return (X, -5.6 + 0.1 * t, 1.25), (X, 0, 1.05), 41, 2.6, None


def shot_know(s, t):
    s.only(s.chili)
    s.k.light('dawn', centre=(X, 0))
    s.spot((1.0, 0.36, 0.16), 380, (X, -0.3))
    s.chili.pose(**him(lid=0.44 + 0.5 * blink(t, 0.95), roll=lerp(-0.10, 0.06, smooth(t, 0.1, 0.9)), browr=0.45 + 0.4 * smooth(t, 0.5, 0.75), open=0.32 * say(3.65 + t, 'chili')))
    return (X, -4.5 + 0.35 * t, 1.36), (X, 0, 1.30), 41, 2.2, None


def shot_doubt(s, t):
    s.only(s.chili, s.pip, s.pearl)
    s.pearl.pose(x=X - 1.35, y=0.9, z=0.15, seated=True, lookx=0.7, lid=0.3, smile=0.7, browa=-0.6, browh=0.5, roll=0.06 * math.sin(t * 2.4))
    s.chili.pose(**him(x=X - 0.62, y=-0.2, yaw=0.32, lookx=0.7, looky=-0.15, lid=0.44 + 0.5 * blink(t, 2.9), roll=track(t, (1.2, -0.10), (1.8, 0.10), (3.0, 0.10), (3.6, -0.04)), browr=0.4 + 0.4 * smooth(t, 2.0, 2.3), open=0.32 * say(4.95 + t, 'chili')))
    s.pip.act(lambda q: dict(x=X + 0.86, y=-0.35, yaw=track(q, (0, 0.1), (1.2, 0.1), (1.5, -0.35), (3.2, -0.35), (3.4, 0.05), (4.1, 0.05), (4.35, -0.45)), lid=0.42 + 0.5 * blink(q, 0.9, 2.4), lookx=track(q, (1.1, 0), (1.4, -0.8), (3.2, -0.8), (3.35, 0), (4.1, 0), (4.3, -0.8)), looky=track(q, (1.1, 0), (1.4, 0.35), (3.2, 0.35), (3.35, 0)), browa=0.2, browr=0.7, browh=0.1, smile=-0.10, mw=0.14, open=0.34 * say(4.95 + q), teeth=1, hl=(-0.42, -0.80, -0.32), hr=(0.42, -0.82, -0.28)), t)
    return (X + 0.08, -6.0 + 0.3 * smooth(t, 0, 4), 1.40), (X + 0.08, 0, 1.22), 41, 2.6, None


# ── 2. One lick ───────────────────────────────────────────────────────────
def shot_lick(s, t):
    s.only(s.chili, s.pip)
    s.chili.pose(**him(x=X - 0.60, y=-0.2, yaw=0.10, lid=0.44, lookx=0.8, looky=-0.3, roll=-0.02, sq=0.02 * smooth(t, 0.55, 0.7), browr=0.8))
    lean = smooth(t, 0.05, 0.42) - 0.8 * smooth(t, 0.85, 1.05)
    s.pip.act(lambda q: dict(x=X + 0.78 - 0.18 * lean, y=-0.45, yaw=-1.15, pitch=0.0, roll=-0.10 * lean, lid=lerp(0.35, 1.0, smooth(q, 0.35, 0.48)), browa=0.1, browh=0.3, smile=0.1, open=0.35 * smooth(q, 0.25, 0.4) * (1 - smooth(q, 0.9, 1.0)), mw=0.13, hl=(-0.75, -0.40, -0.45), hr=(0.75, -0.40, -0.45)), t)
    s.lick(smooth(t, 0.30, 0.46) * (1 - smooth(t, 0.82, 0.94)))
    return (X + 0.05, -5.0, 1.32), (X + 0.05, 0, 1.15), 41, 2.4, None


def shot_beat(s, t):
    """Nothing. Nothing. Nothing."""
    s.only(s.pip)
    up = smooth(t, 1.9, 3.7)
    tw = smooth(t, 2.0, 2.4)
    s.heat(up, t, smooth(t, 3.35, 3.65))
    s.pip.act(lambda q: dict(x=X, y=-0.4, lid=lerp(0.34, 0.02, smooth(q, 2.3, 3.2)) + 0.6 * blink(q, 0.35, 1.75) + 0.25 * blink(q, 2.15, 2.4), lidr=lerp(0.34, 0.02, smooth(q, 2.6, 3.4)) + 0.6 * blink(q, 0.35, 1.75) + 0.5 * blink(q, 2.05, 2.25, 2.45), eye=1 + 0.20 * up, pupil=1 - 0.45 * up, looky=track(q, (0.2, 0.3), (0.5, 0), (2.9, 0), (3.2, 0.9), (3.5, 0)), browa=lerp(0.2, -0.8, tw), browh=0.2 + 0.7 * up, browr=None, smile=lerp(0.35, -0.5, smooth(q, 1.9, 2.3)), mw=0.14 + 0.03 * up, open=max(0.32 * say(10.5 + q), 0.5 * smooth(q, 3.45, 3.7)), teeth=1, hl=(-0.62, -0.68, -0.36), hr=(0.62, -0.68, -0.36), sq=0.10 * up + shiver(q, 0.022 * up), roll=shiver(q + 2, 0.02 * up)), t)
    if t > 2.5:
        s.smoke(t - 2.5, (X, -0.35, 1.62), 26, 1.5, 0.8 * up, 0.5)
    return (X, lerp(-4.4, -3.3, smooth(t, 1.8, 3.7)), 1.16), (X, 0, 1.12), 41, 2.2, None


# ── 3. Everything falls apart ─────────────────────────────────────────────
def lap(t):
    return X + 1.45 * math.sin(t * 5.2)


def shot_chaos(s, t):
    s.only(s.chili, s.pip, s.pearl, s.bruno, s.blue)
    s.heat(1, t, 1)
    s.chili.pose(**him(x=X, y=0.55, lid=0.46 + 0.5 * blink(t, 1.4), lookx=0.8 * math.sin(t * 5.2 - 0.2), looky=-0.35, roll=-0.08))
    for e, x, k in ((s.pearl, -1.55, 0.0), (s.bruno, 1.55, 1.0), (s.blue, 0.85, 2.0)):
        e.pose(x=X + x, y=1.15, z=0.25 + 0.28 * abs(math.sin(t * 8 + k)), seated=True, roll=0.18 * math.sin(t * 16 + k), lid=0.02, eye=1.14, browa=-1, browh=0.8, smile=-0.5, mw=0.14, open=0.30 + 0.12 * math.sin(t * 13 + k), lookx=0.6 * math.sin(t * 5 + k))
    face = lambda q: math.cos(q * 5.2)
    s.pip.act(lambda q: dict(x=lap(q), y=-0.75, z=0.10 * abs(math.sin(q * 15)), yaw=0.75 * face(q), roll=0.10 * math.sin(q * 15), lid=0.02, eye=1.18, pupil=0.6, browa=-1, browh=0.9, smile=-0.4, mw=0.18, open=max(0.55 * say(14.4 + q), 0.30), teeth=1, hl=(-0.85, -0.2, 0.62 + 0.2 * math.sin(q * 29)), hr=(0.85, -0.2, 0.62 - 0.2 * math.sin(q * 29)), fl=(0, 0.22 * math.sin(q * 15), 0.16 * max(0, math.cos(q * 15))), fr=(0, -0.22 * math.sin(q * 15), 0.16 * max(0, -math.cos(q * 15)))), t)
    s.smoke(t, lambda b: (lap(b), -0.65, 1.55), 34, 1.0, 0.9, 0.25, 0, 0.9)
    j = shiver(t, 0.012)
    return (X + j, -7.6, 1.70 + j), (X + j, 0, 1.45), 41, 2.8, None


def shot_told(s, t):
    s.only(s.chili)
    s.chili.pose(**him(lid=0.46 + 0.5 * blink(t, 1.85), lookx=track(t, (0.0, 0.9), (0.18, -0.9), (0.5, 0.9), (0.72, 0)), roll=lerp(-0.08, 0.08, smooth(t, 0.4, 1.6)), browr=0.5 + 0.3 * smooth(t, 1.0, 1.3), smile=0.6, open=0.32 * say(17.3 + t, 'chili')))
    s.smoke(t + 1, lambda b: (X + 2.0 * math.sin(b * 7), 0.75, 1.0), 30, 0.7, 0.9, 0.3)
    return (X, -4.6 + 0.25 * t, 1.34), (X, 0, 1.28), 41, 2.2, None


def shot_water(s, t):
    """In up to the waist, and it isn't helping."""
    s.only(s.water, s.pip)
    s.heat(1, t, lerp(1.0, 0.9, smooth(t, 0, 0.4)))
    s.water.pose(x=X, y=0, seated=True, lid=0.50 + 0.45 * blink(t, 1.5, 3.9), lookx=0, looky=track(t, (0.9, 0.9), (1.4, 0.9), (1.7, 0)), browa=-0.3, browh=0.1, smile=track(t, (1.8, -0.1), (3.6, -0.25)), mw=0.13, open=0.30 * say(19.5 + t, 'water'), sq=settle(t, 0.05, -0.07))
    top = 1.30
    s.pip.act(lambda q: dict(x=X, y=0.02, z=top + 0.05 * math.sin(q * 9) + settle(q, 0.05, 0.30, 11, 5), lid=0.03 + blink(q, 1.2), eye=1.16, pupil=0.6, lookx=0.4 * math.sin(q * 8), looky=track(q, (1.7, 0), (2.0, -0.9)), browa=-1, browh=0.8, smile=-0.6, mw=0.17, open=max(0.5 * say(19.5 + q), 0.16), teeth=1, roll=0.06 * math.sin(q * 17), hl=(-0.95, -0.2, 0.35 + 0.2 * math.sin(q * 21)), hr=(0.95, -0.2, 0.35 - 0.2 * math.sin(q * 21))), t)
    s.smoke(t + 1, (X, 0, top + 1.55), 34, 1.6, 0.9, 0.8)
    return (X, -8.0 + 0.4 * smooth(t, 1.5, 3.8), 1.75), (X, 0, 1.75), 41, 2.8, None


# ── 4. Professional help ──────────────────────────────────────────────────
def siren(s, t, k=1.0):
    on = math.sin(t * 9) > 0
    s.spot((1.0, 0.04, 0.03) if on else (0.05, 0.16, 1.0), 330 * k, (X, -0.3), (2.8 if on else -2.8, -3.0, 2.6))


def shot_medic(s, t):
    s.only(s.milk)
    s.k.light('day', to='night', u=0.55, centre=(X, 0))
    siren(s, t)
    slide = smooth(t, 0.0, 0.42)
    s.milk.pose(x=X - lerp(3.4, 0, slide), y=-0.2, seated=True, roll=0.22 * (1 - smooth(t, 0.36, 0.5)) + settle(t, 0.44, -0.16, 13, 5), lid=0.24 + 0.6 * blink(t, 1.9), browa=0.7, browh=-0.05, smile=-0.15, mw=0.15, open=0.36 * say(23.7 + t, 'milk'), teeth=1, looky=0.15)
    s.smoke(max(0, t - 0.1), lambda b: (X - lerp(3.4, 0, smooth(b + 0.1, 0, 0.42)), -0.1, 0.1) if b < 0.35 else (0, 0, -9), 14, 0.3, 0.8, 0.5)
    return (X, -5.2 + 0.2 * t, 1.05), (X, 0, 1.22), 41, 2.4, None


def shot_whole(s, t):
    s.only(s.milk, s.water, s.pip)
    s.k.light('day', to='night', u=0.4, centre=(X, 0))
    siren(s, 2.3 + t, 0.6)
    s.heat(1, t, 1)
    g = 26.0
    s.milk.pose(x=X - 0.92, y=-0.70, seated=True, yaw=track(t, (0, 0.35), (2.4, 0.35), (2.9, 0.1)), lookx=track(t, (0, 0.8), (2.4, 0.8), (2.8, 0)), looky=track(t, (0, 0.8), (2.4, 0.8), (2.8, 0)), lid=0.26 + 0.6 * blink(t, 0.95, 3.2), browa=0.4, browr=track(t, (0, 0.8), (2.3, 0.8), (2.6, 0.3)), smile=0.05, mw=0.15, open=0.36 * say(g + t, 'milk'), teeth=1)
    s.water.pose(x=X + 0.72, y=0.10, seated=True, lid=0.52 + 0.4 * blink(t, 2.0), lookx=-0.8, browa=-0.4, smile=-0.3, mw=0.12)
    loud = smooth(t, 1.38, 1.48) * (1 - smooth(t, 2.25, 2.5))
    s.pip.act(lambda q: dict(x=X + 0.72, y=0.12, z=1.30 + 0.05 * math.sin(q * 9) + 0.10 * loud, yaw=-0.35, lookx=-0.7, looky=-0.6, lid=0.03 + blink(q, 1.1, 3.0), eye=1.14 + 0.08 * loud, pupil=0.6, browa=-1 + 1.7 * loud, browh=0.8 - 0.5 * loud, smile=-0.6, mw=0.17, open=max(0.6 * say(g + q), 0.16), teeth=1, roll=0.05 * math.sin(q * 17), hl=(-0.95, -0.2, 0.30 + 0.25 * math.sin(q * 21)), hr=(0.95, -0.2, 0.30 - 0.25 * math.sin(q * 21))), t)
    s.smoke(t + 1, (X + 0.72, 0, 2.85), 30, 1.4, 0.8, 0.7)
    return (X, -8.2 + 0.2 * t, 1.75), (X, 0, 1.72), 41, 2.8, None


def shot_bath(s, t):
    s.only(s.pip, s.k.bowl, s.bath)
    s.k.bowl.location = (X, -0.4, 0)
    show(s.k.powder, False), show(s.k.pool, False)
    cool = smooth(t, 0.35, 1.3)
    s.heat(1 - cool, t, 1 - smooth(t, 0.12, 0.35))
    s.pip.act(lambda q: dict(x=X, y=-0.4, z=lerp(1.5, 0.12, smooth(q, 0, 0.25)) + settle(q, 0.25, 0.10, 12, 5), lid=lerp(0.05, 0.86, smooth(q, 0.7, 1.4)), browa=lerp(-1, -0.4, cool), browh=0.4, smile=lerp(-0.5, 0.8, smooth(q, 0.8, 1.5)), mw=0.15, open=0.18 * smooth(q, 0.8, 1.1) * (1 - smooth(q, 1.6, 1.9)), hl=(-0.95, -0.55, 0.0), hr=(0.95, -0.55, 0.0), roll=0.04 * math.sin(q * 2)), t)
    if t > 0.2:
        s.smoke(t - 0.2, (X, 0.35, 1.1), 34, 1.9, 1.2 * (1 - smooth(t, 1.2, 2.1)) + 0.01, 1.5)
    return (X, -5.4 + 0.2 * t, 1.75), (X, 0, 1.18), 41, 2.6, None


# ── 5. What was burning ───────────────────────────────────────────────────
def shot_ask(s, t):
    s.only(s.pip, s.milk, s.k.bowl, s.bath)
    s.k.bowl.location = (X + 0.55, -0.4, 0)
    s.bath.location.x = X + 0.55
    show(s.k.powder, False), show(s.k.pool, False)
    s.pip.act(lambda q: dict(x=X + 0.55, y=-0.4, z=0.12, lid=0.30 + 0.6 * blink(q, 0.25), yaw=-0.25, lookx=-0.7, looky=0.1, browa=-0.1, browr=0.6, browh=0.3, smile=0.0, mw=0.13, open=0.34 * say(32.6 + q), teeth=1, hl=(-0.95, -0.55, 0.0), hr=(0.95, -0.55, 0.0)), t)
    s.milk.pose(x=X - 0.98, y=0.0, seated=True, yaw=0.35, lookx=0.7, lid=0.26, browa=0.1, smile=0.2, mw=0.14)
    s.bath.location.x = X + 0.55
    return (X, -6.2 + 0.1 * t, 1.65), (X, 0, 1.18), 41, 2.6, None


def shot_mouth(s, t):
    s.only(s.inside, s.chili)
    s.bath.location.x = X
    g = 34.2
    lean = smooth(t, 3.35, 3.75)
    ring = t > 3.72 and t < 6.3
    flash = 0.5 + 0.5 * math.sin(t * 22) if ring else 0
    s.k.light('day', centre=(X, 0))
    s.k.key.data.energy *= 0.8
    s.spot((1.0, 0.08, 0.03), 190 * flash, (X, 0), (0.7, -2.2, 3.0))
    s.bulb.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0.15 + 9 * flash
    s.alarm.location.x = 0.72 + 0.02 * math.sin(t * 80) * ring
    s.knob.location.y = -0.13 + 0.09 * lean
    stroll = smooth(t, 1.4, 2.9)
    s.chili.show(t > 1.2)
    sway = 0.13 * math.sin(t * 7) * (stroll < 1) * (t > 1.4)
    s.chili.pose(**him(x=X + lerp(-3.0, -0.42, stroll) + 0.16 * lean, y=0.45, z=0.10, yaw=track(t, (1.4, 0.7), (2.8, 0.6), (3.2, -0.1)), roll=sway + 0.30 * lean, lookx=track(t, (2.8, 0.7), (3.3, 0)), lid=0.44 + 0.5 * blink(t, 3.1, 6.45), browr=0.5 + 0.3 * smooth(t, 5.2, 5.5), open=0.32 * say(g + t, 'chili')))
    push = smooth(t, 4.6, 6.2)
    return (X + lerp(0.25, 0.0, push), lerp(-6.6, -5.4, push), 1.70), (X + lerp(0.25, 0.0, push), 0, lerp(1.75, 1.55, push)), 41, 2.8, None


# ── 6. The other one ──────────────────────────────────────────────────────
def shot_chill(s, t):
    s.only(s.shy)
    s.spot((0.75, 1.0, 0.55), 160, (X, -0.3))
    glide = smooth(t, 0.0, 0.9)
    s.shy.pose(x=X + lerp(2.6, 0, glide), y=-0.3, roll=0.16 * math.sin(t * 2.6) * 0.6 + 0.05, yaw=lerp(-0.5, 0, glide), lid=0.56 + 0.4 * blink(t, 1.6), browa=-0.15, browh=0.0, smile=0.5, mw=0.18, open=0.30 * say(41.0 + t, 'shy'), teeth=1)
    return (X, -4.5 + 0.1 * t, 1.12), (X, 0, 1.10), 41, 2.2, None


def shot_usually(s, t):
    s.only(s.shy, s.pip)
    g = 44.2
    lean = smooth(t, 1.75, 2.5)
    s.shy.pose(x=X - 0.55, y=-0.25, yaw=track(t, (0, 0.30), (1.9, 0.30), (2.2, 0.0)), roll=0.05 * math.sin(t * 2.6), lid=0.56 + 0.4 * blink(t, 1.2) - 0.25 * smooth(t, 2.0, 2.2), lookx=track(t, (0, 0.7), (1.8, 0.7), (2.0, 0)), browa=-0.15, browr=0.6 * smooth(t, 2.05, 2.3), smile=0.5, mw=0.18, open=0.30 * say(g + t, 'shy'), teeth=1)
    s.pip.act(lambda q: dict(x=X + 0.82 - 0.22 * smooth(q, 1.75, 2.5) - 0.10 * smooth(q, 3.2, 3.8), y=-0.45, yaw=track(q, (0, -0.3), (1.5, -0.3), (2.0, -1.10)), roll=-0.10 * lean, lid=track(q, (0, 0.2), (0.3, 0.7), (1.3, 0.25), (1.9, 0.35), (2.4, 1.0)), lookx=-0.7, browa=-0.4, browh=0.5, smile=0.7, mw=0.15, open=max(0.34 * say(g + q), 0.35 * smooth(q, 2.5, 2.8)), teeth=1, hl=(-0.62, -0.62, -0.35), hr=(0.62, -0.62, -0.35)), t)
    s.lick(smooth(t, 2.6, 3.75) * 0.95)
    if t > 2.3:
        s.smoke(t - 2.3, (X - 0.42, -0.2, 1.68), 8, 0.8, 0.45, 0.1)
    return (X + 0.08, lerp(-5.6, -4.8, smooth(t, 1.8, 3.7)), 1.28), (X + 0.08, 0, 1.12), 41, 2.4, None


SHOTS = [
    ('enter', 0.0, 1.65, shot_enter),
    ('swoon', 1.65, 3.65, shot_swoon),
    ('know', 3.65, 4.95, shot_know),
    ('doubt', 4.95, 9.40, shot_doubt),
    ('lick', 9.40, 10.50, shot_lick),
    ('beat', 10.50, 14.40, shot_beat),
    ('chaos', 14.40, 17.30, shot_chaos),
    ('told', 17.30, 19.50, shot_told),
    ('water', 19.50, 23.70, shot_water),
    ('medic', 23.70, 26.00, shot_medic),
    ('whole', 26.00, 30.40, shot_whole),
    ('bath', 30.40, 32.60, shot_bath),
    ('ask', 32.60, 34.20, shot_ask),
    ('mouth', 34.20, 41.00, shot_mouth),
    ('chill', 41.00, 44.20, shot_chill),
    ('usually', 44.20, 48.05, shot_usually),
]
END = 48.05
cut = Cut(say, start=0.45, beats={1.65: 0.05, 3.65: 0.20, 4.95: 0.20, 9.40: 0.10, 10.50: 0.55, 12.40: 0.10, 14.40: 1.0, 17.30: 0.15, 19.50: 0.20, 23.70: 0.20, 26.00: 0.05, 30.40: 0.45, 32.60: 1.35, 34.20: 0.10, 41.00: 0.20, 44.20: 0.15, 48.05: 0.85}, gaps=[
    0.0, 0.10, 0.10, 0.10, 0.10, 0.05, 0.10, 0.05, 0.05, 0.05, 0.10, 0.10, 0.02, 0.0, 0.03, 0.15, 0.05, 0.05, 0.15, 0.10, 0.10, 0.65])
LINES, SHOTS, NOTES, END = cut.apply(LINES, SHOTS, NOTES, END)

BAND = dict(low='saxello short', lead='xylophone', top='glockenspiel', bed='bowed vibes')  # he brought his own horns


def score(m, a):
    m = cut.mix(m)
    mu = lambda t, x, g=1.0, p=0.0: m.put('music', t, x, g, p)
    fx = lambda t, x, g=1.0, p=0.0: m.put('fx', t, x, g, p)
    walk = lambda t, notes, gap, g=0.24: [mu(t + i * gap, a.pizz(n), g, -0.2) for i, n in enumerate(notes) if n]
    # His entrance music. He brought it himself
    mu(0.0, a.pad([36, 48, 55, 58, 62], 5.0), 0.40), walk(0.05, (36, 0, 48, 46, 0, 43, 36, 0, 36, 0, 48, 46, 0, 43, 41), 0.33, 0.30)
    for i in range(15):
        mu(0.05 + i * 0.33, a.brush(), 0.10, 0.25)
    fx(0.0, a.whoosh(1.3, 120, 700), 0.30)
    for i in range(7):
        mu(1.75 + i * 0.26, a.celesta((79, 82, 86)[i % 3]), 0.07, 0.5 * (-1) ** i)
    fx(3.10, a.thump(), 0.30), mu(4.85, a.pizz(36), 0.34)
    walk(5.0, (43, 0, 46, 0, 48, 0, 46, 0, 43, 0, 41, 0), 0.36, 0.20)
    # Lick
    fx(9.45, a.whoosh(0.3, 200, 900), 0.14), fx(9.88, a.squeak(420, 700, 0.18), 0.10), mu(10.28, a.pizz(48), 0.24)
    for i in range(4):  # the clock in an empty room
        fx(10.60 + i * 0.5, a.tick(), 0.18)
    for i in range(12):
        mu(12.55 + i * 0.15, a.marimba(55 + i), 0.07 + 0.012 * i, 0.3 * (-1) ** i)
    fx(12.6, a.whoosh(1.75, 90, 3200), 0.55), fx(13.95, a.squeak(700, 2400, 0.42), 0.14)
    # Chaos
    c = 14.4
    fx(c, a.thump(), 0.60)
    for i in range(23):
        mu(c + i * 0.125, a.pizz((60, 67, 63, 67, 58, 67, 62, 67)[i % 8]), 0.28, 0.4 * (-1) ** i)
        if i % 3 == 0:
            fx(c + i * 0.125, a.clack(1, 900 + 300 * (i % 4)), 0.18, 0.6 * (-1) ** i)
    for i in range(5):
        fx(c + 0.1 + i * 0.6, a.whoosh(0.4, 400, 2600), 0.24, 0.6 * (-1) ** i)
    mu(17.35, a.pad([36, 48, 55, 58, 62], 2.2), 0.42), walk(17.4, (36, 0, 48, 46, 0, 43), 0.33, 0.30)
    # Splash
    fx(19.50, a.plop(3, 300), 0.50), fx(19.52, a.whoosh(0.9, 900, 5200), 0.36), walk(20.0, (41, 0, 40, 0, 41, 0, 40, 0, 38), 0.40, 0.20)
    for i in range(12):
        fx(19.9 + i * 0.3, a.plop(1, 500 + 60 * (i % 4)), 0.09, 0.4 * (-1) ** i)
    # Siren, played on whatever was in the drawer
    for i in range(14):
        mu(23.70 + i * 0.34, a.marimba((76, 70)[i % 2]), 0.13 if i < 7 else 0.07, 0.5 * (-1) ** i)
    fx(23.72, a.scrub(0.40), 0.30, -0.3), fx(24.14, a.thump(), 0.34)
    walk(26.0, (43, 0, 43, 0, 43, 0), 0.22, 0.22), mu(28.55, a.pizz(36), 0.30), mu(30.05, a.celesta(84), 0.10)
    fx(30.62, a.plop(3, 260), 0.50), fx(30.7, a.whoosh(1.6, 5200, 700), 0.46), mu(31.0, a.pad([53, 60, 64, 69], 3.0), 0.42), mu(31.6, a.celesta(81), 0.10)
    # The alarm
    walk(32.8, (41, 0, 45, 0), 0.30, 0.20), mu(34.2, a.pad([38, 45, 53, 57], 3.8), 0.32), fx(34.2, a.whoosh(0.5, 100, 700), 0.30)
    walk(35.6, (36, 0, 48, 46, 0, 43), 0.27, 0.26), fx(37.92, a.clack(1, 1100), 0.40)
    for i in range(20):
        mu(37.95 + i * 0.125, a.celesta(93 if i % 2 else 88), 0.10 * (0.55 if i > 10 else 1), 0.3 * (-1) ** i)
    mu(40.9, a.pizz(36), 0.32)
    # The other one
    mu(41.0, a.pad([41, 53, 57, 60, 64], 7.0), 0.36), fx(41.05, a.whoosh(0.8, 200, 900), 0.18, 0.4)
    walk(41.1, (41, 0, 0, 48, 0, 53, 0, 0, 41, 0, 0, 48, 0, 53), 0.33, 0.24)
    for i in range(20):
        mu(41.1 + i * 0.33, a.brush(), 0.07, 0.25)
    fx(47.65, a.tick(), 0.20), fx(47.92, a.thump(), 0.62)
