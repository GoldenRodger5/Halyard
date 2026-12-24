"""Halyard premium calibration, proof B: a real 3D Pip in Blender, driven by the baked choreography.

Run: blender -b -P pourScene.py -- --bake bake.json --out DIR [--frames 1-288] [--scale 1.0] [--samples 24]
The bake (packages/marketing/src/pourBeatBake.ts) holds every per-frame channel, so this file only builds the set and plays the
numbers back; it contains no timing of its own. World axes in the bake are x right, y up, z away; Blender is (x, z, y).
All geometry, textures and shaders are procedural; the only external file is the OFL Instrument Serif font.
"""
import bpy, bmesh, json, math, sys, os
from mathutils import Vector, Matrix, Euler

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default
BAKE = json.load(open(arg('--bake')))
OUT = arg('--out')
SCALE = float(arg('--scale', '1.0'))
SAMPLES = int(arg('--samples', '24'))
FONT = arg('--font', '')
F0, F1 = (int(v) for v in arg('--frames', '1-%d' % len(BAKE['frames'])).split('-'))
FR = BAKE['frames']
CUP = BAKE['cup']; BOWL = BAKE['bowl']; CARD = BAKE['card']

def W(p):  # bake world -> Blender
    return Vector((p[0], p[2], p[1]))

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'BLENDER_EEVEE'
sc.render.resolution_x = int(1080 * SCALE); sc.render.resolution_y = int(1920 * SCALE)
sc.render.fps = BAKE['fps']
sc.frame_start, sc.frame_end = 1, len(FR)
sc.eevee.taa_render_samples = SAMPLES
for attr, val in (('use_raytracing', True), ('use_shadows', True), ('use_volumetric_shadows', False)):
    if hasattr(sc.eevee, attr): setattr(sc.eevee, attr, val)
sc.render.use_motion_blur = False  # handler-driven transforms give EEVEE no valid motion vectors; fast moves are carried by the animation itself
sc.view_settings.view_transform = 'Standard'
sc.view_settings.exposure = -0.45

# ---------- materials ----------
def mat(name, color, rough=0.5, metal=0.0, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    for k, v in kw.items():
        if k in b.inputs:
            inp = b.inputs[k]
            inp.default_value = ((*v, 1) if len(inp.default_value) == 4 else v) if isinstance(v, tuple) else v
    return m

def noise_bump(m, scale=300, strength=0.05, mapping='noise'):
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 6
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = strength
    nt.links.new(n.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])

INK = (0.19, 0.13, 0.22)
m_shell = mat('shell', (0.93, 0.80, 0.58), 0.32, **{'Subsurface Weight': 0.12, 'Subsurface Radius': (0.8, 0.35, 0.2), 'Coat Weight': 0.35, 'Coat Roughness': 0.2, 'Specular IOR Level': 0.6})
noise_bump(m_shell, 420, 0.035)
m_band = mat('band', (0.93, 0.42, 0.18), 0.5, **{'Sheen Weight': 0.4})
m_ink = mat('ink', INK, 0.4, **{'Coat Weight': 0.2})
m_white = mat('eyewhite', (0.93, 0.92, 0.88), 0.12, **{'Coat Weight': 0.8, 'Coat Roughness': 0.05})
m_pupil = mat('pupil', (0.05, 0.03, 0.07), 0.05, **{'Coat Weight': 1.0, 'Coat Roughness': 0.02})
m_blush = mat('blush', (0.95, 0.55, 0.50), 0.6)
m_glass = mat('glass', (0.80, 0.93, 1.0), 0.05, **{'Alpha': 0.28, 'Coat Weight': 1.0, 'Coat Roughness': 0.02, 'Specular IOR Level': 1.0})
try: m_glass.surface_render_method = 'BLENDED'
except Exception: pass
m_milk = mat('milk', (0.95, 0.93, 0.86), 0.18, **{'Subsurface Weight': 0.5, 'Subsurface Radius': (1.0, 0.8, 0.6), 'Coat Weight': 0.6, 'Coat Roughness': 0.04})
m_mark = mat('mark', (0.2, 0.2, 0.25), 0.4)
m_bowl = mat('bowl', (0.36, 0.62, 0.58), 0.18, **{'Coat Weight': 0.5, 'Coat Roughness': 0.05})
m_wall = mat('wall', (0.07, 0.2, 0.18), 0.55)
m_card = mat('card', (0.62, 0.57, 0.46), 0.8)
m_red = mat('red', (0.55, 0.04, 0.04), 0.5)
m_text = mat('text', (0.17, 0.12, 0.15), 0.7)
m_wood = mat('wood', (0.62, 0.43, 0.26), 0.42, **{'Coat Weight': 0.15})
m_metal = mat('metal', (0.8, 0.78, 0.74), 0.25, 1.0)
m_jar = mat('jar', (0.88, 0.62, 0.34), 0.3, **{'Coat Weight': 0.4})

