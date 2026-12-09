"""Pip: Lights Out. A second set (a night kitchen, fridge light as the key, moonlight through a window, a wall clock) and the rigged Pip
from pipRig.py, played back from a bake made by src/pipLightsOutBake.ts. This file builds the world and applies numbers; it has no timing.
Run: blender -b -P lightsOutScene.py -- --bake bake.json --out DIR [--frames 1-100] [--scale 1.0] [--samples 24] [--still]
Blender world axes: x right, y away from the default camera, z up. Procedural geometry and shaders only; the one external file is the OFL Instrument Serif font.
"""
import bpy, bmesh, json, math, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector, Matrix
from blenderKit import *
from pipRig import Pip, make_mats, EGG_RX, EGG_RZ, BAND_Z
from shadowFigure import build_shadow_images

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default=None): return argv[argv.index(name) + 1] if name in argv else default
BAKE = json.load(open(arg('--bake'))); FR = BAKE['frames']; OUT = arg('--out'); SCALE = float(arg('--scale', '1.0')); SAMPLES = int(arg('--samples', '24')); FONT = arg('--font', '')
F0, F1 = (int(v) for v in arg('--frames', '1-%d' % len(FR)).split('-'))
G = BAKE['geom']

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'BLENDER_EEVEE'
sc.render.resolution_x = int(1080 * SCALE); sc.render.resolution_y = int(1920 * SCALE); sc.render.fps = BAKE['fps']
sc.frame_start, sc.frame_end = 1, len(FR)
sc.eevee.taa_render_samples = SAMPLES
for attr, val in (('use_raytracing', True), ('use_shadows', True)):
    if hasattr(sc.eevee, attr): setattr(sc.eevee, attr, val)
sc.render.use_motion_blur = False
sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = 0.35

