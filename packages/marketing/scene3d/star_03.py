"""Star 3: The Bread. A slice checks into the fridge to stay young.

What is claimed, and where it comes from, is in facts/pip-st3-bread.md.
"""
import math
import random

import bpy

from kit import TAU, Cut, Mouths, Tube, ball, box, clamp, empty, hop, lathe, lerp, link, mat, settle, show, smooth, track, tube, _dress
from cast import S, Egg, reach
from cold import COLD, ColdStage
from episode_01 import blink, shiver

FPS = 24
TITLE = 'The Bread'

LINES = [  # on the story clock; `cut` below sets when they are heard
    (0.40, 'Finally. Me time.'),
    (2.55, "Dude. That's the fridge!"),
    (4.05, "It's a spa! I'm here to stay young."),
    (7.30, 'I feel... amazing.'),
    (9.30, 'How do I look?'),
    (10.80, 'Experienced.'),
    (12.10, "It's been ONE DAY!"),
    (13.80, 'The cold makes you go stale faster!'),
    (16.00, 'Fresh bread is all loose and bendy inside.'),
    (18.50, 'The cold lines it up, and it goes hard!'),
    (21.10, 'I thought my posture was better.'),
    (23.20, 'Quick! Heat loosens it!'),
    (26.10, "I'm twenty! I'm twenty again!"),
    (28.20, 'For about ten minutes.'),
    (30.00, 'Put me back in!'),
    (32.00, 'Counter, for a few days. Freezer, for longer.'),
    (35.70, 'The freezer. So... Botox.'),
    (38.60, 'How do I look?'),
    (40.20, 'Surprised.'),
    (41.80, "I can't move my eyebrows!"),
    (45.60, 'Is it still... 2019?'),
]
SPEAKERS = {**{i: 'bread' for i in (0, 2, 3, 4, 6, 10, 12, 14, 16, 17, 19)}, 20: 'loaf'}
say = Mouths('star_03', LINES, SPEAKERS)
PUNCH = {'finally', 'fridge', 'spa', 'young', 'amazing', 'experienced', 'one', 'day', 'stale', 'faster', 'loose', 'hard', 'posture', 'heat', 'twenty', 'minutes', 'back', 'counter', 'freezer', 'botox', 'surprised', 'eyebrows', '2019'}
NOTES = [(6.45, 8.9, [(6.45, 'One day later')]), (32.0, 35.2, [(32.0, 'Counter: a few days'), (33.6, 'Freezer: much longer')])]

X = -1.6
MICRO = 70.0


def slice_(z):
    """Half the width of a slice of tin loaf at each height."""
    if z < 0.18:
        return 0.72 - 0.10 * smooth(-z, 0.86, 1.0)
    u = clamp((z - 0.18) / 0.82)
    return (0.72 + 0.16 * smooth(z, 0.18, 0.40)) * math.sqrt(max(0.0, 1 - max(0.0, (u - 0.34) / 0.66) ** 2.4))


def slab(k, half, m, parent, z0=0.0, n=60):
    """The outline of a slice, k times the size, with a rounded edge."""
    zs = [-1 + 2 * j / n for j in range(n + 1)]
    side = [(slice_(z) * k, z * k + z0) for z in zs]
    ring = [(x, z) for x, z in side] + [(-x, z) for x, z in reversed(side)]
    vs, fs, c = [], [], len(ring)
    for y, inset in ((-half, 0.95), (-half * 0.80, 1.0), (half * 0.80, 1.0), (half, 0.95)):
        vs += [(x * inset, y, (z - z0) * inset + z0) for x, z in ring]
    for r in range(3):
        fs += [(r * c + i, r * c + (i + 1) % c, (r + 1) * c + (i + 1) % c, (r + 1) * c + i) for i in range(c)]
    fs += [tuple(range(c)), tuple(reversed(range(3 * c, 4 * c)))]
    me = bpy.data.meshes.new('slab')
    me.from_pydata(vs, [], fs)
    return _dress(link(bpy.data.objects.new('slab', me), parent), m, False, None)


