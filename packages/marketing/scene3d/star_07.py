"""Star 7: Fridge or Counter. Two eggs, one ocean, and a coat.

What is claimed, and where it comes from, is in facts/pip-st7-fridge.md.
"""
import math
import random

import bpy

from kit import TAU, Cut, Mouths, Tube, ball, box, clamp, empty, hop, lathe, lerp, mat, settle, show, smooth, text, track, tube
from cast import S, Egg, reach
from cold import COLD, ColdStage
from episode_01 import blink, shiver

FPS = 24
TITLE = 'Fridge or Counter'

LINES = [
    (0.30, 'You live in the FRIDGE?'),
    (1.90, "You DON'T?!"),
    (3.40, "He's just... OUTSIDE! Like an animal!"),
    (6.00, "Easy! You're both right."),
    (7.60, 'WHAT?!'),
    (9.00, 'In America, eggs get washed before they get sold.'),
    (12.00, 'I was a BABY!'),
    (13.60, 'It gets you clean. But it takes off your coat.'),
    (16.60, 'My WHAT?'),
    (17.80, 'A thin coat, all over the shell. It keeps the germs out.'),
    (21.20, 'Ow.'),
    (22.40, "Ooh. This one's open!"),
    (24.60, 'They took my COAT!'),
    (26.40, 'So you need the cold. It stops them growing.'),
    (30.00, 'Mmm. Oh, yeah.'),
    (32.00, 'And once an egg has been in the fridge, it stays in the fridge.'),
    (36.00, 'And him?'),
    (37.20, 'They let him keep his coat.'),
    (39.40, 'Nobody has EVER washed me.'),
    (43.20, "What's that on you?"),
    (45.00, 'Character.'),
]
SPEAKERS = {**{i: 'brit' for i in (0, 18, 20)}, **{i: 'yank' for i in (1, 2, 6, 8, 12, 14, 16)}, 4: 'both', 10: 'germ', 11: 'germ'}
say = Mouths('star_07', LINES, SPEAKERS)
PUNCH = {'fridge', "don't", 'outside', 'animal', 'both', 'what', 'washed', 'baby', 'clean', 'coat', 'germs', 'out', 'open', 'cold', 'growing', 'stays', 'him', 'ever', 'character'}
NOTES = [(5.8, 8.8, [(5.8, 'USA: fridge'), (6.6, 'UK: counter')]), (32.0, 35.6, [(32.0, 'Bought cold? Keep it cold.')]), (45.9, 48.8, [(45.9, 'Fridge or counter?'), (46.7, 'And where are you from?')])]

X = -1.6
WASH = 70.0
SHELL = 100.0


