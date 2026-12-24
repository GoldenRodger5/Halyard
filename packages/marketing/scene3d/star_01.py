"""Star 1: The Onion. A toxic ex, a red light, and why everybody cries.

What is claimed, and where it comes from, is in facts/pip-st1-onion.md.
"""
import math
import random

import bpy

from kit import TAU, Cut, Mouths, Tube, _dress, aim, ball, box, clamp, empty, hop, lathe, lerp, link, mat, photo, settle, show, smooth, text, track, tube
from cast import LEG, S, Egg, Sack, reach
from episode_01 import Stage as First, blink, shiver

FPS = 24
TITLE = 'The Onion'

LINES = [  # on the story clock; `cut` below sets when they are heard
    (0.30, "Don't cry."),
    (2.05, "I'm not crying!"),
    (3.40, "That's what you said last time."),
    (7.70, 'Why do you always do this?!'),
    (9.20, "Do what? I'm just lying here."),
    (13.05, "I'm fine! It's allergies!"),
    (16.25, 'Hold on. Every cut pops your cells!'),
    (18.60, 'And you leak gas!'),
    (21.15, "It's called... cologne."),
    (23.45, 'It turns to acid in my eyes! Ow!'),
    (24.65, "That's called chemistry."),
    (25.15, 'So they cry to wash you out!'),
    (26.35, "So... I'm not sad?"),
    (27.55, "Well... you're a little sad."),
    (28.21, 'Why are you like this?!'),
    (28.29, "It's self-defense. Everyone I meet tries to eat me."),
    (28.42, 'Yeah. Me too.'),
    (28.65, 'Okay! The internet says chill him first!'),
    (31.00, "I've... changed."),
    (33.20, "He's changed! He's changed!"),
    (35.35, "He's worse! He's so much worse!"),
    (37.50, "Wait. It's the knife! A dull one crushes him!"),
    (40.10, 'Sharp knife. Slow cuts. Less crying.'),
    (48.10, "So that's it? You feel... nothing?"),
    (51.75, 'Thanks for the soup.'),
    (53.05, 'I have layers!'),
    (55.00, 'That was the problem.'),
    (61.10, 'Absolutely not.'),
    (64.20, "Don't answer it."),  # and that is where Garlic begins
]
SPEAKERS = {**{i: 'onion' for i in (0, 2, 4, 8, 10, 13, 15, 18, 23, 25)}, 5: 'sack', 12: 'sack', 19: 'bruno', 28: 'bruno'}
say = Mouths('star_01', LINES, SPEAKERS)
PUNCH = {'cry', 'crying', 'always', 'fine', 'allergies', 'cells', 'gas', 'cologne', 'acid', 'chemistry', 'out', 'sad', 'self-defense', 'eat', 'internet', 'changed', 'worse', 'crushes', 'sharp', 'slow', 'nothing', 'layers', 'problem', 'not'}
NOTES = [(23.75, 24.60, [(23.75, 'just a tiny bit')]), (32.0, 34.5, [(32.0, 'In one lab test:'), (32.3, 'cold onions sprayed more')]), (40.7, 45.9, [(40.7, 'Sharp knife'), (41.6, '+ slow cuts = less crying')])]

X = -1.6
TOP = 0.17  # the board
SPEAR = 2.15  # how long the blade is
FIRST = 0.80  # where the dull knife takes a side off
FLAT = 0.50  # and where the sharp one leaves it


def onion(z):
    """How wide an onion is at each height: a fat bulb with a dry neck."""
    bulb = 0.98 * max(0.0, 1 - (abs(z + 0.2) / 0.8) ** 2.4) ** 0.55
    neck = 0.12 + 0.5 * math.exp(-4.2 * (z - 0.35)) if z > 0.35 else 0
    return max(bulb, neck)


PROFILE = [(onion(z), z) for z in [-1 + 1.93 * (k / 60) for k in range(61)]] + [(0, 0.90)]