# ---------- materials ----------
M = make_mats(mat, noise_bump)
m_fridge = mat('fridge', (0.50, 0.74, 0.66), 0.22, **{'Coat Weight': 0.6, 'Coat Roughness': 0.08})
m_inside = mat('inside', (0.88, 0.92, 0.94), 0.35)
m_glass = mat('shelfplastic', (0.74, 0.82, 0.84), 0.4, **{'Coat Weight': 0.25, 'Coat Roughness': 0.3})  # opaque frosted plastic: a fridge, not a display case
m_chrome = mat('chrome', (0.85, 0.85, 0.88), 0.12, 1.0)
m_rubber = mat('gasket', (0.05, 0.05, 0.06), 0.7)
m_wall = mat('wall', (0.10, 0.17, 0.24), 0.7)
m_wain = mat('wain', (0.16, 0.26, 0.33), 0.5, **{'Coat Weight': 0.15})
m_floor = mat('floor', (0.5, 0.5, 0.5), 0.3, **{'Coat Weight': 0.18, 'Coat Roughness': 0.25})
m_frame = mat('frame', (0.78, 0.74, 0.66), 0.5)
m_paper = mat('paper', (0.85, 0.7, 0.28), 0.8)
m_text = mat('text', (0.55, 0.05, 0.05), 0.6)
m_cake = mat('sponge', (0.93, 0.74, 0.38), 0.6, **{'Subsurface Weight': 0.3})
m_jam = mat('jam', (0.6, 0.08, 0.14), 0.3)
m_icing = mat('icing', (0.98, 0.84, 0.88), 0.35, **{'Subsurface Weight': 0.3, 'Coat Weight': 0.3})
m_plate = mat('plate', (0.95, 0.95, 0.93), 0.1, **{'Coat Weight': 0.8})
m_tub = mat('tub', (0.96, 0.96, 0.95), 0.3)
m_tub2 = mat('tublabel', (0.9, 0.35, 0.45), 0.4)
m_wood = mat('wood', (0.45, 0.3, 0.18), 0.45, **{'Coat Weight': 0.2})
m_bottle = mat('bottle', (0.25, 0.5, 0.3), 0.1, **{'Coat Weight': 0.8})
m_bottle2 = mat('bottle2', (0.9, 0.7, 0.2), 0.1, **{'Coat Weight': 0.8})
m_shadow = mat('shadowcut', (0.015, 0.025, 0.05), 1.0)
m_seam = mat('seam', (1, 1, 1), 1.0)
sn = m_seam.node_tree; sn.nodes.remove(sn.nodes['Principled BSDF']); em = sn.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (0.9, 0.97, 1.0, 1); em.inputs['Strength'].default_value = 0.0
sn.links.new(em.outputs['Emission'], sn.nodes['Material Output'].inputs['Surface']); SEAM = em
# checker lino floor
nt = m_floor.node_tree; b = nt.nodes['Principled BSDF']; ck = nt.nodes.new('ShaderNodeTexChecker'); ck.inputs['Scale'].default_value = 9
ck.inputs['Color1'].default_value = (0.78, 0.74, 0.62, 1); ck.inputs['Color2'].default_value = (0.07, 0.08, 0.1, 1); nt.links.new(ck.outputs['Color'], b.inputs['Base Color'])
# wainscot beads on the wall
nt = m_wain.node_tree; b = nt.nodes['Principled BSDF']; wv = nt.nodes.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value = 40; wv.wave_type = 'BANDS'; wv.bands_direction = 'X'
bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.6; nt.links.new(wv.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
font = bpy.data.fonts.load(FONT) if FONT and os.path.exists(FONT) else None

# ---------- room ----------
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0)); fl = bpy.context.object; fl.scale = (6, 6, 1); fl.data.materials.append(m_floor)
box('backwall', (6, 0.05, 2.6), (0, 1.6, 1.3), m_wall)
box('wainscot', (6, 0.03, 0.9), (0, 1.565, 0.45), m_wain)
box('wainscotCap', (6, 0.05, 0.03), (0, 1.56, 0.9), m_frame)
box('base', (6, 0.04, 0.08), (0, 1.56, 0.04), m_frame)
# left wall with a window (opening y 0.25..1.35, z 0.5..1.4), mullions, outside the moon
WX = -1.4
box('wl_low', (0.05, 6, 0.5), (WX, 0, 0.25), m_wall); box('wl_top', (0.05, 6, 1.2), (WX, 0, 2.0), m_wall)
box('wl_front', (0.05, 3.1, 0.9), (WX, -1.55 + 0.25, 0.95), m_wall); box('wl_back', (0.05, 3.1 - 0.0, 0.9), (WX, 1.35 + 1.55, 0.95), m_wall)
box('mull_v', (0.07, 0.04, 0.9), (WX, 0.8, 0.95), m_frame); box('mull_h', (0.07, 1.1, 0.04), (WX, 0.8, 0.95), m_frame)
box('sill', (0.2, 1.2, 0.03), (WX + 0.08, 0.8, 0.5), m_frame)
# a wall clock (shows 2:07) with a second hand that sweeps
CLK = (-0.12, 1.535, 0.78)
cyl('clockface', 0.1, 0.02, CLK, mat('clockface', (0.95, 0.93, 0.85), 0.5), rot=(math.pi / 2, 0, 0)); cyl('clockrim', 0.108, 0.016, (CLK[0], CLK[1] + 0.003, CLK[2]), m_frame, rot=(math.pi / 2, 0, 0))
mh = box('minuteHand', (0.006, 0.004, 0.08), (0, 0, 0.04), m_text); hh = box('hourHand', (0.008, 0.004, 0.055), (0, 0, 0.027), m_rubber); sh = box('secondHand', (0.003, 0.003, 0.09), (0, 0, 0.045), m_text)
clk = {}
for nm, o in (('m', mh), ('h', hh), ('s', sh)):
    piv = empty('clk' + nm, None, (CLK[0], CLK[1] - 0.014, CLK[2])); o.parent = piv; clk[nm] = piv
