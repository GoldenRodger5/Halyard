"""Butter in wool: Gary is in the pan, and Gary is fine with it.

Needle felt has three tells, and all of them are here: loose fibres that catch
the light round every edge, thread where two pieces are sewn together, and
glass beads for eyes, the only shiny thing in the picture. Posed twelve times a
second. Times come from flat/butter_felt.timing.js.

    python render.py butter_felt OUT --width 540 --samples 10
"""
import json
import math
import os
import random

import bpy

from kit import Tube, aim, ball, box, clamp, empty, lathe, lerp, link, settle, smooth, track

FPS = 12
HERE = os.path.dirname(os.path.abspath(__file__))
_src = os.environ.get('FELT_TIMING') or os.path.join(HERE, '..', 'flat', 'butter_felt.timing.js')
TIMING = json.loads(open(_src).read().split('=', 1)[1].strip().rstrip(';'))
HOT, STOVE, CALM, MELT, WORTH = TIMING['lines']
END = TIMING['end']
FUZZ = float(os.environ.get('FELT_FUZZ', 1))


def say(t, who):
    for n in TIMING['lines']:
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


# ── Two friends ───────────────────────────────────────────────────────────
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


class Stage:
    def __init__(self):
        bead = plain('bead', (0.004, 0.004, 0.006), 0.05, 1.0)
        thread = wool('thread', (0.90, 0.84, 0.70))
        dark = wool('dark thread', (0.05, 0.022, 0.022))
        cheek = wool('cheek', (0.86, 0.22, 0.20))
        self.butter(wool('butter', (1.0, 0.60, 0.07)), bead, thread, cheek, dark)
        self.toast(bead, thread, cheek, dark)
        self.pan(thread)
        self.room(thread)
        self.lights()

    def butter(self, m, bead, thread, cheek, dark):
        self.gary = empty('gary', None, (-0.28, -0.55, 0.62))
        o = lump(box((0, 0, 0.62), (0.98, 0.72, 1.24), m, 0.12, self.gary), 0.045, 0.05)
        o.location = (0, 0, 0.62)
        base = o.shape_key_add(name='stick')
        slump, pool = o.shape_key_add(name='slump'), o.shape_key_add(name='pool')
        r = random.Random(3)
        lobes = [(r.uniform(0, 6.28), r.uniform(0.05, 0.13), n) for n in (2, 3, 5)]
        for i, v in enumerate(base.data):
            x, y, z = v.co
            h = clamp((z + 0.62) / 1.24)
            low = (1 - h) ** 1.6
            slump.data[i].co = (x * (1.0 + 0.62 * low) + 0.16 * h * h, y * (1 + 0.55 * low), -0.62 + (z + 0.62) * 0.66 - 0.05 * low * abs(x))
            a, d = math.atan2(y, x), math.hypot(x / 0.49, y / 0.36)
            edge = 1.0 + sum(k * math.sin(n * a + p) for p, k, n in lobes)
            top = 0.10 + 0.20 * math.exp(-(d * 0.9) ** 2 * 2.2)
            pool.data[i].co = (math.cos(a) * min(1.25, d) * 0.80 * edge, math.sin(a) * min(1.25, d) * 0.62 * edge, -0.60 + h * top)
        self.stick = fuzz(o, 5200, 0.050)
        self.keys = slump, pool
        self.gface = Face(self.gary, bead, thread, cheek, dark, 1.0)
        self.garms = [(Tube(3, 0.055, m, self.gary), fuzz(ball((0, 0, 0), 0.085, m, self.gary), 160, 0.05)) for _ in (0, 1)]

    def toast(self, bead, thread, cheek, dark):
        crust, crumb = wool('crust', (0.36, 0.145, 0.04)), wool('crumb', (0.90, 0.68, 0.40))
        self.bread = empty('toast', None, (1.12, 0.35, 0.36))
        def slab(w, h, d, y, m):
            a = box((0, y, h * 0.40), (w, d, h * 0.80), m, 0.10, self.bread)
            parts = [a] + [ball((s * w * 0.27, y, h * 0.80), (w * 0.31, d / 2, h * 0.22), m, self.bread) for s in (-1, 1)]
            bpy.ops.object.select_all(action='DESELECT')
            for p in parts:
                p.select_set(True)
                bpy.context.view_layer.objects.active = p
                for q in list(p.modifiers):
                    bpy.ops.object.modifier_apply(modifier=q.name)
                bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            bpy.context.view_layer.objects.active = a
            bpy.ops.object.join()
            return lump(a, 0.05, 0.03)
        fuzz(slab(1.36, 1.72, 0.36, 0, crust), 4200, 0.075)
        fuzz(slab(1.12, 1.50, 0.16, -0.16, crumb), 3000, 0.055).location.z += 0.10
        edge = [(-0.50, -0.262, 0.16), (-0.50, -0.262, 1.20), (-0.36, -0.262, 1.52), (0, -0.262, 1.40), (0.36, -0.262, 1.52), (0.50, -0.262, 1.20), (0.50, -0.262, 0.16), (-0.50, -0.262, 0.16)]
        stitches(edge, thread, self.bread, 0.14, 0.018)
        self.tface = Face(self.bread, bead, thread, cheek, dark, 1.05)
        self.tarms = [(Tube(3, 0.055, crust, self.bread), fuzz(ball((0, 0, 0), 0.095, crust, self.bread), 160, 0.05)) for _ in (0, 1)]

    def pan(self, thread):
        iron, ring = wool('pan', (0.045, 0.05, 0.07)), wool('hob', (0.16, 0.16, 0.18))
        p = lathe([(0.0, 0.50), (1.05, 0.50), (1.26, 0.60), (1.36, 0.86), (1.45, 0.86), (1.40, 0.56), (1.18, 0.40), (0.0, 0.40)], iron)
        p.location = (-0.28, -0.55, 0)
        fuzz(p, 5200, 0.055)
        h = lump(box((-2.35, -0.95, 0.76), (1.9, 0.30, 0.16), iron, 0.07), 0.05, 0.02)
        h.rotation_euler = (0, -0.06, 0.18)
        fuzz(h, 900, 0.055)
        fuzz(lathe([(0.0, 0.0), (1.0, 0.0), (1.06, 0.10), (0.9, 0.16), (0.0, 0.16)], ring, None, (-0.28, -0.55, 0)), 900, 0.05)
        self.flames = []
        hot, core = wool('flame', (0.95, 0.20, 0.03)), wool('flame core', (1.0, 0.62, 0.10))
        for i in range(9):
            a = -math.pi + (i + 0.5) * math.pi / 9
            g = empty('flame', None, (-0.28 + 0.98 * math.cos(a), -0.55 + 0.98 * math.sin(a), 0.10))
            for m, w, tall, y in ((hot, 0.115, 0.25, 0), (core, 0.06, 0.14, -0.10)):
                f = ball((0, y, tall * 0.8), (w, 0.07, tall), m, g)
                for v in f.data.vertices:  # a drop, not an egg
                    v.co.x *= 1 - 0.75 * clamp(v.co.z)
                fuzz(f, 200, 0.04)
            self.flames.append(g)

    def room(self, thread):
        top, wall = wool('counter', (0.70, 0.66, 0.58), 0.5), wool('wall', (0.045, 0.19, 0.20), 0.4)
        fuzz(box((0, -2.5, -0.15), (12, 9, 0.30), top, 0.05), 9000, 0.06)
        fuzz(box((0, 2.0, 3), (12, 0.3, 8), wall, 0.05), 7000, 0.07)
        for z in (0.55, 5.6):
            stitches([(-5, 1.83, z), (5, 1.83, z)], thread, None, 0.34, 0.035)
        # Morning, sewn on
        sky, sun, frame = wool('sky', (0.40, 0.66, 0.74)), wool('sun', (0.96, 0.50, 0.10)), wool('frame', (0.88, 0.80, 0.66))
        fuzz(box((-0.75, 1.80, 3.55), (2.3, 0.10, 2.0), frame, 0.05), 2600, 0.06)
        fuzz(box((-0.75, 1.74, 3.55), (1.96, 0.10, 1.66), sky, 0.04), 1800, 0.05)
        fuzz(ball((-0.45, 1.68, 3.65), (0.40, 0.06, 0.40), sun), 700, 0.06)
        for x, z, w in ((-1.15, 3.20, 0.42), (-0.86, 3.12, 0.34), (-0.95, 3.32, 0.28)):
            fuzz(ball((x, 1.63, z), (w, 0.07, w * 0.42), wool('cloud', (0.93, 0.91, 0.86))), 500, 0.07)
        box((-0.75, 1.66, 3.55), (0.09, 0.08, 1.7), frame, 0.02), box((-0.75, 1.66, 3.55), (2.0, 0.08, 0.09), frame, 0.02)
        stitches([(-1.82, 1.73, 2.63), (0.32, 1.73, 2.63), (0.32, 1.73, 4.47), (-1.82, 1.73, 4.47), (-1.82, 1.73, 2.63)], wool('red thread', (0.75, 0.12, 0.10)), None, 0.18, 0.02)

    def lights(self):
        for size, loc, at, energy, colour in ((1.0, (-3.4, -3.8, 5.6), (0, 0, 0.8), 560, (1.0, 0.86, 0.68)), (5, (5, -5, 3.0), (0, 0, 1), 95, (0.70, 0.82, 1.0)), (1.4, (3.2, 1.2, 4.4), (0.2, 0, 1.2), 380, (1.0, 0.82, 0.62))):
            d = bpy.data.lights.new('lamp', 'AREA')
            d.size, d.energy, d.color = size, energy, colour
            o = link(bpy.data.objects.new('lamp', d))
            o.location = loc
            aim(o, at)
        d = bpy.data.lights.new('glow', 'POINT')
        d.energy, d.color, d.shadow_soft_size = 14, (1.0, 0.36, 0.08), 0.3
        self.glow = link(bpy.data.objects.new('glow', d))
        self.glow.location = (-0.28, -1.75, 0.30)
        w = bpy.data.worlds.new('w')
        bpy.context.scene.world = w
        w.use_nodes = True
        w.node_tree.nodes['Background'].inputs[0].default_value = (0.10, 0.09, 0.09, 1)

    # ── Acting ──
    def pose(self, t):
        """Everything is a function of the moment, so any picture can be drawn alone."""
        r = random.Random(int(round(t * FPS)))
        for f in self.flames:
            f.scale = (r.uniform(0.85, 1.1), 1, r.uniform(0.7, 1.25))
            f.rotation_euler = (0, r.uniform(-0.16, 0.16), 0)
        self.glow.data.energy = r.uniform(10, 17)
        gone = MELT['at'] + MELT['dur']
        # He slumps while he is saying how good it feels, and the rest goes while Toast shouts
        slump = track(t, (0, 0.0), (STOVE['at'], 0.10), (CALM['at'], 0.28), (CALM['at'] + CALM['dur'], 0.95), (gone, 0.7))
        pool = track(t, (MELT['at'] - 0.05, 0.0), (gone + 0.25, 1.0))
        a, b = self.keys
        a.value, b.value = slump * (1 - pool), pool
        self.stick.data.update_tag()
        wob = 0.05 * settle(t, STOVE['at'], speed=20, damp=6)
        self.gary.scale = (1 - wob * 0.5, 1 - wob * 0.5, 1 + wob + 0.012 * math.sin(t * 5))
        z = 0.80 * (1 - pool) * lerp(1, 0.70, slump) + 0.255 * pool
        y = lerp(-0.375 - 0.10 * slump * (1 - pool), -0.40, pool)
        f = self.gface
        f.g.location = (0.10 * slump * (1 - pool), y, z)
        f.g.rotation_euler = (lerp(0.03, -0.92, pool), 0.12 * slump * (1 - pool) + 0.05 * math.sin(t * 3) * pool, lerp(0.16, 0, slump))
        f.g.scale = (1 + 0.14 * pool,) * 3
        relaxed = clamp(slump * 1.4 - 0.15)
        wink = abs(t - 0.62) < 0.07
        f.set(say(t, 'butter'), smile=lerp(0.15, 1.5, max(relaxed, pool)), shut=1 if wink or relaxed > 0.55 or pool > 0.5 else 0, brow=lerp(lerp(0.4, 1.0, relaxed), -0.6, pool), angry=-0.5)
        for (arm, hand), s in zip(self.garms, (-1, 1)):
            fan = (0.62 + 0.03 * math.sin(t * 26), -0.36, 0.98 + 0.13 * math.sin(t * 26))  # with a hand, because it is hot
            rest = (s * 0.72, -0.22, 0.50)
            early = clamp(1 - slump * 2.4) if s > 0 else 0
            behind = (s * lerp(0.74, 1.02, pool), lerp(-0.15, -0.10, pool), lerp(0.62, 0.16, max(pool, slump * 0.7)))
            to = [lerp(lerp(u, v, early), w, max(pool, clamp(slump * 1.2))) for u, v, w in zip(rest, fan, behind)]
            root = (s * lerp(0.47, 0.70, pool), -0.05, lerp(0.62, 0.13, max(pool, slump * 0.55)))
            arm.set([root, [(u + v) / 2 + (0.06 * s if k == 0 else 0) for k, (u, v) in enumerate(zip(root, to))], to])
            hand.location = to
        # Toast
        shock = track(t, (MELT['at'] - 0.10, 0.0), (MELT['at'] + 0.10, 1.0, 'back'), (WORTH['at'] - 0.25, 1.0), (WORTH['at'] + 0.1, 0.15))
        lean = track(t, (STOVE['at'] - 0.12, 0.0), (STOVE['at'] + 0.12, 1.0, 'back'), (CALM['at'], 0.8), (CALM['at'] + 0.3, 0.45))
        hop = 0.10 * abs(math.sin((t - MELT['at']) * 13)) * (1 if MELT['at'] < t < gone else 0)
        self.bread.location = (1.36 - 0.06 * lean, 0.30 - 0.12 * shock, 0.02 + hop)
        self.bread.rotation_euler = (0.05 * lean + 0.14 * shock, -0.07 * lean, -0.34 - 0.10 * lean)
        self.bread.scale = (1.22 * (1 - 0.03 * shock), 1.22, 1.22 * (1 + 0.06 * shock - 0.05 * settle(t, MELT['at'], speed=22, damp=6)))
        f = self.tface
        f.g.location = (0, -0.275, 1.02)
        after = t > gone + 0.05
        f.set(say(t, 'toast') * (1 + 0.5 * shock), smile=-1.0 if t > STOVE['at'] - 0.2 else 0.2, shut=1 if abs(t - (CALM['at'] + 0.35)) < 0.07 or abs(t - (WORTH['at'] + 0.35)) < 0.07 else 0, brow=lerp(0.1, 1.5, shock), angry=-0.9 * shock if not after else -1.1, wide=1 + 0.30 * shock)
        for (arm, hand), s in zip(self.tarms, (-1, 1)):
            up = (s * 0.84, -0.30, 1.62 + 0.10 * math.sin(t * 40 + s))
            down = (s * 0.80, -0.22, 0.52)
            point = (-0.92, -0.42, 0.72 + 0.05 * math.sin(t * 9)) if s < 0 else down
            to = [lerp(lerp(u, v, lean if t < CALM['at'] else 0.0), w, clamp(shock)) for u, v, w in zip(down, point, up)]
            root = (s * 0.62, -0.05, 0.78)
            arm.set([root, [(u + v) / 2 + (0.10 * s if k == 0 else 0) for k, (u, v) in enumerate(zip(root, to))], to])
            hand.location = to


