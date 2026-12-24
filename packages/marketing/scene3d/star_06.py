"""Star 6: The Avocado. Ten good minutes, and a clingy one.

What is claimed, and where it comes from, is in facts/pip-st6-avocado.md.
"""
import math
import random

import bpy

from kit import TAU, Cut, Mouths, Tube, ball, box, clamp, empty, hop, lathe, lerp, link, mat, settle, show, smooth, track, tube, _dress
from cast import S, Egg, reach
from cold import COLD, ColdStage
from episode_01 import blink, shiver
from fruit import Avocado

FPS = 24
TITLE = 'The Avocado'

LINES = [
    (0.30, 'Ready?'),
    (0.90, 'Not yet.'),
    (2.10, 'Ready?'),
    (2.70, 'Not yet.'),
    (3.80, 'NOW?'),
    (4.60, '...Now.'),
    (6.20, "I'll get a spoon!"),
    (8.00, 'Too late.'),
    (9.90, "I was gone for ONE SECOND!"),
    (12.00, "It's fine! I kept the pit."),
    (14.20, 'She keeps me green.'),
    (16.00, 'He tells everybody that.'),
    (18.20, "You're brown."),
    (19.40, "Not where she's TOUCHING!"),
    (21.80, "It's the AIR! Air turns you brown."),
    (24.40, 'She only covers one spot.'),
    (26.80, "So I'll just... hold my breath."),
    (30.40, 'Wrap him tight. Right against the green!'),
    (33.60, 'Then in the fridge. Goodbye!'),
    (36.00, 'This is the closest anyone has ever held me.'),
    (39.40, 'I need some space.'),
    (42.60, 'Is that... a LEAF?'),
    (45.20, 'I look amazing.'),
]
SPEAKERS = {**{i: 'avo' for i in (1, 3, 5, 7, 9, 10, 13, 16, 19, 21)}, **{i: 'pit' for i in (11, 20, 22)}}
say = Mouths('star_06', LINES, SPEAKERS)
PUNCH = {'ready', 'yet', 'now', 'spoon', 'late', 'second', 'pit', 'green', 'everybody', 'brown', 'touching', 'air', 'one', 'spot', 'breath', 'tight', 'fridge', 'held', 'space', 'leaf', 'amazing'}
NOTES = [(30.4, 35.6, [(30.4, 'Plastic wrap, pressed on the flesh'), (33.6, 'Then the fridge. It slows the browning')]), (41.4, 44.4, [(41.4, 'A few weeks later')])]

X = -1.6
FRESH, STALE = (0.62, 0.70, 0.17), (0.17, 0.095, 0.045)
K = S * 1.10
SEAT = -0.95  # where the pit sits, on his own scale


def half(z):
    """Half the width of half an avocado."""
    if z < -0.55:
        return 0.98 * math.sqrt(max(0.0, 1 - ((z + 0.80) / 0.98) ** 2)) if z > -1.78 else 0.0
    r = lerp(0.95, 0.56, smooth(z, -0.55, 0.45))
    return r * (math.sqrt(max(0.0, 1 - ((z - 0.45) / 0.50) ** 2)) if z > 0.45 else 1)


def dish(k, m, parent, front, back, n=60):
    """Flat in front, round behind, like something cut in two."""
    zs = [-1.77 + (0.945 + 1.77) * (0.5 - 0.5 * math.cos(math.pi * j / n)) for j in range(n + 1)]
    ring = [(half(z), z) for z in zs] + [(-half(z), z) for z in reversed(zs)]
    c, vs, fs = len(ring), [], []
    cx, cz = 0.0, -0.45
    steps = [(front, k * 0.985)] + [(front + 0.03, k)] + [(lerp(front + 0.03, back, math.sin(a)), k * math.cos(a)) for a in [math.pi / 2 * i / 9 for i in range(1, 9)]]
    for y, q in steps:
        vs += [(cx + x * q, y, cz + (z - cz) * q) for x, z in ring]
    for r in range(len(steps) - 1):
        fs += [(r * c + i, r * c + (i + 1) % c, (r + 1) * c + (i + 1) % c, (r + 1) * c + i) for i in range(c)]
    fs += [tuple(range(c)), tuple(reversed(range((len(steps) - 1) * c, len(steps) * c)))]
    me = bpy.data.meshes.new('dish')
    me.from_pydata(vs, [], fs)
    return _dress(link(bpy.data.objects.new('dish', me), parent), m, False, None)