# procedural planks on the table: long bricks with a darker seam, a fine grain bump
nt = m_wood.node_tree; b = nt.nodes['Principled BSDF']
pl = nt.nodes.new('ShaderNodeTexBrick'); pl.inputs['Scale'].default_value = 5.0; pl.inputs['Mortar Size'].default_value = 0.006; pl.inputs['Brick Width'].default_value = 3.2; pl.inputs['Row Height'].default_value = 0.34; pl.inputs['Bias'].default_value = 0.0
pl.inputs['Color1'].default_value = (0.50, 0.33, 0.19, 1); pl.inputs['Color2'].default_value = (0.58, 0.39, 0.23, 1); pl.inputs['Mortar'].default_value = (0.2, 0.12, 0.07, 1)
nt.links.new(pl.outputs['Color'], b.inputs['Base Color'])
gr = nt.nodes.new('ShaderNodeTexNoise'); gr.inputs['Scale'].default_value = 90; gr.inputs['Detail'].default_value = 3
mp2 = nt.nodes.new('ShaderNodeMapping'); mp2.inputs['Scale'].default_value = (0.05, 1.0, 1.0); tc2 = nt.nodes.new('ShaderNodeTexCoord')
nt.links.new(tc2.outputs['Object'], mp2.inputs['Vector']); nt.links.new(mp2.outputs['Vector'], gr.inputs['Vector'])
bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.05; nt.links.new(gr.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
nt = m_wall.node_tree; b = nt.nodes['Principled BSDF']
brick = nt.nodes.new('ShaderNodeTexBrick'); brick.inputs['Scale'].default_value = 14; brick.inputs['Mortar Size'].default_value = 0.012
brick.inputs['Color1'].default_value = (0.08, 0.23, 0.2, 1); brick.inputs['Color2'].default_value = (0.06, 0.18, 0.16, 1); brick.inputs['Mortar'].default_value = (0.03, 0.09, 0.08, 1)
nt.links.new(brick.outputs['Color'], b.inputs['Base Color'])
bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.25; nt.links.new(brick.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])

# ---------- helpers ----------
def link(o, m=None, smooth=True):
    bpy.context.collection.objects.link(o)
    if m: o.data.materials.append(m)
    if smooth and o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
    return o
def new_mesh_obj(name, m):
    return link(bpy.data.objects.new(name, bpy.data.meshes.new(name)), m)
def sphere(name, r, m, loc=(0, 0, 0), scale=(1, 1, 1), seg=24, ring=16):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring, radius=r)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me), m); o.location = loc; o.scale = scale; return o
def empty(name, parent=None, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o); o.location = loc
    if parent: o.parent = parent
    return o
def set_tube(obj, pts, radii, sides=10, cap=True):
    """Rebuild obj's mesh as a tube through pts (Vectors) with per-point radii. Empty when fewer than 2 points."""
    me = obj.data; me.clear_geometry()
    if not pts or len(pts) < 2: return
    verts, faces = [], []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        a = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))
        u = t.cross(a).normalized(); v = t.cross(u).normalized()
        for s in range(sides):
            ang = 2 * math.pi * s / sides
            verts.append(p + (u * math.cos(ang) + v * math.sin(ang)) * radii[i])
    for i in range(len(pts) - 1):
        for s in range(sides):
            a0, a1 = i * sides + s, i * sides + (s + 1) % sides
            faces.append((a0, a1, a1 + sides, a0 + sides))
    if cap:
        for end, idx in ((0, 0), (1, len(pts) - 1)):
            c = len(verts); verts.append(pts[idx])
            for s in range(sides):
                a0, a1 = idx * sides + s, idx * sides + (s + 1) % sides
                faces.append((c, a1, a0) if end == 0 else (c, a0, a1))
    me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    for p in me.polygons: p.use_smooth = True

