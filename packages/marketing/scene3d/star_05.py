"""Star 5: The Steak. There is a red puddle, and only one suspect.

What is claimed, and where it comes from, is in facts/pip-st5-steak.md.
"""
import math
import random

import bpy

from kit import TAU, Cut, Mouths, Tube, ball, box, clamp, empty, hop, lathe, lerp, link, mat, settle, show, smooth, text, track, tube, _dress
from cast import S, Egg, reach
from episode_01 import blink, shiver
from lamp import LampStage, sway

FPS = 24
TITLE = 'The Steak'

LINES = [
    (0.50, 'Nobody move.'),
    (2.40, "That's not blood."),
    (4.30, "That's what a MURDERER would say!"),
    (6.60, "I'm the VICTIM!"),
    (8.30, 'It came OUT of him. I saw it.'),
    (10.30, "I'm going to be sick."),
    (12.00, "It's water! And a... a protein!"),
    (14.40, 'WHICH protein?'),
    (15.80, 'Myoglobin.'),
    (17.30, 'You made that up.'),
    (19.00, "No. It's real. It holds oxygen in the muscle."),
    (22.30, "And it's RED."),
    (24.00, 'So where did the blood go?'),
    (25.80, "It's gone before the store. That's just... juice."),
    (29.20, "Heat him up, and the red goes tan. Then brown."),
    (33.40, "That's how you know when I'm done!"),
    (35.50, "...Why did I say that?"),
    (37.80, "He's innocent! Everybody go home."),
    (41.20, 'They said... MEDIUM.'),
    (44.00, "Okay. THAT'S a murder."),
]
SPEAKERS = {**{i: 'steak' for i in (1, 3, 6, 8, 15, 16)}, 4: 'pearl', 5: 'bruno', 12: 'bruno', 18: 'burnt'}
say = Mouths('star_05', LINES, SPEAKERS)
PUNCH = {'nobody', 'blood', 'murderer', 'victim', 'out', 'sick', 'protein', 'which', 'myoglobin', 'made', 'oxygen', 'red', 'juice', 'tan', 'brown', 'done', 'innocent', 'medium', 'murder'}
NOTES = []

X = -1.6
MUSCLE = 40.0


def rib(a):
    """The outline of a ribeye, from the middle: fat on one shoulder, a dent, a tail."""
    return 0.86 + 0.10 * math.cos(a - 0.9) + 0.07 * math.cos(2 * a + 0.6) - 0.05 * math.cos(3 * a - 0.5)


def slab(k, half, m, parent, n=88):
    ring = [(k * rib(TAU * i / n) * math.cos(TAU * i / n), 1.06 * k * rib(TAU * i / n) * math.sin(TAU * i / n)) for i in range(n)]
    vs, fs = [], []
    layers = ((-half, 0.90), (-half * 0.86, 0.97), (-half * 0.5, 1.0), (half * 0.5, 1.0), (half * 0.86, 0.97), (half, 0.90))
    for y, c in layers:
        vs += [(x * c, y, z * c) for x, z in ring]
    for r in range(len(layers) - 1):
        fs += [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for i in range(n)]
    fs += [tuple(range(n)), tuple(reversed(range((len(layers) - 1) * n, len(layers) * n)))]
    me = bpy.data.meshes.new('slab')
    me.from_pydata(vs, [], fs)
    return _dress(link(bpy.data.objects.new('slab', me), parent), m, False, None)


class Steak(Egg):
    """Big. Tender. Wrongly accused."""

    radius = staticmethod(lambda z: 0.74)

    def skin(self, x, z, lift=0.0):
        return (x, -0.345 - lift, z)

    def __init__(self, *given, **more):
        super().__init__(*given, **more)
        self.mid.location.z = 0.76  # he has no bottom corner to stand on

    def _shell(self, shell):
        self.meat = shell
        burnt = 'char' in shell.name
        fat = mat('burnt fat', (0.07, 0.035, 0.015), 0.7, bump=(14, 0.6)) if burnt else mat('fat', (0.93, 0.80, 0.66), 0.35, sss=0.35, coat=0.4, bump=(6, 0.15))
        slab(1.0, 0.31, fat, self.mid)
        slab(0.90, 0.34, shell, self.mid)
        rnd = random.Random(11)
        vein = fat if burnt else mat('marbling', (0.95, 0.72, 0.62), 0.4, sss=0.3)
        for _ in range(34):
            a, r = rnd.uniform(0, TAU), rnd.uniform(0.35, 0.80)
            x, z = r * math.cos(a), r * math.sin(a)
            if abs(x) < 0.52 and -0.50 < z < 0.52:
                continue
            d, l = rnd.uniform(0, TAU), rnd.uniform(0.06, 0.15)
            tube([(x - l * math.cos(d), -0.335, z - l * math.sin(d)), (x + 0.03, -0.338, z), (x + l * math.cos(d + 0.6), -0.335, z + l * math.sin(d + 0.6))], rnd.uniform(0.008, 0.018), vein, self.mid, [0.4, 1, 0.3])
        bone = mat('bone', (0.93, 0.88, 0.76), 0.5, sss=0.2)
        lathe([(0.10, 0), (0.17, 0.02), (0.19, 0.06), (0.17, 0.10), (0.10, 0.12)], bone, self.mid, (0.50, -0.33, 0.60)).rotation_euler = (math.pi / 2, 0, 0)
        if burnt:
            mark = mat('grill mark', (0.004, 0.003, 0.003), 0.8)
            for i in range(5):
                tube([(-0.80 + 0.34 * i, -0.345, -0.62), (-0.36 + 0.34 * i, -0.345, 0.72)], 0.030, mark, self.mid)
            cane = mat('crutch', (0.45, 0.26, 0.12), 0.5)
            self.crutch = empty('crutch', self.mid)
            tube([(0, 0, -0.95), (0, 0, 0.0)], 0.04, cane, self.crutch)
            tube([(0, 0, 0.0), (0.12, 0, 0.30), (0.12, 0, 0.55)], 0.035, cane, self.crutch), tube([(0, 0, 0.0), (-0.12, 0, 0.30), (-0.12, 0, 0.55)], 0.035, cane, self.crutch)
            tube([(-0.18, 0, 0.57), (0.18, 0, 0.57)], 0.06, cane, self.crutch)


