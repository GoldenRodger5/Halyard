"""Short 1: The Earlobe. The healthy one is a myth, and the color is only paint.

Facts and their limits are in facts/pip-s1-earlobe.md.
"""
import math

import bpy

from kit import TAU, Cut, Mouths, ball, box, clamp, empty, hop, lathe, lerp, mat, settle, show, smooth, text, track, tube
from cast import Egg, reach
from episode_01 import Stage as First, blink, seat, shiver

FPS = 24
TITLE = 'The Earlobe'

LINES = [  # on the story clock; `cut` below sets when they are heard
    (0.30, "I'm the healthy one."),
    (2.10, "You're me, with better marketing!"),
    (5.95, "Nope! That's a myth."),
    (7.35, 'Same egg. Different hen!'),
    (9.15, 'You can usually tell by the earlobes!'),
    (13.25, "We don't have... earlobes."),
    (15.85, 'Every shell starts out white.'),
    (17.55, 'Brown goes on at the end.'),
    (19.65, "It's just a paint job!"),
    (21.45, 'I cost two dollars more, for a PAINT JOB?!'),
    (25.50, 'And lunch! Your hen eats more.'),
    (28.15, 'What about me? What about me?'),
    (29.45, 'Blue goes all the way through.'),
    (32.05, "I've always felt... deep."),
]
SPEAKERS = {0: 'bruno', 1: 'pearl', 5: 'bruno', 9: 'bruno', 11: 'blue', 13: 'blue'}
say = Mouths('short_01', LINES, SPEAKERS)
PUNCH = {'healthy', 'myth', 'dollars', 'marketing', 'hen', 'earlobes', 'white', 'brown', 'paint', 'lunch', 'blue', 'deep'}
NOTES = []

FRAME = (0.75, -0.55)
LIFT = 1.50  # the portrait stands on a crate, so Pip can stand in front of it