# ---------- fridge ----------
FX0, FX1, FY0, FY1, FH = G['fx0'], G['fx1'], G['fy0'], G['fy1'], G['fh']
box('f_back', (FX1 - FX0, 0.02, FH), ((FX0 + FX1) / 2, FY1 - 0.01, FH / 2), m_inside)
box('f_left', (0.02, FY1 - FY0, FH), (FX0 + 0.01, (FY0 + FY1) / 2, FH / 2), m_fridge); box('f_right', (0.02, FY1 - FY0, FH), (FX1 - 0.01, (FY0 + FY1) / 2, FH / 2), m_fridge)
box('f_top', (FX1 - FX0, FY1 - FY0, 0.02), ((FX0 + FX1) / 2, (FY0 + FY1) / 2, FH - 0.01), m_fridge); box('f_bot', (FX1 - FX0, FY1 - FY0, 0.03), ((FX0 + FX1) / 2, (FY0 + FY1) / 2, 0.015), m_fridge)
box('f_inL', (0.0001, 0.01, 0.01), (0, 0, 0), m_inside)
# interior linings so the cavity reads white
box('i_left', (0.004, FY1 - FY0 - 0.03, FH - 0.05), (FX0 + 0.022, (FY0 + FY1) / 2 + 0.01, FH / 2), m_inside); box('i_right', (0.004, FY1 - FY0 - 0.03, FH - 0.05), (FX1 - 0.022, (FY0 + FY1) / 2 + 0.01, FH / 2), m_inside)
for z in G['shelves']:
    box('shelf', (FX1 - FX0 - 0.05, FY1 - FY0 - 0.12, 0.016), ((FX0 + FX1) / 2, (FY0 + FY1) / 2 + 0.05, z), m_glass)
    box('shelfEdge', (FX1 - FX0 - 0.05, 0.01, 0.014), ((FX0 + FX1) / 2, FY0 + 0.1, z), m_chrome)
for nm, sz, lc in (('sealT', (FX1 - FX0, 0.012, 0.03), ((FX0 + FX1) / 2, FY0 - 0.002, FH - 0.015)), ('sealL', (0.03, 0.012, FH), (FX0 + 0.015, FY0 - 0.002, FH / 2)), ('sealR', (0.03, 0.012, FH), (FX1 - 0.015, FY0 - 0.002, FH / 2)), ('sealB', (FX1 - FX0, 0.012, 0.03), ((FX0 + FX1) / 2, FY0 - 0.002, 0.015))):
    box(nm, sz, lc, m_rubber)
# jars on the lower shelves, so the cavity is a place and not a cabinet
for i, (x, z, c, h) in enumerate(((0.52, 0.30, (0.9, 0.5, 0.2), 0.1), (0.68, 0.30, (0.55, 0.7, 0.35), 0.13), (0.86, 0.55, (0.85, 0.25, 0.3), 0.09), (0.5, 0.55, (0.9, 0.85, 0.3), 0.12))):
    cyl('jar%d' % i, 0.034, h, (x, 1.28, z + h / 2 + 0.004), mat('jarm%d' % i, c, 0.25, **{'Coat Weight': 0.6}))