class Stage(ColdStage):
    def __init__(self):
        super().__init__()
        self.brit = Egg('Brit', mat('brit', (0.62, 0.33, 0.17), 0.45, sss=0.12, bump=(9, 0.07), vary=(9, (0.50, 0.24, 0.11), 0.2, (1, 1, 1))), limbs=True, blush=(0.85, 0.28, 0.16))
        self.yank = Egg('Yank', mat('yank', (0.94, 0.92, 0.88), 0.30, sss=0.15, coat=0.3), limbs=True, blush=(1.0, 0.45, 0.42))
        fuzz = lambda n, c: mat(n, c, 0.8, sheen=0.6, sss=0.2, bump=(14, 0.9))
        self.germs = [Egg(f'Germ {i}', fuzz(f'germ {i}', c), limbs=True, blush=(0.30, 0.55, 0.10)) for i, c in enumerate(((0.36, 0.62, 0.08), (0.50, 0.20, 0.62), (0.20, 0.58, 0.40)))]
        self.eggs += [self.brit, self.yank, *self.germs]
        self._dress(), self._door(), self._wash(), self._close()

    def _dress(self):
        felt = mat('bowler', (0.025, 0.022, 0.025), 0.7, sheen=0.5)
        h = self.bowler = empty('bowler', self.brit.mid, (0, 0, 0))
        lathe([(0, 1.30), (0.22, 1.27), (0.42, 1.14), (0.50, 0.92), (0.52, 0.74), (0.74, 0.72), (0.80, 0.80), (0.77, 0.81), (0.70, 0.76), (0.50, 0.78)], felt, h, seg=80)
        lathe([(0.535, 0.75), (0.525, 0.88)], mat('bowler band', (0.35, 0.03, 0.05), 0.5), h, seg=80)
        # Three things nobody has ever washed off
        muck = mat('character', (0.16, 0.085, 0.03), 0.8, bump=(20, 0.6))
        self.muck = empty('muck', self.brit.mid)
        for x, z, k in ((0.42, -0.50, 0.13), (0.52, -0.42, 0.07), (-0.50, 0.30, 0.06)):
            ball(self.brit.skin(x, z, -0.01), (k, 0.03, k * 0.72), muck, self.muck, 20)
        plume = mat('feather', (0.90, 0.80, 0.62), 0.8, sheen=0.5)
        f = self.plume = empty('plume', self.brit.mid, self.brit.skin(-0.52, -0.42, 0.02))
        o = ball((0, 0, 0.16), (0.075, 0.012, 0.20), plume, f, 20)
        tube([(0, -0.012, -0.10), (0, -0.016, 0.34)], 0.008, mat('quill', (0.98, 0.94, 0.84), 0.5), f)
        f.rotation_euler = (-0.15, -0.7, 0)
        china = mat('china', (0.95, 0.94, 0.92), 0.12, coat=1)
        c = self.tea = empty('tea')
        lathe([(0, 0), (0.07, 0), (0.08, 0.03), (0.15, 0.10), (0.19, 0.22), (0.175, 0.22), (0.13, 0.10), (0, 0.06)], china, c, seg=40)
        lathe([(0, 0.18), (0.165, 0.185)], mat('tea', (0.30, 0.11, 0.03), 0.05, coat=1), c, seg=30)
        tube([(0.17, 0, 0.18), (0.27, 0, 0.18), (0.27, 0, 0.09), (0.14, 0, 0.07)], 0.018, china, c)
        # Cold country
        ice = mat('brow frost', (0.90, 0.97, 1.0), 0.5, sss=0.3, bump=(24, 0.7))
        self.rime = empty('rime', self.yank.mid)
        for s in (-1, 1):
            for i in range(4):
                x = s * (0.14 + 0.08 * i)
                ball(self.yank.skin(x, 0.50 + 0.02 * math.sin(i * 2), 0.03), (0.06, 0.04, 0.05), ice, self.rime, 12)
        wool = mat('scarf', (0.62, 0.04, 0.05), 0.95, sheen=0.5, bump=(30, 0.6))
        self.scarf = empty('scarf', self.yank.mid)
        tube([(0.775 * math.cos(a), 0.775 * math.sin(a), -0.47 + 0.03 * math.sin(3 * a)) for a in [TAU * k / 32 for k in range(33)]], 0.075, wool, self.scarf)
        tube([(0.38, -0.80, -0.50), (0.46, -0.88, -0.66), (0.43, -0.88, -0.88)], 0.075, wool, self.scarf, [1, 1.0, 1.2])
        self.film = ball((0, 0, 0), 1, mat('bloom', (1.0, 0.86, 0.50), 0.15, coat=1, alpha=0.16, emit=0.35), None, 64)

    def _door(self):
        g = self.fridge = empty('fridge', None, (X + 1.55, 0.95, 0))
        white = mat('enamel', (0.86, 0.88, 0.86), 0.18, coat=1)
        box((0, 0.65, 2.3), (2.1, 0.1, 4.6), mat('cold light', (0.55, 0.85, 1.0), 0.6, emit=0.9), 0, g)
        for x in (-1.12, 1.12):
            box((x, 0.1, 2.3), (0.16, 1.2, 4.7), white, 0.05, g)
        for z in (1.85, 3.1):
            box((0, 0.2, z), (2.1, 0.8, 0.05), mat('shelf glass', (0.70, 0.90, 0.95), 0.05, coat=1), 0.01, g)
        d = self.door = empty('door', g, (1.18, -0.50, 0))
        box((-1.15, -0.08, 2.35), (2.3, 0.24, 4.7), white, 0.10, d)
        tube([(-2.08, -0.24, 1.0), (-2.08, -0.40, 1.1), (-2.08, -0.40, 2.3), (-2.08, -0.24, 2.4)], 0.05, mat('steel', (0.62, 0.60, 0.57), 0.22, metal=1), d)

    def _wash(self):
        """A car wash. He is the car."""
        g = self.wash = empty('wash', None, (WASH, 0, 0))
        steel = mat('steel', (0.62, 0.60, 0.57), 0.22, metal=1)
        box((0, 2.2, 3), (14, 0.2, 9), mat('plant wall', (0.36, 0.56, 0.66), 0.4, coat=0.4), 0, g)
        for i in range(-6, 7):
            box((i * 0.95, 2.08, 3), (0.03, 0.03, 9), mat('plant line', (0.24, 0.42, 0.52), 0.5), 0, g)
        box((0, -4, -0.40), (16, 14, 0.1), mat('plant floor', (0.26, 0.34, 0.38), 0.15, coat=0.7), 0, g)
        box((0, 0, 0.18), (12, 1.5, 0.20), mat('belt', (0.05, 0.055, 0.06), 0.7), 0.08, g)
        self.cleats = [box((0, 0, 0.29), (0.07, 1.48, 0.04), mat('cleat', (0.16, 0.17, 0.18), 0.6), 0.01, g) for _ in range(16)]
        for y in (-0.80, 0.80):
            box((0, y, 0.18), (12, 0.08, 0.34), steel, 0.03, g)
        self.brushes = []
        for x, col in ((-1.18, (0.86, 0.16, 0.10)), (1.18, (0.10, 0.30, 0.75))):
            b = empty('brush', g, (x, 0.35, 1.55))
            bristle = mat('bristle %.1f' % x, col, 0.8, sheen=0.6, bump=(26, 1.0))
            o = lathe([(0, -1.05), (0.40, -1.05), (0.46, -0.9), (0.44, 0), (0.46, 0.9), (0.40, 1.05), (0, 1.05)], bristle, b, seg=90)
            for v in o.data.vertices:
                k = 1 + 0.14 * math.cos(9 * math.atan2(v.co.y, v.co.x) + 3 * v.co.z)
                v.co.x, v.co.y = v.co.x * k, v.co.y * k
            tube([(0, 0, -1.3), (0, 0, 2.2)], 0.07, steel, b)
            self.brushes.append(b)
        tube([(-1.9, 0.3, 0), (-1.9, 0.3, 3.0), (1.9, 0.3, 3.0), (1.9, 0.3, 0)], 0.10, steel, g)
        box((0, 0.1, 3.35), (2.9, 0.12, 0.62), mat('sign', (0.96, 0.80, 0.20), 0.4, coat=0.5), 0.08, g)
        text('EGG WASH', 0.42, mat('sign ink', (0.10, 0.16, 0.34), 0.6), g, (0, 0.02, 3.21), 'lilita-one', 'CENTER')
        water = mat('spray', (0.80, 0.93, 1.0), 0.05, coat=1, alpha=0.55)
        self.spray = [ball((0, 0, -9), 1, water, g, 8) for _ in range(90)]
        foam = mat('suds', (0.97, 0.98, 1.0), 0.35, sss=0.2, coat=0.6)
        rnd = random.Random(12)
        self.suds = [(ball((0, 0, -9), 1, foam, g, 14), rnd.uniform(-0.5, 0.5), rnd.uniform(-0.45, -0.1), rnd.uniform(0.1, 1.45), rnd.uniform(0.07, 0.19)) for _ in range(38)]
        self.drops = [tuple(rnd.random() for _ in range(4)) for _ in self.spray]

    def _close(self):
        """Up against the shell, where a germ is a person."""
        g = self.near = empty('near', None, (SHELL, 0, 0))
        box((0, 3.2, 2), (18, 0.2, 14), mat('near back', (0.05, 0.22, 0.24), 0.9), 0, g)
        box((0, -3, -0.05), (18, 14, 0.1), mat('near floor', (0.10, 0.26, 0.26), 0.4, coat=0.3), 0, g)
        self.walls = []
        for name, col in (('kept', (0.66, 0.37, 0.20)), ('washed', (0.94, 0.92, 0.88))):
            w = empty('wall', g)
            shell = mat('wall ' + name, col, 0.5, sss=0.1, bump=(4, 0.35))
            ball((2.9, 0.9, 1.6), (2.4, 1.6, 4.2), shell, w, 90)
            pore = mat('pore', (0.05, 0.03, 0.03), 0.9)
            for z, k in ((0.72, 0.34), (2.15, 0.16), (2.75, 0.12), (1.75, 0.09)):
                x = 2.9 - 2.4 * math.sqrt(max(0, 1 - ((z - 1.6) / 4.2) ** 2 - (0.5) ** 2 * 0.0))
                o = ball((x + 0.13, 0.45, z), (0.10, k * 0.9, k), pore, w, 28)
            self.walls.append(w)
        self.coat = ball((SHELL + 2.9, 0.9, 1.6), (2.52, 1.72, 4.3), mat('coat near', (1.0, 0.80, 0.38), 0.12, coat=1, alpha=0.28, emit=0.25), None, 90)
        ice = mat('germ ice', (0.80, 0.93, 1.0), 0.08, coat=1, alpha=0.30)
        self.block = box((0, 0, 0), (0.86, 0.80, 1.06), ice, 0.12, None)

    def only(self, *things):
        super().only(*things)
        for g in (self.fridge, self.wash, self.near, self.tea):
            show(g, g in things)
        for o in (self.film, self.coat, self.block):
            show(o, o in things)
        for o in self.spray:
            o.location.z = -9
        for o, *_ in self.suds:
            o.location.z = -9
        for o in (self.bowler, self.muck, self.plume):
            show(o, not self.brit.hidden)
        for o in (self.rime, self.scarf):
            show(o, not self.yank.hidden)
        for m in self.germs:
            m.root.scale = (S * 0.72,) * 3
        self.k.light('day', centre=(X, 0))

    def sip(self, p, up):
        """The cup goes where his hand goes."""
        cy, sy = math.cos(p.get('yaw', 0)), math.sin(p.get('yaw', 0))
        hx, hy, hz = p['hr']
        self.tea.location = (p['x'] + S * (hx * cy - hy * sy) - 0.06, p['y'] + S * (hx * sy + hy * cy) - 0.10, p.get('z', 0) + S * (1.34 + hz) - 0.02)
        self.tea.rotation_euler = (0.5 * up, 0, 0)


