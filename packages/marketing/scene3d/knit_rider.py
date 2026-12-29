"""A small knitted rider: every stitch is a stitch, the face is a felt ball with bead eyes.

Few features, moved well: brows, lids, eyes, mouth and the tilt of the head carry every feeling.
The body is a passenger. It is squeezed when the dragon rises, floats when it drops, and grips.
"""
import math

import bpy
import numpy as np

from felt import fuzz, lump, wool
from kit import Tube, ball, empty, lerp
from miniature import Mesh, scatter, stuff
from sculpt import unit


def bead_mesh(rows=5, ring=7):
    """One half of a V stitch: a fat grain, longer than wide. Runs along +y like a tile."""
    p, f = [], []
    for i in range(rows + 1):
        a = math.pi * i / rows
        for j in range(ring):
            b = j / ring * math.tau
            p.append((0.5 * math.sin(a) * math.cos(b), 0.5 - 0.5 * math.cos(a), 0.5 * math.sin(a) * math.sin(b)))
    for i in range(rows):
        for j in range(ring):
            f.append((i * ring + j, i * ring + (j + 1) % ring, (i + 1) * ring + (j + 1) % ring, (i + 1) * ring + j))
    return np.array(p), np.array(f)


GRAIN, GF = bead_mesh()


class Knit:
    """Rows of V stitches over any surface. `at(u, v)` gives points for u along and v round, both 0 to 1."""

    def __init__(self, rows, across, m, parent, colour, stripe=None, seed=0):
        rng = np.random.default_rng(seed)
        r, c, h = np.meshgrid(np.arange(rows), np.arange(across), (-1, 1), indexing='ij')
        self.u, self.v, self.h = (r.ravel() + 0.5) / rows, (c.ravel() + 0.5 + 0.22 * h.ravel()) / across, h.ravel()
        self.rows, self.across = rows, across
        n = len(self.u)
        col = np.tile(np.array(colour, float), (n, 1))
        if stripe:
            col[np.isin(r.ravel(), stripe[1])] = stripe[0]
        col *= rng.uniform(0.80, 1.15, (n, 1))
        self.wob = rng.normal(0, 0.05, n)
        _, f = scatter(GRAIN, GF, np.zeros((n, 3)), *(np.zeros((n, 3)),) * 3, np.ones((n, 2)))
        self.mesh = Mesh('knit', f, n * len(GRAIN), m, np.repeat(col, len(GRAIN), 0), parent=parent)

    def set(self, at):
        e = 1e-3
        p = at(self.u, self.v)
        du, dv = (at(self.u + e, self.v) - p) / e, (at(self.u, self.v + e) - p) / e
        lu, lv = np.linalg.norm(du, axis=1) / self.rows, np.linalg.norm(dv, axis=1) / self.across
        du, dv = unit(du), unit(dv)
        along = unit(du + dv * (0.42 * self.h + self.wob)[:, None])
        n = unit(np.cross(dv, du))
        ac = np.cross(along, n)
        size = np.stack([lv * 0.66, lu * 1.55], 1)
        k = len(GRAIN)
        w = np.minimum(lv, lu * 1.2) * 0.66
        pts = (p - along * (lu * 0.75)[:, None])[:, None] + GRAIN[None, :, :1] * ac[:, None] * size[:, None, :1] + GRAIN[None, :, 1:2] * along[:, None] * size[:, None, 1:] + GRAIN[None, :, 2:] * n[:, None] * w[:, None, None]
        self.mesh.set(pts.reshape(len(p) * k, 3))
        return self


def dome(c, r, top, low):
    """A ball's surface from low (0) to top (1), as angles from the bottom pole."""
    c, r = np.array(c), np.array(r)

    def at(u, v):
        a, b = lerp(low, top, u), v * math.tau
        return c + r * np.stack([np.sin(a) * np.sin(b), np.sin(a) * np.cos(b), -np.cos(a)], 1)
    return at


def sleeve(pts, ra, rb):
    """A tube through three points."""
    a, m, b = [np.array(p, float) for p in pts]

    def at(u, v):
        u = np.asarray(u)[:, None]
        c = (1 - u) ** 2 * a + 2 * u * (1 - u) * (2 * m - (a + b) / 2) + u ** 2 * b
        d = unit(2 * (1 - u) * (2 * m - (a + b) / 2 - a) + 2 * u * (b - 2 * m + (a + b) / 2))
        s = unit(np.cross(d, np.array([0.13, 0.31, 0.94])))
        t = np.cross(d, s)
        w = np.asarray(v)[:, None] * math.tau
        return c + (ra + (rb - ra) * u) * (np.sin(w) * s + np.cos(w) * t)
    return at


