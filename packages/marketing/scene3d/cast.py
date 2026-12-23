"""The cast: eggs with real faces, and the Mitt.

A pose is a plain dict built from the time alone. Nothing carries over from the
previous frame, so frames can render in any order or on several machines.
"""
import math

import bpy
import mathutils
from mathutils import Euler, Matrix, Vector

import acting
import kit
from kit import TAU, Tube, ball, clamp, empty, lathe, lerp, link, mat, show, smooth, text, tube, _dress

S = 0.62  # every egg in the show is this size
LEG = 0.34


def radius(z):
    return 0.80 * math.sqrt(max(0.0, 1 - z * z)) * (1 - 0.17 * z)


REST = dict(
    x=0, y=0, z=0, yaw=0, roll=0, pitch=0, sq=0,
    lookx=0, looky=0, pupil=1, eye=1, lid=0.12, lidr=None, squint=0,
    browh=0, browa=0, browr=None,
    smile=0.3, open=0, mw=0.17, mx=0, mz=-0.27, teeth=0,
    hl=None, hr=None, fl=(0, 0, 0), fr=(0, 0, 0), sway=(0, 0), seated=False,
)


CLOCK = [0.0]  # film time, set by render.py


def alive(p, seed):
    """Nobody holds perfectly still. Breath, a drifting weight and small darts of the
    eyes, under whatever the scene asks for. A hand on a prop stays where it is."""
    t = CLOCK[0]
    if any(isinstance(p[k], Held) for k in ('hl', 'hr')):
        return
    slow = lambda rate, k: math.sin(t * rate + seed * k)
    p['sq'] += 0.011 * slow(3.4, 1.7)
    p['roll'] += 0.012 * slow(1.3, 2.3) + 0.007 * slow(2.9, 4.1)
    p['yaw'] += 0.020 * slow(0.9, 3.1)
    if p['lid'] < 0.7:  # eyes jump, then rest
        beat = t * 1.6 + seed
        n, u = math.floor(beat), smooth(beat % 1, 0, 0.06)
        dart = lambda k, j: 0.09 * math.sin((n + j) * 12.9898 * k + seed * 78.2)
        p['lookx'] += lerp(dart(1.0, -1), dart(1.0, 0), u)
        p['looky'] += 0.6 * lerp(dart(1.7, -1), dart(1.7, 0), u)
    for side, k in ((-1, 'hl'), (1, 'hr')):
        if p[k]:
            p[k] = (p[k][0] + 0.012 * slow(1.9, 5 + side), p[k][1], p[k][2] + 0.018 * slow(2.3, 3 + side))


