"""3D shots of a printed page being edited by a red pen on a kitchen table.

    PAGE_FILM=film.json python render.py page_film OUT --width 1080 --samples 24

film.json holds `page` (see paper_page.Page), `fonts`, `edits` in film seconds,
`shots` and `phones`. A shot keys the camera in page pixels: where it looks, how
many page pixels fill the width, how far it leans back and turns. Phones are
stills of a phone lying on the page, with the page as it looks at that moment;
the edit puts the recorded screen into them.
"""
import json
import math
import os
import random

import bpy
import numpy as np
from mathutils import Matrix, Vector

from kit import ball, box, empty, lathe, mat, track, tube
from paper_page import H, W, Card, Ink, Page

FILM = json.load(open(os.environ['PAGE_FILM']))
FPS = 30
U = 0.001  # one page pixel
SCREEN = 0.9  # width of the phone's screen in the scene


def at(x, y, z=0.0):
    """Page pixels to the table."""
    return Vector(((x - W / 2) * U, (H / 2 - y) * U, z))


def curl(x, y):
    """The sheet is not flat: two corners lift, and it bows a little in the middle."""
    u, v = x / (W * U) + 0.5, 0.5 - y / (H * U)
    return 0.012 + 0.10 * max(0, u - 0.72) ** 2 * max(0, v - 0.55) * 14 + 0.05 * max(0, 0.18 - u) ** 2 * max(0, 0.3 - v) * 60 + 0.006 * math.sin(3 * u + 2 * v)


def scan(file, lies, long, turn=0, over=False, bright=1.0, rough=0.42):
    """A real thing, photographed from all sides (a .glb), laid flat on the table.

    `lies` is its middle in page pixels, `long` its longest side in page pixels.
    Modelled food looks modelled. Scans: Objaverse on Hugging Face, where each has its own
    licence; skip non-commercial ones, and CC BY needs its credit in the post.
    """
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.expanduser(file))
    new = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    parts = [o for o in new if o.type == 'MESH']
    pts = np.array([o.matrix_world @ v.co for o in parts for v in o.data.vertices])
    mid = pts.mean(0)
    axes = np.linalg.eigh(np.cov((pts - mid).T))[1][:, ::-1]  # longest side first, flattest last
    if np.linalg.det(axes) < 0:
        axes[:, 2] *= -1
    if over:
        axes[:, 1:] *= -1
    flat = (pts - mid) @ axes
    size = long * U / np.ptp(flat[:, 0])
    lay = Matrix(axes.T.tolist()).to_4x4() @ Matrix.Translation(-Vector(mid))
    g = empty('scan')
    g.location = at(*lies, -float(flat[:, 2].min()) * size)
    g.rotation_euler, g.scale = (0, 0, math.radians(turn)), (size,) * 3
    for o in parts:
        o.matrix_world, world = Matrix(), lay @ o.matrix_world
        o.data.transform(world)
        o.parent = g
        for p in o.data.polygons:
            p.use_smooth = True
        for m in o.data.materials:
            b = m.node_tree.nodes.get('Principled BSDF')
            for name, v in (('Roughness', rough), ('Metallic', 0)):
                for link in list(b.inputs[name].links):
                    m.node_tree.links.remove(link)
                b.inputs[name].default_value = v
            colour = b.inputs['Base Color']
            if colour.links and bright != 1:
                n = m.node_tree.nodes.new('ShaderNodeHueSaturation')
                n.inputs['Value'].default_value = bright
                m.node_tree.links.new(colour.links[0].from_socket, n.inputs['Color'])
                m.node_tree.links.new(n.outputs[0], colour)
    return g


