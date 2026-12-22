"""Episode 2: Just the Whites.

Out of eggs, one minute to eight, and a tin that thinks it is garbage. Sources are in facts/pip-02-aquafaba.md.
"""
import math
import random

from kit import TAU, Cut, Mouths, Tube, ball, box, clamp, empty, hop, lathe, lerp, mat, settle, show, smooth, text, track, tube
from cast import Egg, Mitt, Sack, Tin, reach
from episode_01 import Stage as First, blink, shiver

FPS = 24
TITLE = 'Just the Whites'

LINES = [  # on the story clock; `cut` below sets when they are heard
    (0.20, 'They need four egg whites. There are five of us.'),
    (2.05, 'So we took a vote.'),
    (3.35, 'What vote? When?!'),
    (4.30, 'Just now! You won!'),
    (5.75, 'You know it needs four of us, right?'),
    (7.00, 'New vote! New vote!'),
    (8.85, 'Flax! It worked for a whole egg.'),
    (10.35, "Nope. That's glue."),
    (12.60, 'Egg whites whip up fluffy. I need something that turns into a cloud!'),
    (15.95, "Hey! What's that, going down the sink?"),
    (17.25, "Chickpea water. Nobody wants it. I'm garbage."),
    (20.95, 'You... foam.'),
    (22.50, 'Stop! Stop pouring! I need you!'),
    (24.20, 'Two spoons is one egg white.'),
    (27.00, 'Eight spoons, and everybody lives!'),
    (29.50, 'Now whisk! Faster! Faster!'),
    (34.00, 'If this falls... so do we.'),
    (37.10, "That's a cloud!"),
    (38.90, 'Four whites. Zero eggs!'),
    (41.00, "So I'm... not garbage?"),
    (43.30, "You're dessert."),
    (46.60, "Mmm! What's in this?"),
    (49.45, "Me! Me! It's me!"),
    (51.00, 'Okay. Run.'),
]
# Lines that are not Pip's. The hand has a voice and no face
SPEAKERS = {1: 'bruno', 3: 'pearl', 5: 'bruno', 10: 'tin', 19: 'tin', 21: 'hand', 22: 'tin'}
say = Mouths('episode_02', LINES, SPEAKERS)

DRAIN = (-0.6, -1.9)


class Stage(First):
    def __init__(self):
        super().__init__()
        steel = mat('steel', (0, 0, 0))
        self.tin = Tin('Tin', mat('label', (0.10, 0.36, 0.30), 0.55), blush=(0.20, 0.50, 0.40))
        self.sack = Sack('Sack', mat('sack', (0.80, 0.70, 0.52), 0.95, bump=(60, 0.35), sheen=0.3), blush=(0.80, 0.45, 0.30))
        self.sack.root.scale = (1.5, 1.35, 1.5)
        # A sink, seen from the height of an egg
        d = self.drain = empty('drain', None, (*DRAIN, 0.0))
        china = mat('china', (0.90, 0.88, 0.82), 0.16, coat=0.8)
        bowl = lathe([(0, 0.05), (0.86, 0.06), (1.02, 0.14), (1.08, 0.30), (1.12, 0.62), (1.16, 0.68), (1.24, 0.68), (1.28, 0.62), (1.28, 0.10), (1.24, 0.0)], china, d, seg=96)
        for v in bowl.data.vertices:  # square with soft corners, which is what says sink and not bowl
            a = math.atan2(v.co.y, v.co.x)
            k = (abs(math.cos(a)) ** 5 + abs(math.sin(a)) ** 5) ** -0.2
            v.co.x, v.co.y = v.co.x * k, v.co.y * k
        lathe([(0, 0.075), (0.20, 0.080), (0.25, 0.062)], steel, d)
        for i in range(6):
            a = TAU * i / 6
            ball((0.12 * math.cos(a), 0.12 * math.sin(a), 0.080), (0.030, 0.030, 0.006), mat('hole', (0.004, 0.004, 0.005), 1), d, 14)
        tube([(0.30, 1.42, 0), (0.30, 1.42, 1.5), (0.30, 1.36, 2.25), (0.30, 1.00, 2.50), (0.30, 0.50, 2.25), (0.30, 0.42, 1.92)], 0.13, steel, d)
        for x in (-0.22, 0.82):
            tube([(x, 1.42, 0), (x, 1.42, 0.45)], 0.07, steel, d)
            ball((x, 1.42, 0.55), (0.26, 0.11, 0.11), steel, d, 20)
        # Froth, where the water lands: more of it every second, whatever anyone thinks of it
        froth = mat('froth', (0.95, 0.92, 0.84), 0.30, sss=0.3, coat=0.4)
        rnd = random.Random(8)
        self.froth = [(rnd.random() ** 0.6, rnd.random() * TAU, rnd.uniform(0.035, 0.085), ball((0, 0, -5), 1, froth, d, 16)) for _ in range(170)]
        # What a vote looks like
        v = self.ballot = empty('ballot', None, (0, -1.5, 0))
        box((0, 0, 1.45), (2.9, 0.05, 2.7), mat('ballot paper', (0.95, 0.91, 0.80), 0.9), 0.02, v)
        pen, red = mat('ballot ink', (0.06, 0.07, 0.16), 0.7), mat('ballot red', (0.75, 0.04, 0.03), 0.7)
        text('WHO GOES IN', 0.36, pen, v, (0, -0.04, 2.32), 'lilita-one', 'CENTER')
        text('THE BOWL?', 0.36, pen, v, (0, -0.04, 1.96), 'lilita-one', 'CENTER')
        for i, (n, z) in enumerate((('PIP', 1.36), ('BRUNO', 0.92), ('PEARL', 0.48))):
            text(n, 0.34, red if i == 0 else pen, v, (-1.20, -0.04, z), 'caveat-brush', 'LEFT')
        self.tally = [tube([(0.12 + 0.25 * i, -0.05, 1.30), (0.15 + 0.25 * i, -0.05, 1.48), (0.13 + 0.25 * i, -0.05, 1.66)], 0.030, red, v) for i in range(4)]
        brine = mat('brine', (0, 0, 0))
        self.stream = Tube(5, 0.10, brine)
        self.wet = lathe([(0, 0.03), (0.45, 0.02), (0.55, 0)], brine, d, (0, 0, 0.02))
        self.brinepool = lathe([(0, 0.05), (0.5, 0.045), (0.85, 0.02), (0.97, -0.04)], brine, self.k.bowl, (0, 0, 0.56))
        self.scoopful = lathe([(0, 0.03), (0.36, 0.0)], brine, self.k.scoop)
        # Whisk, held by the handle; its origin is the bottom of the wires
        w = self.whisk = empty('whisk')
        for i in range(5):
            a = math.pi * i / 5
            tube([(0.27 * math.sin(u * math.pi) ** 0.8 * math.cos(a) * s, 0.27 * math.sin(u * math.pi) ** 0.8 * math.sin(a) * s, 0.95 * (1 - math.cos(u * math.pi)) / 2) for s, u in [(1, j / 6) for j in range(7)]], 0.017, steel, w)
            tube([(-0.27 * math.sin(u * math.pi) ** 0.8 * math.cos(a), -0.27 * math.sin(u * math.pi) ** 0.8 * math.sin(a), 0.95 * (1 - math.cos(u * math.pi)) / 2) for u in [j / 6 for j in range(7)]], 0.017, steel, w)
        lathe([(0.05, 0.92), (0.075, 0.98), (0.085, 1.5), (0.10, 2.0), (0.06, 2.08), (0, 2.09)], mat('whisk grip', (0.84, 0.13, 0.05), 0.35, coat=0.6), w)
        white = mat('foam', (0.95, 0.93, 0.89), 0.65, sss=0.35, bump=(5, 0.25))
        f = self.foam = empty('foam', self.k.bowl, (0, 0, 0.60))
        lathe([(0, 0.34), (0.35, 0.33), (0.70, 0.24), (0.92, 0.10), (0.96, -0.02), (0.90, -0.12), (0, -0.14)], white, f)
        for i in range(8):  # soft folds, left by the whisk
            a = TAU * i / 8
            o = ball((0.60 * math.cos(a), 0.60 * math.sin(a), 0.17 + 0.03 * (i % 2)), (0.36, 0.22, 0.20), white, f, 24)
            o.rotation_euler = (0, 0, a + 0.9)
        for i in range(5):
            a = TAU * i / 5 + 0.5
            o = ball((0.28 * math.cos(a), 0.28 * math.sin(a), 0.36), (0.30, 0.20, 0.17), white, f, 24)
            o.rotation_euler = (0, 0, a + 0.9)
        # One peak, with the little hook that says it is ready
        self.peak = tube([(0, 0, 0.30), (0.02, 0, 0.55), (0.03, 0, 0.72), (0.12, 0, 0.84), (0.22, 0, 0.79)], 0.24, white, f, [1.25, 0.85, 0.50, 0.25, 0.06])
        self.hats = []
        toast = mat('meringue', (0.96, 0.90, 0.78), 0.8, sss=0.3, bump=(7, 0.2))
        for _ in range(4):
            h = empty('meringue')
            prof = [(0, 0)]
            for j in range(4):
                r = 0.40 - 0.095 * j
                prof += [(r, 0.02 + 0.13 * j), (r + 0.045, 0.075 + 0.13 * j), (r - 0.01, 0.14 + 0.13 * j)]
            lathe(prof + [(0.05, 0.60), (0, 0.68)], toast, h)
            self.hats.append(h)
        self.step = empty('step')
        box((0, 0, 0.42), (5.4, 1.15, 0.84), mat('step', (0.72, 0.46, 0.22), 0.5, vary=(2, (0.80, 0.55, 0.30), 0.25, (0.4, 5, 5))), 0.07, self.step)
        # The same bowl seen from the bottom, made deeper so its rim fits a tall frame
        self.well = empty('well', None, (0, -3.0, 0))
        lathe([(0, 0), (0.45, 0.02), (0.72, 0.5), (0.90, 1.5), (0.98, 2.36), (1.03, 2.42), (1.10, 2.40), (1.06, 2.2)], mat('glaze', (0, 0, 0)), self.well)
        lathe([(0.931, 1.86), (0.957, 2.12)], mat('stripe', (0, 0, 0)), self.well).scale = (0.99, 0.99, 1)
        self.beads = [ball((0, 0, -5), 1, brine, seg=16) for _ in range(5)]
        # A lamp to look up at from the bottom of a bowl
        g = self.lamp = empty('lamp', None, (0, 0, 8.2))
        lathe([(0.25, 0.9), (0.5, 0.7), (1.5, 0), (1.55, 0), (0.55, 0.8), (0.25, 1.0)], mat('shade', (0.75, 0.22, 0.07), 0.4, coat=0.5), g)
        ball((0, 0, 0.25), 0.42, mat('bulb', (1, 0.80, 0.50), 1, emit=5), g)
        lathe([(0, 2.2), (9, 2.2)], mat('ceiling', (0.62, 0.42, 0.24), 0.9), g)

    def only(self, *things):
        super().only(*things)
        for g in (self.drain, self.ballot, self.whisk, self.lamp, self.step, self.well, *self.hats, self.stream.o):
            show(g, g in things)
        for e in (self.tin, self.sack):
            e.show(e in things)
        for o in self.beads:
            o.location.z = -5
        for o in (self.foam, self.brinepool, self.scoopful, self.k.pool, self.k.powder, self.k.heap, self.k.wetheap):
            show(o, False)


