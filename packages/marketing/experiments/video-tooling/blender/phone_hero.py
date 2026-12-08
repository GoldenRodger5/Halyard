"""
Tool test 4 (Blender, headless): a hero device shot. A generic phone slab
(bevelled box, no Apple detailing) whose screen plays the REAL capture as an
emissive movie texture, on a warm paper sweep, with a slow camera arc + push.

  blender -b -P phone_hero.py -- <footage.mp4> <out_prefix> <engine EEVEE|CYCLES> <frames> <w> <h>

Deterministic: fixed seed, no simulation, fixed samples.
"""
import math
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1:]
FOOTAGE, OUT, ENGINE, FRAMES, W, H = argv[0], argv[1], argv[2], int(argv[3]), int(argv[4]), int(argv[5])

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.resolution_x, scene.render.resolution_y = W, H
scene.render.fps = 30
scene.frame_start, scene.frame_end = 1, FRAMES
scene.render.engine = "BLENDER_EEVEE" if ENGINE == "EEVEE" else "CYCLES"
if ENGINE == "CYCLES":
    scene.cycles.samples = 64
    scene.cycles.use_denoising = True
    scene.cycles.seed = 7
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = "GPU"
else:
    scene.eevee.taa_render_samples = 32
scene.view_settings.view_transform = "Standard"  # screen pixels must stay true to the capture

# Paper world + sweep.
world = bpy.data.worlds.new("paper")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.96, 0.93, 0.88, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.9

bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -0.06))
floor = bpy.context.object
mat = bpy.data.materials.new("paper")
mat.use_nodes = True
bsdf = mat.node_tree.nodes["Principled BSDF"]
bsdf.inputs["Base Color"].default_value = (0.93, 0.89, 0.83, 1)
bsdf.inputs["Roughness"].default_value = 0.9
floor.data.materials.append(mat)

# Phone body: 1320×2868 screen → 0.71 × 1.55 units (iPhone-like aspect), 0.1 thick, bevelled.
SW, SH = 0.71, 0.71 * 2868 / 1320
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0))
body = bpy.context.object
body.scale = (SW + 0.06, SH + 0.06, 0.09)
bev = body.modifiers.new("bevel", "BEVEL")
bev.width = 0.1
bev.segments = 12
bev.limit_method = "NONE"
bm = bpy.data.materials.new("rim")
bm.use_nodes = True
b = bm.node_tree.nodes["Principled BSDF"]
b.inputs["Base Color"].default_value = (0.05, 0.045, 0.04, 1)
b.inputs["Metallic"].default_value = 0.85
b.inputs["Roughness"].default_value = 0.28
body.data.materials.append(bm)

# Screen: a plane slightly above the body, movie texture as emission.
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0.0455))
screen = bpy.context.object
screen.scale = (SW, SH, 1)
sm = bpy.data.materials.new("screen")
sm.use_nodes = True
nt = sm.node_tree
for n in list(nt.nodes):
    nt.nodes.remove(n)
tex = nt.nodes.new("ShaderNodeTexImage")
img = bpy.data.images.load(FOOTAGE)
img.source = "MOVIE"
tex.image = img
tex.image_user.frame_duration = FRAMES
tex.image_user.frame_start = 1
tex.image_user.use_auto_refresh = True
emit = nt.nodes.new("ShaderNodeEmission")
emit.inputs["Strength"].default_value = 1.0
out = nt.nodes.new("ShaderNodeOutputMaterial")
nt.links.new(tex.outputs["Color"], emit.inputs["Color"])
nt.links.new(emit.outputs["Emission"], out.inputs["Surface"])
screen.data.materials.append(sm)

phone = bpy.data.objects.new("phone", None)
scene.collection.objects.link(phone)
body.parent = phone
screen.parent = phone
phone.rotation_euler = (math.radians(0), 0, math.radians(-8))

# Soft key light (large area) + fill.
bpy.ops.object.light_add(type="AREA", location=(-2.5, -2.0, 4.0))
key = bpy.context.object
key.data.energy = 900
key.data.size = 4
key.rotation_euler = (math.radians(35), math.radians(-25), 0)
bpy.ops.object.light_add(type="AREA", location=(3, 2, 3))
fill = bpy.context.object
fill.data.energy = 250
fill.data.size = 5

# Camera: slow arc + push, eased (Bezier keyframes, auto-clamped).
bpy.ops.object.camera_add()
cam = bpy.context.object
scene.camera = cam
cam.data.lens = 70
target = bpy.data.objects.new("target", None)
scene.collection.objects.link(target)
track = cam.constraints.new("TRACK_TO")
track.target = target
for f, (x, y, z, ty) in {1: (-1.6, -4.6, 3.4, -0.2), FRAMES: (0.9, -3.4, 2.6, 0.15)}.items():
    cam.location = (x, y, z)
    cam.keyframe_insert("location", frame=f)
    target.location = (0, ty, 0)
    target.keyframe_insert("location", frame=f)
for obj in (cam, target):
    for fc in obj.animation_data.action.fcurves if hasattr(obj.animation_data.action, "fcurves") else []:
        for kp in fc.keyframe_points:
            kp.interpolation = "BEZIER"
            kp.easing = "EASE_IN_OUT"

scene.render.image_settings.file_format = "PNG"
scene.render.filepath = OUT
bpy.ops.render.render(animation=True)