class Half(Egg):
    """In a relationship."""

    radius = staticmethod(lambda z: 0.72)

    def skin(self, x, z, lift=0.0):
        return (x, -0.225 - lift, z)

    def _shell(self, shell):
        self.flesh = shell
        dish(1.0, mat('half skin', (0.05, 0.045, 0.030), 0.45, coat=0.3, bump=(17, 0.55)), self.mid, -0.17, 0.62)
        dish(0.955, mat('half edge', (0.30, 0.46, 0.06), 0.4, sss=0.3), self.mid, -0.195, 0.2)
        dish(0.885, shell, self.mid, -0.215, 0.1)
        self.spot = lathe([(0, 0.0), (0.30, 0.02), (0.43, 0.0)], mat('kept green', (0.70, 0.78, 0.16), 0.35, sss=0.3), self.mid, (0, -0.222, SEAT))
        self.spot.rotation_euler = (math.pi / 2, 0, 0)

    def __init__(self, name, shell, **more):
        super().__init__(name, shell, **more)
        self.mid.location.z = 1.62
        self.root.scale = (K, K, K)
        film = mat('film', (0.92, 0.97, 1.0), 0.06, coat=1, alpha=0.05)
        g = self.film = empty('film', self.mid)
        dish(1.05, film, g, -0.27, 0.70)
        crease = mat('film crease', (1, 1, 1), 0.1, coat=1, alpha=0.40)
        rnd = random.Random(8)
        for i in range(15):
            a = TAU * i / 15 + rnd.uniform(-0.1, 0.1)
            r = rnd.uniform(0.50, 0.62)
            ex, ez = math.cos(a), math.sin(a)
            tube([(0.95 * ex, -0.262, -0.45 + 1.25 * ez), (r * 1.25 * ex + 0.03, -0.285, -0.45 + r * 1.65 * ez)], 0.014, crease, g, [1.3, 0.2])

    def brown(self, u, wrapped=False, spot=False):
        self.flesh.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = tuple(lerp(a, b, u) for a, b in zip(FRESH, STALE)) + (1,)
        show(self.film, wrapped and not self.hidden)
        show(self.spot, spot and not self.hidden)