def wood():
    m = bpy.data.materials.new('walnut')
    m.use_nodes = True
    nt, b = m.node_tree, m.node_tree.nodes['Principled BSDF']
    N, L = nt.nodes.new, nt.links.new
    co, mp = N('ShaderNodeTexCoord'), N('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (0.55, 9.0, 1)
    warp, grain, ramp = N('ShaderNodeTexNoise'), N('ShaderNodeTexNoise'), N('ShaderNodeValToRGB')
    warp.inputs['Scale'].default_value, warp.inputs['Detail'].default_value = 1.1, 3
    warp.inputs['Distortion'].default_value = 1.4
    grain.inputs['Scale'].default_value, grain.inputs['Detail'].default_value = 9, 8
    mix = N('ShaderNodeMath')
    mix.operation = 'MULTIPLY_ADD'
    mix.inputs[1].default_value = 0.3
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.45, (0.035, 0.016, 0.008, 1)
    e[1].position, e[1].color = 0.9, (0.20, 0.095, 0.045, 1)
    mid = e.new(0.66)
    mid.color = (0.10, 0.045, 0.021, 1)
    L(co.outputs['Object'], mp.inputs['Vector'])
    for n in (warp, grain):
        L(mp.outputs['Vector'], n.inputs['Vector'])
    L(grain.outputs[0], mix.inputs[0])
    L(warp.outputs[0], mix.inputs[2])
    L(mix.outputs[0], ramp.inputs[0])
    L(ramp.outputs[0], b.inputs['Base Color'])
    bp = N('ShaderNodeBump')
    bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = 0.25, 0.01
    L(mix.outputs[0], bp.inputs['Height'])
    L(bp.outputs[0], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = 0.42
    b.inputs['Coat Weight'].default_value = 0.15
    return m


class Stage:
    def __init__(self):
        sc = bpy.context.scene
        sc.camera.data.shift_y = 0
        # Paper should look like paper and the ink like ink, so no film curve.
        sc.view_settings.view_transform = 'Standard'
        sc.view_settings.look = 'None'
        sc.view_settings.exposure = 0
        self.page = (Card if FILM['page'].get('kind') == 'card' else Page)(FILM['page'], FILM['fonts'])
        self.ink = Ink(self.page, FILM['edits'])
        self.light()
        plane = lambda s, m, z: (bpy.ops.mesh.primitive_plane_add(size=s, location=(0, 0, z)), bpy.context.object.data.materials.append(m))
        plane(14, wood(), -0.01)
        self.sheet()
        {'cook': self.crumbs, 'bake': self.baking}[FILM.get('dressing', 'cook')]()
        self.pen_parts()
        self.phone_parts()

    def light(self):
        w = bpy.data.worlds.new('room')
        bpy.context.scene.world = w
        w.use_nodes = True
        w.node_tree.nodes['Background'].inputs[0].default_value = (0.86, 0.86, 0.9, 1)
        w.node_tree.nodes['Background'].inputs[1].default_value = 0.27
        s = bpy.data.lights.new('sun', 'SUN')
        s.energy, s.angle, s.color = 3.5, math.radians(2.6), (1.0, 0.86, 0.68)
        o = bpy.data.objects.new('sun', s)
        bpy.context.scene.collection.objects.link(o)
        self.sunward = Vector((-0.62, 0.62, 0.72)).normalized()
        o.rotation_euler = self.sunward.to_track_quat('Z', 'Y').to_euler()
        # A window with one bar each way, and a plant on its sill, between the sun and the table.
        dark = mat('frame', (0.02, 0.02, 0.02), 1)
        g = empty('window')
        for loc, size in [((-3.6, 0, 0), (3.4, 9, 0.02)), ((3.9, 0, 0), (3.4, 9, 0.02)), ((0, 4.6, 0), (9, 3.4, 0.02)), ((0, -4.5, 0), (9, 3.4, 0.02)), ((-0.95, 0, 0), (0.11, 9, 0.02)), ((0, 1.25, 0), (9, 0.11, 0.02))]:
            box(loc, size, dark, 0, g)
        r = random.Random(4)
        for i in range(13):
            leaf = ball((-1.75 + r.uniform(-0.35, 0.75), -2.5 + r.uniform(-0.2, 1.5), 0), (0.10, 0.30, 0.01), dark, g, 12)
            leaf.rotation_euler = (0, 0, r.uniform(-1.4, 1.4))
        g.location = self.sunward * 6
        g.rotation_euler = o.rotation_euler
        for q in g.children:
            q.visible_camera = q.visible_glossy = q.visible_diffuse = False
        a = bpy.data.lights.new('fill', 'AREA')
        a.energy, a.size, a.color = 26, 5, (1, 0.9, 0.78)
        o = bpy.data.objects.new('fill', a)
        bpy.context.scene.collection.objects.link(o)
        o.location = (2.6, -1.5, 4)
        o.rotation_euler = (Vector((0, 0, 0)) - o.location).to_track_quat('-Z', 'Y').to_euler()

    def sheet(self):
        n, m = 48, 68
        v = [((i / n - 0.5) * W * U, (0.5 - j / m) * H * U) for j in range(m + 1) for i in range(n + 1)]
        f = [(j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1) for j in range(m) for i in range(n)]
        me = bpy.data.meshes.new('sheet')
        me.from_pydata([(x, y, curl(x, y)) for x, y in v], [], f)
        uv = me.uv_layers.new()
        for poly in me.polygons:
            poly.use_smooth = True
            for li in poly.loop_indices:
                k = me.loops[li].vertex_index
                uv.data[li].uv = ((k % (n + 1)) / n, 1 - (k // (n + 1)) / m)
        o = bpy.data.objects.new('sheet', me)
        bpy.context.scene.collection.objects.link(o)
        o.modifiers.new('thick', 'SOLIDIFY').thickness = 0.004
        self.tex = self.picture(0)
        mt = bpy.data.materials.new('print')
        mt.use_nodes = True
        nt, b = mt.node_tree, mt.node_tree.nodes['Principled BSDF']
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image, t.interpolation = self.tex, 'Cubic'
        self.print_node = t
        nt.links.new(t.outputs[0], b.inputs['Base Color'])
        nz, bp = nt.nodes.new('ShaderNodeTexNoise'), nt.nodes.new('ShaderNodeBump')
        nz.inputs['Scale'].default_value, nz.inputs['Detail'].default_value = 90, 4
        bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = 0.12, 0.004
        nt.links.new(nz.outputs[0], bp.inputs['Height'])
        nt.links.new(bp.outputs[0], b.inputs['Normal'])
        b.inputs['Roughness'].default_value = 0.72
        me.materials.append(mt)
        if FILM['page'].get('kind') == 'card':
            return
        # The rest of the book, under it.
        for i, (dx, rot) in enumerate([(0.02, 0.008), (-0.015, -0.006)]):
            box((dx, -0.02 - i * 0.01, -0.001 - i * 0.004), (W * U, H * U, 0.004), mat('under', (0.85, 0.79, 0.68), 0.8), 0, None, (0, 0, rot))

    def baking(self):
        """What banana bread leaves on a table: the fruit, a photo of the loaf, a dusting of flour."""
        m = bpy.data.materials.new('snapshot')
        m.use_nodes = True
        t = m.node_tree.nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(FILM['snapshot']['file'])
        b = m.node_tree.nodes['Principled BSDF']
        m.node_tree.links.new(t.outputs[0], b.inputs['Base Color'])
        b.inputs['Roughness'].default_value = 0.28
        g = empty('snapshot')
        box((0, 0, 0), (1.06, 0.81, 0.005), mat('border', (0.9, 0.87, 0.8), 0.5), 0, g)
        bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0.0032))
        p = bpy.context.object
        p.scale, p.parent = (0.98, 0.735, 1), g
        p.data.materials.append(m)
        x, y, turn = FILM['snapshot']['lies']
        g.location, g.rotation_euler = at(x, y, 0.045), (0, math.radians(-1.5), math.radians(turn))
        for s in FILM.get('scans', []):
            scan(**s)
        r, flour = random.Random(8), mat('flour', (0.86, 0.82, 0.74), 1)
        for _ in range(420):
            # A pinch beside the card, thinning out.
            a, k = r.uniform(0, math.tau), abs(r.gauss(0, 0.24))
            x, y = 1.42 + k * math.cos(a), -0.5 + 1.5 * k * math.sin(a)
            s = r.uniform(0.002, 0.008)
            ball((x, y, (curl(x, y) if abs(x) < W * U / 2 else 0) + s * 0.4), (s * 1.3, s, s * 0.6), flour, None, 6)

    def crumbs(self):
        r = random.Random(11)
        toast = [mat(f'crumb{i}', c, 0.85) for i, c in enumerate([(0.72, 0.42, 0.16), (0.82, 0.56, 0.27), (0.58, 0.30, 0.10)])]
        for _ in range(150):
            # Along the edges of the page and off it, never over a word the pen needs.
            side = r.choice(['r', 'b', 'l', 't'])
            k = abs(r.gauss(0, 0.13))
            x, y = {'r': (W * U / 2 - 0.02 + k, r.uniform(-1.7, 0.4)), 'l': (-W * U / 2 + 0.03 - k, r.uniform(-1.7, 1.0)), 'b': (r.uniform(-1.2, 1.2), -H * U / 2 + 0.05 - k), 't': (r.uniform(-1.2, 1.2), H * U / 2 + 0.02 + k)}[side]
            s = r.uniform(0.006, 0.017)
            o = ball((x, y, (curl(x, y) if abs(x) < W * U / 2 and abs(y) < H * U / 2 else 0) + s * 0.6), (s * r.uniform(0.7, 1.9), s * r.uniform(0.7, 1.3), s * 0.8), r.choice(toast), None, 8)
            o.rotation_euler = [r.uniform(0, 6) for _ in range(3)]
            for v in o.data.vertices:
                v.co *= r.uniform(0.75, 1.2)
        green = mat('basil', (0.07, 0.24, 0.035), 0.42, sss=0.15, bump=(9, 0.3))
        for x, y, rot, s in [(-1.32, -1.35, 0.6, 0.30), (-1.16, -1.62, 2.3, 0.25), (-1.48, -1.62, -0.7, 0.22), (1.38, 1.42, 1.9, 0.30), (1.44, 1.16, 0.4, 0.22)]:
            self.leaf(x, y, rot, s, green)

    def leaf(self, x, y, rot, s, m):
        n, k = 14, 8
        v, f = [], []
        for i in range(n + 1):
            u = i / n
            half = 0.30 * math.sin(math.pi * u ** 0.8) ** 0.8 if 0 < u < 1 else 0.0
            for j in range(k + 1):
                a = 2 * j / k - 1
                v.append((s * (u - 0.5), s * half * a, s * (0.16 * abs(a) ** 1.5 * half / 0.3 + 0.10 * math.sin(math.pi * u) - 0.05 * u + 0.012 * math.sin(u * 40) * abs(a)) + 0.02))
        for i in range(n):
            f += [(i * (k + 1) + j, (i + 1) * (k + 1) + j, (i + 1) * (k + 1) + j + 1, i * (k + 1) + j + 1) for j in range(k)]
        me = bpy.data.meshes.new('leaf')
        me.from_pydata(v, [], f)
        for p in me.polygons:
            p.use_smooth = True
        me.materials.append(m)
        o = bpy.data.objects.new('leaf', me)
        bpy.context.scene.collection.objects.link(o)
        o.location, o.rotation_euler = (x, y, 0.012 if abs(x) < 1.2 and abs(y) < 1.7 else 0), (0, 0, rot)

    def pen_parts(self):
        lacquer = mat('lacquer', (0.42, 0.045, 0.022), 0.18, coat=1.0)
        brass = mat('brass', (0.86, 0.60, 0.26), 0.22, metal=1)
        g = self.pen = empty('pen')
        lathe([(0.0, 0), (0.005, 0.003), (0.008, 0.02), (0.017, 0.075), (0.019, 0.08)], brass, g)
        lathe([(0.019, 0.08), (0.034, 0.20), (0.037, 0.36), (0.037, 0.40)], lacquer, g)
        lathe([(0.0375, 0.40), (0.0395, 0.405), (0.0395, 0.425), (0.0375, 0.43)], brass, g)
        lathe([(0.037, 0.43), (0.038, 0.75), (0.034, 1.02), (0.027, 1.10), (0.0, 1.115)], lacquer, g)
        clip = box((0, 0.043, 0.90), (0.016, 0.007, 0.30), brass, 0.003, g)
        clip.rotation_euler = (0.02, 0, 0)
        g.rotation_mode = 'QUATERNION'

    def phone_parts(self):
        g = self.phone = empty('phone')
        ratio = FILM['screen']['height'] / FILM['screen']['width']
        w, h = SCREEN + 0.044, SCREEN * ratio + 0.044
        body = mat('phone', (0.018, 0.017, 0.016), 0.25, metal=0.7)
        for loc, size, m in [((0, 0, 0), (w, h, 0.08), body), ((0, 0, 0.0405), (SCREEN, SCREEN * ratio, 0.002), mat('glass', (0, 0, 0), 0.06))]:
            o = box(loc, size, m, 0, g)
            for e in o.data.edges:
                a, b = (o.data.vertices[i].co for i in e.vertices)
            bv = o.modifiers.new('corners', 'BEVEL')
            bv.width, bv.segments, bv.limit_method, bv.affect = (0.115 if m is body else 0.095), 12, 'WEIGHT', 'EDGES'
            at_ = o.data.attributes.new('bevel_weight_edge', 'FLOAT', 'EDGE')
            for e in o.data.edges:
                a, b = (o.data.vertices[i].co for i in e.vertices)
                at_.data[e.index].value = 1.0 if abs(a.z - b.z) > 1e-4 else 0.0
        for o in g.children:
            o.hide_render = True

    def see(self, t):
        old, self.tex = self.tex, self.picture(t)
        self.print_node.image = self.tex
        os.remove(old.filepath)
        bpy.data.images.remove(old)

    def picture(self, t):
        # A new name each time: Cycles keeps the pixels of a file it has already read.
        path = f'/dev/shm/page-{os.getpid()}-{t:.4f}-{random.random()}.jpg'
        self.ink.at(t).save(path, quality=96, subsampling=0)
        return bpy.data.images.load(path)

    def hold_pen(self, t, rest, lay=0.0):
        """Writing: it leans back to the right, and turns a little with the stroke."""
        x, y, lift = self.ink.tip(t, rest)
        p = at(x, y)
        p.z = curl(p.x, p.y) + 0.004 + lift
        axis = Vector((0.52 + 0.05 * math.sin(t * 9), -0.50 + 0.04 * math.sin(t * 7), 0.78)).normalized()
        if lay:
            end, flat = at(*FILM['layPen'], 0.032), Vector((0.10, 1.0, 0.0))
            p = p.lerp(end, lay) + Vector((0, 0, 0.35 * math.sin(math.pi * lay)))
            axis = axis.lerp(flat, lay).normalized()
        self.pen.location, self.pen.rotation_quaternion = p, axis.to_track_quat('Z', 'Y')


def camera(keys, t):
    x, y, wide, lean, turn = track(t, *[(k[0], tuple(k[1:6]), *k[6:]) for k in keys])
    drift = (3 * math.sin(t * 1.3), 3 * math.sin(t * 1.1 + 1))
    look = at(x + drift[0], y + drift[1])
    lens = 50
    d = wide * U * lens / 20.25
    a, b = math.radians(lean), math.radians(turn)
    off = Vector((d * math.sin(a) * math.sin(b), -d * math.sin(a) * math.cos(b), d * math.cos(a)))
    return look + off, look, lens


def make(spec):
    def shot(stage, local):
        t = spec['from'] + local
        stage.see(t)
        lay = spec.get('lay')
        k = 0 if not lay else max(0.0, min(1.0, (t - lay[0]) / (lay[1] - lay[0])))
        stage.hold_pen(t, spec['rest'], k * k * (3 - 2 * k))
        eye, look, lens = camera(spec['camera'], t)
        return eye, look, lens, spec.get('fstop', 1.6), (look - eye).length
    return shot


def phone_still(spec):
    def shot(stage, local):
        stage.see(spec['page_at'])
        stage.pen.location = (9, 9, 0)
        for o in stage.phone.children:
            o.hide_render = False
        p = at(*spec['lies'])
        stage.phone.location = (p.x, p.y, 0.075)
        d = SCREEN / FILM['screen']['share'] * 50 / 20.25
        top = 0.075 + 0.0415
        view = SCREEN / FILM['screen']['share'] * 16 / 9
        # Straight above, so the recorded screen drops into a true rectangle.
        y = p.y + SCREEN * FILM['screen']['height'] / FILM['screen']['width'] / 2 - view / 2 + FILM['screen']['top'] * view
        return Vector((p.x, y, top + d)), Vector((p.x, y - 1e-5, top)), 50, 0.45, d
    return shot


if os.environ.get('PHONES'):
    SHOTS = [(p['name'], i / FPS, (i + 1) / FPS, phone_still(p)) for i, p in enumerate(FILM['phones'])]
else:
    SHOTS = [(s['name'], s['from'], s['to'], make(s)) for s in FILM['shots']]
