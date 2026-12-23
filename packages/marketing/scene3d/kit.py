"""Materials, shapes and timing helpers for the 3D lane.

Everything here is made from scratch at run time, so the repository holds no
model files and nothing needs a licence beyond the two OFL fonts in `fonts/`.
"""
import json
import math
import os
import random

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
TAU = math.tau


# ── Timing ────────────────────────────────────────────────────────────────
def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def smooth(t, a, b):
    """0 before a, 1 after b, eased at both ends."""
    if b <= a:
        return 1.0 if t >= a else 0.0
    u = clamp((t - a) / (b - a))
    return u * u * (3 - 2 * u)


def lerp(a, b, u):
    if isinstance(a, (tuple, list)):
        return tuple(lerp(x, y, u) for x, y in zip(a, b))
    return a + (b - a) * u


def track(t, *keys):
    """Keyed value. A key is (time, value) or (time, value, how).

    `how` shapes the move INTO that key: 'ease' (default), 'back' (overshoots,
    for anything with weight arriving), 'in' (accelerates, for a fall or a
    grab), 'out' (decelerates), 'cut' (jumps on the key).
    """
    if t <= keys[0][0]:
        return keys[0][1]
    for k0, k1 in zip(keys, keys[1:]):
        if t < k1[0]:
            u = (t - k0[0]) / (k1[0] - k0[0])
            how = k1[2] if len(k1) > 2 else 'ease'
            if how == 'cut':
                u = 0.0
            elif how == 'in':
                u = u * u * u
            elif how == 'out':
                u = 1 - (1 - u) ** 3
            elif how == 'back':
                c = 1.9
                u = 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2
            else:
                u = u * u * (3 - 2 * u)
            return lerp(k0[1], k1[1], u)
    return keys[-1][1]


def settle(t, at, amount=1.0, speed=17.0, damp=7.0):
    """A damped wobble that starts at `at`: landing, stopping, being let go."""
    k = t - at
    return 0.0 if k < 0 else amount * math.exp(-damp * k) * math.cos(speed * k)


def hop(t, a, b, height):
    """Height of a jump that leaves at a and lands at b."""
    u = (t - a) / (b - a)
    return 0.0 if u <= 0 or u >= 1 else height * 4 * u * (1 - u)


class Mouths:
    """Lips that follow the recording. `say(t, who)` is 0 shut to 1 wide."""

    def __init__(self, episode, lines, speakers, lead='pip'):
        with open(os.path.join(HERE, episode + '.mouth.json')) as f:
            self.lines = [(at, speakers.get(i, lead), m) for i, ((at, _), m) in enumerate(zip(lines, json.load(f)))]
        self.clock = lambda t: t  # a Cut puts its own here
        acting.SCRIPT[:] = self.lines

    def __call__(self, t, who='pip'):
        t = self.clock(t)
        for at, name, m in self.lines:
            k = (t - at) * 24
            if name == who and 0 <= k < len(m) - 1:
                i = int(k)
                return m[i] + (m[i + 1] - m[i]) * (k - i)
        return 0.0