# ---------- set ----------
bpy.ops.mesh.primitive_plane_add(size=3.0, location=(0.1, 0.5, 0)); table = bpy.context.object; table.name = 'table'; table.data.materials.append(m_wood)
bpy.ops.mesh.primitive_plane_add(size=3.0, location=(0.1, 0.46, 0.9)); wall = bpy.context.object; wall.name = 'wall'; wall.rotation_euler = (math.pi / 2, 0, 0); wall.data.materials.append(m_wall)
# shelf with jars and a hanging spoon behind-right: depth cues the camera can parallax against
bpy.ops.mesh.primitive_cube_add(size=1, location=(0.42, 0.40, 0.33)); sh = bpy.context.object; sh.scale = (0.5, 0.11, 0.012); sh.data.materials.append(m_wood)
for i, (x, h, c) in enumerate(((0.28, 0.07, (0.88, 0.62, 0.34)), (0.38, 0.1, (0.55, 0.72, 0.62)), (0.5, 0.06, (0.9, 0.45, 0.4)), (0.6, 0.09, (0.88, 0.62, 0.34)))):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.028, depth=h, location=(x, 0.40, 0.339 + h / 2), vertices=28); j = bpy.context.object; j.data.materials.append(mat('jar%d' % i, c, 0.28, **{'Coat Weight': 0.5})); [setattr(p, 'use_smooth', True) for p in j.data.polygons]
bpy.ops.mesh.primitive_cylinder_add(radius=0.004, depth=0.2, location=(0.12, 0.44, 0.66), vertices=12); sp = bpy.context.object; sp.data.materials.append(m_metal)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.03, location=(0.12, 0.44, 0.545)); sp2 = bpy.context.object; sp2.scale = (1, 0.35, 1.3); sp2.data.materials.append(m_metal)
# the recipe card pinned to the wall, with "1/2" circled in red
bpy.ops.mesh.primitive_plane_add(size=1, location=(CARD[0], 0.43, CARD[1] + 0.05)); card = bpy.context.object; card.name = 'card'; card.data.materials.append(m_card)
card.rotation_euler = (math.pi / 2, math.radians(-3), 0); card.scale = (0.23, 0.30, 1)
font = bpy.data.fonts.load(FONT) if FONT and os.path.exists(FONT) else None
def label(txt, x, z, size, m=m_text, align='LEFT'):
    c = bpy.data.curves.new('t', 'FONT'); c.body = txt; c.size = size; c.align_x = align; c.extrude = 0.0006
    if font: c.font = font
    o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    o.location = (CARD[0] + x, 0.425, CARD[1] + 0.05 + z); o.rotation_euler = (math.pi / 2, math.radians(-3), 0)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); o.select_set(False); return o
label('COOKIES', 0, 0.115, 0.028, m_red, 'CENTER')
label('2 eggs', -0.085, 0.07, 0.021); label('1 cup flour', -0.085, 0.035, 0.021); label('1/2 cup milk', -0.085, -0.002, 0.026, m_red); label('stir 2 min', -0.085, -0.04, 0.021)
bpy.ops.mesh.primitive_torus_add(major_radius=0.012, minor_radius=0.0009, location=(CARD[0] - 0.085 + 0.0125, 0.4245, CARD[1] + 0.05 - 0.001), major_segments=48, minor_segments=8)
ring = bpy.context.object; ring.rotation_euler = (math.pi / 2, math.radians(-3), 0); ring.scale = (1.35, 1, 1.5); ring.data.materials.append(m_red)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.007, location=(CARD[0], 0.4235, CARD[1] + 0.05 + 0.135)); bpy.context.object.data.materials.append(m_red)

# a wooden spoon and a salt jar in the foreground: an out-of-focus near plane the camera can move behind
bpy.ops.mesh.primitive_cylinder_add(radius=0.0085, depth=0.3, location=(-0.17, -0.36, 0.009), rotation=(0, math.pi / 2, math.radians(12)), vertices=16); fg1 = bpy.context.object; fg1.data.materials.append(m_wood)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.04, location=(-0.3, -0.355, 0.011)); fg2 = bpy.context.object; fg2.scale = (1.2, 0.8, 0.28); fg2.rotation_euler = (0, 0, math.radians(12)); fg2.data.materials.append(m_wood)
bpy.ops.mesh.primitive_cylinder_add(radius=0.03, depth=0.08, location=(0.2, -0.3, 0.04), vertices=28); fg3 = bpy.context.object; fg3.data.materials.append(m_jar)
for _o in (fg1, fg2, fg3):
    for _p in _o.data.polygons: _p.use_smooth = True