def bowl_eye(s, x=0, y=0, z=0):
    s.k.bowl.location, s.k.bowl.rotation_euler, s.k.bowl.scale = (x, y, z), (0, 0, 0), (1, 1, 1)


# ── 1. Looking up from the bottom of the bowl ─────────────────────────────
def shot_ring(s, t):
    s.only(s.well, s.lamp, *(e for e in s.eggs if e is not s.gone))
    s.lamp.location = (0.0, -3.0, 8.2)
    cast = [(s.pip, 90, 0.0), (s.pearl, 18, 0.10), (s.dot, -54, 0.22), (s.blue, 234, 0.32), (s.bruno, 162, 0.16)]
    at_pip = (0, -0.95, -0.65, 0.65, 0.95)  # which way each of them has to look to see him
    for i, (e, deg, late) in enumerate(cast):
        a = math.radians(deg)
        out = smooth(t, 8.22 + 0.04 * i, 8.52 + 0.04 * i)  # everybody leaves at once
        r = (1.40 if e is s.pip else 1.50) + 1.6 * out
        count = 7.15 + 0.16 * i  # each looks at the next, all the way round
        p = dict(x=r * math.cos(a), y=-3.0 + r * math.sin(a), z=1.95 - (0.34 * 0.62 if e is s.pip else 0) + settle(t, late, -0.05), yaw=a - math.pi / 2 + shiver(t + i, 0.008), pitch=1.02 - 0.6 * out,
                 looky=track(t, (1.8, -0.7), (2.0, 0.0)), lookx=track(t, (1.95 + 0.07 * i, 0), (2.07 + 0.07 * i, at_pip[i]), (count, at_pip[i]), (count + 0.12, 0.95), (7.95, 0.95), (8.07, -0.95)),
                 eye=track(t, (6.7, 1.0), (6.9, 1.18, 'back')), lid=lerp(0.24, 0.06, smooth(t, 6.7, 6.9)) + blink(t, 1.15 + 0.09 * i, 3.9 + 0.13 * i), browh=0.3 + 0.3 * smooth(t, 6.7, 6.9), browa=track(t, (6.6, 0.1), (6.95, -1)),
                 smile=track(t, (1.9, 0.2), (2.2, 0.5), (6.7, 0.5), (6.95, -0.7)), open=0.12 * smooth(t, 6.7, 6.9), mw=0.13, teeth=1)
        if e is s.pip:
            p.update(lookx=track(t, (1.95, 0), (2.1, -0.95), (4.15, -0.95), (4.35, 0.95), (5.35, 0.95), (5.55, 0), (count, 0), (count + 0.12, 0.95), (7.95, 0.95), (8.07, -0.95)), lid=0.10 + blink(t, 1.2, 3.25, 5.45), eye=1 + 0.18 * smooth(t, 3.2, 3.35), browh=track(t, (2.0, 0.3), (2.3, 0.9, 'back'), (5.3, 0.9), (5.6, 0.4)), browa=track(t, (2.0, 0.1), (3.3, -0.6), (5.4, -0.6), (5.7, 0.2)), smile=track(t, (1.9, 0.5), (2.3, -0.2), (7.0, 0.1), (7.4, -0.6)), open=0.05 + 0.34 * say(t), hl=(-0.75, -0.75, -0.30), hr=(0.75, -0.75, -0.30))
            s.pip.act(lambda q, p=p: p, t)
        else:
            if e is s.bruno:
                p.update(lid=max(p['lid'], 0.36), browh=-0.1, browa=0, smile=lerp(0.1, -0.35, smooth(t, 6.7, 6.95)), open=0.34 * say(t, 'bruno'))
            if e is s.pearl:
                p['open'] = max(p['open'], 0.32 * say(t, 'pearl'))
            e.pose(**p)
    s.k.light('day', centre=(0, -3.0))
    s.k.fill.location, s.k.fill.rotation_euler = (0, -3.0, 0.45), (math.pi, 0, 0)
    s.k.fill.data.energy, s.k.fill.data.size, s.k.fill.data.color = 26, 0.7, (1, 0.86, 0.70)
    for o in (s.k.key, s.k.fill, s.k.rim):
        o.visible_camera = False
    d = smooth(t, 0, 8.2)
    return (0.0, -3.04, 0.10 + 0.12 * d), (0.0, -2.95, 6), 20.5, 5.6, 2.2


