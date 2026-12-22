"""Short 1: The Earlobe. Brown or white, and who decides.

Facts and their limits are in facts/pip-s1-earlobe.md.
"""
import math

from kit import TAU, Mouths, ball, box, clamp, empty, hop, lathe, lerp, mat, settle, show, smooth, track, tube
from cast import Egg, reach
from episode_01 import Stage as First, blink, seat, shiver

FPS = 24
TITLE = 'The Earlobe'

LINES = [
    (0.25, "I'm the healthy one."),
    (2.00, "You're... beige."),
    (3.85, 'Can anybody prove that?'),
    (6.60, "It's just the hen."),
    (8.00, 'White hen, white egg.'),
    (9.60, 'Red hen, brown egg.'),
    (11.35, 'You can usually tell by the earlobes.'),
    (16.10, "We don't have earlobes."),
    (18.75, 'What about me?'),
    (21.30, 'South America.'),
    (23.25, 'I knew it.'),
]
SPEAKERS = {0: 'bruno', 1: 'pearl', 2: 'dot', 7: 'bruno', 8: 'blue', 10: 'blue'}
say = Mouths('short_01', LINES, SPEAKERS)
PUNCH = {'healthy', 'beige', 'prove', 'earlobes', 'america'}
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
        # Matchstick, for pointing at relatives
        m = self.match = empty('match')
        box((0, 0, 0.75), (0.075, 0.075, 1.5), mat('matchwood', (0.86, 0.68, 0.42), 0.7), 0.01, m)
        ball((0, 0, 1.53), (0.085, 0.085, 0.12), mat('match head', (0.80, 0.08, 0.05), 0.7, bump=(30, 0.4)), m, 20)

    @staticmethod
    def pearl_shell():
        return mat('white', (0, 0, 0))

    @staticmethod
    def bruno_shell():
        return mat('brown', (0, 0, 0))

    def only(self, *things):
        super().only(*things)
        for g in (self.portrait, self.match, self.crate):
            show(g, g in things)


def everyone(s):
    s.only(s.k.carton, s.pip, s.bruno, s.pearl, s.dot, s.blue)


# ── 1. Nose to nose ───────────────────────────────────────────────────────
def shot_nose(s, t):
    everyone(s)
    hit = 2.0 + 0.55  # the word lands
    s.bruno.pose(**{**seat(0, 0), 'x': seat(0, 0)['x'] + 0.05}, yaw=track(t, (hit, 0.98), (hit + 0.55, 0.98), (hit + 0.75, 0.10, 'back')), pitch=0.12 * (1 - smooth(t, hit, hit + 0.3)), lid=0.36 + 0.5 * blink(t, 1.75, hit + 0.45), browa=0.8, browh=track(t, (hit, -0.3), (hit + 0.12, 0.7, 'back')), lookx=0.1, smile=-0.35, mw=0.15, open=0.36 * say(t, 'bruno'), sq=settle(t, hit, -0.08, 14, 5) if t > hit else 0.03, teeth=1)
    s.pearl.pose(**{**seat(1, 0), 'x': seat(1, 0)['x'] - 0.05}, yaw=-0.98, pitch=0.12, lid=0.30 + blink(t, 0.95), browa=0.5, browh=track(t, (1.55, 0), (1.75, 0.9, 'back')), browr=-0.1, lookx=-0.1, looky=track(t, (1.6, 0.1), (1.75, -0.7), (1.95, -0.7), (2.05, 0.1)), smile=track(t, (0, -0.4), (hit, -0.2), (hit + 0.3, 0.6)), mw=0.13, open=0.36 * say(t, 'pearl'), teeth=1)
    # Three who wish they lived somewhere else
    side = lambda a, b: track(t, (0.2, -0.8), (1.55, -0.8), (1.7, 0.1), (hit + 0.1, 0.1), (hit + 0.22, -0.9))
    s.pip.act(lambda q: {**seat(2, 0), 'yaw': -0.42, 'lookx': side(0, 0), 'lid': 0.10 + blink(q, 1.2, 2.95), 'eye': 1 + 0.18 * smooth(q, hit, hit + 0.15), 'browh': 0.3 + 0.6 * smooth(q, hit, hit + 0.15), 'browa': -0.6, 'smile': -0.3, 'mw': 0.11, 'open': 0.22 * smooth(q, hit, hit + 0.15), 'sq': -0.03}, t)
    s.dot.pose(**seat(0, 1), lookx=track(t, (0.3, 0.2), (1.7, 0.2), (1.9, 0.9)), looky=-0.5, eye=1.15, lid=0.05, browa=-1, browh=0.6, smile=-0.6, mw=0.1, open=0.1)
    s.blue.pose(**seat(2, 1), lookx=-0.8, lid=0.25 + blink(t, 0.6), smile=0.25, mw=0.12, browh=0.2, yaw=-0.3)
    s.k.light('day', centre=(-1.6, 0))
    d = smooth(t, 0, 3.6)
    return (-2.42 + 0.08 * d, -5.5 + 0.6 * d, 1.30), (-2.32 + 0.08 * d, 0, 1.02), 42, 2.4, 5.2


