"""Quick 1: Sink or Float. The internet's favourite egg test goes on trial.

Facts and their limits are in facts/pip-q1-sink-or-float.md.
"""
import math

import bpy

from kit import TAU, Cut, Mouths, ball, box, clamp, empty, hop, lathe, lerp, mat, settle, show, smooth, text, track, tube
from cast import LEG, S, Egg, reach
from episode_01 import Stage as First, blink, shiver

FPS = 24
TITLE = 'Sink or Float'

LINES = [  # on the story clock; `cut` below sets when they are heard
    (1.75, 'He floats!'),
    (3.15, "He's bad! Throw him out!"),
    (4.60, 'Out! Out, out, out!'),
    (5.75, 'Yeah! Throw him out!'),
    (6.75, 'Who?'),
    (8.00, "Nope! Floating doesn't always mean an egg's bad."),
    (9.45, 'Shells have tiny holes. The older the egg, the more air gets in.'),
    (13.00, "So he floats! He's old. Not rotten."),
    (15.15, 'Can we not say... old?'),
    (17.60, "Then how do we know he's still good?"),
    (19.72, 'Easy! Crack him open, and smell him.'),
    (21.90, 'Do WHAT to me?!'),
    (23.95, 'Or! Or, we read the carton.'),
    (25.60, "Three digits. That's the day he was packed."),
    (27.90, "Three thirty-five? That's not a date!"),
    (29.60, "Day one is New Year's Day. Three sixty-five is New Year's Eve."),
    (33.10, "So he's December first. Good for four to five weeks in the fridge!"),
    (36.60, "So I'm good?"),
    (37.70, "You're great! For about a week."),
    (40.20, 'A WEEK?!'),
    (44.55, 'Fresh.'),
]
SPEAKERS = {0: 'bruno', 1: 'bruno', 2: 'pearl', 3: 'gus', 4: 'gus', 8: 'gus', 9: 'pearl', 11: 'gus', 14: 'bruno', 17: 'gus', 19: 'gus', 20: 'bruno'}
say = Mouths('quick_01', LINES, SPEAKERS)
PUNCH = {'floats', 'bad', 'out', 'who', 'floating', 'always', 'older', 'rotten', 'holes', 'air', 'old', 'crack', 'smell', 'what', 'carton', 'packed', 'digits', 'day', 'eve', 'december', 'five', 'weeks', 'week', 'fresh', 'great', 'date'}
# 335 is the 335th day of the year; Nebraska Extension gives four to five weeks from it
NOTES = [
    (25.60, 27.80, [(25.60, 'On many US cartons')]),
    (29.60, 33.00, [(29.60, '001 = January 1'), (31.40, '365 = December 31')]),
    (33.10, 36.45, [(33.10, '335 = December 1'), (34.70, '+ 5 weeks = January 5')]),
]

X, RIM, WATER, FLOOR = -1.6, 4.45, 3.55, 0.16