def shot_ballot(s, t):
    """The result, in case anybody missed it."""
    s.only(s.ballot, s.bruno, s.pearl)
    normal_fill(s)
    for i, o in enumerate(s.tally):
        o.hide_render = t < 0.10 + 0.13 * i
    s.ballot.rotation_euler = (0, 0.05 + settle(t, 0, 0.12, 16, 6), 0)
    s.ballot.location.z = track(t, (0, -1.6), (0.16, 0.42, 'back'))
    s.bruno.pose(x=-1.10, y=-2.5, yaw=0.30, lid=0.42, lookx=track(t, (0.5, 0.7), (0.62, 0.0)), looky=track(t, (0.5, 0.5), (0.62, 0)), browa=0.2, smile=-0.1, mw=0.13)
    s.pearl.pose(x=1.12, y=-2.5, yaw=-0.25, lid=0.06, eye=1.08, browh=0.8, smile=0.9, mw=0.16, teeth=1, open=0.46 * say(4.25 + t, 'pearl'), sq=0.05 * math.sin(t * 16), roll=0.06 * math.sin(t * 9))
    s.k.light('day', centre=(0, -1.8))
    return (0, -8.8 + 0.5 * t, 1.75), (0, -1.8, 1.62), 41, 3.4, None


def normal_fill(s):
    s.k.fill.data.size = 6


# ── 2. Flax does not let go ───────────────────────────────────────────────
def shot_glue(s, t):
    s.only(s.pip, s.k.bowl, s.whisk)
    normal_fill(s)
    show(s.k.pool, True)
    s.k.pool.location.z, s.k.pool.scale = 0.62, (1, 1, 1)
    yank, slip = 1.05, 3.05
    up = track(t, (yank, 0), (yank + 0.35, 0.62, 'back'), (slip, 0.62), (slip + 0.25, 0.80))
    sway = 0.16 * math.sin((t - yank) * 5.2) * math.exp(-0.7 * max(0, t - yank)) if t > yank else 0
    bx, by = 0.95, -1.75
    bz = up + 0.02
    bowl_eye(s, bx, by, bz)
    s.k.bowl.rotation_euler = (0, sway, 0)
    stir = 0.24 * (1 - smooth(t, yank - 0.25, yank))
    wx, wy = bx + stir * math.cos(t * 13), by + stir * math.sin(t * 13)
    s.whisk.location = (wx, wy, bz + 0.30)
    s.whisk.rotation_euler = (0, -0.30 + sway * 0.6, 0)
    grip = (wx + 1.75 * math.sin(-0.30 + sway * 0.6), wy - 0.02, bz + 0.30 + 1.75 * math.cos(-0.30 + sway * 0.6))

    def f(q):
        heave = smooth(q, yank - 0.05, yank + 0.3)
        flat = smooth(q, 1.55, 1.75)  # looks at us: so that's that
        p = dict(x=-0.52, y=-1.75, z=0, yaw=track(q, (yank, 0.55), (1.55, 0.45), (1.75, 0.08), (2.2, 0.08), (2.4, 0.42)), roll=track(q, (yank, 0.10), (yank + 0.3, -0.14, 'back')) + 0.4 * sway, sq=0.03 * math.sin(q * 26) * (1 - heave) + 0.05 * heave,
                 lookx=track(q, (1.5, 0.8), (1.65, 0), (2.15, 0), (2.3, 0.6)), looky=track(q, (1.0, -0.1), (yank + 0.2, 0.3), (1.65, 0), (2.15, 0), (2.4, 0.85)), lid=track(q, (yank, 0.12), (yank + 0.2, 0.05), (1.6, 0.42), (2.15, 0.42), (2.35, 0.08)) + blink(q, 1.95), browh=track(q, (1.0, 0), (1.2, 0.8, 'back'), (1.6, -0.3), (2.15, -0.3), (2.4, 0.6)), browa=0.1,
                 smile=-0.35, mw=0.13, open=0.05 + 0.32 * say(8.75 + q), teeth=1)
        p['hl'] = reach(p, (grip[0] - 0.03, grip[1] - 0.06, grip[2] - 0.12))
        p['hr'] = reach(p, (grip[0] + 0.05, grip[1] - 0.10, grip[2] - 0.32))
        return p

    s.pip.act(f, t)
    s.k.light('day', centre=(0.2, -1.4))
    d = smooth(t, 0.9, 1.5)
    return (0.52, -8.0 + 0.4 * d, 1.45), (0.50, -1.4, 1.30 + 0.12 * d), 39, 2.8, None


def shot_dream(s, t):
    """What he needs, drawn in the air above him."""
    s.only(s.pip, s.k.bowl)
    normal_fill(s)
    show(s.k.bowl, False)
    show(s.foam, True)
    puff = track(t, (1.55, 0.0), (1.85, 1.0, 'back'))  # on the word
    s.k.bowl.location, s.k.bowl.rotation_euler, s.k.bowl.scale = (0.1, -1.0, 1.55), (0, 0, 0.3 * t), (1, 1, 1)
    s.foam.location.z = 0.62 + 0.05 * math.sin(t * 5)
    s.foam.scale = (max(0.01, 0.95 * puff),) * 2 + (max(0.01, 1.05 * puff),)

    def f(q):
        whip = 1 - smooth(q, 1.05, 1.20)
        up = smooth(q, 1.50, 1.68)
        a = q * 21
        still, point = (0.55, -0.80, 0.10), (0.50, -0.45, 0.98)
        hr = tuple(lerp(u + v * whip, w, up) for u, v, w in zip(still, (0.16 * math.cos(a), 0.10 * math.sin(a), 0.16 * math.sin(a)), point))
        return dict(x=0.05, y=-1.6, yaw=0.10 * math.sin(q * 3), lid=0.10 + blink(q, 1.40), eye=1 + 0.10 * up, lookx=track(q, (0, 0), (1.1, 0), (1.25, 0.6), (1.5, 0.2)), looky=0.85 * up, pitch=-0.12 * up, browh=0.4 + 0.5 * up, smile=0.3 + 0.7 * up, mw=0.16, open=0.05 + 0.42 * say(12.50 + q), teeth=1, hl=(lerp(-0.55, -0.92, up), -0.70, lerp(-0.10, 0.60, up)), hr=hr, sq=settle(q, 1.68, 0.07) if q > 1.68 else 0.02 * math.sin(q * 21) * whip)

    s.pip.act(f, t)
    s.k.light('day', centre=(0, -1.4))
    d = smooth(t, 1.4, 1.8)
    return (0, lerp(-5.8, -7.4, d), lerp(1.30, 1.70, d)), (0, -1.5, lerp(1.10, 1.62, d)), 41, 2.6, None


# ── 3. What chickpeas float in ────────────────────────────────────────────
def pour(s, t, tx, ty, tz, tilt, flow, land):
    """A stream from the tin's lip to `land`; its bottom runs ahead of its top."""
    lip = (tx + 0.62 * (math.cos(tilt) * 0.70 + math.sin(tilt) * 1.95), ty, tz + 0.62 * (math.cos(tilt) * 1.95 - math.sin(tilt) * 0.70))
    s.stream.o.hide_render = flow <= 0.02
    reach_ = clamp(flow)
    pts = []
    for i in range(5):
        u = i / 4 * reach_
        pts.append((lerp(lip[0], land[0], 1 - (1 - u) ** 2) + 0.02 * math.sin(t * 17 + i * 2), ty, lerp(lip[2], land[2], u ** 1.6)))
    s.stream.set(pts, [1.5, 1.1, 0.85 + 0.12 * math.sin(t * 21), 0.8, 1.1])


TIN = (-2.32, 1.60)


def tin_pose(s, t, tilt, **face):
    s.step.location, s.step.scale = (-4.62, DRAIN[1] + 0.05, 0), (1, 1, 1.86)
    s.tin.pose(**{**dict(x=TIN[0], y=DRAIN[1], z=TIN[1], roll=tilt, yaw=0.0), **face})


def frothing(s, t, since, x=0.0):
    """The heap grows from the middle, and every bubble jostles."""
    n = 170 * clamp((t - since) / 3.2) ** 0.7
    for i, (far, a, r, o) in enumerate(s.froth):
        k = smooth(n - i, 0, 5)
        o.hide_render = k <= 0
        spread = 0.75 * far
        o.location = (x + spread * math.cos(a), spread * math.sin(a) * 0.9, 0.12 + (1 - far) * 0.30 * clamp((t - since) / 3) + 0.03 * math.sin(t * 11 + i))
        o.scale = (r * k * (1 + 0.12 * math.sin(t * 9 + i * 2)),) * 3