# ── 2. Dot asks the only good question ────────────────────────────────────
def shot_ask(s, t):
    everyone(s)
    rise = track(t, (0.05, 0), (0.28, 1, 'back'))
    all_ = smooth(t, 1.62, 1.85)
    s.dot.pose(**{**seat(0, 1), 'z': 0.34 + 0.45 * rise, 'seated': rise < 0.5}, eye=1.12, lid=0.05 + blink(t, 1.75), lookx=track(t, (0.3, 0), (0.7, 0.4), (1.6, 0.4), (1.8, 0.9)), looky=-0.35, browa=-0.7, browh=0.7, smile=-0.1, mw=0.13, open=0.40 * say(3.60 + t, 'dot'), roll=0.10 * math.sin(t * 5) * (1 - all_), teeth=1)
    s.bruno.pose(**seat(0, 0), lid=0.42 + 0.4 * blink(t, 1.2), lookx=0.9 * all_, looky=0.8 * (1 - all_), yaw=0.5 * all_, browh=-0.1, smile=-0.35, mw=0.14)
    s.pearl.pose(**seat(1, 0), lid=0.28 + blink(t, 0.5), lookx=lerp(-0.7, 0.9, all_), looky=0.7 * (1 - all_), yaw=0.5 * all_, browh=0.3, smile=-0.3, mw=0.12)
    s.blue.pose(**seat(2, 1), lid=0.12, lookx=lerp(-0.6, -0.1, all_), looky=-0.4 * all_, smile=0.1, mw=0.12, browh=0.4)
    s.pip.act(lambda q: {**seat(2, 0), 'yaw': -0.15, 'lookx': track(q, (0.3, -0.7), (1.85, -0.7), (1.98, 0.0)), 'looky': 0.1, 'lid': 0.10 + blink(q, 1.93), 'browh': track(q, (1.95, 0), (2.10, 0.9, 'back')), 'browr': 0.4, 'smile': track(q, (1.95, 0.0), (2.2, 1.0, 'back')), 'mw': 0.15, 'mx': 0.04}, t)
    s.k.light('day', centre=(-1.6, 0))
    d = t / 2.4
    return (-1.78, -7.2 + 0.4 * d, 1.9), (-1.75, 0, 1.25), 41, 2.8, None


# ── 3. The family portrait ────────────────────────────────────────────────
def on_portrait(x, z, off=0.0):
    c, k = math.cos(0.12), math.sin(0.12)
    return (FRAME[0] + x, FRAME[1] + k * z - off, LIFT + c * z)