class Stage(ColdStage):
    def __init__(self):
        super().__init__()
        self.avo = Avocado('Avo', mat('avo', (0.10, 0.17, 0.05), 0.42, coat=0.35, bump=(17, 0.55)), blush=(0.42, 0.55, 0.12), limbs=True)
        self.avo.root.scale = (S * 1.08,) * 3
        self.half = Half('Half', mat('flesh', FRESH, 0.38, sss=0.3, coat=0.25, bump=(6, 0.12)), blush=(0.85, 0.45, 0.10), limbs=True)
        self.pit = Egg('Pit', mat('pit', (0.36, 0.15, 0.055), 0.28, coat=0.6, bump=(5, 0.2), vary=(3, (0.26, 0.09, 0.03), 0.3, (1, 1, 3))), blush=(0.75, 0.25, 0.12))
        self.eggs += [self.avo, self.half, self.pit]
        self.pit_k = K * 0.44 / 0.80
        self._spoon(), self._glass(), self._roll()

    def _spoon(self):
        g = self.spoon = empty('spoon')
        g.scale = (0.78, 0.78, 0.78)
        steel = mat('spoon steel', (0.80, 0.80, 0.78), 0.12, metal=1)
        ball((0, 0, 0.95), (0.23, 0.07, 0.32), steel, g, 32)
        tube([(0, 0, 0.66), (0, 0.02, 0.2), (0, 0, -0.75)], 0.045, steel, g, [0.8, 0.8, 1.5])

    def _glass(self):
        """Her new place."""
        g = self.glass = empty('glass', None, (X, 0, 0))
        clear = mat('tumbler', (0.75, 0.92, 0.96), 0.04, coat=1, alpha=0.08)
        lathe([(0, 0), (0.55, 0), (0.60, 0.05), (0.70, 1.30), (0.67, 1.32), (0.57, 0.10), (0, 0.10)], clear, g)
        lathe([(0, 0.11), (0.56, 0.11), (0.655, 1.14), (0, 1.14)], mat('glass water', (0.45, 0.76, 0.90), 0.03, coat=1, alpha=0.12), g)
        wood = mat('toothpick', (0.72, 0.50, 0.26), 0.7)
        for a in (0.15, 2.2, 4.1):
            tube([(0.30 * math.cos(a), 0.30 * math.sin(a), 1.42), (0.86 * math.cos(a), 0.86 * math.sin(a), 1.345)], 0.022, wood, g)
        root = mat('root', (0.90, 0.84, 0.66), 0.5, sss=0.2)
        self.roots = [(i, Tube(6, 0.024, root, g, [1.2, 1, 0.9, 0.8, 0.6, 0.3])) for i in range(5)]
        green = mat('shoot', (0.16, 0.40, 0.06), 0.4, sss=0.3)
        self.stem = Tube(5, 0.05, green, g, [1.2, 1, 0.9, 0.8, 0.6])
        self.leaves = []
        leaf = mat('avocado leaf', (0.10, 0.38, 0.06), 0.35, sss=0.25, coat=0.3)
        for i in range(6):
            l = empty('leaf', g)
            o = ball((0.30, 0, 0), (0.32, 0.13, 0.025), leaf, l, 24)
            for v in o.data.vertices:
                v.co.y *= 1 - 0.45 * max(0, v.co.x)
                v.co.z += 0.9 * v.co.y * v.co.y * 4 - 2.2 * v.co.x * v.co.x
            self.leaves.append(l)

    def grow(self, u, t=0.0):
        """From a pit to a plant."""
        r = smooth(u, 0.0, 0.5)
        for i, tb in self.roots:
            a = i * 1.26 + 0.4
            tb.set([(0.05 * math.cos(a) + r * 0.05 * j * math.cos(a + 0.8 * math.sin(j)), 0.05 * math.sin(a) + r * 0.04 * j * math.sin(a), 1.02 - r * 0.155 * j * (0.75 + 0.25 * math.sin(i * 2))) for j in range(6)])
            tb.o.hide_render = r < 0.05 or self.glass_off
        h = 1.15 * smooth(u, 0.35, 1.0)
        sway_ = 0.05 * math.sin(t * 1.7) * h
        pts = [(sway_ * (j / 4) ** 2 + 0.03 * math.sin(j), 0.05, 1.98 + h * j / 4) for j in range(5)]
        self.stem.set(pts)
        self.stem.o.hide_render = h < 0.03 or self.glass_off
        for i, l in enumerate(self.leaves):
            at = 0.45 + 0.09 * i
            k = track(u, (at, 0), (min(1.0, at + 0.12), 1, 'back')) * (0.8 + 0.10 * (i % 3))
            f = (0.55, 0.62, 0.78, 0.84, 0.98, 1.0)[i]
            j = min(3, int(f * 4))
            base = tuple(lerp(p, q, f * 4 - j) for p, q in zip(pts[j], pts[j + 1]))
            l.location = base
            l.scale = (k + 0.001,) * 3
            l.rotation_euler = (0.2, -0.35 - 0.12 * i + 0.05 * math.sin(t * 2 + i), i * 2.55 + 0.4)
            show(l, k > 0.02 and not self.glass_off)

    def _roll(self):
        g = self.roll = empty('roll')
        lathe([(0.17, -0.85), (0.17, 0.85), (0.11, 0.85), (0.11, -0.85)], mat('film roll', (0.86, 0.93, 0.96), 0.15, coat=1), g).rotation_euler = (0, math.pi / 2, 0)
        self.sheet = box((0, 0, 0), (1.5, 0.012, 1.0), mat('film', (0, 0, 0)), 0, None)

    def only(self, *things):
        super().only(*things)
        self.glass_off = self.glass not in things
        for g in (self.spoon, self.glass, self.roll):
            show(g, g in things)
        show(self.sheet, self.sheet in things)
        self.grow(0)
        for tb in getattr(self, 'gusts', []):
            tb.o.hide_render = True
        self.k.light('day', centre=(X, 0))
        self.half.brown(0)
        self.avo.ripe(0.55)
        show(self.avo.years, False)
        self.pit.root.scale = (self.pit_k,) * 3

    def nest(self, h, **p):
        """Put her where she belongs, given how he is standing."""
        q = h.get('sq', 0)
        z = (0.34 + (1.62 + SEAT) * (1 + q)) * K
        roll = h.get('roll', 0)
        base = (h['x'] + math.sin(roll) * (z - 0.34 * K), h.get('y', 0) - 0.27 * K, h.get('z', 0) + z - 1.0 * self.pit_k)
        self.pit.pose(**{**dict(x=base[0], y=base[1], z=base[2], roll=roll, seated=True, lid=0.38, browa=0.0, browh=0.0, smile=0.0, mw=0.13), **p})


HUG = dict(hl=(-0.52, -0.46, SEAT + 0.12), hr=(0.52, -0.46, SEAT + 0.02))


def cling(t, **p):
    return {**dict(x=X, y=-0.1, lid=0.24, browa=-0.5, browh=0.3, smile=0.5, mw=0.15, teeth=1), **HUG, **p}


# ── 1. Ten good minutes ───────────────────────────────────────────────────
DAYS = (1.80, 3.50)  # the light goes round between these


