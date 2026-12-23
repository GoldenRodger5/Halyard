"""Draw frames of an episode.

    python render.py episode_01 OUT --width 360 --samples 8 --at 1.6,4.2
    python render.py episode_01 OUT --width 720 --samples 16 --step 1

Frames are named by number, and one that already exists is skipped, so a run
can stop and pick up again. Needs `pip install bpy==5.3.1`.
"""
import argparse
import importlib
import math
import os
import sys
import time

import bpy
import numpy as np
from PIL import Image
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import acting  # noqa: E402
import cast  # noqa: E402
import kit  # noqa: E402


def setup(width, samples):
    sc = bpy.context.scene
    r, c = sc.render, sc.cycles
    r.engine = 'CYCLES'
    c.device, c.samples, c.use_denoising = 'CPU', samples, True
    c.use_adaptive_sampling, c.adaptive_threshold = True, 0.1
    c.denoising_prefilter = 'FAST'
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces = 3, 2, 2, 1
    c.use_light_tree = False  # four lamps do not need sorting, and it cost a tenth of the time
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 4
    r.use_persistent_data = True
    r.resolution_x, r.resolution_y = width, width * 16 // 9
    r.image_settings.file_format, r.image_settings.quality = 'JPEG', 95
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Very High Contrast'  # deep blacks and full color: at less, the kitchen looked faded
    sc.view_settings.exposure = 0.3
    cam = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.sensor_fit, cam.data.sensor_height = 'VERTICAL', 36
    cam.data.dof.use_dof = True
    cam.data.shift_y = -0.065  # leaves the lower quarter clear for captions
    return sc, cam


def shapes(sc, cam, path):
    """One clean picture of the same frame where color means direction and depth: outlines fall where it jumps."""
    m = bpy.data.materials.get('shapes')
    if not m:
        m = bpy.data.materials.new('shapes')
        m.use_nodes = True
        nt = m.node_tree
        new, join = nt.nodes.new, nt.links.new
        nt.nodes.remove(nt.nodes['Principled BSDF'])
        geo, em, sep, mix_, info = new('ShaderNodeNewGeometry'), new('ShaderNodeEmission'), new('ShaderNodeSeparateXYZ'), new('ShaderNodeCombineXYZ'), new('ShaderNodeCameraData')
        vt = new('ShaderNodeVectorTransform')
        vt.vector_type, vt.convert_from, vt.convert_to = 'NORMAL', 'WORLD', 'CAMERA'
        join(geo.outputs['Normal'], vt.inputs[0])
        join(vt.outputs[0], sep.inputs[0])
        for i in (0, 1):
            h = new('ShaderNodeMath')
            h.operation, h.inputs[1].default_value, h.inputs[2].default_value = 'MULTIPLY_ADD', 0.5, 0.5
            join(sep.outputs[i], h.inputs[0])
            join(h.outputs[0], mix_.inputs[i])
        d = new('ShaderNodeMath')
        d.operation, d.inputs[1].default_value = 'DIVIDE', 12.0
        join(info.outputs['View Z Depth'], d.inputs[0])
        join(d.outputs[0], mix_.inputs[2])
        join(mix_.outputs[0], em.inputs[0])
        join(em.outputs[0], nt.nodes['Material Output'].inputs[0])
    c, vl, keep = sc.cycles, sc.view_layers[0], (sc.cycles.samples, sc.view_settings.view_transform, sc.view_settings.look, sc.view_settings.exposure)
    wet = [o for o in sc.objects if o.type in ('MESH', 'CURVE') and not o.hide_render and o.data.materials and o.data.materials[0] and o.data.materials[0].name in ('tear', 'water')]
    for o in wet:  # drops are printed over the ink, so they get no outline here
        o.hide_render = True
    vl.material_override, c.samples, c.use_denoising, cam.data.dof.use_dof = m, 4, False, False
    sc.view_settings.look, sc.view_settings.view_transform, sc.view_settings.exposure = 'None', 'Raw', 0
    sc.render.image_settings.file_format, sc.render.filepath = 'PNG', path
    bpy.ops.render.render(write_still=True)
    for o in wet:
        o.hide_render = False
    vl.material_override, c.use_denoising, cam.data.dof.use_dof = None, True, True
    sc.render.image_settings.file_format = 'JPEG'
    c.samples, sc.view_settings.view_transform = keep[0], keep[1]
    sc.view_settings.look, sc.view_settings.exposure = keep[2], keep[3]


