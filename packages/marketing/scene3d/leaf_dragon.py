"""A leaf-winged dragon and a small rider, as a stop-motion miniature. The sample of the `miniature` look.

    python render.py leaf_dragon OUT --width 720 --samples 24

Original on purpose: bark and leather, wings that are two dead leaves, a moss mane.
Forward is -y. Everything is a function of the moment, held twelve times a second.
"""
import math
import os

import bpy
import numpy as np
from PIL import Image

from kit import Tube, aim, ball, empty, lerp, link, track
from knit_rider import Rider
from leaf_animal import HERE, Dragon, bark
from miniature import Air, Mesh, lamp, scatter, stuff, tile, unit

FPS = 24  # the camera and the bodies move on every picture, the fingerprints on every second one

END = 13.0
CUTS = (0.0, 3.0, 6.4, 9.2, END)
UP = np.array([0, 0, 1.0])


# ── The sets ──────────────────────────────────────────────────────────────
def forest(air):
    """A corridor of paper-bark trunks 90 long. The dragon flies down it towards -y."""
    A, rng = air.on, np.random.default_rng(12)
    g = empty('forest')
    trunk = A(bark('trunk', (0.95, 0.84, 0.72), 'pine_bark', bump=1.2, wash=0.5))
    twig = A(stuff('twig', (0.10, 0.065, 0.045), 0.9, (9, 1.0), 0.55, stretch=(1, 1, 0.16)))
    relief = np.asarray(Image.open(os.path.join(HERE, 'real', 'tex', 'pine_bark_disp.jpg')).convert('L').resize((512, 512)), float) / 255
    n = 270
    v, f, uv, col = [], [], [], []
    total = 0
    for i in range(n):
        near, back = i < 40, i >= 170  # `back` closes the far end of the wood, so the sky is never bare behind them
        ring, rows = (112, 210) if near else (64, 90) if i < 90 else (32, 24)
        sg = (-1, 1)[i % 2]
        x = sg * (rng.uniform(5.2, 9) if near else rng.uniform(7, 46) if back else rng.uniform(10, 38))
        y = rng.uniform(34, 78) if back else -70 + 104 * ((i * 0.618) % 1)
        r0, lean = rng.uniform(0.42, 0.95), rng.normal(0, 0.06, 2)
        z, a = np.meshgrid(-13 + 30 * np.arange(rows + 1) / rows, np.arange(ring) / ring * math.tau, indexing='ij')
        # the same scale both ways: a photo pulled long down the trunk reads as a plank
        tu, tv = 1.5 * (1 - np.abs(a / math.pi - 1)) + i * 0.37, z / (r0 * 2.6) + i * 0.21
        h = relief[(-tv * 512).astype(int) % 512, (tu * 512).astype(int) % 512]
        r = r0 * (1.0 + 1.3 * np.exp(-(z + 13) / 1.8) - 0.018 * (z + 13))
        rr = r * (1 + 0.13 * np.sin(a * 3 + i + z * 0.15) + 0.05 * np.sin(a * 7 + z * 0.4) + 0.30 * np.exp(-(z + 13) / 2.2) * np.sin(a * 5 + i)) + 0.36 * r0 * (h - 0.6)
        v.append(np.stack([x + lean[0] * z + 0.30 * np.sin(z * 0.35 + i) + rr * np.cos(a), y + lean[1] * z + 0.30 * np.cos(z * 0.29 + 2 * i) + rr * np.sin(a), z], -1).reshape(-1, 3))
        uv.append(np.stack([tu, tv], -1).reshape(-1, 2))
        moss = np.clip(1.5 * noise(z * 0.9 + i * 9 + 50, a * 1.6 + 40, 77) - 0.25 - 0.045 * (z + 9) + 0.25 * np.cos(a - 1), 0, 1)[..., None] * (0.35 + 0.65 * h[..., None])
        col.append((np.array([1.0, 1.0, 1.0]) * (1 - moss) + np.array([0.62, 0.95, 0.22]) * moss).reshape(-1, 3))
        k = np.arange(rows * ring).reshape(rows, ring)
        k1 = np.roll(k, -1, 1)
        f.append(np.stack([k, k1, k1 + ring, k + ring], -1).reshape(-1, 4) + total)
        total += (rows + 1) * ring
        for b in range(5 if i < 70 else 0):  # branches
            z, a = rng.uniform(-3, 12), rng.uniform(0, math.tau)
            p = np.array([x + lean[0] * z, y + lean[1] * z, z])
            d = np.array([sg * abs(math.cos(a)) if near else math.cos(a), math.sin(a), rng.uniform(0.1, 0.6)])
            ln = rng.uniform(1.5, 3.6)
            Tube(4, 0.13, twig, g, [1.3, 0.8, 0.5, 0.15]).set([tuple(p), tuple(p + d * ln * 0.4 + (0, 0, 0.2)), tuple(p + d * ln * 0.75 + rng.normal(0, 0.25, 3)), tuple(p + d * ln + rng.normal(0, 0.3, 3))])
    Mesh('trunks', np.concatenate(f), total, trunk, np.concatenate(col), np.concatenate(uv), g).set(np.concatenate(v))
    # Leaves: a canopy overhead, drifts on the ground, and some falling
    t, tf = tile(4, 4, lambda q: 1.0, 0.22, 0.16)
    luv = np.stack([t[:, 0] + 0.5, t[:, 1]], 1)
    looks = [A(stuff(f'maple{i}', (1, 1, 1), 0.65, (40, 0.3), 0.25, thin=0.55, picture=bpy.data.images.load(os.path.join(HERE, 'real', 'leaf', f'small_{i}.webp')))) for i in range(3)]

    def leaves(name, where, ac, along, up, size, parent=g):
        """Scanned leaves in three kinds. Returns a setter, so they can be moved."""
        kind = np.arange(len(where)) % 3
        ms = []
        for i in range(3):
            k = kind == i
            _, f = scatter(t, tf, where[k], ac[k], along[k], up[k], size[k])
            ms.append((Mesh(name, f, k.sum() * len(t), looks[i], uv=np.tile(luv, (k.sum(), 1)), parent=parent), k))

        def put(where, ac, along, up):
            for o, k in ms:
                o.set(scatter(t, tf, where[k], ac[k], along[k], up[k], size[k])[0])
        put(where, ac, along, up)
        return put
    m = 26000
    low = rng.random(m) < 0.58
    where = np.stack([np.where(low, rng.normal(0, 13, m), rng.normal(0, 9.0, m)), rng.uniform(-72, 52, m), np.where(low, -8.9 + rng.exponential(0.30, m), rng.normal(9.4, 2.2, m))], 1)
    keep = (np.abs(where[:, 0]) > 2.0) | (where[:, 2] > 6.6) | (where[:, 2] < -6)
    where[(where[:, 2] > 0) & (where[:, 2] < 6), 2] += 5
    where = where[keep]
    m = len(where)
    a, b = unit(rng.normal(size=(m, 3))), unit(rng.normal(size=(m, 3)))
    along = unit(np.cross(a, b))
    ac = np.cross(along, a)
    wide = rng.uniform(0.45, 0.85, m)
    leaves('canopy', where, ac, along, a, np.stack([wide, wide], 1))
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=90, y_subdivisions=160, size=1, location=(0, 0, -9.2))
    o = bpy.context.object
    o.scale, o.parent = (110, 170, 1), g
    tx = bpy.data.textures.new('g', 'CLOUDS')
    tx.noise_scale = 3
    d = o.modifiers.new('g', 'DISPLACE')
    d.texture, d.strength, d.texture_coords = tx, 1.6, 'GLOBAL'
    co = np.empty(len(o.data.loops) * 2, np.float32)
    o.data.uv_layers[0].data.foreach_get('uv', co)
    o.data.uv_layers[0].name = 'uv'
    o.data.uv_layers[0].data.foreach_set('uv', (co.reshape(-1, 2) * (27, 42)).ravel())
    floor = A(bark('floor', (0.50, 0.38, 0.28), 'leaves_forest_ground', painted=False, bump=0))
    o.data.materials.append(floor)
    # Falling leaves near the flight line, moved every pose
    k = 260
    p0 = np.stack([rng.uniform(-6, 6, k), rng.uniform(-60, 24, k), rng.uniform(-6, 9, k)], 1)
    a0, w0 = rng.uniform(0, math.tau, (k, 3)), rng.uniform(0.26, 0.50, k)
    fall = leaves('falling', p0, p0, p0, p0, np.stack([w0, w0], 1))

    def drift(tm, at=None, b=0.0, eye=None):
        """They fall by themselves until the dragon passes: then its wake drags them along and spins them."""
        q = p0 + np.stack([0.5 * np.sin(tm * 2 + a0[:, 0]), 0 * a0[:, 0], -0.9 * tm + 0.2 * np.sin(tm * 4 + a0[:, 1])], 1)
        s1 = a0 + tm * 2.6
        if at is not None:
            d = q - np.array(at)
            r = np.hypot(d[:, 0], d[:, 2])
            hit = 1 / (1 + np.exp(-(d[:, 1] + 0.5) * 1.6)) * np.exp(-np.maximum(d[:, 1], 0) / 9) * np.exp(-(r / 4.5) ** 2)
            turn = hit * 1.4
            x, z = d[:, 0] * (1 + 0.8 * hit), d[:, 2] * (1 + 0.5 * hit)
            sg = np.sign(d[:, 0])
            q = np.array(at) + np.stack([x * np.cos(turn) + sg * z * np.sin(turn), d[:, 1] - 2.2 * hit, z * np.cos(turn) - sg * x * np.sin(turn) - 0.6 * hit * math.cos(b)], 1)
            s1 = s1 + (hit * 9)[:, None]
            # none may sit inside the riders' space
            near = np.exp(-(np.linalg.norm((q - np.array(at) - (0, -0.8, 0.8)) / (1.2, 2.2, 1.2), axis=1)) ** 2)
            q[:, 2] += 2.2 * near
        if eye is not None:  # a leaf on the lens hides the film
            q[np.linalg.norm(q - np.array(eye), axis=1) < 2.2, 2] -= 9
        along = unit(np.stack([np.cos(s1[:, 0]), np.sin(s1[:, 0]), 0.6 * np.sin(s1[:, 1])], 1))
        up = unit(np.cross(along, np.array([0.3, 0.2, 1.0])))
        fall(q, np.cross(along, up), along, up)
    return g, drift


