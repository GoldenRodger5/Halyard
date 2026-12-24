"""Needle felt: wool, thread and beads. Everything a felt film shares.

It has three tells: loose fibres that catch the light round every edge, thread
where two pieces are sewn together, and glass beads for eyes, the only shiny
thing in the picture. Pose it twelve times a second. `butter_felt.py` is a
finished film; `flat/new_film.py NAME --look felt` starts another.
"""
import json
import math
import os

import bpy

from kit import Tube, aim, ball, clamp, empty, lerp, link

FPS = 12
HERE = os.path.dirname(os.path.abspath(__file__))
FUZZ = float(os.environ.get('FELT_FUZZ', 1))  # 0.2 for a quick look


class Voices:
    """The recorded lines of a film: when each starts, and how open the mouth is."""

    def __init__(self, film):
        src = os.environ.get('FELT_TIMING') or os.path.join(HERE, '..', 'flat', film + '.timing.js')
        d = json.loads(open(src).read().split('=', 1)[1].strip().rstrip(';'))
        self.lines, self.end = d['lines'], d['end']

    def mouth(self, t, who):
        for n in self.lines:
            if n['who'] == who and 0 <= t - n['at'] < n['dur']:
                return n['mouth'][min(len(n['mouth']) - 1, int((t - n['at']) * 24))]
        return 0.0


# ── Wool ──────────────────────────────────────────────────────────────────
_wool = {}


