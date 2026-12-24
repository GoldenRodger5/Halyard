"""Photo-real pictures for the drawn-face look: an egg, a scanned onion, and an out-of-focus kitchen counter.

    python plates.py ONION.glb OUT      (each picture is drawn once; flat/pip/photo.js puts faces on them)
"""
import math
import os
import sys

import bpy
from mathutils import Vector

import kit

scan, out = sys.argv[1:3]
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine, sc.cycles.device, sc.cycles.samples, sc.cycles.use_denoising = 'CYCLES', 'CPU', 48, True
sc.view_settings.view_transform, sc.view_settings.look = 'AgX', 'AgX - Medium High Contrast'
sc.render.image_settings.file_format, sc.render.image_settings.color_mode = 'PNG', 'RGBA'
w = bpy.data.worlds.new('w')
sc.world, w.use_nodes = w, True
env = w.node_tree.nodes.new('ShaderNodeTexEnvironment')
env.image = bpy.data.images.load(os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles', 'studiolights', 'world', 'interior.exr'))
w.node_tree.links.new(env.outputs[0], w.node_tree.nodes['Background'].inputs[0])
w.node_tree.nodes['Background'].inputs[1].default_value = 0.8


def lamp(loc, energy, size, color):
    d = bpy.data.lights.new('l', 'AREA')
    d.energy, d.size, d.color = energy, size, color
    o = bpy.data.objects.new('l', d)
    sc.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


lamp((-4, -4, 5), 420, 2.0, (1, 0.93, 0.84))
lamp((4, 1.5, 3), 160, 1.5, (0.85, 0.92, 1))
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c'))
sc.collection.objects.link(cam)
sc.camera = cam


def shoot(name, size, res, transparent=True):
    cam.data.type, cam.data.ortho_scale = 'ORTHO', size
    cam.location, cam.rotation_euler = (0, -10, 0), (math.pi / 2, 0, 0)
    sc.render.film_transparent, (sc.render.resolution_x, sc.render.resolution_y) = transparent, res
    sc.render.filepath = os.path.join(out, name)
    if not os.path.exists(sc.render.filepath):
        bpy.ops.render.render(write_still=True)


# A brown hen's egg: chalky shell, pores, paler freckles
shell = bpy.data.materials.new('shell')
shell.use_nodes = True
nt = shell.node_tree
b, new, join = nt.nodes['Principled BSDF'], nt.nodes.new, nt.links.new
b.inputs['Roughness'].default_value, b.inputs['Subsurface Weight'].default_value, b.inputs['Subsurface Radius'].default_value = 0.46, 0.18, (0.2, 0.1, 0.06)
co = new('ShaderNodeTexCoord')
fine, big = new('ShaderNodeTexNoise'), new('ShaderNodeTexNoise')
fine.inputs['Scale'].default_value, big.inputs['Scale'].default_value, big.inputs['Detail'].default_value = 38, 2.2, 6
ramp, freckle, both = new('ShaderNodeValToRGB'), new('ShaderNodeValToRGB'), new('ShaderNodeMix')
ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = (0.50, 0.235, 0.115, 1), (0.66, 0.35, 0.19, 1)
freckle.color_ramp.elements[0].position, freckle.color_ramp.elements[1].position = 0.60, 0.70
both.data_type = 'RGBA'
both.inputs[7].default_value = (0.36, 0.14, 0.06, 1)
bump = new('ShaderNodeBump')
bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = 0.10, 0.02
pores = new('ShaderNodeTexNoise')
pores.inputs['Scale'].default_value = 70
for n in (fine, big, pores):
    join(co.outputs['Object'], n.inputs['Vector'])
join(big.outputs[0], ramp.inputs[0]), join(fine.outputs[0], freckle.inputs[0])
join(ramp.outputs[0], both.inputs[6]), join(freckle.outputs[0], both.inputs[0]), join(both.outputs[2], b.inputs['Base Color'])
join(pores.outputs[0], bump.inputs['Height']), join(bump.outputs[0], b.inputs['Normal'])
bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=96)
egg = bpy.context.object
for v in egg.data.vertices:
    k = 0.76 * (1 - 0.15 * v.co.z)
    v.co.x *= k
    v.co.y *= k
for p in egg.data.polygons:
    p.use_smooth = True
egg.data.materials.append(shell)
shoot('egg.png', 2.1, (800, 1050))
egg.hide_render = True

# The onion, scanned from a real one
before = set(sc.objects)
bpy.ops.import_scene.gltf(filepath=scan)
new_ones = [o for o in sc.objects if o not in before and o.type == 'MESH']
hold = bpy.data.objects.new('hold', None)
sc.collection.objects.link(hold)
bpy.context.view_layer.update()
pts = [o.matrix_world @ Vector(c) for o in new_ones for c in o.bound_box]
lo, hi = [min(p[i] for p in pts) for i in range(3)], [max(p[i] for p in pts) for i in range(3)]
print('SCAN', lo, hi)
s = 2.0 / max(hi[i] - lo[i] for i in range(3))
for o in new_ones:
    m = o.matrix_world.copy()
    o.parent, o.matrix_parent_inverse = hold, hold.matrix_world.inverted()
    o.matrix_world = m
hold.scale = (s, s, s)
hold.location = [-s * (lo[i] + hi[i]) / 2 for i in range(3)]
hold.rotation_euler = (0, 0, math.pi / 2)  # the side with the cleanest skin
c = Vector([(lo[j] + hi[j]) / 2 for j in range(3)]) * s
c.rotate(hold.rotation_euler)
hold.location = -c
shoot('onion.png', 2.1, (1100, 1100))
for o in new_ones:
    o.hide_render = True

# The counter: real oak in focus, the room behind it far out of focus
sc.cycles.samples = 24
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 1.4, -0.5))
top = bpy.context.object
top.scale = (14, 7, 1)
top.data.materials.append(kit.photo('counter', 'oak_veneer_01', 0.5, (0.9, 0.78, 0.66), rough=0.8, coat=0.25, turn=math.pi / 2))
bpy.ops.object.transform_apply(scale=True)
cam.data.type, cam.data.lens, cam.location = 'PERSP', 50, (0, -7, 1.7)
cam.data.dof.use_dof, cam.data.dof.focus_distance, cam.data.dof.aperture_fstop = True, 7, 0.12
cam.rotation_euler = (math.radians(87), 0, 0)
sc.render.film_transparent, sc.render.resolution_x, sc.render.resolution_y = False, 540, 960  # soft anyway
sc.render.image_settings.file_format, sc.render.image_settings.color_mode = 'JPEG', 'RGB'
for i, turn in enumerate((0, 1.9, 3.6)):
    m = w.node_tree.nodes.get('turn') or w.node_tree.nodes.new('ShaderNodeMapping')
    if m.name != 'turn':
        m.name = 'turn'
        t = w.node_tree.nodes.new('ShaderNodeTexCoord')
        w.node_tree.links.new(t.outputs['Generated'], m.inputs[0])
        w.node_tree.links.new(m.outputs[0], env.inputs[0])
    m.inputs['Rotation'].default_value = (0, 0, turn)
    sc.render.filepath = os.path.join(out, f'room{i}.jpg')
    bpy.ops.render.render(write_still=True)