def noise(x, y, seed):
    """Smooth value noise from 0 to 1 on a plane."""
    r = np.random.default_rng(seed).random((256, 256))
    i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    u, v = x - i, y - j
    u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    at = lambda a, b: r[a % 256, b % 256]  # noqa: E731
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v


def cloud(seed, voxel=0.028):
    """A heap of cotton: balls on balls on balls, melted together and teased. About 2 wide, flat below."""
    rng = np.random.default_rng(seed)
    parts, tops = [], []
    for k in range(8):  # a dome: big and high in the middle, small and low at the rim, never a box
        a, far = k * 2.4 + rng.uniform(-0.4, 0.4), (k / 7) ** 0.6
        r = lerp(0.56, 0.26, far) * rng.uniform(0.85, 1.15)
        tops.append((np.array([0.95 * far * math.cos(a), 0.75 * far * math.sin(a), lerp(0.42, 0.02, far)]), r))
    parts += tops
    for much, small in ((8, 0.50), (4, 0.46)):
        new = []
        for c, r in tops:
            for _ in range(much):
                d = unit(rng.normal(size=3) + (0, 0, 0.55))
                new.append((c + d * r * 0.88, r * small * rng.uniform(0.75, 1.2)))
        parts += new
        tops = new
    v, f = [], []
    for c, r in parts:
        k = len(v)
        for q in range(7):
            for j in range(10):
                z, w = math.cos(math.pi * (q + 0.5) / 7), math.sin(math.pi * (q + 0.5) / 7)
                v.append(tuple(c + r * np.array([w * math.cos(j / 10 * math.tau), w * math.sin(j / 10 * math.tau), z])))
        for q in range(6):
            for j in range(10):
                f.append((k + q * 10 + j, k + q * 10 + 10 + j, k + q * 10 + 10 + (j + 1) % 10, k + q * 10 + (j + 1) % 10))
        f += [tuple(k + j for j in range(10)), tuple(k + 69 - j for j in range(10))]
    me = bpy.data.meshes.new('cotton')
    me.from_pydata(v, [], f)
    o = link(bpy.data.objects.new('cotton', me))
    r = o.modifiers.new('r', 'REMESH')
    r.mode, r.voxel_size, r.use_smooth_shade = 'VOXEL', voxel, True
    m = o.modifiers.new('s', 'SMOOTH')
    m.factor, m.iterations = 0.5, 1
    for scale, much in ((0.30, 0.09), (0.11, 0.05), (0.04, 0.02)):
        tx = bpy.data.textures.new('w', 'CLOUDS')
        tx.noise_scale, tx.noise_depth = scale, 4
        d = o.modifiers.new('d', 'DISPLACE')
        d.texture, d.strength, d.mid_level = tx, much, 0.5
    done = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    return done