class Cut:
    """The editor. Shots are drawn on a story clock; this plays them at the speed of the voices.

        cut = Cut(say, start=0.9, gaps=[0, 0.05, -0.15, ...], beats={7.2: 0.3})
        LINES, SHOTS, NOTES, END = cut.apply(LINES, SHOTS, NOTES, END)

    `gaps[i]` is the silence before line i, in seconds after the line or beat
    before it ends. Below zero, line i talks over it. `beats` pins anything else
    (a grab, a cut, a look) by its story time, the same way. Whatever lies between
    two pins speeds up or slows down to fit, so fast talk makes fast movement.
    Under 0.15 is an argument, 0.3 a normal turn, over 0.6 a held beat: spend few.
    """

    def __init__(self, say, start, gaps, beats=None):
        pins = [(at, g, len(m) / 24, i) for i, ((at, _, m), g) in enumerate(zip(say.lines, gaps))]
        assert len(pins) == len(say.lines), 'one gap for every line'
        pins += [(at, g, 0, None) for at, g in (beats or {}).items()]
        self.old, self.new, self.at, now = [0.0], [0.0], {}, start
        for at, gap, length, i in sorted(pins, key=lambda p: p[0]):
            on = max(now + gap, self.new[-1] + 0.02) if at > 0 else 0.0
            if at > 0:
                self.old.append(at)
                self.new.append(on)
            if i is not None:
                self.at[i] = on
            now = max(now, on + length) if gap < 0 else on + length
        say.lines = [(self.at[i], who, m) for i, (_, who, m) in enumerate(say.lines)]
        say.clock = self.play
        acting.SCRIPT[:] = say.lines

    def _map(self, t, a, b):
        i = next((i for i in range(1, len(a)) if t < a[i]), None)
        if i is None:
            return b[-1] + t - a[-1]
        return b[i - 1] + (t - a[i - 1]) * (b[i] - b[i - 1]) / (a[i] - a[i - 1])

    def play(self, t):
        """Story time to film time."""
        return self._map(t, self.old, self.new)

    def story(self, t):
        """Film time to story time."""
        return self._map(t, self.new, self.old)

    def apply(self, lines, shots, notes, end):
        f = self.play

        def quick(shot, start):
            return lambda stage, t: shot(stage, max(0.0, self.story(f(start) + t) - start))

        return ([(self.at[i], s) for i, (_, s) in enumerate(lines)], [(n, f(a), f(b), quick(shot, a)) for n, a, b, shot in shots],
                [(f(a), f(b), [(f(t), s) for t, s in rows]) for a, b, rows in notes], f(end))

    def mix(self, m, grid=0.12):
        """The same mixer on the story clock. Music lands on a steady beat, effects where they happen."""
        cut, seen = self, set()

        class Desk:
            def put(self, bus, t, x, gain=1.0, pan=0.0):
                t = cut.play(t)
                if bus == 'music':
                    t = round(t / grid) * grid
                    key = (round(t / grid), len(x))
                    if key in seen:  # two notes squeezed onto one beat: the first has it
                        return
                    seen.add(key)
                m.put(bus, t, x, gain, pan)

        return Desk()


# ── Materials ─────────────────────────────────────────────────────────────
_mats = {}
LOOK = 'glossy'


def use_look(name):
    """Dress everything made after this in one finish: 'glossy' toy, hand-pressed
    'clay', or 'pebbled' like leather. Call it before the Stage is built."""
    global LOOK
    assert name in ('glossy', 'clay', 'pebbled', 'comic'), name
    LOOK = name
    _mats.clear()


# The same set repainted: a look is also a choice of colors, and brown wood belongs to only one of them
PAINT = {
    'clay': {'tile': (0.055, 0.36, 0.37), 'grout': (0.035, 0.25, 0.27), 'counter': (0.86, 0.47, 0.05), 'board': (0.05, 0.13, 0.36), 'shelf': (0.74, 0.17, 0.07), 'tear': (0.25, 0.68, 0.95),
             'water': (0.25, 0.68, 0.95), 'onion skin': (0.50, 0.035, 0.24), 'onion skin lid': (0.38, 0.02, 0.17), 'sack': (0.86, 0.74, 0.52), 'pip': (0.84, 0.42, 0.17), 'limb': (0.16, 0.06, 0.10), 'blade dull': (0.42, 0.46, 0.52)},
    'comic': {'counter': (0.13, 0.045, 0.30), 'board': (0.33, 0.13, 0.62), 'shelf': (0.30, 0.10, 0.50), 'tear': (0.02, 0.62, 1.0), 'water': (0.02, 0.62, 1.0), 'pip': (0.90, 0.48, 0.16), 'onion skin': (0.62, 0.03, 0.26),
              'onion skin lid': (0.42, 0.02, 0.24), 'blade dull': (0.55, 0.62, 0.80), 'sack': (0.93, 0.80, 0.52)},
}
WET = ('ink', 'eye white', 'glint')


