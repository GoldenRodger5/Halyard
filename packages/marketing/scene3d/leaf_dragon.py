"""A leaf-winged dragon and a small rider, as a stop-motion miniature. The sample of the `miniature` look.

    python render.py leaf_dragon OUT --width 720 --samples 24

Original on purpose: bark and leather, wings that are two dead leaves, a moss mane.
Forward is -y. Everything is a function of the moment, held twelve times a second.
"""
import math

import bpy
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from felt import fuzz, lump, wool
from kit import Tube, ball, empty, lerp, smooth, track
from miniature import FPS, Air, Mesh, boil, lamp, rnd, scatter, stuff, tile, unit, wool_cloud  # noqa: F401

END = 13.0
CUTS = (0.0, 3.0, 6.4, 9.2, END)
UP = np.array([0, 0, 1.0])


# ── The wing: one autumn leaf, painted ────────────────────────────────────
def leaf_picture(size=1400):
    """Root at the left edge, tip at the right, the leading edge on top. Alpha is the outline."""
    rng = np.random.default_rng(4)
    s = size
    im = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    # outline: a smooth front, five deep lobes behind
    pts = [(0.0, 0.20)]
    pts += [(u, 0.20 - 0.13 * math.sin(math.pi * u ** 0.8) + 0.10 * u ** 3) for u in np.linspace(0.02, 0.985, 60)]
    ribs = [(1.0, 0.24), (0.87, 0.62), (0.66, 0.86), (0.43, 0.95), (0.20, 0.88), (0.05, 0.66)]
    for (x0, y0), (x1, y1) in zip(ribs, ribs[1:]):
        for k in np.linspace(0, 1, 40):
            bay = math.sin(math.pi * k)
            x, y = lerp(x0, x1, k), lerp(y0, y1, k)
            cx, cy = 0.20, 0.22
            pull = 0.20 * bay ** 0.8 + 0.012 * abs(math.sin(9 * math.pi * k)) * bay
            pts.append((lerp(x, cx, pull), lerp(y, cy, pull)))
    pts.append((0.0, 0.50))
    mask = Image.new('L', (s, s), 0)
    ImageDraw.Draw(mask).polygon([(x * s, y * s) for x, y in pts], fill=255)
    # colour: red at the root, orange, yellow at the edge, green left over near the ribs
    yy, xx = np.mgrid[0:s, 0:s] / s

    def cloud(cells, seed):
        r = np.random.default_rng(seed).random((cells, cells))
        return np.asarray(Image.fromarray((r * 255).astype(np.uint8)).resize((s, s), Image.BICUBIC), np.float32) / 255
    n = 0.5 * cloud(5, 1) + 0.3 * cloud(14, 2) + 0.2 * cloud(50, 3)
    edge = 1 - np.asarray(mask.filter(ImageFilter.GaussianBlur(s * 0.05)), np.float32) / 255
    k = np.clip(np.hypot(xx - 0.05, yy - 0.25) * 0.85 + (n - 0.5) * 0.9, 0, 1)[..., None]
    c = np.array([[0.50, 0.05, 0.02], [0.86, 0.22, 0.02], [0.96, 0.50, 0.05]])
    col = np.where(k < 0.5, c[0] + (c[1] - c[0]) * k * 2, c[1] + (c[2] - c[1]) * (k * 2 - 1))
    col *= (1 - 0.55 * np.clip(edge * 1.5, 0, 1) ** 2)[..., None]
    col *= (0.86 + 0.28 * cloud(180, 5))[..., None]
    spots = (cloud(60, 6) > 0.86) & (cloud(9, 7) > 0.5)
    col[spots] *= 0.45
    base = Image.fromarray((np.clip(col, 0, 1) ** (1 / 1.15) * 255).astype(np.uint8)).convert('RGBA')
    d = ImageDraw.Draw(base)
    root = (0.0, 0.24)

    def vein(a, b, w, depth, side=1):
        bend = (b[0] - a[0]) * 0.10 * side
        line = [(lerp(a[0], b[0], q) + 0 * bend, lerp(a[1], b[1], q) - bend * math.sin(math.pi * q)) for q in np.linspace(0, 1, 20)]
        for p, q, u in zip(line, line[1:], np.linspace(1, 0.35, 19)):
            d.line([(p[0] * s, p[1] * s), (q[0] * s, q[1] * s)], fill=(74, 22, 10, 255), width=max(1, int(w * u)))
        if depth:
            for j in range(2, 18, 2):
                p = line[j]
                dx, dy = b[0] - a[0], b[1] - a[1]
                for sg in (-1, 1):
                    ang = math.atan2(dy, dx) + sg * 0.8
                    ln = (0.13 if depth == 2 else 0.035) * (1 - j / 26) * rng.uniform(0.7, 1.2)
                    vein(p, (p[0] + ln * math.cos(ang), p[1] + ln * math.sin(ang)), w * 0.34, depth - 1, sg)
    for i, r in enumerate(ribs[:5]):
        vein(root, r, 16, 2)
    im.paste(base, (0, 0), mask)
    # stitched patches: somebody mended it
    d = ImageDraw.Draw(im)
    for (x, y, w, h, a, tone) in ((0.47, 0.50, 0.12, 0.10, 0.3, (196, 142, 60)), (0.70, 0.42, 0.08, 0.09, -0.4, (70, 96, 84))):
        cs = [(x + (dx * w * math.cos(a) - dy * h * math.sin(a)) / 2, y + (dx * w * math.sin(a) + dy * h * math.cos(a)) / 2) for dx, dy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        d.polygon([(p * s, q * s) for p, q in cs], fill=(*tone, 255))
        for p, q in zip(cs, cs[1:] + cs[:1]):
            for u in np.linspace(0.08, 0.92, 7):
                mx, my = lerp(p[0], q[0], u) * s, lerp(p[1], q[1], u) * s
                nx, ny = -(q[1] - p[1]), q[0] - p[0]
                ln = math.hypot(nx, ny)
                d.line([(mx - nx / ln * 13, my - ny / ln * 13), (mx + nx / ln * 13, my + ny / ln * 13)], fill=(238, 222, 190, 255), width=5)
    path = '/tmp/leaf_wing.png'
    im.save(path)
    pic = bpy.data.images.load(path)
    return pic, ribs


def half(r, m, parent, cut=-0.002, thick=0.02):
    """Half a hollow ball: an eyelid."""
    import bmesh
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=r)
    c = bpy.context.object
    bm = bmesh.new()
    bm.from_mesh(c.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < cut], context='VERTS')
    bm.to_mesh(c.data)
    c.data.polygons.foreach_set('use_smooth', [True] * len(c.data.polygons))
    c.modifiers.new('t', 'SOLIDIFY').thickness = -thick
    c.data.materials.append(m)
    c.parent = parent
    return c