class Egg:
    radius = staticmethod(radius)  # how wide the body is at each height; other shapes replace it

    def skin(self, x, z, lift=0.0):
        r = self.radius(z)
        return (x, -math.sqrt(max(0.0, r * r - x * x)) - lift, z)

    def _shell(self, shell):
        o = ball((0, 0, 0), 1, shell, self.mid, 96)
        for v in o.data.vertices:
            k = 0.80 * (1 - 0.17 * v.co.z)
            v.co.x *= k
            v.co.y *= k
            if kit.LOOK == 'clay':  # rolled by hand, so never quite round
                v.co *= 1 + 0.045 * mathutils.noise.noise(v.co * 1.9 + Vector((self.seed, 0, 0)))

    def __init__(self, name, shell, band=False, limbs=False, blush=(0.95, 0.42, 0.30), iris=(0.30, 0.13, 0.04), arms=False, wide=1.0):
        ink = mat('ink', (0.03, 0.018, 0.03), 0.16, coat=1)
        white = mat('eye white', (0.93, 0.93, 0.92), 0.10, sss=0.1, coat=1)
        glint = mat('glint', (1, 1, 1), 0.3, emit=1.6)
        limb = mat('limb', (0.11, 0.055, 0.07), 0.5)
        glove = mat('glove', (0.95, 0.92, 0.86), 0.55, sss=0.1)
        self.leg = LEG if limbs else 0
        self.who = name.lower()
        self.arms_only = arms
        self.wide = wide
        self.seed = sum(map(ord, name)) % 97 * 0.7
        self.hidden = False
        bead = kit.LOOK in ('clay', 'comic')  # plain black eyes: pressed-in beads, or solid ink
        self.root = empty(name)
        self.root.scale = (S, S, S)
        self.lift = empty(name + ' lift', self.root)
        self.body = empty(name + ' body', self.lift, (0, 0, self.leg))
        self.mid = empty(name + ' mid', self.body, (0, 0, 1))
        self._shell(shell)
        self.eyes = []
        for side in (-1, 1):
            c = self.skin(0.25 * side, 0.13)
            e = empty('eye', self.mid, c)
            e.rotation_euler = (0, 0, side * 0.16)
            sock = empty('ball', e, (0, 0.05, 0))
            ball((0, 0, 0), 1, white, sock)
            lid = lathe([(1.07 * math.cos(a), 1.07 * math.sin(a)) for a in [k * math.pi / 2 / 12 for k in range(13)]], shell, sock, seg=40)
            tube([(1.075 * math.cos(q), 1.075 * math.sin(q), 0) for q in [math.radians(-168 + 13 * j) for j in range(13)]], 0.030, limb, lid)
            low = lathe([(1.06 * math.cos(a), -1.06 * math.sin(a)) for a in [k * math.pi / 2 / 12 for k in range(13)]], shell, sock, seg=40)
            pup = empty('pupil', e)
            # An iris with a dark rim and a light lower half, a round pupil, and a wet highlight
            dark = tuple(v * 0.22 for v in iris)
            ball((0, -0.040, 0), (0.128, 0.040, 0.150), ink if bead else mat('iris rim %.2f' % iris[0], dark, 0.12, coat=1), pup, 32)
            ball((0, -0.050, -0.006), (0.108, 0.040, 0.128), ink if bead else mat('iris %.2f' % iris[0], iris, 0.12, coat=1), pup, 32)
            ball((0, -0.060, -0.040), (0.078, 0.036, 0.074), ink if bead else mat('iris glow %.2f' % iris[0], tuple(min(1, v * 2.1 + 0.03) for v in iris), 0.12, coat=1), pup, 32)
            ball((0, -0.070, 0.004), (0.066, 0.034, 0.080), ink, pup, 32)
            ball((0.046, -0.102, 0.062), (0.036, 0.012, 0.042), glint, pup, 16)
            ball((-0.040, -0.098, -0.060), (0.016, 0.008, 0.018), glint, pup, 12)
            brow = Tube(3, 0.034, limb, self.mid, [0.75, 1.1, 0.7])
            self.eyes.append((side, sock, lid, low, pup, brow))
            ch = ball(self.skin(side * 0.48, -0.12, -0.012), (0.09, 0.028, 0.055), mat('cheek %.2f %.2f %.2f' % blush, blush, 0.6), self.mid, 20)
            ch.rotation_euler = (0, 0, side * 0.62)
        self.line = Tube(5, 0.026, ink, self.mid, [0.7, 1, 1, 1, 0.7])
        self.mouth = self._patch(mat('mouth', (0.10, 0.012, 0.02), 0.6))
        self.tongue = self._patch(mat('tongue', (0.86, 0.24, 0.20), 0.35))
        self.tooth = self._patch(mat('tooth', (0.96, 0.95, 0.90), 0.3))
        self.tails = []
        if band:
            red = mat('band', (0.84, 0.13, 0.05), 0.75, sheen=0.4)
            n = 80
            c = bpy.data.curves.new('band', 'CURVE')
            c.dimensions, c.extrude, c.bevel_depth = '3D', 0.072, 0.02
            sp = c.splines.new('POLY')
            sp.points.add(n - 1)
            sp.use_cyclic_u = True
            for i in range(n):
                a = math.tau * i / n
                r = radius(0.58) + 0.018
                sp.points[i].co = (r * math.cos(a), r * math.sin(a), 0.58, 1)
            c.materials.append(red)
            self.band = [link(bpy.data.objects.new('band', c), self.mid), ball((0.56, -0.10, 0.60), (0.085, 0.08, 0.085), red, self.mid, 20)]
            self.tails = [Tube(3, 0.052, red, self.mid, [0.9, 1.1, 0.6]) for _ in range(2)]
            self.band += [t.o for t in self.tails]
        self.arms, self.legs = [], []
        if arms:
            for side in (-1, 1):
                self.arms.append((side, Tube(3, 0.056, limb, self.mid), ball((0, 0, 0), (0.115, 0.105, 0.115), glove, self.mid, 24)))
        if limbs:
            for side in (-1, 1):
                self.arms.append((side, Tube(3, 0.056, limb, self.mid), ball((0, 0, 0), (0.115, 0.105, 0.115), glove, self.mid, 24)))
                self.legs.append((side, Tube(3, 0.058, limb, self.root), ball((0, 0, 0), (0.135, 0.20, 0.075), limb, self.root, 24)))

    U, V = 22, 6

    def _patch(self, m):
        me = bpy.data.meshes.new('patch')
        u, v = self.U, self.V
        me.from_pydata([(0, 0, 0)] * ((u + 1) * (v + 1)), [], [(j * (u + 1) + i, j * (u + 1) + i + 1, (j + 1) * (u + 1) + i + 1, (j + 1) * (u + 1) + i) for j in range(v) for i in range(u)])
        o = link(bpy.data.objects.new('patch', me), self.mid)
        return _dress(o, m, True, None)

    def _lay(self, o, top_edge, bottom_edge, w, x0, lift, on):
        u, v = self.U, self.V
        co = []
        for j in range(v + 1):
            for i in range(u + 1):
                a = -math.cos(math.pi * i / u)
                z = top_edge(a) + (bottom_edge(a) - top_edge(a)) * j / v
                co += self.skin(x0 + w * a, z, lift if on else -0.2)
        o.data.vertices.foreach_set('co', co)
        o.data.update()

    def pose(self, **given):
        p = {**REST, **given}
        alive(p, self.seed)
        if not self.hidden:
            acting.act(p, self.who, CLOCK[0], any(isinstance(p[k], Held) for k in ('hl', 'hr')))
        # Talking moves the whole face: a loud syllable lifts the brows and the body
        p['sq'] += 0.07 * p['open']
        p['browh'] += 0.35 * p['open']
        p['pitch'] -= 0.05 * p['open']
        self.root.location = (p['x'], p['y'], p['z'])
        self.root.rotation_euler = (0, 0, p['yaw'])
        self.lift.location.z = -self.leg if p['seated'] else 0
        for _, a, b in self.arms + self.legs:
            a.o.hide_render = b.hide_render = (p['seated'] and not self.arms_only) or self.hidden
        q = p['sq']
        self.body.scale = (1 - q * 0.5, 1 - q * 0.5, 1 + q)
        self.body.rotation_euler = (p['pitch'], p['roll'], 0)
        # Eyes
        for side, sock, lid, low, pup, brow in self.eyes:
            k = 1.17 * p['eye']
            sock.scale = (0.185 * k, 0.12, 0.235 * k)
            shut = p['lidr'] if side > 0 and p['lidr'] is not None else p['lid']
            lid.rotation_euler = (math.radians(min(32, -80 + 172 * shut)), 0, 0)
            low.rotation_euler = (math.radians(min(75 - 80 * p['squint'], 75 - 44 * max(0, min(1, (shut - 0.45) / 0.2)))), 0, 0)
            pup.location = (0.075 * p['lookx'] * k - 0.022 * side, 0.012 * abs(p['lookx']), 0.085 * p['looky'] * k)
            pup.scale = (p['pupil'], 1 if shut < 0.60 else 0.01, p['pupil'])
            h = 0.44 + 0.05 * (k - 1) * 4 + 0.10 * p['browh']
            ang = p['browr'] if side > 0 and p['browr'] is not None else p['browa']
            pts = [(side * 0.11, h - 0.085 * ang), (side * 0.25, h + 0.045), (side * 0.40, h + 0.070 * ang - 0.01)]
            brow.set([self.skin(x, min(z, 0.86), 0.032) for x, z in pts])
        # Mouth
        w, z0, x0, sm, op = p['mw'], p['mz'], p['mx'], p['smile'], p['open']
        w *= 1.12 + 0.55 * op * math.sin(CLOCK[0] * 23 + self.seed)  # wide for an E, round for an O

        def upper(a):
            return z0 + 0.10 * sm * a * a

        def lower(a):
            return upper(a) - 0.36 * op * math.sqrt(max(0.0, 1 - a * a))

        isopen = op > 0.03
        self.line.set([self.skin(x0 + w * a, upper(a), 0.012 if not isopen else -0.1) for a in (-1, -0.5, 0, 0.5, 1)])
        self._lay(self.mouth, upper, lower, w, x0, 0.012, isopen)
        mid = lambda a: lower(a) + min(0.10, 0.17 * op) * math.sqrt(max(0.0, 1 - a * a))
        self._lay(self.tongue, mid, lower, w * 0.72, x0, 0.02, isopen and op > 0.2)
        self._lay(self.tooth, upper, lambda a: upper(a) - 0.055 * (1 - a ** 4), w * 0.86, x0, 0.021, isopen and p['teeth'] > 0)
        # Headband tails trail the motion
        sx, sz = p['sway']
        for i, t in enumerate(self.tails):
            d = 0.10 if i == 0 else -0.14
            t.set([(0.58, -0.10, 0.60), (0.79 + sx * 0.4, -0.13, 0.62 + d + sz * 0.5), (0.98 + sx, -0.06, 0.60 + d * 1.6 + sz)])
        # Limbs
        for side, arm, hand in self.arms:
            h = p['hl'] if side < 0 else p['hr']
            h = h or (side * 0.98, -0.20, -0.52)
            a = (side * 0.735 * self.wide, -0.10, -0.08 * self.wide)
            h = (h[0] * self.wide, h[1] * self.wide, h[2])
            dx, dy, dz = (h[0] - a[0], h[1] - a[1], h[2] - a[2])
            bend = max(0.0, 0.85 - math.sqrt(dx * dx + dy * dy + dz * dz)) * 0.7
            e = (a[0] + dx * 0.5 + side * bend, a[1] + dy * 0.5 - 0.02, a[2] + dz * 0.5 - 0.10 - bend * 0.5)
            arm.set([a, e, h])
            hand.location = h
        cr, sr = math.cos(p['roll']), math.sin(p['roll'])
        for side, leg, foot in self.legs:
            f = p['fl'] if side < 0 else p['fr']
            hx = side * 0.25 * cr + 0.10 * sr
            top_ = (hx, 0, LEG + 0.10)
            g = (side * 0.27 + f[0], -0.06 + f[1], 0.055 + f[2])
            leg.set([top_, ((top_[0] + g[0]) / 2 + side * 0.02, (top_[1] + g[1]) / 2 - 0.05 - f[2] * 0.3, (top_[2] + g[2]) / 2), (g[0], g[1] + 0.05, g[2] + 0.03)])
            foot.location = (g[0], g[1] - 0.05, g[2])
            foot.rotation_euler = (min(0.6, f[2] * 1.2), 0, 0)

    def show(self, on):
        self.hidden = not on
        show(self.root, on)

    def wear(self, on):
        """Headband on or off. Call it after `only`, which shows everything."""
        for o in self.band:
            o.hide_render = not on or self.hidden

    def act(self, f, t):
        """Pose from a function of time. The headband, the lean, the stretch and the
        hands all follow from how fast he is going, so nobody has to key them."""
        p, q = f(t), f(t - 0.09)
        soon, late = f(t + 0.04), f(t - 0.04)
        v = lambda k: (soon.get(k, 0) - late.get(k, 0)) / 0.08
        cap = lambda x, top: top * math.tanh(x / top)
        held = any(isinstance(p.get(k), Held) for k in ('hl', 'hr'))  # a hand on a prop stays on it
        p['roll'] = p.get('roll', 0) + (not held) * cap(0.035 * v('x'), 0.16) * (abs(v('roll')) < 3)
        p['sq'] = p.get('sq', 0) + cap(0.018 * abs(v('z')), 0.12)
        g = lambda k: p.get(k, 0) - q.get(k, 0)
        lim = lambda v: max(-0.38, min(0.38, v))
        cy, sy = math.cos(p.get('yaw', 0)), math.sin(p.get('yaw', 0))
        side = g('x') * cy + g('y') * sy
        for k in ('hl', 'hr'):
            if p.get(k) and not held:
                p[k] = (p[k][0] - cap(0.03 * v('x'), 0.12), p[k][1], p[k][2] - cap(0.035 * v('z'), 0.20))
        p.setdefault('sway', (lim(-0.8 * side - 0.7 * g('yaw') + 0.03 * math.sin(t * 5)), lim(-1.1 * g('z') - 0.6 * g('sq') + 0.02 * math.sin(t * 7))))
        self.pose(**p)


