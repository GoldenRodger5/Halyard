"""Pip, a real rig for Blender: parented, pivoted body parts with articulated two-bone arms and legs, a squashable egg body with
lean and pitch, eyes that track a gaze point, brows, a mouth, a headband, and a face that can take frosting and a cherry.
Every pose is a number the bake supplies (hip-local joint and hand positions solved by twoBoneIK3 in TypeScript); nothing here has timing.

Frame of reference (Pip local, 'hip' space): origin on the floor under the body, x to his right-of-frame at yaw 0, y away from the camera
at yaw 0 (he FACES -y), z up. World is Blender world (x right, y depth, z up). Body centre rests 0.215 above the floor; the egg is
0.22 wide and 0.27 tall; the whole character is about 0.35 tall.
"""
import bpy, bmesh, math
from mathutils import Vector, Quaternion, Euler

BODY_Z = 0.215
BAND_Z, BAND_H = 0.098, 0.024
EGG_RX, EGG_RZ = 0.11, 0.135
INK = (0.19, 0.13, 0.22)

def make_mats(mat, noise_bump):
    m = {}
    m['shell'] = mat('shell', (0.93, 0.80, 0.58), 0.32, **{'Subsurface Weight': 0.12, 'Subsurface Radius': (0.8, 0.35, 0.2), 'Coat Weight': 0.35, 'Coat Roughness': 0.2, 'Specular IOR Level': 0.6})
    noise_bump(m['shell'], 420, 0.035)
    m['band'] = mat('band', (0.93, 0.42, 0.18), 0.5, **{'Sheen Weight': 0.4})
    m['ink'] = mat('ink', INK, 0.4, **{'Coat Weight': 0.2})
    m['white'] = mat('eyewhite', (0.93, 0.92, 0.88), 0.12, **{'Coat Weight': 0.8, 'Coat Roughness': 0.05})
    m['eye'] = mat('eye', (0.06, 0.04, 0.09), 0.55)
    m['glint'] = mat('glint', (1.0, 1.0, 0.98), 0.3)
    m['hull'] = mat('hull', INK, 0.9)
    m['hull'].use_backface_culling = True
    m['pupil'] = mat('pupil', (0.05, 0.03, 0.07), 0.05, **{'Coat Weight': 1.0, 'Coat Roughness': 0.02})
    m['blush'] = mat('blush', (0.95, 0.55, 0.50), 0.6)
    m['frost'] = mat('frost', (0.98, 0.80, 0.86), 0.35, **{'Subsurface Weight': 0.3, 'Coat Weight': 0.3})
    m['cherry'] = mat('cherry', (0.55, 0.02, 0.05), 0.12, **{'Coat Weight': 1.0, 'Coat Roughness': 0.03})
    return m