def shot_hens(s, t):
    s.only(s.portrait, s.crate, s.match, s.pip)
    # Slides in on its own weight, late, and rocks to a stop
    slide = track(t, (0, 5.4), (0.42, 0, 'out'))
    s.portrait.location = (FRAME[0] + slide, FRAME[1], LIFT)
    s.crate.location = (FRAME[0] + slide, FRAME[1] + 0.25, 0)
    s.portrait.rotation_euler = (-0.12, settle(t, 0.42, 0.045, 13, 4) if t > 0.42 else 0.06, 0)
    marks = [(0.0, (-1.15, 0.70)), (1.95, (-1.20, 1.62)), (2.55, (-0.98, 0.62)), (3.55, (0.36, 1.62)), (4.25, (0.50, 0.62)), (5.45, (-1.18, 2.02)), (6.45, (0.46, 2.02))]
    x = track(t, *[(a, m[0], 'back') if i else (a, m[0]) for i, (a, m) in enumerate(marks)])
    z = track(t, *[(a, m[1], 'back') if i else (a, m[1]) for i, (a, m) in enumerate(marks)])
    tip = on_portrait(x, z, 0.62)
    # Hens notice being pointed at
    for i, (head, lobes, egg) in enumerate(s.hens):
        near = smooth(t, 5.25 + i, 5.45 + i) * (1 - smooth(t, 6.2 + i, 6.5 + i))
        head.rotation_euler = (0, 0, (-1, 1)[i] * 0.10 + (0.32, -0.32)[i] * near)
        start = (1.95, 3.55)[i]
        head.rotation_euler[1] = settle(t, start, 0.10, 16, 5) if t > start else 0
        egg.scale = [v * (1 + (settle(t, (2.55, 4.25)[i], 0.25, 14, 5) if t > (2.55, 4.25)[i] else 0)) for v in (0.22, 0.22, 0.28)]
        for lobe in lobes:
            k = 1 + 0.55 * near + (settle(t, 5.45 + i, 0.30, 15, 4) if t > 5.45 + i else 0) * near
            lobe.scale = (0.075 * k, 0.075 * k, 0.115 * k)

    def f(q):
        px = track(q, (0, -0.35), (3.1, -0.35), (3.6, 0.55), (4.9, 0.55), (5.3, -0.35), (6.1, -0.35), (6.5, 0.55))
        moving = (3.1 < q < 3.6) or (4.9 < q < 5.3) or (6.1 < q < 6.5)
        p = dict(x=px, y=-2.0, z=0.09 * abs(math.sin(q * 15)) * moving, yaw=track(q, (0.3, 0.30), (0.9, 0.06), (1.7, 0.06), (1.95, 0.55), (6.75, 0.55), (7.05, 0.12)), lookx=track(q, (0, 0.8), (0.55, 0.8), (0.7, 0), (1.7, 0), (1.85, 0.7), (6.9, 0.7), (7.05, 0)), looky=track(q, (1.7, 0), (1.95, 0.45), (6.9, 0.55), (7.05, 0)),
                 roll=0.05 * math.sin(q * 3.1), lid=0.12 + blink(q, 1.75, 3.35, 5.1, 7.1), browh=track(q, (0.6, 0.2), (0.8, 0.7, 'back'), (6.8, 0.4), (7.1, 0.9, 'back')), browa=0.1, smile=0.6, mw=0.17, open=0.04 + 0.34 * say(6.0 + q), teeth=1, hl=(-0.90, -0.45, -0.35 + 0.12 * math.sin(q * 5)), sq=settle(q, 0.42, 0.06) if q > 0.42 else 0)
        high = smooth(tip[2], 2.3, 3.2)  # low things are pointed at from the side, high ones from underneath
        hand = (px + lerp(0.88, 0.55, high), -2.25, lerp(1.55, 2.05, high))
        p['hr'] = reach(p, hand)
        p['_hand'] = hand
        return p

    p = f(t)
    hand = p.pop('_hand')
    s.pip.act(lambda q: {k: v for k, v in f(q).items() if k != '_hand'}, t)
    dx, dy, dz = (b - a for a, b in zip(hand, tip))
    n = math.sqrt(dx * dx + dy * dy + dz * dz)
    long = clamp(n + 0.12, 1.60, 2.4)
    s.match.scale = (1, 1, long / 1.60)
    s.match.location = tuple(b - v / n * long for b, v in zip(tip, (dx, dy, dz)))
    s.match.rotation_euler = (0, math.acos(clamp(dz / n, -1, 1)), math.atan2(dy, dx))
    s.k.light('day', centre=(0.1, -1.0), key=(-4.2, -6.0, 7.5))
    c = smooth(t, 4.95, 5.6)
    return lerp((0.62, -10.0, 2.6), (0.62, -8.4, 3.2), c), lerp((0.72, -0.8, 2.25), (0.66, -0.6, 2.75), c), 38, 3.4, None


