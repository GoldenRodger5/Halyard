"""Shared Blender helpers for Halyard 3D scenes: principled materials, procedural bump, tubes, spheres, empties, text.
Procedural only: no downloaded model, HDRI or texture."""
import bpy, bmesh, math, os
from mathutils import Vector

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

def noise_bump(m, scale=300, strength=0.05):
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 6
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = strength
    nt.links.new(n.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])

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

def box(name, size, loc, m, rot=(0, 0, 0), parent=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me), m, smooth=False); o.scale = size; o.location = loc; o.rotation_euler = rot
    if parent: o.parent = parent
    return o

def cyl(name, r, h, loc, m, rot=(0, 0, 0), seg=32, parent=None):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=h)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me), m); o.location = loc; o.rotation_euler = rot
    if parent: o.parent = parent
    return o

def empty(name, parent=None, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o); o.location = loc
    if parent: o.parent = parent
    return o

def set_tube(obj, pts, radii, sides=10, cap=True):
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

def set_ribbon(obj, pts, widths, up=(0, 0, 1)):
    """A flat strip along a path (a headband tail, a scarf): width across `up`'s cross with the path tangent, so the strip faces the camera when `up` is the view axis."""
    me = obj.data; me.clear_geometry()
    if not pts or len(pts) < 2: return
    verts, faces = [], []; U = Vector(up)
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); side = t.cross(U)
        side = side.normalized() if side.length > 1e-6 else Vector((1, 0, 0))
        verts.append(p + side * widths[i] / 2); verts.append(p - side * widths[i] / 2)
    for i in range(len(pts) - 1):
        a = 2 * i; faces.append((a, a + 1, a + 3, a + 2))
    me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    for q in me.polygons: q.use_smooth = True

def polygon(name, pts, m, loc=(0, 0, 0), extrude=0.004):
    """A flat extruded polygon in the XZ plane (x right, z up), for silhouettes and cutouts."""
    bm = bmesh.new(); vs = [bm.verts.new((x, 0, z)) for x, z in pts]; bm.faces.new(vs)
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=extrude)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me), m, smooth=False); o.location = loc; return o

def text(font, txt, loc, size, m, rot=(math.pi / 2, 0, 0), align='LEFT'):
    c = bpy.data.curves.new('t', 'FONT'); c.body = txt; c.size = size; c.align_x = align; c.extrude = 0.0006
    if font: c.font = font
    o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    o.location = loc; o.rotation_euler = rot
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); o.select_set(False); return o

def area_light(name, loc, target, energy, size, color, shape='RECTANGLE'):
    d = bpy.data.lights.new(name, 'AREA'); d.energy = energy; d.size = size; d.color = color; d.shape = 'SQUARE'
    o = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o

def spot_light(name, loc, target, energy, angle_deg, blend, radius, color):
    d = bpy.data.lights.new(name, 'SPOT'); d.energy = energy; d.spot_size = math.radians(angle_deg); d.spot_blend = blend; d.shadow_soft_size = radius; d.color = color
    o = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