def splash(s, t, x, z):
    for i, o in enumerate(s.beads):
        u = (t * 2.6 + i * 0.2) % 1
        a = i * 2.4 + int(t * 2.6 + i * 0.2) * 1.7
        o.location = (x + 0.55 * u * math.cos(a), DRAIN[1] + 0.45 * u * math.sin(a), z + 1.5 * u - 1.9 * u * u)
        o.scale = (0.045 * (1 - 0.5 * u),) * 3


def shot_pour(s, t):
    """The tin tips itself over, glugs, and pours itself away."""
    s.only(s.tin, s.step, s.drain, s.stream.o, s.pip)
    normal_fill(s)
    glug = 0.05 * math.sin(t * 19) * math.exp(-1.6 * max(0, t - 0.4)) * (t > 0.4)
    tilt = track(t, (0, 0.25), (0.40, 0.95, 'back'), (4.2, 1.10)) + glug
    tin_pose(s, t, tilt, lookx=track(t, (0.9, 0.5), (1.05, 0.9), (2.4, 0.9), (2.55, 0.2)), looky=track(t, (0.9, -0.3), (1.05, 0.5), (2.4, 0.5), (2.6, -0.4)), lid=0.42 + 0.5 * blink(t, 1.3, 2.9), smile=track(t, (1.6, 0.1), (3.6, -0.45)), mw=0.16, open=0.36 * say(15.50 + t, 'tin'), teeth=1, browh=track(t, (1.4, -0.2), (1.6, 0.6, 'back'), (2.6, 0.1)), browa=-0.6 * smooth(t, 2.4, 3.2))
    x = DRAIN[0] - 0.12
    pour(s, t, TIN[0], DRAIN[1], TIN[1], tilt, clamp((t - 0.24) / 0.16), (x, DRAIN[1], 0.10))
    if t > 0.42:
        splash(s, t, x, 0.28)
    frothing(s, t, 0.45, -0.12)
    s.wet.scale = (1.5, 1.5, 1)
    s.wet.location.z = 0.055
    show(s.wet, t > 0.42)

    def f(q):
        # Runs in, and has to grab the rim to stop
        x = track(q, (0, 4.2), (0.42, 1.02, 'out'))
        rim = smooth(q, 0.36, 0.5)
        p = dict(x=x, y=-2.35, z=0, yaw=-0.55, roll=track(q, (0, 0.32), (0.30, 0.24), (0.50, -0.20, 'back'), (0.78, -0.04)), lookx=track(q, (0, -0.6), (1.6, -0.75), (2.9, -0.75), (3.05, -0.9)), looky=track(q, (0.4, 0.2), (1.2, 0.85), (2.7, 0.85), (3.0, -0.7)), lid=0.10 + blink(q, 1.2, 2.75), browh=track(q, (0.3, 0.1), (0.5, 0.7, 'back')), browa=-0.2, browr=0.4,
                 smile=-0.1, mw=0.13, open=0.05 + 0.40 * say(15.50 + q), teeth=1, fl=(-0.10, -0.10, 0), fr=(0.10, 0.05, 0.10 * (1 - smooth(q, 0.3, 0.5))), sq=settle(q, 0.42, -0.10) if q > 0.42 else 0.06)
        p['hl'] = lerp((-1.05, -0.3, 0.45), tuple(reach(p, (DRAIN[0] + 1.12, -2.45, 0.70))), rim)
        point = smooth(q, 0.55, 0.68) * (1 - smooth(q, 1.5, 1.7))
        p['hr'] = lerp((0.80, -0.55, -0.35), (-0.20, -1.15, 0.05 + 0.12 * math.sin(q * 16)), point)
        return p

    s.pip.act(f, t)
    s.k.light('day', centre=(-0.8, -1.5))
    d = smooth(t, 0.2, 4.2)
    return (-0.72 + 0.12 * d, -9.4 + 0.9 * d, 3.7 - 0.2 * d), (-0.72 + 0.12 * d, -1.8, 1.40), 40, 3.2, None


# ── 4. Float ──────────────────────────────────────────────────────────────
def shot_float(s, t):
    s.only(s.pip)
    normal_fill(s)
    got = 0.72

    def f(q):
        g = smooth(q, got, got + 0.18)
        return dict(x=0.1, y=-1.4, yaw=-0.34 + 0.30 * g, lookx=lerp(-0.7, 0.0, g), looky=track(q, (0, -0.5), (got, -0.4), (got + 0.15, 0.05), (1.65, 0.05), (1.8, -0.9)), eye=1 + 0.22 * g, pupil=1 + 0.18 * g, lid=0.30 * (1 - g) + 0.04 + blink(q, 0.45), browh=track(q, (got, 0), (got + 0.16, 1, 'back')), browa=0.0, roll=track(q, (0, 0.10), (got, 0.12), (got + 0.2, 0.0, 'back')),
                    smile=track(q, (got, -0.1), (got + 0.4, 0.2), (1.3, 1.1)), mw=track(q, (got, 0.08), (1.35, 0.22)), open=track(q, (got - 0.05, 0), (got + 0.08, 0.32), (0.95, 0.04)) + 0.34 * say(20.20 + q), teeth=1, hl=(-0.72, -0.62, -0.35), hr=(0.80, -0.55, -0.45))

    s.pip.act(f, t)
    s.k.light('day', centre=(0, -1.0), key=(-3.5, -5, 6))
    d = t / 2.1
    return (0.0, -4.7 + 0.55 * d, 1.15), (0.10, -1.4, 0.98), 48, 1.8, None


def shot_catch(s, t):
    """He throws the bowl like a frisbee, and it is under the water before the word is out."""
    s.only(s.tin, s.step, s.drain, s.stream.o, s.pip, s.k.bowl)
    normal_fill(s)
    let, hit = 0.26, 0.62
    u = clamp((t - let) / (hit - let))
    x = DRAIN[0] - 0.12
    bowl_eye(s, lerp(1.35, x, u), lerp(-2.9, DRAIN[1], u), lerp(1.55, 0.14, u) + 1.7 * u * (1 - u) + (0.10 * abs(settle(t, hit, 1, 20, 7)) if t > hit else 0))
    s.k.bowl.scale = (0.86,) * 3
    s.k.bowl.rotation_euler = ((1 - u) * 0.5, lerp(-0.5, 0, u) + (settle(t, hit, 0.12, 22, 6) if t > hit else 0), -9 * u)
    tilt = 1.06
    tin_pose(s, t, tilt, lookx=track(t, (0.2, 0.3), (0.35, 0.9)), looky=-0.3, lid=track(t, (0.1, 0.4), (0.25, 0.05)), eye=1 + 0.15 * smooth(t, 0.1, 0.25), browh=track(t, (0.1, 0), (0.28, 1, 'back')), smile=-0.2, mw=0.09, open=0.18 * smooth(t, 0.1, 0.3))
    caught = t > hit
    pour(s, t, TIN[0], DRAIN[1], TIN[1], tilt, 1, (x, DRAIN[1], 0.62 if caught else 0.10))
    splash(s, t, x, 0.80 if caught else 0.28)
    frothing(s, t + 4.5, 0.45, -0.12)
    level = smooth(t, hit, 1.5)
    show(s.brinepool, caught)
    s.brinepool.location.z, s.brinepool.scale = lerp(0.20, 0.56, level), (lerp(0.55, 1, level),) * 2 + (1,)

    def f(q):
        wind, throw = smooth(q, 0.0, 0.16), smooth(q, let - 0.06, let + 0.08)
        after = smooth(q, 0.85, 1.05)
        return dict(x=1.10, y=-2.4, z=0.35 * math.sin(math.pi * clamp((q - 0.18) / 0.40)), yaw=-0.55 + 0.7 * wind * (1 - throw), roll=0.30 * wind - 0.62 * throw + 0.32 * after, lookx=-0.8, looky=0.1, lid=0.06, eye=1.10, browa=lerp(0.8, 0.0, after), browh=0.7, smile=track(q, (0.5, -0.3), (1.0, 1.0)), mw=0.18, open=0.06 + 0.50 * say(22.45 + q), teeth=1, sq=-0.12 * wind * (1 - throw) + 0.10 * throw * (1 - after), hl=lerp((-0.4, -1.0, 0.2), (-1.05, -0.35, 0.60), throw), hr=lerp((0.7, -0.9, 0.55), (-0.15, -1.15, 0.45), throw), fr=(0.1, 0.35 * throw * (1 - after), 0.2 * throw * (1 - after)))

    s.pip.act(f, t)
    s.k.light('day', centre=(-0.6, -1.5))
    return (-0.38, -9.4 + 0.5 * smooth(t, 0.2, 0.7), 3.4), (-0.38, -1.8, 1.40), 38, 2.8, None


