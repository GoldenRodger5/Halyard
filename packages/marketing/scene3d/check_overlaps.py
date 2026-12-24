"""Find things standing inside other things, before a render shows it.

    python check_overlaps.py star_02 [--every 0.5] [--depth 0.06]

Poses the film at each time without drawing it, and counts how much of each
object is inside another. Touching is fine: feet press into a floor and a hand
closes on a prop. Anything reported wants a look at that second, not a blind fix.
Give a prop a name (`kit.empty('kettle')`, or `o.name = 'kettle'`) to read it in the report.
"""
import argparse
import importlib
import os
import sys

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))


def groups(deps):
    """What is on stage now: each character or prop as one thing, with its solid parts."""
    out = {}
    for o in bpy.context.scene.objects:
        if o.type not in ('MESH', 'CURVE') or o.hide_render:
            continue
        top = o
        while top.parent:
            top = top.parent
        e = o.evaluated_get(deps)
        me = e.to_mesh()
        if me and len(me.polygons):
            co = np.empty(len(me.vertices) * 3, np.float32)
            me.vertices.foreach_get('co', co)
            m = np.array(e.matrix_world)
            co = co.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]
            out.setdefault(top.name, []).append((co, [tuple(p.vertices) for p in me.polygons]))
        e.to_mesh_clear()
    return out


def inside(points, solids):
    """How many points are behind the nearest surface of any one solid part."""
    hit = np.zeros(len(points), bool)
    for co, faces in solids:
        lo, hi = co.min(0), co.max(0)
        near = np.where(((points > lo) & (points < hi)).all(1) & ~hit)[0]
        if not len(near):
            continue
        tree = BVHTree.FromPolygons([tuple(v) for v in co], faces)
        for i in near:
            p = Vector(points[i])
            # Odd crossings in two directions means shut in, and an open sheet never does that twice.
            n = 0
            for way in (Vector((0.31, 0.17, 0.94)), Vector((-0.45, 0.80, -0.40))):
                at, k = p.copy(), 0
                while k < 20:
                    loc = tree.ray_cast(at, way)[0]
                    if loc is None:
                        break
                    at, k = loc + way * 1e-4, k + 1
                n += k % 2
            hit[i] = n == 2
    return hit.mean()


def on_camera(pts, view):
    """The share of a thing's points that land in the frame."""
    loc, target, lens = view[0], view[1], view[2]
    look = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_matrix()
    p = (pts - np.array(loc)) @ np.array(look)
    ahead = np.maximum(-p[:, 2], 1e-6)
    half = 18 / lens  # the sensor is 36 high, and the frame is 9 to 16
    return ((p[:, 2] < 0) & (abs(p[:, 0]) < ahead * half * 9 / 16) & (abs(p[:, 1]) < ahead * half * 1.1)).mean()


def kind(name):
    return name.split('.')[0]


def main():
    a = argparse.ArgumentParser()
    a.add_argument('episode')
    a.add_argument('--every', type=float, default=0.5)
    a.add_argument('--depth', type=float, default=0.06, help='share of a thing that may be inside another')
    o = a.parse_args()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ep = importlib.import_module(o.episode)
    stage = ep.Stage()
    # Only named groups are checked: scenery is built overlapping on purpose.
    rng = np.random.default_rng(1)
    found = {}
    for name, start, end, shot in ep.SHOTS:
        for t in np.arange(0.1, max(0.11, end - start), o.every):
            view = shot(stage, float(t))
            bpy.context.view_layer.update()
            now = groups(bpy.context.evaluated_depsgraph_get())
            cast = {k: np.concatenate([c for c, _ in v]) for k, v in now.items() if bpy.data.objects[k].type == 'EMPTY'}
            for k, pts in cast.items():
                pts = pts[rng.choice(len(pts), min(300, len(pts)), replace=False)]
                lo, hi = pts.min(0), pts.max(0)
                if (hi - lo).max() < 0.15 or on_camera(pts, view) < 0.25:
                    continue
                for other, solids in now.items():
                    if kind(other) == kind(k) or not any((c.min(0) < hi).all() and (c.max(0) > lo).all() for c, _ in solids):
                        continue
                    share = inside(pts, solids)
                    if share > o.depth and share > found.get((kind(k), kind(other)), (0,))[0]:
                        found[kind(k), kind(other)] = (share, start + t, name)
    for (k, other), (share, t, shot) in sorted(found.items(), key=lambda x: x[1][1]):
        print(f'look  {t:>5.1f} s  {shot:<10} {share:.0%} of {k} is inside {other}')
    print(f'{len(found)} to look at' if found else 'nothing is standing inside anything else')


main()