def _pressed(name, color, vary):
    """Modelling clay: matt, thumbprints where a finger pushed, and other lumps worked into it."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    new, join, b = m.node_tree.nodes.new, m.node_tree.links.new, m.node_tree.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value, b.inputs['Subsurface Weight'].default_value = 0.60, 0.10
    b.inputs['Subsurface Radius'].default_value = (0.10, 0.05, 0.03)
    co, shift = new('ShaderNodeTexCoord'), new('ShaderNodeMapping')
    shift.name = 'shift'
    join(co.outputs['Object'], shift.inputs['Vector'])

    def tex(kind, **v):
        n = new(kind)
        for k, x in v.items():
            n.inputs[k].default_value = x
        join(shift.outputs['Vector'], n.inputs['Vector'])
        return n

    def calc(op, x, y):
        n = new('ShaderNodeMath')
        n.operation = op
        for i, v in enumerate((x, y)):
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                join(v, n.inputs[i])
        return n.outputs[0]

    ridges = tex('ShaderNodeTexWave', Scale=13, Distortion=5.5, Detail=1.5)
    ridges.wave_type = 'RINGS'
    thumb = calc('MULTIPLY', ridges.outputs[1], calc('GREATER_THAN', tex('ShaderNodeTexNoise', Scale=2.4, Detail=1).outputs[0], 0.50))
    bump = new('ShaderNodeBump')
    bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = 0.90, 0.07
    join(calc('ADD', calc('MULTIPLY', thumb, 0.17), tex('ShaderNodeTexNoise', Scale=4.2, Detail=3).outputs[0]), bump.inputs['Height'])
    join(bump.outputs[0], b.inputs['Normal'])
    ramp = new('ShaderNodeValToRGB')
    e = ramp.color_ramp.elements
    e[0].position, e[1].position = 0.32, 0.70
    e[0].color, e[1].color = (*[c * 0.72 for c in color], 1), (*[min(1, c * 1.12 + 0.015) for c in color], 1)
    join(tex('ShaderNodeTexNoise', Scale=1.6, Detail=4).outputs[0], ramp.inputs[0])
    join(ramp.outputs[0], b.inputs['Base Color'])
    return m


def touch(pose):
    """Between two pictures of clay somebody has handled everything, so the dents move."""
    r = random.Random(pose)
    for m in _mats.values():
        n = m.node_tree.nodes.get('shift')
        if n:
            n.inputs['Location'].default_value = [r.uniform(-0.035, 0.035) for _ in range(3)]


def _finish(name, rough, coat, bump, sheen, metal, emit):
    # Eyes stay wet in every finish. It is what keeps a face alive.
    if LOOK in ('glossy', 'comic') or emit or metal or name in ('ink', 'eye white'):
        return rough, coat, bump, sheen
    if LOOK == 'clay':  # matt, with the dents fingers leave
        return max(rough, 0.62), 0.0, bump if bump and bump[0] > 20 else (3.2, 0.55), 0.0
    return 0.97, 0.0, (55, 1.0), 0.12




def mat(name, color, rough=0.5, sss=0.0, metal=0.0, emit=0.0, coat=0.0, alpha=1.0, bump=None, vary=None, sheen=0.0):
    """`bump` = (scale, strength); `vary` = (scale, other colour, sharpness, stretch)."""
    if name in _mats:
        return _mats[name]
    color = PAINT.get(LOOK, {}).get(name, color)
    if LOOK == 'clay' and not emit and name not in WET:
        _mats[name] = _pressed(name, color, vary)
        return _mats[name]
    if LOOK == 'comic':
        bump, coat, sss, sheen, metal = None, 0.0, 0.0, 0.0, 0.0
        if name in ('tear', 'water'):
            alpha, emit = 1.0, 1.0
    rough, coat, bump, sheen = _finish(name, rough, coat, bump, sheen, metal, emit)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    i = b.inputs
    i['Base Color'].default_value = (*color, 1)
    i['Roughness'].default_value = rough
    i['Metallic'].default_value = metal
    if sss:
        i['Subsurface Weight'].default_value = sss
        i['Subsurface Radius'].default_value = (0.18, 0.09, 0.05)
    if coat:
        i['Coat Weight'].default_value = coat
    if sheen:
        i['Sheen Weight'].default_value = sheen
    if emit:
        i['Emission Color'].default_value = (*color, 1)
        i['Emission Strength'].default_value = emit
    if alpha < 1:
        i['Alpha'].default_value = alpha
    if bump or vary:
        co = nt.nodes.new('ShaderNodeTexCoord')
        if vary:
            sc, other, sharp, stretch = vary
            mp = nt.nodes.new('ShaderNodeMapping')
            mp.inputs['Scale'].default_value = stretch
            nz = nt.nodes.new('ShaderNodeTexNoise')
            nz.inputs['Scale'].default_value = sc
            nz.inputs['Detail'].default_value = 5
            rp = nt.nodes.new('ShaderNodeValToRGB')
            rp.color_ramp.elements[0].position = 0.5 - sharp
            rp.color_ramp.elements[1].position = 0.5 + sharp
            rp.color_ramp.elements[0].color = (*color, 1)
            rp.color_ramp.elements[1].color = (*other, 1)
            nt.links.new(co.outputs['Object'], mp.inputs['Vector'])
            nt.links.new(mp.outputs['Vector'], nz.inputs['Vector'])
            nt.links.new(nz.outputs[0], rp.inputs[0])
            nt.links.new(rp.outputs[0], i['Base Color'])
        if bump:
            nz = nt.nodes.new('ShaderNodeTexNoise')
            nz.inputs['Scale'].default_value = bump[0]
            bp = nt.nodes.new('ShaderNodeBump')
            bp.inputs['Strength'].default_value = bump[1]
            bp.inputs['Distance'].default_value = 0.03
            nt.links.new(co.outputs['Object'], nz.inputs['Vector'])
            nt.links.new(nz.outputs[0], bp.inputs['Height'])
            nt.links.new(bp.outputs[0], i['Normal'])
    _mats[name] = m
    return m


def photo(name, texture, scale=0.3, tint=(1, 1, 1), rough=1.0, coat=0.0, bump=0.5, turn=0.0, sss=0.0):
    """A surface photographed from the real thing (Poly Haven, CC0, in real/tex), laid on from every side.

    `tint` multiplies the photo's color, `rough` its roughness; `turn` rotates the grain."""
    if LOOK in PAINT:
        return mat(name, PAINT[LOOK].get(name, tuple(0.5 * v for v in tint)), 0.8)
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    new, join, b = nt.nodes.new, nt.links.new, nt.nodes['Principled BSDF']
    co, mp = new('ShaderNodeTexCoord'), new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (scale,) * 3
    mp.inputs['Rotation'].default_value = (0, 0, turn)
    join(co.outputs['Object'], mp.inputs['Vector'])

    def image(kind, data):
        n = new('ShaderNodeTexImage')
        n.image = bpy.data.images.load(os.path.join(HERE, 'real', 'tex', f'{texture}_{kind}.jpg'), check_existing=True)
        n.image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'
        n.projection, n.projection_blend = 'BOX', 0.15
        join(mp.outputs['Vector'], n.inputs['Vector'])
        return n.outputs['Color']

    mul = new('ShaderNodeVectorMath')
    mul.operation = 'MULTIPLY'
    mul.inputs[1].default_value = tint
    join(image('diff', False), mul.inputs[0])
    join(mul.outputs[0], b.inputs['Base Color'])
    r = new('ShaderNodeMath')
    r.operation, r.inputs[1].default_value = 'MULTIPLY', rough
    join(image('rough', True), r.inputs[0])
    join(r.outputs[0], b.inputs['Roughness'])
    # A box projection has no single tangent, so the relief comes from the photo's light and dark
    bp = new('ShaderNodeBump')
    bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = bump, 0.02
    join(image('diff', False), bp.inputs['Height'])
    join(bp.outputs[0], b.inputs['Normal'])
    b.inputs['Coat Weight'].default_value, b.inputs['Coat Roughness'].default_value = coat, 0.18
    b.inputs['Subsurface Weight'].default_value = sss
    _mats[name] = m
    return m