# ── 5. Two spoons, four times ─────────────────────────────────────────────
PAIRS = [0.75, 1.75, 2.75, 3.75]


def shot_count(s, t):
    others = (s.pearl, s.dot, s.blue, s.bruno)
    s.only(s.pip, s.k.bowl, s.k.scoop, s.step, *others)
    s.step.location = (0.30, 0.55, 0)
    normal_fill(s)
    bx, by = -0.30, -2.05
    bowl_eye(s, bx, by)
    done = sum(smooth(t, a, a + 0.2) for a in PAIRS) / 4
    show(s.brinepool, True)
    s.brinepool.location.z, s.brinepool.scale = lerp(0.26, 0.58, done), (lerp(0.62, 1.0, done),) * 2 + (1,)
    beat = min((abs(t - a) for a in PAIRS), default=9)
    # The spoon goes round like a mill wheel: over, tip, under, and up full
    k = clamp((t - 0.15) / 1.0, 0, 4)
    ph = (k % 1.0) if t < 4.15 else 0
    dip = 0.5 + 0.5 * math.cos(TAU * (ph - 0.60))  # 1 when tipping
    tipx, tipz = bx - 0.05 + 0.75 * (1 - dip), 1.35 + 0.55 * math.sin(TAU * ph)
    ang = 1.25 * dip ** 3
    s.k.scoop.location = (tipx, by - 0.10, tipz)
    s.k.scoop.rotation_euler = (0, -ang, 0)
    show(s.scoopful, dip < 0.86)
    for i, o in enumerate(s.beads):
        for a in PAIRS:
            u = (t - a + 0.12 - 0.035 * i) / 0.22
            if 0 < u < 1:
                o.location = (bx - 0.40 + 0.03 * i, by - 0.10, lerp(1.25, 0.5, u * u))
                o.scale = (0.055, 0.055, 0.09)
    handle = (tipx + 1.45 * math.cos(ang), by - 0.10, tipz + 1.45 * math.sin(ang))

    def f(q):
        c = clamp((q - 0.15) / 1.0, 0, 4)
        nod = math.sin(TAU * c)
        p = dict(x=1.80, y=-2.0, yaw=-0.42, roll=0.07 * nod, sq=0.04 * nod, lookx=track(q, (3.9, -0.85), (4.1, 0)), looky=0.1, lid=0.14 + blink(q, 2.2), browa=0.4, browh=0.2, smile=0.5, mw=0.16, open=0.05 + 0.32 * say(24.05 + q), teeth=1)
        p['hl'] = reach(p, handle)
        p['hr'] = (0.85, -0.55, -0.45)
        return p

    s.pip.act(f, t)
    for i, e in enumerate(others):  # one breath out for each white paid
        safe = smooth(t, PAIRS[i] + 0.12, PAIRS[i] + 0.35)
        drop = settle(t, PAIRS[i] + 0.15, -0.13, 9, 3)
        e.pose(x=-1.42 + 1.12 * i, y=0.45, z=0.84, yaw=0.18 - 0.12 * i, lid=lerp(0.04, 0.55 if e is s.bruno else 0.95, safe) * (1 - 0.7 * smooth(t, PAIRS[i] + 0.8, PAIRS[i] + 1.0)), eye=1.18 - 0.18 * safe, lookx=0.2, looky=-0.5, browa=-1 + 1.0 * safe, browh=0.8 - 0.6 * safe, smile=lerp(-0.8, 0.9, safe), mw=0.14, open=0.13 * (1 - safe), sq=0.05 * (1 - safe) + drop * (t > PAIRS[i] + 0.15), roll=shiver(t + i, 0.012 * (1 - safe)))
    s.k.light('day', centre=(0.5, -1.0))
    d = smooth(t, 0, 5)
    return (0.35, -8.6 + 0.4 * d, 2.35), (0.32, -1.0, 1.32), 39, 4.0, 7.0


# ── 6. Whisk ──────────────────────────────────────────────────────────────
def shot_whisk(s, t):
    s.only(s.pip, s.k.bowl, s.whisk)
    normal_fill(s)
    rise = track(t, (0.3, 0), (1.6, 0.16), (2.6, 0.45), (4.2, 1.0))
    bowl_eye(s, 0.2 + 0.012 * math.sin(t * 40), -1.6)
    show(s.brinepool, rise < 0.10)
    s.brinepool.location.z, s.brinepool.scale = 0.58, (1, 1, 1)
    show(s.foam, rise >= 0.04)
    s.foam.location.z = lerp(0.50, 0.80, rise)
    s.foam.scale = (lerp(0.94, 1.08, rise), lerp(0.94, 1.08, rise), lerp(0.15, 1.55, rise))
    s.foam.rotation_euler = (0, 0, -t * 3)
    # Pip hangs on to the handle and goes round with it, faster and faster
    turn = 2.2 * t + 1.35 * t * t
    speed = clamp((2.2 + 2.7 * t) / 13)
    wz = lerp(0.42, 0.75, rise)
    s.whisk.location = (0.2 + 0.10 * math.cos(turn), -1.6 + 0.10 * math.sin(turn), wz)
    s.whisk.rotation_euler = (0, 0, turn)

    def f(q):
        a = 2.2 * q + 1.35 * q * q - 1.2
        r = 0.62 + 0.42 * clamp((2.2 + 2.7 * q) / 13)
        gz = lerp(0.42, 0.75, track(q, (0.3, 0), (1.6, 0.16), (2.6, 0.45), (4.2, 1.0))) + 1.75
        fly = clamp((2.2 + 2.7 * q) / 13)
        yaw = a + math.pi / 2 + math.pi  # facing the way it is flung, back to us half the time
        p = dict(x=0.2 + r * math.cos(a), y=-1.6 + r * math.sin(a), z=gz - 1.05 - 0.1 * fly, yaw=a - math.pi / 2, pitch=-0.15 - 0.75 * fly, eye=1.1 + 0.12 * fly, lid=0.05, browh=0.8, browa=-0.5, smile=0.9, open=0.35 + 0.35 * fly, mw=0.22, teeth=1, fl=(-0.05, -0.35 * fly - 0.1, 0.05), fr=(0.05, -0.2 * fly, 0.10))
        p['hl'] = reach(p, (0.2 + 0.08 * math.cos(a + 0.5), -1.6 + 0.08 * math.sin(a + 0.5), gz + 0.08))
        p['hr'] = reach(p, (0.2 + 0.08 * math.cos(a - 0.5), -1.6 + 0.08 * math.sin(a - 0.5), gz - 0.10))
        return p

    s.pip.act(f, t)
    s.k.light('day', centre=(0.2, -1.2))
    d = smooth(t, 0, 4.4)
    return (0.2, -8.2 + 0.7 * d, 2.5), (0.2, -1.4, 1.62), 38, 3.6, None