class Stage(LampStage):
    def __init__(self):
        super().__init__()
        self.steak = Steak('Steak', mat('raw meat', (0.56, 0.030, 0.035), 0.30, sss=0.25, coat=0.7, bump=(7, 0.25), vary=(2.5, (0.66, 0.07, 0.06), 0.3, (1, 1, 1))), limbs=True, blush=(0.90, 0.20, 0.16))
        self.burnt = Steak('Burnt', mat('char', (0.030, 0.017, 0.012), 0.75, bump=(18, 0.8), vary=(5, (0.09, 0.04, 0.02), 0.2, (1, 1, 1))), limbs=True, blush=(0.30, 0.05, 0.02))
        for e in (self.steak, self.burnt):
            e.root.scale = (S * 1.22,) * 3
        self.eggs += [self.steak, self.burnt]
        self._scene(), self._muscle(), self._cuts()
        fog = mat('steak smoke', (0.42, 0.40, 0.38), 1.0, alpha=0.20)
        self.puffs = [ball((0, 0, -9), 0.2, fog, seg=14) for _ in range(30)]
        rnd = random.Random(6)
        self.seeds = [tuple(rnd.random() for _ in range(4)) for _ in self.puffs]

    def _scene(self):
        juice = mat('juice', (0.42, 0.010, 0.012), 0.05, coat=1)
        self.puddle = empty('puddle', None, (X, 0, 0.006))
        n = 60
        me = bpy.data.meshes.new('puddle')
        rim = [(1.0 + 0.16 * math.sin(3 * a + 1) + 0.09 * math.sin(5 * a), a) for a in [TAU * i / n for i in range(n)]]
        vs = [(0, 0, 0.022)] + [(0.93 * r * math.cos(a), 0.93 * r * math.sin(a), 0.020) for r, a in rim] + [(r * math.cos(a), r * math.sin(a), 0) for r, a in rim]
        fs = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + i, 1 + n + i, 1 + n + (i + 1) % n, 1 + (i + 1) % n) for i in range(n)]
        me.from_pydata(vs, [], fs)
        _dress(link(bpy.data.objects.new('puddle', me), self.puddle), juice, True, None)
        for x, y, r in ((1.35, -0.5, 0.10), (1.5, -0.25, 0.06), (-1.3, -0.45, 0.08)):
            ball((x, y, 0.0), (r, r, 0.02), juice, self.puddle, 20)
        yellow, black = mat('tape', (0.95, 0.68, 0.03), 0.4, coat=0.4), mat('tape ink', (0.02, 0.02, 0.02), 0.6)
        g = self.tape = empty('tape', None, (X, 0, 0))
        self.strips = []
        for z, y, tilt, x0 in ((2.42, 1.0, 0.07, 0.0), (1.98, 1.15, -0.10, 0.3)):
            s = empty('strip', g, (x0, y, z))
            s.rotation_euler = (0, tilt, 0)
            box((0, 0, 0), (9, 0.012, 0.25), yellow, 0, s)
            for i in range(-3, 4):
                text('DO NOT COOK', 0.19, black, s, (i * 1.42 - 0.62, -0.012, -0.065), 'lilita-one')
            self.strips.append(s)
        self.tents = empty('tents', None, (X, 0, 0))
        for i, (x, y) in enumerate(((1.22, -1.05), (-1.28, -0.95))):
            t = empty('tent', self.tents, (x, y, 0))
            for r in (-1, 1):
                o = box((0, 0.075 * r, 0.15), (0.27, 0.012, 0.33), yellow, 0, t)
                o.rotation_euler = (0.42 * r, 0, 0)
            text(str(i + 1), 0.24, black, t, (0, -0.105, 0.07), 'lilita-one', 'CENTER', (math.pi / 2 - 0.42, 0, 0))
        # A hat, for authority
        h = self.hat = empty('hat', self.pip.mid)
        felt = mat('felt', (0.20, 0.125, 0.075), 0.9, sheen=0.3, bump=(40, 0.2))
        lathe([(0, 1.24), (0.20, 1.27), (0.40, 1.22), (0.50, 1.02), (0.56, 0.70), (0.88, 0.62), (1.02, 0.67), (1.02, 0.70), (0.88, 0.65), (0.58, 0.72)], felt, h, seg=80).scale = (1, 1.0, 1)
        lathe([(0.575, 0.70), (0.545, 0.86)], mat('hat band', (0.04, 0.025, 0.02), 0.6), h, seg=80)
        l = self.lens = empty('lens')
        tube([(0.40 * math.cos(a), 0, 0.40 * math.sin(a)) for a in [TAU * k / 32 for k in range(33)]], 0.045, mat('lens rim', (0.72, 0.50, 0.20), 0.25, metal=1), l)
        lathe([(0, 0), (0.38, 0)], mat('lens glass', (0.80, 0.93, 1.0), 0.02, coat=1, alpha=0.16), l).rotation_euler = (math.pi / 2, 0, 0)
        tube([(0, 0, -0.44), (0, 0, -0.95)], 0.055, mat('lens handle', (0.07, 0.04, 0.03), 0.4, coat=0.3), l)

    def _muscle(self):
        """Inside: ropes, and somebody holding a bubble."""
        g = self.muscle = empty('muscle', None, (MUSCLE, 0, 0))
        rope = mat('fibre', (0.40, 0.05, 0.05), 0.45, sss=0.3, coat=0.4, bump=(5, 0.3), vary=(3, (0.52, 0.10, 0.08), 0.3, (0.3, 3, 3)))
        for i in range(15):
            for j in range(2):
                tube([(-5, 1.7 + 0.6 * j, -1.5 + 0.46 * i), (0, 1.7 + 0.6 * j + 0.06 * math.sin(i), -1.5 + 0.46 * i + 0.10 * math.sin(i * 2)), (5, 1.7 + 0.6 * j, -1.5 + 0.46 * i)], 0.27, rope, g)
        box((0, -0.9, -0.12), (12, 5, 0.24), mat('fibre floor', (0.34, 0.035, 0.04), 0.35, sss=0.3, coat=0.6, bump=(3, 0.3)), 0.08, g)
        red = lambda n: mat(n, (0.72, 0.02, 0.03), 0.25, sss=0.25, coat=0.8, bump=(3, 0.3))
        self.myo = [Egg(f'Myo {i}', red(f'myo {i}'), limbs=True, blush=(1.0, 0.25, 0.20)) for i in range(3)]
        self.eggs += self.myo
        air = mat('oxygen', (0.55, 0.85, 1.0), 0.02, coat=1, alpha=0.32, emit=0.15)
        self.air = []
        for m in self.myo:
            b = empty('bubble', None)
            ball((0, 0, 0), 0.30, air, b, 40)
            text('O2', 0.27, mat('oxygen ink', (0.95, 0.99, 1.0), 0.5, emit=0.5), b, (0, -0.31, -0.09), 'lilita-one', 'CENTER')
            self.air.append(b)

    def _cuts(self):
        """The same steak three times, by how hot the middle got."""
        g = self.cuts = empty('cuts', None, (X, 0, 0))
        crust = mat('seared', (0.10, 0.042, 0.018), 0.6, bump=(16, 0.6))
        self.slices = []
        for i, (word, col) in enumerate((('RARE', (0.60, 0.03, 0.04)), ('MEDIUM', (0.62, 0.27, 0.19)), ('WELL DONE', (0.21, 0.115, 0.07)))):
            c = empty('cut', g, ((i - 1) * 0.98, 0, 0.72))
            box((0, 0, 0), (0.82, 0.50, 1.10), crust, 0.14, c)
            box((0, -0.06, 0), (0.62, 0.42, 0.90), mat('cut ' + word, col, 0.35, sss=0.25, coat=0.5, bump=(9, 0.3)), 0.10, c)
            rnd = random.Random(i)
            for _ in range(7):
                x, z = rnd.uniform(-0.24, 0.24), rnd.uniform(-0.34, 0.34)
                tube([(x - 0.05, -0.272, z - 0.05), (x, -0.274, z), (x + 0.04, -0.272, z + 0.07)], 0.007, mat('marbling', (0.95, 0.72, 0.62), 0.4), c)
            card = box((0, -0.42, -0.62), (0.90, 0.02, 0.24), mat('card', (0.95, 0.92, 0.84), 0.7), 0.01, c)
            text(word, 0.155 if i == 2 else 0.19, mat('tape ink', (0, 0, 0)), c, (0, -0.435, -0.675), 'lilita-one', 'CENTER')
            self.slices.append(c)

    def only(self, *things):
        super().only(*things)
        for g in (self.puddle, self.tape, self.tents, self.lens, self.muscle, self.cuts):
            show(g, g in things)
        for b in self.air:
            show(b, self.muscle in things)
        for p in self.puffs:
            p.location.z = -9
        show(self.hat, not self.pip.hidden)
        self.pip.wear(False)
        self.siren = 0

    def police(self, t, k=1.0):
        """Red, blue, red, blue. There is no car."""
        a = 0.5 + 0.5 * math.sin(t * 7.5)
        self.k.rim.data.color = (lerp(1.0, 0.08, a), 0.06, lerp(0.05, 1.0, a))
        self.k.rim.data.energy *= 1 + 1.6 * k
        self.k.fill.data.color = (lerp(0.15, 1.0, a), 0.12, lerp(1.0, 0.12, a))
        self.k.fill.data.energy *= 1 + 1.8 * k

    def smoke(self, t, src, n=30, size=1.0, life=1.6):
        for p, (a, b, c, d) in list(zip(self.puffs, self.seeds))[:n]:
            q = (t + a * life) % life
            u = q / life
            p.location = (src[0] + 0.5 * (b - 0.5) + 0.25 * u, src[1] + 0.3 * (c - 0.5), src[2] + 1.7 * u)
            r = 0.34 * size * (0.3 + u) * (0.6 + 0.6 * d) * (1 - smooth(u, 0.6, 1))
            p.scale = (r, r, r)

    def hold(self, x, y, z, tilt=0.0):
        self.lens.location, self.lens.rotation_euler = (x, y, z), (0, tilt, 0)