# ── Shots: two friends, his face, the shout, the puddle ───────────────────
CUT_CALM, CUT_MELT, CUT_END = CALM['at'] - 0.10, MELT['at'] - 0.10, WORTH['at'] - 0.30


def shot_two(s, t):
    s.pose(t)
    return (0.28, -8.0 + 0.35 * smooth(t, 0, CUT_CALM), 2.55), (0.28, 0, 1.42), 45, 3.0, 7.2


def shot_calm(s, t):
    g = CUT_CALM + t
    s.pose(g)
    return (-0.55, -5.2 + 0.25 * smooth(g, CUT_CALM, CUT_MELT), 1.95), (-0.10, -0.5, 1.12), 45, 2.4, 4.2


def shot_melt(s, t):
    g = CUT_MELT + t
    s.pose(g)
    k = smooth(g, MELT['at'], MELT['at'] + 0.4)
    return (0.55, lerp(-7.0, -6.5, k), 2.2), (0.45, 0, 1.30), 44, 3.0, 6.2


def shot_end(s, t):
    g = CUT_END + t
    s.pose(g)
    return (-0.10, -5.0, 2.95), (0.05, -0.35, 0.98), 42, 2.6, 4.6


SHOTS = [('two', 0.0, CUT_CALM, shot_two), ('calm', CUT_CALM, CUT_MELT, shot_calm), ('melt', CUT_MELT, CUT_END, shot_melt), ('end', CUT_END, END, shot_end)]