class Stage(First):
    def __init__(self):
        super().__init__()
        # These two stand up to speak, so here they need legs
        for name, blush in (('Dot', (0.95, 0.42, 0.30)), ('Blue', (0.80, 0.42, 0.36))):
            old = getattr(self, name.lower())
            old.show(False)
            new = Egg(name, mat({'Dot': 'speckled', 'Blue': 'blue'}[name], (0, 0, 0)), blush=blush, limbs=True)
            setattr(self, name.lower(), new)
            self.eggs[self.eggs.index(old)] = new
        g = self.portrait = empty('portrait', None, (FRAME[0], FRAME[1], LIFT))
        g.rotation_euler = (-0.12, 0, 0)
        gold = mat('gilt', (0.80, 0.50, 0.16), 0.3, metal=1)
        box((0, 0.06, 1.55), (3.3, 0.08, 3.0), mat('backcloth', (0.16, 0.06, 0.09), 0.9, vary=(1.2, (0.24, 0.09, 0.12), 0.3, (1, 1, 1))), 0.01, g)
        for x, z, w, h in ((0, 0.05, 3.62, 0.2), (0, 3.05, 3.62, 0.2), (-1.72, 1.55, 0.2, 3.2), (1.72, 1.55, 0.2, 3.2)):
            box((x, 0, z), (w, 0.24, h), gold, 0.06, g)
        for x in (-1.72, 1.72):
            for z in (0.05, 3.05):
                ball((x, -0.08, z), 0.17, gold, g)
        crate = self.crate = empty('crate', None, (FRAME[0], FRAME[1] + 0.25, 0))
        slat = mat('crate', (0.36, 0.17, 0.07), 0.75, vary=(3, (0.50, 0.26, 0.11), 0.3, (0.4, 1, 8)))
        for k in range(3):
            box((0, -0.42, 0.25 + 0.48 * k), (3.0, 0.10, 0.42), slat, 0.02, crate)
        box((0, 0, 0.70), (2.9, 0.75, 1.36), slat, 0.01, crate)
        for x in (-1.36, 1.36):
            box((x, -0.50, 0.71), (0.20, 0.08, 1.40), slat, 0.015, crate)
        self.hens = []
        red = mat('comb', (0.78, 0.05, 0.04), 0.45, sss=0.2, bump=(16, 0.3))
        ink = mat('ink', (0.03, 0.018, 0.03), 0.16, coat=1)
        for side, feather, other, lobe, shell in (
                (-1, (0.90, 0.87, 0.80), (0.80, 0.76, 0.68), mat('white lobe', (0.97, 0.95, 0.92), 0.4), self.pearl_shell()),
                (1, (0.46, 0.13, 0.04), (0.30, 0.07, 0.025), mat('red lobe', (0.86, 0.07, 0.05), 0.4), self.bruno_shell())):
            f = mat(f'feather{side}', feather, 0.95, bump=(9, 0.8), vary=(6, other, 0.2, (1, 1, 2)))
            h = empty('hen', g, (side * 0.80, -0.04, 0))
            ball((0, 0, 0.98), (0.64, 0.28, 0.66), f, h)
            ball((0, -0.02, 1.55), (0.34, 0.24, 0.55), f, h)
            for w in (-1, 1):
                ball((w * 0.50, -0.10, 0.98), (0.17, 0.15, 0.42), f, h).rotation_euler = (0, w * -0.18, 0)
            head = empty('hen head', h, (0, -0.06, 2.10))
            ball((0, 0, 0), (0.33, 0.27, 0.33), f, head)
            for k, (x, z, r) in enumerate(((-0.13, 0.33, 0.10), (0.0, 0.40, 0.13), (0.13, 0.33, 0.10))):
                ball((x, 0, z), (r, 0.07, r * 1.3), red, head, 20)
            beak = lathe([(0.11, 0), (0.07, 0.10), (0, 0.22)], mat('beak', (0.88, 0.52, 0.12), 0.4), head, (0, -0.24, -0.04), 24)
            beak.rotation_euler = (math.pi / 2 + 0.25, 0, 0)
            for w in (-1, 1):
                ball((w * 0.055, -0.25, -0.24), (0.06, 0.05, 0.13), red, head, 16)
                ball((w * 0.145, -0.225, 0.07), (0.065, 0.04, 0.075), mat('eye white', (0, 0, 0)), head, 20)
                ball((w * 0.140, -0.262, 0.065), (0.032, 0.02, 0.040), ink, head, 14)
                lid = tube([(w * 0.07, -0.275, 0.115), (w * 0.15, -0.285, 0.125), (w * 0.225, -0.24, 0.105)], 0.022, f, head)
            lobes = [ball((w * 0.300, -0.12, -0.10), (0.075, 0.075, 0.115), lobe, head, 24) for w in (-1, 1)]
            for k in range(3):
                tube([(0.36 * math.cos(a / 16 * TAU + k), -0.30 + 0.12 * math.sin(a / 16 * TAU + k), 0.20 + 0.07 * k + 0.03 * math.sin(a * 2.4 + k)) for a in range(17)], 0.055, mat('straw', (0.66, 0.42, 0.10), 0.9, bump=(40, 0.6)), h)
            egg = ball((0, -0.36, 0.44), (0.22, 0.22, 0.28), shell, h, 40)
            self.hens.append((head, lobes, egg))
        # What each of them costs
        self.tags = empty('tags', self.k.carton)
        for c, price in ((0, '$4.99'), (1, '$2.99')):
            x, y = seat(c, 0)['x'], seat(c, 0)['y'] - 0.62
            box((x, y, 0.33), (0.80, 0.03, 0.36), mat('tag', (0.98, 0.86, 0.22), 0.7), 0.012, self.tags)
            text(price, 0.32, mat('tag ink', (0.10, 0.03, 0.03), 0.8), self.tags, (x, y - 0.025, 0.22), 'lilita-one', 'CENTER')
        self.brown, self.sky = self._half('brown', (0.44, 0.185, 0.085), None), self._half('blue', (0.42, 0.66, 0.60), (0.40, 0.64, 0.585))
        b = self.brush = empty('brush')
        lathe([(0, 0), (0.05, 0.02), (0.07, 0.5), (0.05, 0.95), (0.10, 1.05), (0.10, 1.20), (0, 1.20)], mat('brush handle', (0.70, 0.42, 0.17), 0.5), b)
        lathe([(0.095, 1.18), (0.15, 1.42), (0.11, 1.62), (0, 1.66)], mat('bristle', (0.44, 0.185, 0.085), 0.8, bump=(50, 0.6)), b)
        # Matchstick, for pointing at relatives
        m = self.match = empty('match')
        box((0, 0, 0.75), (0.075, 0.075, 1.5), mat('matchwood', (0.86, 0.68, 0.42), 0.7), 0.01, m)
        ball((0, 0, 1.53), (0.085, 0.085, 0.12), mat('match head', (0.80, 0.08, 0.05), 0.7, bump=(30, 0.4)), m, 20)

    def _half(self, name, outside, inside):
        """Half an eggshell, open end down. `inside` None means it starts white and gets painted."""
        g = empty(name + ' half')
        dome = [(0.74 * math.sin(a), 1.02 * math.cos(a)) for a in [k * math.pi / 2 / 20 for k in range(21)]]
        chip = [(0.735, -0.05), (0.69, -0.05)]
        core = mat(name + ' inside', inside or (0.95, 0.93, 0.88), 0.55, sss=0.1)
        skin = bpy.data.materials.new(name + ' outside')
        skin.use_nodes = True
        nt = skin.node_tree
        b = nt.nodes['Principled BSDF']
        b.inputs['Roughness'].default_value = 0.4
        co, sep, th, mix = (nt.nodes.new('ShaderNode' + n) for n in ('TexCoord', 'SeparateXYZ', 'Math', 'Mix'))
        wob = nt.nodes.new('ShaderNodeTexNoise')
        wob.inputs['Scale'].default_value = 4
        add = nt.nodes.new('ShaderNodeMath')
        add.operation, add.inputs[1].default_value = 'MULTIPLY_ADD', 0.22
        nt.links.new(co.outputs['Object'], sep.inputs[0])
        nt.links.new(co.outputs['Object'], wob.inputs['Vector'])
        nt.links.new(wob.outputs[0], add.inputs[0])
        nt.links.new(sep.outputs['Z'], add.inputs[2])
        th.operation = 'GREATER_THAN'
        nt.links.new(add.outputs[0], th.inputs[0])
        mix.data_type = 'RGBA'
        nt.links.new(th.outputs[0], mix.inputs[0])
        mix.inputs[6].default_value, mix.inputs[7].default_value = (0.95, 0.92, 0.86, 1), (*outside, 1)
        nt.links.new(mix.outputs[2], b.inputs['Base Color'])
        setattr(self, name + '_level', th.inputs[1])
        th.inputs[1].default_value = -1.0
        lathe(dome + chip[:1], skin, g)
        lathe([(0.69 * math.sin(a), 0.97 * math.cos(a)) for a in [k * math.pi / 2 / 20 for k in range(21)]] + chip[::-1], core, g)
        return g

    @staticmethod
    def pearl_shell():
        return mat('white', (0, 0, 0))

    @staticmethod
    def bruno_shell():
        return mat('brown', (0, 0, 0))

    def only(self, *things):
        super().only(*things)
        for g in (self.portrait, self.match, self.crate, self.brown, self.sky, self.brush):
            show(g, g in things)
        show(self.tags, False)