def cop(**p):
    """He has seen three of these shows."""
    return {**dict(lid=0.34, squint=0.4, browa=0.65, browh=0.0, smile=-0.25, mw=0.15, teeth=1, hl=(-0.45, -0.85, -0.35), hr=(0.45, -0.85, -0.35)), **p}


HANDS_UP = dict(hl=(-1.02, -0.25, 0.62), hr=(1.02, -0.25, 0.62))


# ── 1. The scene ──────────────────────────────────────────────────────────
def shot_nobody(s, t):
    s.only(s.steak, s.puddle, s.tape, s.tents, s.pip)
    s.room(1.0, sway(t))
    s.police(t)
    s.puddle.scale = (0.95, 0.80, 1)
    s.steak.pose(x=X + 0.22, y=0.10, **HANDS_UP, lid=0.03, eye=1.12, pupil=0.8, browh=0.9, browa=-0.8, smile=-0.6, mw=0.14, open=0.36 * say(t, 'steak'), lookx=track(t, (0, 0), (0.7, 0), (0.85, -0.8), (3, -0.8)), roll=shiver(t, 0.012))
    s.pip.act(lambda q: cop(x=X - 0.95 - 1.3 * (1 - smooth(q, 0.0, 0.40)), y=-1.30, z=0.05 * abs(math.sin(q * 14)) * (q < 0.4), yaw=track(q, (0, 0.8), (0.4, 0.8), (0.6, 0.0), (1.8, 0.0), (2.0, 0.6)), lookx=track(q, (0.5, 0.8), (0.6, 0), (1.8, 0), (1.95, 0.9)), roll=settle(q, 0.40, 0.14, 12, 6) * (q > 0.4), open=0.34 * say(q), hr=(0.95, -0.50, 0.20 + 0.10 * smooth(q, 0.4, 0.6)))
              , t)
    d = smooth(t, 0, 3.5)
    return (X - 0.12, -7.6 + 0.7 * d, 1.65), (X - 0.12, 0, 1.28), 41, 3.4, None


