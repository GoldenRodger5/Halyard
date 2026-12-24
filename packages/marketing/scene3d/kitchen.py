"""The kitchen, built at egg scale: one unit is roughly one egg wide."""
import math
import os
import random

import bpy
from mathutils import Vector

from kit import TAU, Tube, ball, box, empty, lathe, link, mat, photo, text, tube, aim

CARTON = (-1.6, 0.35)
CARD = (5.2, 1.05)


def cup(c, r):
    """Where an egg sits. c 0..2 left to right, r 0 front, 1 back."""
    return (CARTON[0] + (c - 1) * 1.16, CARTON[1] - 0.52 + r * 1.10, 0.24 + 0.10 * r)


class Kitchen:
    def __init__(self):
        self._room()
        self._deepen()
        self._carton()
        self._card()
        self._bowl()
        self._clock()
        self._stack()
        self._lights()

    # ── Permanent room ────────────────────────────────────────────────────
    def _room(self):
        wood = photo('counter', 'oak_veneer_01', 0.20, (0.92, 0.80, 0.68), rough=0.75, coat=0.25, turn=math.pi / 2)
        box((2, -2.1, -0.3), (26, 14.2, 0.6), wood, 0.10)
        tile = mat('tile', (0.27, 0.40, 0.33), 0.13, coat=0.6, vary=(0.6, (0.38, 0.50, 0.41), 0.25, (1, 1, 1)), bump=(2.2, 0.10))
        grout = mat('grout', (0.72, 0.72, 0.66), 0.9)
        box((2, 2.62, 4), (28, 0.2, 10), grout, 0)
        for row in range(2):
            o = box((-11.5 + row * 0.62, 2.5, 0.42 + row * 0.66), (1.18, 0.10, 0.60), tile, 0.045)
            for n, step in ((22, (1.24, 0, 0)), (6, (0, 0, 1.32))):
                a = o.modifiers.new('grid', 'ARRAY')
                a.use_relative_offset, a.use_constant_offset = False, True
                a.count, a.constant_offset_displace = n, step
        # Window
        frame = mat('frame', (0.88, 0.87, 0.84), 0.45)
        self.sky = mat('sky', (1.0, 0.72, 0.42), 1, emit=2.2)
        wx, wz, ww, wh = 1.55, 4.5, 2.7, 3.5
        box((wx, 2.42, wz), (ww, 0.04, wh), self.sky, 0)
        for x in (-ww / 2, 0, ww / 2):
            box((wx + x, 2.34, wz), (0.16 if x else 0.09, 0.2, wh + 0.16), frame, 0.03)
        for z in (-wh / 2, 0.25, wh / 2):
            box((wx, 2.34, wz + z), (ww + 0.16, 0.2, 0.16 if z != 0.25 else 0.09), frame, 0.03)
        box((wx, 2.05, wz - wh / 2 - 0.05), (ww + 0.6, 0.75, 0.13), frame, 0.04)
        cloth = mat('curtain', (0.90, 0.88, 0.83), 0.95, sheen=0.3)
        for s in (-1, 1):
            for k in range(6):
                ball((wx + s * (ww / 2 + 0.28 - k * 0.13), 2.12 + 0.05 * (k % 2), wz + 0.55), (0.11, 0.10, 1.75), cloth, seg=16)
        tube([(wx - 2, 2.1, wz + 2.1), (wx, 2.1, wz + 2.1), (wx + 2, 2.1, wz + 2.1)], 0.05, mat('brass', (0.78, 0.50, 0.18), 0.25, metal=1))
        self.moon = ball((wx + 0.62, 2.36, wz + 1.05), (0.34, 0.02, 0.34), mat('moon', (0.92, 0.93, 0.80), 1, emit=1.6))
        # Herb on the sill
        pot = mat('pot', (0.62, 0.20, 0.09), 0.75)
        lathe([(0, 0), (0.24, 0), (0.33, 0.5), (0.37, 0.5), (0.37, 0.6), (0.3, 0.6), (0.27, 0.5), (0, 0.48)], pot, loc=(wx + 0.75, 1.95, wz - wh / 2 + 0.02))
        rnd = random.Random(4)
        leaf = mat('leaf', (0.09, 0.33, 0.07), 0.5, sss=0.1)
        for _ in range(46):
            a, r = rnd.random() * TAU, 0.42 * math.sqrt(rnd.random())
            o = ball((wx + 0.75 + r * math.cos(a), 1.95 + r * math.sin(a) * 0.8, wz - wh / 2 + 0.72 + rnd.random() * 0.48), (0.13, 0.085, 0.03), leaf, seg=10)
            o.rotation_euler = (rnd.uniform(-0.7, 0.7), rnd.uniform(-0.7, 0.7), a)
        # Shelf of jars on the left
        shelf = photo('shelf', 'oak_veneer_01', 0.25, (0.95, 0.82, 0.68), coat=0.1)
        box((-4.4, 2.05, 3.55), (5.2, 0.9, 0.16), shelf, 0.04)
        fills = [(0.80, 0.62, 0.36), (0.55, 0.12, 0.05), (0.86, 0.80, 0.68), (0.34, 0.42, 0.10), (0.75, 0.42, 0.08)]
        for i, c in enumerate(fills):
            h = [1.25, 0.95, 1.4, 0.9, 1.2][i]
            lathe([(0, 0), (0.36, 0), (0.38, 0.05), (0.38, h * 0.82), (0.30, h * 0.92), (0.30, h)], mat(f'jar{i}', c, 0.22, coat=0.9, vary=(7, tuple(v * 0.72 for v in c), 0.2, (1, 1, 1))), loc=(-6.5 + i * 0.98, 2.05, 3.64))
            lathe([(0, h + 0.17), (0.33, h + 0.17), (0.35, h + 0.14), (0.35, h - 0.02), (0, h - 0.02)], mat('lid', (0.90, 0.88, 0.84), 0.4), loc=(-6.5 + i * 0.98, 2.05, 3.64))
        # Hanging pans on the right
        steel = mat('steel', (0.62, 0.60, 0.57), 0.22, metal=1)
        copper = mat('copper', (0.85, 0.36, 0.17), 0.22, metal=1)
        tube([(4.2, 2.1, 6.3), (6.5, 2.1, 6.3), (9, 2.1, 6.3)], 0.05, steel)
        for i, r in enumerate((0.62, 0.48, 0.56)):
            x = 4.8 + i * 1.5
            tube([(x, 2.05, 6.3), (x, 2.05, 5.8), (x, 2.05, 5.2)], 0.05, steel)
            o = lathe([(0, 0), (r * 0.9, 0), (r, 0.26), (r * 0.95, 0.26), (r * 0.86, 0.05), (0, 0.05)], copper if i != 1 else steel, loc=(x, 2.25, 5.2 - r))
            o.rotation_euler = (math.pi / 2, 0, 0)
        # Big things to creep past
        glass = mat('salt', (0.86, 0.87, 0.84), 0.12, coat=1)
        lathe([(0, 0), (0.42, 0), (0.45, 0.06), (0.36, 1.25), (0.33, 1.3)], glass, loc=(1.0, 1.55, 0))
        lathe([(0.35, 1.28), (0.37, 1.32), (0.36, 1.55), (0.24, 1.76), (0, 1.80)], steel, loc=(1.0, 1.55, 0))
        crock = mat('crock', (0.83, 0.74, 0.58), 0.35, coat=0.4, bump=(6, 0.05))
        lathe([(0, 0), (0.62, 0), (0.70, 0.1), (0.70, 1.35), (0.76, 1.42), (0.70, 1.5), (0.60, 1.42), (0.58, 0.2)], crock, loc=(2.75, 1.65, 0))
        spoon = mat('spoon', (0.52, 0.28, 0.12), 0.6)
        for dx, dz, lean in ((-0.3, 3.0, -0.35), (0.25, 3.3, 0.3)):
            tube([(2.75 + dx * 0.3, 1.65, 0.3), (2.75 + dx, 1.65, dz)], 0.07, spoon)
            ball((2.75 + dx * 1.15, 1.65, dz + 0.28), (0.24, 0.09, 0.36), spoon)
        for k in range(5):  # whisk
            a = math.pi * k / 5
            pts = [(2.78 + 0.34 * math.sin(u * math.pi) * math.cos(a) + 0.0, 1.5 + 0.34 * math.sin(u * math.pi) * math.sin(a), 2.0 + 1.15 * (1 - math.cos(u * math.pi)) / 2) for u in [j / 6 for j in range(7)]]
            tube(pts, 0.016, steel)
        tube([(2.78, 1.5, 0.4), (2.78, 1.5, 2.02)], 0.075, steel)
        lathe([(0, 0), (0.50, 0), (0.55, 0.08), (0.55, 1.05), (0.50, 1.05), (0.48, 0.12), (0, 0.10)], mat('mug', (0.96, 0.58, 0.10), 0.2, coat=1), loc=(-4.4, 1.5, 0))
        tube([(-3.88, 1.5, 0.85), (-3.5, 1.5, 0.75), (-3.5, 1.5, 0.35), (-3.88, 1.5, 0.25)], 0.075, mat('mug', (0, 0, 0)))

    DEEP = 3.0  # how far the wall stands behind the cast

    def _deepen(self):
        """Push the wall and all that hangs on it back, so that a lens can throw it out of focus.
        A wall right behind the cast, as sharp as the cast, is what made this look like a cardboard set."""
        for o in bpy.context.scene.objects:
            if o.parent is None and o.type != 'LIGHT':
                ys = [(o.matrix_world @ Vector(c)).y for c in o.bound_box] if o.type in ('MESH', 'CURVE') else [o.location.y]
                if min(ys) > 1.55 or (o.type == 'EMPTY' and o.location.y > 1.9):
                    o.location.y += self.DEEP

    # ── Carton ────────────────────────────────────────────────────────────
    def _carton(self):
        pulp = mat('pulp', (0.40, 0.42, 0.45), 0.95, bump=(38, 0.5), vary=(9, (0.50, 0.52, 0.54), 0.2, (1, 1, 1)))
        g = self.carton = empty('carton')
        for c in range(3):
            for r in range(2):
                x, y, _ = cup(c, r)
                lathe([(0, 0.10), (0.30, 0.10), (0.46, 0.30), (0.535, 0.56), (0.565, 0.56), (0.50, 0.24), (0.36, 0.0), (0, 0)], pulp, g, (x, y, 0))
        x0, y0 = CARTON
        for sx in (-0.5, 0.5):
            lathe([(0.24, 0.05), (0.13, 0.62), (0.10, 0.72), (0, 0.74)], pulp, g, (x0 + sx * 1.16, y0 + 0.03, 0))
        for y, s in ((y0 - 1.09, 1), (y0 + 1.14, 1)):
            box((x0, y, 0.44), (3.66, 0.05, 0.22), pulp, 0.02, g)
        for sx in (-1, 1):
            box((x0 + sx * 1.83, y0 + 0.02, 0.44), (0.05, 2.26, 0.22), pulp, 0.02, g)
        lid = box((x0, y0 + 1.34, 1.02), (3.66, 0.12, 1.15), pulp, 0.09, g, (-0.22, 0, 0))
        for c in range(3):
            ball((x0 + (c - 1) * 1.16, y0 + 1.27, 1.05), (0.44, 0.07, 0.40), pulp, g).rotation_euler = (-0.22, 0, 0)

    # ── Recipe card ───────────────────────────────────────────────────────
    W, H = 3.3, 4.1

    def _page(self, title, rows, parent):
        paper = mat('paper', (0.93, 0.86, 0.70), 0.9, vary=(2.5, (0.88, 0.78, 0.60), 0.3, (1, 1, 1)))
        ink = mat('card ink', (0.055, 0.05, 0.13), 0.8)
        red = mat('card red', (0.70, 0.07, 0.04), 0.8)
        p = empty('page', parent, (0, 0, self.H))
        box((0, 0, -self.H / 2), (self.W, 0.035, self.H), paper, 0.012, p)
        text(title, 0.78, red, p, (0, -0.03, -0.92), align='CENTER')
        box((0, -0.022, -1.10), (self.W * 0.82, 0.004, 0.025), red, 0, p)
        for i, (a, z) in enumerate(rows):
            text(a, 0.62, ink, p, (-1.28, -0.03, z), align='LEFT')
        return p

    def _card(self):
        g = self.card = empty('card', None, (CARD[0], CARD[1], 0.10))
        g.rotation_euler = (-0.17, 0, 0)
        self.page2 = self._page('Meringue', [('4 egg whites', -1.95), ('sugar', -2.70)], g)
        self.page1 = self._page('Pancakes', [('flour, milk', -1.62), ('baking powder', -2.20), ('1 egg', -2.92)], g)
        self.page1.location.y = -0.05
        wood = mat('stand', (0.30, 0.13, 0.05), 0.5)
        box((0, 0.10, self.H / 2 + 0.05), (self.W + 0.24, 0.10, self.H + 0.25), wood, 0.05, g)
        box((0, -0.18, -0.03), (self.W + 0.3, 0.50, 0.13), wood, 0.04, g)
        steel = mat('steel', (0, 0, 0))
        for x in (-0.9, 0.9):
            tube([(x, -0.10, self.H - 0.16), (x, -0.20, self.H + 0.03), (x, 0.02, self.H + 0.17), (x, 0.10, self.H + 0.02)], 0.035, steel, g)
        red = mat('crayon line', (0.86, 0.06, 0.03), 0.6)
        self.strike = Tube(6, 0.042, red, self.page1)
        self.flax = [text(c, 0.66, red, self.page1, (0.30 + (0, 0.24, 0.39, 0.66, 0.93)[i], -0.035, -2.92 + 0.04 * (i % 2))) for i, c in enumerate('flax!')]

    STRIKE = [(-1.42, -2.84), (-1.05, -2.67), (-0.75, -2.78), (-0.45, -2.66), (-0.22, -2.77), (0.02, -2.68)]

    def write(self, strike, letters):
        """strike 0..1 draws the crossing-out; letters 0..5 writes 'flax!'."""
        n = len(self.STRIKE)
        pts = []
        for i in range(n):
            u = min(i, strike * (n - 1))
            k = min(int(u), n - 2)
            a, b = self.STRIKE[k], self.STRIKE[k + 1]
            pts.append((a[0] + (b[0] - a[0]) * (u - k), -0.045, a[1] + (b[1] - a[1]) * (u - k)))
        self.strike.o.hide_render = strike <= 0
        self.strike.set(pts)
        for i, o in enumerate(self.flax):
            o.hide_render = letters <= i
        return pts[-1]

    # ── Bowl, spoon, goo ──────────────────────────────────────────────────
    def _bowl(self):
        g = self.bowl = empty('bowl')
        glaze = mat('glaze', (0.90, 0.80, 0.60), 0.18, coat=1)
        stripe = mat('stripe', (0.03, 0.22, 0.30), 0.2, coat=1)
        prof = [(0, 0.05), (0.50, 0.05), (0.52, 0), (0.62, 0), (0.64, 0.08), (0.98, 0.42), (1.14, 0.86), (1.18, 0.92), (1.12, 0.94), (1.05, 0.86), (0.90, 0.46), (0.55, 0.15), (0, 0.12)]
        lathe(prof, glaze, g)
        lathe([(1.075, 0.62), (1.115, 0.74)], stripe, g).scale = (1.012, 1.012, 1)
        self.gel = mat('gel', (0.62, 0.36, 0.13), 0.12, sss=0.35, coat=1, vary=(16, (0.34, 0.16, 0.05), 0.10, (1, 1, 1)))
        self.pool = lathe([(0, 0.05), (0.5, 0.045), (0.85, 0.02), (0.97, -0.04)], self.gel, g, (0, 0, 0.56))
        self.powder = lathe([(0, 0.30), (0.25, 0.20), (0.5, 0.06), (0.62, -0.05)], mat('flax powder', (0.52, 0.32, 0.14), 0.95, bump=(40, 0.5), vary=(30, (0.30, 0.16, 0.06), 0.15, (1, 1, 1))), g, (0, 0, 0.36))
        wood = mat('spoon', (0, 0, 0))
        s = self.ladle = empty('ladle')
        tube([(0, 0, 0.16), (0, 0, 1.2), (0, 0, 2.3)], 0.065, wood, s, [1, 0.9, 1.15])
        lathe([(0, -0.10), (0.18, -0.07), (0.27, 0.03), (0.24, 0.04), (0.15, -0.02), (0, -0.045)], wood, s, (0, -0.02, 0)).scale = (1, 1, 1)
        t = self.scoop = empty('scoop')
        steel = mat('steel', (0, 0, 0))
        lathe([(0, -0.26), (0.20, -0.22), (0.36, -0.08), (0.40, 0.02), (0.37, 0.02), (0.33, -0.06), (0.18, -0.18), (0, -0.22)], steel, t)
        box((0.98, 0, 0.0), (1.25, 0.17, 0.035), steel, 0.012, t)
        self.heap = lathe([(0, 0.20), (0.15, 0.15), (0.36, 0.0)], mat('flax powder', (0, 0, 0)), t)
        water = mat('water', (0.55, 0.80, 0.88), 0.06, coat=1)
        self.wetheap = lathe([(0, 0.02), (0.36, 0.0)], water, t)
        self.drops = [ball((0, 0, -5), 0.1, water, seg=16) for _ in range(14)]
        self.crumbs = [ball((0, 0, -5), 0.045, mat('flax powder', (0, 0, 0)), seg=8) for _ in range(26)]
        self.strings = [Tube(5, 0.10, self.gel) for _ in range(3)]
        self.glob = ball((0, 0, 0), 1, self.gel, seg=32)

    # ── Clock ─────────────────────────────────────────────────────────────
    def _clock(self):
        g = self.clock = empty('clock', None, (8.0, 1.0, 0))
        red = mat('clock red', (0.75, 0.10, 0.05), 0.2, coat=1)
        brass = mat('brass', (0, 0, 0))
        face = mat('face', (0.95, 0.90, 0.78), 0.5)
        ink = mat('card ink', (0, 0, 0))
        b = self.clockbody = empty('clock body', g, (0, 0, 1.35))
        lathe([(0, -0.35), (0.95, -0.35), (1.08, -0.2), (1.08, 0.2), (1.0, 0.28), (0.93, 0.24)], red, b).rotation_euler = (math.pi / 2, 0, 0)
        lathe([(0, 0.20), (0.96, 0.20)], face, b).rotation_euler = (math.pi / 2, 0, 0)
        for n in range(1, 13):
            a = TAU * n / 12
            text(str(n), 0.27, ink, b, (0.74 * math.sin(a), -0.215, 0.74 * math.cos(a) - 0.09), 'lilita-one', 'CENTER')
        self.hour, self.minute = empty('hour', b, (0, -0.25, 0)), empty('minute', b, (0, -0.28, 0))
        box((0, 0, 0.22), (0.085, 0.02, 0.5), ink, 0.01, self.hour)
        box((0, 0, 0.32), (0.055, 0.02, 0.78), ink, 0.01, self.minute)
        ball((0, -0.29, 0), 0.06, red, b)
        self.bells = []
        for s in (-1, 1):
            h = empty('bell', b, (s * 0.58, 0, 1.03))
            h.rotation_euler = (0, s * 0.5, 0)
            lathe([(0.40, 0), (0.37, 0.16), (0.24, 0.30), (0, 0.36)], brass, h)
            self.bells.append(h)
            tube([(s * 0.55, 0, -0.85), (s * 0.78, 0, -1.32)], 0.08, brass, b)
        self.hammer = empty('hammer', b, (0, 0, 1.0))
        tube([(0, 0, 0), (0, 0, 0.42)], 0.03, brass, self.hammer)
        ball((0, 0, 0.45), 0.10, brass, self.hammer)

    # ── Pancakes ──────────────────────────────────────────────────────────
    def _stack(self):
        g = self.stack = empty('stack')
        lathe([(0, 0.05), (0.9, 0.05), (1.45, 0.16), (1.55, 0.20), (1.55, 0.15), (1.45, 0.09), (0.9, 0), (0, 0)], mat('plate', (0.90, 0.88, 0.82), 0.15, coat=1), g)
        rnd = random.Random(2)
        self.cakes = []
        for i in range(6):
            r = 1.08 - 0.03 * i
            pan = mat(f'pancake{i % 3}', [(0.72, 0.36, 0.10), (0.66, 0.30, 0.08), (0.76, 0.40, 0.13)][i % 3], 0.75, sss=0.15, vary=(1.7, (0.52, 0.20, 0.045), 0.18, (1, 1, 1)), bump=(20, 0.15))
            edge = mat('pancake edge', (0.93, 0.74, 0.42), 0.85, sss=0.25, bump=(18, 0.4))
            e = empty('cake', g, (rnd.uniform(-0.06, 0.06), rnd.uniform(-0.06, 0.06), 0.18 + i * 0.225))
            lathe([(r * 0.93, 0.02), (r * 1.01, 0.07), (r * 1.01, 0.15), (r * 0.93, 0.20)], edge, e)
            lathe([(0, 0.0), (r * 0.94, 0.015)], pan, e)
            lathe([(0, 0.235), (r * 0.6, 0.235), (r * 0.90, 0.215), (r * 0.965, 0.19)], pan, e)
            self.cakes.append(e)
        top = self.cakes[-1]
        syrup = mat('syrup', (0.42, 0.11, 0.012), 0.05, coat=1, sss=0.1)
        lathe([(0, 0.275), (0.45, 0.272), (0.60, 0.25), (0.64, 0.225)], syrup, top)
        self.drips = []
        for k in range(9):
            a = TAU * k / 9 + 0.35
            self.drips.append((a, [0.5, 0.95, 0.62, 1.1, 0.4, 0.8, 0.5, 1.0, 0.7][k], Tube(5, 0.085, syrup, g, [1, 0.9, 0.8, 0.8, 1.15])))
        for a in (0.2, 1.9, 3.4, 4.8):
            ball((0.33 * math.cos(a), 0.33 * math.sin(a), 0.37), 0.13, mat('berry', (0.05, 0.05, 0.22), 0.4, vary=(5, (0.10, 0.10, 0.32), 0.2, (1, 1, 1))), top, 20)
        ball((0, 0, 0.42), (0.15, 0.15, 0.13), mat('raspberry', (0.75, 0.04, 0.07), 0.3, coat=0.5, bump=(12, 0.8)), top, 24)

    def syrup(self, u):
        for a, n, t in self.drips:
            k = n * u
            c, s = math.cos(a), math.sin(a)
            pts = [(0.5, 1.56), (0.92, 1.535), (1.05, 1.45), (1.09, 1.45 - 0.45 * k), (1.10, 1.45 - 0.95 * k)]
            t.set([(r * c, r * s, z) for r, z in pts])

    # ── Light ─────────────────────────────────────────────────────────────
    def _lights(self):
        sc = bpy.context.scene

        def area(size, loc, at):
            d = bpy.data.lights.new('area', 'AREA')
            d.size = size
            o = link(bpy.data.objects.new('area', d))
            o.location = loc
            aim(o, at)
            return o

        self.key = area(3.4, (-5, -5.5, 8), (0, 0, 0.8))
        self.fill = area(6, (6, -6, 4), (0, 0, 1))
        self.rim = area(2.2, (3.5, 1.9, 6.0), (0, -0.3, 0.8))
        # Sun through a window we never see: a warm patch of panes across the wall
        self.sun = empty('sun')
        d = bpy.data.lights.new('sun', 'SPOT')
        d.spot_size, d.spot_blend, d.shadow_soft_size, d.color = 0.62, 0.45, 0.10, (1.0, 0.88, 0.70)
        self.beam_in = link(bpy.data.objects.new('sun', d), self.sun)
        dark = mat('sash', (0.02, 0.02, 0.02), 1)
        for x, z, w_, h_ in ((0, 0, 0.022, 1.2), (0.40, 0, 0.5, 1.2), (-0.40, 0, 0.5, 1.2), (0, 0.03, 1.2, 0.022), (0, 0.46, 1.2, 0.5), (0, -0.44, 1.2, 0.5)):
            b = box((x, z, -1.5), (w_, h_, 0.01), dark, 0, self.sun)
            b.visible_camera = b.visible_diffuse = b.visible_glossy = False
        w = bpy.data.worlds.new('w')
        sc.world = w
        w.use_nodes = True
        w.cycles.sampling_method = 'NONE'  # it only colors the shadows; aiming rays at it cost a quarter of the time
        nt = w.node_tree
        self.bg = nt.nodes['Background']
        # Shiny things reflect a real room (a photographed interior that ships with Blender), not an empty color
        env = nt.nodes.new('ShaderNodeTexEnvironment')
        env.image = bpy.data.images.load(os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles', 'studiolights', 'world', 'interior.exr'))
        self.tint = nt.nodes.new('ShaderNodeVectorMath')
        self.tint.operation = 'MULTIPLY'
        nt.links.new(env.outputs[0], self.tint.inputs[0])
        nt.links.new(self.tint.outputs[0], self.bg.inputs[0])

    MOODS = {
        #        key energy, colour        fill, colour          rim, colour             world, colour          sky colour, strength
        'day': (820, (1, 0.93, 0.84), 260, (0.78, 0.89, 1.0), 420, (1, 0.88, 0.74), 0.30, (0.62, 0.74, 0.90), (0.62, 0.82, 1.0), 2.0),
        'night': (600, (0.38, 0.56, 1.0), 40, (0.36, 0.42, 0.9), 480, (0.42, 0.62, 1.0), 0.055, (0.10, 0.16, 0.42), (0.05, 0.13, 0.42), 0.45),
        'dawn': (820, (1, 0.68, 0.48), 130, (0.60, 0.55, 0.95), 420, (1, 0.50, 0.32), 0.18, (0.34, 0.30, 0.52), (1.0, 0.36, 0.16), 1.2),
    }

    def light(self, mood, to=None, u=0.0, centre=(0, 0), key=(-5, -5.5, 8)):
        a = self.MOODS[mood]
        b = self.MOODS[to] if to else a
        mix = [x + (y - x) * u if not isinstance(x, tuple) else tuple(p + (q - p) * u for p, q in zip(x, y)) for x, y in zip(a, b)]
        cx, cy = centre
        for o, e, c, loc in ((self.key, mix[0], mix[1], key), (self.fill, mix[2], mix[3], (6, -6, 4)), (self.rim, mix[4], mix[5], (3.0, 1.9, 6.0))):
            o.data.energy, o.data.color = e, c
            o.location = (cx + loc[0], cy + loc[1], loc[2])
            aim(o, (cx, cy, 0.9))
        # Light with a side to it: strong from the window, thin from the front, bright round the edge
        self.key.data.energy *= 1.12
        self.fill.data.energy *= 0.62
        self.rim.data.energy *= 1.35
        self.beam_in.data.energy = {'day': 8500, 'dawn': 14000}.get(mood, 0) * (1 - u if to == 'night' else 1)
        self.sun.location = (cx - 7.5, -7.0, 7.2)
        aim(self.sun, (cx + 0.75, 2.5 + self.DEEP, 2.9))
        self.sun.rotation_euler.rotate_axis('Z', 0.35)
        self.tint.inputs[1].default_value = tuple(v / max(mix[7]) for v in mix[7])
        self.bg.inputs[1].default_value = 0.75 * mix[6]
        self.moon.hide_render = mood != 'night'
        self.moon.location.z = 5.55 - 2.2 * u
        b = self.sky.node_tree.nodes['Principled BSDF'].inputs
        b['Emission Color'].default_value = (*mix[8], 1)
        b['Base Color'].default_value = (*mix[8], 1)
        b['Emission Strength'].default_value = mix[9]