def everyone(s):
    s.only(s.k.carton, s.pip, s.bruno, s.pearl, s.dot, s.blue)


# ── 1. Nose to nose ───────────────────────────────────────────────────────
def shot_price(s, t):
    everyone(s)
    show(s.tags, True)
    hit = 4.50  # "marketing" lands
    s.bruno.pose(**{**seat(0, 0), 'x': seat(0, 0)['x'] + 0.04}, yaw=track(t, (hit, 0.92), (hit + 0.45, 0.92), (hit + 0.65, 0.25, 'back')), pitch=0.10 * (1 - smooth(t, hit, hit + 0.3)), lid=0.36 + 0.5 * blink(t, 1.65, hit + 0.4), browa=0.8, browh=track(t, (0.1, -0.2), (0.6, 0.2), (hit, -0.2), (hit + 0.15, 0.7, 'back')), lookx=0.1, smile=track(t, (1.3, -0.1), (1.7, 0.35), (hit, 0.35), (hit + 0.3, -0.45)), mw=0.15, open=0.36 * say(t, 'bruno'), teeth=1)
    s.pearl.pose(**{**seat(1, 0), 'x': seat(1, 0)['x'] - 0.04}, yaw=-0.92, pitch=0.10, lid=0.30 + blink(t, 0.9), browa=0.5, browh=track(t, (1.4, 0), (1.65, 0.9, 'back')), browr=-0.1, lookx=-0.1, looky=track(t, (1.5, 0.1), (1.68, -0.75), (1.95, -0.75), (2.1, 0.1)), smile=track(t, (0, -0.4), (hit, -0.2), (hit + 0.3, 0.6)), mw=0.14, open=0.36 * say(t, 'pearl'), teeth=1)
    s.pip.act(lambda q: {**seat(2, 0), 'yaw': -0.40, 'lookx': track(q, (0.2, -0.9), (1.7, -0.9), (1.85, -0.4), (3.2, -0.4), (3.35, 0.1)), 'lid': 0.12 + blink(q, 1.75, 3.3), 'browh': 0.4, 'smile': 0.0, 'mw': 0.11}, t)
    s.dot.pose(**seat(0, 1), lookx=0.7, looky=-0.5, lid=0.1 + blink(t, 2.0), browh=0.5, smile=-0.2, mw=0.1)
    s.blue.pose(**seat(2, 1), lookx=-0.7, lid=0.3 + blink(t, 2.6), smile=0.1, mw=0.11, yaw=-0.3)
    s.k.light('day', centre=(-1.6, 0))
    d = smooth(t, 0, 5.3)
    return (-2.28 + 0.06 * d, -5.9 + 0.6 * d, 1.30), (-2.20 + 0.06 * d, 0, 0.98), 42, 2.6, 5.3


# ── 3. The family portrait ────────────────────────────────────────────────
def on_portrait(x, z, off=0.0):
    c, k = math.cos(0.12), math.sin(0.12)
    return (FRAME[0] + x, FRAME[1] + k * z - off, LIFT + c * z)