# ── 4. Everybody checks ───────────────────────────────────────────────────
def shot_feel(s, t):
    everyone(s)
    word = 16.10 - 13.90

    def check(e, c, r, start, way, **more):
        """Tries to see the side of its own head. It cannot."""
        u = smooth(t, start, start + 0.35) * (1 - smooth(t, 1.75, 1.95))
        spin = u * way * (0.55 + 0.35 * smooth(t, start + 0.4, start + 1.1))
        e.pose(**{**seat(c, r), **dict(yaw=spin, roll=0.16 * way * u, lookx=way * u, looky=-0.25 * u, lid=0.10 + blink(t, start - 0.05, 1.85), browh=0.5, browa=-0.3, smile=-0.15, mw=0.10, open=0.10 * u, sq=0.05 * u), **more})

    s.pip.act(lambda q: {**seat(2, 0), 'yaw': track(q, (0.3, 0), (0.5, 0.7), (0.85, 0.7), (1.05, -0.8), (1.6, -0.8), (1.9, -0.25)), 'roll': track(q, (0.3, 0), (0.5, 0.14), (0.85, 0.14), (1.05, -0.16), (1.6, -0.16), (1.9, 0)), 'lookx': track(q, (0.2, 0), (0.45, 1), (0.85, 1), (1.05, -1), (1.7, -1), (2.0, -0.7)), 'lid': 0.10 + blink(q, 0.95, 2.1), 'browh': 0.5, 'browa': -0.4, 'smile': -0.2, 'mw': 0.11, 'open': 0.08}, t)
    check(s.pearl, 1, 0, 0.55, -1)
    check(s.dot, 0, 1, 0.15, 1, eye=1.12)
    check(s.blue, 2, 1, 0.80, -1)
    s.bruno.pose(**seat(0, 0), yaw=0.14, lid=0.44 + 0.5 * blink(t, 1.2, word + 1.95), lookx=track(t, (0.4, 0.8), (1.3, 0.8), (1.45, 0)), looky=0.0, browh=-0.4, browa=0.2, smile=-0.35, mw=0.15, open=0.36 * say(13.90 + t, 'bruno'), teeth=1, sq=0.02 * math.sin(t * 2))
    s.k.light('day', centre=(-1.6, 0))
    d = smooth(t, 1.7, 2.3)
    return lerp((-1.60, -6.3, 1.55), (-2.35, -4.9, 1.35), d), lerp((-1.60, 0, 1.12), (-2.32, 0, 1.00), d), 41, 2.6, None


# ── 5. Blue has waited for this ───────────────────────────────────────────
def shot_blue(s, t):
    everyone(s)
    up = track(t, (0.10, 0), (0.40, 1, 'back'))
    s.blue.pose(**{**seat(2, 1), 'z': 0.34 + 0.42 * up, 'x': seat(2, 1)['x'] + 0.12, 'seated': up < 0.5}, hl=(-0.42, -0.86, -0.42), hr=(0.42, -0.86, -0.42), yaw=-0.05, lid=0.10 + blink(t, 0.45, 1.75), eye=1.08 + 0.10 * up, looky=0.05, browa=-0.9, browh=0.6, smile=track(t, (0, 0.2), (1.3, 0.2), (1.8, -0.35)), mw=0.13, open=0.38 * say(18.20 + t, 'blue'), teeth=1)
    turn = lambda a: smooth(t, a, a + 0.18)
    s.pip.act(lambda q: {**seat(2, 0), 'yaw': track(q, (1.30, -0.2), (1.50, 0.25)), 'lookx': track(q, (1.28, -0.4), (1.42, 0.5)), 'looky': 0.75 * smooth(q, 1.28, 1.42), 'lid': 0.10 + blink(q, 1.38), 'browh': 0.3 + 0.4 * smooth(q, 1.3, 1.5), 'browa': -0.4, 'smile': -0.1, 'mw': 0.11, 'open': 0.12 * smooth(q, 1.4, 1.6)}, t)
    s.pearl.pose(**seat(1, 0), lid=0.18, lookx=0.9 * turn(1.05), looky=0.4 * turn(1.05), yaw=0.45 * turn(1.05), browh=0.5, smile=-0.2, mw=0.11)
    s.bruno.pose(**seat(0, 0), lid=0.40, lookx=0.9 * turn(1.18), yaw=0.55 * turn(1.18), browh=-0.2, smile=-0.3, mw=0.13)
    s.dot.pose(**seat(0, 1), lid=0.06, lookx=0.9 * turn(0.95), yaw=0.5 * turn(0.95), eye=1.12, browa=-0.9, browh=0.6, smile=-0.4, mw=0.1, open=0.1)
    s.k.light('day', centre=(-1.6, 0))
    d = smooth(t, 0.0, 2.2)
    return (0.35, -5.7 + 0.5 * d, 2.55), (-0.60, 0.2, 1.30), 45, 2.2, 5.9 - 0.55 * d