# ── 7. The only way to check ──────────────────────────────────────────────
def shot_flip(s, t):
    others = (s.pearl, s.dot, s.blue, s.bruno)
    s.only(s.pip, s.k.bowl, *others)
    normal_fill(s)
    show(s.foam, True)
    s.foam.location.z, s.foam.scale, s.foam.rotation_euler = 0.78, (1.05, 1.05, 1.15), (0, 0, 0.5)
    over = track(t, (1.45, 0), (2.25, 1))
    calm = smooth(t, 3.15, 3.35)
    px, py = 0.0, -1.75
    ang = math.pi * over
    held = lambda q: track(q, (0, 2.24), (0.4, 2.24), (1.4, 2.50), (1.85, 2.85), (2.25, 2.66))
    s.k.bowl.location = (px, py + 0.6 * math.sin(ang), held(t) - 0.6 * math.cos(ang))
    s.k.bowl.rotation_euler = (ang, 0, 0)  # mouth towards us on the way over
    creep = settle(t, 2.30, 0.035, 12, 2.0)
    s.foam.location.z += creep

    def f(q):
        flat = smooth(q, 3.15, 3.35)
        o = track(q, (1.45, 0), (2.25, 1))
        p = dict(x=px, y=py, sq=-0.10 * o * (1 - flat) + shiver(q, 0.010) * o * (1 - flat), roll=0.05 * math.sin(math.pi * o), lid=track(q, (1.5, 0.10), (2.1, 1.0), (2.75, 1.0), (2.9, 0.75)), lidr=track(q, (1.5, 0.10), (2.1, 1.0), (2.75, 1.0), (2.95, 0.05)), looky=track(q, (0.3, 0.5), (1.1, 0.0), (2.6, 0.95), (3.15, 0.95), (3.35, 0.0)), browa=track(q, (1.0, 0.1), (1.6, -1), (3.15, -1), (3.4, 0.2)), browh=track(q, (1.0, 0.1), (1.6, 0.5), (3.15, 0.5), (3.4, 0.6)),
                 smile=track(q, (1.3, 0.4), (1.8, -0.9), (3.1, -0.9), (3.4, 1.1, 'back')), mw=track(q, (1.8, 0.18), (3.1, 0.18), (3.4, 0.24)), open=0.10 + 0.32 * say(33.70 + q), teeth=1)
        if q >= 3.2:
            p['lid'] = p['lidr'] = 0.10 + blink(q, 3.7)
        p['hl'] = reach(p, (px - 1.13, py - 0.10, held(q)))
        p['hr'] = reach(p, (px + 1.13, py - 0.10, held(q)))
        return p

    s.pip.act(f, t)
    for i, e in enumerate(others):
        away = smooth(t, 1.25 + 0.07 * i, 1.5 + 0.07 * i)
        back = smooth(t, 2.95 + 0.10 * i, 3.2 + 0.10 * i)
        sgn = -1 if i < 2 else 1
        turnaway = away * (1 - back)
        e.pose(x=(-2.05, -1.15, 1.15, 2.05)[i], y=(-0.55, 0.35, 0.35, -0.55)[i], yaw=-0.45 * sgn * -1 * (1 - turnaway) + sgn * -1.15 * turnaway * -1 * -1, lookx=-0.5 * sgn, looky=0.6, lid=0.10 + 0.9 * turnaway, browa=-0.9, browh=0.5, smile=lerp(-0.6, 0.9, back), open=0.15 + 0.25 * back, mw=0.14, teeth=1, sq=-0.08 * turnaway + settle(t, 3.2 + 0.10 * i, 0.07) * (t > 3.2 + 0.10 * i))
    s.k.light('day', centre=(0, -1.2))
    d = smooth(t, 1.4, 2.6)
    return (0, -8.6 + 0.5 * d, 1.55), (0, -1.2, lerp(1.78, 2.02, d)), 38, 3.4, None


# ── 8. Zero eggs ──────────────────────────────────────────────────────────
def shot_hats(s, t):
    others = (s.pearl, s.dot, s.blue, s.bruno)
    s.only(s.pip, s.tin, s.step, *others, *s.hats)
    s.step.location = (0, 0.05, 0)
    normal_fill(s)
    spots = [(-1.68 + 1.12 * i, -0.05) for i in range(4)]
    floor = 0.84
    for i, (e, h) in enumerate(zip(others, s.hats)):
        land = 0.12 + 0.24 * i
        x, y = spots[i]
        sq = settle(t, land, -0.16, 15, 5) if t > land else 0
        roll = settle(t, land, 0.10 * (-1) ** i, 9, 3) if t > land else 0
        e.pose(x=x, y=y, z=floor, yaw=0.15 - 0.10 * i, sq=sq, roll=roll, lid=(0.42 if e is s.bruno else 0.08) + blink(t, land + 0.05, 2.0 + 0.1 * i), looky=track(t, (land, 0.9), (land + 0.5, 0.9), (land + 0.7, 0)), smile=track(t, (land, 0.0), (land + 0.3, 1.0, 'back')) * (0.4 if e is s.bruno else 1), open=0.0 if e is s.bruno else 0.28 * smooth(t, land, land + 0.2), mw=0.17, teeth=1, browh=0.5)
        top = 2 * 0.62 * (1 + sq)
        h.location = (x + top * math.sin(roll), y, floor + track(t, (land - 0.35, 5.2), (land, top - 0.10, 'in'), (9, top - 0.10)))
        if t > land:
            h.location.z = floor + top * math.cos(roll) - 0.10
        h.rotation_euler = (0, roll, 0.7 * i)

    def f(q):
        return dict(x=-0.55, y=-2.0, z=hop(q, 1.02, 1.36, 0.42), yaw=0.10 + 0.40 * smooth(q, 2.3, 2.6), sq=settle(q, 1.36, -0.12) if q > 1.36 else -0.08 * smooth(q, 0.85, 1.0), smile=lerp(1.1, 0.7, smooth(q, 2.4, 2.8)), mw=0.20, open=0.12 * (1 - smooth(q, 2.2, 2.4)) + 0.36 * say(38.40 + q), teeth=1, browh=0.7, lid=0.10 + blink(q, 1.7), lookx=track(q, (2.2, 0), (2.4, 0.9)), hl=lerp((-1.0, -0.35, 0.75), (-0.85, -0.5, -0.4), smooth(q, 2.1, 2.4)), hr=lerp((1.0, -0.35, 0.75), (0.85, -0.5, -0.4), smooth(q, 2.1, 2.4)))

    s.pip.act(f, t)
    step = smooth(t, 1.95, 2.35)
    s.tin.pose(x=lerp(4.0, 0.95, step), y=-2.05, z=0.10 * abs(math.sin(t * 16)) * (0 < step < 1), yaw=-0.28, roll=settle(t, 2.35, 0.12, 12, 4) if t > 2.35 else 0.1 * step, lid=track(t, (4.9, 0.40), (5.5, 0.10)) + 0.5 * blink(t, 3.4, 5.1), lookx=-0.6, smile=track(t, (2.4, 0.2), (5.1, 0.0), (5.7, 1.1)), mw=0.16, open=0.36 * say(38.40 + t, 'tin'), teeth=1, browh=0.3 + 0.5 * smooth(t, 5.0, 5.4), browa=-0.6 * smooth(t, 4.0, 5.2))
    s.k.light('day', centre=(0, -1.0))
    d, near = smooth(t, 0, 2.2), smooth(t, 2.5, 5.2)
    return (0.20 * near, -8.9 + 0.5 * d + 1.5 * near, 1.75 - 0.25 * near), (0.20 * near, -1.0, 1.45 - 0.22 * near), 38, 3.4, None