class Held(tuple):
    """Where a hand is when it is touching something."""


def reach(p, point):
    """Where a hand must be, in body space, to touch a point in the room."""
    q = p.get('sq', 0)
    body = Matrix.LocRotScale((0, 0, LEG), Euler((p.get('pitch', 0), p.get('roll', 0), 0)), (1 - q * 0.5, 1 - q * 0.5, 1 + q))
    root = Matrix.LocRotScale((p.get('x', 0), p.get('y', 0), p.get('z', 0)), Euler((0, 0, p.get('yaw', 0))), (S, S, S))
    v = (root @ body @ Matrix.Translation((0, 0, 1))).inverted() @ Vector(point)
    return Held((v.x, v.y, v.z))


class Tin(Egg):
    """A tin of chickpeas. The same face as the eggs, on a cylinder."""

    radius = staticmethod(lambda z: 0.70)

    def _shell(self, shell):
        steel = mat('steel', (0.62, 0.60, 0.57), 0.22, metal=1)
        lathe([(0, -1), (0.70, -1), (0.73, -0.97), (0.70, -0.93), (0.69, -0.90), (0.69, 0.84), (0.70, 0.88), (0.73, 0.92), (0.70, 0.95), (0.64, 0.94), (0.63, 0.6), (0, 0.6)], steel, self.mid)
        lathe([(0.695, -0.84), (0.70, -0.82), (0.70, 0.74), (0.695, 0.76)], shell, self.mid)
        for z in (-0.74, 0.66):
            lathe([(0.703, z - 0.03), (0.703, z + 0.03)], mat('label band', (0.95, 0.80, 0.42), 0.6), self.mid)
        self.inside = lathe([(0, 0.02), (0.62, 0)], mat('brine', (0.80, 0.62, 0.30), 0.08, coat=1), self.mid, (0, 0, 0.74))
        pea = mat('chickpea', (0.80, 0.56, 0.26), 0.55, sss=0.15, bump=(9, 0.3))
        for x, y in ((0, 0), (0.33, 0.1), (-0.32, 0.14), (0.1, -0.34), (-0.2, -0.3), (0.05, 0.36), (0.38, -0.22)):
            ball((x, y, 0.77), (0.17, 0.17, 0.15), pea, self.mid, 20)
        self.top = lathe([(0, 0.02), (0.60, 0.02), (0.68, 0.04), (0.68, 0), (0, 0)], steel, self.mid, (0, 0.66, 1.55))
        self.top.rotation_euler = (1.25, 0, 0)  # peeled back, like a hat blown open