def lint(me, seed, n=130000, fat=1.4, far=1.0):
    """Teased cotton. Two rules make it cotton and not wire or clay: every fibre is far thinner than a pixel, so you
    see softness and never a strand, and they stand in layers that thin out towards the edge, so the light gets in.
    They are combed: neighbours run the same way, as when wool is pulled apart by hand."""
    rng, k = np.random.default_rng(seed), 5
    tri = np.array([p.vertices[:3] for p in me.polygons])
    co = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get('co', co)
    a, b, c = (co.reshape(-1, 3)[tri[:, i]] for i in range(3))
    nor = np.cross(b - a, c - a)
    area = np.linalg.norm(nor, axis=1)
    pick = rng.choice(len(tri), n, p=area / area.sum())
    nor = nor[pick] / area[pick, None]
    u, v = rng.random((2, n, 1))
    at = a[pick] + (b - a)[pick] * u * 0.9 + (c - a)[pick] * v * 0.9
    comb = np.stack([np.sin(at[:, 1] * 5 + 3 * np.sin(at[:, 2] * 4 + seed)), np.cos(at[:, 0] * 4 + 2 * np.sin(at[:, 1] * 6)), np.sin(at[:, 0] * 6 + at[:, 2] * 5)], 1)
    side = np.cross(nor, comb + rng.normal(0, 0.75, (n, 3)))
    side /= np.linalg.norm(side, axis=1, keepdims=True)
    turn = np.cross(nor, side)
    long, curl = far * rng.uniform(0.05, 0.20, (n, 1)), rng.normal(0, 1.5, (n, 1))
    lift = far * rng.exponential(0.026, (n, 1)).clip(0, 0.17)  # most lie close, a few float
    pts = np.empty((n, k, 3))
    for i in range(k):
        w = i / (k - 1)
        pts[:, i] = at + long * (side * w * np.cos(curl * w) + turn * w * np.sin(curl * w)) + nor * (lift * (0.35 + 0.65 * math.sin(w * 2.6)) - 0.35 * long * w * w * 0.5)
    h = bpy.data.hair_curves.new('lint')
    h.add_curves([k] * n)
    h.position_data.foreach_set('vector', pts.ravel().astype(np.float32))
    h.attributes.new('radius', 'FLOAT', 'POINT').data.foreach_set('value', np.tile(np.linspace(0.0008, 0.0003, k) * fat, n).astype(np.float32))
    return h