def shell_part(parent, lo=-9, hi=9):
    """An onion, or the part of one between two upright cuts, rings and all."""
    skin = mat('onion skin', (0.36, 0.035, 0.12), 0.26, coat=0.7, vary=(2.2, (0.60, 0.10, 0.22), 0.16, (5, 5, 0.25)), bump=(5, 0.10))
    import bmesh  # only where things are drawn: the sound and the captions import this file too
    g = empty('bulb', parent)
    o = lathe(PROFILE, skin, g, seg=128)
    for at, side in ((lo, -1), (hi, 1)):
        if abs(at) < 1:
            bm = bmesh.new()
            bm.from_mesh(o.data)
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(at, 0, 0), plane_no=(side, 0, 0), clear_outer=True)
            bm.to_mesh(o.data)
            bm.free()
    for at, side in ((lo, -1), (hi, 1)):
        if abs(at) > 1:
            continue
        pale, line = mat('onion flesh', (0.90, 0.74, 0.82), 0.12, sss=0.35, coat=1), mat('onion ring', (0.55, 0.09, 0.30), 0.25, coat=0.6)
        # The cut face, drawn as onions inside onions
        for i in range(15):  # a thick wet layer, a thin skin, and again
            k = (1 - (i // 2) * 0.128) * (0.955 if i % 2 else 1) if i < 14 else 0.10
            if i == 0:
                k = 1.0
            zs = [-1 + 1.95 * j / 70 for j in range(71)]
            half = [(math.sqrt(max(0.0, onion(z) ** 2 - at * at)), z) for z in zs]
            half = [(y, z) for y, z in half if y > 0]
            zc = sum(z for _, z in half) / len(half)
            loop = [(y * k, zc + (z - zc) * k) for y, z in half] + [(-y * k, zc + (z - zc) * k) for y, z in reversed(half)]
            me = bpy.data.meshes.new('ring')
            x = at + side * (0.002 + 0.0025 * i)
            me.from_pydata([(x, y, z) for y, z in loop], [], [tuple(range(len(loop)))])
            _dress(link(bpy.data.objects.new('ring', me), g), line if i % 2 == 0 else pale, False, None)
    return g


class Onion(Egg):
    """Better looking than everyone else in the kitchen, and knows it."""

    radius = staticmethod(lambda z: onion(min(z, 0.45)))

    def _shell(self, shell):
        self.whole = shell_part(self.mid)
        self.once, self.less = shell_part(self.mid, hi=FIRST), shell_part(self.mid, hi=FLAT)
        dry = mat('onion tuft', (0.62, 0.40, 0.18), 0.85)
        for i in range(7):  # hair
            a = TAU * i / 7
            tube([(0.09 * math.cos(a), 0.09 * math.sin(a), 0.86), (0.13 * math.cos(a), 0.13 * math.sin(a), 1.08), ((0.24 + 0.05 * (i % 3)) * math.cos(a) + 0.10, 0.24 * math.sin(a), 1.24 + 0.07 * (i % 2))], 0.04, dry, self.mid, [1.1, 0.9, 0.3])
        for i in range(16):
            a = TAU * i / 16
            tube([(0.12 * math.cos(a), 0.12 * math.sin(a), -0.95), (0.22 * math.cos(a), 0.22 * math.sin(a), -1.0)], 0.012, dry, self.mid)
        ball((0.36, -0.86, -0.30), (0.03, 0.02, 0.03), mat('ink', (0, 0, 0)), self.mid, 12)  # a beauty mark
        ice = mat('frost', (0.88, 0.95, 1.0), 0.55, sss=0.3, bump=(22, 0.6))
        self.frost = empty('frost', self.mid)
        rnd = random.Random(5)
        for i in range(70):
            a, z = rnd.random() * TAU, rnd.uniform(0.42, 0.72)
            r = onion(z)
            ball((r * math.cos(a), r * math.sin(a), z), (0.11, 0.11, 0.05 + 0.05 * rnd.random()), ice, self.frost, 10)
        for i in range(9):
            a = TAU * i / 9 + 0.2
            lathe([(0.045, 0), (0.03, -0.12), (0, -0.20 - 0.12 * rnd.random())], ice, self.frost, (0.62 * math.cos(a), 0.62 * math.sin(a), 0.45), 10)


class Stage(First):
    def __init__(self):
        super().__init__()
        self.onion = Onion('Onion', mat('onion skin lid', (0.42, 0.05, 0.15), 0.3, coat=0.6), blush=(0.55, 0.05, 0.13), iris=(0.10, 0.22, 0.05), arms=True, wide=1.30)
        self.sack = Sack('Sack', mat('sack', (0.80, 0.70, 0.52), 0.95, bump=(60, 0.35), sheen=0.3), blush=(0.80, 0.45, 0.30))
        # The growing cookbook, and the rest of the shelf it wants to join: somewhere for a short sack to stand
        self.books = empty('books')
        for k, (w, h, turn, color) in enumerate(((1.30, 0.24, 0.05, (0.05, 0.16, 0.17)), (1.20, 0.20, -0.09, (0.62, 0.30, 0.05)), (1.12, 0.22, 0.04, (0.50, 0.08, 0.05)))):
            z = (0.12, 0.34, 0.55)[k]
            box((0, 0, z), (w - 0.05, 0.86, h - 0.05), mat('pages', (0.80, 0.72, 0.58), 0.9), 0.01, self.books, (0, 0, turn))
            for side in (-1, 1):
                box((0, 0, z + side * (h / 2 - 0.012)), (w, 0.90, 0.026), mat('cover %d' % k, color, 0.55), 0.012, self.books, (0, 0, turn))
        self.eggs += [self.onion, self.sack]
        maple = photo('board', 'oak_veneer_01', 0.34, (0.58, 0.36, 0.22), rough=0.8, coat=0.2)
        self.board = box((X - 0.15, -0.35, TOP / 2), (4.6, 2.3, TOP), maple, 0.07)
        # Two knives, the same but for the edge
        self.dull, self.sharp = self._knife('dull', (0.30, 0.29, 0.28), 0.50), self._knife('sharp', (0.60, 0.66, 0.74), 0.22)
        # The onion on its own, for the close shots of the knives
        self.macro = empty('macro')
        self.whole, self.lump = shell_part(self.macro, hi=FIRST), shell_part(self.macro, lo=FIRST)
        self.core = shell_part(self.macro, hi=FLAT)
        thin = (FIRST - FLAT) / 3
        self.leaves = [shell_part(self.macro, lo=FIRST - thin * (i + 1), hi=FIRST - thin * i) for i in range(3)]
        self.slices = empty('slices')
        for i in range(4):
            g = shell_part(self.slices, lo=FLAT - 0.02, hi=FLAT + 0.09)
            g.scale = (S * 0.9,) * 3
            g.rotation_euler = (0, 1.35, 0.2 * i)
            g.location = (0.16 * i, 0.10 * (-1) ** i, 0.02 + 0.10 * i - FLAT * S * 0.2)
        self.stone = box((X, -0.5, TOP + 0.11), (2.6, 0.95, 0.22), mat('stone', (0.20, 0.24, 0.27), 0.85, bump=(40, 0.3)), 0.03)
        wet = mat('tear', (0.70, 0.92, 1.0), 0.02, coat=1, alpha=0.42)
        self.wet = [ball((0, 0, -5), 0.05, wet, seg=10) for _ in range(150)]
        rnd = random.Random(3)
        self.seeds = [(rnd.random(), rnd.random(), rnd.random(), rnd.random()) for _ in self.wet]
        self.cry = {e: [Tube(5, 0.050, wet, e.mid, [0.7, 0.9, 1.0, 1.1, 1.5]) for _ in range(2)] for e in (self.pip, self.bruno, self.sack)}
        self._lens(), self._cells(), self._fridge(), self._phone()
        self.puddle = lathe([(0, 0.03), (0.8, 0.03), (1.0, 0.0)], wet, None, (X, 0, 0.0))
        d = bpy.data.lights.new('neon', 'AREA')
        d.size, d.color = 1.6, (1.0, 0.10, 0.14)
        self.neon = link(bpy.data.objects.new('neon', d))

    def _lens(self):
        g = self.lens = empty('lens')
        brass = mat('brass', (0, 0, 0))
        tube([(0.40 * math.cos(a), 0, 0.40 * math.sin(a)) for a in [TAU * k / 24 for k in range(25)]], 0.045, brass, g)
        tube([(0, 0, -0.44), (0, 0, -0.95)], 0.055, mat('handle', (0.07, 0.04, 0.03), 0.4, coat=0.3), g)
        lathe([(0, 0.0), (0.38, 0.0)], mat('lens glass', (0.80, 0.93, 1.0), 0.02, coat=1, alpha=0.16), g).rotation_euler = (math.pi / 2, 0, 0)

    ROWS, COLS = 6, 5

    def _cells(self):
        """What the lens sees: an onion is a wall of tiny water balloons."""
        g = self.cells = empty('cells')
        wall = mat('cell', (0.80, 0.36, 0.60), 0.12, sss=0.4, coat=1, vary=(1.3, (0.93, 0.66, 0.80), 0.3, (1, 1, 1)))
        nuc = mat('nucleus', (0.38, 0.03, 0.20), 0.3, coat=1)
        self.cell = []
        # Seen this close, a dull edge is not an edge at all
        steel = mat('blade dull', (0.30, 0.29, 0.28), 0.5, metal=1)
        self.wedge = box((0, 0, 0), (0.62, 1.5, 4.0), steel, 0.27)
        for r in range(self.ROWS):
            for c in range(self.COLS):
                h = empty('cell', g)
                o = box((0, 0, 0), (0.92, 0.55, 0.60), wall, 0.15, h)
                for f in o.data.polygons:
                    f.use_smooth = True
                ball((0.16 * (-1) ** c, -0.27, 0.05 * (-1) ** r), (0.11, 0.05, 0.10), nuc, h, 16)
                self.cell.append((h, (c - 2) * 0.98 + 0.45 * (r % 2) - 0.2, (r - 2.5) * 0.66, c, r))
        fume = mat('gas', (0.55, 0.95, 0.35), 0.6, emit=0.5, alpha=0.32)
        self.gas = [Tube(7, 0.026, fume, None, [0.2, 0.8, 1.2, 1.3, 1.1, 0.7, 0.1]) for _ in range(9)]

    def fumes(self, t, a, b, n=9, wide=0.5, size=1.0, slow=1.0):
        """Green wisps creeping from `a` to `b`."""
        for i, g in enumerate(self.gas[:n]):
            g.o.hide_render = False
            head = ((t * slow * 0.55 + i * 0.37) % 1.5)
            pts = []
            for k in range(7):
                u = clamp(head - k * 0.12)
                w = wide * (0.3 + u)
                pts.append((lerp(a[0], b[0], u) + w * math.sin(i * 2.4 + u * 4.5 + t) * 0.5, lerp(a[1], b[1], u) - 0.05 * (i % 3), lerp(a[2], b[2], u) + w * 0.25 * math.cos(i * 1.7 + u * 5)))
            fade = smooth(head, 0, 0.15) * (1 - smooth(head, 0.95, 1.4))
            g.set(pts, [size * fade * r + 0.001 for r in (0.2, 0.8, 1.2, 1.3, 1.1, 0.7, 0.1)])

    def _fridge(self):
        g = self.fridge = empty('fridge', None, (X - 0.75, 1.25, 0))
        white = mat('enamel', (0.86, 0.88, 0.86), 0.18, coat=1)
        box((0, 0.45, 2.3), (2.5, 0.1, 4.6), mat('cold', (0.45, 0.78, 1.0), 0.6, emit=0.35), 0, g)
        for x in (-1.32, 1.32):
            box((x, 0.1, 2.3), (0.16, 0.9, 4.7), white, 0.05, g)
        for z in (1.7, 3.0):
            box((0, 0.2, z), (2.5, 0.6, 0.05), mat('shelf glass', (0.70, 0.90, 0.95), 0.05, coat=1), 0.01, g)
        d = self.door = empty('door', g, (-1.38, -0.35, 0))
        box((1.35, -0.08, 2.35), (2.7, 0.24, 4.7), white, 0.10, d)
        tube([(2.45, -0.24, 1.2), (2.45, -0.40, 1.3), (2.45, -0.40, 2.6), (2.45, -0.24, 2.7)], 0.05, mat('steel', (0, 0, 0)), d)

    def _phone(self):
        g = self.phone = empty('phone', None, (X, -1.75, 0))
        g.rotation_euler = (-0.22, 0, 0)
        box((0, 0.03, 0.80), (0.86, 0.07, 1.60), mat('phone', (0.02, 0.02, 0.025), 0.15, coat=1), 0.07, g)
        self.glass = mat('phone glass', (0.10, 0.12, 0.30), 0.3, emit=0.5)
        box((0, -0.012, 0.80), (0.78, 0.01, 1.50), self.glass, 0.02, g)
        pale = mat('phone text', (0.95, 0.97, 1.0), 0.5, emit=2.2)
        text('2:00', 0.30, pale, g, (0, -0.024, 1.16), 'lilita-one', 'CENTER')
        bub = self.bubble = empty('bubble', g, (0, -0.02, 0.76))
        box((0, 0, 0), (0.70, 0.012, 0.36), mat('note', (0.90, 0.93, 1.0), 0.5, emit=1.1), 0.05, bub)
        dark = mat('phone ink', (0.02, 0.02, 0.06), 0.8)
        text('Garlic', 0.105, dark, bub, (-0.30, -0.012, 0.06), 'lilita-one')
        text('u up?', 0.17, dark, bub, (-0.30, -0.012, -0.11), 'lilita-one')

    def _knife(self, name, tone, rough):
        """Pivot at the bolster. The blade runs to the left, edge down."""
        g = empty('knife ' + name)
        steel = mat('blade ' + name, tone, rough, metal=1 if name == 'dull' else 0.45,  # a true mirror only shows the counter, and reads as wood
                     bump=(26, 0.15) if name == 'dull' else None)
        edge = [(0.0, 0.0), (-0.9, -0.02), (-1.5, 0.02), (-1.9, 0.13), (-SPEAR, 0.36)]
        back = [(-SPEAR, 0.40), (-1.7, 0.56), (0.0, 0.60)]
        rim = edge + back
        n = len(rim)
        thick = lambda i: 0.004 if i < len(edge) else 0.03
        v = [(x, -thick(i), z) for i, (x, z) in enumerate(rim)] + [(x, thick(i), z) for i, (x, z) in enumerate(rim)]
        f = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        me = bpy.data.meshes.new('blade')
        me.from_pydata(v, [], f)
        _dress(link(bpy.data.objects.new('blade', me), g), steel, False, None)
        box((0.62, 0, 0.42), (1.25, 0.17, 0.27), mat('handle', (0.07, 0.04, 0.03), 0.4, coat=0.3), 0.06, g)
        for x in (0.25, 0.62, 0.99):
            ball((x, -0.085, 0.42), (0.035, 0.012, 0.035), mat('brass', (0, 0, 0)), g, 12)
        return g

    def only(self, *things):
        super().only(*things)
        for o in (self.board, self.dull, self.sharp, self.slices, self.stone, self.puddle, self.lens, self.cells, self.wedge, self.fridge, self.phone, self.books):
            show(o, o in things)
        for g in self.gas:
            g.o.hide_render = True
        show(self.macro, self.macro in things)
        self.onion.show(self.onion in things)
        for w in self.wet:
            w.location.z, w.rotation_euler.y = -5, 0
        for e in self.cry:
            self.tears(0, 0, e)
        if self.onion in things:
            self.dress()

    def dress(self, cut=0, cold=False):
        """`cut`: 0 untouched, 1 after the dull knife, 2 after the sharp one."""
        for i, o in enumerate((self.onion.whole, self.onion.once, self.onion.less)):
            show(o, i == cut)
        show(self.onion.frost, cold)

    def tears(self, u, t=0.0, who=None):
        """Two streams down the face, `u` of the way to the chin."""
        who = who or self.pip
        for i, c in enumerate(self.cry[who]):
            c.o.hide_render = u <= 0.02
            side = (-1, 1)[i]
            zs = [lerp(-0.08, -0.08 - 0.72 * u, k / 4) for k in range(5)]
            c.set([who.skin(side * (0.27 + 0.05 * k / 4) + 0.012 * math.sin(k * 2 + t * 9), z, 0.02) for k, z in enumerate(zs)], [(0.8 + 0.25 * math.sin(t * 14 - k * 1.7)) * (1.5 if k == 4 else 1) for k in range(5)])

    def spray(self, t, at, src, push, count=150, spread=0.8, size=1.0, last=0.5):
        """Droplets leaving `src` from time `at`, for `last` seconds."""
        for w, (a, b, c, d) in list(zip(self.wet, self.seeds))[:count]:
            q = t - at - a * last
            if q <= 0:
                continue
            v = (push[0] + spread * (b - 0.5) * 2, push[1] + spread * (c - 0.5) * 2, push[2] + spread * (d - 0.3) * 2)
            z = src[2] + v[2] * q - 2.6 * q * q
            w.location = (src[0] + v[0] * q, src[1] + v[1] * q, z if z > 0.03 else -5)
            r = size * (0.4 + 0.9 * d) * smooth(q, 0, 0.06)
            w.scale = (r * 0.045, r * 0.045, r * 0.060)

    def mood(self, red=1.0, cold=0.0, dawn=0.0):
        """An ordinary evening kitchen, and one red lamp behind him that he brought himself. It goes when he does."""
        self.k.light('dawn', to='day', u=0.45 + 0.55 * dawn, centre=(X, 0))
        self.k.key.data.energy *= lerp(0.68, 0.92, dawn)
        self.neon.location = (X - 3.0, 2.4, 2.9)
        aim(self.neon, (X, 0, 0.9))
        self.neon.data.energy = 45 * red
        self.neon.data.color = tuple(lerp(a, b, cold) for a, b in zip((1.0, 0.16, 0.24), (0.45, 0.80, 1.0)))


def ex(**p):
    """Where the onion lives, and how it holds itself."""
    return {**dict(x=X - 0.62, y=-0.35, z=TOP, seated=True, lid=0.46, browa=-0.15, browr=0.25, browh=0.05, smile=0.45, mw=0.16, mx=0.03, teeth=1, roll=-0.07), **p}


def sultry(t, o, *blinks):
    return 0.46 + 0.5 * blink(t, *blinks) - 0.05 * math.sin(t * 1.3)


def grip(p, k, knife, *spots):
    """Hands on the handle of a knife whose pivot and tilt are known."""
    (kx, ky, kz), tilt = k
    knife.location, knife.rotation_euler = (kx, ky, kz), (0, tilt, 0)
    for key, along in zip(('hl', 'hr'), spots):
        u, v = along, 0.42
        p[key] = reach(p, (kx + u * math.cos(tilt) + v * math.sin(tilt), ky - 0.10, kz - u * math.sin(tilt) + v * math.cos(tilt)))
    return p


# ── 1. Him again ──────────────────────────────────────────────────────────
def shot_door(s, t):
    s.only(s.onion, s.board)
    s.mood(1)
    turn = smooth(t, 0.0, 0.35)
    s.onion.pose(**ex(x=X, yaw=0.35 * (1 - turn), roll=lerp(0.10, -0.08, smooth(t, 0, 1.3)), lid=sultry(t, 0, 1.55), lookx=track(t, (0, 0.7), (0.3, 0)), smile=0.5, open=0.32 * say(t, 'onion')))
    return (X, -4.3 + 0.35 * smooth(t, 0, 1.9), 1.05), (X, 0, 0.90), 41, 2.2, None


def shot_pair(s, t):
    s.only(s.onion, s.pip, s.board)
    s.mood(1)
    s.onion.pose(**ex(yaw=0.30, lookx=0.7, lid=sultry(t, 0, 1.2), roll=track(t, (1.3, -0.07), (1.8, 0.05)), browr=0.3 + 0.4 * smooth(t, 1.5, 1.8), open=0.32 * say(1.9 + t, 'onion'), smile=0.5))
    s.pip.act(lambda q: dict(x=X + 0.95, y=-0.30, z=TOP, yaw=track(q, (0, -0.30), (0.9, -0.30), (1.2, 0.35)), lid=0.18 + blink(q, 0.5, 0.75, 1.0, 2.6), eye=1.05, lookx=track(q, (0, -0.8), (0.9, -0.8), (1.2, 0.7)), looky=track(q, (1.0, 0), (1.3, 0.5)), browa=-0.7, browh=0.45, smile=-0.2, mw=0.13 + shiver(q, 0.006), open=0.32 * say(1.9 + q), teeth=1, hl=(-0.55, -0.70, -0.42), hr=(0.55, -0.70, -0.42), roll=0.03 * math.sin(q * 2)), t)
    s.tears(0.6 * smooth(t, 0.2, 2.2), t * 0.3)  # one tear, denied
    s.cry[s.pip][0].o.hide_render = True
    return (X + 0.20, -6.3 + 0.4 * smooth(t, 0, 3.5), 1.45), (X + 0.20, 0, 1.12), 41, 2.6, None


# ── 2. The dull knife ─────────────────────────────────────────────────────
def blade(s, knife, t, dx=0.0, x=FIRST, z=0.0, saw=0.0):
    """The edge at height `z` over the board, cutting straight down at `x` on the onion."""
    knife.location = (s.macro.location.x + 0.95 * x + dx, 1.15 + saw, z)
    knife.rotation_euler = (0.05 * math.sin(saw * 9), 0, math.pi / 2)


def tip(g, fall, x, z=-0.72):
    """Lay a cut piece over on its side, pivoting on its own bottom edge."""
    a = 1.45 * fall
    g.rotation_euler = (0, a, 0)
    # Keep the point (x, z) where it was
    g.location = (x - (x * math.cos(a) + z * math.sin(a)) + 0.10 * fall, 0, z - (-x * math.sin(a) + z * math.cos(a)) - 0.16 * fall)


def bench(s, *things):
    s.only(s.macro, s.board, *things)
    for g in (s.whole, s.lump, s.core, *s.leaves):
        g.location, g.rotation_euler, g.scale = (0, 0, 0), (0, 0, 0), (1, 1, 1)
    s.macro.location, s.macro.scale, s.macro.rotation_euler = (X - 0.45, 0, TOP + 0.84), (0.95,) * 3, (0, 0, 0)
    return (X + 2.55, -4.0, 2.55), (X + 0.22, -0.05, 0.92), 41, 3.4, None


def shot_burst(s, t):
    """A dull knife leans, slips, leans harder, then goes through all at once. That is where the spray comes from."""
    view = bench(s, s.dull)
    s.mood(0.35)
    show(s.core, False), [show(g, False) for g in s.leaves]
    pop = 1.05
    lean = smooth(t, 0.15, 0.95)
    gone = smooth(t, pop, pop + 0.09)
    after = max(0.0, t - pop)
    squash = 0.10 * lean * (1 - gone) - 0.05 * math.exp(-7 * after) * math.sin(34 * after) * (t > pop)
    s.macro.scale = (0.95 * (1 + 0.5 * squash), 0.95 * (1 + 0.5 * squash), 0.95 * (1 - squash))
    s.macro.location.z = TOP + 0.84 * (1 - squash)
    s.macro.rotation_euler = (0, 0.05 * lean * (1 - gone), 0)
    top = TOP + 1.36
    z = lerp(lerp(top + 0.45, top, smooth(t, 0, 0.18)) - 0.34 * lean, TOP + 0.01, gone)
    blade(s, s.dull, t, z=z, saw=0.14 * math.sin(t * 15) * smooth(t, 0.2, 0.4) * (1 - gone))
    tip(s.lump, smooth(t, pop + 0.05, pop + 0.42), FIRST)
    s.spray(t, pop - 0.02, (X + 0.36, -0.35, 1.05), (0.5, -1.1, 1.6), spread=1.5, size=0.42, last=0.35)
    kick = 0.05 * math.exp(-9 * after) * math.sin(50 * after) * (t > pop)
    (x, y, h), aim_, *rest = view
    return ((x, y + 0.25 * lean, h + kick), aim_, *rest)


def sob(e, t, k, **p):
    """Everybody within reach goes down with it."""
    return {**dict(lid=0.42 + 0.5 * blink(t, 0.4 + k, 0.8 + k, 2.9 + k, 5.6 + k, 8.0 - k), browa=-1, browh=0.4, smile=-0.8, mw=0.13, open=0.10 + 0.07 * math.sin(t * 9 + k * 5), sq=0.022 * math.sin(t * 14 + k * 4), looky=-0.1), **p}


def shot_group(s, t):
    s.only(s.onion, s.pip, s.board, s.dull, s.bruno, s.sack, s.books)
    s.books.location = (X + 0.74, 1.35, 0)
    s.dress(cut=1)
    s.mood(1)
    g = 7.2
    s.dull.location = (X + 0.22, -0.55, TOP + SPEAR - 0.16)  # it slipped, and it missed
    s.dull.rotation_euler = (0, -math.pi / 2 + 0.10 + settle(t, 0.0, 0.20, 26, 2.6), 0)
    s.onion.pose(**ex(x=X - 0.62, y=-0.55, yaw=track(t, (1.8, 0.25), (2.2, 0.0), (5.5, 0.0), (5.8, -0.35)), lookx=track(t, (1.8, 0.7), (2.2, 0), (3.8, 0), (4.0, 0.8), (5.4, 0.8), (5.8, -0.6)), looky=track(t, (5.5, 0), (5.8, 0.6)), lid=sultry(t, 0, 1.5, 3.9, 7.0), browr=0.35 + 0.45 * smooth(t, 4.0, 4.3), roll=track(t, (2.0, -0.07), (2.6, 0.06)), open=0.32 * say(g + t, 'onion')))
    s.spray(t, -0.30, (X - 0.20, -0.9, 1.10), (1.4, -0.7, 1.5), 90, 1.0, 0.32, 0.6)
    s.pip.act(lambda q: sob(s.pip, q, 0.0, x=X + 0.98 + 0.52 * smooth(q, 3.8, 4.1), y=-0.60, z=TOP, yaw=-0.20, lookx=-0.7, looky=track(q, (0, 0), (2.0, 0)), lid=0.34 + 0.5 * blink(q, 0.3, 1.8, 3.0, 4.6, 6.6), browa=lerp(-1, -0.7, smooth(q, 4, 5)), open=max(0.44 * say(g + q), 0.10), teeth=1, hl=(-0.60, -0.70, -0.38), hr=(0.62, -0.68, -0.38)), t)
    s.bruno.pose(**sob(s.bruno, t, 0.3, x=X - 1.35, y=0.75, z=0.55, seated=True, lookx=0.4))
    brave = smooth(t, 5.4, 5.8)
    s.sack.pose(**sob(s.sack, t, 0.6, x=X + 0.74, y=1.25, z=0.68 + 0.12 * hop(t, 4.05, 4.35, 1), seated=True, lookx=track(t, (5.4, -0.3), (5.7, 0), (7.0, 0), (7.2, 0.8)), lid=0.36 + 0.5 * blink(t, 0.9, 3.4, 6.4), browa=lerp(-1, 0.1, brave), browh=lerp(0.4, 0.2, brave), smile=lerp(-0.8, -0.1, brave), mw=0.16, open=max(0.40 * say(g + t, 'sack'), 0.10 * (1 - brave)), teeth=1, sq=0.02 * math.sin(t * 14)))
    s.tears(1.0, t), s.tears(1.0, t + 0.4, s.bruno), s.tears(1.0, t + 0.8, s.sack)
    d = smooth(t, 5.0, 6.2)
    return (lerp(X - 0.12, X + 0.25, d), lerp(-7.4, -5.6, d), lerp(1.75, 2.0, d)), (lerp(X - 0.12, X + 0.25, d), 0, lerp(1.35, 1.60, d)), 41, 2.8, None


# ── 3. The investigation ──────────────────────────────────────────────────
def shot_detect(s, t):
    s.only(s.pip, s.lens, s.board)
    s.mood(0.8)

    def f(q):
        up = smooth(q, 0.10, 0.45)
        p = dict(x=X + 0.2, y=-0.4, z=TOP, yaw=-0.12, lid=0.30, lidr=lerp(0.30, 0.06, up), eye=1.02, lookx=-0.5, looky=-0.25, browa=0.6, browr=0.9, browh=0.3, smile=-0.05, mw=0.13, open=0.34 * say(16.1 + q), teeth=1, hl=(-0.62, -0.68, -0.36))
        at = (X + 0.40, -1.20, lerp(-0.1, 0.42, up))
        s.lens.location, s.lens.rotation_euler = (at[0] - 0.05, at[1], at[2] + 0.78), (0, 0.06, 0)
        p['hr'] = reach(p, (at[0], at[1] + 0.05, at[2] - 0.02))
        return p

    s.pip.act(f, t)
    s.tears(0.9, t)
    return (X + 0.15, -4.7 + 0.5 * t, 1.35), (X + 0.15, 0, 1.20), 41, 2.4, None


def shot_cells(s, t):
    """Inside the onion. The knife is the size of a building."""
    s.only(s.cells, s.wedge)
    s.mood(0.55)
    s.cells.location, s.cells.rotation_euler = (X, 0, 1.75), (0, 0, 0)
    down = 1.55 * smooth(t, 0.05, 1.15) + 0.35 * smooth(t, 1.3, 3.2)
    edge = 4.05 - down  # height of the cutting edge
    for h, x, z, c, r in s.cell:
        near = math.exp(-(x / 0.55) ** 2)
        hit = clamp((z + 1.75 + 0.34 - edge) / 0.7) * near
        burst = smooth(hit, 0.35, 0.8)
        side = 1 if x > 0 else -1
        h.location = (x * 0.92 + side * 0.34 * smooth(z + 1.75, edge - 0.5, edge + 0.4) * math.exp(-abs(x)), 0.02 * math.sin(c * 3 + t * 2), z * 0.95 - 0.20 * hit)
        h.scale = (1 + 0.25 * hit * (1 - burst) - 0.35 * burst, 1, 1 - 0.30 * hit - 0.45 * burst)
        h.rotation_euler = (0, side * 0.5 * burst + 0.03 * math.sin(t * 2 + r), 0)
    s.wedge.location = (X, 0.1, edge + 2.0)
    s.spray(t, 0.55, (X, -0.5, 2.6), (0, -0.6, 1.2), 60, 1.1, 1.0, 0.9)
    if t > 1.0:
        s.fumes(t - 1.0, (X, -0.55, 2.0), (X + 0.35, -1.3, 3.6), 6, 0.9, 1.5, 0.9)
    return (X, -4.6 + 0.10 * t, 1.85), (X, 0, 1.85), 41, 3.6, None


def shot_cologne(s, t):
    s.only(s.onion, s.board)
    s.dress(cut=1)
    s.mood(1)
    s.onion.pose(**ex(x=X, yaw=0.12, lid=sultry(t, 0, 1.9), lookx=track(t, (0, 0.6), (0.4, 0)), browr=0.7, roll=lerp(0.02, -0.10, smooth(t, 0, 1.2)), smile=0.6, open=0.32 * say(21.0 + t, 'onion')))
    s.fumes(t + 0.9, (X - 0.1, -0.4, 1.25), (X + 1.0, -1.2, 1.9), 7, 0.6, 0.8, 0.7)
    return (X, -3.9 + 0.12 * t, 1.12), (X, 0, 1.0), 41, 2.2, None


def shot_wash(s, t):
    shot = shot_sting(s, 1.20 + 1.3 * t, 25.10 - 1.20 / 1.3, 1.3)
    return shot


def shot_chem(s, t):
    """He thinks this is going well."""
    s.only(s.onion, s.board)
    s.dress(cut=1)
    s.mood(1)
    u = t / 0.5
    s.onion.pose(**ex(x=X, yaw=-0.10, lid=0.44 + 0.02 * u, lidr=0.44 + 0.56 * track(u, (0.72, 0), (0.80, 1), (0.93, 1), (1.0, 0)), lookx=0, browr=0.8, roll=lerp(0.08, -0.06, smooth(u, 0, 0.7)), smile=0.7, open=0.32 * say(24.6 + t, 'onion')))
    s.fumes(2 * u + 0.6, (X - 0.1, -0.4, 1.25), (X + 1.0, -1.2, 1.9), 5, 0.6, 0.7, 0.7)
    return (X, -3.5 + 0.12 * u, 1.10), (X, 0, 1.0), 41, 2.2, None


def shot_why(s, t):
    """The first true thing either of them has said."""
    s.only(s.onion, s.pip, s.board)
    s.dress(cut=1)
    s.mood(0.6)
    q = 28.2 + t
    soft = smooth(q, 28.31, 28.36)  # he means it
    same = smooth(q, 28.40, 28.42)  # and that lands on an egg
    real = t * 22  # near enough film time, for the small movements
    s.onion.pose(**ex(x=X - 0.66, y=-0.40, yaw=0.30, lookx=lerp(0.8, 0.1, soft) + 0.7 * same, looky=-0.5 * soft * (1 - same), lid=lerp(0.40, 0.24, soft) + 0.5 * blink(real, 2.3, 5.2), browa=lerp(-0.1, -0.8, soft), browr=lerp(0.4, -0.8, soft), browh=0.15, smile=lerp(0.25, -0.25, soft), roll=lerp(0.02, -0.06, soft), open=0.32 * say(q, 'onion')))
    s.pip.act(lambda r: dict(x=X + 0.88, y=-0.42, z=TOP, yaw=-0.34 + 0.34 * same, lid=lerp(0.12, 0.34, soft) + 0.5 * blink(real, 1.7, 4.4), lookx=lerp(-0.8, 0.0, same), looky=-0.25 * same, browa=lerp(0.9, -0.5, soft), browh=lerp(0.1, 0.35, soft), smile=lerp(-0.4, -0.1, soft), mw=0.14, open=0.40 * say(q), teeth=1, sq=0.05 * (1 - soft), hl=lerp3((-0.86, -0.60, 0.20), (-0.60, -0.70, -0.42), soft), hr=lerp3((0.86, -0.60, 0.20), (0.60, -0.70, -0.42), soft)), t)
    s.tears(0.5, real)
    push = smooth(t, 0, 0.30)
    if 28.35 < q < 28.408:  # his close-up
        return (X - 0.45, -3.9 - 0.4 * push, 1.10), (X - 0.62, 0, 0.98), 41, 2.2, None
    if q >= 28.408:  # and the egg's
        return (X + 0.72, -4.4, 1.22), (X + 0.84, 0, 1.08), 41, 2.2, None
    return (X + 0.17, lerp(-6.2, -5.6, push), 1.40), (X + 0.17, 0, 1.08), 41, 2.6, None


def shot_sting(s, t, at=23.3, k=1.0):
    """Follow the gas to an eye, and see why the eye does what it does."""
    s.only(s.pip)
    s.mood(0.7)
    hit = 0.75
    wash = smooth(t, 1.25, 1.9)
    s.pip.act(lambda q: dict(x=X, y=-0.4, yaw=0.10, lid=track(q, (0, 0.08), (hit, 0.08), (hit + 0.10, 0.60), (1.25, 0.45), (2.3, 0.15)) + 0.4 * blink(q, 1.05, 1.75), eye=1.14, lookx=track(q, (0, -0.9), (hit, -0.2), (2.0, 0)), looky=track(q, (0, 0.2), (2.0, 0)), browa=-0.8, browh=0.5, smile=lerp(-0.4, 0.2, smooth(q, 1.9, 2.4)), mw=0.13, open=0.34 * say(at + q / k), teeth=1, hl=(-0.7, -0.6, -0.4), hr=(0.7, -0.6, -0.4)), t)
    s.fumes(t + 0.7, (X - 1.5, -1.3, 1.1), (X - 0.05, -1.05, 1.65), 6, 0.35 + 0.5 * wash, 0.55 * (1 - smooth(t, 1.7, 2.5)) + 0.01, 1.0)
    s.tears(wash, t)
    return (X - 0.04, -3.3 + 0.1 * t, 1.36), (X - 0.04, 0, 1.30), 41, 2.2, None


def shot_sad(s, t):
    """A large man learns something about himself."""
    s.only(s.sack)
    s.mood(0.6)
    think = smooth(t, 0.9, 1.3)
    s.sack.pose(x=X, y=-0.2, seated=True, lid=0.22 + 0.6 * blink(t, 0.5, 1.85), lookx=track(t, (0.4, 0.5), (0.9, 0), (1.4, 0), (1.5, -0.8), (1.75, 0)), looky=track(t, (0, 0.5), (0.8, 0.0), (1.7, 0), (1.9, -0.4)), browa=lerp(-0.9, -0.3, think) - 0.6 * smooth(t, 1.55, 1.8), browh=0.4 + 0.3 * think, smile=track(t, (0.8, -0.3), (1.2, 0.30), (1.55, 0.30), (1.80, -0.40)), mw=0.15, open=0.36 * say(26.2 + t, 'sack'), teeth=1)
    s.tears(0.9 * (1 - smooth(t, 0.2, 1.4)), t, s.sack)
    return (X, -4.3 + 0.35 * t / 2.3, 1.10), (X, 0, 0.95), 41, 2.4, None


# ── 4. Chilled ────────────────────────────────────────────────────────────
def shot_cold(s, t):
    s.only(s.onion, s.pip, s.board, s.fridge, s.bruno)
    s.dress(cut=1, cold=True)
    s.mood(0.35, cold=0.6)
    g = 28.5
    opening = smooth(t, 0.8, 2.1)
    s.door.rotation_euler = (0, 0, -1.9 * opening)
    out = smooth(t, 1.7, 2.6)
    s.onion.show(t > 0.8)
    if t > 0.8:
        s.dress(cut=1, cold=True)
    s.onion.pose(**ex(x=X - 0.85, y=lerp(1.15, -0.30, out), z=lerp(0.30, TOP, out), roll=0.10 * math.sin(t * 10) * (0 < out < 1) - 0.04, lid=track(t, (1.8, 1.0), (2.4, 0.46)) + 0.5 * blink(t, 4.7), yaw=0.05, lookx=track(t, (3.9, 0), (4.4, 0.6)), browa=-0.5, browr=None, browh=0.1, smile=0.2, open=0.32 * say(g + t, 'onion')))
    s.fumes(t, (X - 0.9, 0.5, 0.4), (X - 0.5, -1.2, 0.5), 0)
    melt = smooth(t, 4.2, 4.6)
    s.pip.act(lambda q: dict(x=X + 0.85, y=-0.45, z=TOP, yaw=track(q, (1.3, 0), (1.7, -0.4)), lid=0.26 + 0.5 * blink(q, 0.7, 3.4), lookx=track(q, (1.2, 0), (1.6, -0.9)), browa=lerp(0.3, -0.7, smooth(q, 3.5, 4.5)), browh=0.4, browr=lerp(0.6, -0.7, smooth(q, 3.4, 4.5)), smile=lerp(0.4, -0.1, smooth(q, 2.0, 4.0)), mw=0.14, open=0.34 * say(g + q), teeth=1, hl=(-0.62, -0.68, -0.36), hr=lerp3((0.90, -0.45, 0.25), (0.62, -0.68, -0.36), smooth(q, 1.6, 2.0))), t)
    s.tears(0.7 * melt, t)
    s.bruno.pose(x=X + 0.15, y=0.70, z=0.45, seated=True, lookx=track(t, (1.5, 0.6), (1.9, -0.8), (4.4, -0.8), (4.7, 0)), lid=0.15 + blink(t, 2.2), eye=1.08, browa=-1 * smooth(t, 2.6, 3.4), browh=0.5, smile=lerp(-0.2, 0.55, smooth(t, 3.0, 4.6)), mw=0.15, open=0.50 * say(g + t, 'bruno'), teeth=1, sq=0.02 * math.sin(t * 15) * melt)
    s.tears(smooth(t, 3.4, 4.6), t, s.bruno)
    return (X - 0.02, -7.4 + 0.9 * smooth(t, 1.8, 5.0), 1.65), (X - 0.02, 0, 1.35), 41, 2.8, None


def lerp3(a, b, u):
    return tuple(lerp(p, q, clamp(u)) for p, q in zip(a, b))


def shot_worse(s, t):
    """The fire hose."""
    s.only(s.onion, s.pip, s.board, s.puddle)
    s.dress(cut=1, cold=True)
    s.mood(0.9, cold=0.85)
    g = 34.6
    s.puddle.location, s.puddle.scale = (X + 1.4, -0.4, TOP), (0.2 + 1.5 * smooth(t, 0.4, 2.8), 0.2 + 0.7 * smooth(t, 0.4, 2.8), 1)
    s.onion.pose(**ex(x=X - 0.95, yaw=0.45, lookx=0.8, lid=sultry(t, 0, 2.0), smile=0.35, sq=settle(t, 0.15, 0.12) if t > 0.15 else -0.12 * smooth(t, 0, 0.14)))
    # Droplets are recycled so that it does not stop
    for w, (a, b, c, d) in zip(s.wet, s.seeds):
        life = 0.62
        q = (t - 0.15 - a * life)
        if q < 0 or q - q % life > 1.7:
            continue
        q %= life
        u = q / life
        w.location = (X - 0.55 + 2.0 * u, -0.85 + 1.1 * (c - 0.5) * u, 0.95 + 0.75 * math.sin(math.pi * u * 0.8) * (0.35 + b * 1.1) - 0.35 * u)
        r = 0.25 + 0.75 * d ** 2  # mostly mist, a few fat drops
        w.scale = (r * 0.085, r * 0.032, r * 0.032)
        w.rotation_euler.y = 0.9 * u - 0.5
    back = 0.55 * smooth(t, 0.4, 2.4)
    wet = 0.3 < t < 2.7
    s.pip.act(lambda q: dict(x=X + 0.85 + back, y=-0.30, z=TOP, yaw=-0.25, roll=0.22 * smooth(q, 0.3, 0.6) * (1 - smooth(q, 2.6, 2.9)) + shiver(q, 0.012) * wet, lid=0.62 if wet else 0.2 + blink(q, 2.95), eye=1.05, browa=-1, browh=0.4, smile=-0.6, mw=0.17, open=max(0.5 * say(g + q), 0.12 * wet), teeth=1, hl=(-0.75, -0.75, 0.05 + 0.10 * math.sin(q * 19)), hr=(0.55, -0.85, 0.20 + 0.10 * math.sin(q * 17)), fl=(0, 0.10 * math.sin(q * 16), 0), fr=(0, -0.10 * math.sin(q * 16), 0)), t)
    s.tears(1.0, t)
    return (X + 0.22, -7.2, 1.50), (X + 0.22, 0, 1.18), 41, 2.8, None


# ── 4. The sharp one ──────────────────────────────────────────────────────
def shot_hone(s, t0):
    s.only(s.pip, s.stone, s.sharp, s.board)
    s.mood(0.35)
    t = t0 * 1.29 / 2.75 if t0 < 2.75 else 1.29 + (t0 - 2.75)  # the stone is slow; the look afterwards is not
    
    def f(q):
        w = 0.5 + 0.5 * math.cos(TAU * min(q, 1.29) / 0.43)
        up = smooth(q, 1.30, 1.65)
        p = dict(x=X + 0.62, y=0.42, z=TOP + 0.12, yaw=-0.10, lid=0.36, lookx=lerp(-0.5, 0, up), looky=lerp(-0.6, 0.1, up), browa=0.7, browh=-0.05, smile=-0.05, mw=0.14, open=0.34 * say(37.3 + t0), teeth=1, sq=-0.04 * w)
        grip(p, ((X + lerp(0.75, 0.25, w) + 0.30 * up, -0.62 - 0.10 * up, TOP + 0.24 + 0.12 * up), 0.03 + 0.16 * up), s.sharp, 0.35, 0.80)
        return p

    s.pip.act(f, t)
    s.sharp.rotation_euler = (0.55 * (1 - smooth(t, 1.3, 1.6)), 0.03 + 0.16 * smooth(t, 1.30, 1.65), 0)
    return (X + 0.2, -5.4 + 0.12 * t0, 2.35), (X + 0.2, 0, 1.12), 40, 2.6, None


def shot_clean(s, t):
    """The same bench. This time the edge does the work, and nothing flies."""
    view = bench(s, s.sharp)
    s.mood(0.15, dawn=0.5)
    show(s.whole, False), show(s.lump, False)
    beat = 1.12
    n = min(2, int(t / beat))
    q = t - n * beat
    thin = (FIRST - FLAT) / 3
    down, up = smooth(q, 0.12, 0.74), smooth(q, 0.84, 1.10)
    if n == 2:
        up = 0
    z = lerp(TOP + 1.50, TOP + 0.01, down) + 1.49 * up
    blade(s, s.sharp, t, x=FIRST - thin * (n + 1) - 0.0 * up, dx=-0.095 * up, z=z, saw=0.42 - 0.62 * down + 0.62 * up)
    for i, g in enumerate(s.leaves):
        done = t - i * beat - 0.56  # it starts to lean before the blade is all the way down
        fall = smooth(done, 0.0, 0.46)
        tip(g, fall, FIRST - thin * i)
        g.location = (g.location[0] + fall * (0.62 - 0.30 * i), g.location[1] - 0.10 * i * fall, g.location[2] + 0.07 * i * fall)
    return view


def shot_dry(s, t):
    s.only(s.pip)
    s.mood(0.2, dawn=0.35)
    s.tears(0)
    s.pip.act(lambda q: dict(x=X, y=-0.4, lid=lerp(0.92, 0.10, smooth(q, 0.12, 0.35)) + blink(q, 0.75, 1.0), eye=1.10, lookx=track(q, (1.05, 0), (1.15, -0.7), (1.35, -0.7), (1.45, 0.7)), browa=-0.3, browh=0.8, smile=lerp(-0.1, 0.35, smooth(q, 0.9, 1.4)), mw=0.11, hl=lerp3((-0.65, -0.70, -0.35), (-0.33, -0.86, -0.02), smooth(q, 0.35, 0.6)), hr=(0.65, -0.70, -0.40)), t)
    return (X, -3.9 + 0.2 * t, 1.18), (X, 0, 1.13), 41, 2.2, None


# ── 5. The end of it ──────────────────────────────────────────────────────
def shot_nothing(s, t):
    s.only(s.onion, s.board, s.slices)
    s.dress(cut=2)
    s.mood(0.55, dawn=0.35)
    s.slices.location = (X + 0.85, -0.55, TOP)
    g = 47.9
    drop = smooth(t, 0.9, 1.6)
    s.onion.pose(**ex(x=X - 0.30, yaw=-0.50, lid=lerp(0.40, 0.10, drop) + blink(t, 1.45, 2.9), eye=1 + 0.06 * drop, lookx=0.75, browa=lerp(0.1, -0.8, drop), browr=None, browh=0.15, smile=lerp(0.1, -0.45, drop), roll=0.05 * drop, open=0.34 * say(g + t, 'onion')))
    return (X - 0.10, -4.4 + 0.3 * smooth(t, 0, 3.4), 1.08), (X - 0.10, 0, 0.92), 41, 2.4, None


def shot_leave(s, t):
    """Walks out of the light with dinner under one arm."""
    s.only(s.onion, s.pip, s.board, s.slices)
    s.dress(cut=2)
    s.mood(0.45, dawn=lerp(0.4, 0.9, smooth(t, 0, 4.4)))
    g = 51.3
    s.onion.pose(**ex(x=X - 0.75, y=0.45, yaw=0.45, lookx=0.8, lid=0.10 + blink(t, 1.2, 3.4), eye=1.08, browa=-0.9, browr=None, browh=0.2, smile=-0.4, roll=0.08 * smooth(t, 1.6, 1.9), open=0.50 * say(g + t, 'onion'), sq=0.05 * smooth(t, 1.6, 1.8)))
    walk = track(t, (0, 0), (3.0, 1.15), (5.2, 1.15), (6.0, 1.5))
    going = t < 3.0 or t > 5.2
    step = lambda q, o: max(0.0, math.sin(q * 11 + o)) * (q < 3.0 or q > 5.2)
    s.slices.location, s.slices.rotation_euler = (X + 0.55 + walk + 0.28, -1.05, TOP + 0.62 + 0.03 * abs(math.sin(t * 11)) * going), (0, 0.15, 0)
    s.pip.act(lambda q: dict(x=X + 0.30 + track(q, (0, 0), (3.0, 1.15), (5.2, 1.15), (6.0, 1.5)), y=-0.85, z=TOP * 0 + TOP, yaw=0.30, roll=0.05 * math.sin(q * 11) * (q < 3.0 or q > 5.2), lid=0.38 + 0.5 * blink(q, 2.2, 4.5), lookx=track(q, (3.2, 0.4), (3.6, 0.0)), browa=0.15, browh=0.1, browr=0.4, smile=0.4 + 0.3 * smooth(q, 4.7, 5.0), mw=0.15, mx=0.03, open=0.34 * say(g + q), teeth=1, hl=(-0.80, -0.45, -0.45), hr=(0.62, -0.70, -0.20), fl=(0, 0.12 * math.cos(q * 11) * (q < 3.0 or q > 5.2), 0.10 * step(q, 0)), fr=(0, -0.12 * math.cos(q * 11) * (q < 3.0 or q > 5.2), 0.10 * step(q, math.pi))), t)
    follow = 0.15 + 0.60 * smooth(t, 0.5, 3.2)
    return (X + 0.35 + follow, -6.3, 1.45), (X + 0.35 + follow, 0, 1.10), 41, 2.8, None


def shot_text(s, t):
    """Two in the morning."""
    lit = smooth(t, 0.55, 0.62)
    if t < 1.95:
        s.only(s.phone)
        s.k.light('night', centre=(X, 0))
        s.neon.data.energy = 0
        s.phone.location.x = X + 0.012 * math.sin(t * 90) * (0.55 < t < 0.95 or 1.15 < t < 1.5)
        s.glass.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0.9 * lit
        mat('phone text', None).node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 2.2 * lit
        show(s.bubble, t > 0.72)
        s.bubble.scale = (min(1, track(t, (0.72, 0.6), (0.86, 1.0, 'back'))),) * 3
        return (X, -4.35 + 0.15 * t, 0.98), (X, -1.6, 0.74), 41, 2.4, None
    # The same phone, from the other side of the pillow
    s.only(s.k.carton, s.pip, s.bruno, s.pearl)
    s.k.light('night', centre=(X, 0))
    s.k.key.data.energy *= 0.22
    s.k.fill.data.energy *= 0.4
    s.neon.location, s.neon.data.color = (X, -2.6, 0.7), (0.55, 0.66, 1.0)
    aim(s.neon, (X, 0.0, 1.0))
    q = t - 1.95
    s.neon.data.energy = track(q, (2.75, 60), (2.85, 6), (4.0, 6), (4.05, 60))  # face down, until it buzzes again
    from kitchen import cup
    seat = lambda c, r: dict(zip('xyz', cup(c, r)), seated=True)
    for e, c in ((s.bruno, 0), (s.pearl, 2)):
        e.pose(**seat(c, 0), lid=1, roll=0.10 * (c - 1), browh=-0.2, smile=0.1, mw=0.10, open=0.06 + 0.05 * math.sin(t * 2.2 + c), sq=0.02 * math.sin(t * 2.2 + c))
    q = t - 1.95
    s.pip.pose(**seat(1, 0), lid=track(q, (0.25, 1.0), (0.40, 0.12), (2.6, 0.12), (2.75, 0.5), (3.0, 0.5), (3.25, 1.0)), lidr=track(q, (0.25, 1.0), (0.80, 1.0), (0.95, 0.12), (2.6, 0.12), (2.75, 0.5), (3.0, 0.5), (3.25, 1.0), (4.45, 1.0), (4.60, 0.10)), eye=1.06, looky=track(q, (0, -0.8), (1.3, -0.8), (1.5, 0), (2.3, 0), (2.45, -0.8), (5.0, -0.8), (5.12, 0)), lookx=0, browa=-0.4, browh=0.4, browr=0.3, smile=-0.25, mw=0.12, open=0.30 * say(57.3 + t))
    return (X, -4.5 + 0.12 * q, 1.35), (X, 0, 1.10), 41, 2.4, None


SHOTS = [
    ('door', 0.0, 1.90, shot_door),
    ('pair', 1.90, 5.40, shot_pair),
    ('burst', 5.40, 7.20, shot_burst),
    ('group', 7.20, 16.10, shot_group),
    ('detect', 16.10, 17.35, shot_detect),
    ('cells', 17.35, 21.00, shot_cells),
    ('cologne', 21.00, 23.30, shot_cologne),
    ('sting', 23.30, 24.60, shot_sting),
    ('chem', 24.60, 25.10, shot_chem),
    ('wash', 25.10, 26.20, shot_wash),
    ('sad', 26.20, 28.20, shot_sad),
    ('why', 28.20, 28.50, shot_why),
    ('cold', 28.50, 34.60, shot_cold),
    ('worse', 34.60, 37.30, shot_worse),
    ('hone', 37.30, 42.60, shot_hone),
    ('clean', 42.60, 46.30, shot_clean),
    ('dry', 46.30, 47.90, shot_dry),
    ('nothing', 47.90, 51.30, shot_nothing),
    ('leave', 51.30, 57.30, shot_leave),
    ('text', 57.30, 65.30, shot_text),
]
END = 67.50  # absolutely not. Then it buzzes again, and somebody else is awake
COVER = ('pair', 'group', 'detect', 'cologne', 'why', 'cold', 'worse')  # talk scenes: the camera cuts to whoever has the line
# The owner, December 23: the opening and the scene changes were too fast. Every new picture now lands before its line does.
cut = Cut(say, start=0.45, beats={1.90: 0.10, 5.40: 0.40, 7.20: 1.75, 12.75: 0.10, 16.10: 0.15, 17.35: 0.0, 21.00: 0.25, 23.30: 0.35, 24.60: 0.35, 25.10: 0.30, 26.20: 0.40, 28.20: 0.35, 28.35: -0.9, 28.40: 0.10, 28.50: 0.25, 30.60: 1.65, 34.60: 0.12, 37.30: 0.45, 42.60: 0.45, 46.30: 2.70, 47.90: 1.45, 51.30: 0.30, 57.30: 0.40, 60.20: 1.75, 62.10: 0.40}, gaps=[
    0.0, 0.22, 0.22, 0.25, 0.32, 0.22, 0.20, 0.10, 0.22, 0.12, 0.18, 0.18, 0.22, 0.20, 0.20, 0.32, 0.22, 0.20, 0.15, 0.28, 0.08, 0.20, 0.35, 0.20, 0.25, 0.26, 0.28, 0.30, 0.10])
LINES, SHOTS, NOTES, END = cut.apply(LINES, SHOTS, NOTES, END)

FACTS = 'facts/pip-st1-onion.md'
UNDERSTAND = [
    'Pip is an egg who keeps going back to an onion that makes him cry, and will not admit it',
    'Cutting pops the cells, a gas comes out, and in your eye it turns into acid. Tears are there to wash it out',
    'Putting the onion in the cold made it worse',
    'What works tonight: a sharp knife and slow cuts',
    'It ends with garlic writing to Pip at night, so there is a next problem',
]
TRACK, TRACK_FROM = 'sexy-time', 5.6  # the onion brought his own music, and it stops when the knife goes wrong


def cues(real):
    """Only what is seen in the cartoon (flat/pip/onion.js), recorded from the real thing. Film time.

    The song is the onion's own: it leaves whenever he loses the room, and comes back when he does.
    """
    at = lambda t, name, db=0.0, pan=0.0: real.at(cut.story(t), name, db, pan)
    song = lambda a, b, db=0.0: real.music(cut.story(a), cut.story(b), db - 3)
    on, off = [t for t, _ in LINES], [t + len(m) / 24 for t, _, m in say.lines]
    shot = {s[0]: s[1] for s in SHOTS}
    pop, door, hum = cut.play(6.45), off[17] + 0.28, cut.play(30.6)
    # The first cut
    song(0, pop - 0.40)
    at(shot['burst'] + 0.02, 'blade-whoosh', -12), at(pop - 0.55, 'press-through', -10), at(pop - 0.01, 'chop', 0), at(pop + 0.02, 'spray', -9, 0.3), at(pop + 0.30, 'soft-chop', -16, 0.4)
    song(on[4] + 0.55, on[6])  # "I'm just lying here"
    cells = on[7] - 0.10
    at(cells - 0.55, 'press-through', -9), at(cells + 0.15, 'spray', -13)
    song(on[8] - 0.15, on[9] - 0.05), at(on[9] + 0.62, 'splash', -12)
    song(on[10] - 0.05, off[10] + 0.10), at(on[11] + 0.05, 'splash', -13, -0.3), at(on[11] + 0.75, 'splash', -15, 0.3)
    song(on[13] - 0.2, off[13] + 0.05, -3)
    song(on[15], off[15] - 0.02, -4)
    for i in range(4):
        at(on[15] + (0.44 + 0.10 * i) * (off[15] - on[15]), 'steel', -21, 0.5 * (-1) ** i)
    at(on[16] + 0.55 * (off[16] - on[16]), 'steel', -20)
    # Twelve hours in the cold, and he comes out with his own music
    at(door - 0.03, 'fridge-door', -4), at(door + 0.25, 'fridge-hum', -20), at(hum + 0.02, 'fridge-door', -13)
    song(hum + 0.10, off[19] + 0.03)
    at(off[19] + 0.06, 'spray', -5), at(off[19] + 0.12, 'splash', -5, 0.3), at(off[19] + 0.85, 'splash', -9, 0.3)
    dull = on[21]
    turn = lambda k: dull + (off[21] - dull) * k  # "Wait. It's the knife!" then what a dull one does
    at(dull + 0.02, 'steel', -18), at(turn(0.60), 'press-through', -8), at(turn(0.84), 'spray', -11)
    at(on[22] + 0.30 * (off[22] - on[22]), 'sharpen', -15)
    c = shot['clean']
    for i in range(3):
        at(c + 0.80 * i + 0.10, 'swish', -20, 0.2), at(c + 0.80 * i + 0.50, ('soft-chop', 'chop-2', 'soft-chop')[i], -8, 0.2)
    song(c, on[23] - 0.25, -4)
    # Leaving, and two in the morning
    song(on[24], off[26] + 0.7, -5)
    for t in (cut.play(57.85), cut.play(57.85) + 0.6, cut.play(63.25)):
        at(t, 'phone-buzz', -8)
    song(cut.play(58.02) + 0.30, on[27] - 0.06), song(off[28] + 0.45, END)
    # The gags, each with one real sound (the owner, December 23: "some fitting sound effects")
    at(off[10] + 0.02, 'bell', -13)            # "That's called chemistry."
    at(off[19] + 0.02, 'scratch', -5)          # he has not changed
    at(on[20] - 0.02, 'crowd-gasp', -13)
    for t in (shot['dry'] + 0.15, shot['dry'] + 1.05):
        at(t, 'cricket', -6)                   # nothing
    at(off[26] + 0.04, 'rimshot', -10)         # "That was the problem."
    at(shot['text'] + 0.05, 'ding', -7)        # "u up?"


BAND = dict(low='vibes', lead='saxello', top='vibes', bed='bowed vibes')  # a bar at closing time


def score(m, a):
    m = cut.mix(m)
    mu = lambda t, x, g=1.0, p=0.0: m.put('music', t, x, g, p)
    fx = lambda t, x, g=1.0, p=0.0: m.put('fx', t, x, g, p)
    walk = lambda t, notes, gap, g=0.24: [mu(t + i * gap, a.pizz(n), g, -0.2) for i, n in enumerate(notes) if n]
    # A slow dance nobody should be having
    mu(0.05, a.pad([33, 45, 52, 56, 59], 5.0), 0.42), walk(0.10, (45, 0, 52, 0, 57, 0, 52, 0, 50, 0, 52, 53), 0.42)
    for i in range(11):
        mu(0.30 + i * 0.42, a.brush(), 0.08, 0.25)
    mu(1.2, a.celesta(76), 0.08), mu(1.6, a.celesta(75), 0.08), fx(3.0, a.plop(1, 700), 0.12, 0.3)
    # The knife that crushes
    b = 5.4
    fx(b, a.whoosh(0.35, 160, 900), 0.30), fx(b + 0.25, a.squeak(180, 90, 0.8), 0.12), fx(b + 1.10, a.thump(), 0.62), fx(b + 1.12, a.whoosh(0.7, 900, 6000), 0.50)
    for i in range(10):
        fx(b + 1.2 + i * 0.05, a.plop(1, 600 + 90 * (i % 5)), 0.10, 0.6 * (-1) ** i)
    g = 7.2
    fx(g, a.boing(120), 0.30), fx(g, a.thump(), 0.55), mu(g + 0.1, a.pad([33, 40, 48, 52], 5.4), 0.36), walk(g + 2.0, (45, 0, 44, 0, 43, 0, 42, 0, 41, 0, 40), 0.36, 0.22)
    mu(12.75, a.celesta(72), 0.09), mu(12.92, a.celesta(71), 0.09), mu(15.92, a.pizz(33), 0.30)
    # The investigation
    walk(16.15, (45, 0, 48, 0, 51, 50), 0.20, 0.26), fx(16.25, a.whoosh(0.25, 300, 1800), 0.18)
    c = 17.35
    mu(c, a.pad([38, 45, 50, 53, 57], 3.8), 0.34), fx(c, a.whoosh(0.6, 90, 700), 0.42), fx(c + 0.75, a.thump(), 0.42)
    for i in range(9):
        fx(c + 0.55 + i * 0.16, a.plop(1, 260 + 60 * (i % 4)), 0.20, 0.5 * (-1) ** i)
    fx(c + 1.5, a.whoosh(1.9, 200, 1100), 0.22)
    mu(21.05, a.pad([45, 52, 56, 59, 61], 2.3), 0.40), mu(23.02, a.celesta(76), 0.09), fx(22.3, a.whoosh(0.6, 300, 1200), 0.12, 0.4)
    fx(24.05, a.squeak(900, 500, 0.15), 0.08), fx(24.60, a.whoosh(0.7, 500, 2400), 0.20), walk(23.40, (50, 0, 57, 0, 53, 0, 57, 50), 0.34, 0.20)
    mu(26.30, a.celesta(69), 0.10), mu(26.75, a.celesta(72), 0.10), mu(27.6, a.celesta(76), 0.10), mu(28.22, a.pizz(41), 0.26)
    # He has done a lot of thinking
    fx(29.2, a.clack(1, 900), 0.30), fx(29.3, a.whoosh(1.2, 150, 700), 0.30), mu(30.2, a.pad([45, 52, 57, 61, 64], 4.2), 0.44)
    for i, n in enumerate((69, 73, 76, 81, 85)):
        mu(30.3 + i * 0.16, a.celesta(n), 0.09, 0.2 * (-1) ** i)
    w = 34.6
    fx(w + 0.05, a.thump(), 0.55), fx(w + 0.15, a.whoosh(1.1, 700, 3800), 0.50, 0.3), fx(w + 1.0, a.whoosh(1.1, 900, 4200), 0.46, 0.3)
    for i in range(16):
        mu(w + 0.10 + i * 0.125, a.pizz((57, 64, 60, 64)[i % 4]), 0.24, 0.3 * (-1) ** i)
    # The stone
    for i in range(5):
        fx(37.45 + i * 0.52, a.scrub(0.34), 0.16, 0.4 * (-1) ** i)
    fx(40.10, a.squeak(2600, 3400, 0.5), 0.05), mu(37.4, a.pad([38, 45, 50], 5.0), 0.30), walk(37.45, (38, 0, 0, 41, 0, 0, 40, 0, 0, 38), 0.27, 0.24)
    k = 42.6
    fx(k + 0.2, a.whoosh(3.0, 200, 900), 0.12), mu(k + 0.2, a.pad([50, 57, 62], 3.6), 0.20), fx(k + 1.45, a.plop(1, 900), 0.10), fx(k + 3.3, a.clack(1, 1200), 0.18)
    mu(47.05, a.celesta(81), 0.10), mu(47.25, a.celesta(86), 0.10)  # two dry blinks
    mu(47.95, a.pad([45, 52, 55, 60], 3.4), 0.34), mu(50.95, a.pizz(40), 0.30)
    # Walking out into the morning
    s = 51.3
    walk(s + 0.1, (50, 57, 54, 57, 50, 57, 55, 57), 0.36, 0.26), mu(s + 0.1, a.pad([50, 57, 62, 66], 5.6), 0.32)
    for i in range(8):
        fx(s + 0.15 + i * 0.36, a.tick(), 0.12)
    fx(s + 1.75, a.thump(), 0.26), mu(s + 4.95, a.pizz(50), 0.30), mu(s + 5.1, a.celesta(86), 0.09)
    # Two in the morning
    t = 57.3
    fx(t + 0.02, a.tick(), 0.10), fx(t + 0.42, a.tick(), 0.10)
    for z in (0.55, 1.15):
        for i in range(9):
            fx(t + z + i * 0.04, a.scrub(0.05), 0.28)
    mu(t + 0.75, a.pad([33, 45, 52, 56, 59], 4.2), 0.40), mu(t + 2.25, a.pizz(45), 0.24), mu(t + 2.95, a.pizz(44), 0.24), fx(t + 4.60, a.thump(), 0.62)
    for i in range(9):  # again
        fx(t + 5.95 + i * 0.04, a.scrub(0.05), 0.28)
    mu(t + 6.45, a.celesta(76), 0.10), mu(t + 6.75, a.celesta(75), 0.10), mu(t + 6.45, a.pad([45, 52, 56], 1.6), 0.26)