# the plate and the cake slice: sponge, jam, icing, a cherry
plate = empty('plate', None, (0, 0, 0))
cyl('plateDisc', 0.085, 0.008, (0, 0, 0.004), m_plate, parent=plate)
def wedge(name, m, z0, z1, rad=0.075, ang=0.62):
    bm = bmesh.new(); pts = [(0, 0)] + [(rad * math.cos(-ang / 2 + ang * k / 8), rad * math.sin(-ang / 2 + ang * k / 8)) for k in range(9)]
    lo = [bm.verts.new((x, y, z0)) for x, y in pts]; hi = [bm.verts.new((x, y, z1)) for x, y in pts]
    bm.faces.new(lo[::-1]); bm.faces.new(hi)
    for i in range(len(pts)): bm.faces.new((lo[i], lo[(i + 1) % len(pts)], hi[(i + 1) % len(pts)], hi[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new(name, me), m); o.parent = plate; return o
slice_parts = [wedge('sp1', m_cake, 0.008, 0.032), wedge('jam', m_jam, 0.032, 0.036), wedge('sp2', m_cake, 0.036, 0.06), wedge('ice', m_icing, 0.06, 0.07)]
slice_root = empty('sliceRoot', plate); [setattr(o, 'parent', slice_root) for o in slice_parts]; slice_root.location = (-0.01, 0, 0)
cake_cherry = sphere('cakeCherry', 0.014, M['cherry'], (0.03, 0, 0.086)); cake_cherry.parent = slice_root
# the note on the plate rim
stick = cyl('stick', 0.0015, 0.07, (-0.01, 0.0, 0.105), mat('stick', (0.8, 0.65, 0.4), 0.6), parent=slice_root)
note = empty('note', plate, (-0.01, 0.0, 0.125))
bn = box('notePaper', (0.12, 0.002, 0.065), (0, 0, 0), m_paper, parent=note); note.rotation_euler = (0, 0, math.radians(-4))
t1 = text(font, 'DO NOT EAT.', (0, 0, 0), 0.0155, m_text, rot=(math.pi / 2, 0, 0), align='CENTER'); t1.parent = note; t1.location = (0, -0.0015, 0.006)
t2 = text(font, '- M', (0, 0, 0), 0.014, m_text, rot=(math.pi / 2, 0, 0), align='CENTER'); t2.parent = note; t2.location = (0.02, -0.0015, -0.016)
# the door: hinge pivot, panel, handle, bins with ledges and bottles
hinge = empty('hinge', None, (FX1, FY0, 0)); DW = G['doorW']
box('doorPanel', (DW, 0.04, FH - 0.02), (-DW / 2, -0.02, FH / 2), m_fridge, parent=hinge); box('doorInner', (DW - 0.04, 0.004, FH - 0.08), (-DW / 2, 0.002, FH / 2), m_inside, parent=hinge)
box('gasket', (DW, 0.012, FH - 0.04), (-DW / 2, 0.006, FH / 2), m_rubber, parent=hinge)
cyl('handle', 0.011, 0.34, (-DW + 0.06, -0.075, FH * 0.62), m_chrome, parent=hinge, seg=16); box('handleA', (0.02, 0.05, 0.02), (-DW + 0.06, -0.05, FH * 0.62 + 0.15), m_chrome, parent=hinge); box('handleB', (0.02, 0.05, 0.02), (-DW + 0.06, -0.05, FH * 0.62 - 0.15), m_chrome, parent=hinge)
for z in G['ledges']:
    box('ledge', (0.62, 0.095, 0.016), (-0.36, 0.0475 + 0.01, z - 0.008), m_glass, parent=hinge)
    box('ledgeLip', (0.62, 0.012, 0.05), (-0.36, 0.1, z + 0.015), m_glass, parent=hinge)
for i, (r, z, m_, rr, h) in enumerate(((0.6, 0.42, m_bottle, 0.022, 0.2), (0.55, 0.31, m_bottle2, 0.02, 0.14), (0.62, 0.2, m_bottle, 0.021, 0.12))):
    cyl('bottle%d' % i, rr, h, (-r, 0.05, z + h / 2), m_, parent=hinge, seg=20)
# a seam of light that leaks around a closed door
seam = box('seam', (DW + 0.02, 0.006, 0.01), (-DW / 2 + 0.0, FY0 - 0.004, FH - 0.012), m_seam, parent=None); seam.location = (FX1 - DW / 2, FY0 - 0.0035, FH - 0.025); seam.scale = (DW + 0.0, 0.004, 0.012)
seam2 = box('seam2', (0.006, 0.004, FH - 0.04), (FX0 + 0.004, FY0 - 0.0035, FH / 2), m_seam)
# tubs (the tower): three yogurt tubs
# M's shadow: a person-shaped soft shadow on the fridge back wall, built from signed-distance images (shadowFigure.py), in three parts so it can act:
# the body (robe, shoulders, a hand on the hip), the head (hair bun, nose, a nod) and the fork arm (shoulder pivot, raised, dipped).
SHADOW_IMGS = build_shadow_images()
m_shadow = mat('shadowcut', (0.012, 0.02, 0.04), 1.0)
sn_ = m_shadow.node_tree; pb_ = sn_.nodes['Principled BSDF']; tx_ = sn_.nodes.new('ShaderNodeTexImage'); sn_.links.new(tx_.outputs['Alpha'], pb_.inputs['Alpha'])
try: m_shadow.surface_render_method = 'BLENDED'
except Exception: pass
def shadow_mat(img):
    m2 = m_shadow.copy(); n2 = m2.node_tree; n2.nodes['Image Texture'].image = img; n2.nodes['Image Texture'].interpolation = 'Linear'; return m2
def shadow_plane(name, spec, parent, origin=(0.0, 0.0)):
    img, (x0, x1, z0, z1) = spec; x0, x1 = x0 - origin[0], x1 - origin[0]; z0, z1 = z0 - origin[1], z1 - origin[1]
    bm = bmesh.new(); vs = [bm.verts.new((x, z, 0)) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))]; bm.faces.new(vs)
    uv = bm.loops.layers.uv.new('uv'); 
    for f in bm.faces:
        for l, (u, v) in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[uv].uv = (u, v)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(shadow_mat(img)); o.parent = parent
    o.visible_glossy = False; o.visible_shadow = False; return o