class Bread(Egg):
    """Vain. One slice, two ages."""

    radius = staticmethod(lambda z: 0.72)

    def skin(self, x, z, lift=0.0):
        return (x, -0.335 - lift, z)

    def _shell(self, shell):
        self.crust = mat(shell.name + ' crust', (0.42, 0.17, 0.05), 0.55, sss=0.1, bump=(12, 0.2))
        self.crumb = shell
        slab(1.0, 0.30, self.crust, self.mid)
        slab(0.89, 0.325, shell, self.mid, -0.005)
        rnd = random.Random(3)
        hole = mat('crumb hole', (0.70, 0.50, 0.27), 0.9)
        for _ in range(60):
            x, z = rnd.uniform(-0.62, 0.62), rnd.uniform(-0.85, 0.82)
            if abs(x) < slice_(z) * 0.82 and not (abs(x) < 0.5 and -0.42 < z < 0.5):
                ball((x, -0.322, z), (rnd.uniform(0.012, 0.035), 0.008, rnd.uniform(0.012, 0.03)), hole, self.mid, 8)

    def __init__(self, name, shell):
        super().__init__(name, shell, limbs=True, blush=(0.92, 0.50, 0.30))
        self.hair = mat(name + ' brow', (0.16, 0.06, 0.03), 0.6)
        for e in self.eyes:
            e[5].o.data.materials[0] = self.hair
        line = mat('wrinkle', (0.45, 0.32, 0.20), 0.9)
        self.years = empty('years', self.mid)
        for z in (0.60, 0.68, 0.75):
            tube([(-0.36 + 0.09 * j, -0.33, z + 0.014 * math.sin(j * 2.2 + z * 9)) for j in range(9)], 0.012, line, self.years)
        for s in (-1, 1):
            for d in (-0.09, 0.0, 0.09):
                tube([(s * 0.46, -0.33, 0.13 + d * 0.5), (s * 0.60, -0.33, 0.13 + d * 1.3)], 0.011, line, self.years)
            tube([(s * 0.13, -0.33, -0.10), (s * 0.25, -0.33, -0.20), (s * 0.27, -0.33, -0.34)], 0.012, line, self.years)
            tube([(s * 0.12, -0.36, 0.0), (s * 0.24, -0.38, -0.055), (s * 0.36, -0.36, 0.0)], 0.018, line, self.years)
        self.towel = empty('towel', self.mid)
        cloth = mat('towel', (0.93, 0.92, 0.90), 0.95, sheen=0.5, bump=(40, 0.35))
        ball((0, 0, 0.88), (0.78, 0.44, 0.26), cloth, self.towel, 40)
        ball((0.10, -0.06, 1.12), (0.50, 0.36, 0.26), cloth, self.towel, 32)
        ball((0.30, -0.10, 1.30), (0.24, 0.22, 0.17), cloth, self.towel, 24)
        self.cukes = []
        for s in (-1, 1):
            g = empty('cuke', self.mid)
            lathe([(0, 0.03), (0.21, 0.03), (0.215, 0), (0, 0)], mat('cucumber', (0.60, 0.80, 0.36), 0.25, sss=0.3, coat=0.6), g)
            lathe([(0.205, 0.032), (0.235, 0.03), (0.235, -0.01), (0.20, -0.01)], mat('cucumber skin', (0.06, 0.24, 0.05), 0.4), g)
            for i in range(8):
                a = TAU * i / 8
                ball((0.11 * math.cos(a), 0.11 * math.sin(a), 0.03), (0.026, 0.013, 0.01), mat('cucumber seed', (0.84, 0.90, 0.62), 0.4), g, 8).rotation_euler = (0, 0, a)
            self.cukes.append(g)
        self.cane = empty('cane', self.mid)
        tube([(0, 0, -0.95), (0, 0, 0.0), (0, 0, 0.42), (0.06, 0, 0.56), (0.18, 0, 0.56), (0.24, 0, 0.44)], 0.045, mat('cane', (0.30, 0.13, 0.05), 0.3, coat=0.7), self.cane)

    def dress(self, age=0.0, towel=False, cukes=(None, None), cane=None):
        """How old he is, and what he has on. Call it after `only`."""
        base = self.crumb.node_tree.nodes['Principled BSDF'].inputs
        base['Base Color'].default_value = tuple(lerp(a, b, age) for a, b in zip((0.93, 0.76, 0.48), (0.50, 0.43, 0.34))) + (1,)
        self.hair.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = tuple(lerp(a, b, age) for a, b in zip((0.16, 0.06, 0.03), (0.85, 0.85, 0.84))) + (1,)
        show(self.years, age > 0.45 and not self.hidden)
        show(self.towel, towel and not self.hidden)
        for g, at in zip(self.cukes, cukes):
            show(g, at is not None and not self.hidden)
            if at is not None:
                g.location, g.rotation_euler = at, (math.pi / 2, 0, 0)
        show(self.cane, cane is not None and not self.hidden)
        if cane is not None:
            self.cane.location = cane


EYES = tuple((s * 0.25, -0.50, 0.13) for s in (-1, 1))