def wisp(seed, n=15000):
    """A pinch of cotton pulled off by the wind: only fibres, thick in the middle and nothing at the edge. A lump with fuzz looks like a shell."""
    rng, k = np.random.default_rng(seed), 6
    at = rng.normal(0, 1, (n, 3)) * (0.42, 0.17, 0.13)
    at[:, 2] += 0.22 * np.sin(at[:, 0] * 3 + seed)
    way = unit(np.stack([np.ones(n), 0.7 * np.cos(at[:, 0] * 4 + seed), 0.7 * np.cos(at[:, 0] * 3 + seed)], 1) + rng.normal(0, 0.45, (n, 3)))
    side = unit(np.cross(way, rng.normal(size=(n, 3))))
    long, curl = rng.uniform(0.15, 0.55, (n, 1)), rng.normal(0, 1.3, (n, 1))
    w = np.linspace(-0.5, 0.5, k)[None, :, None]
    pts = at[:, None] + long[:, None] * (way[:, None] * w + side[:, None] * curl[:, None] * w * w)
    h = bpy.data.hair_curves.new('wisp')
    h.add_curves([k] * n)
    h.position_data.foreach_set('vector', pts.ravel().astype(np.float32))
    h.attributes.new('radius', 'FLOAT', 'POINT').data.foreach_set('value', np.tile(0.0034 * (1 - (2 * w[0, :, 0]) ** 2) + 0.0004, n).astype(np.float32))
    return h