def shot_murderer(s, t):
    s.only(s.pip, s.lens, s.steak, s.tape)
    s.room(1.0, sway(t + 4))
    s.police(t)
    hit = 0.55
    s.steak.pose(x=X + 1.05, y=0.35, **HANDS_UP, lid=0.05, lookx=-0.8, browa=-0.8, browh=0.8, smile=-0.6)

    def f(q):
        jab = track(q, (hit, 0), (hit + 0.10, 1, 'back'))
        return cop(x=X - 0.25 + 0.12 * jab, y=-0.9, yaw=0.38, roll=0.10 * jab, lookx=0.8, lid=0.12, eye=1.08, squint=0.1, browa=0.95, mw=0.20, open=0.52 * say(4.1 + q), hl=(-0.75, -0.6, -0.3), hr=(lerp(0.60, 0.98, jab), lerp(-0.80, -0.62, jab), lerp(0.0, 0.42, jab)))

    s.pip.act(f, t)
    return (X + 0.05, -5.2 + 0.4 * smooth(t, hit, hit + 0.15), 1.35), (X + 0.02, 0, 1.15), 41, 2.5, None


def shot_victim(s, t):
    s.only(s.steak, s.puddle, s.tape)
    s.room(1.0, sway(t + 6))
    s.police(t, 0.5)
    b = track(t, (0.05, 0), (0.18, 1, 'back'))
    s.steak.pose(x=X, y=-0.1, sq=0.10 * b * (1 - smooth(t, 0.9, 1.2)), lid=0.02, eye=1.16, pupil=0.75, browh=1.0, browa=-0.9, smile=-0.8, mw=0.20, open=0.55 * say(6.4 + t, 'steak'), teeth=1, hl=lerp3((-1.02, -0.25, 0.62), (-0.30, -0.80, -0.30), b), hr=lerp3((1.02, -0.25, 0.62), (0.30, -0.80, -0.36), b), roll=0.05 * math.sin(t * 24) * b)
    return (X, lerp(-6.0, -4.9, b), 1.45), (X, 0, 1.30), 41, 2.4, None


