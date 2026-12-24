"""Broken letters in handmade clay: Q leaves U on the rug.

Everything here is one lump, pushed about: no wood, no gloss, no legs. It is
posed twelve times a second and dented again for every pose, which is what tells
the eye that hands did it. Times come from flat/broken_letters_clay.timing.js.

    python render.py broken_letters_clay OUT --width 540 --samples 24
"""
import json
import math
import os
import random

import bpy

from kit import TAU, Tube, aim, ball, box, clamp, empty, hop, lerp, link, settle, smooth, track

FPS = 12
HERE = os.path.dirname(os.path.abspath(__file__))
_src = os.environ.get('BROKEN_TIMING') or os.path.join(HERE, '..', 'flat', 'broken_letters_clay.timing.js')
TIMING = json.loads(open(_src).read().split('=', 1)[1].strip().rstrip(';'))
OVER, MET, WHO, QW, BOARD = TIMING['lines']
WORD = QW['words'][-1]['at']
SHOUT = BOARD['words'][-1]['at']
END = TIMING['end']


def say(t, who):
    for n in TIMING['lines']:
        if n['who'] == who and 0 <= t - n['at'] < n['dur']:
            return n['mouth'][min(len(n['mouth']) - 1, int((t - n['at']) * 24))]
    return 0.0


# ── The material ──────────────────────────────────────────────────────────
_clay = {}