class Stage(ColdStage):
    def __init__(self):
        super().__init__()
        self.bread = Bread('Bread', mat('crumb', (0.93, 0.76, 0.48), 0.85, sss=0.25, bump=(30, 0.5)))
        self.loaf = Bread('Loaf', mat('old crumb', (0.93, 0.76, 0.48), 0.9, bump=(30, 0.6)))
        self.eggs += [self.bread, self.loaf]
        self._toaster(), self._starch(), self._ice()

    def _toaster(self):
        g = self.toaster = empty('toaster', None, (X + 0.35, 0.10, 0))
        chrome = mat('chrome', (0.80, 0.80, 0.78), 0.10, metal=1)
        black = mat('toaster black', (0.02, 0.02, 0.025), 0.35, coat=0.5)
        box((0, 0, 0.98), (2.5, 1.35, 1.75), chrome, 0.32, g)
        box((0, 0, 0.10), (2.4, 1.25, 0.18), black, 0.05, g)
        box((0, 0, 1.845), (1.9, 0.62, 0.03), black, 0.01, g)
        self.glow = box((0, 0, 1.835), (1.75, 0.50, 0.06), mat('toaster glow', (1.0, 0.22, 0.03), 0.6, emit=6), 0.01, g)
        self.lever = box((1.34, 0, 1.45), (0.30, 0.30, 0.12), black, 0.04, g)

    def _starch(self):
        g = self.micro = empty('micro', None, (MICRO, 0, 0))
        box((0, 3, 2), (16, 0.2, 14), mat('micro back', (0.16, 0.055, 0.02), 0.9), 0, g)
        rnd = random.Random(2)
        gold = mat('starch', (1.0, 0.66, 0.24), 0.25, sss=0.4, coat=0.6)
        self.strands = [(rnd.random(), rnd.random(), rnd.random(), Tube(12, 0.085, gold, g)) for _ in range(30)]

    @staticmethod
    def _frosting():
        rnd = random.Random(5)
        return [(rnd.uniform(-1.15, 1.15), rnd.uniform(0.15, 2.45)) for _ in range(230)]

    def _ice(self):
        g = self.block = empty('block', None, (COLD, 0, 0))
        m = bpy.data.materials.new('ice block')
        m.use_nodes = True
        nt = m.node_tree
        t, gl, mix = nt.nodes.new('ShaderNodeBsdfTransparent'), nt.nodes.new('ShaderNodeBsdfGlossy'), nt.nodes.new('ShaderNodeMixShader')
        t.inputs['Color'].default_value = (0.86, 0.95, 1.0, 1)
        gl.inputs['Roughness'].default_value = 0.12
        mix.inputs[0].default_value = 0.10
        nt.links.new(t.outputs[0], mix.inputs[1]), nt.links.new(gl.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
        box((0, 0, 1.30), (2.7, 1.2, 2.60), m, 0.16, g)
        rime = mat('frost', (0, 0, 0))
        self.rime = [ball((x, -0.62, z), (0.15, 0.04, 0.14), rime, g, 10) for x, z in self._frosting()]
        beard = mat('beard', (0.90, 0.94, 0.97), 0.8, sss=0.2, bump=(20, 0.6))
        self.beard = empty('beard', self.loaf.mid)
        for i in range(9):
            a = -0.9 + 0.225 * i
            tube([(0.42 * math.sin(a), -0.36, -0.42 - 0.08 * math.cos(a)), (0.44 * math.sin(a), -0.42, -0.62), (0.30 * math.sin(a), -0.40, -0.80 - 0.18 * math.cos(a))], 0.10, beard, self.beard, [1.1, 1.0, 0.3])

    def only(self, *things):
        super().only(*things)
        for g in (self.toaster, self.micro, self.block):
            show(g, g in things)
        for e in (self.bread, self.loaf):
            e.show(e in things)
            e.dress(0)
        self.glow.hide_render = True


def old(t, **p):
    """An old man's body: bent at the top, never quite still."""
    return {**dict(pitch=0.16, roll=0.05 + shiver(t, 0.006), lid=0.42, lidr=0.36, browh=-0.10, browa=-0.35, smile=-0.12, mw=0.15, teeth=1), **p}


# ── 1. Me time ────────────────────────────────────────────────────────────
def shot_spa(s, t):
    s.only(s.cold, s.bread)
    s.chill(t)
    hum = 0.05 * math.sin(t * 4)
    s.bread.pose(x=COLD, y=-0.3, z=0.02, pitch=-0.16, roll=hum, lid=1.0, smile=0.9, mw=0.17, browh=0.4, open=0.36 * say(t, 'bread'), teeth=1, hl=(-0.95, -0.25, 0.55), hr=(0.95, -0.25, 0.55), fl=(0, -0.25, 0.05), fr=(-0.35, -0.30, 0.14 + 0.03 * math.sin(t * 8)))
    s.bread.dress(0, True, EYES)
    d = smooth(t, 0, 2.3)
    return (COLD + 0.25, -4.6 - 1.1 * d, 1.30 + 0.1 * d), (COLD + 0.05, -0.2, 1.02 + 0.06 * d), 41, 2.8, None


def shot_dude(s, t):
    s.only(s.cold, s.bread, s.pip)
    s.chill(2.3 + t)
    g = 2.3
    peek = track(t, (1.15, 0), (1.35, 1, 'back'), (3.9, 1))
    s.bread.pose(x=COLD - 0.75, y=-0.3, pitch=-0.10, yaw=0.18 * peek, roll=0.05 * math.sin(t * 5), lid=lerp(1.0, 0.36, peek), lookx=0.8, browa=0.1, browh=0.2 + 0.4 * peek, browr=0.6 * peek, smile=0.5, mw=0.17, open=0.40 * say(g + t, 'bread'), teeth=1, hl=(-0.95, -0.35, -0.1 + 0.5 * smooth(t, 2.4, 2.6) + 0.1 * math.sin(t * 12) * (t > 2.4)), hr=(lerp(0.9, 0.42, peek), lerp(-0.3, -0.75, peek), lerp(-0.3, 0.42, peek)))
    s.bread.dress(0, True, (EYES[0], (lerp(0.25, 0.40, peek), lerp(-0.50, -0.86, peek), lerp(0.13, 0.50, peek))))
    stop = 0.30

    def f(q):
        return dict(x=COLD + 0.95 + track(q, (0, 3.0), (stop, 0, 'out')), y=-0.7, yaw=-0.40, roll=track(q, (0, 0.38), (stop, 0.26), (stop + 0.14, -0.20), (stop + 0.36, 0)) + shiver(q * 1.4, 0.022) * (q > 0.7), lookx=-0.7, lid=0.08 + blink(q, 1.3, 2.9), eye=1.08, browh=0.8, browa=-0.4, smile=-0.3, mw=0.15, open=0.44 * say(g + q), teeth=1, sq=settle(q, stop, -0.12) if q > stop else 0.05, hl=lerp((-1.0, -0.5, 0.5), (-0.25, -1.0, -0.22), smooth(q, 1.1, 1.3)), hr=lerp((0.95, -0.4, 0.3), (0.25, -1.0, -0.30), smooth(q, 1.1, 1.3)))

    s.pip.act(f, t)
    return (COLD, -7.2 + 0.4 * smooth(t, 0, 3), 1.45), (COLD, -0.2, 1.18), 41, 3.0, None


# ── 2. One day later ──────────────────────────────────────────────────────
def shot_later(s, t):
    s.only(s.cold, s.bread)
    s.chill(9 + t)
    g = 6.4
    turn = track(t, (2.4, 0), (2.9, 1))
    s.bread.pose(**old(t, x=COLD, y=-0.4, yaw=lerp(-0.30, 0.0, turn), lid=track(t, (0.5, 1.0), (1.1, 0.40), (4, 0.40)) + 0.4 * blink(t, 2.2), lookx=lerp(-0.4, 0, turn), smile=0.55, open=0.30 * say(g + t, 'bread'), hl=(-0.80, -0.60, 0.30 * turn - 0.3), hr=(0.72, -0.62, 0.08 + shiver(t * 2, 0.012)), pitch=0.20 - 0.10 * smooth(t, 0.9, 2.2)))
    s.bread.dress(1, True, (None, None), (0.72, -0.62, -0.42))
    d = smooth(t, 0, 3.8)
    return (COLD + 0.15, -5.4 + 1.0 * d, 1.25), (COLD + 0.03, -0.3, 1.02), 41, 2.6, None


def shot_experienced(s, t):
    s.only(s.cold, s.pip)
    s.chill(13 + t)
    s.pip.act(lambda q: dict(x=COLD, y=-0.4, yaw=-0.14, lookx=track(q, (0, -0.4), (0.12, 0.7), (0.40, 0.7), (0.52, -0.5)), looky=track(q, (0, 0), (0.12, 0.5), (0.40, 0.5), (0.52, 0)), lid=0.10 + blink(q, 0.1), browh=0.7, browa=-0.6, smile=0.35, mw=0.10 + 0.05 * say(10.4 + q), open=0.32 * say(10.4 + q), teeth=1, hl=(-0.35, -1.0, -0.35), hr=(0.35, -1.0, -0.35), roll=shiver(q, 0.012)), t)
    return (COLD, -4.3, 1.12), (COLD, -0.3, 1.02), 41, 2.4, None


def shot_oneday(s, t):
    s.only(s.cold, s.bread)
    s.chill(15 + t)
    hit = 0.10
    s.bread.pose(**old(t, x=COLD, y=-0.6, lid=0.05, lidr=0.05, eye=1.16, pupil=0.8, browh=0.9, browa=-0.7, smile=-0.6, mw=0.20, open=0.10 + 0.52 * say(11.7 + t, 'bread'), pitch=0.10 - 0.12 * smooth(t, hit, hit + 0.12), roll=0.06 * math.sin(t * 27), hl=(-0.62, -0.75, 0.32), hr=(0.62, -0.75, 0.32)))
    s.bread.dress(1, True)
    s.bread.towel.location.z = 0.45 * settle(t, hit, 1, 9, 2.6) * (t > hit)
    return (COLD, lerp(-4.6, -3.5, track(t, (hit, 0), (hit + 0.16, 1, 'back'))), 1.12), (COLD, -0.3, 1.02), 41, 2.4, None


# ── 3. What happened to him ───────────────────────────────────────────────
def shot_faster(s, t):
    s.only(s.cold, s.pip, s.bread)
    s.chill(17 + t)
    g = 13.5
    tug = math.sin(t * 13)
    s.bread.towel.location.z = 0
    s.bread.pose(**old(t, x=COLD - 0.72, y=-0.35, yaw=0.45, lookx=0.7, eye=1.05, lid=0.15, lidr=0.15, browa=-0.8, smile=-0.5, roll=0.05 * tug, hr=(0.85, -0.70, 0.05)))
    s.bread.dress(1)
    s.pip.act(lambda q: dict(x=COLD + 0.85, y=-0.6, yaw=-0.40, roll=-0.12 - 0.05 * math.sin(q * 13), lookx=track(q, (0, -0.8), (0.9, -0.8), (1.0, 0.4)), lid=0.10 + blink(q, 1.0), eye=1.06, browa=0.4, browh=0.3, smile=-0.1, mw=0.16, open=0.44 * say(g + q), teeth=1, hl=(-0.95, -0.60, 0.10 + 0.08 * math.sin(q * 13)), hr=(0.85, -0.5, 0.25 + 0.3 * math.sin(q * 9))), t)
    return (COLD + 0.08, -6.9 + 0.2 * t, 1.40), (COLD + 0.08, -0.2, 1.10), 41, 3.0, None


def strands(s, u, t):
    """u 0: a bowl of noodles. u 1: planks."""
    for i, (a, b, c, tb) in enumerate(s.strands):
        k = clamp(u * 1.35 - 0.35 * c)
        k = k * k * (3 - 2 * k)
        lo, y = [], 0.6 * (b - 0.5) + 0.9 * ((i % 3) - 1) * 0.5
        for j in range(12):
            v = j / 11
            loose = (3.0 * (a - 0.5) + 1.1 * math.sin(v * 7 + a * 20 + 0.8 * math.sin(t * 2 + i)), y, 0.5 + 3.2 * b + 0.75 * math.cos(v * 9 + c * 20 + t * 1.3))
            stiff = (-2.6 + 5.2 * v, ((i % 3) - 1) * 0.35, 0.25 + (i // 3) * 0.40)
            lo.append(tuple(lerp(p, q, k) for p, q in zip(loose, stiff)))
        tb.set(lo)


def shot_loose(s, t):
    s.only(s.micro)
    strands(s, 0, t)
    s.k.light('day', centre=(MICRO, 0))
    s.k.beam_in.data.energy = 0
    return (MICRO + 0.3 * math.sin(t), -7.6 + 0.3 * t, 2.2), (MICRO, 0, 1.85), 41, 2.4, None


def shot_stiff(s, t):
    s.only(s.micro)
    strands(s, smooth(t, 0.15, 1.1), t * (1 - smooth(t, 0.4, 1.2)))
    s.k.light('day', to='night', u=0.75 * smooth(t, 0.1, 1.0), centre=(MICRO, 0))
    s.k.moon.hide_render = True
    s.k.key.data.energy *= 1.6
    s.k.beam_in.data.energy = 0
    knock = settle(t, 1.15, 0.05, 30, 9) if t > 1.15 else 0
    return (MICRO, -7.3, 2.2 + knock), (MICRO, 0, 1.85 + knock), 41, 2.4, None


def shot_posture(s, t):
    s.only(s.cold, s.bread, s.pip)
    s.chill(20 + t)
    up = track(t, (0.15, 0), (0.45, 1, 'back'))
    s.bread.pose(**old(t, x=COLD - 0.55, y=-0.4, pitch=lerp(0.20, -0.08, up), roll=0, sq=0.05 * up, lid=0.40, lidr=0.40, browh=0.3 * up, smile=0.2 - 0.5 * smooth(t, 1.2, 1.6), open=0.34 * say(20.9 + t, 'bread'), hl=(-0.85, -0.30, -0.55), hr=(0.85, -0.30, -0.55)))
    s.bread.dress(1)
    s.pip.act(lambda q: dict(x=COLD + 0.95, y=-0.2, yaw=-0.3, lookx=track(q, (1.2, -0.8), (1.35, 0)), lid=0.42 + 0.4 * blink(q, 1.3), browa=0.1, browh=-0.1, browr=0.4, smile=-0.1, mw=0.13, hl=(-0.80, -0.5, -0.45), hr=(0.80, -0.5, -0.45)), t)
    return (COLD, -5.8, 1.25), (COLD, -0.2, 1.06), 41, 2.8, None


# ── 4. Ten minutes ────────────────────────────────────────────────────────
IN, POP = 0.85, 2.05


def toast_z(q):
    return track(q, (0, 0.0), (0.30, 0.0), (0.55, 2.9, 'out'), (IN, 0.60, 'in'), (POP, 0.60))


def shot_heat(s, t):
    """Shoved in, and out again as somebody else."""
    s.only(s.pip, s.bread, s.toaster)
    tx, ty = X + 0.35, 0.10
    down = smooth(t, IN, IN + 0.08) * (1 - smooth(t, POP - 0.02, POP + 0.03))
    s.lever.location.z = 1.45 - 0.75 * down
    s.toaster.rotation_euler = (0, 0.03 * math.sin(t * 40) * down + (settle(t, IN, 0.05, 20, 7) if t > IN else 0), 0)
    s.glow.hide_render = down < 0.5
    out = t > POP
    fly = clamp((t - POP) / 0.75)
    spin = 0.0
    if out:
        z, x = 0.60 + 4.0 * fly * 1.05 - 3.2 * fly * fly, tx
        spin = TAU * smooth(fly, 0.05, 0.75)
    else:
        z, x = toast_z(t), lerp(X - 0.95, tx, smooth(t, 0.30, 0.62))
    face = dict(x=x, y=ty, z=z, roll=spin + track(t, (0.30, 0), (0.55, 0.6), (0.72, 0.0)) * (not out))
    if out:
        s.bread.pose(**face, lid=0.05, eye=1.12, browh=0.9, smile=1.2, mw=0.21, open=0.30, teeth=1, hl=(-0.95, -0.2, 0.75), hr=(0.95, -0.2, 0.75), sq=0.10)
        s.bread.dress(0)
    else:
        s.bread.pose(**old(t, **{**face, 'eye': 1.1, 'lid': 0.08, 'lidr': 0.08, 'browa': -0.9, 'smile': -0.6, 'open': 0.25 * (t > 0.28), 'hl': (-0.9, -0.3, 0.5), 'hr': (0.9, -0.3, 0.5)}))
        s.bread.dress(1)
    shove = smooth(t, 0.16, 0.30) * (1 - smooth(t, 0.55, 0.75))
    s.pip.act(lambda q: dict(x=X - 1.65 + 0.40 * smooth(q, 0.0, 0.30) * (1 - smooth(q, 0.6, 0.9)) + 0.1, y=-0.65, yaw=lerp(0.60, 0.30, smooth(q, 0.7, 0.9)), roll=0.25 * smooth(q, 0.12, 0.30) * (1 - smooth(q, 0.55, 0.8)), lookx=0.7, looky=track(q, (IN, 0.2), (IN + 0.1, 0.4), (POP, 0.4), (POP + 0.08, 0.95)), lid=0.10 + blink(q, 1.4), browa=0.6 - 0.9 * smooth(q, 1.0, 1.2), browh=0.3 + 0.6 * smooth(q, POP, POP + 0.1), smile=0.2 + 0.6 * smooth(q, POP, POP + 0.1), mw=0.16, open=max(0.46 * say(23.0 + q), 0.3 * smooth(q, POP, POP + 0.1)), teeth=1, hl=(-0.75, -0.5, -0.1), hr=lerp((0.80, -0.60, 0.05), (1.05, -0.35, 0.40), smooth(q, 0.12, 0.28) * (1 - smooth(q, 0.55, 0.75)))), t)
    s.k.light('day', centre=(X, 0))
    up = smooth(t, POP, POP + 0.35)
    return (X - 0.25, -9.0, 2.2 + 0.7 * up), (X - 0.25, 0, 1.75 + 1.05 * up), 41, 3.4, None


def shot_twenty(s, t):
    s.only(s.bread, s.pip, s.toaster)
    s.toaster.location.x = X + 1.6
    g, land = 25.8, 0.20
    hopz = hop(t, 0.75, 1.10, 0.5) + hop(t, 1.25, 1.60, 0.35)
    fade = track(t, (2.5, 0.0), (4.0, 0.62))
    droop = smooth(t, 2.7, 4.0)
    z = 1.9 * (1 - smooth(t, 0, land)) + hopz
    s.bread.pose(x=X - 0.55, y=-0.55, z=z, yaw=TAU * smooth(t, 0.75, 1.10) * (t < 1.10), sq=(settle(t, land, -0.18, 16, 6) if t > land else 0.10) + 0.03 * math.sin(t * 20) * (1 - droop), roll=0.16 * math.sin(t * 12) * (t < 2.3), pitch=0.16 * droop, lid=lerp(0.06, 0.34, droop), eye=1.08, lookx=0.5 * droop * (t > 3.0), browh=0.8 - 0.8 * droop, browa=-0.5 * droop, smile=lerp(1.2, -0.3, droop), mw=0.20, open=0.50 * say(g + t, 'bread'), teeth=1, hl=(-1.0, -0.2, lerp(0.80 + 0.15 * math.sin(t * 19), -0.4, droop)), hr=(1.0, -0.2, lerp(0.80 - 0.15 * math.sin(t * 19), -0.4, droop)))
    s.bread.dress(fade)
    s.pip.act(lambda q: dict(x=X + 0.85, y=-0.7, yaw=-0.25, lookx=track(q, (2.0, -0.8), (2.15, 0.0), (3.2, 0.0), (3.35, -0.8)), looky=track(q, (0, 0.5), (0.3, 0.1)), lid=0.36 + 0.5 * blink(q, 2.05), browa=0.2, browr=0.6, browh=0.1, smile=0.35, mw=0.14, open=0.34 * say(g + q), teeth=1, hl=(-0.62, -0.72, -0.38), hr=(0.62, -0.72, -0.38)), t)
    s.k.light('day', centre=(X, 0))
    return (X, -6.6 + 0.6 * smooth(t, 2.0, 3.6), 1.60), (X + 0.02, -0.2, 1.22), 41, 3.0, None


def shot_backin(s, t):
    """He has found the lever."""
    s.only(s.bread, s.pip, s.toaster)
    s.toaster.location.x = X + 0.35
    pull = math.sin(t * 17)
    s.bread.pose(x=X + 0.10 + 0.05 * pull, y=-0.10, z=1.82, roll=0.35 + 0.08 * pull, pitch=0.25, lid=0.05, eye=1.15, browa=0.9, browh=0.2, smile=-0.6, mw=0.20, open=0.08 + 0.52 * say(29.8 + t, 'bread'), teeth=1, hl=(-0.8, -0.6, 0.3 - 0.3 * pull), hr=(0.75, -0.75, 0.0 - 0.3 * pull), fl=(0, 0.1 * pull, 0.08), fr=(0, -0.1 * pull, 0.08))
    s.bread.dress(0.62)
    s.lever.location.z = 1.30 + 0.15 * pull
    s.toaster.rotation_euler = (0, 0.03 * pull, 0)
    s.pip.act(lambda q: dict(x=X - 1.15, y=-0.9, yaw=0.50, roll=-0.16 - 0.05 * math.sin(q * 17), lookx=0.6, looky=0.7, lid=0.06, eye=1.08, browa=-0.7, browh=0.7, smile=-0.4, mw=0.14, open=0.18, teeth=1, hl=(-0.7, -0.6, 0.0), hr=(0.72, -0.72, 0.62)), t)
    s.k.light('day', centre=(X, 0))
    return (X - 0.2, -7.6 + 0.5 * t, 2.35), (X - 0.2, 0, 1.95), 41, 3.0, None


# ── 5. The other door ─────────────────────────────────────────────────────
def shot_rule(s, t):
    s.only(s.bread, s.pip)
    g = 31.6
    drag = 1 - smooth(t, 0, 0.35)
    two = smooth(t, 1.9, 2.1)
    s.bread.pose(**old(t, x=X + 0.75 - 1.4 * drag * 0, y=-0.45, yaw=-0.35, lookx=-0.7, lid=0.22, lidr=0.22, browh=0.3 + 0.5 * two, browa=-0.5 + 0.5 * two, smile=lerp(-0.4, 0.3, two), pitch=0.10))
    s.bread.dress(0.62)
    s.pip.act(lambda q: dict(x=X - 0.75, y=-0.6, yaw=0.15, lookx=track(q, (0.1, 0.8), (0.3, 0), (1.7, 0), (1.85, 0.8), (2.3, 0.8), (2.45, 0)), lid=0.12 + blink(q, 0.2, 1.8, 2.4), browh=0.4 + 0.3 * smooth(q, 1.8, 2.0), browa=0.1, smile=0.5, mw=0.16, open=0.42 * say(g + q), teeth=1, roll=0.07 * math.sin(q * 5), hl=lerp((-0.62, -0.75, 0.05 + 0.18 * abs(math.sin(q * 8))), (-0.70, -0.60, -0.40), smooth(q, 1.7, 1.9)), hr=lerp((0.70, -0.60, -0.40), (0.62, -0.72, 0.45 + 0.18 * abs(math.sin(q * 8))), smooth(q, 1.7, 1.9))), t)
    s.k.light('day', centre=(X, 0))
    return (X, -6.2 + 0.15 * t, 1.40), (X, -0.2, 1.10), 41, 2.8, None


def shot_botox(s, t):
    """He gets there by himself. You can see it arrive."""
    s.only(s.bread)
    k = smooth(t, 1.0, 1.35)
    s.bread.pose(x=X, y=-0.4, yaw=0.10 * (1 - k), pitch=0.12 * (1 - k), lid=lerp(0.34, 0.20, k), lookx=track(t, (0.2, 0.0), (0.4, 0.8), (1.0, 0.8), (1.15, 0)), looky=0.4 * (1 - k), browh=0.2 + 0.6 * k, browr=0.9 * k, browa=0.1, smile=lerp(-0.1, 1.0, k), mw=lerp(0.12, 0.18, k), open=0.32 * say(35.2 + t, 'bread'), teeth=1, hl=(-0.7, -0.7, -0.3), hr=lerp((0.45, -0.85, -0.35), (0.40, -0.85, -0.42), k))
    s.bread.dress(0.62)
    s.k.light('day', centre=(X, 0))
    return (X, -4.5 + 0.7 * smooth(t, 0.8, 1.8), 1.10), (X, -0.3, 1.0), 41, 2.4, None


def frozen(t, **p):
    return {**dict(x=COLD, y=-0.4, lid=0.0, eye=1.14, pupil=0.85, browh=1.25, browa=0.0, smile=0.25, mw=0.12, open=0.10, hl=(-0.95, -0.25, -0.30), hr=(0.95, -0.25, -0.30)), **p}


def shot_frozen(s, t):
    s.only(s.cold, s.bread)
    s.chill(t, True)
    s.bread.pose(**frozen(t, open=0.10 + 0.07 * say(38.0 + t, 'bread'), lookx=track(t, (1.0, 0), (1.15, 0.9))))
    s.bread.dress(0)
    return (COLD, -5.2 + 0.7 * smooth(t, 0, 0.35), 1.12), (COLD, -0.3, 1.02), 41, 2.6, None


def shot_surprised(s, t):
    s.only(s.cold, s.bread, s.pip, s.block, s.loaf)
    s.chill(4 + t, True)
    g = 39.9
    s.block.location = (COLD + 0.15, 1.15, 0)
    iced(s, 0, t)
    s.bread.pose(**frozen(t, x=COLD - 0.80, yaw=0.12, lookx=track(t, (0, 0.9), (1.4, 0.9), (1.6, 0.0)), open=0.10 + 0.09 * say(g + t, 'bread'), roll=0.05 * math.sin(t * 23) * (1.8 < t < 3.2), eye=1.14 + 0.05 * smooth(t, 1.8, 2.0)))
    s.bread.dress(0)
    s.pip.act(lambda q: dict(x=COLD + 1.0, y=-0.7, yaw=-0.30, lookx=track(q, (0, -0.8), (1.0, -0.8), (3.0, -0.8)), lid=0.30 + 0.5 * blink(q, 0.2, 2.0), browa=0.1, browh=0.1, browr=0.5, smile=0.4, mw=0.13, open=0.30 * say(g + q), teeth=1, roll=shiver(q * 1.4, 0.02), hl=(-0.25, -1.0, -0.25), hr=(0.25, -1.0, -0.32)), t)
    return (COLD, -6.4 + 0.2 * t, 1.35), (COLD, 0, 1.12), 41, 3.0, None


# ── 6. Somebody was here already ──────────────────────────────────────────
def iced(s, clear, t, **p):
    """The block, and who is in it. `clear` 1: the frost has been wiped off his face."""
    x, y, _ = s.block.location
    s.loaf.pose(**{**dict(x=x, y=y + 0.05, z=0.22, seated=True, lid=1.0, browh=-0.1, browa=-0.4, smile=-0.1, mw=0.13), **p})
    s.loaf.dress(1)
    show(s.beard, True)
    for i, o in enumerate(s.rime):
        rim = max(abs(o.location.x) / 1.15, abs(o.location.z - 1.30) / 1.15)
        o.hide_render = clear > (i * 0.618) % 1 * 0.98 and rim < 0.86


def shot_lost(s, t):
    """A knock, a wipe, and an eye opens."""
    s.only(s.cold, s.block, s.loaf, s.pip, s.bread)
    s.chill(9 + t, True)
    g = 44.2
    s.block.location = (COLD, 0.35, 0)
    clear = smooth(t, 0.25, 0.75)
    s.k.key.data.energy *= 1.5
    wake = track(t, (1.05, 1.0), (1.25, 0.45))
    iced(s, clear, t, lid=wake, lidr=track(t, (1.30, 1.0), (1.55, 0.25)), lookx=track(t, (1.5, 0), (1.8, -0.8), (2.6, 0.8), (3.0, 0)), browh=0.3 * smooth(t, 1.2, 1.6), open=0.36 * say(g + t, 'loaf'), teeth=1)
    s.bread.pose(**frozen(t, x=COLD - 1.55, y=-0.75, yaw=0.65, lookx=0.9, eye=1.14 + 0.10 * smooth(t, 1.3, 1.45)))
    s.bread.dress(0)

    def f(q):
        off = smooth(q, 0.85, 1.05)
        p = dict(x=COLD + 1.55, y=-0.85, yaw=-0.65, lookx=-0.8, lid=0.10 + blink(q, 1.2), eye=1 + 0.14 * smooth(q, 1.2, 1.35), browh=0.4 + 0.5 * smooth(q, 1.2, 1.35), browa=-0.7 * smooth(q, 1.2, 1.4), smile=-0.25, mw=0.12, open=0.16 * smooth(q, 1.3, 1.45), roll=shiver(q, 0.015), hr=(0.7, -0.6, -0.4))
        wipe = reach(p, (COLD + 0.15 + 0.45 * math.sin(q * 19), -0.36, 1.10 + 0.12 * math.cos(q * 19)))
        p['hl'] = tuple(lerp(a, b, off) for a, b in zip(wipe, (-0.70, -0.65, -0.25)))
        return p

    s.pip.act(f, t)
    d = track(t, (1.0, 0), (3.2, 1))
    return (COLD, -7.0 + 2.2 * d, 1.45 - 0.15 * d), (COLD, 0, 1.15), 41, 3.0, None


SHOTS = [
    ('spa', 0.0, 2.30, shot_spa),
    ('dude', 2.30, 6.40, shot_dude),
    ('later', 6.40, 10.40, shot_later),
    ('experienced', 10.40, 11.70, shot_experienced),
    ('oneday', 11.70, 13.50, shot_oneday),
    ('faster', 13.50, 15.80, shot_faster),
    ('loose', 15.80, 18.30, shot_loose),
    ('stiff', 18.30, 20.90, shot_stiff),
    ('posture', 20.90, 23.00, shot_posture),
    ('heat', 23.00, 25.80, shot_heat),
    ('twenty', 25.80, 29.80, shot_twenty),
    ('backin', 29.80, 31.60, shot_backin),
    ('rule', 31.60, 35.20, shot_rule),
    ('botox', 35.20, 38.00, shot_botox),
    ('frozen', 38.00, 39.90, shot_frozen),
    ('surprised', 39.90, 44.20, shot_surprised),
    ('lost', 44.20, 48.00, shot_lost),
]
END = 48.2
cut = Cut(say, start=0.35, beats={2.30: 0.15, 6.40: 0.05, 10.40: 0.05, 11.70: 0.45, 13.50: 0.15, 15.80: 0.0, 18.30: 0.05, 20.90: 0.15, 23.00: 0.45, 23.85: 0.0, 25.05: 0.85, 25.80: 0.60, 29.80: 0.0, 31.60: 0.30, 35.20: 0.10, 38.00: 0.45, 39.90: 0.25, 44.20: 0.35, 45.25: 1.0, 48.00: 1.1}, gaps=[
    0.0, 0.20, 0.10, 0.70, 0.25, 0.35, 0.05, 0.05, 0.02, 0.05, 0.15, -0.35, 0.10, 0.10, 0.10, 0.05, 0.05, 0.40, 0.05, 0.25, 0.25])
LINES, SHOTS, NOTES, END = cut.apply(LINES, SHOTS, NOTES, END)

BAND = dict(low='vibes', lead='glockenspiel', top='glockenspiel', bed='bowed vibes')  # spa music


def score(m, a):
    m = cut.mix(m)
    mu = lambda t, x, g=1.0, p=0.0: m.put('music', t, x, g, p)
    fx = lambda t, x, g=1.0, p=0.0: m.put('fx', t, x, g, p)
    walk = lambda t, notes, gap, g=0.22: [mu(t + i * gap, a.pizz(n), g, -0.2) for i, n in enumerate(notes) if n]
    # Spa music, played by a refrigerator
    mu(0.0, a.pad([57, 61, 64, 68], 2.4), 0.40)
    for i, n in enumerate((81, 85, 88, 85)):
        mu(0.2 + i * 0.5, a.celesta(n), 0.10, 0.4 * (-1) ** i)
    fx(2.30, a.whoosh(0.3, 300, 3400), 0.32, 0.5), fx(2.60, a.scrub(0.2), 0.24, 0.4), fx(3.45, a.pop(700), 0.14, -0.2)
    walk(2.6, (45, 52, 50, 52, 45, 52, 49, 52), 0.45)
    # One day
    fx(6.40, a.boing(150), 0.16), mu(6.45, a.pad([45, 48, 52], 3.6), 0.30), mu(7.0, a.pizz(33), 0.30), [fx(6.9 + 0.55 * i, a.clack(1, 700), 0.16) for i in range(3)]
    mu(10.45, a.pizz(57), 0.22), mu(11.4, a.pizz(51), 0.24)
    fx(11.80, a.thump(), 0.42), mu(11.80, a.pad([38, 44, 50], 1.4), 0.34), fx(11.95, a.squeak(600, 900, 0.2), 0.06)
    walk(13.6, (45, 52, 48, 52, 50, 57), 0.37, 0.24)
    # Inside him
    for i in range(10):
        mu(15.9 + i * 0.24, a.marimba((69, 73, 76, 74, 78, 73, 76, 81, 78, 76)[i]), 0.10, 0.4 * math.sin(i))
    fx(18.45, a.whoosh(0.9, 2400, 7000), 0.22), [fx(18.75 + 0.09 * i, a.clack(1, 1400 + 110 * i), 0.18, 0.5 * math.sin(i)) for i in range(8)]
    fx(19.45, a.thump(), 0.44), mu(19.45, a.pizz(33), 0.36)
    [fx(21.05 + 0.07 * i, a.clack(1, 1000 + 160 * i), 0.24) for i in range(4)], mu(22.4, a.pizz(45), 0.22)
    # Toast
    fx(23.25, a.whoosh(0.35, 200, 2400), 0.40), fx(23.87, a.clack(1, 800), 0.44), fx(23.95, a.thump(), 0.34)
    [fx(24.05 + 0.16 * i, a.tick(), 0.20) for i in range(6)], mu(24.0, a.pad([45, 52, 57], 1.1), 0.26)
    fx(25.05, a.bell(0.5), 0.26), fx(25.07, a.boing(260), 0.26), [mu(25.1 + 0.07 * i, a.celesta(n), 0.13) for i, n in enumerate((69, 73, 76, 81, 85, 88))]
    fx(26.0, a.thump(), 0.34), walk(26.05, (45, 57, 52, 57, 50, 57, 52, 57, 45, 57), 0.21, 0.28)
    fx(28.4, a.goo(0.9, 260, 110), 0.12), mu(28.3, a.pizz(44), 0.26), mu(29.0, a.pizz(41), 0.26)
    [fx(29.85 + 0.18 * i, a.clack(1, 900), 0.30) for i in range(8)], walk(29.85, (57, 60, 57, 60, 57, 60, 57, 60), 0.18, 0.26)
    walk(31.7, (45, 52, 57, 52, 50, 57, 45, 52, 57), 0.38), mu(32.1, a.celesta(81), 0.10), mu(33.7, a.celesta(88), 0.12)
    mu(35.3, a.pizz(45), 0.20), [mu(36.3 + 0.08 * i, a.celesta(n), 0.12) for i, n in enumerate((76, 80, 83, 88))]
    # Cold
    fx(38.0, a.whoosh(0.35, 1500, 8000), 0.30), fx(38.1, a.clack(1, 3000), 0.30), mu(38.05, a.pad([64, 71, 76], 2.0), 0.20)
    walk(40.0, (45, 0, 52, 0, 45, 0, 51, 0), 0.42, 0.20), [fx(41.9 + 0.12 * i, a.squeak(1200, 1300, 0.07), 0.03) for i in range(8)]
    [fx(44.45 + 0.11 * i, a.scrub(0.09), 0.18) for i in range(5)], mu(45.1, a.pad([33, 39, 45], 3.0), 0.40), fx(45.3, a.clack(1, 2600), 0.22), fx(45.55, a.clack(1, 2200), 0.22)
    mu(47.2, a.pizz(33), 0.36), fx(47.2, a.thump(), 0.46)
