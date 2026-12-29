"""A stop-motion miniature: painted leaves, carved bark, wool clouds, a cloth-and-wire set.

What makes it read as handmade rather than as computer animation:
  - every surface is a material you could buy: leather, felt, wool, paper, bark
  - air between things. `Air` fades every surface into one colour with distance, so a
    table-top set looks deep, and costs nothing (no volume to render)
  - one strong light from behind, so edges and leaves glow, and a soft cool fill
  - poses held for two pictures and touched by hand in between (`boil`)

`leaf_dragon.py` is the sample. Copy the craft, never the character.
"""
import math
import random

import bpy
import numpy as np

from kit import link

FPS = 12


class Air:
    """One colour of distance for the whole set. `set` changes it between shots."""

    def __init__(self):
        g = bpy.data.node_groups.new('air', 'ShaderNodeTree')
        g.interface.new_socket('Shader', in_out='INPUT', socket_type='NodeSocketShader')
        g.interface.new_socket('Shader', in_out='OUTPUT', socket_type='NodeSocketShader')
        new, join = g.nodes.new, g.links.new
        i, o, cam = new('NodeGroupInput'), new('NodeGroupOutput'), new('ShaderNodeCameraData')
        self.near, self.k, self.top = new('ShaderNodeMath'), new('ShaderNodeMath'), new('ShaderNodeMath')
        self.near.operation, self.k.operation = 'SUBTRACT', 'MULTIPLY'
        ex, inv, hold, mix = new('ShaderNodeMath'), new('ShaderNodeMath'), new('ShaderNodeMath'), new('ShaderNodeMixShader')
        ex.operation, inv.operation, hold.operation = 'EXPONENT', 'SUBTRACT', 'MAXIMUM'
        inv.inputs[0].default_value, hold.inputs[1].default_value = 1.0, 0.0
        self.top.operation = 'MULTIPLY'
        self.em = new('ShaderNodeEmission')
        self.em.inputs[0].default_value = (0, 0, 0, 1)
        join(self._tint(g, new, join, None), self.em.inputs[0])
        join(cam.outputs['View Distance'], self.near.inputs[0])
        join(self.near.outputs[0], hold.inputs[0])
        join(hold.outputs[0], self.k.inputs[0])
        join(self.k.outputs[0], ex.inputs[0])
        join(ex.outputs[0], inv.inputs[1])
        join(inv.outputs[0], self.top.inputs[0])
        join(self.top.outputs[0], mix.inputs[0])
        join(i.outputs[0], mix.inputs[1])
        join(self.em.outputs[0], mix.inputs[2])
        join(mix.outputs[0], o.inputs[0])
        self.group = g

    def _tint(self, g, new, join, world):
        """The colour of the air: it depends on where you look. Dark below, light above, a glow round the sun."""
        if world:
            view = new('ShaderNodeTexCoord').outputs['Generated']
        else:
            inc, flip = new('ShaderNodeNewGeometry'), new('ShaderNodeVectorMath')
            flip.operation, flip.inputs['Scale'].default_value = 'SCALE', -1
            join(inc.outputs['Incoming'], flip.inputs[0])
            view = flip.outputs[0]
        sep, h, ramp = new('ShaderNodeSeparateXYZ'), new('ShaderNodeMapRange'), new('ShaderNodeValToRGB')
        join(view, sep.inputs[0])
        h.inputs['From Min'].default_value, h.inputs['From Max'].default_value = -0.6, 0.8
        join(sep.outputs[2], h.inputs[0])
        join(h.outputs[0], ramp.inputs[0])
        ramp.color_ramp.elements.new(0.5)
        dot, pw, mix = new('ShaderNodeVectorMath'), new('ShaderNodeMath'), new('ShaderNodeMix')
        dot.operation, pw.operation, pw.use_clamp = 'DOT_PRODUCT', 'POWER', True
        mix.data_type = 'RGBA'
        join(view, dot.inputs[0])
        pos = new('ShaderNodeMath')
        pos.operation, pos.inputs[1].default_value = 'MAXIMUM', 0.0
        join(dot.outputs['Value'], pos.inputs[0])
        join(pos.outputs[0], pw.inputs[0])
        join(pw.outputs[0], mix.inputs['Factor'])
        join(ramp.outputs[0], mix.inputs['A'])
        self.skies = getattr(self, 'skies', []) + [(ramp, dot, pw, mix)]
        return mix.outputs['Result']

    def world(self, strength=1.0):
        w = bpy.data.worlds.new('w')
        bpy.context.scene.world = w
        w.use_nodes = True
        nt = w.node_tree
        nt.links.new(self._tint(nt, nt.nodes.new, nt.links.new, True), nt.nodes['Background'].inputs[0])
        self.strength = nt.nodes['Background'].inputs[1]
        self.strength.default_value = strength

    def set(self, low, middle, high, glow, to_sun, near, thick, most=1.0, wide=5.0):
        v = unit(np.array(to_sun, float))
        for ramp, dot, pw, mix in self.skies:
            for e, at, c in zip(ramp.color_ramp.elements, (0.12, 0.45, 0.95), (low, middle, high)):
                e.position, e.color = at, (*c, 1)
            dot.inputs[1].default_value = v
            pw.inputs[1].default_value = wide
            mix.inputs['B'].default_value = (*glow, 1)
        self.near.inputs[1].default_value, self.k.inputs[1].default_value = near, -thick
        self.top.inputs[1].default_value = most

    def on(self, m):
        """Put the air in front of a finished material."""
        nt = m.node_tree
        out = nt.nodes['Material Output']
        src = out.inputs[0].links[0].from_socket
        n = nt.nodes.new('ShaderNodeGroup')
        n.node_tree = self.group
        cut = nt.nodes.get('cut out')
        if cut:  # air only in front of what is there, never in the holes
            src = cut.inputs[2].links[0].from_socket
            nt.links.new(src, n.inputs[0])
            nt.links.new(n.outputs[0], cut.inputs[2])
            return m
        nt.links.new(src, n.inputs[0])
        nt.links.new(n.outputs[0], out.inputs[0])
        return m