def lerp3(a, b, u):
    return tuple(lerp(p, q, u) for p, q in zip(a, b))


# ── 2. Witnesses ──────────────────────────────────────────────────────────
def shot_witness(s, t):
    s.only(s.pearl, s.bruno, s.tape)
    s.room(1.0, sway(t + 8))
    s.police(t, 0.6)
    g = 8.1
    hot = 0.7 * smooth(t, 0.1, 0.3)
    s.pearl.pose(x=X - 0.62, y=-0.4, z=0, seated=True, lid=0.06, eye=1.12, browh=0.8, browa=-0.4, smile=-0.1, mw=0.15, lookx=track(t, (0, 0.7), (0.5, 0.0), (1.9, 0.0), (2.0, 0.8)), roll=0.10 * hot * math.sin(t * 5), open=0.48 * say(g + t, 'pearl'), sq=0.03 * hot)
    ill = smooth(t, 1.0, 2.0)
    s.bruno.pose(x=X + 0.62, y=-0.4, z=0, seated=True, lid=0.35 + 0.25 * ill, lidr=0.45 + 0.2 * ill, browa=-0.8, browh=0.2, smile=-0.9, mw=0.11 + 0.03 * ill, open=0.28 * say(g + t, 'bruno'), roll=0.07 * math.sin(t * 2.6) * ill, sq=-0.04 * ill + 0.05 * ill * math.sin(t * 5), lookx=-0.3 * (1 - ill))
    return (X, -5.5 + 0.1 * t, 1.12), (X, 0, 0.98), 41, 2.6, None


def shot_protein(s, t):
    s.only(s.steak, s.pip, s.puddle, s.tape, s.lens)
    s.room(1.0, sway(t + 12))
    g = 11.8
    beg = 0.10 * math.sin(t * 11) * (1 - smooth(t, 2.0, 2.3))
    small = smooth(t, 3.6, 3.9)
    s.steak.pose(x=X + 0.55, y=0.0, yaw=-0.12, lid=0.06 + blink(t, 3.0) + 0.2 * small, eye=1.05, lookx=track(t, (0, 0), (1.1, 0.6), (1.5, -0.7)), looky=0.4 * smooth(t, 1.1, 1.3) * (1 - smooth(t, 1.5, 1.6)), browa=-0.9, browh=0.7, smile=-0.4, mw=0.17 - 0.04 * small, open=0.46 * say(g + t, 'steak'), teeth=1, hl=(-0.72, -0.72, 0.05 + beg), hr=(0.72, -0.72, 0.05 - beg))

    def f(q):
        go = track(q, (2.05, 0), (2.25, 1, 'back'))
        return cop(x=X - 1.05 + 0.34 * go, y=-0.95, yaw=0.62, roll=0.16 * go, lookx=0.9, looky=0.35, lid=0.20 - 0.1 * go, browa=0.9, mw=0.18, open=0.52 * say(g + q), hr=(0.80, -0.72, 0.05 + 0.3 * go))

    s.pip.act(f, t)
    s.hold(X - 0.18 + 0.34 * smooth(t, 2.05, 2.25), -1.35, 1.72, 0.12)
    show(s.lens, t > 2.0)
    return (X - 0.10, -6.3 + 0.5 * smooth(t, 2.0, 2.3), 1.45), (X - 0.10, 0, 1.22), 41, 2.8, None


def shot_madeup(s, t):
    """He looks it up anyway."""
    s.only(s.pip, s.tape)
    s.room(1.0, sway(t + 17))
    s.pip.act(lambda q: cop(x=X, y=-0.6, lid=0.44 + 0.4 * blink(q, 0.9), lookx=track(q, (1.05, 0), (1.2, 0.8)), browr=0.9, browa=0.3, smile=-0.1, open=0.32 * say(17.1 + q), hl=(-0.32, -0.90, -0.30), hr=(0.32, -0.90, -0.24), roll=-0.05), t)
    return (X, -4.5, 1.30), (X, 0, 1.20), 41, 2.3, None


# ── 3. Inside ─────────────────────────────────────────────────────────────
def shot_muscle(s, t):
    s.only(s.muscle, *s.myo)
    s.k.light('day', centre=(MUSCLE, 0))
    s.k.beam_in.data.energy = 0
    show(s.lamp, False)
    s.beam.data.energy = 0
    point = smooth(t, 3.0, 3.2)
    for i, m in enumerate(s.myo):
        x = MUSCLE + (-0.98, 0.0, 0.98)[i]
        z = 0.12 * abs(math.sin(t * 5 + i * 1.1)) * (1 - point)
        y = (-0.2, -0.75, -0.2)[i]
        proud = 0.05 * math.sin(t * 6 + i)
        m.pose(x=x, y=y, z=z, lid=0.08 + blink(t, 0.6 + i * 0.5, 2.6 + 0.2 * i), looky=0.7 * (1 - point), browh=0.5, smile=0.8, mw=0.14, open=0.12 * point, hl=(-0.55, -0.45, 0.88), hr=(0.55, -0.45, 0.88), roll=proud, sq=-0.04 * abs(math.cos(t * 5 + i * 1.1)) + 0.05 * point)
        s.air[i].location = (x + 0.9 * proud, y - 0.25, z + 1.86 + 0.02 * math.sin(t * 9 + i))
    return (MUSCLE, -7.5 + 0.25 * t, 1.55), (MUSCLE, 0, 1.25), 41, 3.6, None