def lerp3(a, b, u):
    return tuple(lerp(p, q, u) for p, q in zip(a, b))


def gent(**p):
    return {**dict(lid=0.42, browa=-0.05, browr=0.5, browh=0.15, smile=0.45, mw=0.14, teeth=1, hl=(-0.78, -0.42, -0.45), hr=(0.62, -0.78, -0.30)), **p}


def cold_(t, **p):
    return {**dict(lid=0.10, browh=0.3, browa=-0.4, smile=-0.2, mw=0.16, teeth=1, hl=(-0.32, -0.86, -0.22), hr=(0.32, -0.86, -0.30)), **p}


# ── 1. Neighbours ─────────────────────────────────────────────────────────
def shot_live(s, t):
    s.only(s.brit, s.yank, s.fridge, s.tea)
    s.door.rotation_euler = (0, 0, 2.0 + 0.04 * math.sin(t * 3))
    b = gent(x=X - 0.92, y=-0.55, yaw=0.45, lookx=0.85, lid=0.34, browr=0.8, open=0.44 * say(t, 'brit'), hr=(0.66, -0.74, -0.30), roll=-0.03)
    s.brit.pose(**b)
    s.sip(b, 0)
    out = track(t, (0, 0.6), (0.6, 1.0, 'out'))
    jolt = smooth(t, 1.55, 1.68)
    s.yank.act(lambda q: cold_(q, x=X + 1.05, y=lerp(0.6, -0.40, track(q, (0, 0.6), (0.6, 1.0, 'out'))), yaw=-0.42, lookx=-0.85, lid=0.22 - 0.18 * jolt, eye=1 + 0.14 * jolt, browh=0.2 + 0.7 * jolt, browa=-0.3, smile=-0.2 - 0.3 * jolt, mw=0.19, open=0.56 * say(q, 'yank'), roll=shiver(q, 0.010)), t)
    return (X + 0.08, -7.2 + 0.4 * jolt, 1.55), (X + 0.08, 0, 1.18), 41, 3.2, None


def shot_outside(s, t):
    s.only(s.yank, s.fridge)
    s.door.rotation_euler = (0, 0, 2.0)
    s.yank.act(lambda q: cold_(q, x=X + 0.62, y=-0.75, yaw=track(q, (0, 0.0), (0.9, 0.0), (1.05, -0.4)), lookx=track(q, (0, 0), (0.9, 0), (1.0, -0.9)), lid=0.04, eye=1.12, browh=0.9, browa=-0.7, mw=0.19, open=0.56 * say(3.2 + q, 'yank'), roll=0.05 * math.sin(q * 22), hl=(-1.0, -0.35, 0.05 + 0.45 * abs(math.sin(q * 8))), hr=(0.95, -0.40, 0.25)), t)
    return (X + 0.55, -4.9 + 0.2 * t, 1.25), (X + 0.55, 0, 1.12), 41, 2.4, None