def shot_where(s, t):
    s.only(s.k.carton, s.pip, s.blue)
    glow = smooth(t, 1.95, 2.5)
    s.pip.act(lambda q: {**seat(2, 0), 'x': -0.92, 'yaw': track(q, (0.45, 0.35), (0.65, 0.0), (1.9, 0.0), (2.2, 0.30)), 'lookx': track(q, (0.4, 0.9), (0.6, 0), (1.9, 0), (2.1, 0.8)), 'looky': track(q, (1.9, 0), (2.1, 0.5)), 'lid': 0.12 + blink(q, 0.52, 1.7), 'browh': track(q, (0.4, 0.2), (0.7, 0.8, 'back')), 'browr': 0.3, 'smile': 0.1, 'mw': 0.13, 'open': 0.03 + 0.34 * say(20.60 + q), 'teeth': 1}, t)
    s.blue.pose(**{**seat(2, 1), 'x': 0.0, 'z': 0.60 + 0.05 * glow, 'seated': False}, hl=(-0.12 - 0.3 * glow, -0.90, -0.40), hr=(0.12 + 0.02 * glow, -0.92, lerp(-0.40, -0.52, glow)), yaw=-0.10, eye=1.08 + 0.12 * smooth(t, 1.2, 1.4) - 0.1 * glow, looky=lerp(0.0, 0.85, glow), lookx=0.25 * glow, lid=lerp(0.06, 0.34, glow) + blink(t, 1.85), browa=-0.7, browh=0.5 + 0.4 * smooth(t, 1.2, 1.4), smile=track(t, (1.2, -0.3), (1.9, 0.1), (2.4, 1.1)), mw=track(t, (1.9, 0.11), (2.4, 0.19)), open=0.20 * smooth(t, 1.2, 1.35) * (1 - glow) + 0.36 * say(20.60 + t, 'blue'), teeth=1)
    s.k.light('day', to='dawn', u=glow * 0.8, centre=(-0.8, 0))
    s.k.key.data.energy *= 1 + 0.35 * glow
    d = smooth(t, 0, 4)
    return (0.25, -5.6 + 0.6 * d, 1.95), (-0.38, 0, 1.38), 46, 2.2, None


SHOTS = [
    ('nose', 0.0, 3.60, shot_nose),
    ('ask', 3.60, 6.00, shot_ask),
    ('hens', 6.00, 13.90, shot_hens),
    ('feel', 13.90, 18.20, shot_feel),
    ('blue', 18.20, 20.60, shot_blue),
    ('where', 20.60, 24.60, shot_where),
]
END = 24.75