def shot_yet(s, t):
    """Three days, one question."""
    s.only(s.avo, s.pip)
    day = 0 if t < DAYS[0] else 1 if t < DAYS[1] else 2
    near = min(abs(t - d) for d in DAYS)
    s.k.light('day', to='night', u=1 - smooth(near, 0.0, 0.16), centre=(X, 0))
    s.avo.ripe((0.0, 0.25, 0.55)[day])
    now = smooth(t, 4.35, 4.6)
    poke = (0.22, 2.02, 3.72)
    sq = sum(max(0, 1 - abs(t - a) / 0.09) for a in poke)
    s.avo.pose(x=X + 0.52, y=-0.2, sq=-0.02 * sq, roll=0.03 * sq, lid=(0.55, 0.50, lerp(0.50, 0.36, now))[day] + 0.4 * blink(t, 1.3, 3.1), lookx=lerp(-0.75, -0.2, now), browa=0.35 - 0.35 * now, browr=lerp(0.35, 0.95, now), smile=lerp(-0.25, 0.8, now), mw=0.13 + 0.04 * now, mx=0.03 * now, open=0.34 * say(t, 'avo'), hl=(-0.50, -0.78, -0.35), hr=(0.50, -0.78, -0.41))
    eager = (0.0, 0.5, 1.0)[day]

    def f(q):
        k = sum(max(0, 1 - abs(q - a) / 0.09) for a in poke)
        p = dict(x=X - 0.72, y=-0.55, yaw=0.50, roll=0.10 + 0.05 * eager, lookx=0.85, lid=0.14 - 0.1 * eager + blink(q, 1.2, 2.9), eye=1 + 0.12 * eager, pupil=1 + 0.25 * smooth(q, 4.6, 4.8), browh=0.3 + 0.5 * eager, browa=-0.3 * eager, smile=0.2 + 0.6 * smooth(q, 4.7, 5.0), mw=0.15, open=0.44 * say(q), teeth=1, sq=0.03 * eager * math.sin(q * 16), hl=(-0.75, -0.55, -0.3 + 0.3 * eager))
        p['hr'] = reach(p, (X + 0.10 - 0.16 * (1 - k), -0.70, 1.10))
        return p

    s.pip.act(f, t)
    d = smooth(t, 4.4, 5.4)
    return (X + 0.10 * d, -6.2 + 1.1 * d, 1.45), (X + 0.10 * d, 0, 1.18), 41, 2.8, None


GO, BACK = 0.55, 1.45


def shot_spoon(s, t):
    s.only(s.avo, s.pip, s.spoon)
    g = 6.0
    gone = smooth(t, GO + 0.1, GO + 0.75)
    s.avo.ripe(lerp(0.55, 1.0, gone))
    s.avo.pose(x=X + 0.52, y=-0.2, sq=-0.10 * gone, pitch=0.10 * gone, lid=lerp(0.36, 0.56, gone), lookx=lerp(-0.3, -0.7, smooth(t, BACK, BACK + 0.2)), browa=-0.5 * gone, browr=lerp(0.9, -0.5, gone), browh=-0.1 * gone, smile=lerp(0.8, -0.7, gone), mw=0.14, open=0.28 * say(g + t, 'avo'), hl=(-0.62, -0.55, lerp(-0.35, -0.55, gone)), hr=(0.62, -0.55, lerp(-0.41, -0.58, gone)))
    x = lambda q: X - 0.72 - 2.6 * smooth(q, GO, GO + 0.28) * (1 - smooth(q, BACK - 0.25, BACK))
    run = lambda q: math.sin(q * 30) * (GO < q < BACK)

    def f(q):
        back = q > (GO + BACK) / 2
        shock = smooth(q, BACK + 0.15, BACK + 0.35)
        return dict(x=x(q), y=-0.60, yaw=(-1.0 if GO < q <= (GO + BACK) / 2 else 0.45), roll=settle(q, BACK, 0.16, 12, 6) * (q > BACK), lookx=0.85 if back or q < GO else -0.5, lid=0.04, eye=1.08 + 0.10 * shock, browh=0.7, browa=-0.7 * shock, smile=lerp(1.0, -0.5, shock), mw=0.17, open=max(0.50 * say(g + q), 0.20 * shock), teeth=1, hl=(-0.75, -0.5, 0.3), hr=(0.78, -0.62, lerp(0.25, -0.15, shock)), fl=(0, 0.25 * run(q), 0.10 * max(0, run(q))), fr=(0, -0.25 * run(q), 0.10 * max(0, -run(q))))

    s.pip.act(f, t)
    show(s.spoon, t > (GO + BACK) / 2)
    drop = smooth(t, BACK + 0.15, BACK + 0.35)
    s.spoon.location = (x(t) + 0.55, -1.02, lerp(1.35, 1.02, drop))
    s.spoon.rotation_euler = (0.1, lerp(0.2, 0.9, drop), 0)
    return (X + 0.02, -6.0, 1.40), (X + 0.02, 0, 1.15), 41, 2.8, None


def shot_second(s, t):
    s.only(s.pip, s.spoon)
    p = dict(x=X, y=-0.6, lid=0.03, eye=1.14, browh=0.9, browa=-0.7, smile=-0.6, mw=0.20, open=0.58 * say(9.7 + t), teeth=1, roll=0.05 * math.sin(t * 26), hl=(-0.72, -0.68, 0.25), hr=(0.72, -0.72, 0.30))
    s.pip.act(lambda q: {**p, 'open': 0.58 * say(9.7 + q), 'roll': 0.05 * math.sin(q * 26)}, t)
    s.spoon.location, s.spoon.rotation_euler = (X + 0.52, -1.05, 1.10 + 0.04 * math.sin(t * 26)), (0.1, 0.15, 0)
    return (X, lerp(-4.7, -4.1, track(t, (0.0, 0), (0.14, 1, 'back'))), 1.25), (X, 0, 1.12), 41, 2.2, None