def shot_right(s, t):
    s.only(s.brit, s.yank, s.pip, s.tea)
    g = 5.8
    snap = smooth(t, 1.75, 1.86)
    b = gent(x=X - 1.08, y=-0.1, yaw=0.45, lookx=0.7, lid=0.40 - 0.34 * snap, browh=0.1 + 0.8 * snap, eye=1 + 0.12 * snap, smile=0.2 - 0.5 * snap, open=0.52 * say(g + t, 'both'), hr=(0.66, -0.74, -0.30))
    s.brit.pose(**b)
    s.sip(b, 0)
    s.yank.pose(**cold_(t, x=X + 1.08, y=-0.1, yaw=-0.45, lookx=-0.7, lid=0.28 - 0.24 * snap, eye=1 + 0.14 * snap, browh=0.2 + 0.7 * snap, browa=0.4 - 1.0 * snap, open=0.56 * say(g + t, 'both')))
    s.pip.act(lambda q: dict(x=X, y=-0.95, z=1.9 * (1 - smooth(q, 0, 0.18)), sq=settle(q, 0.18, -0.16) * (q > 0.18), lid=0.12 + blink(q, 1.3), lookx=track(q, (0.3, 0), (0.4, -0.8), (0.7, -0.8), (0.8, 0.8), (1.1, 0.8), (1.2, 0)), browh=0.5, smile=0.5, mw=0.16, open=0.46 * say(g + q), teeth=1, hl=(-1.0, -0.35, 0.10), hr=(1.0, -0.35, 0.10)), t)
    return (X, -7.4 + 0.5 * snap, 1.50), (X, 0, 1.12), 41, 3.4, None


# ── 2. What happened to him ───────────────────────────────────────────────
def shot_wash(s, t):
    g = 8.8
    s.only(s.wash, s.yank)
    show(s.rime, False), show(s.scarf, False)
    s.k.light('day', centre=(WASH, 0))
    s.k.beam_in.data.energy = 0
    s.k.fill.data.energy *= 1.6
    go = lambda q: WASH + lerp(-2.4, 0.15, smooth(q, 0.0, 1.3)) + 0.05 * (q > 1.3) * (q - 1.3)
    x = go(t)
    for i, c in enumerate(s.cleats):
        c.location.x = -5.6 + ((i * 0.75 + t * 1.3) % 11.4)
    for i, b in enumerate(s.brushes):
        b.rotation_euler = (0, 0, (1 - 2 * i) * t * 11)
        b.location.x = (-1, 1)[i] * lerp(1.45, 0.98, smooth(t, 1.0, 1.4)) + 0.15
    in_ = smooth(t, 1.1, 1.4)
    for (o, dx, dy, dz, r), k in zip(s.suds, range(99)):
        kk = r * smooth(t, 1.2 + 0.02 * k, 1.6 + 0.02 * k)
        o.location = (x - WASH + dx, dy - 0.32, 0.45 + dz * (0.98 + 0.03 * math.sin(t * 9 + k)))
        o.scale = (kk + 0.0001,) * 3
        face = abs(dx) < 0.40 and 0.55 < dz < 1.22
        o.hide_render = face or t < 1.2
    for o, (a, b, c, d) in zip(s.spray, s.drops):
        q = (t * (1.6 + d) + a) % 1
        side = -1 if b < 0.5 else 1
        o.location = (0.15 + side * 1.6 * (1 - q) + 0.1 * c, -0.35 + 0.7 * c, 2.75 - 1.9 * q * q - 0.35 * d)
        o.scale = (0.022, 0.022, 0.05 + 0.03 * d)
        o.hide_render = t < 0.9
    s.yank.pose(x=x, y=0.0, z=0.29, seated=True, yaw=0.12 * math.sin(t * 13) * in_, roll=0.09 * math.sin(t * 17) * in_, lid=lerp(0.05, 0.85, in_ * (0.6 + 0.4 * math.sin(t * 6))) * (t < 3.0) + 0.04 * (t >= 3.0), eye=1.1, browh=0.8, browa=-0.8, smile=-0.5, mw=0.19, open=max(0.14, 0.58 * say(g + t, 'yank')), teeth=1)
    return (WASH + 0.1, -6.9 + 0.5 * smooth(t, 1.0, 3.5), 1.80), (WASH + 0.1, 0, 1.55), 41, 3.6, None


def shot_coat(s, t):
    s.only(s.yank, s.pip)
    g = 13.4
    show(s.rime, False), show(s.scarf, False)
    drip = smooth(t, 0, 0.4)
    look = smooth(t, 2.9, 3.05)
    s.yank.act(lambda q: cold_(q, x=X + 0.70, y=-0.35, yaw=-0.25, lookx=-0.5 + 0.5 * look, looky=-0.8 * look, lid=0.24 - 0.2 * look, eye=1 + 0.12 * look, browh=0.1 + 0.8 * look, open=0.54 * say(g + q, 'yank'), roll=shiver(q, 0.02), hl=lerp3((-0.36, -0.86, -0.20), (-0.75, -0.62, -0.10), look), hr=lerp3((0.36, -0.86, -0.28), (0.75, -0.62, -0.10), look)), t)
    s.pip.act(lambda q: dict(x=X - 0.78, y=-0.6, yaw=track(q, (0, 0.15), (1.2, 0.15), (1.35, 0.5)), lookx=track(q, (1.1, 0), (1.25, 0.8)), lid=0.14 + blink(q, 1.2), browh=0.3, browa=-0.3 * smooth(q, 1.4, 1.6), smile=0.3 - 0.5 * smooth(q, 1.4, 1.6), mw=0.16, open=0.44 * say(g + q), teeth=1, hl=(-0.72, -0.62, -0.1), hr=lerp3((0.75, -0.62, 0.15), (0.90, -0.50, 0.0), smooth(q, 1.3, 1.5))), t)
    return (X - 0.03, -6.2 + 0.3 * look, 1.40), (X - 0.03, 0, 1.15), 41, 2.8, None