def _sack(z):
    if z > 0.66:  # tied at the neck, open above it
        return 0.40 + 0.40 * (1 - math.sin(clamp((z - 0.66) / 0.16) * math.pi / 2)) + 0.20 * smooth(z, 0.84, 1.05)
    return 0.80 + 0.06 * math.cos(2.2 * z + 0.9)


class Sack(Egg):
    """A flour sack: heavy, soft at the corners, sure of itself."""

    radius = staticmethod(_sack)

    def skin(self, x, z, lift=0.0):  # squarer than an egg, so the face lies flatter
        r = self.radius(z)
        return (x, -max(0.0, r ** 4 - x ** 4) ** 0.25 - lift, z)

    def _shell(self, shell):
        hs = [k / 24 for k in range(-23, 27)]
        o = lathe([(0, -1), (0.62, -1)] + [(_sack(z), z) for z in hs] + [(0.50, 1.02), (0.30, 0.86), (0, 0.84)], shell, self.mid, seg=96)
        for v in o.data.vertices:
            x, y, z = v.co
            r = math.hypot(x, y)
            if r < 1e-6:
                continue
            a = math.atan2(y, x)
            square = (abs(math.cos(a)) ** 4 + abs(math.sin(a)) ** 4) ** -0.25
            body = 1 - smooth(z, 0.50, 0.74)
            folds = 1 + 0.10 * math.cos(9 * a) * smooth(z, 0.55, 0.78)
            v.co.x, v.co.y = x * lerp(1, square, body) * folds, y * lerp(1, square, body) * folds
        rope = mat('twine', (0.62, 0.13, 0.06), 0.8)
        for z in (0.80, 0.86):
            tube([(0.47 * math.cos(q), 0.47 * math.sin(q), z) for q in [TAU * k / 16 for k in range(17)]], 0.045, rope, self.mid)
        for e in (-0.35, 0.28):
            tube([(0.05, -0.47, 0.83), (e, -0.58, 0.72), (e * 1.5, -0.62, 0.50)], 0.035, rope, self.mid)
        text('FLOUR', 0.40, mat('sack ink', (0.10, 0.17, 0.32), 0.9), self.mid, (0, 0.89, -0.40), 'lilita-one', 'CENTER', (math.pi / 2, 0, math.pi))


