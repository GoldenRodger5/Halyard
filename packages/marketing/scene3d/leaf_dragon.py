"""A leaf-winged dragon and a small rider, as a stop-motion miniature. The sample of the `miniature` look.

    python render.py leaf_dragon OUT --width 720 --samples 24

Original on purpose: bark and leather, wings that are two dead leaves, a moss mane.
Forward is -y. Everything is a function of the moment, held twelve times a second.
"""
import math
import os

import bpy
import numpy as np

from felt import fuzz
from kit import Tube, aim, ball, empty, lerp, track
from knit_rider import Rider
from leaf_animal import HERE, Dragon, bark
from miniature import Air, Mesh, lamp, scatter, stuff, tile, unit, wool_cloud

FPS = 24  # the camera and the bodies move on every picture, the fingerprints on every second one

END = 13.0
CUTS = (0.0, 3.0, 6.4, 9.2, END)
UP = np.array([0, 0, 1.0])


# ── The sets ──────────────────────────────────────────────────────────────
def forest(air):
    """A corridor of paper-bark trunks 90 long. The dragon flies down it towards -y."""
    A, rng = air.on, np.random.default_rng(12)
    g = empty('forest')
    trunk = A(bark('trunk', (0.80, 0.72, 0.62), 'bark_brown_02', painted=False, bump=1.0))
    twig = A(stuff('twig', (0.10, 0.065, 0.045), 0.9, (9, 1.0), 0.55, stretch=(1, 1, 0.16)))
    n, ring = 170, 28
    v, f, uv = [], [], []
    for i in range(n):
        near = i < 40
        sg = (-1, 1)[i % 2]
        x = sg * (rng.uniform(5.2, 9) if near else rng.uniform(10, 38))
        y = -70 + 104 * ((i * 0.618) % 1)
        r0, lean = rng.uniform(0.42, 0.95), rng.normal(0, 0.06, 2)
        a0 = len(v)
        for k in range(17):
            z = -13 + 30 * k / 16
            r = r0 * (1.0 + 1.3 * math.exp(-(z + 13) / 1.8) - 0.018 * (z + 13))
            wob = 0.30 * np.array([math.sin(z * 0.35 + i), math.cos(z * 0.29 + 2 * i)])
            for j in range(ring):
                a = j / ring * math.tau
                rr = r * (1 + 0.13 * math.sin(a * 3 + i + z * 0.15) + 0.05 * math.sin(a * 7 + z * 0.4) + (0.30 * math.exp(-(z + 13) / 2.2)) * math.sin(a * 5 + i))
                uv.append((1 - abs(j / ring * 2 - 1) + i * 0.37, z / 5.5 + i * 0.21))
                v.append((x + lean[0] * z + wob[0] + rr * math.cos(a), y + lean[1] * z + wob[1] + rr * math.sin(a), z))
        for k in range(16):
            for j in range(ring):
                b = a0 + k * ring
                f.append((b + j, b + (j + 1) % ring, b + ring + (j + 1) % ring, b + ring + j))
        for b in range(5 if i < 70 else 0):  # branches
            z, a = rng.uniform(-3, 12), rng.uniform(0, math.tau)
            p = np.array([x + lean[0] * z, y + lean[1] * z, z])
            d = np.array([sg * abs(math.cos(a)) if near else math.cos(a), math.sin(a), rng.uniform(0.1, 0.6)])
            ln = rng.uniform(1.5, 3.6)
            Tube(4, 0.13, twig, g, [1.3, 0.8, 0.5, 0.15]).set([tuple(p), tuple(p + d * ln * 0.4 + (0, 0, 0.2)), tuple(p + d * ln * 0.75 + rng.normal(0, 0.25, 3)), tuple(p + d * ln + rng.normal(0, 0.3, 3))])
    Mesh('trunks', f, len(v), trunk, uv=np.array(uv), parent=g).set(v)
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
    m = 15000
    where = np.stack([rng.normal(0, 9.0, m), rng.uniform(-72, 34, m), np.where(rng.random(m) < 0.60, rng.normal(9.4, 2.2, m), -8.8 + rng.exponential(0.35, m))], 1)
    keep = (np.abs(where[:, 0]) > 2.0) | (where[:, 2] > 6.6) | (where[:, 2] < -6)
    where[(where[:, 2] > 0) & (where[:, 2] < 6), 2] += 5
    where = where[keep]
    m = len(where)
    a, b = unit(rng.normal(size=(m, 3))), unit(rng.normal(size=(m, 3)))
    along = unit(np.cross(a, b))
    ac = np.cross(along, a)
    wide = rng.uniform(0.45, 0.85, m)
    leaves('canopy', where, ac, along, a, np.stack([wide, wide], 1))
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=60, y_subdivisions=120, size=1, location=(0, -20, -9.2))
    o = bpy.context.object
    o.scale, o.parent = (44, 120, 1), g
    tx = bpy.data.textures.new('g', 'CLOUDS')
    tx.noise_scale = 3
    d = o.modifiers.new('g', 'DISPLACE')
    d.texture, d.strength, d.texture_coords = tx, 1.6, 'GLOBAL'
    co = np.empty(len(o.data.loops) * 2, np.float32)
    o.data.uv_layers[0].data.foreach_get('uv', co)
    o.data.uv_layers[0].name = 'uv'
    o.data.uv_layers[0].data.foreach_set('uv', (co.reshape(-1, 2) * (11, 30)).ravel())
    floor = A(bark('floor', (0.75, 0.62, 0.50), 'leaves_forest_ground', painted=False, bump=0))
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