def score(m, a):
    mu = lambda t, x, g=1.0, p=0.0: m.put('music', t, x, g, p)
    fx = lambda t, x, g=1.0, p=0.0: m.put('fx', t, x, g, p)
    # A tango for two eggs who will not back down
    fx(0.0, a.thump(), 0.45), mu(0.0, a.pad([45, 52, 57, 60], 1.6), 0.24)
    for i, (at, n) in enumerate(((0.0, 45), (0.56, 52), (0.75, 57), (1.12, 52), (1.50, 44), (1.88, 52))):
        mu(at, a.pizz(n), 0.30, -0.2), fx(at, a.tick(), 0.10)
    # "Beige" stops the band
    fx(2.55, a.clack(1, 700), 0.36), mu(2.58, a.pizz(41), 0.40)
    fx(2.62, a.squeak(300, 190, 0.30), 0.12, -0.3), fx(3.15, a.whoosh(0.30, 300, 2400), 0.14, -0.3)
    # Dot comes up like a cork
    fx(3.66, a.boing(300), 0.20, -0.4), fx(3.86, a.plop(1, 420), 0.26, -0.4)
    for i, n in enumerate((69, 72, 75)):
        mu(4.05 + i * 0.32, a.marimba(n), 0.10)
    for i in range(3):  # and nobody has an answer
        fx(5.12 + i * 0.16, a.tick(), 0.24, -0.4 + 0.3 * i)
    mu(5.58, a.celesta(81), 0.14, 0.3), mu(5.66, a.celesta(88), 0.12, 0.3)
    # The family portrait, with all the ceremony it can carry
    fx(6.0, a.scrub(0.40), 0.34, 0.4), fx(6.0, a.whoosh(0.42, 120, 1400), 0.40, 0.4), fx(6.42, a.thump(), 0.80), fx(6.56, a.squeak(260, 220, 0.25), 0.05)
    mu(6.42, a.pad([45, 49, 52, 57], 2.2), 0.34)
    b = 0.42
    for i in range(11):
        t = 6.60 + i * b
        mu(t, a.pizz((45, 40, 45, 40, 50, 45, 50, 45, 52, 47, 45)[i]), 0.26, -0.2)
        mu(t + b / 2, a.brush(), 0.06, 0.2)
    for t, n in ((7.95, 73), (8.55, 76), (9.55, 74), (10.25, 78)):  # hen, egg, hen, egg
        fx(t, a.clack(1, 1300), 0.22), mu(t, a.marimba(n), 0.17)
        mu(t, a.celesta(n + 12), 0.05)
    # Earlobes: one leans in, the music leans out
    mu(11.30, a.pad([50, 53, 57], 2.2), 0.22)
    for i, t in enumerate((11.45, 12.45)):
        fx(t, a.squeak(700 + 120 * i, 860 + 120 * i, 0.14), 0.10, 0.2)
        mu(t, a.pizz(62 + 3 * i), 0.26)
    # Silence, and five eggs turning in cardboard
    for i, t in enumerate((14.05, 14.40, 14.55, 14.70, 14.95, 15.50, 15.62)):
        fx(t, a.squeak(480 - 40 * (i % 3), 420 + 50 * (i % 4), 0.18), 0.055, (-0.5, 0.5, 0.1, 0.6, 0.5, -0.4, 0.2)[i])
    fx(15.92, a.tick(), 0.16)
    mu(17.62, a.pizz(45), 0.32), mu(17.84, a.pizz(44), 0.32)
    # Blue stands up; a small warm tune that has waited its turn
    fx(18.28, a.boing(260), 0.12, 0.3), fx(18.56, a.plop(1, 340), 0.22, 0.3)
    for i in range(3):
        fx(19.15 + 0.13 * i, a.squeak(420, 470, 0.10), 0.05, -0.4 + 0.2 * i)
    mu(19.55, a.marimba(69), 0.10), mu(20.0, a.marimba(70), 0.09)
    glow = 22.50
    mu(glow, a.pad([57, 61, 64, 69], 2.2), 0.40)
    for i, n in enumerate((69, 73, 76, 81, 76, 73, 76, 81, 85, 88)):
        mu(glow + i * 0.115, a.pizz(n), 0.16, 0.3 * (-1) ** i), mu(glow + i * 0.115, a.celesta(n + 12), 0.05, -0.3 * (-1) ** i)
    fx(24.12, a.pop(520), 0.20), mu(24.14, a.marimba(81), 0.18), mu(24.30, a.marimba(57), 0.18)