# ── 2. The two of them ────────────────────────────────────────────────────
def shot_couple(s, t):
    """He has cut himself in half and kept her. She would like a word."""
    g = 11.8
    s.only(s.half, s.pit)
    s.half.brown(0.35 + 0.15 * smooth(t, 0, 5))
    h = cling(t, roll=0.05 * math.sin(t * 1.8), lid=track(t, (2.2, 0.20), (2.6, 0.72), (4.0, 0.72), (4.3, 0.3)), open=0.36 * say(g + t, 'avo'), looky=-0.3 * smooth(t, 2.0, 2.3), pitch=0.0)
    s.half.pose(**h)
    s.nest(h, lid=0.46 + 0.5 * blink(t, 1.1, 3.4), lookx=track(t, (1.4, 0), (1.55, 0.8), (3.4, 0.8), (3.6, 0)), looky=track(t, (1.4, 0), (1.55, 0.7), (3.4, 0.7), (3.6, 0)), browr=0.6, open=0.34 * say(g + t, 'pit'), smile=-0.05)
    d = track(t, (3.7, 0), (4.3, 1))
    return (X, -5.6 + 2.0 * d, 1.45 - 0.55 * d), (X, 0, 1.28 - 0.50 * d), 41, 2.6, None


def shot_brown(s, t):
    s.only(s.half, s.pit, s.pip)
    g = 18.0
    s.half.brown(0.62)
    lift = track(t, (1.55, 0), (1.80, 1, 'back'))
    s.half.brown(0.62, spot=lift > 0.05)
    h = cling(t, x=X + 0.55, lid=0.06, eye=1.08, browa=-0.8, browh=0.7, smile=-0.4, lookx=-0.6, open=0.50 * say(g + t, 'avo'), roll=0.03 * math.sin(t * 20) * smooth(t, 1.2, 1.4))
    if lift > 0.05:
        h.update(hl=(-0.75, -0.62, lerp(SEAT, -0.05, lift)), hr=(0.75, -0.62, lerp(SEAT, -0.05, lift)))
    s.half.pose(**h)
    s.nest(h, lookx=-0.5, lid=0.42)
    if lift > 0.05:
        s.pit.root.location.z += 0.95 * lift
        s.pit.root.location.y -= 0.22 * lift
        s.pit.root.location.x -= 0.0
    s.pip.act(lambda q: dict(x=X - 1.0, y=-0.6, yaw=0.50, lookx=0.85, looky=track(q, (1.7, 0.0), (1.9, -0.3), (2.6, -0.3)), lid=0.36 + 0.4 * blink(q, 1.1) - 0.2 * smooth(q, 1.7, 1.9), browa=0.3 - 0.4 * smooth(q, 1.7, 1.9), browr=0.7, browh=0.1 + 0.4 * smooth(q, 1.7, 1.9), smile=-0.15, mw=0.14, open=0.36 * say(g + q), teeth=1, hl=(-0.32, -0.90, -0.30), hr=(0.32, -0.90, -0.24)), t)
    return (X - 0.05, -6.6, 1.55), (X - 0.05, 0, 1.25), 41, 3.0, None


def shot_air(s, t):
    """What is doing it."""
    s.only(s.half, s.pip, s.pit)
    g = 21.6
    s.half.brown(0.62 + 0.25 * smooth(t, 0.2, 4.5), spot=True)
    s.half.pose(**cling(t, x=X + 0.52, lid=0.10 + blink(t, 1.9), browa=-0.7, browh=0.7, smile=-0.5, looky=track(t, (0.3, 0), (0.6, 0.6), (2.4, 0.6), (2.6, -0.6)), lookx=0.6 * math.sin(t * 5) * (t < 2.4), hl=(-0.78, -0.45, -0.35), hr=(0.78, -0.45, -0.35)))
    s.pit.pose(x=X + 1.28, y=-1.0, z=0, seated=True, lid=0.5, lookx=-0.6, looky=0.5, smile=0.1)

    def f(q):
        two = smooth(q, 2.3, 2.5)
        p = dict(x=X - 0.95, y=-0.75, yaw=track(q, (0.8, 0.0), (1.0, 0.1), (2.2, 0.1), (2.4, 0.55)), lookx=track(q, (2.1, 0), (2.3, 0.85)), looky=-0.4 * two, lid=0.08 + blink(q, 1.4), browa=0.3, browh=0.5, smile=0.1, mw=0.18, open=0.50 * say(g + q), teeth=1, hl=lerp3((-0.95, -0.45, 0.45 + 0.35 * math.sin(q * 9)), (-0.7, -0.55, -0.3), two))
        p['hr'] = lerp3((0.95, -0.45, 0.45 - 0.35 * math.sin(q * 9)), reach(p, (X + 0.10, -0.80, 0.92)), two)
        return p

    s.pip.act(f, t)
    wind(s, t)
    return (X - 0.08, -6.6 + 0.3 * smooth(t, 2.0, 4.5), 1.50), (X - 0.08, 0, 1.20), 41, 3.0, None