def sky(air):
    """Above the clouds: pulled wool to the horizon, card mountains, a paper sun."""
    A, rng = air.on, np.random.default_rng(5)
    g = empty('sky')
    w = A(stuff('cloudwool', (0.93, 0.88, 0.84), 1.0, (3.2, 1.0), 0.10, sheen=0.7))
    parts = []
    for i in range(46):
        near = i < 22
        x = rng.uniform(-13, 13) if near else rng.uniform(-60, 60)
        y = rng.uniform(-34, 26) if near else rng.uniform(-105, -34)
        k = rng.uniform(2.0, 3.6) if near else rng.uniform(5, 9)
        parts += [fuzz(o, 1500, 0.30, i) if near else o for o in wool_cloud(rng, (x, y, -6.2 + rng.uniform(-0.7, 0.4)), (k * 1.6, k * 1.3, k * 0.62), w, 6 if near else 5)]
    for o in parts:
        o.parent = g
    rock = A(stuff('rock', (0.13, 0.15, 0.20), 0.95, (1.2, 1.0), 0.45))
    snow = A(stuff('snow', (0.80, 0.74, 0.74), 0.95, (2, 0.6), 0.15))
    for i, (x, y, r, h) in enumerate([(-27, -72, 11, 25), (24, -86, 14, 33), (-6, -112, 17, 27), (46, -98, 15, 26), (-52, -96, 17, 31), (13, -60, 5, 11)]):
        for m, k0, k1 in ((rock, 0, 1), (snow, 0.62, 1.012)):
            v, f, ring, rows = [], [], 40, 26
            for q in range(rows + 1):
                u = k0 + (k1 - k0) * q / rows
                for j in range(ring):
                    a = j / ring * math.tau
                    ridge = 1 + 0.22 * math.sin(a * 4 + i) + 0.12 * math.sin(a * 9 + 2 * i + u * 7) + 0.07 * math.sin(a * 17 + u * 19)
                    jag = 0.03 if m is snow and q else 0
                    rr = r * max(0.0, 1.012 - u) ** 1.12 * ridge * (1 + jag) + (0.05 if m is snow else 0)
                    zz = u if not (m is snow and q == 0) else u + 0.07 * math.sin(a * 5 + i) + 0.05 * math.sin(a * 11)
                    v.append((x + rr * math.cos(a), y + rr * math.sin(a), -9 + h * zz))
            for q in range(rows):
                for j in range(ring):
                    f.append((q * ring + j, q * ring + (j + 1) % ring, (q + 1) * ring + (j + 1) % ring, (q + 1) * ring + j))
            Mesh('peak', f, len(v), m, parent=g, smooth=False).set(v)
    # The sun: a disc of glowing paper
    s = bpy.data.materials.new('sun')
    s.use_nodes = True
    s.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1.0, 0.63, 0.30, 1)
    s.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 2.6
    s.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0, 0, 0, 1)
    disc = ball((4, -128, 14.5), (11.5, 0.2, 11.5), s, g, 64)
    disc.visible_shadow = False
    return g