# ---------- Pip ----------
def egg_mesh():
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=40, radius=1.0)
    for v in bm.verts:
        u = v.co.z; rf = 1 - 0.16 * u
        v.co.x *= 0.11 * rf; v.co.y *= 0.11 * rf; v.co.z *= 0.135
    me = bpy.data.meshes.new('egg'); bm.to_mesh(me); bm.free(); return me
def rx_at(z):  # egg radius at body-local height z (the profile of the deformed sphere)
    u = max(-1.0, min(1.0, z / 0.135))
    return 0.11 * (1 - 0.16 * u) * math.sqrt(max(0.0, 1 - u * u))
def surf_y(x, z):  # front surface depth at (x, z), negative = toward the camera
    r = rx_at(z)
    return -math.sqrt(max(0.0, r * r - x * x))

hip = empty('hip'); body = empty('body', hip, (0, 0, 0.135))
egg = link(bpy.data.objects.new('egg', egg_mesh()), m_shell); egg.parent = body
EYE_Z = 0.004; EYE_X = 0.047
eyes = {}
for s in (-1, 1):
    ey = surf_y(EYE_X, EYE_Z) + 0.0045
    white = sphere('eyeW%d' % s, 1.0, m_white, (s * EYE_X, ey, EYE_Z), (0.03, 0.015, 0.038)); white.parent = body
    pup = sphere('pupil%d' % s, 1.0, m_pupil, (0, 0, 0), (0.0205, 0.008, 0.027)); pup.parent = body
    lid = sphere('lid%d' % s, 1.0, m_shell, (s * EYE_X, ey - 0.002, EYE_Z), (0.032, 0.006, 0.04)); lid.parent = body
    brow = new_mesh_obj('brow%d' % s, m_ink); brow.parent = body
    blush = sphere('blush%d' % s, 1.0, m_blush, (s * 0.078, surf_y(0.078, -0.034) + 0.0015, -0.034), (0.016, 0.003, 0.009)); blush.parent = body
    eyes[s] = dict(white=white, pup=pup, lid=lid, brow=brow, c=Vector((s * EYE_X, ey, EYE_Z)))
mouth = new_mesh_obj('mouth', m_ink); mouth.parent = body
mouth_open = sphere('mouthO', 1.0, m_pupil, (0, surf_y(0, -0.045) + 0.002, -0.05), (0.001, 0.001, 0.001)); mouth_open.parent = body
band = bpy.data.objects.new('band', bpy.data.meshes.new('band')); bm = bmesh.new(); bmesh.ops.create_circle(bm, segments=64, radius=1.0); bm.to_mesh(band.data); bm.free(); link(band, m_band, False); band.parent = body
# the headband is a lathe of a small circle around the egg at body-local z = 0.083
def build_band():
    me = band.data; me.clear_geometry(); zc = 0.078; R = rx_at(zc) + 0.0015; r = 0.0105; verts, faces = [], []
    NU, NV = 64, 10
    for i in range(NU):
        a = 2 * math.pi * i / NU
        for j in range(NV):
            b = 2 * math.pi * j / NV
            rad = R + r * math.cos(b); verts.append((rad * math.cos(a), rad * math.sin(a), zc + r * 0.9 * math.sin(b)))
    for i in range(NU):
        for j in range(NV):
            a0 = i * NV + j; a1 = ((i + 1) % NU) * NV + j; a2 = ((i + 1) % NU) * NV + (j + 1) % NV; a3 = i * NV + (j + 1) % NV
            faces.append((a0, a1, a2, a3))
    me.from_pydata(verts, [], faces); me.update()
    for p in me.polygons: p.use_smooth = True
build_band()
knot = sphere('knot', 0.011, m_band, (-rx_at(0.078) - 0.004, 0.014, 0.078), (1, 1, 1)); knot.parent = body
tails = [new_mesh_obj('tail%d' % i, m_band) for i in range(2)]
# overlapping action: the band tails trail the knot on a spring, solved for the whole beat up front
arms = {s: new_mesh_obj('arm%d' % s, m_ink) for s in (-1, 1)}
hands = {s: sphere('hand%d' % s, 0.021, m_shell, scale=(1, 0.9, 1)) for s in (-1, 1)}
thumbs = {s: sphere('thumb%d' % s, 0.009, m_shell) for s in (-1, 1)}
legs = {s: new_mesh_obj('leg%d' % s, m_ink) for s in (-1, 1)}
feet = {s: sphere('foot%d' % s, 0.02, m_ink, scale=(1.1, 1.5, 0.55)) for s in (-1, 1)}