def shot_juice(s, t):
    """The hat comes off."""
    s.only(s.steak, s.pip, s.bruno, s.puddle, s.tape)
    lift = smooth(t, 1.7, 2.6)
    s.room(1.0, sway(t + 24) * (1 - lift))
    g = 23.8
    s.steak.pose(x=X + 0.72, y=0.05, yaw=-0.15, lid=0.25 + blink(t, 2.9), browa=0.3 * lift, browh=0.4, browr=0.6, smile=-0.2 + 0.6 * lift, lookx=-0.6, hl=(-0.40, -0.72, -0.25), hr=(0.40, -0.72, -0.31))
    s.bruno.pose(x=X - 1.05, y=-1.0, seated=True, yaw=0.5, lid=0.9 - 0.75 * smooth(t, 1.9, 2.3), lookx=0.8, browa=-0.6, browh=0.4, smile=-0.4 + 0.6 * lift, mw=0.13, open=0.36 * say(g + t, 'bruno'))

    def f(q):
        sniff = smooth(q, 1.7, 2.0) * (1 - smooth(q, 2.7, 3.0))
        return cop(x=X - 0.18, y=-0.95, yaw=track(q, (0, -0.3), (1.4, -0.3), (1.6, 0.0)), pitch=0.28 * sniff, lookx=track(q, (0, -0.8), (1.4, -0.8), (1.6, 0)), looky=-0.7 * sniff, lid=0.20 + blink(q, 1.45), squint=0, browa=0.0, browh=0.4, smile=0.0 + 0.3 * smooth(q, 3.0, 3.3), open=0.42 * say(g + q), hl=(-0.70, -0.70, -0.2), hr=lerp3((0.45, -0.85, -0.35), (0.75, -0.65, 0.05 + 0.15 * math.sin(q * 9)), smooth(q, 1.7, 2.0)))

    s.pip.act(f, t)
    return (X - 0.12, -7.0 + 0.4 * lift, 1.55), (X - 0.12, 0, 1.18), 41, 3.0, None


def shot_heat(s, t):
    """Three of him. He would rather not look."""
    s.only(s.cuts, s.pip)
    s.room(dark=0.0)
    s.beam.data.energy = 0
    s.pip.wear(True), show(s.hat, False)
    for i, c in enumerate(s.slices):
        at = (0.25, 1.35, 2.35)[i]
        u = track(t, (at, 0), (at + 0.22, 1, 'back'))
        c.scale = (1, 1, max(0.001, u))
        c.location.z = 0.72 * u
        show(c, t > at)
    x = lambda q: track(q, (0.0, X - 0.75), (1.1, X - 0.75), (1.35, X + 0.02), (2.1, X + 0.02), (2.35, X + 0.95))
    s.pip.act(lambda q: dict(x=x(q), y=0.70, z=1.02 + 0.35 * (hop(q, 1.1, 1.35, 1) + hop(q, 2.1, 2.35, 1)) - 0.30, lid=0.10 + blink(q, 0.7, 1.9), looky=-0.35, browh=0.4, smile=0.6, mw=0.17, open=0.46 * say(29.0 + q), teeth=1, hl=(-0.75, -0.6, 0.1 + 0.15 * math.sin(q * 8)), hr=(0.75, -0.6, 0.1 - 0.15 * math.sin(q * 8))), t)
    return (X, -6.7, 1.70), (X, 0, 1.12), 41, 3.6, None


def shot_done(s, t):
    s.only(s.steak)
    s.room(dark=0.0)
    s.beam.data.energy = 0
    g = 33.2
    sink = smooth(t, 1.65, 2.0)
    s.steak.pose(x=X, y=-0.2, lid=0.10 + 0.9 * blink(t, 1.6), lookx=track(t, (2.0, 0), (2.4, 0.8), (3.2, 0.8)), browh=lerp(0.7, 0.2, sink), browa=lerp(0.0, -0.9, sink), smile=lerp(1.0, -0.6, sink), mw=lerp(0.20, 0.12, sink), open=lerp(0.50, 0.26, sink) * say(g + t, 'steak'), teeth=1, hl=lerp3((-1.0, -0.3, 0.55), (-0.45, -0.72, -0.35), sink), hr=lerp3((1.0, -0.3, 0.55), (0.45, -0.72, -0.35), sink), sq=0.05 * (1 - sink) * abs(math.sin(t * 9)))
    return (X, -5.6 + 0.8 * sink, 1.45), (X, 0, 1.25), 41, 2.6, None