class Rider:
    def __init__(self, air, dragon):
        A, self.d = air.on, dragon
        g = self.g = empty('rider', dragon.g)
        yarn = A(stuff('yarn', (1, 1, 1), 0.95, (120, 0.8), 0.15, sheen=0.30, paint=True))
        wool_ = lambda n, c, k=1.6: A(wool(n, c, k))  # noqa: E731
        skin = A(stuff('felt', (0.80, 0.43, 0.27), 0.85, (55, 0.35), 0.08, sheen=0.35))
        dark, thread = A(stuff('bead', (0.004, 0.003, 0.003), 0.05, (5, 0), coat=1.0)), A(stuff('thread', (0.10, 0.035, 0.016), 0.8, (60, 0.6), 0.4))
        blush, boot = A(stuff('blush', (0.86, 0.24, 0.17), 0.95, (55, 0.3), sheen=0.3)), A(stuff('boot', (0.12, 0.050, 0.024), 0.45, (26, 0.6), 0.3, coat=0.2))
        blue, gold, red = (0.055, 0.15, 0.33), (0.86, 0.43, 0.035), (0.60, 0.020, 0.022)
        ball((0, 0, 0.28), (0.225, 0.190, 0.33), wool_('under', (0.03, 0.08, 0.18)), g)
        Knit(17, 28, yarn, g, blue, ((0.80, 0.70, 0.50), (4, 5, 9, 10)), 1).set(dome((0, 0, 0.28), (0.245, 0.205, 0.345), 2.85, 0.35))
        # head
        h = self.head = empty('rhead', g, (0, -0.02, 0.80))
        lump(ball((0, 0, 0), (0.262, 0.250, 0.245), skin, h), 0.03, 0.006)
        ball((0, -0.262, -0.030), (0.030, 0.026, 0.026), blush, h)
        self.eyes, self.lids, self.brows = [], [], []
        white = A(stuff('glint', (1, 1, 1), 0.3, (5, 0), glow=1.2))
        for s in (-1, 1):
            e = empty('reye', h, (s * 0.098, -0.222, 0.022))
            ball((0, 0, 0), (0.039, 0.024, 0.047), dark, e)
            ball((-0.012, -0.022, 0.018), (0.009, 0.005, 0.010), white, e, 12)
            self.eyes.append((e, s))
            self.lids.append((Tube(5, 0.0095, thread, h, [0.5, 1, 1.1, 1, 0.5]), s))
            self.brows.append((Tube(4, 0.0125, thread, h, [0.5, 1.1, 1.1, 0.5]), s))
            ball((s * 0.170, -0.172, -0.070), (0.044, 0.018, 0.030), blush, h)
            ball((s * 0.258, 0.01, -0.02), (0.030, 0.042, 0.052), skin, h)
        self.gap = Mesh('mouth', [(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1) for i in range(14)], 30, A(stuff('mouth', (0.11, 0.006, 0.010), 0.7, (9, 0))), parent=h)
        self.tongue = Mesh('tongue', [(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1) for i in range(14)], 30, A(stuff('rtongue', (0.62, 0.10, 0.09), 0.7, (9, 0))), parent=h)
        self.lip = Tube(7, 0.0060, A(stuff('lip', (0.30, 0.055, 0.035), 0.8, (55, 0.3))), h, [0.7, 1, 1, 1, 1, 1, 0.7])
        # hair, hat
        rng = np.random.default_rng(8)
        self.hair = []
        for i in range(46):
            a = -2.75 + 5.5 * i / 45
            self.hair.append((Tube(3, 0.017, thread, h, [1, 0.9, 0.25]), np.array([0.262 * math.sin(a), 0.255 * math.cos(a), 0.045]), rng.uniform(0.10, 0.22), rng.uniform(0, 6)))
        cap = dome((0, 0.045, 0.110), (0.290, 0.283, 0.345), 3.05, 1.50)
        ball((0, 0.048, 0.110), (0.270, 0.262, 0.318), wool_('capunder', (0.45, 0.21, 0.02)), h)
        Knit(15, 34, yarn, h, gold, None, 2).set(cap)
        fold = dome((0, 0.030, 0.135), (0.312, 0.302, 0.095), 2.30, 0.80)

        def brim(u, v):
            p = fold(u, v)
            return p + np.stack([0 * v, 0 * v, -0.035 * np.cos(np.asarray(v) * math.tau)], 1)
        Knit(5, 40, yarn, h, (0.95, 0.52, 0.06), None, 9).set(brim)
        self.bobble = fuzz(ball((0, 0, 0), 0.080, wool_('bobble', (0.90, 0.84, 0.70), 2), h), 2600, 0.060)
        # arms, mittens, legs
        mitt = wool_('mitten', (0.55, 0.03, 0.03), 2)
        self.arms = [(Knit(11, 12, yarn, g, blue, ((0.80, 0.70, 0.50), (8, 9)), 3 + i), Tube(3, 0.062, bpy.data.materials['under'], g), fuzz(ball((0, 0, 0), (0.078, 0.090, 0.070), mitt, g), 420, 0.022)) for i in (0, 1)]
        self.legs = [(Tube(3, 0.102, wool_('trousers', (0.10, 0.075, 0.055), 2), g, [1.1, 1, 0.8]), ball((0, 0, 0), (0.085, 0.14, 0.085), boot, g)) for _ in (0, 1)]
        self.rein = [Tube(4, 0.014, boot, g) for _ in (0, 1)]
        # scarf: a wrap and two flying ends
        self.wrap = Knit(6, 26, yarn, g, red, None, 6)
        q = 30
        self.sn = q
        self.tails = [Knit(q, 5, yarn, g, red, ((0.86, 0.72, 0.45), (q - 3, q - 4, q - 7)), 7 + i) for i in (0, 1)]
        self.fringe = [[Tube(3, 0.009, bpy.data.materials['mitten'], g, [1, 0.9, 0.5]) for _ in range(6)] for _ in (0, 1)]
        ball((0, 0.02, -0.06), (0.36, 0.40, 0.11), wool_('blanket', (0.50, 0.30, 0.09), 1.4), g)

    def face(self, x, z, out=0.0):
        return -0.250 * np.sqrt(np.maximum(0.05, 1 - (x / 0.262) ** 2 - (z / 0.245) ** 2)) - 0.009 - out

    def pose(self, t, s, joy=0.5, spread=(0, 0), look=(0, 0, 0), brow=0.0, wide=0.0, shut=0.0, see=(0, 0), lean=(0, 0), squash=0.0):
        """`joy` -1 worried to 1 laughing, `brow` up or down, `wide` eyes, `spread` each arm out, `lean` forward and sideways."""
        c, tan, side, up = [v[0] for v in self.d.frame(np.array([0.215]), s)]
        b, k = s['beat'], s['flap'] / 0.62
        press = 0.055 * k * math.sin(b + 2.5 - 1.0) + squash  # arrives after the dragon's own rise
        self.g.location = c + up * (0.42 - 0.35 * press)
        self.g.rotation_euler = (math.atan2(-tan[2], tan[1]) * -0.6 - 0.10 + lean[0] + 0.10 * k * math.sin(b + 1.2), lean[1], 0)
        self.g.scale = (1.10 * (1 + press * 0.5), 1.10 * (1 + press * 0.5), 1.10 * (1 - press))
        nod = 0.10 * k * math.sin(b + 0.6)
        self.head.location = (0.02 * lean[1], -0.02, 0.80)
        self.head.rotation_euler = (look[0] + nod, look[1], look[2])
        for e, sg in self.eyes:
            x, z = sg * 0.098 + 0.016 * see[0], 0.004 + 0.014 * see[1]
            e.location = (x, self.face(np.array(x), np.array(z)) + 0.012, z)
            e.scale = (1 + 0.16 * wide, 1, max(0.05, (1 + 0.24 * wide) * (1 - shut)))
            e.rotation_euler = (0, 0, sg * 0.36)
        for lid, sg in self.lids:  # a happy arc when shut, hidden under the bead when open
            q = np.linspace(-1, 1, 5)
            x = sg * 0.098 + q * 0.044
            z = 0.000 + 0.020 * (1 - q ** 2) * (1 if joy > 0 else -0.6) if shut > 0.6 else 0.004 + 0.052 * (1 + 0.24 * wide) * np.sqrt(np.maximum(0, 1 - 0.8 * q ** 2)) * (1 - 0.5 * shut)
            lid.set([tuple(v) for v in np.stack([x, self.face(x, z, 0.002), z + 0 * x], 1)])
        for br, sg in self.brows:
            q = np.linspace(0, 1, 4)
            x = sg * lerp(0.050, 0.150, q)
            z = 0.078 + 0.024 * brow + 0.012 * np.sin(math.pi * q) + (0.028 * (1 - 2 * q) * max(0.0, -joy) - 0.004 * q)
            br.set([tuple(v) for v in np.stack([x, self.face(x, z, 0.004), z], 1)])
        q = np.linspace(-1, 1, 15)
        happy, op = max(joy, 0.0), max(0.0, joy - 0.35) / 0.65 + 0.55 * max(0.0, -joy - 0.4)
        w = 0.040 + 0.036 * happy
        top = -0.098 + (0.026 * happy - 0.020 * max(0.0, -joy)) * q ** 2 - 0.004 * happy
        low = top - 0.078 * op * np.sqrt(np.maximum(0, 1 - q ** 2))
        x = q * w
        for m, z0, z1, out in ((self.gap, top, low, 0.002), (self.tongue, np.minimum(top, low + 0.030 * op * np.sqrt(np.maximum(0, 1 - (q / 0.75) ** 2))), low + 0.003 * op, 0.005)):
            m.set(np.stack([np.stack([x, self.face(x, z0, out), z0], 1), np.stack([x, self.face(x, z1, out), z1], 1)], 1).reshape(-1, 3))
        i = np.linspace(0, 14, 7).astype(int)
        self.lip.set([tuple(v) for v in np.stack([x[i], self.face(x[i], top[i], 0.004), top[i]], 1)])
        wind = 1.0
        for tube, p, ln, ph in self.hair:
            f = 0.03 * math.sin(t * 17 + ph)
            tube.set([tuple(p), tuple(p + np.array([p[0] * 0.18, 0.03, -ln * 0.35])), tuple(p + np.array([p[0] * 0.22 + f, 0.05 + ln * 0.55 * wind, -ln * 0.60 + f]))])
        self.bobble.location = (0.03 * math.sin(t * 9), 0.06 + 0.03 * math.sin(b - 0.5) * k, 0.490 - 0.03 * k * math.sin(b + 1.0))
        for i, (knit, core, hand) in enumerate(self.arms):
            sg = -1 if i == 0 else 1
            hold, far = np.array([sg * 0.15, -0.44, 0.13 + 0.3 * press]), np.array([sg * 0.66, -0.10, 0.92 + 0.05 * math.sin(t * 11 + i)])
            to = hold + (far - hold) * spread[i]
            root = np.array([sg * 0.185, -0.02, 0.47])
            mid = (root + to) / 2 + np.array([sg * 0.13 * (1 - spread[i]), 0.05, -0.10 + 0.06 * spread[i]])
            knit.set(sleeve((root, mid, to), 0.085, 0.066))
            core.set([tuple(root), tuple(mid), tuple(to)])
            hand.location = tuple(to + unit(to - mid) * 0.045)
            self.rein[i].set([tuple(hold), (sg * 0.16, -0.55, 0.06), (sg * 0.20, -0.72, -0.05), (sg * 0.24, -0.95, -0.22)])
        for i, (leg, boot) in enumerate(self.legs):
            sg = -1 if i == 0 else 1
            kick = 0.05 * k * math.sin(b - 0.4)
            leg.set([(sg * 0.12, -0.02, 0.06), (sg * 0.42, -0.24, -0.02), (sg * 0.50, -0.06 + kick, -0.34)])
            boot.location, boot.rotation_euler = (sg * 0.51, -0.11 + kick, -0.42), (0.35, 0, 0)
        self.wrap.set(lambda u, v: np.stack([(0.150 + 0.055 * np.sin(math.pi * u)) * np.sin(v * math.tau), 0.0 + (0.145 + 0.055 * np.sin(math.pi * u)) * np.cos(v * math.tau), 0.535 + 0.135 * u], 1))
        for j, knit in enumerate(self.tails):
            ln = 1.45 - 0.45 * j

            def band(u, v, ln=ln, j=j):  # a whip: small near the neck, late and wide at the end
                a = np.asarray(u)
                x = 0.09 * (2 * j - 1) + (0.24 * np.sin(t * 9 - a * 6.5 + j * 1.7) + 0.06 * np.sin(t * 19 - a * 13)) * a - lean[1] * 0.3 * a
                y = 0.13 + ln * a * (1 - 0.06 * k * math.sin(b))
                z = 0.60 + (0.17 * np.sin(t * 9 - a * 7 + j + 1) + 0.12 * k * np.sin(b - 2 - 2.2 * a)) * a - 0.05 * a
                tw = 0.35 * j + (0.9 * np.sin(t * 8 - a * 5 + j)) * a
                o = (np.asarray(v) - 0.5) * 0.17
                return np.stack([x + np.cos(tw) * o, y, z + np.sin(tw) * o], 1)
            knit.set(band)
            for q, tb in enumerate(self.fringe[j]):
                v = (q + 0.5) / 6
                e0, e1 = band(np.array([1.0, 1.05]), np.array([v, v]))
                tb.set([tuple(e0), tuple(e1), tuple(e1 + unit(e1 - e0) * 0.03 + np.array([0.012 * math.sin(t * 15 + q), 0, -0.02]))])
