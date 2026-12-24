"""The world of Broken letters: a desk at night, taller books than anybody needs, and two wooden tiles."""
import math
import random

import bpy

from cast import Egg
from kit import aim, ball, box, empty, lathe, link, mat, text, tube

X = 0.74  # half the width of a tile


class Tile(Egg):
    """A wooden letter. The letter is the forehead, so it is always in shot when the face is."""

    letter = '?'

    def skin(self, x, z, lift=0.0):
        return (x, -X - lift, z)

    def _shell(self, shell):
        box((0, 0, 0.42), (X * 2, X * 1.7, 2.84), shell, 0.14, self.mid)
        for o in self.mid.children:
            o.location.y = -X + X * 0.85
        text(self.letter, 1.32, mat('tile ink ' + self.letter, (0.07, 0.03, 0.03), 0.4), self.mid, (0, -X - 0.012, 0.86), 'lilita-one', 'CENTER')


class Q(Tile):
    letter = 'Q'


class U(Tile):
    letter = 'U'


class Desk:
    def __init__(self):
        rnd = random.Random(5)
        top = mat('desk', (0.20, 0.085, 0.040), 0.55, coat=0.08, vary=(1.6, (0.30, 0.14, 0.065), 0.3, (0.3, 5, 1)))
        box((0, -2, -0.25), (18, 14, 0.5), top, 0.05)
        box((0, 5.2, 4), (18, 0.4, 12), mat('night wall', (0.035, 0.085, 0.10), 0.95), 0.05)
        shades = ((0.36, 0.05, 0.05), (0.05, 0.20, 0.19), (0.50, 0.33, 0.10), (0.10, 0.11, 0.28), (0.42, 0.36, 0.27))
        gilt = mat('gilt', (0.80, 0.55, 0.20), 0.3, metal=1)
        x = -5.4
        while x < 5.4:  # their backs, bigger than houses from down here
            w, h = rnd.uniform(0.7, 1.15), rnd.uniform(3.6, 5.2)
            c = rnd.randrange(5)
            box((x + w / 2, 3.2, h / 2), (w * 0.96, 1.6, h), mat(f'cloth {c}', shades[c], 0.85, bump=(40, 0.2)), 0.10)
            for z in (0.5, h - 0.55, h - 0.75):
                box((x + w / 2, 2.38, z), (w * 0.90, 0.03, 0.05), gilt, 0)
            x += w
        for size, loc, at, energy, colour in ((1.6, (-3.6, -3.4, 5.6), (0, 0, 0.9), 640, (1.0, 0.66, 0.36)), (4, (5, -5, 3), (0, 0, 1), 130, (0.42, 0.62, 1.0)), (1.5, (2.6, 2.0, 4.4), (0, 0, 1.2), 420, (0.62, 0.80, 1.0))):
            d = bpy.data.lights.new('area', 'AREA')
            d.size, d.energy, d.color = size, energy, colour
            o = link(bpy.data.objects.new('area', d))
            o.location = loc
            aim(o, at)
        w = bpy.data.worlds.new('w')
        bpy.context.scene.world = w
        w.use_nodes = True
        w.node_tree.nodes['Background'].inputs[0].default_value = (0.03, 0.04, 0.07, 1)


class Stage:
    def __init__(self):
        self.set = Desk()
        self.q = Q('Q', mat('q wood', (0.80, 0.50, 0.22), 0.45, coat=0.25, vary=(1.3, (0.66, 0.36, 0.14), 0.25, (4, 1, 0.5))), limbs=True)
        self.u = U('U', mat('u wood', (0.90, 0.74, 0.50), 0.45, coat=0.25, vary=(1.3, (0.80, 0.60, 0.36), 0.25, (4, 1, 0.5))), limbs=True)
        self.all = [self.q, self.u]
        # He has packed
        hide = mat('hide', (0.33, 0.11, 0.045), 0.42, coat=0.3, bump=(30, 0.2))
        strap = mat('strap', (0.72, 0.52, 0.27), 0.6)
        self.case = empty('suitcase')
        box((0, 0, 0.27), (0.74, 0.28, 0.50), hide, 0.06, self.case)
        for x in (-0.21, 0.21):
            box((x, 0, 0.27), (0.07, 0.30, 0.52), strap, 0.02, self.case)
        tube([(-0.12, 0, 0.51), (-0.09, 0, 0.62), (0.09, 0, 0.62), (0.12, 0, 0.51)], 0.022, strap, self.case)
        # The other woman
        plastic = mat('key', (0.075, 0.08, 0.10), 0.35, coat=0.4)
        shine = mat('legend', (0.55, 0.95, 1.0), 0.4, emit=1.6)
        self.keys = []
        for i, c in enumerate('QWERTY'):
            k = empty('key')
            lathe([(0, 0), (0.41, 0), (0.41, 0.06), (0.32, 0.42), (0.26, 0.45), (0, 0.44)], plastic, k, seg=4).rotation_euler = (math.pi / 2, math.pi / 4, 0)
            text(c, 0.36, shine, k, (0, -0.47, -0.12), 'lilita-one', 'CENTER')
            self.keys.append(k)
        # The proof
        self.book = empty('dictionary')
        cloth = mat('dictionary', (0.10, 0.16, 0.42), 0.7, bump=(40, 0.2))
        box((0, 0, 0.30), (1.16, 0.74, 0.46), mat('pages', (0.90, 0.84, 0.70), 0.9), 0.01, self.book)
        for z in (0.04, 0.56):
            box((0, 0, z), (1.24, 0.82, 0.07), cloth, 0.02, self.book)
        box((0, -0.40, 0.30), (1.24, 0.06, 0.58), cloth, 0.03, self.book)
        text('DICTIONARY', 0.21, mat('title', (0.98, 0.86, 0.50), 0.5), self.book, (0, -0.44, 0.23), 'lilita-one', 'CENTER')

    def only(self, *who):
        for c in self.all:
            c.show(c in who)