def shot_film(s, t):
    """His coat, seen for once."""
    s.only(s.brit, s.pip, s.film)
    g = 17.6
    b = gent(x=X + 0.45, y=-0.2, lid=0.44 + 0.5 * blink(t, 0.9), smile=0.7, roll=0.03 * math.sin(t * 2), hr=(0.70, -0.55, -0.35), lookx=-0.3)
    s.brit.pose(**b)
    k = track(t, (0.25, 0), (0.55, 1, 'back')) * (1 + 0.02 * math.sin(t * 7))
    s.film.location = (b['x'], b['y'], S * 1.34 - 0.02)
    s.film.scale = (S * 0.90 * k, S * 0.90 * k, S * 1.10 * k)
    s.film.rotation_euler = (0, b['roll'], 0)

    def f(q):
        p = dict(x=X - 0.85, y=-0.65, yaw=0.45, lookx=0.7, lid=0.12 + blink(q, 1.4), browh=0.4, smile=0.5, mw=0.16, open=0.44 * say(g + q), teeth=1, hl=(-0.70, -0.62, -0.2))
        p['hr'] = reach(p, (X - 0.10, -0.62, 1.15 + 0.35 * math.sin(q * 5)))
        return p

    s.pip.act(f, t)
    return (X - 0.10, -5.9 + 0.4 * smooth(t, 0, 1.6), 1.40), (X - 0.10, 0, 1.15), 41, 2.6, None


def shot_bonk(s, t):
    """Two germs, two doors."""
    s.only(s.near, *s.germs[:2])
    g = 19.6
    s.k.light('day', centre=(SHELL, 0))
    s.k.beam_in.data.energy = 0
    second = t >= 2.4
    show(s.walls[0], not second), show(s.walls[1], second), show(s.coat, not second)
    a, b = s.germs[0], s.germs[1]
    if not second:
        hit = 0.95
        run = math.sin(t * 26) * (t < hit)
        x = track(t, (0, -2.4), (hit, -0.17, 'in'), (hit + 0.25, -0.75, 'out'), (3, -0.75))
        fall = smooth(t, hit + 0.02, hit + 0.25)
        a.act(lambda q: dict(x=SHELL + track(q, (0, -2.4), (hit, -0.17, 'in'), (hit + 0.25, -0.75, 'out'), (3, -0.75)), y=-0.35, z=0.0, yaw=0.75, roll=lerp(0.22, -0.50, smooth(q, hit + 0.02, hit + 0.25)), lid=lerp(0.10, 0.75, smooth(q, hit, hit + 0.1)), lidr=lerp(0.10, 0.45, smooth(q, hit, hit + 0.1)), browa=0.9 - 1.6 * smooth(q, hit, hit + 0.1), smile=0.9 - 1.6 * smooth(q, hit, hit + 0.1), mw=0.17, open=max(0.25 * (q < hit), 0.40 * say(g + q, 'germ')), teeth=1, hl=(-0.6, -0.6, 0.55), hr=(0.6, -0.6, 0.55), fl=(0, 0.25 * run, 0.12 * max(0, run)), fr=(0, -0.25 * run, 0.12 * max(0, -run))), t)
        b.pose(x=SHELL - 1.05, y=0.8, yaw=0.6, lookx=0.8, lid=track(t, (hit, 0.1), (hit + 0.1, 0.0)), browh=0.6, smile=0.1, mw=0.12)
        if t > hit:  # it rings
            s.coat.scale = tuple(1 + 0.012 * settle(t, hit, 1, 26, 5) for _ in range(3))
        return (SHELL + 0.10, -5.2, 1.05), (SHELL + 0.10, 0, 0.90), 41, 3.0, None
    q0 = t - 2.4
    tip = lambda q: smooth(q, 1.5, 1.9)
    b.act(lambda q: dict(x=SHELL + track(q, (0, -1.5), (0.55, -0.15), (1.5, -0.15), (2.0, 0.55)), y=-0.35, z=0.05 * abs(math.sin(q * 11)) * (q < 0.55), yaw=0.70, roll=0.06 + 0.10 * smooth(q, 0.6, 0.8), lid=0.10, lookx=0.7, looky=-0.1, browh=0.9, browa=0.0, smile=1.0, mw=0.17, open=0.46 * say(g + 2.4 + q, 'germ'), teeth=1, hl=(-0.55, -0.70, 0.0), hr=(0.75, -0.65, 0.35)), q0)
    a.act(lambda q: dict(x=SHELL + track(q, (0.9, -1.9), (1.7, -0.75)), y=0.45, z=0.07 * abs(math.sin(q * 12)) * (0.9 < q < 1.7), yaw=0.7, lid=0.1, lookx=0.7, browa=0.5, smile=1.0, mw=0.16, hl=(-0.6, -0.6, 0.55), hr=(0.6, -0.6, 0.55)), q0)
    return (SHELL + 0.12, -5.0 + 0.3 * q0, 1.00), (SHELL + 0.12, 0, 0.88), 41, 3.0, None


