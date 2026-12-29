"""Bodies with muscle under a carved skin, for puppets that must look strong up close.

    body = Sculpt(parts, voxel=0.02, soft=0.10)      lumps of clay melted into one surface
    armor(body, spacing, ...)                        the surface breaks into raised, overlapping plates with real cracks
    body.weights                                     how much each named bone holds each point

A part is (bone, a, b, ra, rb): a limb from a to b, thick ra to rb. Give the muscles their own parts
(shoulder, chest, back, thigh, calf): that is the whole difference between an animal and a tube.
"""
import hashlib
import math
import os
import pickle
import tempfile

import bpy
import numpy as np

from kit import link


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def kept(*what):
    """A file for work that is slow and always the same: a second run opens it at once."""
    h = hashlib.sha1(b'2')
    for w in what:
        h.update(w.tobytes() if isinstance(w, np.ndarray) else repr(w).encode())
    return os.path.join(tempfile.gettempdir(), f'sculpt-{h.hexdigest()[:16]}.pkl')


def cone(p, a, b, ra, rb):
    """Distance from points to a limb that changes thickness."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    ab = b - a
    h = np.clip((p - a) @ ab / max(ab @ ab, 1e-9), 0, 1)
    return np.linalg.norm(p - a - h[:, None] * ab, axis=1) - (ra + (rb - ra) * h)


def both(parts):
    """Mirror to the other side: `leg+` gets a `leg-`, while `spine*` is one bone on both sides."""
    out = []
    for n, a, b, ra, rb in parts:
        both_sides = n[-1] == '*'
        n = n.rstrip('*')
        out.append((n, a, b, ra, rb))
        if both_sides or n[-1] == '+':
            m = np.array([-1, 1, 1])
            out.append((n if both_sides else n[:-1] + '-', tuple(np.array(a) * m), tuple(np.array(b) * m), ra, rb))
    return out


class Sculpt:
    def __init__(self, parts, voxel=0.02, soft=0.10, holes=(), hold=0.07):
        self.parts, self.soft, self.holes = both(parts), soft, holes
        path = kept(self.parts, voxel, soft, holes, hold)
        if os.path.exists(path):
            self.__dict__.update(pickle.load(open(path, 'rb')))
            return
        me = bpy.data.meshes.new('lump')
        v, f = [], []
        for _, a, b, ra, rb in self.parts:  # a rough blank: spheres along every part
            a, b = np.array(a, float), np.array(b, float)
            n = max(1, int(np.linalg.norm(b - a) / (0.35 * min(ra, rb)))) + 1
            for i in range(n):
                u = i / max(1, n - 1)
                c, r, k = a + (b - a) * u, ra + (rb - ra) * u, len(v)
                for q in range(9):
                    for j in range(14):
                        z, s = math.cos(math.pi * (q + 0.5) / 9), math.sin(math.pi * (q + 0.5) / 9)
                        v.append(tuple(c + r * 1.02 * np.array([s * math.cos(j / 14 * math.tau), s * math.sin(j / 14 * math.tau), z])))
                for q in range(8):
                    for j in range(14):
                        f.append((k + q * 14 + j, k + q * 14 + 14 + j, k + q * 14 + 14 + (j + 1) % 14, k + q * 14 + (j + 1) % 14))
                f += [tuple(k + j for j in range(14)), tuple(k + 126 - 1 - j for j in range(14))]
        me.from_pydata(v, [], f)
        o = link(bpy.data.objects.new('lump', me))
        r = o.modifiers.new('r', 'REMESH')
        r.mode, r.voxel_size, r.adaptivity = 'VOXEL', voxel, 0
        done = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        p = np.empty(len(done.vertices) * 3)
        done.vertices.foreach_get('co', p)
        p = p.reshape(-1, 3)
        self.faces = [tuple(q.vertices) for q in done.polygons]
        bpy.data.objects.remove(o)
        edges = np.empty(len(done.edges) * 2, int)
        done.edges.foreach_get('vertices', edges)
        self.edges = edges.reshape(-1, 2)
        for i in range(14):  # pull the blank onto the melted surface, evening out the net as it goes
            d, g = self.field(p)
            p = p - np.clip(d, -0.05, 0.05)[:, None] * g
            if i < 11:
                q = self.even(p)
                d, g = self.field(p)
                m = q - p
                p = p + 0.6 * (m - g * (m * g).sum(1, keepdims=True))
        self.p, self.n = p, self.field(p)[1]
        names = sorted({n for n, *_ in self.parts})
        near = np.stack([np.min([cone(p, *q[1:]) for q in self.parts if q[0] == n], 0) for n in names], 1)
        w = np.exp(-(near - near.min(1, keepdims=True)) / hold)
        w[w < 0.02] = 0
        self.weights = dict(zip(names, (w / w.sum(1, keepdims=True)).T))
        pickle.dump(self.__dict__, open(path, 'wb'))

    def even(self, p):
        s, k = np.zeros_like(p), np.zeros(len(p))
        for a, b in (self.edges.T, self.edges.T[::-1]):
            np.add.at(s, a, p[b])
            np.add.at(k, a, 1)
        return s / np.maximum(k, 1)[:, None]

    def dist(self, p):
        d = np.stack([cone(p, *q[1:]) for q in self.parts])
        m = d.min(0)
        d = m - self.soft * 0.5 * np.log(np.exp(-(d - m) / (self.soft * 0.5)).sum(0))
        for c, r in self.holes:  # eye sockets
            k = 0.04
            h = r - np.linalg.norm(p - np.array(c), axis=1)
            d = np.maximum(d, h) + np.maximum(k - np.abs(d - h), 0) ** 2 / (4 * k)
        return d

    def field(self, p):
        d, e = self.dist(p), 0.004
        g = np.stack([self.dist(p + e * a) - d for a in np.eye(3)], 1) / e
        return d, unit(g)


def armor(s, size, grain, high=0.030, tilt=0.10, seed=1, long=1.5, scale=0.55):
    """Break the surface into plates. `size(p)` is their width, `grain(p)` the way they lie (head to tail).

    Sets on the sculpt: p (raised), plate (number per point), crack (0 in the gap, 1 on the plate), uv, seeds."""
    rng = np.random.default_rng(seed)
    p, n = s.p, s.n
    w = size(p) * np.ones(len(p))
    g = grain(p)
    path = kept(p, w, g, high, tilt, seed, long, scale)
    if os.path.exists(path):
        s.__dict__.update(pickle.load(open(path, 'rb')))
        return s
    along = unit(g - n * (g * n).sum(1, keepdims=True))
    pts = []
    for i in rng.permutation(len(p)):  # darts: no two plates closer than their size
        if pts:
            d = p[pts] - p[i]
            a = d @ along[i]
            if (np.sqrt(np.maximum((d * d).sum(1) - a * a, 0) + (a / long) ** 2).min()) < w[i] * 0.80:
                continue
        pts.append(i)
    pts = np.array(pts)
    f1, f2, who = np.empty(len(p)), np.empty(len(p)), np.empty(len(p), int)
    for c in np.array_split(np.arange(len(p)), len(p) // 1500 + 1):
        d = p[c][:, None] - p[pts][None]
        a = (d * along[c][:, None]).sum(-1)
        r = np.sqrt(np.maximum((d * d).sum(-1) - a * a, 0) + (a / long) ** 2)
        q = np.argpartition(r, 1, 1)[:, :2]
        rr = np.take_along_axis(r, q, 1)
        o = np.argsort(rr, 1)
        q, rr = np.take_along_axis(q, o, 1), np.take_along_axis(rr, o, 1)
        who[c], f1[c], f2[c] = q[:, 0], rr[:, 0], rr[:, 1]
    k = np.clip((f2 - f1) / (0.24 * w), 0, 1)
    k = k * k * (3 - 2 * k)
    d = p - p[pts][who]
    al = along[pts][who]
    back = (d * al).sum(1)
    each = rng.uniform(0.7, 1.35, len(pts))[who]
    s.lift = k * (high * each * w / 0.17 + tilt * each * back) - 0.35 * high * (1 - k) * w / 0.17
    s.flat, s.p = p, p + n * s.lift[:, None]
    s.plate, s.crack, s.seeds = who, k, pts
    off = rng.uniform(0, 1, (len(pts), 2))
    fv = np.array([f[0] for f in s.faces])
    s.uv = []
    for f, h in zip(s.faces, who[fv]):  # each plate is its own chip of bark, laid along the body
        c, a, b = p[pts[h]], along[pts[h]], np.cross(along[pts[h]], n[pts[h]])
        for i in f:
            q = p[i] - c
            s.uv.append((q @ b * scale + off[h, 0], q @ a * scale + off[h, 1]))
    s.uv = np.array(s.uv)
    pickle.dump(s.__dict__, open(path, 'wb'))
    return s


def rigid(rest_a, rest_b, a, b, rest_up, up):
    """The turn and shift that carries one bone (a to b, with its up side) from rest to its pose."""
    def basis(a, b, u):
        y = unit(np.asarray(b, float) - a)
        x = unit(np.cross(y, u))
        return np.stack([x, y, np.cross(x, y)], 1)
    r = basis(a, b, up) @ basis(rest_a, rest_b, rest_up).T
    return r, np.asarray(a, float) - r @ np.asarray(rest_a, float)


def spin(axis, a):
    x, y, z = unit(np.asarray(axis, float))
    c, s = math.cos(a), math.sin(a)
    return np.array([[c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s], [y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s], [z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c)]])