# ── 9. A question from upstairs ───────────────────────────────────────────
def shot_taste(s, t):
    """The hand likes it. Nobody has thought about what happens next."""
    others = (s.pearl, s.dot, s.blue, s.bruno)
    s.only(s.pip, s.tin, s.step, s.mitt.root, *others, *s.hats)
    s.step.location = (0, 0.05, 0)
    normal_fill(s)
    grab, floor, taken = 0.72, 0.84, 1
    spots = [(-1.68 + 1.12 * i, -0.05) for i in range(4)]
    up = 6.0 * smooth(t, grab + 0.14, 1.75) ** 1.7
    gx, _ = spots[taken]
    s.mitt.pose(x=gx + 0.62, y=-0.25, z=track(t, (0, 7.4), (grab - 0.14, 4.35, 'out'), (grab, 4.02)) + up, tilt=0.12, yaw=0.15, grip=track(t, (0, -0.4), (grab, -0.4), (grab + 0.08, 0.9, 'back')))
    ask, me = 2.20, 5.05  # what is in it, and who cannot help himself
    hush = smooth(t, 3.95, 4.05)
    turn = smooth(t, me + 0.12, me + 0.26)
    for i, (e, h) in enumerate(zip(others, s.hats)):
        x, y = spots[i]
        duck = -0.13 * smooth(t, 0.35, 0.6) * (1 - smooth(t, 1.3, 1.6)) + (settle(t, me + 0.15, 0.06, 14, 5) if t > me + 0.15 else 0)
        bare = i == taken and t > grab + 0.1
        e.pose(x=x, y=y, z=floor, sq=duck, yaw=0.15 - 0.10 * i + turn * clamp((1.25 - x) * 0.18), lid=(0.36 if e is s.bruno else 0.06) + blink(t, 2.05 + 0.07 * i, 4.35 + 0.11 * i), eye=1 + 0.12 * (e is not s.bruno), looky=lerp(track(t, (0.2, 0.3), (0.4, 0.95), (3.95, 0.95), (4.05, 0.0)), -0.7, turn), lookx=lerp(0, clamp((1.25 - x) * 0.6, 0.35, 0.95), turn), browa=lerp(-0.4, -0.9, turn) * (0.2 if e is s.bruno else 1), browh=0.6 if e is not s.bruno else 0.0, smile=lerp(track(t, (2.2, -0.3), (2.7, 0.5), (3.95, 0.5), (4.1, -0.1)), -0.6, turn), mw=lerp(0.13, 0.10, hush), open=0.16 * turn)
        top = 2 * 0.62 * (1 + duck)
        h.location = (x, y, floor + top - 0.10 + (up if i == taken else 0))
        h.rotation_euler = (0, 0, 0.7 * i)
        if bare and up > 5.5:
            show(h, False)

    def f(q):
        go = smooth(q, 6.40, 6.55)
        return dict(x=-0.55, y=-2.0, yaw=track(q, (me + 0.1, 0.05), (me + 0.35, 0.45), (6.40, 0.45), (6.52, 0.0)), lookx=track(q, (me + 0.05, 0), (me + 0.15, 0.95), (6.35, 0.95), (6.46, 0)), looky=track(q, (0.2, 0.2), (0.4, 0.9), (3.95, 0.9), (4.05, 0.0)), lid=0.10 + blink(q, 1.9, 4.55, 6.38), eye=1 + 0.14 * turn, pupil=1 - 0.2 * turn, browh=0.4 + 0.4 * turn, browa=lerp(0.0, -0.8, turn), smile=lerp(track(q, (2.3, 0.0), (2.8, 0.9), (3.95, 0.9), (4.15, 0.0)), -0.4, turn), mw=0.14, open=0.10 * turn * (1 - go) + 0.30 * say(44.40 + q), teeth=1, hl=(-0.85, -0.5, -0.4), hr=(0.85, -0.5, -0.4), roll=0.03 * math.sin(q * 2.5))

    s.pip.act(f, t)
    proud = smooth(t, 4.55, me + 0.05)
    s.tin.pose(x=0.95, y=-2.05, z=0.16 * abs(math.sin((t - me) * 8.5)) * (me < t < me + 0.75), yaw=-0.28 * (1 - proud), lid=track(t, (0.3, 0.30), (2.6, 0.10)) + blink(t, 2.9, 4.45), looky=0.9 * smooth(t, 0.3, 0.5), lookx=0, smile=track(t, (2.4, 0.1), (3.2, 0.8), (4.5, 0.8), (me, 1.25), (6.1, 1.25), (6.5, 0.2)), mw=0.19, open=0.48 * say(44.40 + t, 'tin'), teeth=1, browh=0.3 + 0.6 * proud, sq=track(t, (4.7, 0), (me - 0.06, -0.10), (me + 0.08, 0.10, 'back'), (me + 0.8, 0)))
    s.k.light('day', centre=(0, -1.0))
    d, near = smooth(t, 1.4, 4.4), smooth(t, 6.30, 6.42)
    return (lerp(0, -0.40, near), lerp(-9.2 + 1.3 * d, -5.6, near), lerp(1.8, 1.25, near)), (lerp(0, -0.52, near), -1.0, lerp(1.62 - 0.12 * d, 1.02, near)), 38, 3.4, None


SHOTS = [
    ('ring', 0.00, 4.25, shot_ring),
    ('ballot', 4.25, 5.45, shot_ballot),
    ('count me', 5.45, 8.75, lambda s, t: shot_ring(s, 5.45 + t)),
    ('glue', 8.75, 12.50, shot_glue),
    ('dream', 12.50, 15.50, shot_dream),
    ('pour', 15.50, 20.20, shot_pour),
    ('float', 20.20, 22.45, shot_float),
    ('catch', 22.45, 24.05, shot_catch),
    ('count', 24.05, 29.30, shot_count),
    ('whisk', 29.30, 33.70, shot_whisk),
    ('flip', 33.70, 38.40, shot_flip),
    ('hats', 38.40, 44.40, shot_hats),
    ('taste', 44.40, 51.95, shot_taste),
]
END = 52.2
PUNCH = {'four', 'five', 'vote', 'when', 'won', 'flax', 'glue', 'fluffy', 'cloud', 'sink', 'garbage', 'foam', 'stop', 'two', 'eight', 'lives', 'faster', 'falls', 'zero', 'dessert', 'me', 'run'}
NOTES = [
    (24.20, 29.20, [(24.20, 'For 1 egg white:'), (24.20, '2 tbsp chickpea water'), (27.00, '1/8 tsp cream of tartar')]),
]
cut = Cut(say, start=0.10, beats={4.25: 0.0, 5.45: 0.10, 6.70: 0.10, 8.02: 0.20, 8.75: 0.45, 9.80: 0.10, 10.30: 0.35, 11.80: 0.25, 12.50: 0.10, 15.50: 0.15, 15.92: 0.35, 20.20: 0.25, 22.45: 0.35, 23.07: 0.0, 24.05: 0.35, 29.30: 0.25, 33.70: 0.40, 35.15: 0.30, 35.95: 0.60, 36.85: 0.45, 38.40: 0.35, 40.75: 0.0, 44.40: 0.55, 45.12: 0.55, 48.35: 0.30, 51.95: 0.55}, gaps=[
    0.0, 0.10, 0.02, 0.0, 0.05, 0.0, 0.05, 0.05, 0.05, 0.05, 0.15, 0.40, 0.0, 0.05, 0.25, 0.10, 0.30, 0.10, 0.45, 0.20, 0.45, 0.60, 0.35, 0.75])
LINES, SHOTS, NOTES, END = cut.apply(LINES, SHOTS, NOTES, END)

BAND = dict(low='xylophone', lead='xylophone', top='glockenspiel', bed='bowed vibes')  # a kitchen in a hurry