# ── 3. So that is what the fridge is for ──────────────────────────────────
def shot_took(s, t):
    s.only(s.yank, s.pip)
    g = 24.4
    show(s.rime, False), show(s.scarf, False)
    on = smooth(t, 2.0, 2.2)
    s.yank.act(lambda q: cold_(q, x=X + 0.30, y=-0.55, lid=0.02, eye=1.16, pupil=0.8, browh=1.0, browa=-0.8, smile=-0.7, mw=0.21, open=0.60 * say(g + q, 'yank'), roll=0.05 * math.sin(q * 25) * (q < 1.6), hl=(-0.50, -0.80, -0.30), hr=(0.50, -0.80, -0.36)), t)
    s.pip.act(lambda q: dict(x=X - 1.15, y=0.0, yaw=0.5, lookx=0.7, lid=0.2, browa=-0.4, browh=0.3, smile=-0.2, mw=0.13), t)
    return (X + 0.08, lerp(-5.6, -4.8, track(t, (0, 0), (0.15, 1, 'back'))), 1.30), (X + 0.08, 0, 1.15), 41, 2.5, None


def shot_cold(s, t):
    """In, and shut. A germ on the shoulder goes solid."""
    s.only(s.cold, s.yank, s.pip, s.germs[1], s.block)
    s.chill(t)
    g = 26.2
    chill = smooth(t, 1.5, 1.9)
    s.yank.pose(**cold_(t, x=COLD + 0.40, y=-0.25, lid=lerp(0.18, 0.85, smooth(t, 3.2, 3.6)), browh=0.3, browa=lerp(-0.6, -0.1, chill), smile=lerp(-0.4, 0.9, smooth(t, 2.8, 3.4)), mw=0.16, open=0.34 * say(g + t, 'yank'), sq=-0.05 * smooth(t, 3.2, 3.8), hl=(-0.75, -0.45, -0.45), hr=(0.75, -0.45, -0.45)))
    show(s.rime, chill > 0.5)
    m = s.germs[1]
    m.root.scale = (S * 0.46,) * 3
    fall = smooth(t, 2.4, 2.75) ** 2
    gx, gy, gz = COLD + 0.40 + 0.72, -0.75, lerp(0.86, 0.0, fall)
    m.pose(x=gx + 0.25 * fall, y=gy, z=gz, yaw=-0.5, seated=False, roll=lerp(0.05 * math.sin(t * 14) * (1 - chill), 0, chill), lid=0.05, eye=1 + 0.15 * chill, browh=0.8 * chill, browa=lerp(0.7, -0.8, chill), smile=lerp(1.0, -0.5, chill), mw=0.17, open=0.18, teeth=1, hl=(-0.7, -0.5, 0.4 if chill > 0.5 else 0.2 + 0.3 * math.sin(t * 14)), hr=(0.7, -0.5, 0.4))
    show(s.block, chill > 0.5)
    s.block.location = (gx + 0.25 * fall, gy, gz + 0.38)
    s.block.scale = (0.80, 0.80, 0.78)
    s.pip.act(lambda q: dict(x=COLD - 0.88, y=-0.6, yaw=0.40, lookx=0.7, lid=0.12 + blink(q, 1.5), browh=0.4, smile=0.4, mw=0.16, open=0.44 * say(g + q), teeth=1, roll=shiver(q, 0.015) * smooth(q, 1.4, 1.7), hl=(-0.35, -0.86, -0.25), hr=lerp3((0.80, -0.60, 0.25), (0.35, -0.86, -0.32), smooth(q, 1.7, 1.9))), t)
    return (COLD, -6.1, 1.40), (COLD, 0, 1.12), 41, 3.0, None


def shot_stays(s, t):
    """He tries to leave. No."""
    s.only(s.pip, s.yank, s.fridge)
    g = 31.8
    leave = lambda q: track(q, (0.2, 0), (0.9, 1), (1.45, 1), (1.65, 0.0, 'in'))
    shut = smooth(t, 2.1, 2.35)
    s.door.rotation_euler = (0, 0, lerp(1.9, 0.0, shut) - 0.05 * settle(t, 2.35, 1, 18, 8) * (t > 2.35))
    s.yank.act(lambda q: cold_(q, x=X + 1.35 - 0.62 * leave(q), y=lerp(0.75, -0.25, leave(q)), yaw=-0.25, lookx=-0.6, lid=0.12, browh=0.5, smile=lerp(0.4, -0.3, smooth(q, 1.4, 1.55)), mw=0.14, open=0.12), t)
    if t > 2.3:
        s.yank.show(False), show(s.rime, False), show(s.scarf, False)

    def f(q):
        push = smooth(q, 1.40, 1.52) * (1 - smooth(q, 1.7, 1.9))
        slam = smooth(q, 1.95, 2.1) * (1 - smooth(q, 2.6, 2.8))
        p = dict(x=X - 0.65 + 0.55 * push + 0.45 * slam, y=-0.85, yaw=track(q, (0, 0.0), (1.2, 0.0), (1.35, 0.6), (2.5, 0.6), (2.75, 0.0)), roll=0.14 * push + 0.18 * slam, lid=0.14 + blink(q, 0.6, 2.7), lookx=0.7 * smooth(q, 1.25, 1.35) * (1 - smooth(q, 2.6, 2.7)), browa=0.4, browh=0.3, smile=0.4, mw=0.16, open=0.46 * say(g + q), teeth=1, hl=(-0.72, -0.62, 0.15 + 0.2 * math.sin(q * 7)))
        p['hr'] = lerp3((0.75, -0.62, 0.15 - 0.2 * math.sin(q * 7)), (0.98, -0.45, 0.25), max(push, slam))
        return p

    s.pip.act(f, t)
    return (X + 0.35, -7.5, 1.65), (X + 0.35, 0, 1.30), 41, 3.4, None