def shot_hens(s, now):
    # The portrait arrives, Pip says the one word that matters, and only then points
    held = 1.15
    t = min(now, 0.70) if now < 0.70 + held else now - held
    s.only(s.portrait, s.crate, s.match, s.pip)
    # Slides in on its own weight, late, and rocks to a stop
    slide = track(t, (0, 5.4), (0.42, 0, 'out'))
    s.portrait.location = (FRAME[0] + slide, FRAME[1], LIFT)
    s.crate.location = (FRAME[0] + slide, FRAME[1] + 0.25, 0)
    s.portrait.rotation_euler = (-0.12, settle(t, 0.42, 0.045, 13, 4) if t > 0.42 else 0.06, 0)
    marks = [(0.0, (-1.15, 0.70)), (0.80, (-1.15, 0.70)), (1.05, (-0.98, 0.62)), (1.22, (-0.98, 0.62)), (1.48, (0.50, 0.62)), (1.70, (0.50, 0.62)), (1.98, (-1.15, 1.55)), (2.12, (-1.15, 1.55)), (2.40, (0.36, 1.62)), (2.75, (0.36, 1.62)), (3.12, (-1.18, 2.02)), (3.62, (-1.18, 2.02)), (3.98, (0.46, 2.02))]
    x = track(t, *[(a, m[0], 'back') if i else (a, m[0]) for i, (a, m) in enumerate(marks)])
    z = track(t, *[(a, m[1], 'back') if i else (a, m[1]) for i, (a, m) in enumerate(marks)])
    tip = on_portrait(x, z, 0.62)
    # Hens notice being pointed at
    for i, (head, lobes, egg) in enumerate(s.hens):
        at = 3.02 + 0.86 * i
        near = smooth(t, at, at + 0.2) * (1 - smooth(t, at + 0.75, at + 1.0))
        head.rotation_euler = (0, 0, (-1, 1)[i] * 0.10 + (0.32, -0.32)[i] * near)
        start = (1.98, 2.40)[i]
        head.rotation_euler[1] = settle(t, start, 0.10, 16, 5) if t > start else 0
        egg.scale = [v * (1 + (settle(t, (1.05, 1.48)[i], 0.25, 14, 5) if t > (1.05, 1.48)[i] else 0)) for v in (0.22, 0.22, 0.28)]
        for lobe in lobes:
            k = 1 + 0.55 * near + (settle(t, at + 0.1, 0.30, 15, 4) if t > at + 0.1 else 0) * near
            lobe.scale = (0.075 * k, 0.075 * k, 0.115 * k)

    def f(q):
        px = track(q, (0, -0.10), (2.75, -0.10), (3.1, -0.35), (3.62, -0.35), (3.98, 0.55))
        moving = 2.75 < q < 3.1 or 3.62 < q < 3.98
        p = dict(x=px, y=-2.0, z=0.09 * abs(math.sin(q * 15)) * moving, yaw=track(q, (0.3, 0.30), (0.9, 0.06), (1.0, 0.12), (4.35, 0.45), (4.6, 0.12)), lookx=track(q, (0, 0.8), (0.55, 0.8), (0.7, 0), (2.7, 0), (2.85, 0.7), (4.4, 0.7), (4.55, 0)), looky=track(q, (2.7, 0), (2.95, 0.55), (4.4, 0.55), (4.55, 0)),
                 roll=0.05 * math.sin(q * 3.1), lid=0.12 + blink(q, 0.62, 2.78, 4.48), browh=track(q, (0.6, 0.2), (0.8, 0.7, 'back'), (4.35, 0.4), (4.6, 0.9, 'back')), browa=0.1, smile=0.6, mw=0.17, open=0.04 + 0.34 * say(6.45 + q if q > 0.71 else 5.30 + now), teeth=1, hl=(-0.90, -0.45, -0.35 + 0.12 * math.sin(q * 5)), sq=settle(q, 0.42, 0.06) if q > 0.42 else 0)
        high = smooth(tip[2], 2.3, 3.2)  # low things are pointed at from the side, high ones from underneath
        hand = (px + lerp(0.88, 0.55, high), -2.25, lerp(1.55, 2.05, high))
        p['hr'] = reach(p, hand)
        p['_hand'] = hand
        return p

    alive = dict(roll=0.06 * math.sin(now * 3.1), lid=0.12 + blink(now, 0.62, 3.78, 5.48), browh=0.5 + 0.4 * smooth(now, 0.75, 0.95) - 0.4 * smooth(now, 1.6, 1.9), browr=0.6)
    p = f(t)
    hand = p.pop('_hand')
    s.pip.act(lambda q: {k: v for k, v in {**f(q), **alive}.items() if k != '_hand'}, t)
    dx, dy, dz = (b - a for a, b in zip(hand, tip))
    n = math.sqrt(dx * dx + dy * dy + dz * dz)
    long = clamp(n + 0.12, 1.60, 2.4)
    s.match.scale = (1, 1, long / 1.60)
    s.match.location = tuple(b - v / n * long for b, v in zip(tip, (dx, dy, dz)))
    s.match.rotation_euler = (0, math.acos(clamp(dz / n, -1, 1)), math.atan2(dy, dx))
    s.k.light('day', centre=(0.1, -1.0), key=(-4.2, -6.0, 7.5))
    c = smooth(t, 2.6, 3.2)
    return lerp((0.62, -10.0, 2.6), (0.62, -9.4, 2.75), c), lerp((0.72, -0.8, 2.25), (0.68, -0.7, 2.18), c), 38, 3.4, None