def body_matrix(i):
    p = FR[i]['pip']
    s = p['squash']; sxy = 1 / math.sqrt(1 + s)
    T = Matrix.Translation(Vector((p['x'], 0.0, 0.03 + p['lift'])))
    R = Euler((0, p['lean'] * math.pi / 180, p['yawDeg'] * math.pi / 180), 'ZYX').to_matrix().to_4x4()
    S = Matrix.Diagonal((sxy, sxy, 1 + s, 1))
    return T @ R @ S
BODY_LOCAL = Matrix.Translation(Vector((0, 0, 0.135)))

# precompute: tail springs (world) and foot placement
def precompute():
    n = len(FR); tail = [[None] * 2 for _ in range(n)]; foot = [dict() for _ in range(n)]
    vel = [Vector((0, 0, 0)), Vector((0, 0, 0))]; pos = None
    fx = {-1: FR[0]['pip']['x'] - 0.05, 1: FR[0]['pip']['x'] + 0.05}; stepping = {-1: None, 1: None}
    for i in range(n):
        M = body_matrix(i) @ BODY_LOCAL
        kn = M @ Vector((-rx_at(0.078) - 0.004, 0.014, 0.078 - 0.135))
        rest = [Vector((-0.02, 0.05, -0.05)), Vector((-0.016, 0.05, -0.012))]
        if pos is None: pos = [kn + r for r in rest]
        for t in range(2):
            target = kn + M.to_3x3() @ rest[t]
            acc = (target - pos[t]) * 900.0 - vel[t] * 22.0
            for _ in range(4):
                vel[t] += acc * (1 / 30 / 4); pos[t] += vel[t] * (1 / 30 / 4)
            tail[i][t] = (kn.copy(), pos[t].copy())
        bx = FR[i]['pip']['x']
        for s in (-1, 1):
            tx = bx + s * 0.05 + FR[i]['pip']['lean'] * 0.0015
            st = stepping[s]
            if st is None and abs(fx[s] - tx) > 0.05: stepping[s] = (fx[s], tx, 0)
            if stepping[s] is not None:
                a, b, k = stepping[s]; k += 1; u = min(1, k / 5); fx[s] = a + (b - a) * (u * u * (3 - 2 * u))
                foot[i][s] = (fx[s], 0.025 * math.sin(math.pi * u))
                stepping[s] = None if u >= 1 else (a, b, k)
            else:
                foot[i][s] = (fx[s], 0.0)
    return tail, foot
TAIL, FOOT = precompute()

# ---------- cup, bowl, liquids ----------
cup = empty('cup')
def tube_wall():
    bm = bmesh.new(); prof = [(CUP['radius'] * 0.98, 0.0), (CUP['radius'], 0.002), (CUP['radius'], CUP['height']), (CUP['radius'] * 1.03, CUP['height'] + 0.001), (CUP['radius'] * 0.96, CUP['height']), (CUP['radius'] * 0.97, 0.004), (0.0, 0.004)]
    vs = [bm.verts.new((r, 0, z)) for r, z in prof]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=2 * math.pi, steps=48)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    me = bpy.data.meshes.new('cupwall'); bm.to_mesh(me); bm.free(); return me
cupwall = link(bpy.data.objects.new('cupwall', tube_wall()), m_glass); cupwall.parent = cup
for z, w in ((0.39 * CUP['height'], 0.0006), (0.78 * CUP['height'], 0.0009)):
    bpy.ops.mesh.primitive_torus_add(major_radius=CUP['radius'] * 1.004, minor_radius=w, location=(0, 0, z), major_segments=48, minor_segments=6); t = bpy.context.object; t.data.materials.append(m_mark); t.parent = cup