def clay(name, color, print_size=1.0):
    """Matt, a little see-through at the edges, thumbprints and nail marks all over."""
    if name in _clay:
        return _clay[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.58
    b.inputs['Subsurface Weight'].default_value = 0.12
    b.inputs['Subsurface Radius'].default_value = (0.10, 0.05, 0.03)
    co = n.new('ShaderNodeTexCoord')
    shift = n.new('ShaderNodeMapping')
    l.new(co.outputs['Object'], shift.inputs['Vector'])

    def tex(kind, **v):
        t = n.new(kind)
        for k, x in v.items():
            t.inputs[k].default_value = x
        l.new(shift.outputs['Vector'], t.inputs['Vector'])
        return t

    def calc(op, a, c):
        t = n.new('ShaderNodeMath')
        t.operation = op
        for i, x in enumerate((a, c)):
            if isinstance(x, (int, float)):
                t.inputs[i].default_value = x
            else:
                l.new(x, t.inputs[i])
        return t.outputs[0]

    # Ridges of a fingertip, only where a finger happened to press
    ridges = tex('ShaderNodeTexWave', Scale=17 * print_size, Distortion=5.5, Detail=1.5)
    ridges.wave_type = 'RINGS'
    where = tex('ShaderNodeTexNoise', Scale=2.6 * print_size, Detail=1)
    pressed = calc('MULTIPLY', ridges.outputs[1], calc('GREATER_THAN', where.outputs[0], 0.53))
    dents = tex('ShaderNodeTexNoise', Scale=5.0 * print_size, Detail=3)
    height = calc('ADD', calc('MULTIPLY', pressed, 0.16), dents.outputs[0])
    bump = n.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = 0.80, 0.06
    l.new(height, bump.inputs['Height'])
    l.new(bump.outputs[0], b.inputs['Normal'])
    # Worked clay is never one colour: other lumps got into it
    ramp = n.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.30, 0.72
    ramp.color_ramp.elements[0].color = (*[c * 0.80 for c in color], 1)
    ramp.color_ramp.elements[1].color = (*[min(1, c * 1.10 + 0.012) for c in color], 1)
    l.new(tex('ShaderNodeTexNoise', Scale=1.5, Detail=4).outputs[0], ramp.inputs[0])
    l.new(ramp.outputs[0], b.inputs['Base Color'])
    m['shift'] = shift.name
    _clay[name] = m
    return m


def dent_again(pose):
    """Between two pictures somebody has touched everything."""
    r = random.Random(pose)
    for m in _clay.values():
        m.node_tree.nodes[m['shift']].inputs['Location'].default_value = [r.uniform(-0.03, 0.03) for _ in range(3)]
    for tx in bpy.data.textures:
        tx.noise_scale = 0.62 + r.uniform(-0.012, 0.012)


def lumpy(o, much=0.05):
    tx = bpy.data.textures.new('lumps', 'CLOUDS')
    tx.noise_scale, tx.noise_depth = 0.62, 1
    d = o.modifiers.new('lumps', 'DISPLACE')
    d.texture, d.strength, d.mid_level = tx, much, 0.5
    return o


def sausage(pts, r, m, parent, closed=False, much=0.05, flat=1.0):
    """A roll of clay bent along points: every letter starts as one of these."""
    c = bpy.data.curves.new('roll', 'CURVE')
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps, c.resolution_u = '3D', r, 8, True, 14
    s = c.splines.new('NURBS' if closed else 'BEZIER')
    if closed:
        s.points.add(len(pts) - 1)
        for p, q in zip(s.points, pts):
            p.co = (*q, 1)
        s.use_cyclic_u, s.order_u = True, 4
    else:
        s.bezier_points.add(len(pts) - 1)
        for p, q in zip(s.bezier_points, pts):
            p.co, p.handle_left_type, p.handle_right_type = q, 'AUTO', 'AUTO'
    o = link(bpy.data.objects.new('roll', c), None)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.object
    if not closed:  # round the ends off, nobody cuts clay with a knife
        for q in (pts[0], pts[-1]):
            e = ball(q, (r * 1.02, r * 1.02, r * 1.02), m)
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            e.select_set(True)
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.join()
    rm = o.modifiers.new('one lump', 'REMESH')
    rm.mode, rm.voxel_size = 'VOXEL', r / 9
    rm.use_smooth_shade = True
    sm = o.modifiers.new('thumb', 'SMOOTH')
    sm.iterations = 6
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    for name in ('one lump', 'thumb'):  # once, not for every picture
        bpy.ops.object.modifier_apply(modifier=name)
    lumpy(o, much)
    o.scale.y = flat
    o.data.materials.clear()
    o.data.materials.append(m)
    o.parent = parent
    return o


# ── The two of them ───────────────────────────────────────────────────────
class Letter:
    def __init__(self, name, skin, eyes, mouth):
        self.root = empty(name)
        self.body = empty(name + ' body', self.root)
        self.eyes_at, self.mouth_at = eyes, mouth
        white, black = clay('eye clay', (0.90, 0.87, 0.80), 0.5), clay('black clay', (0.012, 0.011, 0.014))
        self.eye = []
        for x, y, z in eyes:
            g = empty('eye', self.body, (x, y, z))
            w = ball((0, 0, 0), (0.225, 0.20, 0.255), white, g)
            p = ball((0, -0.17, 0), (0.095, 0.05, 0.11), black, g)
            lid = ball((0, 0, 0), (0.25, 0.235, 0.275), skin, g)
            cut = lid.modifiers.new('half', 'BOOLEAN')
            half = box((x, y, z), (2, 2, 2), black, 0)
            half.hide_render, half.parent = True, lid
            half.location, half.scale = (0, 0, -4), (4, 4, 4)
            cut.object, cut.operation, cut.solver = half, 'DIFFERENCE', 'EXACT'
            brow = Tube(3, 0.045, black, self.body)
            self.eye.append((g, w, p, lid, brow))
        self.hole = lumpy(ball(mouth, (0.2, 0.05, 0.1), clay('mouth clay', (0.10, 0.012, 0.02)), self.body), 0.02)
        self.tongue = ball(mouth, (0.12, 0.05, 0.05), clay('tongue clay', (0.75, 0.13, 0.14)), self.body)
        self.teeth = box(mouth, (0.26, 0.05, 0.06), white, 0.02, self.body)
        self.lips = Tube(5, 0.034, black, self.body)
        self.arms = [(Tube(3, 0.085, skin, self.body), lumpy(ball((0, 0, 0), (0.155, 0.13, 0.155), skin, self.body), 0.03)) for _ in (0, 1)]
        self.shoulder = [(-0.86, 0.02, 0.62), (0.86, 0.02, 0.62)]

    def act(self, who, t, x=0, y=0, z=0, yaw=0, roll=0, pitch=0, tall=1.0, wide=None, lid=0.2, look=(0, 0), angry=0, up=0, smile=0, hl=(-1.15, -0.2, 0.25), hr=(1.15, -0.2, 0.25), mouth=1.0, eye=1.0):
        """`tall` squashes the lump, and what it loses in height it gains in width."""
        wide = wide or 1 / math.sqrt(max(0.05, tall))
        self.root.location, self.root.rotation_euler = (x, y, z), (pitch, roll, yaw)
        self.body.scale = (wide, wide if tall > 0.4 else 1, tall)
        o = say(t, who) * mouth
        for i, ((g, w, p, l, brow), (ex, ey, ez)) in enumerate(zip(self.eye, self.eyes_at)):
            side = -1 if i == 0 else 1
            g.scale = (eye / wide, eye, eye / tall)
            p.location = (look[0] * 0.10, -0.175 + 0.02 * abs(look[0]), look[1] * 0.11)
            l.rotation_euler = (lerp(-1.15, 0.95, clamp(lid)), 0, 0)
            b = ez + (0.36 + 0.10 * up) / tall
            brow.set([(ex - 0.20, ey - 0.12, b + (0.0 if side > 0 else 0.12) * angry - (0.12 * angry if side > 0 else 0)), (ex, ey - 0.16, b + 0.05), (ex + 0.20, ey - 0.12, b + (0.0 if side < 0 else 0.12) * angry - (0.12 * angry if side < 0 else 0))], [min(3, 1 / tall ** 0.8)] * 3)
        mx, my, mz = self.mouth_at
        open_ = o > 0.12
        for q in (self.hole, self.tongue, self.teeth):
            q.hide_render = not open_
        self.lips.o.hide_render = open_
        h, k = 0.05 + 0.17 * o, 0.15 + 0.05 * o
        self.hole.scale = (k * mouth ** 0.5, 0.05, h * mouth ** 0.3)
        self.hole.location = (mx + look[0] * 0.03, my, mz)
        self.tongue.location, self.tongue.scale = (mx, my - 0.030, mz - h * 0.55), (k * 0.62, 0.035, h * 0.35)
        self.teeth.location, self.teeth.scale = (mx, my - 0.035, mz + h * 0.66), (k * 5.4, 1, 0.9 + o)
        self.lips.set([(mx + 0.17 * u, my - 0.03, mz + smile * 0.10 * (u * u) - smile * 0.04) for u in (-1, -0.5, 0, 0.5, 1)])
        for (arm, hand), s, h_, sg in zip(self.arms, self.shoulder, (hl, hr), (-1, 1)):
            mid = [(a + b) / 2 for a, b in zip(s, h_)]
            arm.set([s, (mid[0] + sg * 0.12, mid[1] - 0.05, mid[2] - 0.06), h_])
            hand.location = h_
            hand.scale = (0.155 / wide, 0.13, 0.155 / tall)

    def show(self, on):
        for o in self.root.children_recursive:
            if o.name.startswith('Cube') and o.parent and o.parent.name.startswith('Sphere'):
                continue
            o.hide_render = not on


class Stage:
    def __init__(self):
        coral, mint = clay('coral clay', (0.80, 0.125, 0.045)), clay('blue clay', (0.045, 0.21, 0.56))
        # Q sits: a ring with a foot stuck to it
        self.q = Letter('Q', coral, [(-0.26, -0.24, 1.98), (0.26, -0.24, 1.98)], (0.0, -0.37, 0.37))
        sausage([(0.80 * math.cos(a), 0, 1.02 + 0.80 * math.sin(a)) for a in [TAU * i / 12 for i in range(12)]], 0.345, coral, self.q.body, True)
        sausage([(0.34, -0.20, 0.62), (0.66, -0.27, 0.30), (1.04, -0.22, 0.17)], 0.175, coral, self.q.body)
        # U is one roll, bent
        self.u = Letter('U', mint, [(-0.70, -0.24, 1.72), (0.70, -0.24, 1.72)], (0.0, -0.38, 0.42))
        sausage([(-0.70, 0, 1.68), (-0.72, 0, 0.98), (-0.48, 0, 0.47), (0, 0, 0.36), (0.48, 0, 0.47), (0.72, 0, 0.98), (0.70, 0, 1.68)], 0.36, mint, self.u.body)
        self.u.shoulder = [(-1.0, 0.0, 0.80), (1.0, 0.0, 0.80)]
        # A front room, made on a kitchen table
        lumpy(box((0, -3, -0.25), (18, 18, 0.5), clay('floor clay', (0.62, 0.34, 0.09), 0.6), 0.02), 0.03)
        wall, stripe = clay('wall clay', (0.80, 0.52, 0.32), 0.6), clay('stripe clay', (0.70, 0.22, 0.19), 0.6)
        box((0, 2.6, 4), (18, 0.3, 9), wall, 0.02)
        r = random.Random(4)
        for i in range(-7, 8):
            pts = [(i * 0.92 + r.uniform(-0.05, 0.05), 2.42, z) for z in (0.3, 2.0, 4.0, 6.5, 9.0)]
            sausage(pts, 0.13, stripe, None, much=0.04, flat=1)
        sausage([(-8, 2.36, 0.16), (-3, 2.36, 0.18), (2, 2.36, 0.15), (8, 2.36, 0.17)], 0.17, clay('skirting clay', (0.90, 0.84, 0.72)), None)
        rug = clay('rug clay', (0.10, 0.42, 0.36))
        for k, (rad, m) in enumerate(((2.55, rug), (1.95, clay('rug inner clay', (0.88, 0.76, 0.48))), (1.35, rug))):
            lumpy(ball((0, -0.45, 0.0 + 0.02 * k), (rad, rad * 0.62, 0.06), m), 0.02)
        self.frame = empty('picture', None, (0.0, 2.28, 3.75))
        for a, b in (((-0.72, 0, -0.55), (0.72, 0, -0.55)), ((0.72, 0, -0.55), (0.72, 0, 0.55)), ((0.72, 0, 0.55), (-0.72, 0, 0.55)), ((-0.72, 0, 0.55), (-0.72, 0, -0.55))):
            sausage([a, b], 0.10, clay('gold clay', (0.85, 0.55, 0.10)), self.frame)
        box((0, 0.0, 0), (1.44, 0.10, 1.1), clay('mount clay', (0.92, 0.88, 0.76)), 0, self.frame)
        for px, m, u in ((-0.30, coral, False), (0.30, mint, True)):  # the two of them, on a better day
            pts = [(px - 0.17, -0.05, 0.2), (px - 0.16, -0.05, -0.12), (px, -0.05, -0.24), (px + 0.16, -0.05, -0.12), (px + 0.17, -0.05, 0.2)] if u else [(px + 0.2 * math.cos(TAU * i / 8), -0.05, 0.22 * math.sin(TAU * i / 8)) for i in range(8)]
            sausage(pts, 0.06, m, self.frame, closed=not u, much=0.0)
            if not u:
                sausage([(px + 0.06, -0.10, -0.10), (px + 0.24, -0.10, -0.30)], 0.05, m, self.frame, much=0.0)
        # Packed
        self.case = empty('case')
        hide = clay('case clay', (0.30, 0.13, 0.05))
        lumpy(box((0, 0, 0.30), (0.95, 0.36, 0.60), hide, 0.10, self.case), 0.03)
        sausage([(-0.16, 0, 0.60), (-0.12, 0, 0.76), (0.12, 0, 0.76), (0.16, 0, 0.60)], 0.05, hide, self.case)
        for x in (-0.27, 0.27):
            box((x, 0, 0.30), (0.10, 0.40, 0.63), clay('strap clay', (0.80, 0.50, 0.16)), 0.03, self.case)
        # The other word
        self.keys = []
        for i, c in enumerate('QWERTY'):
            k = empty('key')
            slab = lumpy(box((0, 0, 0), (0.60, 0.30, 0.60), clay('key clay', (0.90, 0.80, 0.58)), 0.11, k), 0.02)
            slab.modifiers['bevel'].segments = 5
            self.write(c, 0.46, clay('key ink clay', (0.75, 0.06, 0.05) if i == 0 else (0.06, 0.05, 0.10)) if i == 0 else clay('key dark clay', (0.06, 0.05, 0.10)), k, (0, -0.16, -0.16), 0.035)
            self.keys.append(k)
        # What is said, in clay, standing at the front of the table
        self.lines = []
        for n in TIMING['lines']:
            row, size = [], 0.52
            for w in n['words']:
                big = w['text'].isupper() and len(w['text']) > 3
                row.append((self.write(w['text'], size * (1.75 if big else 1), clay('shout clay', (0.80, 0.06, 0.04)) if big else clay('word clay', (0.055, 0.035, 0.085)), None, (0, 0, 0), 0.055), big))
            self.lines.append(row)
        bpy.context.view_layer.update()
        self.widths = {w.name: w.dimensions.x for row in self.lines for w, _ in row}  # before anything is scaled
        self.lights()

    def write(self, body, size, m, parent, loc, deep):
        c = bpy.data.curves.new('word', 'FONT')
        c.body, c.size, c.align_x, c.extrude, c.bevel_depth, c.bevel_resolution, c.space_character = body, size, 'CENTER', deep, 0.012 * size / 0.5, 3, 1.05
        c.font = bpy.data.fonts.load(os.path.join(HERE, 'fonts', 'lilita-one.ttf'), check_existing=True)
        c.materials.append(m)
        o = link(bpy.data.objects.new('word', c), parent)
        o.location, o.rotation_euler = loc, (math.pi / 2, 0, 0)
        return o

    def lights(self):
        for size, loc, at, energy, colour in ((1.3, (-3.6, -4.6, 5.8), (0, 0, 0.8), 560, (1.0, 0.86, 0.68)), (5, (5, -5, 3.5), (0, 0, 1), 110, (0.72, 0.82, 1.0)), (1.6, (3.4, 1.6, 4.6), (0, 0, 1.2), 260, (1.0, 0.80, 0.62))):
            d = bpy.data.lights.new('lamp', 'AREA')
            d.size, d.energy, d.color = size, energy, colour
            o = link(bpy.data.objects.new('lamp', d))
            o.location = loc
            aim(o, at)
        w = bpy.data.worlds.new('w')
        bpy.context.scene.world = w
        w.use_nodes = True
        w.node_tree.nodes['Background'].inputs[0].default_value = (0.09, 0.08, 0.09, 1)

    def caption(self, t, y, z, scale=1.0):
        now = next((i for i in reversed(range(5)) if TIMING['lines'][i]['at'] - 0.03 <= t < TIMING['lines'][i]['at'] + TIMING['lines'][i]['dur'] + 0.2), None)
        for i, row in enumerate(self.lines):
            for w, _ in row:
                w.hide_render = True
            if i != now:
                continue
            gap, small = 0.17, [w for w in row if not w[1]]
            for group, up in ((small, 0.62 if len(small) < len(row) else 0), ([w for w in row if w[1]], 0)):
                x = -(sum(self.widths[w.name] for w, _ in group) + gap * (len(group) - 1)) / 2 * scale if group else 0
                for w, _ in group:
                    at = TIMING['lines'][i]['words'][[k for k, _ in row].index(w)]['at']
                    wide = self.widths[w.name]
                    w.hide_render = t < at - 0.04 or (up > 0 and t >= SHOUT - 0.04)  # the shout has the stage to itself
                    pop = track(t, (at - 0.05, 0.55), (at + 0.10, 1, 'back'))
                    w.location = (x + wide * scale / 2, y, z)
                    w.rotation_euler = (math.pi / 2 - 0.10, 0.05 * math.sin(i * 3 + x * 5), 0)
                    w.scale = (scale * pop,) * 3
                    x += (wide + gap) * scale


GONE = (0, 0, -20)


def on_set(s, t, q=True, u=True, keys=False, case=None):
    dent_again(int(round(t * FPS)))
    s.frame.location = (0.0, 2.28, 4.1)
    s.q.show(q)
    s.u.show(u)
    s.case.location = case or GONE
    if not keys:
        for k in s.keys:
            k.location = GONE


def blink(t, *at):
    return max(clamp(1 - abs(t - a) / 0.10) for a in at)


CUT_WHO, CUT_QW, CUT_BOARD, CUT_END = WHO['at'] - 0.12, QW['at'] - 0.10, BOARD['at'] - 0.08, BOARD['at'] + BOARD['dur'] + 0.08


def shot_over(s, t):
    on_set(s, t, case=(-1.72, -0.95, 0.03))
    hurt, away = OVER['at'] + OVER['dur'] * 0.72, MET['at']
    s.u.act('u', t, x=1.16, yaw=-0.38, tall=1 + 0.14 * settle(t, hurt, speed=20, damp=6) - 0.10 * smooth(t, away + 0.4, away + 0.9), lid=track(t, (hurt, 0.50), (hurt + 0.12, 0.0)) + blink(t, 0.4), look=(-0.7, 0), angry=-0.8 * smooth(t, hurt, hurt + 0.1), up=1.2 * smooth(t, hurt, hurt + 0.1), smile=track(t, (hurt, 0.9), (hurt + 0.15, -1.0)), hl=track(t, (hurt, (-1.15, -0.3, 0.30)), (hurt + 0.2, (-0.50, -0.62, 0.72), 'back')), hr=track(t, (hurt, (1.15, -0.3, 0.30)), (hurt + 0.2, (0.50, -0.62, 0.72), 'back')))
    s.q.act('q', t, x=-1.10, yaw=track(t, (away - 0.1, 0.36), (away + 0.2, -0.25, 'back')), roll=track(t, (away - 0.1, 0.0), (away + 0.2, -0.05)), tall=1 + 0.05 * settle(t, away, speed=18, damp=6), lid=0.46 + 0.6 * blink(t, away + 0.05), look=(track(t, (away - 0.1, 0.6), (away + 0.15, -0.7)), 0), angry=-0.5, up=0.4, smile=-0.6, hl=(-0.95, -0.80, 0.80), hr=track(t, (away - 0.1, (1.15, -0.3, 0.30)), (away + 0.25, (0.98, -0.45, 1.72), 'back')))
    s.caption(t, -2.5, 0.13, 0.92)
    return (0, -11.4 + 0.45 * smooth(t, 0, CUT_WHO), 2.9), (0, 0, 1.62), 47, 3.2, None


def shot_who(s, t):
    g = CUT_WHO + t
    on_set(s, g, q=False)
    k = track(t, (0, 0.0), (0.20, 1.0, 'back'))
    s.u.act('u', g, tall=lerp(0.70, 1.26, k), lid=0, look=(-0.7, 0.1), angry=0.9, up=0.4, eye=lerp(0.9, 1.25, k), smile=-1, mouth=1.35, hl=(-1.35, -0.3, lerp(0.3, 1.35, k)), hr=(1.35, -0.3, lerp(0.3, 1.35, k)))
    s.caption(g, -1.75, 0.13, 0.80)
    return (0.15, -7.2, 2.0), (0, 0, 1.55), 44, 2.4, None


def shot_qwerty(s, t):
    g = CUT_QW + t
    on_set(s, g, u=False, keys=True)
    at = WORD
    s.q.act('q', g, y=0.2, tall=1 - 0.12 * settle(g, at, speed=22, damp=7), yaw=track(g, (at - 0.1, -0.30), (at + 0.1, 0.0)), lid=track(g, (at, 0.5), (at + 0.12, 0.18)) + blink(g, QW['at'] + 0.45), look=(track(g, (at - 0.1, -0.7), (at + 0.05, 0.0)), track(g, (at, 0), (at + 0.15, 0.95))), up=track(g, (at, 0.2), (at + 0.15, 1.2)), angry=-0.3, smile=0.9, hl=track(g, (at - 0.05, (-1.15, -0.3, 0.3)), (at + 0.15, (-1.30, -0.35, 1.75), 'back')), hr=track(g, (at - 0.05, (1.15, -0.3, 0.3)), (at + 0.15, (1.30, -0.35, 1.75), 'back')))
    for i, k in enumerate(s.keys):  # balls of clay that jump up and land as keys
        a = at + 0.045 * i
        u = track(g, (a, 0.0), (a + 0.28, 1.0, 'back'))
        k.location = (lerp(0.4 * (i - 2.5), -1.60 + 0.64 * i, clamp(u)), 0.15, lerp(-0.5, 3.15 + 0.10 * math.sin(i * 2.2), u))
        sq = 1 + 0.35 * settle(g, a + 0.24, speed=24, damp=8)
        k.scale = (0.95 * sq, 1, 0.95 * (2 - sq))
        k.rotation_euler = (0, 0.07 * math.sin(i * 1.9) + 0.05 * math.sin(g * 8 + i), 0)
    s.frame.location = GONE
    pull = smooth(g, at - 0.12, at + 0.2)
    s.caption(g, -1.9, 0.13, lerp(0.60, 0.92, pull))  # the camera starts close
    return (0, lerp(-6.8, -9.6, pull), 2.3), (0, 0, lerp(1.45, 1.95, pull)), 45, 3.0, None


def shot_board(s, t):
    g = CUT_BOARD + t
    on_set(s, g, q=False)
    k = track(g, (SHOUT - 0.06, 0.0), (SHOUT + 0.12, 1.0, 'back'))
    s.u.act('u', g, y=-0.3 * k, x=0.05 * math.sin(g * 70) * k, tall=lerp(0.92, 1.24, k) + 0.04 * math.sin(g * 50) * k, wide=lerp(1.0, 1.10, k), lid=lerp(0.35, 0, k), look=(0, 0.05), angry=1.3, up=-0.3 + 0.6 * k, eye=lerp(1, 1.3, k), smile=-1, mouth=lerp(1.0, 2.7, k), hl=(-1.40, -0.4, lerp(0.35, 1.65, k)), hr=(1.40, -0.4, lerp(0.35, 1.65, k)))
    s.caption(g, -2.0, 0.13, 0.52 if g >= SHOUT - 0.04 else 0.95)
    return (0.0, lerp(-7.6, -7.2, k), 2.1), (0, 0, 1.35), 41, 2.6, None


def shot_flat(s, t):
    """What a shout does to somebody made of clay."""
    g = CUT_END + t
    on_set(s, g, u=False, case=(1.75, 0.3, 0.03))
    s.q.act('q', g, tall=0.30 + 0.05 * settle(g, CUT_END, speed=20, damp=5), wide=1.42, lid=0.35 + 0.65 * blink(g, CUT_END + 0.38), look=(0, 0.1), angry=-0.9, up=0.2, smile=-0.5, eye=0.92, hl=(-1.15, -0.5, 0.3), hr=(1.15, -0.5, 0.3))
    s.caption(g, -2.2, 0.13, 0.78)
    s.q.lips.o.hide_render = True
    return (0, -7.6, 3.2), (0, 0, 0.75), 45, 2.6, None


SHOTS = [('over', 0.0, CUT_WHO, shot_over), ('who', CUT_WHO, CUT_QW, shot_who), ('qwerty', CUT_QW, CUT_BOARD, shot_qwerty), ('board', CUT_BOARD, CUT_END, shot_board), ('flat', CUT_END, END, shot_flat)]