class Pip:
    def __init__(self, link, mats, empty, sphere, new_mesh_obj, set_tube, rx_at, surf_y):
        self.link, self.m, self.empty, self.sphere, self.new_mesh_obj, self.set_tube, self.rx_at, self.surf_y = link, mats, empty, sphere, new_mesh_obj, set_tube, rx_at, surf_y
        m = mats
        self.root = empty('pipRoot'); self.hip = empty('pipHip', self.root); self.body = empty('pipBody', self.hip, (0, 0, BODY_Z))
        egg = self._egg(); self.egg = link(bpy.data.objects.new('egg', egg), m['shell']); self.egg.parent = self.body
        hull = self._hull(egg, 0.0048); self.hull = link(bpy.data.objects.new('eggHull', hull), m['hull']); self.hull.parent = self.body; self.hull.visible_shadow = False
        EYE_Z, EYE_X = -0.014, 0.05
        self.eyes = {}
        for s in (-1, 1):
            ey = surf_y(EYE_X, EYE_Z) + 0.0045
            white = sphere('eyeW%d' % s, 1.0, m['eye'], (s * EYE_X, ey, EYE_Z), (0.018, 0.012, 0.026)); white.parent = self.body
            pup = sphere('pupil%d' % s, 1.0, m['pupil'], (0, 0, 0), (0.0006, 0.0006, 0.0006)); pup.parent = self.body
            glint = sphere('glint%d' % s, 0.0058, m['glint'], (0, 0, 0)); glint.parent = self.body
            brow = new_mesh_obj('brow%d' % s, m['ink']); brow.parent = self.body
            blush = sphere('blush%d' % s, 1.0, m['blush'], (s * 0.078, surf_y(0.078, -0.044) + 0.0015, -0.044), (0.016, 0.003, 0.009)); blush.parent = self.body
            frost = sphere('frostC%d' % s, 1.0, m['frost'], (s * 0.07, surf_y(0.07, -0.03) - 0.004, -0.03), (0.001, 0.001, 0.001)); frost.parent = self.body
            self.eyes[s] = dict(white=white, pup=pup, glint=glint, brow=brow, blush=blush, frost=frost, c=Vector((s * EYE_X, ey, EYE_Z)))
        self.mouth = new_mesh_obj('mouth', m['ink']); self.mouth.parent = self.body
        self.mouth_open = sphere('mouthO', 1.0, m['pupil'], (0, surf_y(0, -0.062) + 0.002, -0.062), (0.001, 0.001, 0.001)); self.mouth_open.parent = self.body
        self.frost_chin = sphere('frostChin', 1.0, m['frost'], (0, surf_y(0, -0.075) - 0.004, -0.075), (0.001, 0.001, 0.001)); self.frost_chin.parent = self.body
        self.frost_brow = sphere('frostTop', 1.0, m['frost'], (0.03, surf_y(0.03, 0.05) - 0.004, 0.05), (0.001, 0.001, 0.001)); self.frost_brow.parent = self.body
        self.cherry = sphere('cherry', 0.016, m['cherry'], (0.0, 0.0, EGG_RZ + 0.01), (0.001, 0.001, 0.001)); self.cherry.parent = self.body
        self.cherry_stem = new_mesh_obj('cherryStem', m['ink']); self.cherry_stem.parent = self.body
        band = bpy.data.objects.new('band', bpy.data.meshes.new('band')); link(band, m['band'], False); band.parent = self.body; self._band(band)
        self.knot = sphere('knot', 0.0125, m['band'], (-rx_at(BAND_Z) - 0.006, 0.014, BAND_Z), (1.0, 0.8, 1.15)); self.knot.parent = self.body
        self.tails = [new_mesh_obj('tail%d' % i, m['band']) for i in range(2)]
        # limbs: a joint empty at the root of each limb, an upper bone mesh down its -Z, a child joint empty at the end of it for the lower bone
        self.arms = {s: self._limb('arm%d' % s, 0.0105, 0.095, 0.095, m['ink'], hand=True) for s in (-1, 1)}
        self.legs = {s: self._limb('leg%d' % s, 0.0085, 0.045, 0.045, m['ink'], foot=True) for s in (-1, 1)}

    def _egg(self):
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=40, radius=1.0)
        for v in bm.verts:
            u = v.co.z; rf = 1 - 0.16 * u
            v.co.x *= EGG_RX * rf; v.co.y *= EGG_RX * rf; v.co.z *= EGG_RZ
        me = bpy.data.meshes.new('egg'); bm.to_mesh(me); bm.free(); return me

    def _hull(self, src, t):
        """An inverted hull: the mesh pushed out along its normals by t with its faces flipped, drawn in ink with backface culling, so the character carries an ink outline in 3D."""
        bm = bmesh.new(); bm.from_mesh(src); bm.normal_update()
        for v in bm.verts: v.co += v.normal * t
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
        me = bpy.data.meshes.new('hull'); bm.to_mesh(me); bm.free()
        for p in me.polygons: p.use_smooth = True
        return me

    def _band(self, band):
        # a flat strap hugging the shell (a raised cross-section of four rings), not a floating torus: its inner edge sits on the egg
        me = band.data; zc = BAND_Z; hh = BAND_H / 2; verts, faces = [], []; NU = 72
        prof = [(-hh, 0.0006), (-hh * 0.8, 0.0042), (hh * 0.8, 0.0042), (hh, 0.0006)]; NV = len(prof)
        for i in range(NU):
            a = 2 * math.pi * i / NU
            for dz, off in prof:
                rad = self.rx_at(zc + dz) + off; verts.append((rad * math.cos(a), rad * math.sin(a), zc + dz))
        for i in range(NU):
            for j in range(NV - 1):
                a0 = i * NV + j; a1 = ((i + 1) % NU) * NV + j; a2 = ((i + 1) % NU) * NV + j + 1; a3 = i * NV + j + 1; faces.append((a0, a1, a2, a3))
        me.from_pydata(verts, [], faces); me.update()
        for p in me.polygons: p.use_smooth = True

    def _capsule(self, name, r, l, mat):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=14, radius1=r, radius2=r, depth=l)
        for v in bm.verts: v.co.z -= l / 2  # from 0 down to -l
        for z in (0.0, -l):
            bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=8, radius=r, matrix=__import__('mathutils').Matrix.Translation((0, 0, z)))
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
        o = self.link(bpy.data.objects.new(name, me), mat); return o

    def _limb(self, name, r, l1, l2, mat, hand=False, foot=False):
        j1 = self.empty(name + 'J1', self.hip); b1 = self._capsule(name + 'U', r, l1, mat); b1.parent = j1
        j2 = self.empty(name + 'J2', j1, (0, 0, -l1)); b2 = self._capsule(name + 'L', r * 0.95, l2, mat); b2.parent = j2
        end = None
        if hand:
            end = self.sphere(name + 'H', 0.021, self.m['shell'], (0, 0, -l2), (1, 0.9, 1)); end.parent = j2
            hh_ = self.sphere(name + 'HO', 0.0245, self.m['hull'], (0, 0, -l2), (1, 0.9, 1)); hh_.parent = j2; hh_.visible_shadow = False
            th = self.sphere(name + 'T', 0.009, self.m['shell'], (0.012, -0.012, -l2 + 0.012)); th.parent = j2; end = (end, th)
        if foot:
            end = self.sphere(name + 'F', 0.02, self.m['ink'], (0, -0.012, -l2 - 0.004), (1.1, 1.5, 0.55)); end.parent = j2
        return dict(j1=j1, j2=j2, l1=l1, l2=l2, end=end)

    def _aim(self, obj, d):
        """Rotation that turns local -Z toward direction d (a Vector in the parent's space)."""
        q = Vector((0, 0, -1)).rotation_difference(d.normalized()); obj.rotation_mode = 'QUATERNION'; obj.rotation_quaternion = q; return q

    def pose_limb(self, limb, root, joint, hand, flip=1.0):
        R, J, H = Vector(root), Vector(joint), Vector(hand)
        limb['j1'].location = R
        q1 = self._aim(limb['j1'], J - R)
        d2 = q1.inverted() @ (H - J)
        self._aim(limb['j2'], d2)
        # keep the hand/foot upright: the thumb sits on the camera side of the hand
        return q1

    def apply(self, fr, hip_matrix_fn=None):
        p = fr['pip']; s = p['stretch']; sxy = 1 / math.sqrt(1 + s)
        self.root.location = (p['x'], p['y'], 0.0); self.root.rotation_euler = (0, 0, math.radians(p['yaw']))
        self.hip.location = (0, 0, p['lift']); self.hip.rotation_euler = (math.radians(p['pitch']), math.radians(p['lean']), 0)
        self.body.scale = (sxy, sxy, 1 + s); self.body.location = (0, 0, 0.08 + EGG_RZ * (1 + s))
        for s_, key in ((1, 'aR'), (-1, 'aL')):
            l = p['limbs'][key]; self.pose_limb(self.arms[s_], l['root'], l['joint'], l['hand'])
        for s_, key in ((1, 'fR'), (-1, 'fL')):
            l = p['limbs'][key]; self.pose_limb(self.legs[s_], l['root'], l['joint'], l['hand'])
