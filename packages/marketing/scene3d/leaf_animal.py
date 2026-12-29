"""The leaf-winged dragon: muscle under bark armor, wings cut from two real maple leaves.

Forward is -y, the spine is 7 long. `pose(t, s, n)` takes how it flies; every weight, muscle and
late-following part is worked out from the beat of the wings, so nothing moves on its own.
"""
import math
import os

import bpy
import numpy as np
from PIL import Image

from kit import Tube, ball, empty, lerp
from miniature import Mesh, scatter, stuff, tile
from sculpt import Sculpt, armor, rigid, spin, unit

HERE = os.path.dirname(os.path.abspath(__file__))
UP = np.array([0, 0, 1.0])
LEAF = dict(root=(0.545, 0.700), tips=((0.505, 0.0), (0.985, 0.285), (0.010, 0.195), (0.955, 0.612), (0.130, 0.630)))


def bark(name, tint, texture='pine_bark', painted=True, thin=0.0, bump=0.9, rough=1.0, on='uv', scale=1.0, wash=0.0):
    """A photographed bark on the UV map, tinted per point, dark in the cracks."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    new, join, b = nt.nodes.new, nt.links.new, nt.nodes['Principled BSDF']
    uv, mp = new('ShaderNodeUVMap'), new('ShaderNodeMapping')
    uv.uv_map = on
    mp.inputs['Scale'].default_value = (scale,) * 3
    join(uv.outputs[0], mp.inputs['Vector'])

    def pic(kind):
        n = new('ShaderNodeTexImage')
        n.image = bpy.data.images.load(os.path.join(HERE, 'real', 'tex', f'{texture}_{kind}.jpg'), check_existing=True)
        n.image.colorspace_settings.name = 'sRGB' if kind == 'diff' else 'Non-Color'
        join(mp.outputs['Vector'], n.inputs['Vector'])
        return n.outputs['Color']
    base = pic('diff')
    if wash:  # keep the light and dark of the photo, lose its color, so the tint is what you see
        g, mix = new('ShaderNodeRGBToBW'), new('ShaderNodeMix')
        mix.data_type, mix.inputs['Factor'].default_value = 'RGBA', wash
        join(base, g.inputs[0])
        join(base, mix.inputs['A'])
        join(g.outputs[0], mix.inputs['B'])
        base = mix.outputs['Result']
    mul = new('ShaderNodeVectorMath')
    mul.operation, mul.inputs[1].default_value = 'MULTIPLY', tint
    join(base, mul.inputs[0])
    if painted:
        c, m2 = new('ShaderNodeVertexColor'), new('ShaderNodeVectorMath')
        c.layer_name, m2.operation = 'col', 'MULTIPLY'
        join(mul.outputs[0], m2.inputs[0])
        join(c.outputs['Color'], m2.inputs[1])
        mul = m2
    join(mul.outputs[0], b.inputs['Base Color'])
    r = new('ShaderNodeMath')
    r.operation, r.inputs[1].default_value = 'MULTIPLY', rough
    join(pic('rough'), r.inputs[0])
    join(r.outputs[0], b.inputs['Roughness'])
    bp = new('ShaderNodeBump')
    bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = bump, 0.03
    join(pic('disp'), bp.inputs['Height'])
    join(bp.outputs[0], b.inputs['Normal'])
    b.inputs['Specular IOR Level'].default_value = 0.35
    return m


def leaf_cloth(i, warm=(1, 1, 1)):
    """A scanned leaf: light comes through it, its veins stand up."""
    m = stuff(f'wing{i}', (1, 1, 1), 0.55, (60, 0.25), 0.05, thin=0.60, coat=0.12, picture=bpy.data.images.load(os.path.join(HERE, 'real', 'leaf', f'maple_{i}.webp'), check_existing=True))
    nt = m.node_tree
    pic = next(n for n in nt.nodes if n.type == 'TEX_IMAGE')
    outs = [k.to_socket for k in pic.outputs['Color'].links]
    hs, mul = nt.nodes.new('ShaderNodeHueSaturation'), nt.nodes.new('ShaderNodeVectorMath')
    hs.inputs['Saturation'].default_value, hs.inputs['Value'].default_value = 1.15, 1.0
    mul.operation, mul.inputs[1].default_value = 'MULTIPLY', warm
    nt.links.new(pic.outputs['Color'], hs.inputs['Color'])
    nt.links.new(hs.outputs[0], mul.inputs[0])
    for o in outs:
        nt.links.new(mul.outputs[0], o)
    bump, g = next(n for n in nt.nodes if n.type == 'BUMP'), nt.nodes.new('ShaderNodeRGBToBW')
    nt.links.new(pic.outputs['Color'], g.inputs[0])
    nt.links.new(g.outputs[0], bump.inputs['Height'])
    bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = 0.8, 0.05
    return m


def glass(name, path, glow):
    """A painted ball under a clear dome is what makes puppets alive."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt, b = m.node_tree, m.node_tree.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(path)
    nt.links.new(t.outputs[0], b.inputs['Base Color'])
    nt.links.new(t.outputs[0], b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = glow
    b.inputs['Roughness'].default_value, b.inputs['Coat Weight'].default_value, b.inputs['Coat Roughness'].default_value = 0.2, 1.0, 0.02
    return m


BODY = [  # one lump per muscle; + means both sides
    ('spine', (0, -2.60, 0.62), (0, -1.75, 0.44), 0.25, 0.27), ('spine', (0, -1.75, 0.44), (0, -0.85, 0.16), 0.27, 0.40),
    ('spine*', (0.16, -2.35, 0.52), (0.30, -0.75, 0.02), 0.10, 0.19),                       # neck cords
    ('spine', (0, -0.60, 0.00), (0, -0.05, 0.02), 0.50, 0.52), ('spine', (0, 0.0, 0.02), (0, 0.75, 0.0), 0.50, 0.42),   # chest, ribs
    ('spine*', (0.20, -0.75, -0.26), (0.27, 0.05, -0.36), 0.27, 0.20),                      # breast: pulls the wing down
    ('spine', (0, -0.80, -0.44), (0, 0.10, -0.52), 0.10, 0.08),                             # keel
    ('spine*', (0.17, -0.90, 0.40), (0.15, 1.60, 0.28), 0.14, 0.15),                        # long back muscles
    ('spine*', (0.40, -0.30, 0.42), (0.36, 0.05, 0.42), 0.25, 0.22),                        # flight shoulder
    ('spine*', (0.44, -0.10, 0.22), (0.34, 0.95, -0.02), 0.19, 0.12),                       # lat
    ('spine', (0, 0.75, 0.0), (0, 1.35, 0.02), 0.38, 0.33), ('spine', (0, 1.35, 0.02), (0, 1.75, 0.0), 0.36, 0.36),
    ('spine', (0, 1.75, 0.0), (0, 2.75, -0.03), 0.33, 0.19), ('spine', (0, 2.75, -0.03), (0, 4.40, 0.10), 0.19, 0.045),
    ('spine*', (0.20, 1.80, 0.02), (0.08, 3.00, 0.0), 0.17, 0.08),                          # tail muscles
    ('arm+', (0.50, -0.42, -0.04), (0.62, -0.28, -0.22), 0.25, 0.20), ('arm+', (0.55, -0.40, -0.10), (0.68, 0.14, -0.55), 0.19, 0.13),
    ('arm+', (0.56, -0.16, -0.06), (0.68, 0.12, -0.42), 0.17, 0.12),                        # triceps
    ('fore+', (0.68, 0.14, -0.55), (0.66, -0.12, -0.80), 0.145, 0.16), ('fore+', (0.66, -0.12, -0.80), (0.63, -0.44, -1.02), 0.15, 0.085),
    ('hand+', (0.63, -0.44, -1.02), (0.63, -0.60, -1.14), 0.09, 0.115),
    ('hand+', (0.56, -0.60, -1.13), (0.51, -0.76, -1.30), 0.056, 0.040), ('hand+', (0.63, -0.63, -1.14), (0.63, -0.82, -1.30), 0.058, 0.042), ('hand+', (0.70, -0.60, -1.13), (0.76, -0.77, -1.29), 0.056, 0.040),
    ('hand+', (0.51, -0.76, -1.30), (0.50, -0.78, -1.44), 0.042, 0.034), ('hand+', (0.63, -0.82, -1.30), (0.63, -0.85, -1.45), 0.044, 0.035), ('hand+', (0.76, -0.77, -1.29), (0.78, -0.79, -1.43), 0.042, 0.034),
    ('thigh+', (0.34, 1.55, -0.02), (0.48, 1.35, -0.30), 0.34, 0.30), ('thigh+', (0.42, 1.50, -0.14), (0.54, 1.06, -0.62), 0.29, 0.17),
    ('shin+', (0.54, 1.06, -0.62), (0.53, 1.40, -0.80), 0.165, 0.18), ('shin+', (0.53, 1.40, -0.80), (0.51, 1.92, -0.98), 0.165, 0.08),
    ('foot+', (0.51, 1.92, -0.98), (0.51, 2.06, -1.22), 0.085, 0.105),
    ('foot+', (0.45, 2.08, -1.22), (0.40, 2.16, -1.42), 0.056, 0.040), ('foot+', (0.51, 2.10, -1.23), (0.51, 2.20, -1.45), 0.058, 0.042), ('foot+', (0.57, 2.08, -1.22), (0.63, 2.16, -1.41), 0.056, 0.040),
    ('wing+', (0.52, -0.22, 0.46), (0.95, -0.18, 0.56), 0.20, 0.17), ('wing+', (0.95, -0.18, 0.56), (1.75, -0.05, 0.70), 0.15, 0.065),
    ('wing+', (0.62, 0.02, 0.44), (1.15, 0.02, 0.56), 0.15, 0.07),
]
FLEX = [  # where, how wide, how much, when: 1 on the pull down, -1 on the lift
    ((0.24, -0.45, -0.38), 0.34, 0.085, 1), ((0.42, -0.15, 0.50), 0.32, 0.075, -1), ((0.42, 0.35, 0.12), 0.34, 0.05, 1), ((0.95, -0.15, 0.62), 0.26, 0.045, 1)]
HEAD = [
    ('h', (0, 0.22, 0.05), (0, -0.05, 0.10), 0.30, 0.29), ('h', (0, 0.45, -0.02), (0, 0.20, 0.0), 0.25, 0.27),
    ('h', (0, -0.15, 0.05), (0, -0.92, -0.03), 0.22, 0.155), ('h', (0, -0.98, -0.02), (0, -1.05, -0.03), 0.165, 0.150),
    ('h*', (0.17, -0.25, -0.04), (0.125, -0.98, -0.07), 0.12, 0.10),                        # lip
    ('h*', (0.25, 0.22, 0.27), (0.235, -0.36, 0.265), 0.10, 0.075), ('h*', (0.25, 0.20, 0.27), (0.27, 0.42, 0.36), 0.10, 0.06),   # brow
    ('h*', (0.27, 0.28, -0.06), (0.29, 0.08, -0.13), 0.17, 0.15),                           # jaw muscle
    ('h*', (0.31, 0.02, 0.00), (0.20, -0.52, 0.03), 0.095, 0.065),                          # cheekbone
    ('h*', (0.095, -1.03, 0.09), (0.09, -0.92, 0.12), 0.062, 0.045), ('h', (0, -0.85, 0.12), (0, 0.25, 0.36), 0.045, 0.075),
]
JAW = [('j*', (0.22, 0.05, 0.02), (0.11, -0.86, -0.06), 0.105, 0.075), ('j', (0, -0.90, -0.06), (0, -0.98, -0.05), 0.125, 0.105), ('j', (0, -0.05, -0.04), (0, -0.80, -0.09), 0.15, 0.10), ('j*', (0.10, -0.95, -0.13), (0.08, -0.85, -0.17), 0.05, 0.03)]
EYE = np.array([0.262, -0.165, 0.135])
TONE = np.array([[0.46, 0.33, 0.22], [0.34, 0.36, 0.18], [0.20, 0.31, 0.22], [0.66, 0.36, 0.17], [0.86, 0.64, 0.38]]) * 1.9   # brown, moss, deep green, copper, pale


def neutral():
    return dict(beat=0.0, flap=0.0, bend=0.0, arch=0.0, calm=1.0)


class Dragon:
    def __init__(self, air, fine=1.0):
        A = air.on
        self.g = empty('dragon')
        rng = np.random.default_rng(2)
        hide = A(bark('hide', (1, 1, 1), wash=0.55))
        horn = A(stuff('horn', (0.085, 0.048, 0.026), 0.62, (20, 1.0), 0.6, coat=0.1, stretch=(1, 0.22, 1)))
        claw = A(stuff('claw', (0.10, 0.075, 0.055), 0.32, (24, 0.35), 0.4, coat=0.5))
        # ── body
        b = self.b = Sculpt(BODY, 0.021 / fine, 0.075)
        limb = 1 - b.weights['spine']

        def size(p):
            y = p[:, 1]
            w = np.interp(y, [-2.6, -1.5, -0.3, 1.2, 2.6, 4.4], [0.085, 0.115, 0.155, 0.145, 0.105, 0.05])
            tipw = sum(b.weights[k + s] for k in ('hand', 'foot') for s in '+-')
            midw = sum(b.weights[k + s] for k in ('fore', 'shin') for s in '+-')
            return w * (1 - 0.30 * limb) * (1 - 0.25 * midw) * (1 - 0.45 * tipw)

        def grain(p):
            g = np.tile([0, 1.0, 0], (len(p), 1))
            for k, d in (('arm', (0.1, 0.5, -0.8)), ('fore', (0, -0.8, -0.6)), ('hand', (0, -0.5, -0.8)), ('thigh', (0.1, -0.3, -0.9)), ('shin', (0, 0.9, -0.4)), ('foot', (0, 0.4, -0.9)), ('wing', (1, 0.2, 0.2))):
                for s in '+-':
                    v = np.array(d, float) * ((1 if s == '+' else -1), 1, 1)
                    g += b.weights[k + s][:, None] * (v - g)
            return g
        flat = b.p.copy()
        armor(b, size, grain, 0.022, 0.13, 3, 2.3)
        z = np.clip(b.n[:, 2] * 0.5 + 0.5, 0, 1)
        belly = np.clip((-b.n[:, 2] - 0.45) * 3, 0, 1) * (limb < 0.4)
        self._paint(b, z, belly, rng)
        self.skin = self._mesh('body', b, hide, self.g)
        # rest places along the spine
        self.rest = neutral()
        u = np.linspace(-0.05, 1.05, 1200)
        c = self.spine(u, self.rest)
        near = np.concatenate([np.argmin(((q[:, None] - c[None]) ** 2).sum(-1), 1) for q in np.array_split(flat, 60)])
        self.u = u[near]
        c, tan, side, up = self.frame(self.u, self.rest)
        d = b.p - c
        self.off = np.stack([(d * side).sum(1), (d * tan).sum(1), (d * up).sum(1)], 1)
        nn = np.stack([(b.n * side).sum(1), (b.n * tan).sum(1), (b.n * up).sum(1)], 1)
        self.flex = []
        for w, r, much, when in FLEX:
            for s in (1, -1):
                self.flex.append((np.exp(-((flat - np.array(w) * (s, 1, 1)) ** 2).sum(1) / r ** 2)[:, None] * much, when, s))
        self.off_n, self.rest_p, self.rest_n = nn, b.p, b.n
        self.bones = {k: v for k, v in b.weights.items() if k != 'spine'}
        self.at_rest = {k: self.limb_frame(k, self.rest) for k in (0.31, 0.52)}
        # claws, one per finger and toe
        self.claws = []
        for (n, a, bb, ra, rb) in b.parts:
            if n[:4] in ('hand', 'foot') and rb < 0.036 or n[:4] == 'foot' and rb < 0.043:
                a, bb = np.array(a), np.array(bb)
                d = unit(bb - a)
                curl = np.array([0, 0.10, -0.03]) if n[:4] == 'hand' else np.array([0, -0.08, -0.03])
                self.claws.append((n, np.stack([bb - d * 0.02, bb + d * 0.09, bb + d * 0.15 + curl * 0.6]), Tube(3, 0.036, claw, self.g, [1.0, 0.72, 0.08])))
        # ridge of bark thorns down the back
        t, f = tile(4, 6, lambda v: max(0.02, (1 - v) ** 0.75), 0.0, 0.0)
        k = 30
        self.ru = np.linspace(0.05, 0.97, k)
        self.rs = np.interp(self.ru, [0, 0.12, 0.17, 0.24, 0.27, 0.5, 1], [0.20, 0.27, 0.05, 0.05, 0.34, 0.27, 0.07]) * rng.uniform(0.85, 1.15, k)
        self.rt = t
        _, ff = scatter(t, f, np.zeros((k, 3)), *(np.zeros((k, 3)),) * 3, np.ones((k, 2)))
        self.ridge = Mesh('ridge', ff, k * len(t), A(stuff('thorn', (0.20, 0.115, 0.06), 0.6, (26, 0.9), 0.5, stretch=(1, 0.3, 1))), parent=self.g)
        self.ridge.o.modifiers.new('t', 'SOLIDIFY').thickness = 0.03
        # moss, thin and only where moss would grow: nape and shoulders
        m = 2600
        self.mu, self.ms = rng.uniform(0.0, 0.42, m), rng.normal(0, 0.42, m)
        self.ml = rng.uniform(0.07, 0.19, m) * np.interp(self.mu, [0, 0.06, 0.3, 0.42], [0.9, 1.35, 0.8, 0.3])
        self.md = rng.normal(0, 0.34, (m, 3))
        self.mr = np.interp(self.mu, [0, 0.12, 0.26, 0.42], [0.27, 0.30, 0.46, 0.46])
        sf = np.array([(0, 1, 3, 2), (2, 3, 5, 4)])
        ff = (sf[None] + np.arange(m)[:, None, None] * 6).reshape(-1, 4)
        moss = np.array([[0.16, 0.20, 0.035], [0.26, 0.27, 0.05], [0.08, 0.13, 0.035], [0.42, 0.33, 0.09]])[rng.choice(4, m, p=[0.4, 0.28, 0.24, 0.08])] * rng.uniform(0.75, 1.3, (m, 1))
        self.mane = Mesh('mane', ff, m * 6, A(stuff('moss', (1, 1, 1), 0.95, (20, 0), 0.1, sheen=0.4, thin=0.35, paint=True)), np.repeat(moss, 6, 0), parent=self.g)
        self._wings(A, horn)
        self._head(A, hide, horn, claw, rng)

    def _paint(self, s, z, belly, rng):
        k = len(s.seeds)
        top, low = z[s.seeds], belly[s.seeds]
        w = np.stack([0.9 * np.ones(k), 0.75 * top ** 2, 0.55 * top, 0.16 + 0.30 * (1 - top), 6 * low], 1)
        pick = np.array([rng.choice(5, p=q / q.sum()) for q in w])
        c = (TONE[pick] * rng.uniform(0.72, 1.28, (k, 1)))[s.plate]
        s.colour = c * (0.10 + 0.90 * s.crack[:, None] ** 1.5) * (0.80 + 5.0 * np.clip(s.lift, 0, 0.08)[:, None])

    def _mesh(self, name, s, m, parent):
        o = Mesh(name, s.faces, len(s.p), m, s.colour, parent=parent)
        o.me.uv_layers.new(name='uv').data.foreach_set('uv', s.uv.ravel().astype(np.float32))
        return o.set(s.p)

    # ── how it is held ────────────────────────────────────────────────────
    def spine(self, u, s):
        y, u = -2.55 + 7.0 * u, np.maximum(u, 0)
        lift = np.interp(u, [0, 0.10, 0.27, 0.42, 0.6, 1], [0.62, 0.50, 0.10, 0.0, -0.05, 0.10])
        go, b, f = 1 - s.get('calm', 0), s['beat'], s['flap'] / 0.62
        # the pull down throws the chest up; hips and tail arrive late, the neck gives so the head stays level
        wave = f * (0.30 * u ** 1.5 * np.sin(b - 0.9 - 4.6 * u) + 0.10 * np.sin(b + 1.9) * np.maximum(0.27 - u, 0) / 0.27)
        x = go * 0.34 * u ** 1.8 * np.sin(b * 0.5 - 3.4 * u + 0.8) + s['bend'] * (u - 0.35) ** 2 * np.sign(u - 0.35) * 2.2
        return np.stack([x, y, lift + go * wave + s['arch'] * (u - 0.38) ** 2 * 1.6], -1)

    def frame(self, u, s, t=0):
        c = self.spine(u, s)
        tan = unit(self.spine(u + 0.02, s) - self.spine(u - 0.02, s))
        side = unit(np.cross(tan, UP))
        return c, tan, side, np.cross(side, tan)

    def limb_frame(self, u, s):
        c, tan, side, up = [v[0] for v in self.frame(np.array([u]), s)]
        return np.stack([side, tan, up], 1), c

    def limbs(self, s):
        """Where every bone goes: legs swing late, wing arms follow the wing."""
        out, b, go = {}, s['beat'], 1 - s.get('calm', 0)
        k = s['flap'] * go
        for u, chain in ((0.31, (('arm', (0.52, -0.40, -0.06)), ('fore', (0.68, 0.14, -0.55)), ('hand', (0.63, -0.44, -1.02)))), (0.52, (('thigh', (0.38, 1.52, -0.05)), ('shin', (0.54, 1.06, -0.62)), ('foot', (0.51, 1.92, -0.98))))):
            r0, c0 = self.at_rest[u] if hasattr(self, 'at_rest') else self.limb_frame(u, s)
            r1, c1 = self.limb_frame(u, s)
            for i, sg in enumerate((1, -1)):
                r, p = r1 @ r0.T, c1 - r1 @ r0.T @ c0
                reach = s.get('reach', (0, 0))[i] if u < 0.4 else s.get('kick', 0)
                late = b - 1.6 - (0.5 if u > 0.4 else 0) - 0.35 * i
                for j, (n, a) in enumerate(chain):
                    a = np.array(a) * (sg, 1, 1)
                    turn = k * (0.24, 0.40, 0.50)[j] * math.sin(late - 0.7 * j) + go * reach * (0.9, -0.8, 0.5)[j]
                    q = spin((1, 0, 0), turn) @ spin((0, 1, 0), -sg * 0.10 * k * math.sin(late))
                    p = p + r @ (a - q @ a)
                    r = r @ q
                    out[n + ('+' if sg > 0 else '-')] = (r, p)
        for sg in (1, -1):
            a0, b0 = [self.wing_at(np.array([v]), np.array([0.0]), sg, 0, neutral())[0] for v in (0.0, 0.26)]
            a1, b1 = [self.wing_at(np.array([v]), np.array([0.0]), sg, 0, s)[0] for v in (0.0, 0.26)]
            out['wing' + ('+' if sg > 0 else '-')] = rigid(a0, b0, a1, b1, UP, self.frame(np.array([0.335]), s)[3][0])
        return out

    def carry(self, name, p, s, bones):
        r, q = bones[name]
        return p @ r.T + q

    def pose(self, t, s, pose_no):
        """`s`: beat (wing phase), bend, arch, look (head yaw, pitch, roll), jaw, shut, gaze, at, turn, reach, kick."""
        b, k = s['beat'], s['flap'] / 0.62
        heave = 0.26 * k * math.sin(b + 2.5)  # up while the wings go down
        s['heave'] = heave
        self.g.location = (s['at'][0], s['at'][1] - 0.10 * k * math.sin(b + 2.0), s['at'][2] + heave)
        self.g.rotation_euler = (s['turn'][0] - 0.075 * k * math.sin(b + 1.2), s['turn'][1], s['turn'][2])
        down = -math.cos(b) * k
        # muscles swell under the armor as they pull
        off, rest = self.off.copy(), self.rest_p.copy()
        breath = 0.012 * math.sin(t * 5)
        for g, when, _ in self.flex:
            a = max(0.0, down * when) - 0.25
            off += g * a * self.off_n
            rest += g * a * self.rest_n
        c, tan, side, up = self.frame(self.u, s)
        o = off * (1 + breath, 1, 1 + breath)
        p = (c + o[:, :1] * side + o[:, 1:2] * tan + o[:, 2:] * up) * self.b.weights['spine'][:, None]
        bones = self.limbs(s)
        for n, w in self.bones.items():
            i = w > 0
            p[i] += w[i, None] * self.carry(n, rest[i], s, bones)
        self.skin.set(p)
        for n, pts, tube in self.claws:
            tube.set([tuple(v) for v in self.carry(n, pts, s, bones)])
        # thorns
        c, tan, side, up = self.frame(self.ru, s)
        r = np.interp(self.ru, [0, 0.12, 0.27, 0.42, 0.6, 0.8, 1], [0.24, 0.27, 0.50, 0.47, 0.36, 0.17, 0.05])[:, None]
        along = unit(tan * 0.75 + up * (0.80 + 0.10 * np.sin(b * 1.0 - self.ru * 9)[:, None]))
        self.ridge.set(scatter(self.rt, np.zeros((1, 4), int), c + up * (r - 0.05), np.cross(side, along), along, side, np.stack([self.rs * 0.75, self.rs * 1.15], 1))[0])
        # moss
        c, tan, side, up = self.frame(self.mu, s)
        a = self.ms[:, None]
        nor = np.sin(a) * side + np.cos(a) * up
        root = c + self.mr[:, None] * nor
        flow = unit(0.55 * nor + 0.95 * tan + self.md * 0.8 + 0.25 * side * np.sin(t * 11 + self.mu * 25 + self.ms * 4)[:, None] + 0.25 * nor * math.sin(b - 1))
        droop = unit(flow + 0.55 * tan)
        w = np.cross(flow, nor) * 0.010
        q1 = root + flow * self.ml[:, None] * 0.5
        q2 = q1 + droop * self.ml[:, None] * 0.6
        self.mane.set(np.stack([root - w, root + w, q1 - w * 0.8, q1 + w * 0.8, q2 - w * 0.15, q2 + w * 0.15], 1).reshape(-1, 3))
        self._pose_wings(t, s, pose_no)
        self._pose_head(t, s)

    # ── wings ─────────────────────────────────────────────────────────────
    def _wings(self, A, horn):
        """The leaf's stalk is the arm, its five veins are the fingers."""
        n = 46
        grid = np.arange((n + 1) ** 2).reshape(n + 1, n + 1)
        f = [(grid[i, j], grid[i + 1, j], grid[i + 1, j + 1], grid[i, j + 1]) for i in range(n) for j in range(n)]
        gx, gy = np.meshgrid(np.linspace(0, 1, n + 1), np.linspace(0, 0.735, n + 1), indexing='ij')
        uv = np.stack([gx.ravel(), 1 - gy.ravel()], 1)
        w, h = Image.open(os.path.join(HERE, 'real', 'leaf', 'maple_0.webp')).size
        self.aspect = w / h
        q = self.leaf(np.stack([gx.ravel(), gy.ravel()], 1))
        self.wx, self.wy = q[:, 0], q[:, 1]
        self.tips = [self.leaf(np.array([v]))[0] for v in LEAF['tips']]
        self.vein = np.sort(np.array([math.atan2(y, x) for x, y in self.tips]))
        self.wings = [Mesh('wing', f, len(uv), A(leaf_cloth(0, c)), uv=uv, parent=self.g) for c in ((1.05, 0.62, 0.60), (1.05, 0.66, 0.60))]
        self.fingers = [[Tube(6, 0.050 if i == 0 else 0.034, horn, self.g, [1.5, 1.25, 1.0, 0.72, 0.45, 0.12]) for i in range(5)] for _ in (0, 1)]
        self.fan = [Mesh('fan', f, len(uv), A(leaf_cloth(1, (1.0, 0.7, 0.62))), uv=uv, parent=self.g) for _ in (0, 1)]

    def leaf(self, p):
        """Picture place to wing place: root at 0, x out, y back. The middle vein points out and back."""
        d = (p - np.array(LEAF['root'])) * (self.aspect, 1) / 0.70
        a = math.radians(38)
        fwd, right = -d[:, 1], d[:, 0]
        return np.stack([fwd * math.cos(a) + right * math.sin(a), fwd * math.sin(a) - right * math.cos(a)], 1)

    def wing_at(self, x, y, sg, t, s, billow=0.0):
        """A point of the leaf (x out, y back, 1 = middle finger) in the dragon's space."""
        c, tan, sd, up = [v[0] for v in self.frame(np.array([0.335]), s)]
        b, f, go = s['beat'], s['flap'], 1 - s.get('calm', 0)
        span = 4.3
        x0, r = 0.30, np.hypot(x, y)
        # shoulder, then wrist, then tip: each a little later than the one before
        up1, up2, up3 = 0.16 + f * math.sin(b), 0.16 + f * 1.10 * math.sin(b - 0.75), 0.16 + f * 1.25 * math.sin(b - 1.35)
        q = np.linspace(0, 1.25, 60)
        th = np.interp(q, [0, 0.35, 0.75, 1.25], [up1, up1 * 0.4 + up2 * 0.6, up2 * 0.4 + up3 * 0.6, up3])
        hx, hz = np.concatenate([[0], np.cumsum(np.cos(th))[:-1]]) * q[1], np.concatenate([[0], np.cumsum(np.sin(th))[:-1]]) * q[1]
        tuck = go * f * max(0.0, math.cos(b - 0.5)) * 0.42 + s.get('fold', 0)  # half closed on the way up: that is what makes the down beat look strong
        xx = np.maximum(x, 0) * (1 - 0.32 * tuck)
        out, high = np.interp(xx, q, hx) * span + np.minimum(x, 0) * span, np.interp(xx, q, hz) * span
        rear = y * span * 0.92 + tuck * np.maximum(x, 0) * 1.7
        twist = go * f * (0.62 * math.cos(b - 0.4)) * y * (0.35 + np.maximum(x, 0)) * span * 0.34  # the back edge gives to the air
        z = high - twist
        if billow:
            a = np.arctan2(y, x)
            i = np.clip(np.searchsorted(self.vein, a), 1, 4)
            k = np.clip((a - self.vein[i - 1]) / (self.vein[i] - self.vein[i - 1]), 0, 1)
            press = 0.10 + 0.62 * f * -math.cos(b - 0.35)
            z = z + billow * span * press * 0.24 * np.sin(math.pi * k) ** 0.8 * r * np.clip(1.25 - 0.5 * r, 0, 1) + 0.02 * span * np.sin(15 * r - t * 22 + 3 * a) * np.maximum(r - 0.55, 0) * go
        base = c + up * 0.44 - tan * 0.02
        return base + (sg * (out + x0))[..., None] * np.array([1.0, 0, 0]) + (rear - 0.05)[..., None] * tan + z[..., None] * up

    def _pose_wings(self, t, s, n):
        rng = np.random.default_rng(n)
        for i, sg in enumerate((-1, 1)):
            self.wings[i].set(self.wing_at(self.wx, self.wy, sg, t, s, 1.0) + rng.normal(0, 0.002, (len(self.wx), 3)))
            for tube, tip in zip(self.fingers[i], self.tips):
                q = np.linspace(0, 0.97, 6)
                tube.set([tuple(v) for v in self.wing_at(q * tip[0], q * tip[1], sg, t, s) + self.frame(np.array([0.335]), s)[3][0] * 0.022])
        c, tan, side, up = [v[0] for v in self.frame(np.array([0.985]), s)]
        for i, sg in enumerate((-1, 1)):
            x, y = self.wx * 1.25, self.wy * 1.25
            out, across = unit(tan * 0.95 + sg * side * 0.25), unit(sg * side * 0.95 - tan * 0.25)
            self.fan[i].set(c + y[:, None] * out + x[:, None] * across + ((0.20 * np.sin(s['beat'] - 6.2 - y * 1.6) * y * s['flap'] / 0.62 + 0.10 * x - 0.02 * sg))[:, None] * up)

    # ── head ──────────────────────────────────────────────────────────────
    def _head(self, A, hide, horn, claw, rng):
        h = self.head = empty('head', self.g)
        back = lambda p: np.tile([0, 1.0, 0.0], (len(p), 1))  # noqa: E731
        k = Sculpt(HEAD, 0.014, 0.05, holes=[(tuple(EYE * (sg, 1, 1) + (sg * 0.02, 0, 0)), 0.128) for sg in (1, -1)])
        armor(k, lambda p: np.interp(p[:, 1], [-1.1, -0.6, 0.2], [0.050, 0.066, 0.092]), back, 0.018, 0.11, 5, 1.9, 0.9)
        self._paint(k, np.clip(k.n[:, 2] * 0.5 + 0.5, 0, 1), np.zeros(len(k.p)), rng)
        self._mesh('skull', k, hide, h)
        self.jaw = empty('jaw', h, (0, 0.14, -0.16))
        j = Sculpt(JAW, 0.014, 0.05)
        armor(j, lambda p: 0.062 + 0 * p[:, 1], back, 0.016, 0.10, 6, 1.9, 0.9)
        self._paint(j, np.clip(j.n[:, 2] * 0.5 + 0.5, 0, 1), np.clip(-j.n[:, 2] * 2, 0, 1), rng)
        self._mesh('chin', j, hide, self.jaw)
        gum, tooth = A(stuff('gum', (0.20, 0.022, 0.020), 0.35, (14, 0.5), 0.3, coat=0.5)), A(stuff('tooth', (0.62, 0.50, 0.33), 0.35, (30, 0.2), 0.3, coat=0.4))
        ball((0, -0.42, -0.105), (0.17, 0.52, 0.055), gum, h)
        ball((0, -0.42, 0.055), (0.15, 0.50, 0.045), gum, self.jaw)
        tongue = Tube(5, 0.085, A(stuff('tongue', (0.42, 0.07, 0.06), 0.4, (30, 0.4), 0.2, coat=0.4)), self.jaw, [0.8, 1.1, 1.0, 0.8, 0.3])
        tongue.set([(0, 0.0, 0.06), (0, -0.25, 0.10), (0, -0.50, 0.12), (0, -0.70, 0.11), (0, -0.84, 0.13)])
        for sg in (-1, 1):
            for i in range(11):
                v = i / 10
                y, x, big = lerp(-0.30, -1.06, v), lerp(0.215, 0.105, v ** 1.3), (0.070 + 0.055 * (i in (8, 9))) * rng.uniform(0.8, 1.1)
                Tube(3, 0.024, tooth, h, [1, 0.7, 0.08]).set([(sg * x, y, -0.12), (sg * x * 1.01, y - 0.005, -0.12 - big * 0.6), (sg * x * 0.97, y + 0.012, -0.12 - big * 1.1)])
                if i < 10:
                    y, x, big = lerp(-0.42, -1.05, v), lerp(0.18, 0.085, v ** 1.3), big * 0.85
                    Tube(3, 0.021, tooth, self.jaw, [1, 0.7, 0.08]).set([(sg * x, y, 0.0), (sg * x, y - 0.004, 0.05 + big * 0.5), (sg * x * 0.96, y + 0.01, 0.05 + big)])
            ball((sg * 0.098, -1.098, 0.095), (0.030, 0.020, 0.024), A(stuff(f'dark{sg}', (0.010, 0.007, 0.006), 0.6, (17, 0.2))), h)
        # eyes: amber glass, sunk under the brow
        yy, xx = np.mgrid[0:512, 0:1024]
        lat, lon = (yy / 512 - 0.5) * math.pi, (xx / 1024 - 0.5) * math.tau
        ang = np.arccos(np.clip(np.cos(lat) * np.cos(lon), -1, 1))
        th = np.arctan2(np.sin(lat), np.cos(lat) * np.sin(lon))
        streak = 0.70 + 0.30 * np.sin(th * 37 + 4 * np.sin(th * 7)) * np.sin(th * 23)
        q = np.clip(ang / 0.95, 0, 1)[..., None]
        px = (np.array([0.80, 0.36, 0.03]) * (1 - q) + np.array([0.34, 0.075, 0.008]) * q) * streak[..., None]
        px[ang > 0.92] = (0.035, 0.014, 0.008)
        px[np.hypot(np.sin(lon) * np.cos(lat) / 0.21, np.sin(lat) / 0.46) < 1] = (0.004, 0.003, 0.003)
        Image.fromarray((np.clip(px, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save('/tmp/leaf_eye.png')
        em, lidm = A(glass('eye', '/tmp/leaf_eye.png', 0.10)), A(stuff('lid', (0.070, 0.055, 0.030), 0.55, (40, 0.9), 0.4, coat=0.15))
        self.eyes, self.lids = [], []
        for sg in (-1, 1):
            e = empty('eye', h, tuple(EYE * (sg, 1, 1)))
            ball((0, 0, 0), 0.118, em, e).rotation_euler = (0, 0, -math.pi / 2)
            self.eyes.append((e, sg))
            for up in (1, -1):
                lid = empty('lid', h, tuple(EYE * (sg, 1, 1)))
                half(0.130, lidm, lid, thick=0.016)
                self.lids.append((lid, sg, up))
        for sg in (-1, 1):  # horns are twigs, ears are leaves
            Tube(6, 0.080, horn, h, [1.35, 1.15, 0.95, 0.72, 0.45, 0.12]).set([(sg * 0.22, 0.26, 0.24), (sg * 0.33, 0.46, 0.29), (sg * 0.43, 0.70, 0.27), (sg * 0.50, 0.94, 0.20), (sg * 0.52, 1.14, 0.20), (sg * 0.48, 1.32, 0.30)])
            Tube(3, 0.036, horn, h, [1.2, 0.8, 0.15]).set([(sg * 0.43, 0.70, 0.27), (sg * 0.57, 0.80, 0.34), (sg * 0.64, 0.92, 0.46)])
            Tube(4, 0.042, horn, h, [1.3, 0.9, 0.6, 0.12]).set([(sg * 0.30, 0.34, 0.02), (sg * 0.42, 0.54, 0.02), (sg * 0.49, 0.70, 0.05), (sg * 0.52, 0.86, 0.12)])
            for i in range(3):
                Tube(3, 0.030, horn, h, [1.2, 0.8, 0.1]).set([(sg * (0.27 - 0.01 * i), 0.10 - 0.16 * i, 0.345 - 0.01 * i), (sg * 0.285, 0.17 - 0.16 * i, 0.41 - 0.02 * i), (sg * 0.29, 0.26 - 0.16 * i, 0.45 - 0.03 * i)])
        n = 14
        grid = np.arange((n + 1) ** 2).reshape(n + 1, n + 1)
        f = [(grid[i, j], grid[i + 1, j], grid[i + 1, j + 1], grid[i, j + 1]) for i in range(n) for j in range(n)]
        gx, gy = np.meshgrid(np.linspace(0, 1, n + 1), np.linspace(0, 0.735, n + 1), indexing='ij')
        self.ep = np.stack([(gx.ravel() - LEAF['root'][0]) * self.aspect, LEAF['root'][1] - gy.ravel()], 1) / 0.70
        self.ears = [(Mesh('ear', f, (n + 1) ** 2, A(leaf_cloth(2, (1.0, 0.72, 0.60))), uv=np.stack([gx.ravel(), 1 - gy.ravel()], 1), parent=h), sg) for sg in (-1, 1)]

    def _pose_head(self, t, s):
        c, tan, side, up = [v[0] for v in self.frame(np.array([0.0]), s)]
        self.head.location = c - tan * 0.16 + up * 0.04 - UP * s['heave'] * 0.45  # the eyes stay on the road
        self.head.rotation_euler = (s['look'][1], s['look'][2], s['look'][0])
        self.jaw.rotation_euler = (0.50 * s['jaw'], 0, 0)
        for e, sg in self.eyes:
            e.rotation_euler = (s['gaze'][1], 0, sg * 0.60 + s['gaze'][0])
        shut, cross = s['shut'], s.get('cross', 0.25)
        for lid, sg, up in self.lids:
            lid.rotation_euler = (0, 0, 0)
            if up > 0:
                r = spin((0, 0, 1), sg * 0.66) @ spin((0, 1, 0), -sg * 0.30 * cross * 2) @ spin((1, 0, 0), lerp(-0.62 + 0.45 * cross, 0.55, shut))
            else:
                r = spin((0, 0, 1), sg * 0.66) @ spin((1, 0, 0), math.pi + lerp(0.78, -0.30 - 0.55, shut))
            from mathutils import Matrix
            lid.rotation_euler = Matrix(r.tolist()).to_euler()
        for m, sg in self.ears:
            fl = 0.22 * math.sin(s['beat'] * 1.0 - 1.2 + 0.3 * sg) * s['flap'] / 0.62 + s.get('perk', 0)
            along, nor = unit(np.array([sg * 0.80, 0.80, 0.25 + fl])), unit(np.array([-sg * 0.30, -0.45, 1.0]))
            ac = np.cross(along, nor)
            p = self.ep
            m.set(np.array([sg * 0.30, 0.30, 0.14]) + p[:, :1] * ac * 0.62 + p[:, 1:] * along * 0.62 + (0.35 * p[:, :1] ** 2 + 0.10 * p[:, 1:] ** 2) * np.cross(ac, along) * 0.62)


def half(r, m, parent, cut=-0.002, thick=0.02):
    """Half a hollow ball: an eyelid."""
    import bmesh
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=20, radius=r)
    c = bpy.context.object
    bm = bmesh.new()
    bm.from_mesh(c.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < cut], context='VERTS')
    bm.to_mesh(c.data)
    c.data.polygons.foreach_set('use_smooth', [True] * len(c.data.polygons))
    c.modifiers.new('t', 'SOLIDIFY').thickness = -thick
    c.data.materials.append(m)
    c.parent = parent
    return c