# ── 4. Everybody checks ───────────────────────────────────────────────────
def shot_feel(s, t):
    everyone(s)
    word = 13.25 - 11.45

    def check(e, c, r, start, way, **more):
        """Tries to see the side of its own head. It cannot."""
        u = smooth(t, start, start + 0.35) * (1 - smooth(t, 1.75, 1.95))
        spin = u * way * (0.55 + 0.35 * smooth(t, start + 0.4, start + 1.1))
        e.pose(**{**seat(c, r), **dict(yaw=spin, roll=0.16 * way * u, lookx=way * u, looky=-0.25 * u, lid=0.10 + blink(t, start - 0.05, 1.85), browh=0.5, browa=-0.3, smile=-0.15, mw=0.10, open=0.10 * u, sq=0.05 * u), **more})

    s.pip.act(lambda q: {**seat(2, 0), 'yaw': track(q, (0.3, 0), (0.5, 0.7), (0.85, 0.7), (1.05, -0.8), (1.6, -0.8), (1.9, -0.25)), 'roll': track(q, (0.3, 0), (0.5, 0.14), (0.85, 0.14), (1.05, -0.16), (1.6, -0.16), (1.9, 0)), 'lookx': track(q, (0.2, 0), (0.45, 1), (0.85, 1), (1.05, -1), (1.7, -1), (2.0, -0.7)), 'lid': 0.10 + blink(q, 0.95, 2.1), 'browh': 0.5, 'browa': -0.4, 'smile': -0.2, 'mw': 0.11, 'open': 0.08}, t)
    check(s.pearl, 1, 0, 0.55, -1)
    check(s.dot, 0, 1, 0.15, 1, eye=1.12)
    check(s.blue, 2, 1, 0.80, -1)
    s.bruno.pose(**seat(0, 0), yaw=0.14, lid=0.44 + 0.5 * blink(t, 1.2, word + 1.95), lookx=track(t, (0.4, 0.8), (1.3, 0.8), (1.45, 0)), looky=0.0, browh=-0.4, browa=0.2, smile=-0.35, mw=0.15, open=0.36 * say(11.45 + t, 'bruno'), teeth=1, sq=0.02 * math.sin(t * 2))
    s.k.light('day', centre=(-1.6, 0))
    d = smooth(t, 1.7, 2.3)
    return lerp((-1.60, -6.3, 1.55), (-2.35, -4.9, 1.35), d), lerp((-1.60, 0, 1.12), (-2.32, 0, 1.00), d), 41, 2.6, None


# ── 5. Where the color is ─────────────────────────────────────────────────
def shell_scene(s, t0, t, half, flip, painted):
    """Pip beside half an eggshell bigger than Pip, showing the outside and then the inside."""
    s.only(s.pip, half, *([s.brush] if painted else []))
    x = 0.40
    show_in = smooth(t, flip, flip + 0.42)
    lift = track(t, (flip, 0), (flip + 0.42, 1, 'back'))
    half.location = (x, -0.35 - 0.25 * show_in, 0.06 + 0.98 * lift)
    half.rotation_euler = (-1.08 * lift, 0, 0.10 * math.sin(t * 2.2) * show_in - 0.12 * show_in)
    half.scale = (1.02, 1.02, 1.02)
    return x


def shot_paint(s, t):
    flip = 3.42
    x = shell_scene(s, 15.3, t, s.brown, flip, True)
    # Brown arrives late, from the top down, and only ever on the outside
    start, end = 1.75, 3.15
    k = clamp((t - start) / (end - start))
    s.brown_level.default_value = lerp(1.25, -0.20, k)
    sweep = math.sin((t - start) * 13) if start - 0.1 < t < end + 0.05 else 0
    z = lerp(1.10, 0.18, k)
    r = 0.72 * math.sqrt(max(0.05, 1 - (z / 1.14) ** 2))
    tip = (x + 0.62 * r * sweep - 0.1, -0.42 - r * 0.92, z)
    rest = 1 - smooth(t, start - 0.35, start - 0.05) * (1 - smooth(t, end, end + 0.25))
    tip = tuple(lerp(a, b, rest) for a, b in zip(tip, (0.05, -1.15, 1.95)))

    def f(q):
        p = dict(x=-0.92, y=-0.55, z=0, yaw=track(q, (0.1, 0.30), (0.4, 0.08), (1.4, 0.08), (1.7, 0.55), (3.2, 0.55), (3.45, 0.20)), lookx=track(q, (0.2, 0.8), (0.35, 0), (1.35, 0), (1.5, 0.8), (3.2, 0.8), (3.4, 0.0), (3.6, 0.8), (4.0, 0.8), (4.15, 0)), looky=track(q, (1.5, 0.3), (3.1, -0.3), (3.3, 0)), lid=0.13 + blink(q, 0.28, 1.42, 3.3, 5.1),
                 browh=track(q, (0.2, 0.2), (0.5, 0.6), (3.9, 0.3), (4.3, 0.7, 'back')), browa=0.0, browr=track(q, (4.0, 0.0), (4.3, 0.6)), smile=0.45, mw=0.16, mx=0.03, open=0.03 + 0.34 * say(15.55 + q), teeth=1, hl=(-0.95, -0.35, -0.40 + 0.08 * math.sin(q * 5)), roll=0.05 * math.sin(q * 3))
        anchor = (p['x'] + 0.62, -1.75, 0.70)
        far = math.dist(anchor, tip)
        hand = tuple(b + (a - b) / far * min(far, 1.25) for a, b in zip(anchor, tip))
        p['hr'] = reach(p, hand)
        p['_h'] = hand
        return p

    hand = f(t)['_h']
    s.pip.act(lambda q: {k_: v for k_, v in f(q).items() if k_ != '_h'}, t)
    d = [b - a for a, b in zip(hand, tip)]
    n = math.sqrt(sum(v * v for v in d))
    s.brush.location = tuple(b - v / n * 1.60 for b, v in zip(tip, d))
    s.brush.rotation_euler = (0, math.acos(clamp(d[2] / n, -1, 1)), math.atan2(d[1], d[0]))
    s.k.light('day', centre=(-0.2, 0))
    c = smooth(t, 0, 5.6)
    return (-0.20, -6.7 + 0.5 * c, 1.55), (-0.18, 0, 1.12), 41, 2.8, None