bpy.ops.mesh.primitive_torus_add(major_radius=0.017, minor_radius=0.0034, location=(-(CUP['radius'] + 0.012), 0, CUP['height'] * 0.5), major_segments=32, minor_segments=8); hnd = bpy.context.object; hnd.rotation_euler = (math.pi / 2, 0, 0); hnd.data.materials.append(m_glass); hnd.parent = cup
liq = new_mesh_obj('liquid', m_milk); liq.parent = cup
def build_liquid(L, tilt, slosh):
    """Milk in the cup as a height-field on the disc: each column rises to the world plane y = L (+ slosh slope), clamped to the walls."""
    R = CUP['radius'] * 0.965; h = CUP['height']; c, s = math.cos(tilt), math.sin(tilt)
    NR, NP = 10, 40; verts, faces = [], []
    def top(x, y):
        plane = L + slosh * (x * c)
        a = (plane + x * s) / c
        return max(0.0015, min(h - 0.002, a))
    for i in range(NR + 1):
        r = R * i / NR
        for j in range(NP):
            ph = 2 * math.pi * j / NP; x, y = r * math.cos(ph), r * math.sin(ph); verts.append((x, y, top(x, y)))
    for i in range(NR):
        for j in range(NP):
            a0 = i * NP + j; a1 = i * NP + (j + 1) % NP; faces.append((a0, a1, a1 + NP, a0 + NP))
    base = len(verts)
    for j in range(NP):  # skirt down the wall and a floor
        ph = 2 * math.pi * j / NP; verts.append((R * math.cos(ph), R * math.sin(ph), 0.002))
    for j in range(NP):
        a0 = NR * NP + j; a1 = NR * NP + (j + 1) % NP; faces.append((a0, a1, base + (j + 1) % NP, base + j))
    verts.append((0, 0, 0.002)); cidx = len(verts) - 1
    for j in range(NP): faces.append((cidx, base + (j + 1) % NP, base + j))
    me = liq.data; me.clear_geometry(); me.from_pydata(verts, [], faces); me.update()
    for p in me.polygons: p.use_smooth = True

bowl_bm = bmesh.new()
prof = [(0.0, 0.0), (0.045, 0.0), (0.076, 0.012), (0.096, 0.042), (0.102, 0.066), (0.095, 0.067), (0.089, 0.048), (0.07, 0.02), (0.0, 0.011)]
vs = [bowl_bm.verts.new((r, 0, z)) for r, z in prof]; es = [bowl_bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
bmesh.ops.spin(bowl_bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=2 * math.pi, steps=64); bmesh.ops.remove_doubles(bowl_bm, verts=bowl_bm.verts, dist=1e-5)
bme = bpy.data.meshes.new('bowl'); bowl_bm.to_mesh(bme); bowl_bm.free()
bowl = link(bpy.data.objects.new('bowl', bme), m_bowl); bowl.location = (BOWL['x'], 0, 0)
bowl_liq = sphere('bowlLiq', 1.0, m_milk, (BOWL['x'], 0, 0.02), (0.07, 0.07, 0.003), seg=48, ring=8)
flour = sphere('flour', 1.0, mat('flour', (0.96, 0.93, 0.86), 0.9), (BOWL['x'] - 0.02, 0.01, 0.025), (0.045, 0.04, 0.016), seg=32, ring=12)
stream = new_mesh_obj('stream', m_milk)
# droplets: a pooled set of spheres, positions solved ballistically for the whole beat up front
NDROP = 90; drops = [sphere('drop', 0.0035, m_milk, seg=10, ring=6) for _ in range(NDROP)]
def drop_sim():
    import random; rnd = random.Random(7); live = []; plan = [[] for _ in FR]; g = 9.81
    for i, fr in enumerate(FR):
        if fr['stream'] and fr['flow'] > 0.12:
            lx = fr['stream'][-1]
            for _ in range(2):
                a = rnd.uniform(0, 2 * math.pi); sp = rnd.uniform(0.05, 0.16) * (0.5 + fr['flow'])
                live.append([Vector((lx[0], lx[2], lx[1])), Vector((sp * math.cos(a), sp * math.sin(a), rnd.uniform(0.16, 0.4))), 0])
        if i > 0 and FR[i - 1]['t'] < 3.05 <= fr['t']:
            for _ in range(10):  # the catch jolts a few drops over the rim
                lp = fr['cup']['lip']
                live.append([Vector((lp[0], 0, lp[1])), Vector((rnd.uniform(0.05, 0.3), rnd.uniform(-0.12, 0.12), rnd.uniform(0.15, 0.5))), 0])
        nxt = []
        for p in live:
            for _ in range(2):
                p[1].z -= g * (1 / 60); p[0] += p[1] * (1 / 60)
            floor = 0.07 if (abs(p[0].x - BOWL['x']) < 0.09 and abs(p[0].y) < 0.09) else 0.0
            floor = 0.021 + FR[i]['bowlLevel'] * 0.0 if floor else 0.0
            if p[0].z > floor + 0.002 or p[1].z > 0: nxt.append(p); plan[i].append(p[0].copy())
        live = nxt[-NDROP:]
    return plan
DROPS = drop_sim()

# ---------- lights, camera ----------
def area(name, loc, target, energy, size, color):
    d = bpy.data.lights.new(name, 'AREA'); d.energy = energy; d.size = size; d.color = color
    o = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(o); o.location = loc
    q = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y'); o.rotation_euler = q.to_euler(); return o
area('key', (-0.55, -0.75, 0.75), (0.0, 0.0, 0.18), 32, 0.7, (1.0, 0.92, 0.82))
area('rim', (0.55, 0.65, 0.62), (0.0, 0.0, 0.2), 45, 0.35, (0.75, 0.88, 1.0))
area('fill', (0.45, -0.9, 0.25), (0.05, 0.0, 0.15), 7, 1.2, (1.0, 0.95, 0.9))
area('wallwash', (0.2, -0.1, 0.9), (0.1, 0.45, 0.4), 5, 0.8, (0.85, 1.0, 0.95))
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
bgn = sc.world.node_tree.nodes['Background']; bgn.inputs['Color'].default_value = (0.05, 0.1, 0.1, 1); bgn.inputs['Strength'].default_value = 0.25
cam_d = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cam_d); bpy.context.collection.objects.link(cam); sc.camera = cam
cam_d.sensor_fit = 'VERTICAL'; cam_d.angle = math.radians(BAKE['frames'][0]['camera']['fovDeg']); cam_d.dof.use_dof = True; cam_d.dof.aperture_fstop = 2.0; cam_d.clip_start = 0.05