class Mitt:
    """The hand from above. An oven mitt, so nobody has to model a hand."""

    def __init__(self):
        red = mat('mitt', (0.42, 0.016, 0.014), 0.95, sheen=0.15, bump=(26, 0.4), vary=(2.2, (0.54, 0.03, 0.02), 0.25, (1, 1, 1)))
        cream = mat('cuff', (0.90, 0.83, 0.68), 0.95, sheen=0.6, bump=(30, 0.3))
        thread = mat('thread', (0.94, 0.80, 0.55), 0.8)
        self.root = empty('mitt')
        self.hand = empty('mitt hand', self.root)
        a = ball((0, 0, 0.1), (0.98, 0.50, 1.55), red, self.hand, 64)
        for v in a.data.vertices:  # wider at the knuckles, flatter at the wrist
            v.co.x *= 1 - 0.20 * max(0, v.co.z)
        lathe([(0.78, 0), (0.90, 0.04), (0.93, 0.30), (0.93, 0.62), (0.88, 0.70), (0.70, 0.70)], cream, self.hand, (0, 0, 1.25)).scale = (1, 0.62, 1)
        lathe([(0.55, 0), (0.62, 6)], mat('sleeve', (0.16, 0.24, 0.40), 0.9, sheen=0.4), self.hand, (0, 0, 1.8)).scale = (1, 0.75, 1)

        def front(x, z):  # the padded face of the mitt, for stitching to lie on
            v = (z - 0.1) / 1.55
            w = 0.98 * (1 - 0.20 * max(0, v))
            return (x, -0.50 * math.sqrt(max(0.02, 1 - v * v - (x / w) ** 2)) - 0.004, z)

        for sign in (-1, 1):
            for k in range(-3, 4):
                run = [(k * 0.42 + sign * 0.62 * u, 0.05 + 1.25 * u) for u in [j / 12 - 1 for j in range(25)]]
                pts = [front(x, z) for x, z in run if (x / 0.98) ** 2 + ((z - 0.1) / 1.55) ** 2 < 0.86]
                if len(pts) > 3:
                    tube(pts, 0.010, thread, self.hand)
        self.thumb = empty('thumb', self.hand, (-0.72, -0.10, 0.55))
        ball((-0.10, -0.12, -0.62), (0.34, 0.34, 0.88), red, self.thumb, 48)

    def pose(self, x=0, y=0, z=6, tilt=0, swing=0, yaw=0, grip=0):
        self.root.location = (x, y, z)
        self.root.rotation_euler = (swing, tilt, yaw)
        self.thumb.rotation_euler = (0, 0.42 - 0.75 * grip, 0)