def stuff(name, colour, rough=0.8, grain=(30, 0.4), vary=0.25, sheen=0.0, thin=0.0, coat=0.0, picture=None, paint=False, stretch=(1, 1, 1), glow=0.0):
    """One handmade material. `grain` is (scale, depth) of the relief, `thin` lets light through,
    `paint` reads a colour per corner called 'col', `picture` is an image with alpha on the UV map."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    new, join, b = nt.nodes.new, nt.links.new, nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value, b.inputs['Specular IOR Level'].default_value = rough, 0.3
    b.inputs['Sheen Weight'].default_value, b.inputs['Sheen Roughness'].default_value = sheen, 0.45
    b.inputs['Coat Weight'].default_value, b.inputs['Coat Roughness'].default_value = coat, 0.3
    co, mp = new('ShaderNodeTexCoord'), new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = stretch
    join(co.outputs['Object'], mp.inputs['Vector'])
    fine, wide = new('ShaderNodeTexNoise'), new('ShaderNodeTexNoise')
    fine.inputs['Scale'].default_value, fine.inputs['Detail'].default_value = grain[0], 5
    wide.inputs['Scale'].default_value, wide.inputs['Detail'].default_value = grain[0] / 9, 3
    for n in (fine, wide):
        join(mp.outputs['Vector'], n.inputs['Vector'])
    alpha = None
    if picture is not None:
        t = new('ShaderNodeTexImage')
        t.image, t.extension = picture, 'CLIP'
        base, alpha = t.outputs['Color'], t.outputs['Alpha']
    elif paint:
        a = new('ShaderNodeVertexColor')
        a.layer_name = 'col'
        base = a.outputs['Color']
    else:
        rgb = new('ShaderNodeRGB')
        rgb.outputs[0].default_value = (*colour, 1)
        base = rgb.outputs[0]
    shade = new('ShaderNodeMapRange')
    shade.inputs['From Min'].default_value, shade.inputs['From Max'].default_value = 0.3, 0.7
    shade.inputs['To Min'].default_value, shade.inputs['To Max'].default_value = 1 - vary, 1 + vary * 0.7
    join(wide.outputs[0], shade.inputs[0])
    mul = new('ShaderNodeVectorMath')
    mul.operation = 'SCALE'
    join(base, mul.inputs[0])
    join(shade.outputs[0], mul.inputs['Scale'])
    col = mul.outputs[0]
    join(col, b.inputs['Base Color'])
    bump = new('ShaderNodeBump')
    bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = grain[1], 0.03
    join(fine.outputs[0], bump.inputs['Height'])
    join(bump.outputs[0], b.inputs['Normal'])
    if glow:
        join(col, b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = glow
    last = b.outputs[0]
    if thin:
        tr, mix = new('ShaderNodeBsdfTranslucent'), new('ShaderNodeMixShader')
        join(col, tr.inputs[0])
        mix.inputs[0].default_value = thin
        join(last, mix.inputs[1])
        join(tr.outputs[0], mix.inputs[2])
        last = mix.outputs[0]
    if alpha is not None:
        cut, clear, mix = new('ShaderNodeMath'), new('ShaderNodeBsdfTransparent'), new('ShaderNodeMixShader')
        cut.operation, cut.inputs[1].default_value = 'GREATER_THAN', 0.5
        mix.name = 'cut out'
        join(alpha, cut.inputs[0])
        join(cut.outputs[0], mix.inputs[0])
        join(clear.outputs[0], mix.inputs[1])
        join(last, mix.inputs[2])
        last = mix.outputs[0]
    join(last, nt.nodes['Material Output'].inputs[0])
    return m


class Mesh:
    """Many small pieces as one object whose points are replaced every pose. Quick, because nothing is re-made."""

    def __init__(self, name, faces, n, m, colours=None, uv=None, parent=None, smooth=True):
        me = bpy.data.meshes.new(name)
        me.from_pydata(np.zeros((n, 3)).tolist(), [], [list(map(int, f)) for f in faces])
        me.materials.append(m)
        loops = np.empty(len(me.loops), int)
        me.loops.foreach_get('vertex_index', loops)
        if colours is not None:
            a = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
            a.data.foreach_set('color', np.concatenate([colours, np.ones((n, 1))], 1).ravel().astype(np.float32))
        if uv is not None:
            me.uv_layers.new(name='uv').data.foreach_set('uv', uv[loops].ravel().astype(np.float32))
        me.polygons.foreach_set('use_smooth', np.full(len(me.polygons), smooth))
        self.me, self.o = me, link(bpy.data.objects.new(name, me), parent)

    def set(self, pts):
        self.me.vertices.foreach_set('co', np.asarray(pts, np.float32).ravel())
        self.me.update()
        return self


def tile(nu=4, nv=3, shape=None, curl=0.18, cup=0.12):
    """A small leaf or scale: points in (across, along, up), and its faces. It starts at the origin and runs along +y."""
    shape = shape or (lambda v: math.sin(math.pi * min(1, 0.10 + v * 0.90) ** 0.75))
    p, f = [], []
    for j in range(nv + 1):
        v = j / nv
        for i in range(nu + 1):
            u = i / nu * 2 - 1
            p.append((u * 0.5 * shape(v), v, curl * v * v - cup * u * u))
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            f.append((a, a + 1, a + nu + 2, a + nu + 1))
    return np.array(p), np.array(f)


def scatter(t, faces, where, across, along, up, size):
    """Copies of one tile. All of `where`, `across`, `along`, `up` are (n, 3); size is (n, 2): width and length."""
    n, k = len(where), len(t)
    pts = (where[:, None] + t[None, :, 0, None] * across[:, None] * size[:, None, :1] + t[None, :, 1, None] * along[:, None] * size[:, None, 1:]
           + t[None, :, 2, None] * up[:, None] * size[:, None, 1:])
    return pts.reshape(-1, 3), (faces[None] + np.arange(n)[:, None, None] * k).reshape(-1, faces.shape[1])


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def boil(n, pose, much, seed=0):
    """What fingers do between two pictures."""
    return np.random.default_rng(seed * 1000 + pose).normal(0, much, (n, 3))


def wool_cloud(rng, at, size, m, n=9):
    """A handful of pulled wool: overlapping lumps with loose fibre at the edge."""
    out = []
    for i in range(n):
        a, r = rng.uniform(0, math.tau), rng.uniform(0, 1) ** 0.6
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1, location=(at[0] + size[0] * r * math.cos(a), at[1] + size[1] * r * math.sin(a), at[2] + size[2] * rng.uniform(-0.4, 0.5) * (1 - r)))
        o = bpy.context.object
        k = rng.uniform(0.35, 0.62) * (1.15 - 0.5 * r)
        o.scale = (size[0] * k, size[1] * k, size[2] * k * 1.1)
        tx = bpy.data.textures.new('w', 'CLOUDS')
        tx.noise_scale, tx.noise_depth = 0.55, 4
        d = o.modifiers.new('w', 'DISPLACE')
        d.texture, d.strength, d.mid_level = tx, 0.55, 0.5
        d.texture_coords = 'GLOBAL'
        o.data.materials.append(m)
        o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
        out.append(o)
    return out


def lamp(kind, energy, colour, loc=(0, 0, 0), at=(0, 0, 0), size=1.0):
    from kit import aim
    d = bpy.data.lights.new('lamp', kind)
    d.energy, d.color = energy, colour
    if kind == 'SUN':
        d.angle = size
    elif kind == 'AREA':
        d.size = size
    o = link(bpy.data.objects.new('lamp', d))
    o.location = loc
    aim(o, at)
    return o


def rnd(seed):
    return random.Random(seed)