# ── 4. Character ──────────────────────────────────────────────────────────
def shot_him(s, t):
    s.only(s.brit, s.pip, s.yank, s.tea, s.fridge)
    g = 35.8
    s.door.rotation_euler = (0, 0, 0.9)
    peep = smooth(t, 0.0, 0.2)
    s.yank.pose(**cold_(t, x=X + 1.35, y=0.55, yaw=-0.5, lookx=-0.9, lid=0.18, browa=0.5, browh=0.2, smile=-0.3, open=0.44 * say(g + t, 'yank'), roll=-0.18 * peep))
    b = gent(x=X - 0.98, y=-0.2, yaw=0.15, lid=0.55, smile=0.6, hr=(0.40, -0.92, lerp(-0.32, -0.10, smooth(t, 0.9, 1.3))))
    s.brit.pose(**b)
    s.sip(b, smooth(t, 0.9, 1.3))
    s.pip.act(lambda q: dict(x=X + 0.18, y=-0.8, yaw=track(q, (0.4, 0.3), (0.6, -0.35)), lookx=track(q, (0.3, 0.8), (0.5, -0.8)), lid=0.16 + blink(q, 0.5), browh=0.3, smile=0.3, mw=0.15, open=0.42 * say(g + q), teeth=1, hl=lerp3((-0.6, -0.7, -0.35), (-0.92, -0.48, 0.10), smooth(q, 0.6, 0.8)), hr=(0.6, -0.7, -0.38)), t)
    return (X, -7.4, 1.50), (X, 0, 1.18), 41, 3.4, None


def shot_never(s, t):
    """Pride. Then a small amount of space."""
    s.only(s.brit, s.pip, s.pearl, s.bruno, s.tea)
    g = 39.2
    back = track(t, (2.15, 0), (2.35, 1, 'out'), (2.75, 1), (2.95, 1.7, 'out'))
    b = gent(x=X, y=-0.5, lid=track(t, (0, 0.5), (0.4, 0.72), (2.4, 0.72), (2.7, 0.25)), browh=0.4, smile=0.8, open=0.40 * say(g + t, 'brit'), hr=(0.66, -0.74, -0.30), lookx=track(t, (2.5, 0), (2.65, -0.7), (3.1, -0.7), (3.25, 0.7)), sq=0.03, roll=-0.03)
    s.brit.pose(**b)
    s.sip(b, 0)
    ew = smooth(t, 1.5, 1.75)
    s.pip.act(lambda q: dict(x=X - 0.95 - 0.42 * track(q, (2.15, 0), (2.35, 1, 'out'), (2.75, 1), (2.95, 1.7, 'out')), y=-0.15, yaw=0.35, lookx=0.8, looky=-0.2, lid=0.12, eye=1 + 0.1 * smooth(q, 1.5, 1.75), browh=0.2 + 0.6 * smooth(q, 1.5, 1.75), browa=-0.5 * smooth(q, 1.5, 1.75), smile=0.2 - 0.5 * smooth(q, 1.5, 1.75), mw=0.12, hl=(-0.6, -0.6, -0.35), hr=(0.6, -0.6, -0.35)), t)
    for e, dx, y in ((s.pearl, 0.95, -0.1), (s.bruno, 0.45, 1.0)):
        e.pose(x=X + dx + 0.42 * back * (1 if dx > 0.5 else 0.5), y=y + 0.25 * back * (dx < 0.5), z=0.12 * (dx < 0.5) + 0.04 * abs(math.sin(back * math.pi)), seated=True, yaw=-0.3, lookx=-0.8, lid=0.15, browh=0.3 + 0.5 * ew, browa=-0.5 * ew, smile=0.1 - 0.5 * ew, mw=0.12, roll=0.08 * math.sin(back * math.pi))
    return (X, -6.4 - 0.5 * smooth(t, 2.0, 2.4), 1.45), (X, 0, 1.15), 41, 3.0, None


def shot_character(s, t):
    s.only(s.brit, s.tea, s.yank)
    g = 43.0
    s.yank.pose(**cold_(t, x=X + 1.35, y=0.2, yaw=-0.5, lookx=-0.8, looky=-0.35, lid=0.20, browa=0.3, browr=0.9, smile=-0.4, open=0.40 * say(g + t, 'yank')))
    sip = smooth(t, 3.0, 3.4)
    b = gent(x=X - 0.15, y=-0.6, lid=track(t, (0.9, 0.40), (1.1, 0.30), (3.0, 0.45), (3.4, 0.9)), lookx=track(t, (0.8, 0), (0.95, 0.5), (1.5, 0.5), (1.65, 0)), looky=track(t, (0.8, 0), (0.95, -0.8), (1.5, -0.8), (1.65, 0)), browr=lerp(0.4, 0.9, smooth(t, 1.6, 1.8)), browh=0.2, smile=0.7, mw=0.14, mx=0.02, open=0.32 * say(g + t, 'brit') * (1 - sip), hr=lerp3((0.68, -0.74, -0.32), (0.12, -1.02, -0.18), sip))
    s.brit.pose(**b)
    s.sip(b, sip)
    return (X + 0.08, -5.2 + 0.5 * smooth(t, 1.4, 2.6), 1.25), (X + 0.05, 0, 1.12), 41, 2.5, None