# ---------- per-frame update ----------
def arm_pts(S, H, bend):
    L = 0.21; d = (H - S).length; mid = (S + H) / 2
    sag = math.sqrt(max(0.0, (L / 2) ** 2 - (d / 2) ** 2)) * 0.9
    c = mid + bend * sag
    return [S.lerp(c, u).lerp(c.lerp(H, u), u) for u in [i / 10 for i in range(11)]]

def update(scene):
    i = max(0, min(len(FR) - 1, scene.frame_current - 1)); fr = FR[i]; p = fr['pip']
    M = body_matrix(i); hip.matrix_world = M; body.location = (0, 0, 0.135)
    bw = M @ BODY_LOCAL
    # eyes: pupils look at the gaze point, lids carry the open/closed read
    g = W(fr['gaze']); open_ = p['eyeOpen']; close = max(0.0, min(1.0, 1 - open_)); wide = max(0.0, open_ - 1.0)
    for s, e in eyes.items():
        sq = max(0.12, min(1.15, open_ if open_ < 1 else 1 + 0.15 * (open_ - 1)))  # a blink or a heavy-lidded look squashes the eye about its lower edge
        ec = e['c']; ew = bw @ ec; d = (g - ew).normalized(); dl = (bw.to_3x3().inverted() @ d).normalized()
        if dl.y > -0.62: dl.y = -0.62; dl.normalize()
        e['pup'].location = ec + Vector((dl.x * 0.022, dl.y * 0.0085, dl.z * 0.028 * sq - 0.038 * (1 - sq) * 0.55)); e['pup'].scale = (0.0205, 0.008, 0.027 * min(1.0, 0.55 + 0.6 * sq))
        e['pup'].rotation_euler = (0, 0, 0)
        e['lid'].scale = (1e-5, 1e-5, 1e-5)
        e['white'].scale = (0.03, 0.015, 0.038 * sq); e['white'].location = ec + Vector((0, 0, -0.038 * (1 - sq) * 0.55))
        iz = 0.064 + 0.014 * p['brow'] + 0.020 * p['worry'] + 0.012 * wide; oz = 0.062 + 0.006 * p['brow'] - 0.010 * p['worry'] + 0.008 * wide
        ix = s * 0.02; ox = s * 0.066
        pts = []
        for u in [k / 6 for k in range(7)]:
            x = ix + (ox - ix) * u; z = iz + (oz - iz) * u + 0.008 * math.sin(math.pi * u)
            pts.append(Vector((x, surf_y(x, z) - 0.003, z)))
        set_tube(e['brow'], pts, [0.0045] * 7, 8)
    # mouth: a curve (smile/frown) or an open ellipse as the jaw drops
    cz = -0.05; pts = []
    for u in [k / 8 for k in range(9)]:
        x = (u - 0.5) * 0.05; z = cz + 0.012 * p['mouth'] * ((2 * u - 1) ** 2) - 0.006 * p['mouth']
        pts.append(Vector((x, surf_y(x, z) - 0.002, z)))
    jaw = p['jaw']
    set_tube(mouth, pts if jaw < 0.3 else [], [0.0035] * 9, 8)
    mouth_open.scale = (0.008 + 0.006 * jaw, 0.004, 0.003 + 0.016 * jaw) if jaw >= 0.3 else (0.0005, 0.0005, 0.0005)
    mouth_open.location = (0, surf_y(0, cz) + 0.0015, cz)
    # band tails
    for t in range(2):
        a, b = TAIL[i][t]
        set_tube(tails[t], [a, a.lerp(b, 0.5) + Vector((0, 0, 0.004)), b], [0.0125, 0.0115, 0.009], 8)
        tails[t].matrix_world = Matrix.Identity(4)
    # arms (rubber hose), hands, legs, feet
    cb = fr['cup']['base']; ct = fr['cup']['tilt']
    cup.location = W((cb[0], cb[1], 0)); cup.rotation_euler = (0, ct, 0)
    for s, key in ((1, 'handR'), (-1, 'handL')):
        S = bw @ Vector((s * 0.103, -0.012, 0.012)); H = W((fr[key][0], fr[key][1], -0.045 if s == -1 else -0.02))
        bend = Vector((0.25 * s, 0.25, -1.0)).normalized()
        pts = arm_pts(S, H, bend); set_tube(arms[s], pts, [0.0105] * 11, 8); arms[s].matrix_world = Matrix.Identity(4)
        hands[s].location = H; thumbs[s].location = H + Vector((0.012 * s * -1, -0.013, 0.012))
    for s in (-1, 1):
        fxp, fz = FOOT[i][s]; F = Vector((fxp, -0.01, 0.012 + fz)); Hh = bw @ Vector((s * 0.045, -0.01, -0.12))
        mid = (Hh + F) / 2 + Vector((0.0, -0.012, 0.004))
        set_tube(legs[s], [Hh, mid, F + Vector((0, 0, 0.004))], [0.0085, 0.0085, 0.0085], 8); legs[s].matrix_world = Matrix.Identity(4)
        feet[s].location = F + Vector((0, -0.012, -0.002))
    # liquids
    build_liquid(fr['liquidLevel'] - cb[1], ct, fr['cup']['slosh'])
    st = fr['stream']
    if st:
        pts = [W(q) for q in st]; wd = fr['streamWidth']; set_tube(stream, pts, [wd * (1 - 0.35 * k / (len(pts) - 1)) for k in range(len(pts))], 8)
    else: set_tube(stream, [], [], 8)
    lvl = 0.012 + fr['bowlLevel']; bowl_liq.location = (BOWL['x'], 0, lvl); bowl_liq.scale = (0.056 + lvl * 1.6, 0.056 + lvl * 1.6, 0.0035)
    flour.scale = (0.045, 0.04, max(0.001, 0.016 - fr['bowlLevel'] * 0.6))
    for k, d in enumerate(drops):
        if k < len(DROPS[i]): d.location = DROPS[i][k]; d.scale = (1, 1, 1)
        else: d.scale = (0, 0, 0)
    # camera
    cam.location = W(fr['camPos']); q = (W(fr['camTarget']) - cam.location).to_track_quat('-Z', 'Y'); cam.rotation_euler = q.to_euler()
    cam_d.dof.focus_distance = max(0.1, fr['focusDistance']); cam_d.angle = math.radians(fr['camera']['fovDeg'])

bpy.app.handlers.frame_change_pre.clear(); bpy.app.handlers.frame_change_pre.append(update)
sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 95
os.makedirs(OUT, exist_ok=True); sc.render.filepath = os.path.join(OUT, 'f_')
sc.frame_start, sc.frame_end = F0, F1
if '--still' in argv:
    sc.frame_set(F0); sc.render.filepath = os.path.join(OUT, 'still_%04d.jpg' % F0); bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