def sky(air):
    """Above the clouds: heaps of cotton to the horizon, a real mountain range in plaster and stone, a paper sun."""
    A, rng = air.on, np.random.default_rng(5)
    g = empty('sky')
    bpy.context.scene.cycles_curves.shape = 'RIBBONS'  # fibres this thin need no roundness
    cotton = A(stuff('cotton', (0.97, 0.925, 0.91), 1.0, (26, 0.5), 0.03, thin=0.30, glow=0.04))
    kinds = [cloud(20 + i) for i in range(4)]
    for me in kinds:
        me.materials.clear()
        me.materials.append(cotton)
    fuzz = [lint(me, 40 + i) for i, me in enumerate(kinds)]
    thin = [lint(me, 60 + i, 34000, 2.6) for i, me in enumerate(kinds)]  # far away a few thicker ones do the same work
    loose = [wisp(80 + i) for i in range(4)]
    fine = [lint(me, 90 + i, 420000, 0.42, 0.9) for i, me in enumerate(kinds)]  # beside the lens a fibre must be thinner still
    for h in fuzz + thin + loose + fine:
        h.materials.append(cotton)

    def put(x, y, z, k, tall=1.0, tower=False):
        i, spin = rng.integers(4), rng.uniform(0, math.tau)
        for data in (kinds[i], fine[i] if y > -4 and abs(x - 3) < 14 else fuzz[i] if y > -34 or tower else thin[i]):
            o = link(bpy.data.objects.new('cotton', data), g)
            o.location, o.scale, o.rotation_euler = (x, y, z), (k, k, k * tall), (0, 0, spin)
    for y in np.arange(22, -110, -3.4):  # a floor of cloud, thicker heaps further out, a valley where they fly
        far = max(0.0, -y / 110)
        for x in np.arange(-16 - 60 * far, 17 + 60 * far, 3.4 + 5 * far):
            x, yy = x + rng.uniform(-1, 1), y + rng.uniform(-1, 1)
            side = min(1.0, abs(x) / 14)
            put(x, yy, -7.4 + 1.6 * side * rng.random() + rng.uniform(-0.3, 0.3), rng.uniform(2.4, 3.4) * (1 + 1.5 * far), rng.uniform(0.55, 0.9))
    bpy.ops.mesh.primitive_plane_add(size=260, location=(0, -40, -7.9))  # no hole in the floor
    bpy.context.object.data.materials.append(cotton)
    bpy.context.object.parent = g
    for x, y, k in ((-13, -26, 6.5), (15, -34, 8), (-24, -48, 10), (27, -58, 11), (-9, -62, 6), (12, -16, 4.2), (-11, -6, 4.4)):  # towers
        put(x, y, -6.2, k, 1.1, True)
    # Mountains: one crumpled sheet, stone below and snow where it can lie
    nx, ny = 260, 90
    gx, gy = np.meshgrid(np.linspace(-95, 95, nx), np.linspace(-62, -128, ny), indexing='ij')
    h, a, f0 = 0, 1.0, 0.052
    for k in range(6):
        w = 1 - np.abs(2 * noise(gx * f0 + 7 * k + 40, gy * f0 * 1.2 + 40, 60 + k) - 1)
        h = h + a * w ** 1.7 * (1 if k == 0 else np.clip(h, 0, 1.2))
        a, f0 = a * 0.42, f0 * 2.05
    peaks = sum(q * np.exp(-((gx - x) / r) ** 2 - ((gy - y) / (r * 0.9)) ** 2) for x, y, r, q in ((-30, -80, 13, 1.0), (27, -92, 15, 1.25), (-60, -104, 18, 1.3), (62, -104, 18, 1.1), (-6, -118, 14, 0.75)))
    z = -9 + 13.5 * h * peaks + 3.0 * h
    dx, dy = np.gradient(z, 190 / (nx - 1), 66 / (ny - 1))
    flat = 1 / np.sqrt(1 + dx ** 2 + dy ** 2)
    snow = np.clip((z - 1.0 + 5 * (noise(gx * 0.5 + 30, gy * 0.5 + 140, 9) - 0.5)) / 4, 0, 1) * np.clip((flat - 0.26) * 6, 0, 1)
    col = np.array([0.46, 0.40, 0.42]) * (1 - snow[..., None]) + np.array([2.3, 2.15, 2.15]) * snow[..., None]
    grid = np.arange(nx * ny).reshape(nx, ny)
    f = np.stack([grid[:-1, :-1], grid[:-1, 1:], grid[1:, 1:], grid[1:, :-1]], -1).reshape(-1, 4)
    Mesh('range', f, nx * ny, A(bark('stone', (1, 1, 1), 'rock_face_03', bump=0.8, wash=0.7)), col.reshape(-1, 3), np.stack([gx.ravel() / 9 + gy.ravel() / 14, z.ravel() / 9], 1), g).set(np.stack([gx, gy, z], -1).reshape(-1, 3))
    # The sun: a disc of glowing paper
    s = bpy.data.materials.new('sun')
    s.use_nodes = True
    b = s.node_tree.nodes['Principled BSDF']
    b.inputs['Emission Color'].default_value, b.inputs['Emission Strength'].default_value, b.inputs['Base Color'].default_value = (1.0, 0.60, 0.26, 1), 1.5, (0, 0, 0, 1)
    disc = ball((5, -140, 17.5), (18.0, 0.2, 18.0), s, g, 64)
    disc.visible_shadow = False
    # Tufts torn loose where they break through, and dragged after them
    k = 12  # few, and soon gone: more of them, or longer, and they look like animals sitting on the clouds
    tufts = [link(bpy.data.objects.new('tuft', loose[i % 4]), g) for i in range(k)]
    a0 = rng.uniform(0, math.tau, (k, 3))
    r0, s0, lag = rng.uniform(0.6, 3.6, k), rng.uniform(0.10, 0.42, k), rng.uniform(0, 1, k)

    def tear(t, at=None, burst=0.55):
        """`burst` is when they come through the top; before and long after, the tufts are gone."""
        for i, o in enumerate(tufts):
            q = t - burst - 0.25 * lag[i]
            if at is None or q < 0:
                o.scale = (0, 0, 0)
                continue
            up = 3.4 * (1 - math.exp(-1.7 * q)) - 0.9 * q * q
            o.location = (at[0] + r0[i] * math.cos(a0[i, 0]) * (1 + 0.6 * q), at[1] + 1.5 + r0[i] * math.sin(a0[i, 0]) * (1 + 0.6 * q) - 2.6 * (1 - math.exp(-q)), at[2] + up * (0.4 + 0.8 * lag[i]))
            o.scale = tuple(s0[i] * max(0.0, 1 - 0.85 * q) * np.array([2.0, 1.6, 1.6]))
            o.rotation_euler = tuple(a0[i] + q * np.array([1.2, 0.8, 1.5]))
    return g, tear