# ── 4. Case closed ────────────────────────────────────────────────────────
def shot_home(s, t):
    s.only(s.pip, s.steak, s.pearl, s.bruno, s.tape, s.puddle)
    s.room(dark=0.0)
    s.beam.data.energy = 0
    s.pip.wear(False)
    rip = smooth(t, 0.35, 0.6)
    for i, o in enumerate(s.strips):
        o.location.z = (2.42, 1.98)[i] - 2.6 * rip * rip
        o.rotation_euler = (0, (0.07, -0.10)[i] + 0.5 * rip * (1 - 2 * i), 0)
    show(s.tape, t < 0.62)
    s.pearl.pose(x=X - 1.25, y=0.5, z=0.12, seated=True, lookx=0.6, smile=0.5, lid=0.2)
    s.bruno.pose(x=X + 0.0, y=0.95, z=0.25, seated=True, lookx=0.1, smile=0.4, lid=0.3)
    s.steak.pose(x=X + 0.85, y=-0.1, lid=0.5 + 0.4 * smooth(t, 0.4, 0.7), browa=-0.4, browh=0.6, smile=0.9, mw=0.18, sq=-0.06 * smooth(t, 0.4, 0.9), hl=(-0.45, -0.72, -0.15), hr=(0.45, -0.72, -0.21))
    s.pip.act(lambda q: cop(x=X - 0.55, y=-0.85, yaw=track(q, (1.0, 0.25), (1.2, -0.2)), lid=0.22 + 0.4 * blink(q, 1.1), squint=0, browa=0.1, browh=0.4, smile=0.6, open=0.46 * say(37.6 + q), hr=(0.95, -0.40, 0.45 + 0.15 * math.sin(q * 9)), hl=(-0.75, -0.55, -0.35)), t)
    return (X, -7.4, 1.60), (X, 0, 1.22), 41, 3.4, None


def shot_medium(s, t):
    """The door opens. He should not be walking."""
    s.only(s.burnt)
    s.room(1.0, 0.16 * math.exp(-t * 0.8) * math.sin(t * 5))
    show(s.burnt.crutch, True)
    x = lambda q: X + 1.5 - 1.5 * clamp(q / 1.5)
    step = math.sin(t * 8.4) * (t < 1.5)
    s.k.rim.data.color = (1.0, 0.45, 0.15)
    s.k.rim.data.energy *= 2.2
    s.smoke(t, (x(t), 0.0, 1.55), 30, 1.0)
    trem = shiver(t, 0.010)
    s.burnt.crutch.location = (0.90, -0.25, -0.10)
    s.burnt.pose(x=x(t), y=-0.1, z=0.05 * abs(step), roll=0.10 + 0.07 * step + trem, lid=0.42, lidr=0.62, eye=1.0, browa=-0.9, browh=0.1, smile=-0.6, mw=0.15, open=0.36 * say(41.0 + t, 'burnt'), teeth=1, lookx=lerp(-0.6, 0, smooth(t, 1.3, 1.5)), hl=(-0.75, -0.45, -0.45 + 0.5 * smooth(t, 1.5, 1.8)), hr=(0.88, -0.38, -0.10), fl=(0, 0, 0.08 * max(0, step)), fr=(0, 0, 0.05 * max(0, -step)))
    return (X, -5.9 + 0.8 * smooth(t, 1.4, 2.6), 1.40), (X, 0, 1.22), 41, 2.6, None


def shot_murder(s, t):
    s.only(s.pip, s.steak, s.lens)
    s.room(1.0, sway(t))
    s.police(t, 0.8 * smooth(t, 1.3, 1.5))
    show(s.lens, False)
    s.steak.pose(x=X + 0.95, y=0.30, lid=0.02, eye=1.18, pupil=0.7, browh=1.0, browa=-0.9, smile=-0.7, mw=0.13, open=0.22, lookx=-0.2, hl=(-0.35, -0.75, -0.42), hr=(0.35, -0.75, -0.48), roll=shiver(t, 0.02))
    on = smooth(t, 0.30, 0.48)
    s.hat.location.z = 1.4 * (1 - on)
    s.pip.act(lambda q: cop(x=X - 0.42, y=-0.85, lid=track(q, (0, 0.05), (0.8, 0.05), (1.0, 0.40)), squint=0.3 * smooth(q, 0.8, 1.0), browh=0.5 * (1 - smooth(q, 0.8, 1.0)), browa=lerp(-0.3, 0.8, smooth(q, 0.8, 1.0)), smile=-0.2, open=0.38 * say(43.8 + q), hl=lerp3((-0.60, -0.45, 1.0), (-0.45, -0.85, -0.35), smooth(q, 0.5, 0.8)), hr=lerp3((0.60, -0.45, 1.0), (0.45, -0.85, -0.35), smooth(q, 0.5, 0.8)), sq=settle(q, 0.48, -0.08) * (q > 0.48)), t)
    return (X + 0.08, -5.9 + 0.6 * smooth(t, 0.8, 2.2), 1.40), (X + 0.08, 0, 1.20), 41, 2.6, None