mroot = empty('Mroot', None, (0, 0, 0))
mbody = shadow_plane('Mbody', SHADOW_IMGS['body'], mroot)
mhead_p = empty('MheadPivot', mroot, SHADOW_IMGS['headPivot']); mhead = shadow_plane('Mhead', SHADOW_IMGS['head'], mhead_p, SHADOW_IMGS['headPivot'][:2])
marm = empty('Marm', mroot, SHADOW_IMGS['armPivot']); marm_o = shadow_plane('MarmP', SHADOW_IMGS['arm'], marm); marm_o.scale = (0.78, 0.78, 1.0)
for o_ in (mroot, mhead_p, marm): o_.rotation_mode = 'XYZ'
# the planes are built in the local XY plane (y is up the wall): turn the root so their normal faces the camera (-y)
mroot.rotation_euler = (math.pi / 2, 0, 0)
# ---------- Pip ----------
def rx_at(z):
    u = max(-1.0, min(1.0, z / EGG_RZ)); return EGG_RX * (1 - 0.16 * u) * math.sqrt(max(0.0, 1 - u * u))
def surf_y(x, z):
    r = rx_at(z); return -math.sqrt(max(0.0, r * r - x * x))
pip = Pip(link, M, empty, sphere, new_mesh_obj, set_tube, rx_at, surf_y)

# ---------- lights, world, camera ----------
sun_d = bpy.data.lights.new('moon', 'SUN'); sun_d.energy = 2.4; sun_d.color = (0.55, 0.7, 1.0); sun_d.angle = math.radians(1.5)
moon = bpy.data.objects.new('moon', sun_d); bpy.context.collection.objects.link(moon); moon.rotation_euler = Vector((0.8, 0.35, -0.55)).to_track_quat('-Z', 'Y').to_euler()
fridge_in = area_light('fridgeIn', ((FX0 + FX1) / 2, 1.1, FH - 0.05), ((FX0 + FX1) / 2, 0.85, 0.45), 30, 0.5, (0.85, 0.95, 1.0))
fridge_spill = spot_light('fridgeSpill', ((FX0 + FX1) / 2, FY0 - 0.02, 0.62), ((FX0 + FX1) / 2 - 0.05, -0.8, 0.0), 120, 100, 0.35, 0.25, (0.85, 0.95, 1.0))
room = area_light('room', (0.3, -0.4, 2.2), (0.3, 0.6, 0.2), 0, 2.5, (1.0, 0.85, 0.62))
mcast = spot_light('Mcast', (-0.6, -1.6, 1.4), (0.6, 1.2, 0.6), 0, 34, 0.1, 0.012, (1.0, 0.9, 0.8))
# a soft kicker so the character is never lost in a dark frame
kick = area_light('kick', (0.2, -1.2, 0.5), (0.4, 0.4, 0.2), 14, 1.5, (0.75, 0.85, 1.0))
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
bg = sc.world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (0.03, 0.05, 0.09, 1); bg.inputs['Strength'].default_value = 0.7
cam_d = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cam_d); bpy.context.collection.objects.link(cam); sc.camera = cam
cam_d.sensor_fit = 'VERTICAL'; cam_d.dof.use_dof = True; cam_d.clip_start = 0.03