# ── Shapes ────────────────────────────────────────────────────────────────
def link(o, parent=None):
    if not o.users_collection:
        bpy.context.scene.collection.objects.link(o)
    if parent:
        o.parent = parent
    return o


def empty(name='group', parent=None, loc=(0, 0, 0)):
    o = link(bpy.data.objects.new(name, None), parent)
    o.location = loc
    return o


def _dress(o, m, smooth_shading, parent):
    o.data.materials.clear()
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = smooth_shading
    if parent:
        o.parent = parent
    return o


def ball(loc, size, m, parent=None, seg=32):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, location=loc)
    o = bpy.context.object
    o.scale = size if isinstance(size, (tuple, list)) else (size,) * 3
    return _dress(o, m, True, parent)


def box(loc, size, m, bevel=0.03, parent=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.rotation_euler = rot
    if bevel:
        b = o.modifiers.new('bevel', 'BEVEL')
        b.width, b.segments = bevel, 3
    return _dress(o, m, False, parent)


def lathe(profile, m, parent=None, loc=(0, 0, 0), seg=64):
    """Spin a list of (radius, height) round the vertical axis."""
    v, f, n = [], [], len(profile)
    for k in range(seg):
        a = TAU * k / seg
        v += [(r * math.cos(a), r * math.sin(a), z) for r, z in profile]
    for k in range(seg):
        for j in range(n - 1):
            a, b = k * n + j, ((k + 1) % seg) * n + j
            f.append((a, b, b + 1, a + 1))
    me = bpy.data.meshes.new('lathe')
    me.from_pydata(v, [], f)
    me.update()
    o = link(bpy.data.objects.new('lathe', me), parent)
    o.location = loc
    return _dress(o, m, True, None)


class Tube:
    """A limb, string or line whose points can change every frame."""

    def __init__(self, n, radius, m, parent=None, taper=None):
        c = bpy.data.curves.new('tube', 'CURVE')
        c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps, c.resolution_u = '3D', radius, 5, True, 10
        c.materials.append(m)
        self.s = c.splines.new('BEZIER')
        self.s.bezier_points.add(n - 1)
        for i, p in enumerate(self.s.bezier_points):
            p.handle_left_type = p.handle_right_type = 'AUTO'
            p.radius = taper[i] if taper else 1
        self.o = link(bpy.data.objects.new('tube', c), parent)

    def set(self, pts, radii=None):
        for i, (p, q) in enumerate(zip(self.s.bezier_points, pts)):
            p.co = q
            if radii:
                p.radius = radii[i]
        self.o.data.update_tag()
        return self


def tube(pts, radius, m, parent=None, taper=None):
    return Tube(len(pts), radius, m, parent, taper).set(pts).o


def text(body, size, m, parent=None, loc=(0, 0, 0), font='caveat-brush', align='LEFT', rot=(math.pi / 2, 0, 0)):
    c = bpy.data.curves.new('text', 'FONT')
    c.body, c.size, c.align_x, c.extrude = body, size, align, 0.004
    c.font = bpy.data.fonts.load(os.path.join(HERE, 'fonts', font + '.ttf'), check_existing=True)
    c.materials.append(m)
    o = link(bpy.data.objects.new('text', c), parent)
    o.location, o.rotation_euler = loc, rot
    return o


def aim(o, target):
    o.rotation_euler = (Vector(target) - o.location).to_track_quat('-Z', 'Y').to_euler()


def show(objs, on):
    for o in objs if isinstance(objs, (list, tuple)) else [objs]:
        o.hide_render = not on
        for c in o.children_recursive:
            c.hide_render = not on


import acting  # noqa: E402  (it uses the easing above)