SHOTS = [
    ('nobody', 0.0, 4.10, shot_nobody),
    ('murderer', 4.10, 6.40, shot_murderer),
    ('victim', 6.40, 8.10, shot_victim),
    ('witness', 8.10, 11.80, shot_witness),
    ('protein', 11.80, 17.10, shot_protein),
    ('madeup', 17.10, 18.80, shot_madeup),
    ('muscle', 18.80, 23.80, shot_muscle),
    ('juice', 23.80, 29.00, shot_juice),
    ('heat', 29.00, 33.20, shot_heat),
    ('done', 33.20, 37.60, shot_done),
    ('home', 37.60, 41.00, shot_home),
    ('medium', 41.00, 43.80, shot_medium),
    ('murder', 43.80, 47.00, shot_murder),
]
END = 47.2
cut = Cut(say, start=0.45, beats={4.10: 0.05, 6.40: 0.02, 8.10: 0.15, 11.80: 0.10, 17.10: 0.15, 18.80: 0.25, 23.80: 0.15, 29.00: 0.20, 33.20: 0.15, 37.60: 0.55, 41.00: 0.35, 43.80: 0.55, 47.00: 1.3}, gaps=[
    0.0, 0.35, 0.02, -0.15, 0.25, 0.10, 0.10, -0.10, 0.45, 0.25, 0.35, 0.20, 0.25, 0.20, 0.30, 0.20, 0.70, 0.75, 1.75, 1.35])
LINES, SHOTS, NOTES, END = cut.apply(LINES, SHOTS, NOTES, END)

BAND = dict(low='saxello short', lead='vibes', top='vibes', bed='bowed vibes')  # a detective who wants to go home


def score(m, a):
    m = cut.mix(m)
    mu = lambda t, x, g=1.0, p=0.0: m.put('music', t, x, g, p)
    fx = lambda t, x, g=1.0, p=0.0: m.put('fx', t, x, g, p)
    # An upright bass that has seen things
    bass = lambda t, notes, gap=0.42, g=0.30: [mu(t + i * gap, a.pizz(n), g, -0.15) for i, n in enumerate(notes) if n]
    mu(0.0, a.pad([33, 40, 45, 48], 4.2), 0.42), bass(0.2, (33, 0, 40, 39, 38, 0, 45, 44, 33)), fx(0.0, a.clack(1, 900), 0.30)
    [fx(0.05 + 0.09 * i, a.pop(300), 0.08, -0.5) for i in range(4)]
    fx(4.65, a.thump(), 0.40), mu(4.65, a.pad([38, 44, 50], 1.6), 0.30), bass(4.2, (45, 48, 45, 51), 0.36)
    fx(6.45, a.whoosh(0.25, 300, 3600), 0.28), fx(6.58, a.thump(), 0.34), mu(6.58, a.pad([45, 51, 57], 1.4), 0.26)
    bass(8.2, (33, 0, 40, 0, 38, 0, 37, 0), 0.40), fx(10.5, a.goo(0.8, 160, 90), 0.20, 0.4)
    bass(11.9, (45, 46, 47, 48, 49), 0.36), fx(13.9, a.whoosh(0.2, 300, 3000), 0.26), fx(14.05, a.thump(), 0.36), bass(15.0, (33, 0, 33, 0, 32, 0), 0.36)
    mu(17.2, a.pizz(45), 0.24), mu(18.1, a.pizz(44), 0.22)
    fx(18.75, a.whoosh(0.5, 200, 3000), 0.32), [mu(18.9 + 0.21 * i, a.marimba((69, 73, 76, 81, 76, 73)[i % 6]), 0.13, 0.4 * math.sin(i)) for i in range(20)]
    [fx(19.0 + 0.62 * i, a.pop(700 + 90 * (i % 3)), 0.09) for i in range(6)], mu(21.8, a.celesta(88), 0.14), mu(21.95, a.celesta(93), 0.12)
    bass(23.9, (45, 0, 50, 0, 52, 0, 45, 0, 50, 0, 57), 0.40, 0.24), fx(25.7, a.clack(1, 1500), 0.22), mu(28.0, a.celesta(76), 0.10)
    [(fx(29.0 + d, a.thump(), 0.38, p), fx(29.0 + d, a.clack(1, 900 - 200 * i), 0.24, p), mu(29.0 + d, a.marimba((57, 61, 64)[i]), 0.26, p)) for i, (d, p) in enumerate(((0.30, -0.4), (1.42, 0.0), (2.42, 0.4)))]
    bass(29.3, (45, 52, 57, 52, 50, 57, 52, 57, 45, 57), 0.38, 0.20)
    [mu(33.3 + 0.12 * i, a.celesta(n), 0.12) for i, n in enumerate((69, 73, 76, 81))], mu(34.95, a.pizz(33), 0.30), mu(35.6, a.pizz(32), 0.26)
    fx(37.95, a.scrub(0.25), 0.34), [mu(37.7 + 0.14 * i, a.marimba(n), 0.20) for i, n in enumerate((57, 61, 64, 69, 64, 69, 73))]
    fx(41.0, a.clack(1, 260), 0.60), fx(41.0, a.thump(), 0.60), mu(41.05, a.pad([31, 37, 43], 2.8), 0.46), [fx(41.2 + 0.37 * i, a.clack(1, 380), 0.34, 0.6 - 0.15 * i) for i in range(4)], fx(41.2, a.scrub(1.3), 0.10)
    fx(44.25, a.pop(260), 0.24), bass(44.9, (45, 44, 43, 33), 0.42, 0.34), mu(45.6, a.pad([33, 40, 45, 48], 1.6), 0.40), fx(46.2, a.thump(), 0.46)