def main():
    a = argparse.ArgumentParser()
    a.add_argument('episode')
    a.add_argument('out')
    a.add_argument('--width', type=int, default=360)
    a.add_argument('--samples', type=int, default=8)
    a.add_argument('--at', help='seconds, comma separated')
    a.add_argument('--shots', help='shot names, comma separated')
    a.add_argument('--step', type=int, default=1)
    a.add_argument('--look', default='glossy', help='glossy, clay or pebbled: the finish on everything')
    a.add_argument('--blur', type=int, default=1, help='moments averaged into a frame, half a frame apart end to end; 3 for a final')
    a.add_argument('--part', default='0/1', help='n/m: draw every m-th frame, starting at n')
    a.add_argument('--lines', action='store_true', help='also save which way every surface faces, for inked outlines (see comic.py)')
    o = a.parse_args()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    kit.use_look(o.look)
    ep = importlib.import_module(o.episode)
    sc, cam = setup(o.width, o.samples)
    stage = ep.Stage()
    if o.at:
        frames = [round(float(v) * ep.FPS) for v in o.at.split(',')]
    else:
        frames = list(range(0, round(ep.SHOTS[-1][2] * ep.FPS), o.step))
    n, m = (int(v) for v in o.part.split('/'))
    os.makedirs(o.out, exist_ok=True)
    for f in frames[n::m]:
        t = f / ep.FPS
        name, start, end, shot = next(s for s in reversed(ep.SHOTS) if s[1] <= t + 1e-6)
        path = os.path.join(o.out, f'{f:05d}.jpg')
        # A film may leave gaps between its 3D shots, for footage.
        if t >= end - 1e-6 or (o.shots and name not in o.shots.split(',')) or os.path.exists(path):
            continue
        t0 = time.time()
        moments = []
        for k in range(o.blur):
            if o.look == 'clay':  # moved by hand: twelve poses a second, everything touched each time
                t = math.floor(t * 12 + 1e-6) / 12
                kit.touch(round(t * 12))
            cast.CLOCK[0] = t + 0.5 * k / o.blur / ep.FPS
            loc, target, lens, fstop, focus = shot(stage, t - start + 0.5 * k / o.blur / ep.FPS)
            loc, target = acting.operator(loc, target, cast.CLOCK[0], cover=name in getattr(ep, 'COVER', ()))
            cam.location = loc
            cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
            cam.data.lens = lens
            cam.data.dof.use_dof = o.look != 'comic'
            cam.data.dof.aperture_fstop = fstop * 0.35  # a small world, close to the lens
            cam.data.dof.focus_distance = focus or (Vector(target) - Vector(loc)).length - 0.4
            c = sc.cycles
            c.seed = k
            sc.render.filepath = path if o.blur == 1 else f'{path}.{k}.jpg'
            bpy.ops.render.render(write_still=True)
            moments.append(sc.render.filepath)
        if o.lines:
            shapes(sc, cam, path[:-4] + '.lines.png')
        if o.blur > 1:  # in light, not in pixels, so a bright streak stays bright
            light = sum((np.asarray(Image.open(m), np.float32) / 255) ** 2.2 for m in moments) / o.blur
            Image.fromarray((light ** (1 / 2.2) * 255 + 0.5).astype(np.uint8)).save(path, quality=95)
            [os.remove(m) for m in moments]
        print(f'FRAME {f} {name} {time.time() - t0:.1f}s', flush=True)


main()