class Stage:
    def __init__(self):
        self.air = Air()
        old = set(bpy.data.objects)
        self.dragon = Dragon(self.air)
        self.rider = Rider(self.air, self.dragon)
        self.pair = bpy.data.collections.new('pair')
        for o in set(bpy.data.objects) - old:
            self.pair.objects.link(o)
        self.forest, self.drift = forest(self.air)
        self.sky, self.tear = sky(self.air)
        self.air.world()
        self.sun = lamp('SUN', 4, (1, 0.72, 0.42), size=0.06)
        self.fill = lamp('SUN', 0.6, (0.5, 0.7, 1.0), size=1.2)
        self.card = lamp('AREA', 0, (1, 0.90, 0.76), size=3.5)  # a white card carried beside the camera: trunks cannot shade it
        self.rim = lamp('SUN', 0, (1, 0.62, 0.28), size=0.05)
        self.where = None

    def light(self, place):
        if place == self.where:
            return
        self.where = place
        woods = place == 'forest'
        self.card.light_linking.receiver_collection = None if woods else self.pair  # it would bleach the cotton beside them
        self.card.data.energy = 0
        for g, on in ((self.forest, woods), (self.sky, not woods)):
            for c in g.children_recursive:
                c.hide_render = not on
        if woods:  # deep green dark, gold where the sun comes through
            self.air.set((0.010, 0.022, 0.022), (0.045, 0.105, 0.105), (0.10, 0.15, 0.13), (0.80, 0.40, 0.11), (0.22, 1, 0.42), 7, 0.030, 0.95, 22)

            self.air.strength.default_value = 1.9
            self.sun.data.energy, self.sun.data.color = 15.0, (1, 0.66, 0.30)
            self.fill.data.energy, self.fill.data.color = 3.4, (0.80, 0.84, 0.80)
        else:  # last light: ember at the horizon, ink above
            self.air.set((0.050, 0.045, 0.105), (0.30, 0.115, 0.105), (0.012, 0.030, 0.085), (0.95, 0.36, 0.09), (0.03, -1, 0.10), 18, 0.0105, 0.86, 38)
            self.air.strength.default_value = 1.0
            self.sun.data.energy, self.sun.data.color = 9.0, (1, 0.47, 0.20)
            self.fill.data.energy, self.fill.data.color = 1.9, (0.78, 0.66, 0.92)

    def bounce(self, loc, at, much):
        self.card.location, self.card.data.energy = loc, much
        aim(self.card, at)

    def shine(self, d, f, rim=(0, 0, -1), much=0.0):
        from mathutils import Vector
        self.rim.rotation_euler, self.rim.data.energy = Vector(rim).to_track_quat('-Z', 'Y').to_euler(), much
        self.sun.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler()
        self.fill.rotation_euler = Vector(f).to_track_quat('-Z', 'Y').to_euler()


def flying(t, **more):
    w = t * 6.0  # the pull down is quicker than the lift
    s = dict(beat=w - 0.35 * math.sin(w), flap=0.62, bend=0.0, arch=0.0, look=(0, 0, 0), jaw=0.0, shut=0.0, gaze=(0, 0), at=(0, 0, 0), turn=(0, 0, 0))
    s.update(more)
    return s


def blink(t, *at):
    return 1.0 if any(abs(t - a) < 0.09 for a in at) else 0.0


def shot_through(st, t):
    """Out of the dark between the trunks, straight at us, on edge to fit, a roar, and over our heads."""
    st.light('forest')
    y = track(t, (0, 7.5), (1.75, -5.0), (2.35, -7.0), (3.0, -20, 'in'))
    roll = track(t, (0, 0.0), (0.65, 0.62), (1.45, -0.66), (2.15, 0.08), (3, 0.0))
    x = track(t, (0, -1.6), (0.8, 1.2), (1.6, -1.0), (2.5, 0.1))
    z = track(t, (0, -0.2), (2.2, -0.35), (3.0, 1.7, 'in'))
    roar = track(t, (1.55, 0.1), (2.0, 1.0, 'back'), (3, 0.9))
    s = flying(t + 0.1, at=(x, y, z), turn=(track(t, (0, 0.05), (2.2, 0.06), (2.8, -0.12)), roll, -0.30 * roll), look=(0.10 * roll, -0.04 + 0.16 * roar, -0.45 * roll), jaw=roar, shut=blink(t, 0.7), cross=0.8,
               flap=track(t, (0, 0.80), (0.6, 0.45), (1.5, 0.55), (2.0, 0.85)), fold=0.30 * abs(roll) / 0.6, bend=-0.6 * roll, reach=(track(t, (1.7, 0), (2.3, 0.8)),) * 2, perk=-0.3)
    st.dragon.pose(t, s, int(t * 12))
    st.rider.pose(t, s, joy=track(t, (0, -0.3), (1.7, 0.2), (2.1, 1)), brow=0.6, wide=0.5, look=(-0.10, -0.5 * roll, 0), lean=(0.20, -0.45 * roll))
    st.drift(t, (x, y, z), s['beat'], (0.25, -13.4, -0.6))
    st.air.set((0.008, 0.020, 0.020), (0.035, 0.085, 0.080), (0.060, 0.120, 0.105), (0.78, 0.38, 0.10), (0.10, 1, 0.26), 8.0, 0.034, 0.96, 12)
    st.shine((-0.42, -0.62, -0.66), (0.3, 1, -0.25), (0.45, -0.85, -0.25), 6.0)
    st.sun.data.energy, st.fill.data.energy = 9.0, 0.8
    under = track(t, (2.15, 0), (2.60, 1))  # the lamp slides in low as they pass over, or the belly is a black screen
    st.bounce((lerp(2.4, 1.5, under), lerp(max(y - 8.0, -17.0), -13.0, under), lerp(3.0, 1.0, under)), (x, y - 1.5, z + 0.5), lerp(760, 420, under))
    shake = 0.05 * math.exp(-((t - 2.65) / 0.16) ** 2)  # the rush of it passing over
    return (0.25 + shake * math.sin(t * 90), -13.4, -0.55 + shake * math.cos(t * 77)), (x * 0.45, y, track(t, (0, 0.55), (2.2, 0.95), (3, 1.6))), 28, 6.0, max(3.0, y + 13.4 - 2.6)