def glass(name, path, glow):
    """A painted ball under a clear dome is what makes puppets alive."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt, b = m.node_tree, m.node_tree.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(path)
    nt.links.new(t.outputs[0], b.inputs['Base Color'])
    nt.links.new(t.outputs[0], b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = glow
    b.inputs['Roughness'].default_value, b.inputs['Coat Weight'].default_value, b.inputs['Coat Roughness'].default_value = 0.25, 1.0, 0.03
    return m


# ── The animal ────────────────────────────────────────────────────────────
R_AT = [0, 0.06, 0.16, 0.27, 0.38, 0.50, 0.62, 0.78, 0.92, 1.0]
R_IS = [0.27, 0.27, 0.27, 0.43, 0.60, 0.55, 0.36, 0.19, 0.09, 0.03]


class Dragon:
    def __init__(self, air):
        A = air.on
        self.g = empty('dragon')
        skin = A(stuff('skin', (0.055, 0.075, 0.062), 0.75, (22, 0.6)))
        self.nu, self.nt = 60, 20
        grid = np.arange(self.nu * self.nt).reshape(self.nu, self.nt)
        f = [(grid[i, j], grid[i, (j + 1) % self.nt], grid[i + 1, (j + 1) % self.nt], grid[i + 1, j]) for i in range(self.nu - 1) for j in range(self.nt)]
        self.body = Mesh('body', f, self.nu * self.nt, skin, parent=self.g)
        # Scales: small leather leaves in rows, each its own colour, bark brown to moss to copper
        rng = np.random.default_rng(2)
        rows, su, st = 74, [], []
        for r in range(rows):
            u = 0.015 + 0.965 * (r / (rows - 1)) ** 1.02
            k = max(5, int(np.interp(u, R_AT, R_IS) * 2 * math.pi / 0.150))
            for j in range(k):
                su.append(u + rng.normal(0, 0.0015))
                st.append((j + 0.5 * (r % 2)) / k * math.tau + rng.normal(0, 0.03))
        self.su, self.st = np.array(su), np.array(st)
        n = len(su)
        self.size = np.stack([rng.uniform(0.17, 0.23, n), rng.uniform(0.25, 0.34, n)], 1) * np.interp(self.su, [0, 0.35, 0.6, 1], [0.78, 1.15, 0.9, 0.42])[:, None]
        self.lift = rng.uniform(0.10, 0.34, n)
        self.twist = rng.normal(0, 0.10, n)
        self.tile, self.tf = tile()
        k = len(self.tile)
        top = np.cos(self.st) * 0.5 + 0.5  # 1 along the back
        pal = np.array([[0.030, 0.115, 0.105], [0.055, 0.160, 0.115], [0.110, 0.150, 0.050], [0.300, 0.105, 0.030], [0.420, 0.230, 0.090]])
        w = np.stack([top ** 1.5, 0.9 * np.ones(n), 0.35 * np.ones(n), 0.16 + 0.5 * (1 - top) ** 2, 1.5 * (1 - top) ** 4], 1)
        pick = np.array([rng.choice(5, p=q / q.sum()) for q in w])
        col = pal[pick] * rng.uniform(0.7, 1.35, (n, 1))
        tips = 0.75 + 0.55 * self.tile[:, 1]
        cc = (col[:, None] * tips[None, :, None]).reshape(-1, 3)
        _, faces = scatter(self.tile, self.tf, np.zeros((n, 3)), *(np.zeros((n, 3)),) * 3, np.ones((n, 2)))
        self.scales = Mesh('scales', faces, n * k, A(stuff('leather', (1, 1, 1), 0.52, (60, 0.5), 0.22, coat=0.12, paint=True)), cc, parent=self.g)
        # Moss mane: strands along the neck and back
        m = 3400
        self.mu, self.ms = rng.uniform(0.0, 0.60, m) ** 1.15, rng.normal(0, 0.34, m)
        self.ml = rng.uniform(0.13, 0.34, m) * np.interp(self.mu, [0, 0.06, 0.3, 0.6], [0.75, 1.3, 0.9, 0.35])
        self.md = rng.normal(0, 0.32, (m, 3))
        sf = np.array([(0, 1, 3, 2), (2, 3, 5, 4)])
        faces = (sf[None] + np.arange(m)[:, None, None] * 6).reshape(-1, 4)
        moss = np.array([[0.16, 0.20, 0.035], [0.26, 0.27, 0.05], [0.08, 0.13, 0.035], [0.42, 0.33, 0.09]])[rng.choice(4, m, p=[0.4, 0.28, 0.24, 0.08])] * rng.uniform(0.75, 1.3, (m, 1))
        self.mane = Mesh('mane', faces, m * 6, A(stuff('moss', (1, 1, 1), 0.95, (20, 0), 0.1, sheen=0.4, thin=0.35, paint=True)), np.repeat(moss, 6, 0), parent=self.g)
        # Wings
        pic, self.ribs = leaf_picture()
        cloth = A(stuff('leaf', (1, 1, 1), 0.7, (90, 0.35), 0.15, thin=0.62, picture=pic))
        stick = A(stuff('stick', (0.11, 0.045, 0.022), 0.8, (26, 0.9), 0.35))
        self.gu, self.gv = 26, 22
        grid = np.arange((self.gu + 1) * (self.gv + 1)).reshape(self.gu + 1, self.gv + 1)
        f = [(grid[i, j], grid[i + 1, j], grid[i + 1, j + 1], grid[i, j + 1]) for i in range(self.gu) for j in range(self.gv)]
        gx, gy = np.meshgrid(np.linspace(0, 1, self.gu + 1), np.linspace(0, 1, self.gv + 1), indexing='ij')
        self.gx, self.gy = gx.ravel(), gy.ravel()
        uv = np.stack([self.gx, 1 - self.gy], 1)
        self.wings = [Mesh('wing', f, len(self.gx), cloth, uv=uv, parent=self.g) for _ in (0, 1)]
        self.bones = [[Tube(5, 0.060 if i == 0 else 0.030, stick, self.g, [1.5, 1.15, 0.85, 0.6, 0.3]) for i in range(5)] for _ in (0, 1)]
        # Tail: a small leaf fan made of the same cloth
        self.fan = [Mesh('fan', f, len(self.gx), cloth, uv=uv, parent=self.g) for _ in (0, 1)]
        self.legs = [(Tube(4, 0.15, skin, self.g, [1.4, 1.0, 0.62, 0.5]), [Tube(3, 0.034, A(stuff('claw', (0.55, 0.42, 0.26), 0.45, (30, 0.3))), self.g, [1.3, 1, 0.3]) for _ in range(3)]) for _ in range(4)]
        self._head(A, skin, stick, cloth, rng)

    def _head(self, A, skin, stick, cloth, rng):
        """Broad and soft like a calf's, with amber glass eyes set wide."""
        h = self.head = empty('head', self.g)
        clay = A(stuff('head', (0.045, 0.125, 0.105), 0.58, (17, 0.75), 0.45, coat=0.10))
        pale = A(stuff('jaw', (0.36, 0.22, 0.095), 0.65, (17, 0.75), 0.3))
        dark = A(stuff('dark', (0.012, 0.010, 0.010), 0.5, (17, 0.2)))

        def join(balls, m, fine):
            objs = []
            for loc, size in balls:
                bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, location=loc)
                o = bpy.context.object
                o.scale = size
                objs.append(o)
            bpy.ops.object.select_all(action='DESELECT')
            for o in objs:
                o.select_set(True)
            bpy.context.view_layer.objects.active = objs[0]
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            bpy.ops.object.join()
            o = lump(bpy.context.object, fine, 0.018)
            o.data.materials.clear()
            o.data.materials.append(m)
            return o
        skull = join([((0, 0.05, 0.05), (0.44, 0.46, 0.37)), ((0, -0.42, -0.04), (0.30, 0.42, 0.22)), ((0, -0.74, -0.07), (0.285, 0.23, 0.185)), ((-0.33, -0.06, 0.20), (0.16, 0.24, 0.15)), ((0.33, -0.06, 0.20), (0.16, 0.24, 0.15)), ((-0.14, -0.86, 0.02), (0.095, 0.09, 0.09)), ((0.14, -0.86, 0.02), (0.095, 0.09, 0.09)), ((0, 0.38, 0.0), (0.30, 0.34, 0.28))], clay, 0.032)
        skull.parent = h
        self.jaw = empty('jaw', h, (0, 0.05, -0.12))
        jaw = join([((0, -0.30, -0.10), (0.29, 0.42, 0.10)), ((0, -0.68, -0.09), (0.25, 0.20, 0.085)), ((0, 0.10, -0.08), (0.28, 0.30, 0.13))], pale, 0.032)
        jaw.parent = self.jaw
        for s in (-1, 1):
            ball((s * 0.145, -0.935, 0.045), (0.034, 0.022, 0.026), dark, h)
        px = np.zeros((256, 512, 3), np.float32)
        yy, xx = np.mgrid[0:256, 0:512]
        lat, lon = (yy / 256 - 0.5) * math.pi, (xx / 512 - 0.5) * math.tau
        ang = np.arccos(np.clip(np.cos(lat) * np.cos(lon), -1, 1))
        th = np.arctan2(np.sin(lat), np.cos(lat) * np.sin(lon))
        slit = np.hypot(np.sin(lon) * np.cos(lat) / 0.20, np.sin(lat) / 0.44) < 1
        streak = 0.75 + 0.25 * np.sin(th * 41 + 3 * np.sin(th * 7))
        k = np.clip(ang / 0.88, 0, 1)[..., None]
        px[:] = (np.array([1.0, 0.72, 0.16]) * (1 - k) + np.array([0.78, 0.22, 0.03]) * k) * streak[..., None]
        px[ang > 0.80] = (0.05, 0.02, 0.012)
        px[slit] = (0.006, 0.004, 0.004)
        Image.fromarray((np.clip(px, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save('/tmp/leaf_eye.png')
        em = A(glass('eye', '/tmp/leaf_eye.png', 0.22))
        self.eyes, self.lids = [], []
        for s in (-1, 1):
            e = empty('eye', h, (s * 0.335, -0.17, 0.215))
            o = ball((0, 0, 0), 0.168, em, e)
            o.rotation_euler = (0, 0, -math.pi / 2)  # the picture faces forward
            self.eyes.append((e, s))
            lid = empty('lid', h, (s * 0.335, -0.17, 0.215))
            half(0.186, clay, lid)
            self.lids.append((lid, s))
        # Horns are twigs, ears are small leaves
        for s in (-1, 1):
            Tube(5, 0.062, stick, h, [1.3, 1.1, 0.85, 0.6, 0.25]).set([(s * 0.20, 0.20, 0.32), (s * 0.27, 0.42, 0.52), (s * 0.36, 0.70, 0.62), (s * 0.40, 0.98, 0.60), (s * 0.36, 1.22, 0.70)])
            Tube(3, 0.030, stick, h, [1.2, 0.8, 0.3]).set([(s * 0.36, 0.70, 0.62), (s * 0.50, 0.82, 0.78), (s * 0.52, 0.98, 0.92)])
        t, f = tile(6, 6, lambda v: math.sin(math.pi * min(1, 0.06 + v * 0.94) ** 0.7), 0.15, 0.22)
        self.et, self.ears = t, []
        ear = A(stuff('ear', (0.62, 0.17, 0.03), 0.7, (40, 0.5), 0.35, thin=0.45))
        for s in (-1, 1):
            self.ears.append((Mesh('ear', f, len(t), ear, parent=h), s))
        # Small scales over the brow and cheeks so the head belongs to the body
        n = 230
        th, ph = rng.uniform(-math.pi, math.pi, n), rng.uniform(0.15, 1.25, n)
        d = np.stack([np.sin(th) * np.cos(ph), np.abs(np.cos(th)) * np.cos(ph), np.sin(ph)], 1)
        where = np.array([0, 0.06, 0.05]) + d * np.array([0.445, 0.47, 0.375])
        up = unit(d / np.array([0.445, 0.47, 0.375]))
        along = unit(np.array([0, 1.0, -0.1]) - up * (up @ np.array([0, 1.0, -0.1]))[:, None])
        p, f = scatter(self.tile, self.tf, where, np.cross(along, up), unit(along + 0.22 * up), up, np.stack([rng.uniform(0.10, 0.14, n), rng.uniform(0.15, 0.21, n)], 1))
        col = np.array([[0.030, 0.115, 0.105], [0.055, 0.160, 0.115], [0.110, 0.150, 0.050], [0.300, 0.105, 0.030]])[rng.choice(4, n, p=[0.45, 0.33, 0.14, 0.08])] * rng.uniform(0.7, 1.35, (n, 1))
        Mesh('brow', f, len(p), bpy.data.materials['leather'], np.repeat(col, len(self.tile), 0), parent=h).set(p)

    # Where the spine runs, at rest length 7. `s` holds how the animal is flying.
    def spine(self, u, s, t):
        y, u = -2.55 + 7.0 * u, np.maximum(u, 0)  # just in front of the neck is still the neck
        lift = np.interp(u, [0, 0.10, 0.27, 0.42, 0.6, 1], [0.62, 0.50, 0.10, 0.0, -0.05, 0.10])
        wave = 0.20 * u ** 1.6 * np.sin(s['beat'] - 4.2 * u) + 0.05 * np.sin(s['beat'] + 0.6) * (1 - u)
        x = 0.42 * u ** 1.8 * np.sin(s['beat'] * 0.5 - 3.4 * u + 0.8) + s['bend'] * (u - 0.35) ** 2 * np.sign(u - 0.35) * 2.2
        z = lift + wave + s['arch'] * (u - 0.38) ** 2 * 1.6
        return np.stack([x, y, z], -1)

    def frame(self, u, s, t):
        c = self.spine(u, s, t)
        tan = unit(self.spine(u + 0.004, s, t) - self.spine(u - 0.004, s, t))  # towards the tail
        side = unit(np.cross(tan, UP))
        return c, tan, side, np.cross(side, tan)

    def pose(self, t, s, pose_no):
        """`s`: beat (wing phase), bend, arch, look (head yaw, pitch, roll), jaw, shut, gaze, at, turn."""
        self.g.location, self.g.rotation_euler = s['at'], s['turn']
        # skin
        u = np.linspace(0, 1, self.nu)
        c, tan, side, up = self.frame(u, s, t)
        th = np.arange(self.nt) / self.nt * math.tau
        r = np.interp(u, R_AT, R_IS)[:, None, None]
        breathe = 1 + 0.02 * math.sin(s['beat'])
        p = c[:, None] + r * (np.sin(th)[None, :, None] * side[:, None] * 0.94 * breathe + np.cos(th)[None, :, None] * up[:, None])
        self.body.set(p)
        # scales
        c, tan, side, up = self.frame(self.su, s, t)
        r = np.interp(self.su, R_AT, R_IS)[:, None]
        cs, sn = np.cos(self.st)[:, None], np.sin(self.st)[:, None]
        nor = unit(sn * side + cs * up)
        ac = np.cross(tan, nor)
        lift = self.lift[:, None] + 0.05 * np.sin(s['beat'] + self.st * 3)[:, None]
        along = unit(tan + lift * nor + self.twist[:, None] * ac)
        ac = np.cross(along, nor)
        pts, _ = scatter(self.tile, self.tf, c + r * nor * 0.97 + boil(len(c), pose_no, 0.003), ac, along, unit(np.cross(ac, along)), self.size)
        self.scales.set(pts)
        # mane
        c, tan, side, up = self.frame(self.mu, s, t)
        r = np.interp(self.mu, R_AT, R_IS)[:, None]
        a = self.ms[:, None]
        nor = np.sin(a) * side + np.cos(a) * up
        root = c + r * nor * 0.98
        flow = unit(0.55 * nor + 0.95 * tan + self.md * 0.8 + 0.22 * side * np.sin(t * 9 + self.mu * 25 + self.ms * 4)[:, None])
        droop = unit(flow + 0.55 * tan)
        w = np.cross(flow, nor) * 0.011
        q1 = root + flow * self.ml[:, None] * 0.5
        q2 = q1 + droop * self.ml[:, None] * 0.6
        self.mane.set(np.stack([root - w, root + w, q1 - w * 0.8, q1 + w * 0.8, q2 - w * 0.15, q2 + w * 0.15], 1).reshape(-1, 3))
        # wings
        for i, side_ in enumerate((-1, 1)):
            f = lambda x, y, k=1.0: self.wing_at(np.asarray(x, float), np.asarray(y, float), side_, s, t, k)  # noqa: E731
            self.wings[i].set(f(self.gx, self.gy) + boil(len(self.gx), pose_no // 1, 0.003, i))
            for tube, (rx, ry) in zip(self.bones[i], self.ribs):
                q = np.linspace(0, 1, 5)
                bend = rx * 0.10 * np.sin(math.pi * q)
                tube.set([tuple(v) for v in f(q * rx, 0.24 + q * (ry - 0.24) - bend, 0.0) + np.array([0, 0, 0.02])])
        # tail fan
        c, tan, side, up = self.frame(np.array([0.985]), s, t)
        for i, sg in enumerate((-1, 1)):
            x, y = self.gx * 1.05, (self.gy - 0.24) * 1.0
            out = unit(tan[0] * 0.90 + sg * side[0] * 0.42)
            across = unit(sg * side[0] * 0.90 - tan[0] * 0.42)
            self.fan[i].set(c[0] + x[:, None] * out + y[:, None] * across + (0.14 * np.sin(s['beat'] - 5 - x * 1.5) * x - 0.05)[:, None] * up[0])
        # legs, tucked and trailing
        for i, (leg, claws) in enumerate(self.legs):
            sg, back = (-1, 1)[i % 2], i > 1
            c, tan, side, up = [v[0] for v in self.frame(np.array([0.52 if back else 0.31]), s, t)]
            sw = 0.06 * math.sin(s['beat'] - 1 - i)
            hip = c + sg * side * (0.36 if back else 0.30) - up * 0.22
            knee = hip + sg * side * 0.16 - up * (0.30 + sw) - tan * (0.18 if back else -0.05)
            heel = knee + tan * (0.62 if back else 0.40) - up * 0.10
            toe = heel + tan * 0.22 - up * 0.07
            leg.set([tuple(v) for v in (hip, knee, heel, toe)])
            for j, cl in enumerate(claws):
                a = toe + side * (j - 1) * 0.075
                cl.set([tuple(v) for v in (a, a + tan * 0.10 - up * 0.02 + side * (j - 1) * 0.03, a + tan * 0.17 - up * 0.09 + side * (j - 1) * 0.04)])
        # head
        c, tan, side, up = [v[0] for v in self.frame(np.array([0.0]), s, t)]
        self.head.location = c - tan * 0.22 + up * 0.08
        self.head.rotation_euler = (s['look'][1], s['look'][2], s['look'][0])
        self.jaw.rotation_euler = (0.42 * s['jaw'], 0, 0)
        for e, sg in self.eyes:
            e.rotation_euler = (s['gaze'][1], 0, sg * 0.62 + s['gaze'][0])
        for lid, sg in self.lids:
            lid.rotation_euler = (lerp(-0.52, 0.95, s['shut']), sg * 0.16, sg * 0.45)
        for m, sg in self.ears:
            fl = 0.16 * math.sin(s['beat'] * 2 + sg)
            along, nor = unit(np.array([sg * 0.62, 0.95, 0.55 + fl])), unit(np.array([sg * 0.25, -0.75, 1.0]))
            ac = np.cross(along, nor)
            p = self.et
            m.set(np.array([sg * 0.36, 0.26, 0.20]) + p[:, :1] * ac * 0.36 + p[:, 1:2] * along * 0.68 + p[:, 2:] * np.cross(ac, along) * 0.68)

    def wing_at(self, x, y, side_, s, t, billow=1.0):
        """A point of the leaf (x out along the wing, y back) in the dragon's space."""
        c, tan, sd, up = [v[0] for v in self.frame(np.array([0.335]), s, t)]
        span, chord = 4.6, 3.5
        b = s['beat']
        fold = s.get('fold', 0)
        # the arm lifts, the hand follows late: that lag is what makes it a wing and not a flag
        a1, a2 = 0.12 + s['flap'] * math.sin(b), 0.10 + s['flap'] * 0.95 * math.sin(b - 0.95)
        ang = a1 + (a2 - a1) * np.clip(x * 1.3 - 0.1, 0, 1)
        q = np.linspace(0, 1, 40)
        th = a1 + (a2 - a1) * np.clip(q * 1.3 - 0.1, 0, 1)
        hx, hz = np.concatenate([[0], np.cumsum(np.cos(th))[:-1]]) / 40, np.concatenate([[0], np.cumsum(np.sin(th))[:-1]]) / 40
        out, high = np.interp(x, q, hx) * span * (1 - 0.35 * fold), np.interp(x, q, hz) * span
        rear = (y - 0.24) * chord
        lag = 0.32 * np.maximum(y - 0.24, 0) * math.cos(b - 0.3) * (0.3 + x) * s['flap'] * 1.6
        belly = billow * 0.17 * np.sin(math.pi * np.clip((y - 0.2) / 0.7, 0, 1)) * (0.4 + x) * (1 if math.cos(b) < 0 else 0.55)
        ripple = billow * 0.035 * np.sin(11 * y + 7 * x - t * 14) * np.maximum(y - 0.3, 0) * 2
        z = high - lag + belly + ripple - 0.05 * np.sin(ang)
        sweep = 0.30 * x ** 2 * span * 0.35 + fold * x * 1.6
        base = c + side_ * -sd * 0.0 + up * 0.34
        side = np.array([1.0, 0, 0]) * side_
        return base + (out[..., None] + 0.30) * side + (rear + sweep - 0.45)[..., None] * tan + z[..., None] * up


# ── The rider ─────────────────────────────────────────────────────────────
class Rider:
    def __init__(self, air, dragon):
        A, self.d = air.on, dragon
        W = lambda n, c, k=1.0: A(wool(n, c, k))  # noqa: E731
        g = self.g = empty('rider', dragon.g)
        coat, hat, scarf, skin = W('coat', (0.10, 0.20, 0.36), 1.6), W('hat', (0.86, 0.47, 0.05), 1.5), A(stuff('scarf', (0.62, 0.03, 0.03), 0.95, (70, 0.8), 0.25, sheen=0.5, thin=0.15, stretch=(1, 4, 1))), A(stuff('face', (0.78, 0.42, 0.26), 0.62, (30, 0.16), 0.10))
        bead, thread, blush, boot = A(stuff('bead', (0.006, 0.004, 0.004), 0.06, (5, 0), coat=1.0)), A(stuff('hair', (0.12, 0.035, 0.012), 0.8, (60, 0.6), 0.4)), A(stuff('blush', (0.80, 0.22, 0.14), 0.8, (30, 0.1))), A(stuff('boot', (0.14, 0.055, 0.025), 0.5, (26, 0.6), 0.3, coat=0.2))
        fuzz(lump(ball((0, 0, 0.30), (0.25, 0.21, 0.36), coat, g), 0.03, 0.02), 2600, 0.030)
        for z in (0.16, 0.30, 0.44):
            ball((0, -0.225 + 0.05 * abs(z - 0.28), z), (0.026, 0.012, 0.026), A(stuff(f'toggle{z}', (0.72, 0.52, 0.28), 0.4, (20, 0.3))), g)
        self.head, self.lids = empty('rhead', g, (0, -0.02, 0.76)), []
        h = self.head
        lump(ball((0, 0, 0.01), (0.222, 0.225, 0.240), skin, h), 0.026, 0.010)
        lump(ball((0, -0.045, -0.125), (0.150, 0.165, 0.125), skin, h), 0.026, 0.008)
        ball((0, -0.262, -0.035), (0.030, 0.048, 0.030), blush, h)
        lids = A(stuff('lid', (0.62, 0.29, 0.18), 0.65, (30, 0.1)))
        self.eyes = []
        for s in (-1, 1):
            e = empty('reye', h, (s * 0.094, -0.176, 0.040))
            o = ball((0, 0, 0), 0.062, self._eye(A), e)
            o.rotation_euler = (0, 0, -math.pi / 2)
            self.eyes.append((e, s))
            for up in (1, -1):  # carved lids, the lower one pushed up by a grin
                lid = empty('rlid', h, (s * 0.094, -0.176, 0.040))
                half(0.069, lids, lid)
                self.lids.append((lid, s, up))
            ball((s * 0.150, -0.150, -0.060), (0.045, 0.030, 0.030), blush, h)
            Tube(4, 0.013, thread, h, [0.6, 1.2, 1.1, 0.4]).set([(s * 0.040, -0.232, 0.118), (s * 0.075, -0.232, 0.142), (s * 0.125, -0.214, 0.140), (s * 0.165, -0.178, 0.112)])
            ball((s * 0.222, 0.0, -0.01), (0.028, 0.045, 0.055), skin, h)
            for q in range(7):
                a = q * 2.4
                ball((s * (0.112 + 0.012 * q ** 0.5 * math.cos(a) * 1.8), -0.198 + 0.004 * q, -0.030 + 0.016 * math.sin(a)), 0.0048, blush, h, 8)
        self.lips = Mesh('grin', [(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1) for i in range(12)], 26, A(stuff('mouth', (0.10, 0.008, 0.010), 0.6, (9, 0))), parent=h)
        self.teeth = Mesh('teeth', [(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1) for i in range(12)], 26, A(stuff('teeth', (0.80, 0.72, 0.58), 0.4, (9, 0))), parent=h)
        self.edge = Tube(7, 0.0075, blush, h)
        rng = rnd(8)
        for i in range(34):  # hair under the hat, blown back
            a = -2.5 + 5.0 * i / 33
            x, y = 0.235 * math.sin(a), 0.225 * math.cos(a) * 1.0
            if y > -0.5:
                ln = rng.uniform(0.10, 0.20)
                Tube(3, 0.017, thread, h, [1, 0.8, 0.2]).set([(x, y - 0.02 if y > 0 else y, 0.05), (x * 1.13, y + 0.04, -0.03), (x * 1.18 + rng.uniform(-0.03, 0.03), y + 0.06 + ln * 0.6, -0.05 - ln * 0.5)])
        cap = fuzz(lump(ball((0, 0.035, 0.115), (0.283, 0.275, 0.200), hat, h), 0.03, 0.02), 2200, 0.032)
        cap.name = 'cap'
        fuzz(ball((0, 0.12, 0.345), 0.092, W('bobble', (0.93, 0.86, 0.70), 2), h), 1500, 0.055)
        for i in range(30):  # ribbed brim
            a = i / 30 * math.tau
            ball((0.272 * math.sin(a), 0.030 + 0.262 * math.cos(a), 0.092 - 0.02 * math.cos(a)), (0.034, 0.034, 0.046), hat, h, 10)
        self.arms = [(Tube(3, 0.078, coat, g, [1.1, 1, 0.85]), fuzz(ball((0, 0, 0), 0.085, W('mitten', (0.62, 0.05, 0.04), 2), g), 420, 0.028)) for _ in (0, 1)]
        self.legs = [(Tube(3, 0.098, W('trousers', (0.20, 0.12, 0.07), 2), g, [1.1, 1, 0.8]), ball((0, 0, 0), (0.085, 0.14, 0.085), boot, g)) for _ in (0, 1)]
        ball((0, 0.02, 0.60), (0.185, 0.175, 0.085), scarf, g)
        n = self.sn = 26
        f = [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(n)]
        self.tails = [Mesh('tail', f, (n + 1) * 2, scarf, parent=g) for _ in (0, 1)]
        for m in self.tails:
            m.o.modifiers.new('t', 'SOLIDIFY').thickness = 0.022
        # Saddle: a folded blanket and a strap
        self.saddle = lump(ball((0, 0.02, -0.03), (0.40, 0.42, 0.12), W('blanket', (0.55, 0.36, 0.12), 1.4), g), 0.04, 0.02)

    def _eye(self, A):
        if 'reye' in bpy.data.materials:
            return bpy.data.materials['reye']
        yy, xx = np.mgrid[0:256, 0:512]
        lat, lon = (yy / 256 - 0.5) * math.pi, (xx / 512 - 0.5) * math.tau
        ang = np.arccos(np.clip(np.cos(lat) * np.cos(lon), -1, 1))
        px = np.zeros((256, 512, 3), np.float32) + np.array([0.80, 0.74, 0.66], np.float32)
        px[ang < 0.74], px[ang < 0.66], px[ang < 0.38] = (0.05, 0.03, 0.02), (0.20, 0.36, 0.20), (0.004, 0.004, 0.004)
        Image.fromarray((px ** (1 / 2.2) * 255).astype(np.uint8)).save('/tmp/rider_eye.png')
        return A(glass('reye', '/tmp/rider_eye.png', 0.05))

    def pose(self, t, s, joy, spread, look):
        c, tan, side, up = [v[0] for v in self.d.frame(np.array([0.205]), s, t)]
        self.g.location = c + up * 0.33
        self.g.rotation_euler = (math.atan2(-tan[2], tan[1]) * -0.5 - 0.06 + s.get('lean', 0), 0, 0)
        self.g.scale = (1.12,) * 3
        self.head.rotation_euler = look
        q = np.linspace(-1, 1, 13)
        wide, deep = 0.062 + 0.030 * joy, 0.006 + 0.066 * joy
        top = -0.118 + 0.030 * q ** 2 * (0.5 + joy)
        x, face = q * wide, lambda x, z: -0.045 - 0.172 * np.sqrt(np.maximum(0, 1 - (x / 0.156) ** 2 - ((z + 0.125) / 0.150) ** 2)) - 0.006  # noqa: E731
        low = top - deep * np.sqrt(np.maximum(0, 1 - q ** 2))
        for m, z0, z1, out in ((self.lips, top, low, 0.0), (self.teeth, top - 0.002, np.maximum(low, top - 0.016 * joy - 0.001), 0.003)):
            m.set(np.stack([np.stack([x, face(x, z0) - out, z0], 1), np.stack([x, face(x, z1) - out, z1], 1)], 1).reshape(-1, 3))
        k = np.linspace(0, 12, 7).astype(int)
        self.edge.set([(x[i], face(x[i:i + 1], top[i:i + 1])[0] - 0.002, top[i] + 0.004) for i in k])
        for e, sg in self.eyes:
            e.rotation_euler = (s.get('see', (0, 0))[1], 0, sg * 0.10 + s.get('see', (0, 0))[0])
        for lid, sg, up in self.lids:
            shut = max(blink(t, 0.5, 2.0), s.get('squeeze', 0))
            lid.rotation_euler = (lerp(-0.42, 0.75, shut), sg * 0.10, sg * 0.20) if up > 0 else (math.pi + lerp(0.92 - 0.22 * joy, -0.6, shut), sg * -0.06, sg * 0.20)
        for i, (arm, hand) in enumerate(self.arms):
            sg = -1 if i == 0 else 1
            hold, wide = np.array([sg * 0.20, -0.46, 0.16]), np.array([sg * 0.78, 0.02, 0.70 + 0.08 * math.sin(t * 9 + i)])
            to = hold + (wide - hold) * spread
            root = np.array([sg * 0.19, -0.03, 0.47])
            mid = (root + to) / 2 + np.array([sg * 0.10 * (1 - spread), 0.03, -0.09 + 0.05 * spread])
            arm.set([tuple(root), tuple(mid), tuple(to)])
            hand.location = tuple(to)
        for i, (leg, boot) in enumerate(self.legs):
            sg = -1 if i == 0 else 1
            leg.set([(sg * 0.12, -0.02, 0.10), (sg * 0.43, -0.20, 0.0), (sg * 0.46, -0.06, -0.36)])
            boot.location, boot.rotation_euler = (sg * 0.47, -0.10, -0.43), (0.35, 0, 0)
        for k, m in enumerate(self.tails):
            q = np.linspace(0, 1, self.sn + 1)
            ln = 1.55 - 0.45 * k
            x = 0.07 * (2 * k - 1) + 0.20 * q * np.sin(t * 10 - q * 7 + k * 1.7)
            y = 0.14 + ln * q
            z = 0.60 + 0.16 * q * np.sin(t * 13 - q * 9 + k) - 0.10 * q + 0.10 * np.sqrt(q)
            mid = np.stack([x, y, z], 1)
            tw = 0.9 * np.sin(t * 7 - q * 5 + k) * q
            w = np.stack([np.cos(tw), 0 * q, np.sin(tw)], 1) * 0.075
            m.set(np.stack([mid - w, mid + w], 1).reshape(-1, 3))


# ── The sets ──────────────────────────────────────────────────────────────
def forest(air):
    """A corridor of paper-bark trunks 90 long. The dragon flies down it towards -y."""
    A, rng = air.on, np.random.default_rng(12)
    g = empty('forest')
    bark = A(stuff('bark', (0.17, 0.125, 0.095), 0.9, (9, 1.0), 0.55, stretch=(1, 1, 0.16)))
    n, ring = 58, 14
    v, f = [], []
    for i in range(n):
        near = i < 40
        sg = (-1, 1)[i % 2]
        x = sg * (rng.uniform(4.3, 8.5) if near else rng.uniform(9, 19))
        y = -70 + 104 * ((i * 0.618) % 1)
        r0, lean = rng.uniform(0.42, 0.95), rng.normal(0, 0.06, 2)
        a0 = len(v)
        for k in range(17):
            z = -13 + 30 * k / 16
            r = r0 * (1.0 + 1.3 * math.exp(-(z + 13) / 1.8) - 0.018 * (z + 13))
            wob = 0.30 * np.array([math.sin(z * 0.35 + i), math.cos(z * 0.29 + 2 * i)])
            for j in range(ring):
                a = j / ring * math.tau
                rr = r * (1 + 0.13 * math.sin(a * 3 + i + z * 0.15) + 0.05 * math.sin(a * 7 + z * 0.4))
                v.append((x + lean[0] * z + wob[0] + rr * math.cos(a), y + lean[1] * z + wob[1] + rr * math.sin(a), z))
        for k in range(16):
            for j in range(ring):
                b = a0 + k * ring
                f.append((b + j, b + (j + 1) % ring, b + ring + (j + 1) % ring, b + ring + j))
        for b in range(5):  # branches
            z, a = rng.uniform(-3, 12), rng.uniform(0, math.tau)
            p = np.array([x + lean[0] * z, y + lean[1] * z, z])
            d = np.array([sg * abs(math.cos(a)) if near else math.cos(a), math.sin(a), rng.uniform(0.1, 0.6)])
            ln = rng.uniform(1.5, 3.6)
            Tube(4, 0.13, bark, g, [1.3, 0.8, 0.5, 0.15]).set([tuple(p), tuple(p + d * ln * 0.4 + (0, 0, 0.2)), tuple(p + d * ln * 0.75 + rng.normal(0, 0.25, 3)), tuple(p + d * ln + rng.normal(0, 0.3, 3))])
    Mesh('trunks', f, len(v), bark, parent=g).set(v)
    # Leaves: a canopy overhead, drifts on the ground, and some falling
    t, tf = tile(4, 4, lambda q: math.sin(math.pi * min(1, 0.05 + q * 0.95) ** 0.8) * (1 + 0.16 * math.cos(q * 26)), 0.3, 0.2)
    pal = np.array([[0.80, 0.30, 0.03], [0.90, 0.50, 0.06], [0.52, 0.09, 0.02], [0.35, 0.27, 0.05], [0.93, 0.66, 0.16]])
    m = 15000
    where = np.stack([rng.normal(0, 9.0, m), rng.uniform(-72, 34, m), np.where(rng.random(m) < 0.60, rng.normal(9.4, 2.2, m), -8.8 + rng.exponential(0.35, m))], 1)
    keep = (np.abs(where[:, 0]) > 2.0) | (where[:, 2] > 6.6) | (where[:, 2] < -6)
    where[(where[:, 2] > 0) & (where[:, 2] < 6), 2] += 5
    where = where[keep]
    m = len(where)
    a, b = unit(rng.normal(size=(m, 3))), unit(rng.normal(size=(m, 3)))
    along = unit(np.cross(a, b))
    ac = np.cross(along, a)
    p, f = scatter(t, tf, where, ac, along, a, np.stack([rng.uniform(0.24, 0.46, m), rng.uniform(0.40, 0.75, m)], 1))
    self_leaf = A(stuff('leaves', (1, 1, 1), 0.7, (40, 0.4), 0.2, thin=0.55, paint=True))
    Mesh('canopy', f, len(p), self_leaf, np.repeat(pal[rng.choice(5, m, p=[0.32, 0.26, 0.2, 0.1, 0.12])] * rng.uniform(0.6, 1.2, (m, 1)), len(t), 0), parent=g).set(p)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=60, y_subdivisions=120, size=1, location=(0, -20, -9.2))
    o = bpy.context.object
    o.scale, o.parent = (44, 120, 1), g
    tx = bpy.data.textures.new('g', 'CLOUDS')
    tx.noise_scale = 3
    d = o.modifiers.new('g', 'DISPLACE')
    d.texture, d.strength, d.texture_coords = tx, 1.6, 'GLOBAL'
    o.data.materials.append(A(stuff('ground', (0.13, 0.07, 0.03), 1, (6, 1), 0.5)))
    # Falling leaves near the flight line, moved every pose
    k = 170
    fall = dict(p=np.stack([rng.uniform(-5, 5, k), rng.uniform(-60, 14, k), rng.uniform(-6, 8, k)], 1), a=rng.uniform(0, math.tau, (k, 3)), s=np.stack([rng.uniform(0.16, 0.28, k), rng.uniform(0.26, 0.42, k)], 1))
    _, f = scatter(t, tf, fall['p'], fall['p'], fall['p'], fall['p'], fall['s'])
    mesh = Mesh('falling', f, k * len(t), self_leaf, np.repeat(pal[rng.choice(5, k)], len(t), 0), parent=g)

    def drift(tm):
        q = fall['p'] + np.stack([0.5 * np.sin(tm * 2 + fall['a'][:, 0]), 0 * fall['a'][:, 0], -0.9 * tm + 0.2 * np.sin(tm * 4 + fall['a'][:, 1])], 1)
        s1 = fall['a'] + tm * 2.6
        along = unit(np.stack([np.cos(s1[:, 0]), np.sin(s1[:, 0]), 0.6 * np.sin(s1[:, 1])], 1))
        up = unit(np.cross(along, np.array([0.3, 0.2, 1.0])))
        mesh.set(scatter(t, tf, q, np.cross(along, up), along, up, fall['s'])[0])
    return g, drift


def sky(air):
    """Above the clouds: pulled wool to the horizon, card mountains, a paper sun."""
    A, rng = air.on, np.random.default_rng(5)
    g = empty('sky')
    w = A(stuff('cloudwool', (0.93, 0.88, 0.84), 1.0, (3.2, 1.0), 0.10, sheen=0.7))
    parts = []
    for i in range(46):
        near = i < 22
        x = rng.uniform(-13, 13) if near else rng.uniform(-60, 60)
        y = rng.uniform(-34, 26) if near else rng.uniform(-105, -34)
        k = rng.uniform(2.0, 3.6) if near else rng.uniform(5, 9)
        parts += [fuzz(o, 1500, 0.30, i) if near else o for o in wool_cloud(rng, (x, y, -6.2 + rng.uniform(-0.7, 0.4)), (k * 1.6, k * 1.3, k * 0.62), w, 6 if near else 5)]
    for o in parts:
        o.parent = g
    rock = A(stuff('rock', (0.13, 0.15, 0.20), 0.95, (1.2, 1.0), 0.45))
    snow = A(stuff('snow', (0.80, 0.74, 0.74), 0.95, (2, 0.6), 0.15))
    for i, (x, y, r, h) in enumerate([(-27, -72, 11, 25), (24, -86, 14, 33), (-6, -112, 17, 27), (46, -98, 15, 26), (-52, -96, 17, 31), (13, -60, 5, 11)]):
        for m, k0, k1 in ((rock, 0, 1), (snow, 0.62, 1.012)):
            v, f, ring, rows = [], [], 40, 26
            for q in range(rows + 1):
                u = k0 + (k1 - k0) * q / rows
                for j in range(ring):
                    a = j / ring * math.tau
                    ridge = 1 + 0.22 * math.sin(a * 4 + i) + 0.12 * math.sin(a * 9 + 2 * i + u * 7) + 0.07 * math.sin(a * 17 + u * 19)
                    jag = 0.03 if m is snow and q else 0
                    rr = r * max(0.0, 1.012 - u) ** 1.12 * ridge * (1 + jag) + (0.05 if m is snow else 0)
                    zz = u if not (m is snow and q == 0) else u + 0.07 * math.sin(a * 5 + i) + 0.05 * math.sin(a * 11)
                    v.append((x + rr * math.cos(a), y + rr * math.sin(a), -9 + h * zz))
            for q in range(rows):
                for j in range(ring):
                    f.append((q * ring + j, q * ring + (j + 1) % ring, (q + 1) * ring + (j + 1) % ring, (q + 1) * ring + j))
            Mesh('peak', f, len(v), m, parent=g, smooth=False).set(v)
    # The sun: a disc of glowing paper
    s = bpy.data.materials.new('sun')
    s.use_nodes = True
    s.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1.0, 0.63, 0.30, 1)
    s.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 2.6
    s.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0, 0, 0, 1)
    disc = ball((4, -128, 14.5), (11.5, 0.2, 11.5), s, g, 64)
    disc.visible_shadow = False
    return g


class Stage:
    def __init__(self):
        self.air = Air()
        self.dragon = Dragon(self.air)
        self.rider = Rider(self.air, self.dragon)
        self.forest, self.drift = forest(self.air)
        self.sky = sky(self.air)
        self.air.world()
        self.sun = lamp('SUN', 4, (1, 0.72, 0.42), size=0.06)
        self.fill = lamp('SUN', 0.6, (0.5, 0.7, 1.0), size=1.2)
        self.where = None

    def light(self, place):
        if place == self.where:
            return
        self.where = place
        woods = place == 'forest'
        for g, on in ((self.forest, woods), (self.sky, not woods)):
            for c in g.children_recursive:
                c.hide_render = not on
        if woods:  # deep green dark, gold where the sun comes through
            self.air.set((0.010, 0.022, 0.022), (0.045, 0.105, 0.105), (0.10, 0.15, 0.13), (0.80, 0.40, 0.11), (0.22, 1, 0.42), 7, 0.030, 0.95, 22)
            self.air.strength.default_value = 1.9
            self.sun.data.energy, self.sun.data.color = 15.0, (1, 0.66, 0.30)
            self.fill.data.energy, self.fill.data.color = 3.4, (0.80, 0.84, 0.80)
        else:  # last light: ember at the horizon, ink above
            self.air.set((0.050, 0.045, 0.105), (0.30, 0.115, 0.105), (0.012, 0.030, 0.085), (0.95, 0.36, 0.09), (0.03, -1, 0.10), 18, 0.0105, 0.86, 38)
            self.air.strength.default_value = 1.0
            self.sun.data.energy, self.sun.data.color = 9.0, (1, 0.47, 0.20)
            self.fill.data.energy, self.fill.data.color = 1.9, (0.50, 0.62, 1.0)

    def shine(self, d, f):
        from mathutils import Vector
        self.sun.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler()
        self.fill.rotation_euler = Vector(f).to_track_quat('-Z', 'Y').to_euler()


def flying(t, **more):
    s = dict(beat=t * 6.0, flap=0.62, bend=0.0, arch=0.0, look=(0, 0, 0), jaw=0.0, shut=0.0, gaze=(0, 0), at=(0, 0, 0), turn=(0, 0, 0))
    s.update(more)
    return s


def blink(t, *at):
    return 1.0 if any(abs(t - a) < 0.09 for a in at) else 0.0


def shot_through(st, t):
    """Out of the dark between the trunks, straight at us, tilting on edge to fit, and past."""
    st.light('forest')
    y = track(t, (0, 16), (2.0, -4.5), (3.0, -17, 'in'))
    roll = track(t, (0, 0.0), (0.7, 0.55), (1.45, -0.62), (2.2, 0.10), (3, 0.2))
    x = track(t, (0, -1.4), (0.8, 1.0), (1.6, -0.9), (2.5, 0.2))
    s = flying(t, at=(x, y, 0.4 + 0.25 * math.sin(t * 6)), turn=(track(t, (0, 0.10), (2, -0.02), (3, -0.35)), roll, -0.35 * roll), look=(0.10 * roll, -0.10, -0.45 * roll), jaw=track(t, (1.8, 0), (2.2, 0.8), (3, 1)), shut=blink(t, 0.9), flap=0.58, bend=-0.5 * roll)
    st.dragon.pose(t, s, int(t * FPS))
    st.rider.pose(t, s, track(t, (1.7, 0.25), (2.1, 1)), 0, (-0.10, -0.4 * roll, 0))
    st.drift(t)
    st.shine((-0.35, -0.80, -0.55), (0.3, 1, -0.25))
    st.sun.data.energy, st.fill.data.energy = 13.0, 7.5  # against the light, so the faces need a card
    return (0.25, -13.4, -0.35), (x * 0.45, y, 0.75 + 0.02 * t), 35, 5.0, max(3.0, y + 13.4 - 2.6)


def shot_faces(st, t):
    """Beside them: the rider laughing, one big eye rolling back to check."""
    st.light('forest')
    y = 20 - 9.5 * t
    s = flying(t + 0.4, at=(0, y, 0.10 * math.sin(t * 6 + 1)), turn=(0.02, 0.10 * math.sin(t * 1.7), 0), look=(track(t, (0.0, 0.30), (0.7, 0.30), (1.1, 0.42, 'back'), (2.6, 0.42), (3.0, 0.1)), track(t, (0, -0.08), (1.2, 0.02)), 0.10 * math.sin(t * 2)), jaw=track(t, (1.3, 0.0), (1.7, 0.42), (2.6, 0.30)), gaze=(track(t, (0.6, 0), (0.85, 0.30), (2.7, 0.30), (2.9, 0)), 0), shut=max(blink(t, 0.62, 2.3), 0), flap=0.42)
    st.dragon.pose(t, s, int(t * FPS) + 60)
    st.rider.pose(t, s, track(t, (0.2, 0.55), (1.1, 1.0), (2.2, 0.8)), 0, (-0.05 + 0.05 * math.sin(t * 8), 0.10 * math.sin(t * 3), track(t, (0, 0.30), (1.0, 0.55))))
    st.drift(t + 3)
    st.shine((-0.75, 0.35, -0.55), (-0.9, 0.6, -0.3))
    st.sun.data.energy, st.fill.data.energy = 6.5, 1.3  # close skin burns out at the forest's strength
    return (3.7 - 0.12 * t, y - 5.6, 1.75), (0.10, y - 1.70, 1.05), 40, 7.0, 4.7


def shot_climb(st, t):
    """Behind and below as they burst up through the wool."""
    st.light('sky')
    z = track(t, (0, -7.5), (1.15, 0.6, 'out'), (2.8, 2.6))
    pitch = track(t, (0, -0.95), (1.2, -0.62), (2.8, -0.10))
    s = flying(t * 1.12 + 0.2, at=(0.4 * math.sin(t), -2 - 4.0 * t, z), turn=(pitch, 0.16 * math.sin(t * 2.2), 0), look=(0, 0.3 * -pitch, 0), flap=0.78, lean=0.15)
    st.dragon.pose(t, s, int(t * FPS) + 120)
    st.rider.pose(t, s, 1, track(t, (1.5, 0), (2.3, 1, 'back')), (0.2, 0, 0))
    st.shine((-0.25, 0.85, -0.30), (0.2, -1, -0.5))
    return (track(t, (0, 2.6), (2.8, 3.6)), 7.6 - 4.0 * t, track(t, (0, -1.6), (2.8, 3.6))), (0.2, -4 - 4.0 * t, z + 0.3), 30, 7.0, 9.0


def shot_free(st, t):
    """Wide and quiet: across the paper sun, arms out."""
    st.light('sky')
    k = t / 3.8
    yaw = lerp(1.25, 0.80, k)
    s = flying(t, beat=track(t, (0, 0.4), (3.8, 12)), at=(lerp(-3.3, 2.3, k), lerp(-11.0, -15.0, k), track(t, (0, 2.6), (3.8, 5.2))), turn=(-0.10, track(t, (0, 0.05), (1.8, 0.30), (3.8, 0.16)), yaw), look=(0.10, 0.05, 0), flap=track(t, (0, 0.55), (1.7, 0.24), (3.8, 0.30)))
    st.dragon.pose(t, s, int(t * FPS) + 180)
    st.rider.pose(t, s, 1, track(t, (0.2, 0), (0.9, 1, 'back')), (0.25, 0, 0))
    st.shine((-0.10, 0.90, -0.30), (0.4, -1, -0.45))
    return (0.6, 3.4 - 0.9 * t, 3.6 + 0.3 * t), (1.2, -40, 6.2), 25, 9.0, 15.0 + 1.6 * t


SHOTS = [(n, a, b, f) for (n, f), a, b in zip((('through', shot_through), ('faces', shot_faces), ('climb', shot_climb), ('free', shot_free)), CUTS, CUTS[1:])]