SHOTS = [
    ('live', 0.0, 3.20, shot_live),
    ('outside', 3.20, 5.80, shot_outside),
    ('right', 5.80, 8.80, shot_right),
    ('wash', 8.80, 13.40, shot_wash),
    ('coat', 13.40, 17.60, shot_coat),
    ('film', 17.60, 19.60, shot_film),
    ('bonk', 19.60, 24.40, shot_bonk),
    ('took', 24.40, 26.20, shot_took),
    ('cold', 26.20, 31.80, shot_cold),
    ('stays', 31.80, 35.80, shot_stays),
    ('him', 35.80, 39.20, shot_him),
    ('never', 39.20, 43.00, shot_never),
    ('character', 43.00, 48.80, shot_character),
]
END = 49.0
cut = Cut(say, start=0.20, beats={3.20: 0.05, 5.80: 0.15, 8.80: 0.20, 13.40: 0.25, 17.60: 0.10, 20.55: 0.0, 22.00: 0.15, 24.40: 0.35, 26.20: 0.15, 31.80: 0.25, 35.80: 0.35, 39.20: 0.10, 43.00: 0.95, 48.80: 2.3}, gaps=[
    0.0, -0.10, 0.12, 0.20, 0.10, 0.35, 0.05, 0.45, -0.05, 0.25, 0.15, 0.55, 0.60, 0.25, 0.60, 0.50, 0.55, 0.15, 0.35, 1.45, 0.55])
LINES, SHOTS, NOTES, END = cut.apply(LINES, SHOTS, NOTES, END)

BAND = dict(low='soprano recorder', lead='soprano recorder', top='glockenspiel', bed='bowed vibes')  # two small armies with fifes


def score(m, a):
    m = cut.mix(m)
    mu = lambda t, x, g=1.0, p=0.0: m.put('music', t, x, g, p)
    fx = lambda t, x, g=1.0, p=0.0: m.put('fx', t, x, g, p)
    walk = lambda t, notes, gap, g=0.22, p=-0.2: [mu(t + i * gap, a.pizz(n), g, p) for i, n in enumerate(notes) if n]
    # He gets a harpsichord, near enough. The other one gets a banjo
    tea = lambda t, n=6, g=0.12: [mu(t + 0.21 * i, a.celesta((69, 73, 76, 73, 78, 76, 73, 69)[i % 8]), g, -0.4) for i in range(n)]
    twang = lambda t, n=6, g=0.22: [mu(t + 0.15 * i, a.pizz((57, 61, 64, 69, 64, 61)[i % 6]), g, 0.4) for i in range(n)]
    tea(0.05, 7), fx(1.60, a.scrub(0.12), 0.20), mu(1.62, a.pizz(45), 0.26), twang(3.2, 14)
    fx(5.82, a.whoosh(0.18, 300, 3000), 0.26), fx(5.98, a.thump(), 0.38), walk(6.1, (45, 52, 57, 52), 0.36), fx(7.55, a.squeak(800, 1200, 0.1), 0.05)
    mu(8.8, a.pad([45, 52, 57, 61], 4.4), 0.28), [mu(8.9 + 0.18 * i, a.marimba((69, 71, 73, 76, 73, 71, 69, 76)[i % 8]), 0.15, 0.3 * math.sin(i)) for i in range(24)]
    fx(9.6, a.whoosh(3.6, 1500, 8000), 0.22), fx(10.0, a.scrub(3.2), 0.30), [fx(10.1 + 0.33 * i, a.squeak(700 + 90 * (i % 3), 1100, 0.10), 0.05) for i in range(8)]
    [fx(13.5 + 0.35 * i, a.plop(0.6, 700), 0.10, 0.4) for i in range(5)], walk(13.6, (45, 0, 52, 0, 50, 0, 45, 0), 0.36), mu(16.4, a.pizz(44), 0.26)
    [mu(17.85 + 0.07 * i, a.celesta(n), 0.12) for i, n in enumerate((73, 76, 81, 85, 88, 93))], mu(17.8, a.pad([57, 61, 64, 69], 1.9), 0.26)
    [fx(19.65 + 0.12 * i, a.pop(520 + 40 * (i % 2)), 0.12, -0.6 + 0.08 * i) for i in range(7)], fx(20.55, a.bell(0.4), 0.22, 0.3), fx(20.55, a.thump(), 0.44), fx(20.7, a.boing(220), 0.20)
    walk(22.05, (45, 47, 48, 50, 51), 0.13, 0.22), mu(22.3, a.pad([44, 50, 56], 2.1), 0.26), [fx(23.4 + 0.12 * i, a.pop(480 + 40 * (i % 2)), 0.09) for i in range(6)]
    fx(24.45, a.thump(), 0.40), mu(24.45, a.pad([38, 44, 50], 1.6), 0.34)
    fx(26.2, a.whoosh(0.4, 1500, 7000), 0.26), walk(26.4, (57, 61, 64, 61, 57, 61, 64, 69, 64, 61), 0.36), fx(27.75, a.clack(1, 3000), 0.32, 0.4), fx(27.8, a.squeak(1500, 2200, 0.2), 0.06, 0.4), fx(28.92, a.clack(1, 1900), 0.44, 0.4), mu(29.6, a.pad([57, 61, 64, 69], 2.0), 0.28)
    walk(31.9, (45, 52, 50, 52, 45, 52, 57), 0.40), fx(33.3, a.whoosh(0.2, 300, 3000), 0.26, 0.4), fx(34.12, a.clack(1, 320), 0.50, 0.4), fx(34.12, a.thump(), 0.50, 0.4)
    twang(35.8, 4, 0.16), tea(36.9, 10), tea(39.3, 9), mu(41.2, a.pizz(44), 0.24), [fx(41.40 + d, a.scrub(0.10), 0.20, p) for d, p in ((0.0, -0.4), (0.04, 0.4), (0.60, -0.5), (0.64, 0.5))]
    mu(43.1, a.pizz(45), 0.20), mu(44.6, a.celesta(69), 0.12), tea(45.7, 10, 0.13), mu(45.7, a.pad([57, 61, 64], 2.6), 0.20), fx(46.3, a.goo(0.5, 300, 200), 0.05), mu(48.2, a.pizz(33), 0.32), mu(48.2, a.celesta(81), 0.12)