def shot_faces(st, t):
    """Beside them: two hard beats, a trunk to dodge, a rider who swallows and then laughs, one eye rolling back to check."""
    st.light('forest')
    y = 8 - 10.5 * t
    dodge = track(t, (0.75, 0), (1.25, 1, 'back'), (1.75, 1), (2.25, 0))
    s = flying(t + 0.35, at=(0.55 * dodge, y, 0.10 - 0.25 * dodge), turn=(0.02, 0.10 * math.sin(t * 1.7) + 0.52 * dodge, -0.10 * dodge),
               look=(track(t, (0.0, 0.10), (0.7, 0.05), (1.9, 0.05), (2.35, 0.46, 'back'), (3.0, 0.46), (3.4, 0.25)), 0.02 - 0.05 * dodge, -0.30 * dodge),
               jaw=track(t, (0, 0.25), (0.8, 0.10), (1.2, 0.75), (1.8, 0.15), (2.3, 0.10), (2.6, 0.50)), gaze=(track(t, (2.05, 0), (2.25, 0.20), (3.1, 0.20), (3.3, 0)), 0),
               shut=max(blink(t, 0.55, 2.05), 0), cross=track(t, (0, 0.30), (0.8, 0.6), (1.9, 0.6), (2.3, 0.0)), flap=track(t, (0, 0.80), (0.9, 0.66), (1.3, 0.34), (1.9, 0.62)),
               bend=0.45 * dodge, fold=0.35 * dodge, reach=(0.5 * dodge, 0.2 * dodge), perk=track(t, (0.8, 0), (1.1, -0.35), (2.0, -0.1), (2.4, 0.35)))
    st.dragon.pose(t, s, int(t * 12) + 60)
    scare = track(t, (0.62, 0), (0.86, 1), (1.65, 1), (1.95, 0))
    st.rider.pose(t, s, joy=lerp(track(t, (0, 0.55), (1.9, 0.6), (2.15, 1.0)), -0.85, scare), spread=(0, 0.75 * track(t, (2.05, 0), (2.4, 1, 'back'))), brow=track(t, (0, 0.2), (0.7, 1.2), (1.7, 1.0), (2.2, 0.7)),
                  wide=scare, shut=max(blink(t, 0.4), track(t, (2.18, 0), (2.26, 1), (2.75, 1), (2.85, 0))), see=(track(t, (0.5, 0.6), (0.7, -0.6), (1.9, -0.6), (2.1, 0.7)), 0),
                  look=(-0.04 + 0.10 * scare, -0.30 * dodge, track(t, (0, 0.62), (0.6, 0.62), (0.80, 0.22), (1.85, 0.22), (2.15, 0.72))), lean=(0.22 * scare, -0.34 * dodge))
    st.drift(t + 3, (0, y, 0), s['beat'], (3.3, y - 6.5, 1.5))
    st.air.set((0.008, 0.020, 0.020), (0.030, 0.080, 0.078), (0.050, 0.115, 0.105), (0.62, 0.30, 0.075), (-0.78, 0.50, 0.34), 7.0, 0.036, 0.96, 9)  # gold haze behind them
    st.shine((-0.62, 0.50, -0.56), (-0.6, 0.8, -0.05), (0.80, -0.40, -0.42), 9.0)
    st.sun.data.energy, st.fill.data.energy = 11.0, 1.2
    st.bounce((3.4, y - 5.2, 1.6), (0, y - 1.0, 0.5), 210)
    near = track(t, (0, 0), (0.7, 0.16), (2.2, 1))
    late = 0.16 * math.sin(t * 5 - 1)  # the camera is flown too: it lags a little
    return (lerp(3.7, 3.1, near) - 0.10 * t, y - lerp(9.2, 6.1, near) + late, lerp(0.30, 1.95, near)), (lerp(0.15, 0.12, near) + 0.25 * dodge, y - lerp(1.0, 2.10, near), lerp(0.55, 1.10, near)), lerp(28, 38, near), 10.0, lerp(8.0, 4.9, near)


