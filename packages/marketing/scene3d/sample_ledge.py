"""A second world, kept as the pattern to copy for a new series.

    python render.py sample_ledge OUT --at 0.5,2.5 [--look clay]

A new series needs three things: a set (`Ledge`), a cast (`Lantern`, which is an
outline plus the shared face) and shots. Nothing here imports the kitchen.
"""
import math
import random

import bpy

from kit import TAU, ball, box, clamp, empty, hop, lathe, lerp, mat, settle, show, smooth, track, tube, link, aim
from cast import Egg

FPS = 24
TITLE = 'Night shift'
LINES = [(0.3, 'Somebody has to stay up.'), (2.6, 'It is always me.')]
PUNCH = {'always'}
NOTES = []


class Lantern(Egg):
    """Same face, same acting, different outline."""

    radius = staticmethod(lambda z: 0.66 - 0.05 * z)

    def _shell(self, shell):
        brass = mat('lantern brass', (0.62, 0.34, 0.10), 0.3, metal=1)
        lathe([(self.radius(z), z) for z in [k / 10 - 0.8 for k in range(17)]], shell, self.mid)
        lathe([(0, -1), (0.78, -1), (0.80, -0.92), (0.74, -0.80), (0.70, -0.78)], brass, self.mid)
        lathe([(0.66, 0.78), (0.74, 0.80), (0.70, 0.92), (0.40, 1.12), (0.22, 1.16), (0.20, 1.26), (0, 1.28)], brass, self.mid)
        tube([(0.66 * math.cos(a), 0, 0.88 + 0.85 * math.sin(a)) for a in [math.pi * k / 10 for k in range(11)]], 0.035, brass, self.mid)
        for i in range(4):
            a = TAU * i / 4 + TAU / 8
            tube([(0.72 * math.cos(a), 0.72 * math.sin(a), -0.85), (0.66 * math.cos(a), 0.66 * math.sin(a), 0.82)], 0.035, brass, self.mid)


class Ledge:
    """A rock shelf at night, with weather."""

    def __init__(self):
        rock = mat('rock', (0.10, 0.13, 0.24), 0.9, bump=(5, 0.7), vary=(1.4, (0.17, 0.20, 0.34), 0.25, (1, 1, 1)))
        snow = mat('snow', (0.80, 0.87, 0.98), 0.7, sss=0.2, bump=(12, 0.15))
        rnd = random.Random(8)
        box((0, -1.6, -0.6), (14, 7, 1.2), rock, 0.2)
        for i in range(26):  # broken edge and boulders
            x = rnd.uniform(-6, 6)
            s = rnd.uniform(0.25, 0.8)
            o = ball((x, rnd.uniform(0.9, 2.6), s * 0.3), (s, s * 0.8, s * 0.7), rock, seg=12)
            o.rotation_euler = (rnd.random() * 3, rnd.random() * 3, 0)
            if i % 2:
                ball((x, o.location.y, s * 0.72), (s * 0.7, s * 0.6, 0.16), snow, seg=16)
        for x, h, y in ((-4.5, 5.5, 9), (-0.5, 8.0, 12), (4.2, 6.3, 10)):
            lathe([(3.4, -2), (2.2, h * 0.35), (1.3, h * 0.62), (0, h)], rock, loc=(x, y, 0), seg=7)
            lathe([(1.36, h * 0.62), (0.7, h * 0.84), (0, h + 0.05)], snow, loc=(x, y, 0), seg=7)
        star = mat('star', (0.85, 0.92, 1.0), 1, emit=4)
        for _ in range(90):
            ball((rnd.uniform(-11, 11), 20, rnd.uniform(3, 19)), rnd.uniform(0.02, 0.055), star, seg=8)
        self.flakes = [(rnd.uniform(-4, 4), rnd.uniform(-3.5, 3), rnd.random(), ball((0, 0, 0), rnd.uniform(0.015, 0.035), snow, seg=8)) for _ in range(70)]
        self.lights = []
        for size, loc, at, energy, colour in ((3, (-5, -4, 7), (0, 0, 1), 420, (0.42, 0.58, 1.0)), (2, (4, 3, 5), (0, 0, 1), 520, (0.55, 0.70, 1.0))):
            d = bpy.data.lights.new('area', 'AREA')
            d.size, d.energy, d.color = size, energy, colour
            o = link(bpy.data.objects.new('area', d))
            o.location = loc
            aim(o, at)
        p = bpy.data.lights.new('flame', 'POINT')
        p.color, p.shadow_soft_size = (1.0, 0.50, 0.16), 0.35
        self.flame = link(bpy.data.objects.new('flame', p))
        w = bpy.data.worlds.new('w')
        bpy.context.scene.world = w
        w.use_nodes = True
        w.node_tree.nodes['Background'].inputs[0].default_value = (0.022, 0.035, 0.11, 1)
        w.node_tree.nodes['Background'].inputs[1].default_value = 0.8

    def weather(self, t):
        for x, y, u, o in self.flakes:
            k = (u + t * 0.10) % 1
            o.location = (x + 0.4 * math.sin(t + u * 20), y, 5.5 * (1 - k))


class Stage:
    def __init__(self):
        self.set = Ledge()
        self.lamp = Lantern('Lantern', mat('lantern glass', (1.0, 0.56, 0.20), 0.35, sss=0.3, coat=0.5, emit=0.35), limbs=True, blush=(1.0, 0.36, 0.14))


def shot_watch(s, t):
    s.set.weather(t)
    flick = 1 + 0.06 * math.sin(t * 13) + 0.04 * math.sin(t * 29)
    yawn = smooth(t, 1.3, 1.6) * (1 - smooth(t, 2.1, 2.4))
    s.lamp.act(lambda q: dict(x=0, y=-1.2, yaw=track(q, (0, -0.45), (1.0, -0.45), (1.3, 0.08)), lid=0.42 + 0.5 * yawn, looky=track(q, (0, 0.7), (1.2, 0.6), (2.5, 0)), lookx=track(q, (0, -0.6), (1.2, 0)), open=0.8 * yawn + 0.06, mw=0.15, smile=-0.2, browh=0.7 * yawn, sq=0.06 * yawn, hr=lerp((0.95, -0.3, -0.4), (0.35, -0.80, -0.12), yawn), roll=0.05 * math.sin(q * 1.4)), t)
    s.set.flame.location, s.set.flame.data.energy = (0, -2.35, 1.15), 95 * flick
    d = t / 5
    return (0.3, -7.6 + 0.5 * d, 1.2), (0.05, -1.0, 1.35), 40, 2.4, None


SHOTS = [('watch', 0.0, 5.0, shot_watch)]
END = 5.2


def score(m, a):
    m.put('music', 0, a.pad([45, 52, 57, 60], 5.0), 0.4)
    for i, n in enumerate((69, 76, 72, 81)):
        m.put('music', 0.4 + i * 0.9, a.celesta(n), 0.14, 0.3 * (-1) ** i)