def shot_bill(s, t):
    everyone(s)
    show(s.tags, True)
    s.bruno.pose(**seat(0, 0), yaw=track(t, (0.3, 0.0), (1.9, 0.0), (2.15, 0.12)), looky=track(t, (0.05, 0), (0.25, -0.85), (1.05, -0.85), (1.25, 0.0)), lookx=track(t, (1.9, 0), (2.1, 0.6)), lid=track(t, (0.0, 0.40), (1.1, 0.40), (1.35, 0.06)) + blink(t, 1.15), eye=1 + 0.08 * smooth(t, 1.2, 1.4), browh=track(t, (0.3, 0.0), (0.6, 0.3), (1.2, 0.3), (1.5, 0.9, 'back')), browa=-0.2, smile=-0.35, mw=0.16, open=0.38 * say(21.25 + t, 'bruno'), teeth=1, pitch=0.10 * (1 - smooth(t, 1.05, 1.3)))
    s.pearl.pose(**seat(1, 0), yaw=-0.45, lookx=-0.6, lid=0.45, browh=0.1, browa=0.3, smile=track(t, (1.0, 0.3), (2.6, 1.0)), mw=0.13)
    s.dot.pose(**seat(0, 1), looky=-0.7, lookx=0.1, lid=0.08, browh=0.6, smile=-0.2, mw=0.1, open=0.08)
    s.pip.pose(**seat(2, 0), yaw=-0.4, lookx=-0.8, lid=0.15)
    s.blue.pose(**seat(2, 1), yaw=-0.3, lookx=-0.8, lid=0.2, smile=0.0, mw=0.1)
    s.k.light('day', centre=(-1.6, 0))
    d = smooth(t, 0, 3.2)
    return (-2.55, -5.0 + 0.5 * d, 1.25), (-2.50, 0, 0.96), 42, 2.4, 4.5


def shot_lunch(s, t):
    """The hen in the portrait, caught mid-mouthful."""
    s.only(s.portrait, s.crate)
    s.portrait.location, s.portrait.rotation_euler = (FRAME[0], FRAME[1], LIFT), (-0.12, 0, 0)
    s.crate.location = (FRAME[0], FRAME[1] + 0.25, 0)
    stop = 1.05
    chew = (1 - smooth(t, stop - 0.05, stop)) + 0.6 * (t > 1.75)
    for i, (head, lobes, egg) in enumerate(s.hens):
        for lobe in lobes:
            lobe.scale = (0.075, 0.075, 0.115)
        egg.scale = (0.22, 0.22, 0.28)
        head.rotation_euler = (0, 0, 0)
        head.location.z = 2.10
    a, b = s.hens[0][0], s.hens[1][0]
    b.location.z = 2.10 + 0.05 * math.sin(t * 22) * chew
    b.rotation_euler = (0.10 * math.sin(t * 22) * chew, 0.06 * math.sin(t * 11) * chew, -0.35 * smooth(t, stop, stop + 0.12) * (1 - smooth(t, 1.62, 1.75)))
    a.rotation_euler = (0, 0, 0.45 * smooth(t, 0.55, 0.75))
    s.k.light('day', centre=(0.1, -1.0), key=(-4.2, -6.0, 7.5))
    return (1.05, -5.4 + 0.2 * t, 3.55), (1.12, -0.6, 3.05), 44, 3.0, None


# ── 6. Blue has waited for this ───────────────────────────────────────────
def shot_blue(s, t):
    everyone(s)
    up = track(t, (0.05, 0), (0.33, 1, 'back'))
    s.blue.pose(**{**seat(2, 1), 'z': 0.34 + 0.42 * up, 'x': seat(2, 1)['x'] + 0.12, 'seated': up < 0.5}, hl=(-0.42, -0.86, -0.42), hr=(0.42, -0.86, -0.42), yaw=-0.05, lid=0.10 + blink(t, 0.35), eye=1.08 + 0.10 * up, looky=0.05, browa=-0.9, browh=0.6, smile=0.2, mw=0.13, open=0.38 * say(27.75 + t, 'blue'), teeth=1)
    turn = lambda a: smooth(t, a, a + 0.18)
    s.pip.act(lambda q: {**seat(2, 0), 'yaw': track(q, (0.95, -0.2), (1.15, 0.25)), 'lookx': track(q, (0.93, -0.4), (1.07, 0.5)), 'looky': 0.75 * smooth(q, 0.93, 1.07), 'lid': 0.10 + blink(q, 1.0), 'browh': 0.3 + 0.4 * smooth(q, 0.95, 1.15), 'browa': -0.4, 'smile': -0.1, 'mw': 0.11}, t)
    s.pearl.pose(**seat(1, 0), lid=0.18, lookx=0.9 * turn(0.80), looky=0.4 * turn(0.80), yaw=0.45 * turn(0.80), browh=0.5, smile=-0.2, mw=0.11)
    s.bruno.pose(**seat(0, 0), lid=0.40, lookx=0.9 * turn(0.9), yaw=0.55 * turn(0.9), browh=-0.2, smile=-0.3, mw=0.13)
    s.dot.pose(**seat(0, 1), lid=0.06, lookx=0.9 * turn(0.7), yaw=0.5 * turn(0.7), eye=1.12, browa=-0.9, browh=0.6, smile=-0.2, mw=0.1)
    s.k.light('day', centre=(-1.6, 0))
    d = smooth(t, 0.0, 1.5)
    return (0.35, -5.7 + 0.4 * d, 2.55), (-0.60, 0.2, 1.30), 45, 2.2, None