def wool(name, color, scale=1.0):
    if name in _wool:
        return _wool[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.95
    b.inputs['Specular IOR Level'].default_value = 0.1
    b.inputs['Sheen Weight'].default_value, b.inputs['Sheen Roughness'].default_value = 0.35, 0.5
    co = n.new('ShaderNodeTexCoord')
    # Fibres lie in swirls: stretched noise, bent by more noise
    fine, big = n.new('ShaderNodeTexNoise'), n.new('ShaderNodeTexNoise')
    for t, s, d, w in ((fine, 34 * scale, 4, 2.2), (big, 3.2 * scale, 3, 0.6)):
        t.inputs['Scale'].default_value, t.inputs['Detail'].default_value, t.inputs['Distortion'].default_value = s, d, w
        l.new(co.outputs['Object'], t.inputs['Vector'])
    ramp = n.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.32, 0.68
    ramp.color_ramp.elements[0].color = (*[c * 0.76 for c in color], 1)
    ramp.color_ramp.elements[1].color = (*[min(1, c * 1.14 + 0.01) for c in color], 1)
    l.new(fine.outputs[0], ramp.inputs[0])
    l.new(ramp.outputs[0], b.inputs['Base Color'])
    add = n.new('ShaderNodeMath')
    add.operation = 'MULTIPLY_ADD'
    add.inputs[1].default_value = 0.35
    l.new(fine.outputs[0], add.inputs[0])
    l.new(big.outputs[0], add.inputs[2])
    bump = n.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = 0.9, 0.05
    l.new(add.outputs[0], bump.inputs['Height'])
    l.new(bump.outputs[0], b.inputs['Normal'])
    _wool[name] = m
    return m


def plain(name, color, rough, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value, b.inputs['Roughness'].default_value, b.inputs['Coat Weight'].default_value = (*color, 1), rough, coat
    return m


def fuzz(o, n, length=0.075, seed=1):
    """Loose fibres. They ride on the surface, so they follow it when it melts."""
    bpy.context.view_layer.objects.active = o
    p = o.modifiers.new('fuzz', 'PARTICLE_SYSTEM').particle_system
    p.seed = seed
    s = p.settings
    s.type, s.count, s.hair_length, s.hair_step = 'HAIR', max(1, int(n * FUZZ)), length, 3
    s.use_advanced_hair = True
    s.emit_from, s.use_modifier_stack = 'FACE', True
    s.brownian_factor, s.factor_random, s.length_random = 0.035, 0.02, 0.7
    s.tangent_factor = 0.02
    s.root_radius, s.tip_radius, s.radius_scale = 1.0, 0.4, 0.0032
    s.child_type, s.rendered_child_count = 'NONE', 1
    return o


def lump(o, fine=0.05, much=0.04):
    """One mesh with rounded, slightly uneven faces, ready to be pushed about."""
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    r = o.modifiers.new('one', 'REMESH')
    r.mode, r.voxel_size, r.use_smooth_shade = 'VOXEL', fine, True
    s = o.modifiers.new('soft', 'SMOOTH')
    s.iterations, s.factor = 8, 0.6
    tx = bpy.data.textures.new('tufts', 'CLOUDS')
    tx.noise_scale, tx.noise_depth = 0.45, 1
    d = o.modifiers.new('tufts', 'DISPLACE')
    d.texture, d.strength, d.mid_level = tx, much, 0.5
    for m in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)
    return o


def stitches(pts, m, parent=None, every=0.17, size=0.026):
    """A running stitch along a path of points."""
    out, left = [], 0.0
    for a, b in zip(pts, pts[1:]):
        d = math.dist(a, b)
        u = left
        while u + every * 0.55 <= d:
            p, q = [[lerp(x, y, k / d) for x, y in zip(a, b)] for k in (u, u + every * 0.55)]
            mid = [(x + y) / 2 for x, y in zip(p, q)]
            mid[1] -= size * 0.8
            out.append(Tube(3, size, m, parent).set([p, mid, q]).o)
            u += every
        left = max(0, u - d)
    return out


class Face:
    """Beads, thread and two pink cheeks, moved as one piece."""

    def __init__(self, parent, bead, thread, cheek, dark, size=1.0):
        self.g = empty('face', parent)
        self.size, self.eyes, self.lids, self.brows = size, [], [], []
        for s in (-1, 1):
            e = empty('eye', self.g, (s * 0.27 * size, 0, 0.12 * size))
            ball((0, 0, 0), (0.092 * size, 0.07 * size, 0.105 * size), bead, e)
            self.eyes.append(e)
            self.lids.append(Tube(3, 0.024 * size, dark, self.g))
            self.brows.append(Tube(3, 0.026 * size, dark, self.g))
            self.cheek = fuzz(ball((s * 0.47 * size, 0.035, -0.07 * size), (0.105 * size, 0.03, 0.075 * size), cheek, self.g), 160, 0.04)
        self.hole = ball((0, 0, 0), (0.1, 0.03, 0.1), dark, self.g)
        self.tongue = ball((0, 0, 0), (0.1, 0.03, 0.1), cheek, self.g)
        self.lips = Tube(5, 0.022 * size, dark, self.g)

    def set(self, o, smile=0.5, shut=0.0, brow=0.0, angry=0.0, wide=1.0):
        k = self.size
        for i, (e, l, b) in enumerate(zip(self.eyes, self.lids, self.brows)):
            s = -1 if i == 0 else 1
            closed = shut > 0.6
            e.scale = (wide, 1, wide) if not closed else (0.001,) * 3
            x, z = s * 0.27 * k, 0.12 * k
            l.o.hide_render = not closed
            l.set([(x - 0.10 * k, -0.03, z + 0.01), (x, -0.05, z - 0.05 * k), (x + 0.10 * k, -0.03, z + 0.01)])
            up = z + (0.20 + 0.09 * brow) * k
            b.set([(x - 0.09 * k, -0.02, up + (0.07 * angry * k if s < 0 else -0.05 * angry * k)), (x, -0.035, up + 0.025 * k), (x + 0.09 * k, -0.02, up + (0.07 * angry * k if s > 0 else -0.05 * angry * k))])
        open_ = o > 0.13
        self.hole.hide_render = self.tongue.hide_render = not open_
        self.lips.o.hide_render = open_
        w, h = (0.09 + 0.05 * o) * k, (0.035 + 0.13 * o) * k
        z = -0.13 * k
        self.hole.location, self.hole.scale = (0, -0.005, z), (w, 0.035, h)
        self.tongue.location, self.tongue.scale = (0, -0.022, z - h * 0.5), (w * 0.62, 0.03, h * 0.38)
        self.lips.set([(0.13 * k * u, -0.03, z + smile * 0.06 * k * u * u - smile * 0.025 * k) for u in (-1, -0.5, 0, 0.5, 1)])


def room_lights(glow=None):
    """A low warm key that catches the fibres, a cool fill, a rim behind the heads. `glow` is a place for a small fire."""
    for size, loc, at, energy, colour in ((1.0, (-3.4, -3.8, 5.6), (0, 0, 0.8), 560, (1.0, 0.86, 0.68)), (5, (5, -5, 3.0), (0, 0, 1), 95, (0.70, 0.82, 1.0)), (1.4, (3.2, 1.2, 4.4), (0.2, 0, 1.2), 380, (1.0, 0.82, 0.62))):
        d = bpy.data.lights.new('lamp', 'AREA')
        d.size, d.energy, d.color = size, energy, colour
        o = link(bpy.data.objects.new('lamp', d))
        o.location = loc
        aim(o, at)
    w = bpy.data.worlds.new('w')
    bpy.context.scene.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.10, 0.09, 0.09, 1)
    if not glow:
        return None
    d = bpy.data.lights.new('glow', 'POINT')
    d.energy, d.color, d.shadow_soft_size = 14, (1.0, 0.36, 0.08), 0.3
    o = link(bpy.data.objects.new('glow', d))
    o.location = glow
    return o


class Arm:
    """A soft arm with a mitten on the end, bent at the middle."""

    def __init__(self, parent, m, size=1.0):
        self.arm = Tube(3, 0.055 * size, m, parent)
        self.hand = fuzz(ball((0, 0, 0), 0.09 * size, m, parent), 160, 0.05)

    def set(self, root, to, bow=0.08):
        self.arm.set([root, [(u + v) / 2 + (bow if k == 0 else 0) for k, (u, v) in enumerate(zip(root, to))], to])
        self.hand.location = to