def score(m, a):
    m = cut.mix(m)
    # Each sound is placed against its own shot: (where it was drawn, where the shot is now)
    drawn = ((0.0, 0.0), (4.55, 8.75), (8.30, 15.50), (12.70, 20.20), (14.70, 22.45), (16.30, 24.05), (21.30, 29.30), (25.70, 33.70), (30.40, 38.40))

    def on(t):
        old, new = max(d for d in drawn if t >= d[0] - 0.02)
        return t - old + new

    straight = lambda bus: (lambda t, x, g=1.0, p=0.0: m.put(bus, t, x, g, p))
    mu = lambda t, x, g=1.0, p=0.0: m.put('music', on(t), x, g, p)
    fx = lambda t, x, g=1.0, p=0.0: m.put('fx', on(t), x, g, p)
    now, hit = straight('music'), straight('fx')
    # Pip's tiptoe, heard from the bottom of a bowl: one low note, one high
    mu(0.0, a.pad([33, 45, 52], 2.4), 0.34), fx(0.0, a.thump(), 0.35)
    for i, n in enumerate((69, 72, 76, 75, 69, 72)):
        now(0.10 + i * 0.29, a.marimba(n), 0.12, 0.3 * (-1) ** i)
    hit(2.02, a.squeak(520, 380, 0.16), 0.08), now(2.05, a.pad([33, 40, 45], 3.4), 0.30)  # four heads turn
    for i, n in enumerate((45, 44, 45, 44, 45, 44)):
        now(2.30 + i * 0.50, a.pizz(n), 0.22, -0.2)
    hit(5.28, a.tick(), 0.16), hit(5.52, a.tick(), 0.16)
    now(6.92, a.pizz(38), 0.40), hit(6.94, a.squeak(520, 300, 0.18), 0.09)
    for i in range(5):  # who looks at whom, going round
        p = (0.0, 0.6, 0.4, -0.4, -0.6)[i]
        hit(7.17 + 0.16 * i, a.tick(), 0.24, p), now(7.17 + 0.16 * i, a.pizz(57 + i), 0.26, p)
    hit(8.02, a.plop(1, 170), 0.32)
    for i in range(5):
        hit(8.22 + 0.04 * i, a.whoosh(0.30, 300, 3600), 0.20, (0.0, 0.6, 0.4, -0.4, -0.6)[i])
    # Flax: a busy little stir, then everything stops
    for i in range(5):
        fx(4.58 + i * 0.20, a.scrub(0.15), 0.16), mu(4.58 + i * 0.20, a.pizz((45, 52, 44, 52, 45)[i]), 0.24)
    fx(5.55, a.goo(0.45, 110, 300), 0.36), fx(5.95, a.pop(260), 0.40)
    for i in range(3):  # the bowl creaks as it swings
        fx(6.25 + i * 0.60, a.squeak(330 + 30 * i, 300, 0.22), 0.05, 0.4)
    mu(6.12, a.pizz(56), 0.30), mu(6.30, a.pizz(51), 0.30)
    mu(6.85, a.pad([57, 64, 69], 1.6), 0.20)
    fx(7.60, a.goo(0.30, 240, 130), 0.18)
    # The tin: water falling the whole time, and a lazy walk in the bass
    pour = 0.055 * a.noise(a.secs(8.0), 500, 2600)
    pour *= a.np.clip(a.np.arange(len(pour)) / a.SR / 0.2, 0, 1) * a.np.clip((8.0 - a.np.arange(len(pour)) / a.SR) / 0.3, 0, 1)
    fx(8.30, pour[:a.secs(4.4)], 1.0, -0.1), fx(12.70, pour[a.secs(4.4):a.secs(6.4)], 0.35), fx(14.70, pour[a.secs(6.4):], 1.0, -0.1)
    fx(8.32, a.whoosh(0.40, 600, 5000), 0.24, 0.5), fx(8.72, a.clack(), 0.24, 0.3)
    for i, n in enumerate((45, 52, 50, 49, 45, 52, 50, 47)):
        mu(8.90 + i * 0.47, a.pizz(n), 0.24, -0.2)
        if i % 2:
            mu(8.90 + i * 0.47, a.brush(), 0.06)
    # The word lands
    mu(12.70, a.pad([45, 52, 57], 1.0), 0.18)
    for i, n in enumerate((69, 73, 76, 81, 85)):
        mu(13.42 + i * 0.07, a.celesta(n), 0.15, -0.3 + 0.15 * i)
    mu(13.42, a.pad([57, 61, 64], 1.3), 0.24)
    fx(14.88, a.whoosh(0.32, 200, 2600), 0.40, 0.4), fx(15.08, a.thump(), 0.55, 0.3), fx(15.25, a.clack(1, 900), 0.40), fx(15.30, a.plop(1, 260), 0.35)
    # Counting: every payment is a breath, one step higher each time
    for i, at in enumerate(PAIRS):
        t = 16.30 + at
        fx(t, a.plop(1, 280 + 45 * i), 0.46), fx(t + 0.10, a.plop(1, 340 + 45 * i), 0.30)
        fx(t + 0.14, a.whoosh(0.45, 700, 2600), 0.14, -0.5 + 0.33 * i)
        mu(t, a.marimba((69, 73, 76, 81)[i]), 0.20), mu(t + 0.14, a.celesta((69, 73, 76, 81)[i] + 12), 0.06)
        for j in range(2):
            mu(t + j * 0.5, a.pizz((45, 50, 52, 45)[i] + 7 * j), 0.24, -0.25), mu(t + 0.25 + j * 0.5, a.brush(), 0.06, 0.2)
    # Whisk: the beat runs away with Pip
    t, gap, i = 21.34, 0.30, 0
    while t < 25.55:
        fx(t, a.scrub(min(0.12, gap * 0.8)), 0.20, 0.5 * math.sin(i))
        mu(t, a.pizz([45, 52, 57, 52, 50, 57, 62, 57, 52, 59, 64, 59][i % 12] + (12 if t > 24 else 0)), 0.24, -0.2)
        if i % 2:
            mu(t, a.marimba([69, 73, 76, 74, 78, 81, 76, 80, 83][(i // 2) % 9]), 0.09 + 0.02 * (t - 21), 0.3)
        t, gap, i = t + gap, max(0.085, gap * 0.955), i + 1
    fx(23.9, a.whoosh(1.8, 200, 5200), 0.34)
    fx(25.62, a.pop(520), 0.34)
    # One way to check: nothing, then nothing falls
    mu(25.75, a.pad([45, 50, 57], 1.6), 0.18)
    for i in range(6):
        fx(27.10 + i * 0.13, a.tick(), 0.12 + 0.03 * i)
    fx(27.15, a.whoosh(0.75, 200, 1700), 0.42), fx(27.96, a.thump(), 0.42)
    for t in (28.18, 28.38, 28.58):
        fx(t, a.tick(), 0.12)
    for i, n in enumerate((57, 64, 69, 73, 76, 81)):
        mu(28.86 + i * 0.05, a.marimba(n), 0.17, -0.3 + 0.12 * i)
    mu(28.86, a.pad([57, 61, 64, 69], 1.7), 0.30), fx(29.05, a.cheer(0.8), 0.09)
    # Hats, one note each
    for i in range(4):
        t = 30.52 + 0.24 * i
        fx(t - 0.02, a.plop(1, 420 - 40 * i), 0.36, -0.5 + 0.33 * i), mu(t, a.celesta((81, 85, 88, 93)[i]), 0.12, -0.5 + 0.33 * i)
    b = 60 / 132
    for i in range(16):
        t = 30.52 + i * b / 2
        mu(t, a.pizz([45, 57, 52, 57, 50, 57, 52, 57][i % 8]), 0.24, -0.25), mu(t, a.brush(), 0.07 if i % 2 else 0.03, 0.2)
    fx(31.42, a.boing(230), 0.20), fx(31.76, a.clack(), 0.26)
    for i in range(4):
        fx(32.36 + 0.1 * i, a.clack(1, 1900), 0.16, 0.5)
    # The dream: a small whisk in the air, then a soft arrival
    for i in range(5):
        hit(12.6 + i * 0.22, a.scrub(0.12), 0.10)
    hit(14.05, a.whoosh(0.3, 400, 3000), 0.20)
    for i, n in enumerate((76, 81, 85, 88)):
        now(14.10 + i * 0.07, a.celesta(n), 0.13)
    for i in range(4):
        hit(4.35 + i * 0.13, a.tick(), 0.30)
    now(43.05, a.pad([57, 61, 64, 69], 1.6), 0.30)
    for i, n in enumerate((81, 85, 88, 93)):
        now(43.95 + i * 0.07, a.celesta(n), 0.08)
    # The hand, a crunch, a compliment, and then no sound at all
    hit(44.40, a.whoosh(0.45, 90, 900), 0.50), now(44.45, a.pad([33, 39, 45], 1.8), 0.40), hit(45.12, a.thump(), 0.32), hit(45.35, a.whoosh(0.7, 200, 1800), 0.34)
    for i in range(6):
        hit(46.02 + i * 0.075, a.clack(1, 1100 + 500 * (i % 3)), 0.17 - 0.015 * i)
    now(46.65, a.pad([57, 61, 64], 1.7), 0.18)
    hit(48.40, a.tick(), 0.14), hit(48.90, a.tick(), 0.14)
    now(49.42, a.celesta(88), 0.14), now(49.50, a.celesta(93), 0.14), hit(49.45, a.boing(300), 0.12, 0.3)
    now(49.62, a.pizz(39), 0.40), hit(50.10, a.tick(), 0.12), hit(50.50, a.tick(), 0.12)
    now(51.62, a.pizz(33), 0.40), hit(51.92, a.thump(), 0.80)