def shot_through(s, t):
    shell_scene(s, 27.9, t, s.sky, 0.62, False)

    def f(q):
        p = dict(x=-0.92, y=-0.55, yaw=track(q, (0.0, 0.45), (0.5, 0.45), (0.8, 0.12)), lookx=track(q, (0.1, 0.8), (0.9, 0.8), (1.05, 0.0)), looky=0.2 * smooth(q, 0.6, 0.9), lid=0.10 + blink(q, 0.98), browh=track(q, (0.6, 0.3), (0.85, 0.9, 'back')), browa=-0.1, smile=0.4, mw=0.16, open=0.03 + 0.34 * say(29.25 + q), teeth=1, hl=(-0.95, -0.35, -0.35))
        p['hr'] = reach(p, (-0.30, -0.95, lerp(0.55, 1.05, smooth(q, 0.6, 1.0))))
        return p

    s.pip.act(f, t)
    s.k.light('day', centre=(-0.2, 0))
    return (-0.20, -6.0 + 0.2 * t, 1.55), (-0.18, 0, 1.12), 41, 2.8, None


def shot_deep(s, t):
    s.only(s.k.carton, s.pip, s.blue)
    glow = smooth(t, 0.10, 0.65)
    s.pip.act(lambda q: {**seat(2, 0), 'x': -0.92, 'yaw': track(q, (1.95, 0.30), (2.15, 0.0)), 'lookx': track(q, (0.1, 0.8), (1.9, 0.8), (2.05, 0.0)), 'looky': track(q, (0, 0.5), (1.9, 0.5), (2.05, 0)), 'lid': 0.14 + blink(q, 0.9, 1.98), 'browh': 0.35, 'browr': track(q, (1.95, 0.0), (2.2, 0.7)), 'smile': 0.05, 'mw': 0.12}, t)
    s.blue.pose(**{**seat(2, 1), 'x': 0.0, 'z': 0.60 + 0.05 * glow, 'seated': False}, hl=(-0.12 - 0.3 * glow, -0.90, -0.40), hr=(0.14, -0.92, -0.45), yaw=-0.10, eye=1.08, looky=0.85 * glow, lookx=0.25 * glow, lid=lerp(0.06, 0.36, glow) + blink(t, 0.08), browa=-0.7, browh=0.6, smile=1.0 * glow, mw=0.17, open=0.34 * say(31.35 + t, 'blue'), teeth=1)
    s.k.light('day', to='dawn', u=glow * 0.8, centre=(-0.8, 0))
    s.k.key.data.energy *= 1 + 0.35 * glow
    d = smooth(t, 0, 2.6)
    return (0.25, -5.2 + 0.4 * d, 1.95), (-0.38, 0, 1.38), 46, 2.2, None


SHOTS = [
    ('price', 0.00, 5.30, shot_price),
    ('hens', 5.30, 11.45, shot_hens),
    ('feel', 11.45, 15.55, shot_feel),
    ('paint', 15.55, 21.25, shot_paint),
    ('bill', 21.25, 25.25, shot_bill),
    ('lunch', 25.25, 27.75, shot_lunch),
    ('blue', 27.75, 29.25, shot_blue),
    ('through', 29.25, 31.35, shot_through),
    ('deep', 31.35, 34.35, shot_deep),
]
END = 34.5
cut = Cut(say, start=0.25, beats={5.3: 0.3, 11.45: 0.55, 15.55: 0.45, 21.25: 0.05, 25.25: 0.15, 27.75: 0.02, 29.25: 0.05, 31.35: 0.35, 34.35: 1.0}, gaps=[0, -0.05, 0.05, 0.05, 0.05, 0.4, 0.05, 0.02, 0.1, 0.05, 0.05, 0.05, 0.05, 0.25])
LINES, SHOTS, NOTES, END = cut.apply(LINES, SHOTS, NOTES, END)

BAND = dict(low='marimba', lead='saxello short', top='vibes', bed='bowed vibes')  # a tango nobody will win