class Stage:
    def __init__(self):
        self.air = Air()
        self.dragon = Dragon(self.air)
        self.rider = Rider(self.air, self.dragon)
        self.forest, self.drift = forest(self.air)
        self.sky = sky(self.air)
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
            self.fill.data.energy, self.fill.data.color = 1.9, (0.50, 0.62, 1.0)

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
    """Out of the dark between the trunks, straight at us, tilting on edge to fit, and past."""
    st.light('forest')
    y = track(t, (0, 16), (2.0, -4.5), (3.0, -17, 'in'))
    roll = track(t, (0, 0.0), (0.7, 0.55), (1.45, -0.62), (2.2, 0.10), (3, 0.2))
    x = track(t, (0, -1.4), (0.8, 1.0), (1.6, -0.9), (2.5, 0.2))
    s = flying(t, at=(x, y, 0.4 + 0.25 * math.sin(t * 6)), turn=(track(t, (0, 0.10), (2, -0.02), (3, -0.35)), roll, -0.35 * roll), look=(0.10 * roll, -0.10, -0.45 * roll), jaw=track(t, (1.8, 0), (2.2, 0.8), (3, 1)), shut=blink(t, 0.9), flap=0.58, bend=-0.5 * roll)
    st.dragon.pose(t, s, int(t * 12))
    st.rider.pose(t, s, track(t, (1.7, 0.25), (2.1, 1)), look=(-0.10, -0.4 * roll, 0))
    st.drift(t)
    st.shine((-0.35, -0.80, -0.55), (0.3, 1, -0.25))
    st.sun.data.energy, st.fill.data.energy = 13.0, 7.5  # against the light, so the faces need a card
    return (0.25, -13.4, -0.35), (x * 0.45, y, 0.75 + 0.02 * t), 35, 5.0, max(3.0, y + 13.4 - 2.6)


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
    return (lerp(3.7, 3.1, near) - 0.10 * t, y - lerp(9.2, 6.1, near) + late, lerp(0.30, 1.95, near)), (lerp(0.15, 0.12, near) + 0.25 * dodge, y - lerp(1.0, 2.10, near), lerp(0.55, 1.10, near)), lerp(28, 38, near), 7.0, lerp(8.0, 4.9, near)


def shot_climb(st, t):
    """Behind and below as they burst up through the wool."""
    st.light('sky')
    z = track(t, (0, -7.5), (1.15, 0.6, 'out'), (2.8, 2.6))
    pitch = track(t, (0, -0.95), (1.2, -0.62), (2.8, -0.10))
    s = flying(t * 1.12 + 0.2, at=(0.4 * math.sin(t), -2 - 4.0 * t, z), turn=(pitch, 0.16 * math.sin(t * 2.2), 0), look=(0, 0.3 * -pitch, 0), flap=0.78, lean=0.15)
    st.dragon.pose(t, s, int(t * 12) + 120)
    st.rider.pose(t, s, 1, [track(t, (1.5, 0), (2.3, 1, 'back'))] * 2, (0.2, 0, 0))
    st.shine((-0.25, 0.85, -0.30), (0.2, -1, -0.5))
    return (track(t, (0, 2.6), (2.8, 3.6)), 7.6 - 4.0 * t, track(t, (0, -1.6), (2.8, 3.6))), (0.2, -4 - 4.0 * t, z + 0.3), 30, 7.0, 9.0


def shot_free(st, t):
    """Wide and quiet: across the paper sun, arms out."""
    st.light('sky')
    k = t / 3.8
    yaw = lerp(1.25, 0.80, k)
    s = flying(t, beat=track(t, (0, 0.4), (3.8, 12)), at=(lerp(-3.3, 2.3, k), lerp(-11.0, -15.0, k), track(t, (0, 2.6), (3.8, 5.2))), turn=(-0.10, track(t, (0, 0.05), (1.8, 0.30), (3.8, 0.16)), yaw), look=(0.10, 0.05, 0), flap=track(t, (0, 0.55), (1.7, 0.24), (3.8, 0.30)))
    st.dragon.pose(t, s, int(t * 12) + 180)
    st.rider.pose(t, s, 1, [track(t, (0.2, 0), (0.9, 1, 'back'))] * 2, (0.25, 0, 0))
    st.shine((-0.10, 0.90, -0.30), (0.4, -1, -0.45))
    return (0.6, 3.4 - 0.9 * t, 3.6 + 0.3 * t), (1.2, -40, 6.2), 25, 9.0, 15.0 + 1.6 * t


SHOTS = [(n, a, b, f) for (n, f), a, b in zip((('through', shot_through), ('faces', shot_faces), ('climb', shot_climb), ('free', shot_free)), CUTS, CUTS[1:])]