def V(a): return Vector(a)
def update(scene):
    i = max(0, min(len(FR) - 1, scene.frame_current - 1)); fr = FR[i]; p = fr['pip']
    pip.apply(fr)
    pip.root.scale = (0.001, 0.001, 0.001) if (fr['door'] < 8 and 17.2 < fr['t'] < 21.05) else (1, 1, 1)
    # face
    bw = pip.body.matrix_world; g = V(fr['gaze']); open_ = p['eye']; wide = max(0.0, open_ - 1.0)
    for s, e in pip.eyes.items():
        sq = max(0.1, min(1.2, open_ if open_ < 1 else 1 + 0.15 * (open_ - 1)))
        ec = e['c']; ew = bw @ ec; d = (g - ew).normalized(); dl = (bw.to_3x3().inverted() @ d).normalized()
        if dl.y > -0.55: dl.y = -0.55; dl.normalize()
        eye_loc = ec + Vector((dl.x * 0.007, 0, dl.z * 0.008 - 0.026 * (1 - sq) * 0.5))
        e['white'].location = eye_loc; e['white'].scale = (0.018 * (1 + 0.05 * wide), 0.012, 0.026 * sq * (1 + 0.1 * wide))
        e['pup'].location = eye_loc; e['pup'].scale = (0.0006, 0.0006, 0.0006)
        e['glint'].location = eye_loc + Vector((-0.0045, -0.0105, 0.008 * sq)); e['glint'].scale = (1, 1, 1) if sq > 0.4 else (0.001, 0.001, 0.001)
        iz = 0.046 + 0.014 * p['brow'] + 0.020 * p['worry'] + 0.012 * wide; oz = 0.044 + 0.006 * p['brow'] - 0.010 * p['worry'] + 0.008 * wide
        ix = s * 0.02; ox = s * 0.066; pts = []
        for u in [k / 6 for k in range(7)]:
            x = ix + (ox - ix) * u; z = iz + (oz - iz) * u + 0.008 * math.sin(math.pi * u); pts.append(Vector((x, surf_y(x, z) - 0.003, z)))
        set_tube(e['brow'], pts, [0.0048] * 7, 8)
        pf = 1.0 + p['puff'] * 0.55; e['blush'].scale = (0.016 * pf, 0.003 + 0.004 * p['puff'], 0.009 * pf)
        fs = p['frost']; e['frost'].scale = (0.001, 0.001, 0.001) if fs < 0.02 else (0.026 * fs, 0.006 * fs, 0.02 * fs)
    cz = -0.062; pts = []
    for u in [k / 8 for k in range(9)]:
        x = (u - 0.5) * 0.05; z = cz + 0.012 * p['mouth'] * ((2 * u - 1) ** 2) - 0.006 * p['mouth']; pts.append(Vector((x, surf_y(x, z) - 0.002, z)))
    jaw = p['jaw']; set_tube(pip.mouth, pts if jaw < 0.3 else [], [0.0035] * 9, 8)
    pip.mouth_open.scale = (0.008 + 0.006 * jaw, 0.004, 0.003 + 0.016 * jaw) if jaw >= 0.3 else (0.0005, 0.0005, 0.0005); pip.mouth_open.location = (0, surf_y(0, cz) + 0.0015, cz)
    fs = p['frost']; pip.frost_chin.scale = (0.001,) * 3 if fs < 0.02 else (0.03 * fs, 0.006 * fs, 0.014 * fs); pip.frost_brow.scale = (0.001,) * 3 if fs < 0.02 else (0.028 * fs, 0.006 * fs, 0.016 * fs)
    ch = p['cherry']; pip.cherry.scale = (1, 1, 1) if ch > 0.5 else (0.001, 0.001, 0.001)
    set_tube(pip.cherry_stem, [V((0, 0, EGG_RZ + 0.004)), V((0.004, 0, EGG_RZ + 0.03)), V((0.016, 0, EGG_RZ + 0.045))] if ch > 0.5 else [], [0.0012] * 3, 6)
    # headband tails: a spring-follow trail computed by the bake (world-agnostic: local offsets)
    kn = V((-rx_at(BAND_Z) - 0.006, 0.014, BAND_Z))
    for t in range(2):
        a = kn; b = kn + V(p['tail'][t]); set_ribbon(pip.tails[t], [a, a.lerp(b, 0.5) + V((0, 0, 0.004)), b], [0.02, 0.019, 0.011], (-0.7, -0.7, 0))
    # fridge door, lights, seam
    deg = fr['door']; hinge.rotation_euler = (0, 0, math.radians(deg))
    fridge_in.data.energy = 30 * fr['fridge']; fridge_spill.data.energy = 80 * fr['fridge']; room.data.energy = 18 * fr['room']; moon.data.energy = 2.4 * fr['moon']
    SEAM.inputs['Strength'].default_value = 14.0 * fr['seam']
    mcast.data.energy = 0
    # clock
    t = fr['t']; clk['s'].rotation_euler = (0, 0, -math.radians(6 * t)); clk['m'].rotation_euler = (0, 0, -math.radians(42 + t * 0.1)); clk['h'].rotation_euler = (0, 0, -math.radians(63))
    # plate and slice
    pl = fr['plate']; plate.location = pl['p']; plate.rotation_euler = tuple(math.radians(a) for a in pl['rot']); k = pl['smash']
    slice_root.scale = ((1 + 0.25 * k) * 1.25, (1 + 0.2 * k) * 1.25, (1 - 0.55 * k) * 1.7); slice_root.rotation_euler = (0, 0, math.radians(18 * k)); note.scale = (1, 1, 1) if pl['note'] else (0.001, 0.001, 0.001); stick.scale = note.scale
    cake_cherry.scale = (1, 1, 1) if pl['cherry'] else (0.001, 0.001, 0.001)
    # M's shadow
    Mf = fr['M']; mroot.location = Mf['p']; sc_ = Mf['scale'] if Mf['on'] > 0.01 else 0.001; mroot.scale = (sc_, sc_, sc_)
    mroot.rotation_euler = (math.pi / 2, 0, 0)
    marm.rotation_euler = (0, 0, math.radians(Mf['arm'])); mhead_p.rotation_euler = (0, 0, math.radians(Mf['nod'])); mbody.location = (0, Mf['bob'], 0)
    for o_ in (mbody, mhead, marm_o): o_.hide_render = Mf['on'] <= 0.01

    # camera
    c = fr['cam']; cam.location = V(c['p']); cam.rotation_euler = (V(c['target']) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam_d.angle = math.radians(c['fov']); cam_d.dof.focus_distance = max(0.05, c['focus']); cam_d.dof.aperture_fstop = c['fstop']

if os.environ.get('HIDEDOOR'):
    for o in bpy.data.objects:
        if o.name.startswith('doorPanel'): o.hide_render = True
bpy.app.handlers.frame_change_pre.clear(); bpy.app.handlers.frame_change_pre.append(update)
sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 95
os.makedirs(OUT, exist_ok=True); sc.render.filepath = os.path.join(OUT, 'f_')
sc.frame_start, sc.frame_end = F0, F1
if '--still' in argv:
    sc.frame_set(F0); sc.render.filepath = os.path.join(OUT, 'still_%04d.jpg' % F0); bpy.ops.render.render(write_still=True)
elif '--stills' in argv:
    for f in [int(v) for v in arg('--stills').split(',')]:
        sc.frame_set(f); sc.render.filepath = os.path.join(OUT, 'still_%04d.jpg' % f); bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