def lerp3(a, b, u):
    return tuple(lerp(p, q, u) for p, q in zip(a, b))


def wind(s, t):
    """Air has to be seen to be accused."""
    if not hasattr(s, 'gusts'):
        m = mat('gust', (0.92, 0.97, 1.0), 0.6, alpha=0.45, emit=0.25)
        s.gusts = [Tube(9, 0.022, m, None, [0.1, 0.5, 0.9, 1, 1, 1, 0.9, 0.5, 0.1]) for _ in range(7)]
    for i, tb in enumerate(s.gusts):
        q = (t * 0.75 + i * 0.37) % 1.6
        x0 = X - 2.6 + 3.4 * q
        z0, y0 = 0.55 + 0.29 * i, -0.75 - 0.10 * (i % 3)
        tb.set([(x0 + 0.13 * j, y0, z0 + 0.09 * math.sin(j * 0.8 + t * 6 + i)) for j in range(9)])
        tb.o.hide_render = not 0 < q < 1.45


def shot_breath(s, t):
    s.only(s.half)
    g = 26.6
    puff = smooth(t, 1.9, 2.1) * (1 - smooth(t, 3.25, 3.35))
    out = smooth(t, 3.25, 3.35)
    s.half.brown(0.87, spot=True)
    s.half.pose(**cling(t, lid=lerp(0.26, 0.02, puff), eye=1 + 0.16 * puff, pupil=1 - 0.2 * puff, browh=0.2 + 0.7 * puff, browa=-0.3, smile=lerp(0.4, -0.15, puff), mw=lerp(0.15, 0.06, puff), open=max(0.34 * say(g + t, 'avo'), 0.5 * out), sq=0.03 * puff + 0.02 * puff * math.sin(t * 34), roll=0.02 * math.sin(t * 34) * puff, hl=(-0.62, -0.50, -0.45), hr=(0.62, -0.50, -0.45)))
    return (X, -4.9 + 0.5 * smooth(t, 1.7, 2.6), 1.50), (X, 0, 1.36), 41, 2.4, None


def shot_wrap(s, t):
    """Round and round and pulled tight."""
    s.only(s.half, s.pip, s.roll)
    g = 30.2
    whirl = TAU * 2 * smooth(t, 0.35, 1.75)
    done = t > 1.75
    s.half.brown(0.60, wrapped=t > 0.9)
    tight = settle(t, 1.80, -0.06, 18, 7) if t > 1.80 else 0
    s.half.pose(**cling(t, x=X + 0.42, yaw=whirl % TAU, sq=tight, lid=0.05 if not done else 0.30, eye=1.1 if not done else 1.0, browh=0.7, browa=-0.4, smile=-0.2 if not done else 0.2, mw=0.12, open=0.2 * (not done), hl=(-0.70, -0.30, -0.65), hr=(0.70, -0.30, -0.65), roll=0.08 * math.sin(t * 9) * (0.3 < t < 1.8)))
    a = whirl * 1.0
    s.roll.location = (X + 0.42 - 1.0 * math.cos(a) * (1 - smooth(t, 1.8, 2.1)), -0.1 - 1.05 * abs(math.cos(a / 2)), 1.05 + 0.15 * math.sin(a))
    s.roll.rotation_euler = (0, math.pi / 2, 0)
    show(s.roll, t < 1.85)

    def f(q):
        shove = track(q, (2.55, 0), (2.85, 1), (3.3, 1.6))
        p = dict(x=X - 0.92 + 0.35 * shove, y=-0.75, yaw=0.55, roll=0.05 * math.sin(q * 14) * (q < 1.8) + 0.16 * shove, z=0.05 * abs(math.sin(q * 14)) * (q < 1.8), lookx=0.8, lid=0.12 + blink(q, 2.1), browa=0.6, browh=0.2, smile=0.3, mw=0.18, open=0.48 * say(g + q), teeth=1, hl=(-0.65, -0.65, 0.25 * math.sin(q * 14)))
        p['hr'] = reach(p, (X + 0.05 + 0.4 * shove, -0.75, 1.05))
        return p

    s.pip.act(f, t)
    if t > 2.55:
        k = track(t, (2.55, 0), (2.85, 1), (3.3, 1.6))
        s.half.root.location.x += 0.42 * k
        s.half.root.rotation_euler = (0, 0.10 * k, 0)
    return (X + 0.12, -6.8, 1.50), (X + 0.12, 0, 1.22), 41, 3.0, None


# ── 3. Space ──────────────────────────────────────────────────────────────
def shot_held(s, t):
    s.only(s.cold, s.half)
    s.chill(t)
    s.half.brown(0.60, wrapped=True)
    s.half.pose(**cling(t, x=COLD, y=-0.3, z=0.0, lid=track(t, (0.3, 0.2), (0.9, 0.62)), browa=-0.6, browh=0.4, smile=0.75, mw=0.15, open=0.26 * say(35.8 + t, 'avo'), hl=(-0.45, -0.42, -0.62), hr=(0.45, -0.42, -0.72), roll=0.03 * math.sin(t * 1.6)))
    return (COLD, -5.4 + 0.8 * smooth(t, 0, 3), 1.45), (COLD, 0, 1.25), 41, 2.4, None


