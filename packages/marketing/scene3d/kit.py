"""Materials, shapes and timing helpers for the 3D lane.

Everything here is made from scratch at run time, so the repository holds no
model files and nothing needs a licence beyond the two OFL fonts in `fonts/`.
"""
import json
import math
import os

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
    assert name in ('glossy', 'clay', 'pebbled'), name
    LOOK = name
    _mats.clear()


def _finish(name, rough, coat, bump, sheen, metal, emit):
    # Eyes stay wet in every finish. It is what keeps a face alive.
    if LOOK == 'glossy' or emit or metal or name in ('ink', 'eye white'):
        return rough, coat, bump, sheen
    if LOOK == 'clay':  # matt, with the dents fingers leave
        return max(rough, 0.62), 0.0, bump if bump and bump[0] > 20 else (3.2, 0.55), 0.0
    return 0.97, 0.0, (55, 1.0), 0.12




def mat(name, color, rough=0.5, sss=0.0, metal=0.0, emit=0.0, coat=0.0, alpha=1.0, bump=None, vary=None, sheen=0.0):
    """`bump` = (scale, strength); `vary` = (scale, other colour, sharpness, stretch)."""
    if name in _mats:
        return _mats[name]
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