def score(m, a):
    m = cut.mix(m)
    mu = lambda t, x, g=1.0, p=0.0: m.put('music', t, x, g, p)
    fx = lambda t, x, g=1.0, p=0.0: m.put('fx', t, x, g, p)
    # A tango for two eggs who will not back down
    fx(0.0, a.thump(), 0.45), mu(0.0, a.pad([45, 52, 57, 60], 1.8), 0.24)
    for i, (at, n) in enumerate(((0.0, 45), (0.56, 52), (0.75, 57), (1.12, 52), (1.50, 44), (2.06, 52), (2.25, 56), (2.62, 52))):
        mu(at, a.pizz(n), 0.29, -0.2), fx(at, a.tick(), 0.08)
    for i, n in enumerate((45, 52, 57, 52)):
        mu(3.0 + i * 0.37, a.pizz(n), 0.24, -0.2)
    fx(4.52, a.clack(1, 700), 0.34), mu(4.54, a.pizz(41), 0.40), fx(4.60, a.squeak(300, 190, 0.30), 0.10, -0.3)
    # The family portrait, with all the ceremony it can carry
    h = 5.30
    fx(h, a.scrub(0.40), 0.34, 0.4), fx(h, a.whoosh(0.42, 120, 1400), 0.40, 0.4), fx(h + 0.42, a.thump(), 0.80), fx(h + 0.56, a.squeak(260, 220, 0.25), 0.05)
    mu(h + 0.42, a.pad([45, 49, 52, 57], 2.4), 0.32)
    h += 1.15
    for i in range(6):
        mu(h + 0.60 + i * 0.42, a.pizz((45, 40, 45, 50, 45, 40)[i]), 0.26, -0.2), mu(h + 0.81 + i * 0.42, a.brush(), 0.06, 0.2)
    for t, n in ((1.05, 76), (1.48, 78), (1.98, 73), (2.40, 74)):  # egg, egg, hen, hen
        fx(h + t, a.clack(1, 1300), 0.20), mu(h + t, a.marimba(n), 0.15)
    for i, t in enumerate((3.12, 3.98)):
        fx(h + t, a.squeak(700 + 120 * i, 860 + 120 * i, 0.14), 0.10, 0.2), mu(h + t, a.pizz(62 + 3 * i), 0.26)
    # From here each sound is placed against its own shot, so a retimed line moves both
    drawn = (11.40, 15.30, 21.00, 24.20, 26.40, 27.90, 29.80)
    starts = [shot[1] for shot in SHOTS[2:]]

    def on(t):
        k = max((i for i, d in enumerate(drawn) if t >= d - 0.05), default=0)
        return t - drawn[k] + starts[k]

    mu = lambda t, x, g=1.0, p=0.0: m.put('music', on(t), x, g, p)
    fx = lambda t, x, g=1.0, p=0.0: m.put('fx', on(t), x, g, p)
    # Silence, and five eggs turning in cardboard
    for i, t in enumerate((0.15, 0.50, 0.65, 0.80, 1.05, 1.60, 1.72)):
        fx(11.40 + t, a.squeak(480 - 40 * (i % 3), 420 + 50 * (i % 4), 0.18), 0.055, (-0.5, 0.5, 0.1, 0.6, 0.5, -0.4, 0.2)[i])
    fx(13.02, a.tick(), 0.16), mu(15.02, a.pizz(44), 0.28)
    # A little workshop waltz: white, then brown, then the trick
    w = 0.29
    for i in range(18):
        mu(15.36 + i * w, a.pizz((50, 57, 62, 45, 57, 61)[i % 6]), 0.22 if i % 3 == 0 else 0.13, -0.2)
    mu(15.60, a.celesta(74), 0.10), mu(16.3, a.celesta(78), 0.08)
    for i in range(6):
        fx(17.05 + i * 0.235, a.scrub(0.17), 0.20, 0.35 * (-1) ** i)
    fx(18.72, a.whoosh(0.38, 300, 2600), 0.30, 0.3), fx(19.06, a.pop(520), 0.22, 0.3)
    mu(19.06, a.pad([50, 54, 57, 62], 1.6), 0.30), mu(19.06, a.celesta(86), 0.10), mu(19.16, a.celesta(90), 0.09)
    # The bill
    mu(21.02, a.pizz(38), 0.36), fx(22.20, a.boing(210), 0.12), mu(22.24, a.pizz(44), 0.30), mu(23.86, a.pizz(43), 0.30)
    for i in range(9):  # lunch
        fx(24.22 + i * 0.115, a.clack(1, 900 + 160 * (i % 2)), 0.20, 0.2)
    fx(25.27, a.squeak(520, 380, 0.16), 0.08), fx(25.98, a.clack(1, 950), 0.16), fx(26.12, a.clack(1, 1100), 0.12)
    # Blue stands up; a small warm tune that has waited its turn
    fx(26.46, a.boing(260), 0.12, 0.3), fx(26.72, a.plop(1, 340), 0.22, 0.3)
    fx(28.50, a.whoosh(0.38, 300, 2600), 0.28, 0.3), mu(28.90, a.celesta(85), 0.10), mu(29.0, a.celesta(88), 0.09)
    glow = 29.90
    mu(glow, a.pad([57, 61, 64, 69], 2.4), 0.40)
    for i, n in enumerate((69, 73, 76, 81, 76, 73, 76, 81, 85, 88)):
        mu(glow + i * 0.13, a.pizz(n), 0.15, 0.3 * (-1) ** i), mu(glow + i * 0.13, a.celesta(n + 12), 0.05, -0.3 * (-1) ** i)
    fx(31.92, a.pop(520), 0.18), mu(31.94, a.marimba(81), 0.18), mu(32.10, a.marimba(57), 0.18)