def shot_space(s, t):
    """She was always the strong one."""
    s.only(s.pit, s.glass)
    s.pit.root.scale = (0.50,) * 3
    jump = 1.55
    u = clamp((t - jump) / 0.5)
    inn = u >= 1
    up = hop(t, jump, jump + 0.5, 1.05)
    x = lerp(X - 0.98, X + 0.30, smooth(u, 0, 1))
    s.glass.location = (X + 0.30, -0.1, 0)
    z = lerp(0, 0.98, u) + up + (settle(t, jump + 0.5, 0.05, 11, 4) if inn else 0)
    s.pit.pose(x=x, y=-0.42 + 0.32 * u, z=z, seated=True, yaw=lerp(0.0, 0.0, u), lid=0.40 + 0.5 * blink(t, 0.3, 2.6), browa=0.1, browr=0.5, browh=0.1 + 0.4 * inn, lookx=track(t, (0.9, 0), (1.05, 0.8), (2.2, 0.8), (2.3, 0)), looky=0.4 * (1 - inn) * smooth(t, 0.9, 1.05), smile=lerp(-0.1, 0.7, inn), mw=0.13, open=0.34 * say(39.2 + t, 'pit'), sq=-0.16 * smooth(t, jump - 0.2, jump - 0.05) * (t < jump) + 0.10 * (0 < u < 1))
    return (X, -5.8 + 0.4 * smooth(t, 0, 2), 1.35), (X, 0, 1.12), 41, 2.8, None


def shot_leaf(s, t):
    """Weeks of light in two seconds, and somebody watching it through film."""
    g = 41.6
    s.only(s.glass, s.pit, s.half)
    u = smooth(t, 0.0, 2.2)
    days = 0.5 - 0.5 * math.cos(TAU * 4 * u) if t < 2.2 else 0
    s.k.light('day', to='night', u=0.8 * days, centre=(X, 0))
    s.pit.root.scale = (0.50,) * 3
    s.glass.location = (X + 0.45, -0.3, 0)
    s.grow(u, t)
    s.pit.pose(x=X + 0.45, y=-0.3, z=0.98, seated=True, lid=track(t, (0, 0.9), (1.8, 0.9), (2.2, 0.36)) + 0.5 * blink(t, 3.6), browr=0.8, browa=0.0, browh=0.3, smile=0.7, mw=0.15, mx=0.02, lookx=track(t, (2.6, 0), (2.8, -0.8), (3.5, -0.8), (3.7, 0)), open=0.34 * say(g + t, 'pit'))
    s.half.brown(lerp(0.60, 0.92, u), wrapped=True)
    pop = track(t, (2.1, 0), (2.35, 1, 'back'))
    s.half.pose(**cling(t, x=X - 0.95 - 1.5 * (1 - pop), y=0.35, lid=0.03, eye=1.16, pupil=0.85, lookx=0.85, looky=0.5, browh=1.0, browa=-0.8, smile=-0.5, mw=0.15, open=0.40 * say(g + t, 'avo'), roll=0.10 * pop, hl=(-0.40, -0.45, -0.55), hr=(0.40, -0.45, -0.62)))
    d = smooth(t, 3.4, 4.6)
    return (X + 0.02 + 0.30 * d, -7.4 + 1.6 * d, 1.95 + 0.05 * d), (X + 0.02 + 0.36 * d, 0, 1.60 + 0.10 * d), 41, 3.2, None


SHOTS = [
    ('yet', 0.0, 6.00, shot_yet),
    ('spoon', 6.00, 9.70, shot_spoon),
    ('second', 9.70, 11.80, shot_second),
    ('couple', 11.80, 18.00, shot_couple),
    ('brown', 18.00, 21.60, shot_brown),
    ('air', 21.60, 26.60, shot_air),
    ('breath', 26.60, 30.20, shot_breath),
    ('wrap', 30.20, 35.80, shot_wrap),
    ('held', 35.80, 39.20, shot_held),
    ('space', 39.20, 41.60, shot_space),
    ('leaf', 41.60, 47.00, shot_leaf),
]
END = 47.2
cut = Cut(say, start=0.25, beats={1.80: 0.10, 3.50: 0.10, 6.00: 0.35, 9.70: 0.40, 11.80: 0.10, 18.00: 0.25, 21.60: 0.20, 26.60: 0.10, 30.20: 0.15, 35.80: 0.10, 39.20: 0.45, 41.60: 1.35, 47.00: 1.2}, gaps=[
    0.0, 0.05, 0.40, -0.05, 0.40, 0.30, 0.45, 0.85, 0.50, 0.20, 0.35, 0.30, 0.40, -0.05, 0.25, 0.15, 0.20, 1.55, 0.10, 0.25, 0.60, 3.55, 0.75])