def shot_climb(st, t):
    """Up through the cotton with three hard pulls, tufts torn loose behind them, and the whole sky opens."""
    st.light('sky')
    z = track(t, (0, -9.5), (1.10, 0.2, 'out'), (2.8, 2.4))
    y = -2 - 4.0 * t
    pitch = track(t, (0, -0.95), (1.1, -0.66), (2.8, -0.06))
    s = flying(t * 1.12 + 0.2, at=(0.4 * math.sin(t), y, z), turn=(pitch, track(t, (0, -0.10), (1.4, 0.20), (2.8, -0.06)), 0.14), look=(track(t, (1.6, 0), (2.4, 0.35)), 0.35 * -pitch, 0),
               flap=track(t, (0, 0.92), (1.6, 0.85), (2.8, 0.55)), lean=0.15, jaw=track(t, (1.2, 0), (1.7, 0.5), (2.6, 0.2)), kick=track(t, (0, 0.5), (1.6, 0)))
    st.dragon.pose(t, s, int(t * 12) + 120)
    arms = track(t, (1.45, 0), (2.0, 1, 'back'))
    st.rider.pose(t, s, joy=lerp(0.1, 1, track(t, (1.0, 0), (1.5, 1))), spread=(arms, arms), look=(0.15 - 0.30 * arms, 0, track(t, (1.5, 0), (2.2, 0.75))), brow=0.8, wide=0.5, lean=(0.35 * (1 - arms), 0))
    st.tear(t, (0.3, -4.6, -5.0), 0.38)
    st.shine((-0.30, 0.86, -0.26), (0.2, -1, -0.5), (0.55, 0.70, -0.15), 3.0)
    st.sun.data.energy, st.fill.data.energy = 8.0, 2.0
    st.bounce((6.5, y + 4.0, z + 6.0), (0.2, y - 0.8, z + 0.8), 420)
    return (track(t, (0, 3.0), (2.8, 4.7)), 8.4 - 4.0 * t - track(t, (0, 0), (2.8, 1.6)), track(t, (0, -2.4), (2.8, 4.6))), (0.3, -3.0 - 4.0 * t, z + 0.55), 28, 13.0, 9.0


def shot_free(st, t):
    """Wide and quiet: they lean into a turn past us, arms out, and climb into the paper sun with the wings lit through."""
    st.light('sky')
    k = t / 3.8
    e = track(t, (0, 0), (3.8, 1))
    yaw = lerp(1.30, 0.04, e)
    at = (-4.2 + 4.75 * math.sin(e * 1.35) + 0.6 * k, -4.2 - 8.6 * k ** 1.25, track(t, (0, 2.1), (2.4, 3.5), (3.8, 4.35)))
    s = flying(t, beat=track(t, (0, 0.2), (3.8, 12.2)), at=at, turn=(track(t, (0, -0.08), (2.0, -0.10), (3.5, -0.80)), track(t, (0, 0.10), (1.5, 0.42), (3.4, 0.0)), yaw), look=(track(t, (0, 0.05), (1.0, 0.22), (2.2, 0.0)), 0.03, 0), shut=track(t, (0.9, 0), (1.05, 0.8), (1.7, 0.8), (1.9, 0)), cross=0.0, perk=0.3,
               flap=track(t, (0, 0.55), (1.7, 0.30), (3.8, 0.34)), jaw=0.18)
    st.dragon.pose(t, s, int(t * 12) + 180)
    arms = track(t, (0.35, 0), (1.05, 1, 'back'))
    st.rider.pose(t, s, joy=1, spread=(arms, arms), look=(0.12 - 0.35 * arms, 0, track(t, (0, 0.8), (1.6, 0.6), (2.6, 0))), brow=0.7, shut=track(t, (0.9, 0), (1.1, 1), (2.3, 1), (2.5, 0)), lean=(-0.12 * arms, 0))
    st.tear(t)
    st.shine((-0.12, 0.90, -0.26), (0.4, -1, -0.45), (-0.6, 0.6, -0.2), 2.5)
    st.sun.data.energy, st.fill.data.energy = 9.5, 2.0
    st.bounce((at[0] + 3.0, at[1] + 5.0, at[2] + 2.0), (at[0], at[1], at[2] + 0.6), 300)
    return (0.4, 4.6 - 0.8 * t, 3.3 + 0.3 * t), (lerp(at[0] * 0.75, 1.1, e), at[1] - 2, lerp(at[2] + 0.5, 5.3, e)), lerp(30, 27, e), 13.0, max(5.0, 4.6 - 0.8 * t - at[1])


SHOTS = [(n, a, b, f) for (n, f), a, b in zip((('through', shot_through), ('faces', shot_faces), ('climb', shot_climb), ('free', shot_free)), CUTS, CUTS[1:])]