def tint(name, color):
    """Clear stuff that only colours what is behind it. Alpha would lay fog over the faces."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes.new('ShaderNodeBsdfTransparent')
    b.inputs['Color'].default_value = (*color, 1)
    nt.links.new(b.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
    return m


class Stage(First):
    def __init__(self):
        super().__init__()
        self.gus = Egg('Gus', mat('gus', (0.80, 0.66, 0.47), 0.50, sss=0.12, bump=(9, 0.16), vary=(7, (0.62, 0.45, 0.28), 0.10, (1, 1, 1))), limbs=True)
        self.eggs.append(self.gus)
        self._shades()
        self._umbrella()
        self._glass()
        self._torch()
        self._pack()

    def _shades(self):
        g = self.shades = empty('shades', self.gus.mid)
        dark = mat('lens', (0.015, 0.012, 0.02), 0.08, coat=1)
        for s in (-1, 1):
            c = self.gus.skin(s * 0.25, 0.13)
            o = ball((c[0], c[1] - 0.12, c[2]), (0.215, 0.05, 0.185), dark, g)
            o.rotation_euler = (0, 0, s * 0.16)
        tube([(-0.09, -0.92, 0.19), (0, -0.94, 0.21), (0.09, -0.92, 0.19)], 0.028, dark, g)
        for s in (-1, 1):
            tube([(s * 0.42, -0.80, 0.19), (s * 0.66, -0.58, 0.19), (s * 0.80, -0.16, 0.17)], 0.024, dark, g)

    def _umbrella(self):
        g = self.umbrella = empty('umbrella', self.gus.mid, (-0.72, -0.05, -0.12))
        g.rotation_euler = (0, -math.pi / 2 + 0.25, 0)
        tube([(0, 0, 0), (0, 0, 0.95)], 0.022, mat('stick', (0.72, 0.50, 0.26), 0.7), g)
        for k in range(12):
            a, b = k / 12 * TAU, (k + 1) / 12 * TAU
            me = bpy.data.meshes.new('gore')
            r = 0.62
            me.from_pydata([(0, 0, 0.98), (r * math.cos(a), r * math.sin(a), 0.70), (r * 1.03 * math.cos((a + b) / 2), r * 1.03 * math.sin((a + b) / 2), 0.73), (r * math.cos(b), r * math.sin(b), 0.70)], [], [(0, 1, 2), (0, 2, 3)])
            o = bpy.data.objects.new('gore', me)
            bpy.context.scene.collection.objects.link(o)
            o.parent = g
            me.materials.append(mat('paper pink', (0.95, 0.22, 0.34), 0.8) if k % 2 else mat('paper cream', (0.97, 0.88, 0.66), 0.8))

    def _glass(self):
        g = self.glass = empty('glass', None, (X, 0, 0))
        clear = tint('clear', (0.95, 0.985, 0.985))
        edge = mat('glass edge', (0.62, 0.86, 0.86), 0.06, coat=1, alpha=0.55)
        lathe([(2.02, 0.06), (2.12, RIM)], clear, g, seg=96)
        lathe([(0, 0), (1.96, 0), (2.06, 0.05), (2.04, 0.15), (1.90, FLOOR), (0, FLOOR)], edge, g, seg=96)
        ring = lambda r, z, w, m: tube([(r * math.cos(a / 64 * TAU), r * math.sin(a / 64 * TAU), z) for a in range(65)], w, m, g)
        ring(2.12, RIM, 0.055, edge)
        ring(2.05, WATER, 0.013, mat('waterline', (0.85, 0.97, 1.0), 0.1, emit=0.25, alpha=0.6))
        lathe([(1.95, FLOOR), (2.04, WATER)], tint('pool', (0.84, 0.965, 0.985)), g, seg=96)
        self.top = lathe([(0, 0), (0.7, 0), (1.4, 0), (2.04, 0)], mat('pool top', (0.42, 0.80, 0.88), 0.04, coat=1, alpha=0.38, bump=(2.2, 0.5)), g, (0, 0, WATER), 96)
        # A streak of window on the glass, which is what makes it glass
        for a, w in ((-2.42, 0.07), (-2.30, 0.025), (-0.62, 0.03)):
            tube([(2.05 * math.cos(a), 2.05 * math.sin(a), 0.5), (2.10 * math.cos(a), 2.10 * math.sin(a), RIM - 0.35)], w, mat('streak', (1, 1, 1), 0.2, emit=0.25, alpha=0.16), g)
        bub = mat('bubble', (0.86, 0.98, 1.0), 0.05, coat=1, alpha=0.55)
        self.bubbles = [ball((0, 0, -5), 1, bub, g, 16) for _ in range(26)]
        sp = self.spoon = empty('spoon')
        steel = mat('steel', (0.62, 0.60, 0.57), 0.22, metal=1)
        ball((1.75, 0, 0), (0.62, 0.40, 0.09), steel, sp, 40)
        tube([(1.25, 0, 0.0), (0.4, 0, 0.06), (-1.2, 0, 0.05), (-2.5, 0, -0.02)], 0.105, steel, sp, [0.8, 0.8, 1.1, 1.5])

    def _torch(self):
        t = self.torch = empty('torch')
        body = mat('torch body', (0.10, 0.13, 0.20), 0.4, coat=0.5)
        lathe([(0, 0), (0.15, 0), (0.16, 0.75), (0.27, 0.95), (0.27, 1.12), (0.23, 1.12)], body, t)
        self.lens = lathe([(0, 1.10), (0.235, 1.10)], mat('torch lens', (1.0, 0.86, 0.55), 0.3, emit=9), t)
        # Gus with a light behind him: you can see how much of him is air
        m = mat('candled', (1.0, 0.42, 0.10), 0.5)
        nt = m.node_tree
        co, sep, rp = nt.nodes.new('ShaderNodeTexCoord'), nt.nodes.new('ShaderNodeSeparateXYZ'), nt.nodes.new('ShaderNodeValToRGB')
        mp = nt.nodes.new('ShaderNodeMapRange')
        mp.inputs['From Min'].default_value, mp.inputs['From Max'].default_value = -1, 1
        el = rp.color_ramp.elements
        el[0].position, el[0].color = 0.0, (1.0, 0.86, 0.50, 1)
        el[1].position, el[1].color = 1.0, (0.90, 0.20, 0.03, 1)
        for pos, c in ((0.285, (1.0, 0.80, 0.42, 1)), (0.300, (0.42, 0.08, 0.01, 1)), (0.325, (0.86, 0.22, 0.03, 1)), (0.60, (0.95, 0.30, 0.05, 1))):
            el.new(pos).color = c
        nt.links.new(co.outputs['Object'], sep.inputs[0])
        nt.links.new(sep.outputs['Z'], mp.inputs[0])
        nt.links.new(mp.outputs[0], rp.inputs[0])
        b = nt.nodes['Principled BSDF']
        nt.links.new(rp.outputs[0], b.inputs['Emission Color'])
        nt.links.new(rp.outputs[0], b.inputs['Base Color'])
        self.candle = b.inputs['Emission Strength']
        self.shell = next(o for o in self.gus.mid.children if o.type == 'MESH' and len(o.data.vertices) > 4000)
        self.plain, self.lit = self.shell.data.materials[0], m

    def _pack(self):
        """The end of an egg carton, with the number nobody reads."""
        g = self.pack = empty('pack', None, (X + 0.72, 0.35, 0))
        pulp = mat('pulp', (0.45, 0.47, 0.50), 0.95, bump=(26, 0.35))
        box((0, 0.35, 0.44), (2.10, 1.5, 0.88), pulp, 0.10, g)
        box((0, 0.35, 1.18), (2.02, 1.42, 0.56), pulp, 0.16, g)
        box((0, 0.35, 0.90), (2.24, 1.64, 0.07), pulp, 0.03, g)
        box((0, -0.49, 0.70), (1.62, 0.03, 0.98), mat('label', (0.96, 0.94, 0.88), 0.8), 0.01, g)
        ink = mat('label ink', (0.05, 0.05, 0.09), 0.7)
        text('GRADE A EGGS', 0.19, ink, g, (0, -0.512, 1.00), 'lilita-one', 'CENTER')
        text('PACKED', 0.15, ink, g, (-0.72, -0.512, 0.80), 'lilita-one', 'LEFT')
        text('335', 0.62, mat('stamp', (0.70, 0.03, 0.03), 0.7), g, (0.08, -0.512, 0.31), 'lilita-one', 'CENTER')

    def only(self, *things):
        super().only(*things)
        show(self.gus.root, self.gus in things)
        self.shell.data.materials[0] = self.plain
        self.top.location.z = WATER
        for g in (self.glass, self.spoon, self.torch, self.pack):
            show(g, g in things)

    def fizz(self, items):
        """items: (x, y, z, size) for each bubble; the rest wait under the floor."""
        for i, o in enumerate(self.bubbles):
            x, y, z, r = items[i] if i < len(items) else (0, 0, -5, 0.01)
            if not FLOOR < z < WATER + 0.05:
                z, r = -5, 0.01
            o.location, o.scale = (x, y, z), (r, r, r)

    def float_gus(self, cx, cy, cz, roll, slip=0.0, legs=True, **p):
        """Place Gus by the middle of his body, whichever way up he is."""
        self.gus.pose(x=cx - S * math.sin(roll), y=cy, z=cz - S * LEG - S * math.cos(roll), roll=roll, **p)
        for _, a, b in self.gus.legs:  # his feet are under water, and out of the way
            a.o.hide_render = b.hide_render = True
        self.shades.location = (0, -0.05 * min(1, slip * 3), -0.20 * slip)


def at_bottom(x, y=0.0):
    return dict(x=X + x, y=y, z=FLOOR)


def drift(t, n=9, seed=0.0):
    """A few bubbles minding their own business."""
    out = []
    for i in range(n):
        k = (i * 0.37 + seed + t * (0.16 + 0.02 * (i % 4))) % 1
        out.append((1.5 * math.sin(i * 2.4 + 1) + 0.05 * math.sin(t * 4 + i), 0.9 * math.cos(i * 1.7), lerp(FLOOR, WATER, k), 0.03 + 0.018 * (i % 3)))
    return out


ROLL = 1.02


def lounge(s, t, x=0.0, **p):
    bob = 0.045 * math.sin(t * 2.6)
    s.float_gus(X + x + 0.06 * math.sin(t * 0.9), -0.25, WATER + 0.12 + bob, ROLL + 0.05 * math.sin(t * 2.6 + 1), **{**dict(smile=0.7, mw=0.15, mx=0.03, lid=0.3, browh=0.1, hl=(-0.62, 0.35, 0.72), hr=(0.60, -0.45, 0.10)), **p})


def board(q, **p):
    return {**dict(x=X, y=-0.05, z=RIM + 0.12, lid=0.12), **p}


def lay_spoon(s, bend=0.0):
    s.spoon.location, s.spoon.rotation_euler = (X, -0.05, RIM + 0.05 - bend), (0, 0, 0)


# ── 1. The pool goes quiet ────────────────────────────────────────────────
def shot_rise(s, t):
    s.only(s.glass, s.spoon, s.pip, s.gus, s.bruno, s.pearl)
    lay_spoon(s)
    up = track(t, (0.10, 0), (1.35, 1, 'back'))
    z = lerp(FLOOR + S * 1.2, WATER + 0.12, up)
    s.umbrella.scale = (max(0.01, track(t, (1.50, 0), (1.72, 1, 'back'))),) * 3
    s.float_gus(X + 0.06 * math.sin(t * 5), -0.1, z + 0.05 * math.sin(t * 2.6) * smooth(t, 1.3, 1.6), ROLL * smooth(t, 0.7, 1.5) + 0.08 * math.sin(t * 7) * (1 - up), lid=0.25, smile=0.35 + 0.35 * smooth(t, 1.3, 1.6), mw=0.15, browh=0.2 + 0.4 * (1 - up), hl=(-0.95, -0.2, -0.2 + 0.4 * math.sin(t * 8) * (1 - up)), hr=(0.95, -0.2, -0.2 - 0.4 * math.sin(t * 8) * (1 - up)))
    look = clamp(up)
    for e, x, side in ((s.bruno, -1.18, 1), (s.pearl, 1.18, -1)):
        e.pose(**at_bottom(x, -0.15), yaw=0.35 * side * (1 - 0.6 * look), lookx=0.8 * side * (1 - 0.3 * look), looky=0.95 * look, eye=1 + 0.10 * look, lid=0.16 + blink(t, 0.35 if side > 0 else 1.6), pitch=-0.10 * look, browh=0.4 * look, browa=-0.2 * look, smile=lerp(0.2, -0.3, look), mw=0.13, open=(0.32 * say(t, 'bruno') if side > 0 else 0.10 * look), teeth=1)
    s.pip.act(lambda q: board(q, pitch=0.16 * smooth(q, 0.6, 0.9), looky=-0.8, lookx=0.1, browh=0.5 * smooth(q, 0.6, 0.9), smile=0.1, mw=0.12, hl=(-0.95, -0.2, -0.1), hr=(0.95, -0.2, -0.1)), t)
    n = drift(t)
    for i in range(12):  # he takes the fizz with him
        a = t - 0.15 - i * 0.09
        if a > 0:
            n.append((0.62 * math.sin(i * 2.1) + 0.06 * math.sin(a * 11 + i), -0.4 + 0.3 * math.cos(i * 3.3), min(WATER + 0.1, FLOOR + 0.3 + 0.35 * ((i * 0.618) % 1) + a * (1.1 + 0.9 * ((i * 0.39) % 1))), 0.05 + 0.02 * (i % 3)))
    s.fizz(n)
    s.k.light('day', centre=(X, 0))
    d = smooth(t, 0, 3)
    return (X, -11.0 + 0.6 * d, 2.45), (X, 0, 2.80), 38, 4.0, None


# ── 2. The rule, and where it comes from ──────────────────────────────────
def low(s, t0, t, who, other):
    s.only(s.glass, s.bruno, s.pearl)
    s.fizz(drift(t0 + t, 10, 0.3))
    s.k.light('day', centre=(X, 0))


def shot_rule(s, t):
    low(s, 3.0, t, 0, 0)
    s.bruno.pose(**at_bottom(-0.62, -0.5), yaw=track(t, (0.1, 0.10), (0.35, 0.42)), looky=track(t, (0.05, 0.9), (0.25, 0.0)), lookx=0.5, lid=0.42 + 0.5 * blink(t, 0.2, 1.35), browh=-0.2, browa=0.3, smile=-0.4, mw=0.15, open=0.36 * say(3.0 + t, 'bruno'), teeth=1, sq=0.05 * smooth(t, 0.95, 1.05) * (1 - smooth(t, 1.3, 1.5)), roll=0.04 * math.sin(t * 3))
    s.pearl.pose(**at_bottom(0.66, -0.35), yaw=-0.25, looky=track(t, (0.7, 0.9), (0.85, 0.0), (1.70, 0.0), (1.82, 0.9)), lookx=track(t, (0.7, -0.1), (0.85, -0.8), (1.70, -0.8), (1.82, 0)), lid=0.2 * (1 - smooth(t, 1.7, 1.85)) + blink(t, 0.78), browh=0.4 + 0.4 * smooth(t, 1.7, 1.85), browa=-0.4, smile=-0.25, mw=0.13, open=0.44 * say(3.0 + t, 'pearl'), teeth=1, sq=track(t, (1.70, 0), (1.84, -0.08), (1.98, 0.08, 'back'), (2.3, 0)))
    d = t / 2.2
    return (X, -5.9 + 0.3 * d, 1.25), (X, 0, 1.05), 41, 2.4, 5.2


def shot_who(s, t):
    """Everybody is for it. Including, for about a second, Gus."""
    s.only(s.glass, s.spoon, s.pip, s.gus)
    s.umbrella.scale = (1, 1, 1)
    lay_spoon(s)
    doubt = smooth(t, 0.95, 1.25)
    lounge(s, 5.7 + t, 0.05, slip=0.35 * doubt, lid=track(t, (0.9, 0.40), (1.2, 0.12)) + blink(t, 0.98, 2.9), smile=lerp(1.0, -0.05, doubt), mw=0.15, browh=track(t, (0.0, 0.3), (0.95, 0.3), (1.25, 0.9, 'back')), lookx=track(t, (1.0, 0), (1.15, -0.7), (1.45, -0.7), (1.58, 0.7), (2.3, 0.7), (2.45, 0)), looky=0.7 * smooth(t, 2.3, 2.45), open=0.36 * say(5.7 + t, 'gus'), teeth=1, hr=(0.60, -0.45, 0.10 + 0.75 * smooth(t, 0.08, 0.22) * (1 - smooth(t, 0.9, 1.2))))
    s.pip.act(lambda q: board(q, pitch=0.18, looky=track(q, (0, -0.8), (1.0, -0.8), (1.6, -0.8), (1.72, 0.0), (2.05, 0.0), (2.15, -0.75)), lookx=0.05, lid=0.14 + 0.3 * smooth(q, 1.6, 1.75) * (1 - smooth(q, 2.05, 2.2)) + blink(q, 0.5), browh=0.45, browr=0.6 * smooth(q, 1.6, 1.8), browa=-0.15, smile=0.1, mw=0.14, mx=0.03, open=0.34 * say(5.7 + q), teeth=1, hl=(-0.72, -0.62, -0.42), hr=(0.72, -0.62, -0.42)), t)
    s.fizz(drift(5.7 + t))
    s.k.light('day', centre=(X, 0))
    d = smooth(t, 0, 3.4)
    return (X, -6.6 + 0.2 * d, 4.05), (X, 0, lerp(4.18, 4.30, d)), 42, 2.6, None


# ── 3. A light behind Gus ─────────────────────────────────────────────────
def shot_candle(s, t):
    s.only(s.glass, s.spoon, s.pip, s.gus, s.torch)
    lay_spoon(s)
    s.umbrella.scale = (1, 1, 1)
    on = 0.62
    off = 5.70
    glow = smooth(t, on, on + 0.10) * (1 - smooth(t, off, off + 0.10))
    s.shell.data.materials[0] = s.lit if glow > 0.02 else s.plain
    s.candle.default_value = 1.15 * glow * (1 + 0.03 * math.sin(t * 40))
    clock = 9.2 + t
    lounge(s, clock, 0.05, lid=0.35 + blink(t, 2.4), smile=track(t, (3.9, 0.6), (4.3, -0.2)), browh=track(t, (0.6, 0.1), (0.75, 0.8, 'back'), (1.4, 0.2), (3.9, 0.2), (4.3, 0.7)), open=0.34 * say(clock, 'gus'), teeth=1)
    # The torch hangs behind him, in Pip's hand
    tx, ty, tz = X + 0.95, 0.55, WATER + 1.30
    s.torch.location = (tx, ty, tz)
    s.torch.rotation_euler = (0.55, math.pi + 0.55, 0)
    s.lens.hide_render = glow < 0.5

    def f(q):
        p = board(q, x=X + 0.25, y=0.05, pitch=0.12, roll=0.06, yaw=track(q, (3.6, 0.0), (3.85, -0.10)), looky=track(q, (0.2, -0.9), (1.2, -0.9), (1.35, 0), (2.0, 0), (2.2, -0.9), (3.5, -0.9), (3.7, 0), (5.75, 0), (5.95, -0.9)), lid=0.14 + blink(q, 1.3, 3.65), browh=0.35 + 0.35 * smooth(q, 3.6, 3.8), browa=-0.1, smile=0.35, mw=0.15, open=0.34 * say(9.2 + q), teeth=1, hl=(-0.80, -0.55, -0.35 + 0.12 * math.sin(q * 3)))
        p['hr'] = reach(p, (tx + 0.05, ty - 0.1, tz + 0.08))
        return p

    s.pip.act(f, t)
    n = drift(clock, 6)
    if on < t < off:  # water leaving, slowly, the way it does
        for i in range(9):
            k = ((t * 0.55 + i * 0.111) % 1)
            a = i * 0.7 + 0.3
            n.append((0.05 + (0.62 + 0.55 * k) * math.cos(a) * 0.9, -0.55, WATER - 0.12 - (0.30 + 0.45 * k) * abs(math.sin(a)), 0.035 * (1 - k) + 0.008))
    s.fizz(n)
    s.k.light('day', to='night', u=0.86 * glow, centre=(X, 0))
    s.k.moon.hide_render = True
    c = smooth(t, 0.7, 1.7) * (1 - smooth(t, 3.35, 3.75))
    end = smooth(t, 5.6, 6.0)
    return (X + 0.02, lerp(-7.0, -6.0, max(c, end)), lerp(4.2, 4.1, c)), (X + 0.03, 0, lerp(4.45, 4.22, max(c, 0.8 * end))), 42, 2.6, None


# ── 4. The only real test ─────────────────────────────────────────────────
def shot_ask(s, t):
    low(s, 17.5, t, 0, 0)
    s.pearl.pose(**at_bottom(0.45, -0.6), yaw=-0.08, looky=0.85, lookx=-0.15, lid=0.12 + blink(t, 0.08, 1.85), browh=0.55, browa=-0.5, smile=0.0, mw=0.13, open=0.36 * say(17.5 + t, 'pearl'), teeth=1, pitch=-0.10, roll=0.05 * math.sin(t * 4))
    s.bruno.pose(**at_bottom(-0.88, -0.1), yaw=0.35, lid=0.42, looky=track(t, (0.9, 0.0), (1.1, 0.8)), lookx=0.6, browh=0.0, smile=-0.35, mw=0.13)
    d = t / 2
    return (X, -5.7 + 0.3 * d, 1.15), (X, 0, 1.08), 41, 2.4, 5.0


def shot_smell(s, t):
    s.only(s.glass, s.spoon, s.pip, s.gus)
    lay_spoon(s)
    s.umbrella.scale = (1, 1, 1)
    lounge(s, 19.6 + t, 0.05, lid=0.6, smile=track(t, (0.9, 0.9), (1.3, 0.0)), browh=0.8 * smooth(t, 0.95, 1.1))
    s.pip.act(lambda q: board(q, pitch=0.05, looky=track(q, (0, -0.8), (0.15, 0.0)), lid=0.12 + blink(q, 0.1, 1.0), browh=0.6, browa=0.0, smile=0.9, mw=0.17, open=0.36 * say(19.6 + q), teeth=1, hl=(-0.55 - 0.35 * smooth(q, 0.42, 0.55), -0.75, 0.0 + 0.05 * smooth(q, 0.42, 0.55)), hr=(0.55 + 0.35 * smooth(q, 0.42, 0.55), -0.75, 0.0 + 0.05 * smooth(q, 0.42, 0.55)), roll=0.05 * math.sin(q * 5)), t)
    s.fizz(drift(19.6 + t))
    s.k.light('day', centre=(X, 0))
    return (X, -6.3, 4.15), (X, 0, 4.50), 41, 2.6, None


def shot_what(s, t):
    s.only(s.glass, s.gus, s.spoon)
    lay_spoon(s)
    s.umbrella.scale = (1, 1, 1)
    slip = track(t, (0.10, 0), (1.15, 1.0))
    lounge(s, 21.55 + t, 0.0, slip=slip, lid=track(t, (0.2, 0.40), (1.0, 0.10), (1.35, 0.06)), eye=1 + 0.10 * smooth(t, 1.2, 1.4), pupil=1 - 0.2 * smooth(t, 1.3, 1.5), looky=0.0, lookx=0, browh=track(t, (0.2, 0.0), (1.1, 0.9)), browa=-0.2, smile=-0.25, mw=0.13, open=0.34 * say(21.55 + t, 'gus'), teeth=1, hr=(0.62, -0.62, lerp(0.30, 0.05, slip)))
    s.fizz(drift(21.55 + t, 6))
    s.k.light('day', centre=(X, 0))
    d = smooth(t, 0, 2.2)
    return (X + 0.02, lerp(-4.4, -3.7, d), 3.95), (X + 0.02, 0, 3.72), 45, 2.4, None


# ── 5. The number on the end of the box ───────────────────────────────────
def beside(q, **p):
    """Pip at the left of the carton, both hands free."""
    return {**dict(x=X - 0.90, y=-0.35, lid=0.12, browh=0.4, smile=0.6, mw=0.15, teeth=1), **p}


def shot_idea(s, t):
    """He slides in on his heels, backwards into the box."""
    s.only(s.pack, s.pip)
    stop = 0.34
    s.pack.location.x = X + 0.72 + 0.10 * settle(t, stop, 1, 22, 7) * (t > stop)

    def f(q):
        go = track(q, (0.0, -3.2), (stop, 0.0, 'out'), (stop + 0.12, 0.10), (stop + 0.30, 0.0))
        up = smooth(q, 0.42, 0.56)
        return beside(q, x=X - 0.90 + go, roll=track(q, (0, 0.42), (stop, 0.30), (stop + 0.12, -0.22), (stop + 0.34, 0.0, 'back')), yaw=track(q, (0.9, 0.0), (1.05, 0.55)), lookx=track(q, (0.85, 0), (0.95, 0.9), (1.35, 0.9), (1.45, 0)), browh=0.9, eye=1.10, open=0.42 * say(23.75 + q), sq=settle(q, stop, -0.14) if q > stop else 0.08, hl=(-0.92, -0.50, -0.2 + 0.9 * up + 0.10 * math.sin(q * 24) * up * (1 - smooth(q, 0.9, 1.1))), hr=(0.92, -0.45, lerp(-0.4, 0.35, smooth(q, 0.95, 1.1))), fl=(0.10 * (q < stop), -0.12 * (q < stop), 0), fr=(0.10 * (q < stop), 0.08 * (q < stop), 0))

    s.pip.act(f, t)
    s.k.light('day', centre=(X, 0))
    d = smooth(t, 0.85, 1.10)
    return (X - 0.05 + 0.10 * d, -5.9 + 0.7 * d, 1.30), (X - 0.05 + 0.18 * d, 0, 1.02), 41, 2.6, None


def shot_code(s, t):
    """In on the number, and a white glove that will not stop knocking on it."""
    s.only(s.pack, s.pip)
    knock = abs(math.sin((t - 0.2) * 13)) * (0.2 < t < 0.95) + abs(math.sin((t - 1.35) * 13)) * (1.35 < t < 1.75)

    def f(q):
        p = beside(q, yaw=0.45, lookx=track(q, (1.25, 0.8), (1.35, 0.0), (1.9, 0.0)), looky=-0.2, open=0.36 * say(25.5 + q), roll=0.05 * math.sin(q * 6), hl=(-0.80, -0.5, 0.1))
        p['hr'] = reach(p, (X + 0.26, -0.30 - 0.16 * (1 - knock), 0.52))
        return p

    s.pip.act(f, t)
    s.pack.location.x = X + 0.72 + 0.012 * knock
    s.k.light('day', centre=(X, 0))
    d = track(t, (0, 0), (0.22, 1, 'back'), (2.3, 1.15))
    return (X + 0.30 + 0.32 * d, -5.0 + 2.05 * d, 1.10 - 0.18 * d), (X + 0.30 + 0.32 * d, 0, 0.94 - 0.20 * d), 43, 2.8, None


def shot_doubt(s, t):
    low(s, 27.8, t, 0, 0)
    jab = settle(t, 0.15, 1, 15, 4) if t > 0.15 else 0
    s.bruno.pose(**at_bottom(-0.40, -0.75 - 0.15 * smooth(t, 0.05, 0.2)), yaw=0.12, lid=0.20, eye=1.06, browa=0.75, browh=-0.25, smile=-0.55, mw=0.17, open=0.50 * say(27.8 + t, 'bruno'), teeth=1, pitch=0.10, roll=0.07 * jab, sq=0.08 * jab, lookx=track(t, (1.2, 0.0), (1.35, 0.9)))
    s.pearl.pose(**at_bottom(0.78, -0.2), yaw=track(t, (0.2, 0.0), (0.4, -0.45)), lookx=track(t, (0.1, 0), (0.25, -0.9), (1.05, -0.9), (1.2, 0)), lid=0.08 + blink(t, 0.6), eye=1.05, browh=0.8, browa=-0.4, smile=-0.2, mw=0.12, open=0.06, roll=0.05 * math.sin(t * 9))
    return (X, -5.0 + 0.25 * t, 1.18), (X - 0.05, 0, 1.05), 42, 2.4, 4.4


def shot_calendar(s, t):
    """The whole year in one breath, from one side of the box to the other."""
    s.only(s.pack, s.pip)
    s.pack.location.x = X
    jump, land = 1.45, 1.85  # off New Year's Day, over the box, onto New Year's Eve

    def f(q):
        u = clamp((q - jump) / (land - jump))
        crouch = smooth(q, jump - 0.22, jump - 0.05) * (1 - smooth(q, jump, jump + 0.05))
        after = settle(q, land, -0.18) if q > land else 0
        side = 1 if q < (jump + land) / 2 else -1
        wave = math.sin(q * 15) * (0.25 < q < 1.0)
        party = smooth(q, 2.25, 2.4)
        return beside(q, x=X + lerp(-1.38, 1.38, u), y=-0.45, z=hop(q, jump, land, 1.9), yaw=side * 0.22, roll=TAU * u * (0 < u < 1), sq=-0.20 * crouch + after + 0.10 * (0 < u < 1), eye=1.08, lookx=side * 0.3, open=0.44 * say(29.5 + q), browh=0.7, hl=(-0.95, -0.45, lerp(0.15 + 0.35 * wave, 0.85, party) + 0.2 * math.sin(q * 21) * party), hr=(0.95, -0.45, lerp(-0.2 - 0.35 * wave, 0.85, party) - 0.2 * math.sin(q * 21) * party))

    s.pip.act(f, t)
    s.k.light('day', centre=(X, 0))
    c = track(t, (jump, -0.45), (land + 0.1, 0.45, 'out'))
    return (X + 0.75 * c, -7.4, 1.75), (X + 0.75 * c, 0, 1.55), 41, 3.0, None


def shot_december(s, t):
    """He climbs on top to announce it, and the box takes the weight."""
    s.only(s.pack, s.pip)
    s.pack.location.x = X
    drop = 0.22
    s.pack.scale.z = 1 + 0.08 * (settle(t, drop, -1, 18, 6) if t > drop else 0)

    def f(q):
        beat = abs(math.sin((q - 0.3) * 9))
        proud = smooth(q, 2.0, 2.2)
        return beside(q, x=X + 0.12 * math.sin(q * 3.1), y=0.30, z=1.46 + 1.6 * (1 - smooth(q, 0, drop)), yaw=0.22 * math.sin(q * 4.3), roll=0.09 * math.sin(q * 6.1), sq=(settle(q, drop, -0.16) if q > drop else 0.1) + 0.03 * beat, open=0.44 * say(33.0 + q), browh=0.7, eye=1.06, smile=0.8, looky=-0.35, hl=(-0.98, -0.40, lerp(0.10 + 0.30 * beat, -0.42, proud)), hr=(0.90, -0.62, lerp(0.35 - 0.35 * beat, -0.42, proud)))

    s.pip.act(f, t)
    s.k.light('day', centre=(X, 0))
    d = track(t, (0, 0), (0.3, 0.6, 'back'), (3.4, 1.0))
    return (X, -8.0 + 0.7 * d, 2.05), (X, 0, 1.95), 41, 3.0, None


def shot_hope(s, t):
    s.only(s.glass, s.gus, s.spoon)
    lay_spoon(s)
    s.umbrella.scale = (1, 1, 1)
    up = track(t, (0.05, 0), (0.25, 1, 'back'))
    lounge(s, 36.5 + t, 0.0, slip=lerp(1.0, 0.0, up), lid=0.10, eye=1.08, browh=0.9, browa=-0.5, smile=lerp(-0.2, 0.9, up), mw=0.16, open=0.42 * say(36.5 + t, 'gus'), teeth=1, hr=(0.60, -0.45, 0.10 + 0.55 * up))
    s.fizz(drift(36.5 + t, 6))
    s.k.light('day', centre=(X, 0))
    return (X + 0.02, -4.1 + 0.3 * t, 3.98), (X + 0.02, 0, 3.75), 45, 2.4, None


def shot_great(s, t):
    """Great, said to his face. Then the sum, said to the floor."""
    s.only(s.pack, s.pip)
    sag = track(t, (0.62, 0), (0.95, 1))
    s.pip.act(lambda q: beside(q, x=X - 0.75, y=-0.5, open=0.38 * say(37.6 + q), eye=1.05, lid=0.12 + blink(q, 0.72, 1.55), lookx=track(q, (0.62, 0), (0.75, 0.9), (1.1, 0.9), (1.2, -0.8), (1.7, -0.8), (1.8, 0)), looky=-0.3 * sag * (q < 1.7), browh=lerp(0.9, 0.5, sag), browa=-0.6 * sag, smile=lerp(1.0, -0.15, sag), sq=0.05 - 0.09 * sag, roll=-0.06 * sag, hl=(lerp(-0.95, -0.40, sag), lerp(-0.4, -0.95, sag), lerp(0.75, -0.30, sag)), hr=(lerp(0.95, 0.40, sag), lerp(-0.4, -0.95, sag), lerp(0.75, -0.30, sag) + 0.03 * math.sin(q * 16) * sag)), t)
    s.k.light('day', centre=(X, 0))
    return (X - 0.62, -4.7 + 0.5 * smooth(t, 0.6, 2.0), 1.20), (X - 0.62, 0, 1.0), 41, 2.4, None


def shot_week(s, t):
    s.only(s.glass, s.gus, s.spoon)
    lay_spoon(s)
    s.umbrella.scale = (1, 1, 1)
    hit = smooth(t, 0.12, 0.26)
    lounge(s, 40.0 + t, 0.0, slip=1.0, lid=0.10 - 0.05 * hit, eye=1 + 0.16 * hit, pupil=1 - 0.35 * hit, looky=0.7 * smooth(t, 1.25, 1.4), browh=0.9, browa=-0.6 * hit, smile=-0.4, mw=0.14, open=0.44 * say(40.0 + t, 'gus') + 0.08 * hit, teeth=1, hr=(0.62, -0.62, 0.05 + 0.3 * hit), sq=settle(t, 0.14, 0.05, 14, 5) if t > 0.14 else 0)
    s.fizz(drift(40.0 + t, 6))
    s.k.light('day', centre=(X, 0))
    return (X + 0.02, lerp(-3.9, -3.35, smooth(t, 0, 1.2)), 3.95), (X + 0.02, 0, 3.72), 45, 2.4, None


# ── 6. The nearest heavy thing ────────────────────────────────────────────
def shot_grab(s, t):
    s.only(s.glass, s.spoon, s.pip, s.gus, s.bruno, s.pearl)
    grab, yank, fall = 0.28, 0.46, 0.98
    s.umbrella.scale = (1, 1, 1) if t < yank else (0.01,) * 3
    down = clamp((t - yank) / 1.35)
    gz = lerp(WATER + 0.12, FLOOR + 0.95, down ** 1.15)
    s.float_gus(X + lerp(0.05, 0.35, down), lerp(-0.25, 0.75, smooth(down, 0, 0.6)), gz, lerp(ROLL, 0.0, smooth(t, 0.05, 0.4)), slip=lerp(1.0, 0.0, smooth(t, yank, yank + 0.4)), lid=0.04, eye=1.12, browa=-0.9, browh=0.8, smile=-0.5, mw=0.13, open=0.25, hl=(-0.45, -0.95, lerp(-0.2, 0.75, smooth(t, 0.08, grab)) - 0.75 * smooth(t, yank, yank + 0.2)), hr=(0.45, -0.95, lerp(-0.2, 0.75, smooth(t, 0.08, grab)) - 0.75 * smooth(t, yank, yank + 0.2)))
    if t < yank:
        lay_spoon(s)
    else:
        k = smooth(t, yank, yank + 0.22)
        s.spoon.location = (X + lerp(0, 0.35, down), lerp(-0.05, 0.10, k), lerp(RIM, gz + 0.1, k))
        s.spoon.rotation_euler = (0.0, lerp(0, -1.35, k), 0)
    sink = clamp((t - fall) / 0.95)

    def f(q):
        u = q - fall
        z = RIM + 0.12
        if u > 0:
            z = max(FLOOR, z - 14 * u * u) if u < 0.26 else lerp(RIM + 0.12 - 14 * 0.0676, FLOOR + 0.35, clamp((u - 0.26) / 0.75))
        hang = smooth(q, yank, yank + 0.10)
        run = hang * (1 - smooth(q, fall, fall + 0.05))
        return dict(x=X, y=-0.35 * smooth(q, yank, fall), z=z, lid=0.06, eye=1 + 0.12 * hang, looky=track(q, (yank, 0), (yank + 0.12, -0.95), (yank + 0.30, -0.95), (yank + 0.38, 0)), browh=0.7 * hang, browa=-0.7 * hang, smile=lerp(0.6, -0.4, hang), mw=0.13, open=0.10 * hang + 0.3 * smooth(q, fall, fall + 0.05), sq=0.16 * smooth(q, fall, fall + 0.1),
                    hl=(-0.95, -0.3, lerp(-0.2, 0.9, smooth(q, fall, fall + 0.1))), hr=(0.95, -0.3, lerp(-0.2, 0.9, smooth(q, fall, fall + 0.1))), fl=(0, -0.12 * math.sin(q * 38) * run, 0.12 * run * abs(math.sin(q * 38))), fr=(0, 0.12 * math.sin(q * 38) * run, 0.12 * run * abs(math.cos(q * 38))))

    s.pip.act(f, t)
    for e, x, side in ((s.bruno, -1.18, 1), (s.pearl, 1.18, -1)):
        e.pose(**at_bottom(x, -0.15), yaw=0.25 * side, lookx=0.5 * side, looky=0.95 * (1 - sink), eye=1 + 0.08 * (side < 0), lid=0.40 if side > 0 else 0.08, pitch=-0.10 * (1 - sink), browh=0.0 if side > 0 else 0.7, smile=-0.3, mw=0.12, open=0 if side > 0 else 0.15)
    n = drift(t, 5)
    for i in range(21):
        start = yank + 0.15 if i % 2 else fall + 0.24
        a = t - start - (i % 5) * 0.04
        if a > 0:
            n.append(((0.35 if i % 2 else 0.0) + 0.6 * math.sin(i * 1.9), -0.5, WATER - 1.6 * min(1, a * 3) * (0.3 + 0.7 * ((i * 0.31) % 1)) + a * 0.9, 0.05 + 0.03 * (i % 3)))
    s.fizz(n)
    s.top.location.z = WATER + 0.06 * settle(t, fall + 0.22, 1, 14, 3) * (t > fall + 0.22)
    s.k.light('day', centre=(X, 0))
    c = smooth(t, fall, 2.0)
    return (X, lerp(-10.6, -9.8, c), 2.45), (X, 0, lerp(3.0, 2.50, c)), 39, 4.0, None


def shot_fresh(s, t):
    s.only(s.glass, s.pip, s.gus, s.bruno, s.pearl, s.spoon)
    s.umbrella.scale = (0.01,) * 3
    land = 0.30
    s.float_gus(X + 1.12, 0.10, FLOOR + 0.86, 0.08, lid=0.35, smile=0.3, mw=0.14, browh=0.2, hl=(-0.30, -1.02, -0.05), hr=(0.30, -1.02, -0.30), yaw=-0.2)
    s.spoon.location, s.spoon.rotation_euler = (X + 1.12, -0.52, FLOOR + 1.35), (0, -1.45, 0)
    settle_ = settle(t, land, -0.14, 13, 5) if t > land else 0.05
    s.pip.act(lambda q: dict(x=X + 0.10, y=-0.55, z=FLOOR + 0.5 * (1 - smooth(q, 0, land)), sq=settle_, lid=0.06 + blink(q, 0.75, 1.75, 1.95, 3.02, 3.50) + 0.22 * smooth(q, 3.15, 3.35), eye=1.05, looky=0.0, lookx=track(q, (1.95, 0), (2.08, -0.9), (2.95, -0.9), (3.08, 0)), browh=0.45, browa=-0.35, smile=-0.12, mw=0.10, open=0, hl=(-0.98, -0.2, lerp(0.8, -0.45, smooth(q, 0.1, 0.8))), hr=(0.98, -0.2, lerp(0.8, -0.45, smooth(q, 0.1, 0.8)))), t)
    s.bruno.pose(**at_bottom(-1.08, -0.45), yaw=track(t, (0.45, 0.1), (0.70, 0.55)), lookx=track(t, (0.4, 0), (0.55, 0.9)), looky=track(t, (0.62, 0.0), (0.72, -0.5), (0.86, 0.4), (0.96, 0.0)), lid=0.40 + 0.5 * blink(t, 0.4, 2.0), browh=-0.1, browa=0.2, smile=track(t, (1.7, -0.25), (2.0, 0.35)), mw=0.15, open=0.34 * say(43.6 + t, 'bruno'), teeth=1)
    s.pearl.pose(**at_bottom(-0.48, 0.95), lookx=0.5, lid=0.12, browh=0.6, smile=0.2, mw=0.11, open=0.08)
    n = drift(t, 8, 0.6)
    if t > 1.35:
        n.append((0.10 + 0.03 * math.sin(t * 9), -1.1, FLOOR + 0.75 + (t - 1.35) * 1.1, 0.075))
    s.fizz(n)
    s.k.light('day', centre=(X, 0))
    d = smooth(t, 0, 2.4)
    return (X, -6.5 + 0.35 * d, 1.35), (X, 0, 1.20), 40, 2.6, 5.2


SHOTS = [
    ('rise', 0.0, 3.0, shot_rise),
    ('rule', 3.0, 5.7, shot_rule),
    ('who', 5.7, 9.2, shot_who),
    ('candle', 9.2, 17.5, shot_candle),
    ('ask', 17.5, 19.6, shot_ask),
    ('smell', 19.6, 21.55, shot_smell),
    ('what', 21.55, 23.75, shot_what),
    ('idea', 23.75, 25.5, shot_idea),
    ('code', 25.5, 27.8, shot_code),
    ('doubt', 27.8, 29.5, shot_doubt),
    ('calendar', 29.5, 33.0, shot_calendar),
    ('december', 33.0, 36.5, shot_december),
    ('hope', 36.5, 37.6, shot_hope),
    ('great', 37.6, 40.0, shot_great),
    ('week', 40.0, 41.6, shot_week),
    ('grab', 41.6, 43.6, shot_grab),
    ('fresh', 43.6, 47.55, shot_fresh),
]
END = 47.7  # room after the last word, so it does not end on the breath
cut = Cut(say, start=0.80, beats={3.0: 0.12, 5.7: 0.0, 9.2: 0.06, 17.5: 0.25, 19.6: 0.05, 21.55: 0.0, 23.75: 0.0, 25.5: 0.03, 27.8: 0.0, 29.5: 0.0, 33.0: 0.03, 36.5: 0.0, 37.6: 0.0, 40.0: 0.45, 41.6: 0.10, 43.6: 1.75, 45.95: 0.75}, gaps=[
    0.0, 0.0, -0.10, 0.02, 0.45, 0.30, 0.0, 0.12, 0.35, 0.0, 0.0, 0.05, 0.12, 0.0, 0.0, 0.0, 0.05, 0.0, 0.05, 0.05, 0.45])
LINES, SHOTS, NOTES, END = cut.apply(LINES, SHOTS, NOTES, END)


def score(m, a):
    from grooves import Groove  # needs the recordings, which drawing does not
    g, at = Groove(m, 60 / 118), cut.play
    tune = lambda t, notes, gain=0.20: g.line('vibes', at(t), notes, gain, 0.2)
    # A hotel pool at noon. It stops when the shouting does
    g.pool(0.0, at(3.0))
    tune(0.55, [(78, 0.5), (81, 0.5), (83, 0.75), (81, 0.75), (78, 1)])
    g.chase(at(3.05), at(6.60))
    g.note('marimba', at(7.35), 50, 0.5, 0.30)
    # A light behind an egg: only the vibraphone, taking its time
    for t, notes in ((9.40, (62, 66, 69, 73)), (11.20, (59, 62, 66, 69)), (12.95, (55, 62, 66, 71)), (14.20, (57, 61, 67, 71))):
        g.m.put('music', at(t), g.band('vibes').chord(notes, 2.6, roll=0.09), 0.26)
    g.pool(at(17.55), at(21.50), full=False)
    g.note('marimba', at(23.40), 45, 0.6, 0.30)
    # The number on the box
    g.pool(at(23.85), at(27.75))
    g.pool(at(29.55), at(36.45))
    tune(33.20, [(81, 0.5), (83, 0.5), (86, 1.0), (83, 0.5), (81, 1.5)])
    g.pool(at(37.60), at(38.35))
    g.note('vibes', at(38.75), 61, 1.4, 0.20)
    g.chase(at(40.20), at(42.55), 60)
    # At the bottom of the pool
    g.m.put('music', at(44.55) - 0.05, g.band('vibes').chord((62, 66, 69, 74), 1.8, roll=0.05), 0.26)
    # Nobody says anything. Two bubbles, and the band agrees with Bruno
    for t, n, v in ((45.95, 74, 0.13), (46.25, 78, 0.12), (46.70, 81, 0.15)):
        g.note('vibes', at(t), n, 2.4, v)
    g.m.put('fx', at(46.45), a.plop(1, 520), 0.12, -0.3), g.m.put('fx', at(46.95), a.plop(1, 680), 0.10, 0.2)
    m = cut.mix(m)
    # Each sound is placed against its own shot: (where it was drawn, where the shot is now)
    drawn = ((0.0, 0.0), (3.0, 3.0), (8.1, 9.2), (15.3, 17.5), (17.3, 19.6), (19.3, 21.55), (21.6, 41.6), (23.6, 43.6))

    def on(t):
        old, new = max(d for d in drawn if t >= d[0] - 0.02)
        return t - old + new

    fx = lambda t, x, g=1.0, p=0.0: m.put('fx', on(t), x, g, p)
    # A hotel pool at noon, and then a body rises
    fx(0.0, a.plop(1, 200), 0.40)
    for i in range(8):
        fx(0.15 + i * 0.13, a.plop(1, 380 + 60 * i), 0.12, 0.3 * (-1) ** i)
    fx(0.55, a.whoosh(0.9, 120, 900), 0.26)
    fx(1.36, a.plop(1, 260), 0.42)
    fx(1.56, a.pop(620), 0.20)
    # The law
    fx(3.05, a.thump(), 0.25)
    fx(3.98, a.thump(), 0.30), fx(4.85, a.thump(), 0.42)
    fx(6.72, a.squeak(520, 610, 0.14), 0.07)
    # Lights out, light on
    fx(8.72, a.clack(1, 2400), 0.36, 0.3)
    for i in range(14):
        fx(9.7 + i * 0.14, a.plop(1, 700 + 50 * (i % 5)), 0.05, 0.5 * (-1) ** i)
    fx(13.45, a.clack(1, 2000), 0.30, 0.3)
    fx(13.75, a.brush(), 0.08), fx(14.15, a.brush(), 0.08), fx(14.55, a.brush(), 0.08)
    # The question, and the answer nobody wanted
    fx(17.76, a.pop(520), 0.18)
    fx(19.40, a.squeak(880, 420, 0.95), 0.06)
    # Spoon
    fx(21.86, a.clack(1, 1700), 0.44), fx(22.06, a.whoosh(0.30, 300, 3000), 0.30), fx(22.10, a.plop(1, 190), 0.50, 0.2)
    for i in range(6):
        fx(22.12 + i * 0.07, a.tick(), 0.16)
    fx(22.58, a.whoosh(0.28, 300, 4200), 0.34), fx(22.82, a.plop(1, 150), 0.60), fx(22.84, a.whoosh(0.5, 200, 1500), 0.40)
    for i in range(9):
        fx(22.95 + i * 0.08, a.plop(1, 420 - 25 * i), 0.14, 0.3 * (-1) ** i)
    fx(23.90, a.thump(), 0.46)
    fx(24.98, a.plop(1, 560), 0.16)
    # The number on the box. Placed straight, because nothing here was ever moved
    fx = lambda t, x, g=1.0, p=0.0: m.put('fx', t, x, g, p)
    fx(23.75, a.scrub(0.30), 0.30, -0.5), fx(24.09, a.thump(), 0.40, 0.2)
    for i in range(50):
        if i % 2:
            fx(23.80 + i * 0.25, a.brush(), 0.06, 0.2)
    fx(25.50, a.whoosh(0.22, 300, 3000), 0.26), [fx(25.72 + i * 0.24, a.clack(1, 900), 0.20) for i in range(3)], [fx(26.87 + i * 0.24, a.clack(1, 900), 0.18) for i in range(2)]
    fx(27.90, a.thump(), 0.34)
    fx(30.95, a.whoosh(0.34, 300, 3600), 0.34), fx(31.35, a.thump(), 0.34), fx(31.75, a.cheer(0.5), 0.16)
    fx(33.22, a.thump(), 0.46)
    fx(36.55, a.squeak(520, 980, 0.20), 0.07)
    fx(40.20, a.thump(), 0.40), fx(40.22, a.squeak(700, 1040, 0.25), 0.07)