LINES, SHOTS, NOTES, END = cut.apply(LINES, SHOTS, NOTES, END)

BAND = dict(low='marimba', lead='tenor recorder', top='glockenspiel', bed='bowed vibes')  # a love song, one-sided


def score(m, a):
    m = cut.mix(m)
    mu = lambda t, x, g=1.0, p=0.0: m.put('music', t, x, g, p)
    fx = lambda t, x, g=1.0, p=0.0: m.put('fx', t, x, g, p)
    walk = lambda t, notes, gap, g=0.22: [mu(t + i * gap, a.pizz(n), g, -0.2) for i, n in enumerate(notes) if n]
    # A tango, because he is that kind of fruit
    tango = lambda t, root=45, n=2, g=0.20: [(mu(t + b * 1.44, a.pizz(root - 12), g * 1.3), mu(t + b * 1.44 + 0.54, a.pizz(root), g), mu(t + b * 1.44 + 0.72, a.pizz(root + 7), g), mu(t + b * 1.44 + 1.08, a.pizz(root + 3), g)) for b in range(n)]
    [fx(p, a.squeak(420, 380, 0.10), 0.08, 0.3) for p in (0.22, 2.02, 3.72)], [fx(d - 0.05, a.whoosh(0.3, 300, 2400), 0.24) for d in DAYS]
    [mu(b, a.pizz(n), 0.22) for b, n in ((0.25, 45), (0.95, 52), (2.05, 47), (2.75, 54), (3.75, 49))], mu(4.55, a.pad([57, 60, 64, 67], 1.6), 0.36), [mu(4.6 + 0.09 * i, a.celesta(n), 0.12) for i, n in enumerate((72, 76, 79, 84))]
    fx(6.55, a.whoosh(0.3, 300, 4000), 0.34, -0.5), fx(7.2, a.whoosh(0.3, 300, 4000), 0.30, -0.5), fx(7.46, a.scrub(0.2), 0.24), fx(7.0, a.goo(0.6, 240, 90), 0.16, 0.3), mu(7.95, a.pizz(33), 0.34), mu(8.4, a.pizz(32), 0.28)
    fx(9.75, a.thump(), 0.32), walk(9.8, (57, 63, 57, 63, 57, 63, 57, 64), 0.19, 0.24)
    tango(11.9, 45, 4), mu(12.0, a.pad([57, 60, 64], 3.4), 0.18), mu(16.1, a.celesta(64), 0.12)
    mu(18.1, a.pizz(45), 0.22), fx(19.55, a.plop(), 0.34, 0.3), walk(19.6, (57, 60, 63, 60, 57, 60, 63), 0.24)
    [fx(21.7 + 0.7 * i, a.whoosh(0.7, 500, 1800), 0.16, 0.6 * math.sin(i * 2)) for i in range(6)], walk(21.8, (45, 0, 52, 0, 50, 0, 57, 0, 45, 0, 52), 0.36)
    tango(26.7, 45, 1, 0.16), fx(28.45, a.whoosh(0.25, 800, 3000), 0.26), [fx(28.8 + 0.12 * i, a.squeak(500 + 30 * i, 520 + 30 * i, 0.08), 0.03) for i in range(9)], fx(29.85, a.goo(0.4, 500, 120), 0.24)
    fx(30.55, a.whoosh(0.6, 600, 5000), 0.26), fx(31.25, a.whoosh(0.6, 600, 5000), 0.26), fx(32.0, a.squeak(900, 1700, 0.2), 0.08), walk(30.4, (57, 60, 64, 60, 57, 60, 64, 69), 0.20, 0.24), fx(32.8, a.scrub(0.6), 0.22), fx(33.5, a.thump(), 0.30, 0.5), walk(32.4, (45, 52, 50, 52, 45, 52, 57), 0.40)
    tango(35.9, 45, 2, 0.14), mu(35.9, a.pad([57, 60, 64, 67], 3.0), 0.26)
    mu(39.4, a.pizz(52), 0.20), fx(40.75, a.boing(300), 0.18), fx(41.25, a.plop(1, 240), 0.50, 0.2), mu(41.3, a.celesta(84), 0.12)
    [mu(41.7 + 0.135 * i, a.marimba(57 + (0, 3, 7, 10, 12, 15, 19, 22, 24)[min(8, i // 2)] + (i % 2) * 3), 0.20, 0.4 * math.sin(i)) for i in range(16)], fx(41.7, a.goo(2.0, 200, 620), 0.08)
    fx(43.7, a.squeak(500, 340, 0.2), 0.06, -0.5), mu(43.9, a.pizz(44), 0.26), tango(45.0, 45, 1, 0.24), mu(45.1, a.pad([57, 61, 64, 69], 1.9), 0.30), mu(46.6, a.pizz(33), 0.36), fx(46.6, a.thump(), 0.34)
