"""Episode 1: The List.

The script, the timing and the acting for one film. Each shot is a function of
its own clock, so any frame can be drawn on its own. Sources for the cooking
facts are in facts/pip-01-flax-egg.md.
"""
import math

from kit import clamp, hop, lerp, settle, show, smooth, track
from cast import LEG, S, Egg, Mitt, reach
from kitchen import CARD, CARTON, Kitchen, cup
from kit import mat

FPS = 24
TITLE = 'The List'

# (start second, words). The voice files are placed at these times.
LINES = [
    (0.0, 'In this kitchen, an egg disappears every morning at eight.'),
    (3.75, 'Nobody talks about it.'),
    (5.50, 'We just... scoot over.'),
    (8.65, 'So last night, I went looking.'),
    (11.75, 'And I found the list.'),
    (13.90, "It wasn't a monster."),
    (15.55, 'It was a recipe.'),
    (17.10, 'And a recipe can be changed.'),
    (20.20, 'One spoon of ground flax. Three spoons of water.'),
    (23.85, 'Then you wait, until it goes gloopy.'),
    (26.30, 'Gloopy is good! Gloopy holds a pancake together.'),
    (29.75, "Eight o'clock."),
    (35.00, "Pancakes. And nobody's missing."),
    (37.95, 'Then... it turned the page.'),
    (41.05, 'Just the whites?'),
]


class Stage:
    """Everything the episode needs, built once."""

    def __init__(self):
        self.k = Kitchen()
        speck = lambda n, a, b: mat(n, a, 0.42, sss=0.14, bump=(9, 0.07), vary=(11, b, 0.06, (1, 1, 1)))
        self.pip = Egg('Pip', mat('pip', (0.80, 0.47, 0.25), 0.40, sss=0.15, bump=(9, 0.07), vary=(3, (0.74, 0.40, 0.19), 0.3, (1, 1, 1))), band=True, limbs=True)
        self.gone = Egg('Gone', mat('cream', (0.90, 0.80, 0.64), 0.42, sss=0.15, bump=(9, 0.07)))
        self.bruno = Egg('Bruno', mat('brown', (0.44, 0.185, 0.085), 0.40, sss=0.1, bump=(9, 0.07)), blush=(0.62, 0.17, 0.11))
        self.dot = Egg('Dot', speck('speckled', (0.86, 0.72, 0.54), (0.36, 0.17, 0.08)))
        self.pearl = Egg('Pearl', mat('white', (0.92, 0.89, 0.84), 0.40, sss=0.15, bump=(9, 0.06)), blush=(1.0, 0.45, 0.42))
        self.blue = Egg('Blue', mat('blue', (0.42, 0.66, 0.60), 0.42, sss=0.12, bump=(9, 0.07)), blush=(0.80, 0.42, 0.36))
        self.eggs = [self.pip, self.gone, self.bruno, self.dot, self.pearl, self.blue]
        self.mitt = Mitt()
        self.mitt.root.scale = (1.3, 1.3, 1.3)
        from kit import empty, tube, lathe
        c = self.crayon = empty('crayon')
        red = mat('crayon line', (0.86, 0.06, 0.03), 0.6)
        lathe([(0, 0), (0.035, 0.02), (0.085, 0.24), (0.085, 0.26), (0.105, 0.26), (0.105, 1.15), (0, 1.17)], red, c)
        lathe([(0.108, 0.36), (0.108, 1.02)], mat('wrapper', (0.92, 0.80, 0.56), 0.8), c)

    def only(self, *things):
        """Show these and hide every other movable thing."""
        k = self.k
        for g in (k.carton, k.card, k.bowl, k.ladle, k.scoop, k.clock, k.stack, self.crayon, self.mitt.root):
            show(g, g in things)
        for e in self.eggs:
            e.show(e in things)
        for o in k.drops + k.crumbs:
            o.location.z = -5
        for s in k.strings:
            s.o.hide_render = k.ladle not in things
        k.glob.hide_render = k.ladle not in things


def shiver(t, amount, a=31, b=23):
    return amount * (math.sin(a * t) + 0.6 * math.sin(b * t + 1))


def blink(t, *times):
    """0 open, 1 shut."""
    return max([0.0] + [1 - abs(t - at) / 0.085 for at in times if abs(t - at) < 0.085])


def seat(c, r):
    x, y, z = cup(c, r)
    return dict(x=x, y=y, z=z, seated=True)


def jump_seat(t, a, b, off, on, height=0.75):
    """Leave one cup, land in the next: crouch, stretch, land, settle."""
    p, q = cup(*a), cup(*b)
    u = clamp((t - off) / (on - off))
    x, y = lerp(p[0], q[0], u), lerp(p[1], q[1], u)
    crouch = -0.16 * smooth(t, off - 0.20, off - 0.05) * (1 - smooth(t, off - 0.03, off + 0.05))
    air = 0.12 * math.sin(math.pi * u) if 0 < u < 1 else 0
    return dict(x=x, y=y, z=p[2] + hop(t, off, on, height), seated=True, sq=crouch + air + settle(t, on, -0.17), roll=settle(t, on + 0.02, 0.10, 13, 5) + 0.22 * math.sin(math.pi * u) * (1 if q[0] > p[0] else -1))


# ── 1. The hook ───────────────────────────────────────────────────────────
def shot_taken(s, t):
    s.only(s.k.carton, s.mitt.root, *s.eggs)
    grab, lift = 1.62, 1.84
    vx, vy, vz = cup(0, 0)
    mx = track(t, (0, -0.4), (0.55, -0.9), (0.95, -0.75), (1.35, vx + 0.62, 'back'))
    mz = track(t, (0, 4.05), (0.5, 3.85), (1.35, 4.05), (grab, 2.74, 'in'), (lift, 2.62), (2.35, 8.6, 'in'))
    s.mitt.pose(x=mx, y=-0.30, z=mz, tilt=track(t, (0, 0.10), (0.6, -0.10), (1.35, 0.06), (grab, 0.16), (2.3, -0.1)), yaw=0.15, grip=track(t, (0, 0.35), (0.3, 0.1), (0.6, 0.4), (0.9, 0.05), (1.4, -0.3), (grab + 0.10, 1.0, 'back')))
    look = lambda x: clamp((mx - x) * 0.42, -1, 1)
    up = clamp((mz - 1) * 0.5, 0.2, 1)
    duck = smooth(t, 1.42, 1.60) * (1 - smooth(t, 2.05, 2.5))

    def scared(x, wob, **more):
        d = dict(lookx=look(x), looky=up, eye=1.12, lid=0.05 + 0.95 * duck, browh=0.7, browa=-1, smile=-0.8, mw=0.13, open=0.10 * (1 - duck), sq=-0.15 * duck + shiver(t + wob, 0.006), roll=shiver(t + wob * 3, 0.010))
        d.update(more)
        return d

    taken = t > grab + 0.05
    g = seat(0, 0)
    if taken:
        g.update(x=mx - 0.62, z=vz + max(0, mz - 2.62), y=vy)
        g['seated'] = False
    s.gone.pose(**{**g, **scared(vx, 0), 'lid': 0.0, 'eye': track(t, (1.2, 1.12), (1.5, 1.25)), 'pupil': track(t, (1.3, 1), (1.55, 0.6)), 'open': track(t, (1.35, 0.12), (1.6, 0.95, 'back')), 'mw': 0.20, 'mz': -0.24, 'sq': track(t, (grab, 0), (grab + 0.1, 0.14, 'back'), (lift, 0.04)), 'roll': shiver(t, 0.05 if taken else 0.012), 'lookx': 0 if taken else look(vx)})
    s.pip.act(lambda q: {**seat(1, 0), **scared(cup(1, 0)[0], 1), 'sq': -0.15 * smooth(q, 1.42, 1.60) * (1 - smooth(q, 2.05, 2.5))}, t)
    s.bruno.pose(**{**seat(2, 0), **scared(cup(2, 0)[0], 2, browa=-0.3, browh=0.2, lid=0.30 + 0.70 * duck, smile=-0.4, open=0)})
    s.dot.pose(**{**seat(0, 1), **scared(cup(0, 1)[0], 3, eye=1.2)})
    s.pearl.pose(**{**seat(1, 1), **scared(cup(1, 1)[0], 4)})
    s.blue.pose(**{**seat(2, 1), **scared(cup(2, 1)[0], 5, mw=0.10, open=0.22 * (1 - duck))})
    s.k.light('day', centre=(-1.6, 0))
    d = track(t, (0, 0), (3.5, 1))
    jolt = settle(t, grab, 0.05, 40, 9)
    after = smooth(t, 2.15, 3.45)  # push in on the ones who are left, and the gap
    return (-1.6 + 0.25 * (1 - d) - 0.35 * after, -7.9 + 0.5 * d + 2.0 * after, 1.15 + 0.15 * after + jolt), (-1.6 - 0.35 * after, 0, 1.92 - 0.75 * after + jolt), 38, 3.0, None


# ── 2. Nobody talks about it ──────────────────────────────────────────────
def shot_silence(s, t):
    s.only(s.k.carton, s.pip, s.bruno, s.dot, s.pearl, s.blue)
    a = dict(lookx=track(t, (0.30, 0.1), (0.42, -1), (0.80, -1), (0.90, 1), (1.22, 1), (1.32, 0)), looky=track(t, (0.05, 0.8), (0.40, -0.55), (0.80, -0.55), (0.90, 0.05)), lid=0.10 + blink(t, 0.62, 1.55), eye=1.05, browh=track(t, (0.3, 0.6), (0.9, 0.25), (1.3, 0.7, 'back')), browa=-0.7)
    s.pip.act(lambda q: {**seat(1, 0), **a, 'yaw': track(q, (0.32, 0), (0.5, -0.28), (0.82, -0.28), (0.98, 0.26), (1.22, 0.26), (1.38, 0)), 'smile': track(t, (1.25, -0.5), (1.40, 1.0, 'back')), 'mw': track(t, (1.25, 0.12), (1.4, 0.22, 'back')), 'open': track(t, (1.28, 0), (1.42, 0.13)), 'teeth': 1}, t)
    s.bruno.pose(**seat(2, 0), lid=track(t, (0, 0.34), (0.2, 0.44)) + 0.5 * blink(t, 1.1), lidr=None, lookx=track(t, (0.62, 0), (0.72, -0.9), (1.30, -0.9), (1.42, 0.0)), looky=-0.05, smile=-0.25, mw=0.13, browa=0.15, browh=-0.5, yaw=track(t, (0.6, 0), (0.8, -0.16), (1.3, -0.16), (1.5, 0)))
    s.pearl.pose(**seat(1, 1), lookx=track(t, (0.4, 0), (0.55, -1), (1.2, -1), (1.3, 1)), lid=0.15, browa=-0.8, browh=0.5, smile=-0.6, mw=0.1)
    s.dot.pose(**seat(0, 1), lookx=track(t, (0.2, 0), (0.35, 0.6)), looky=track(t, (0.1, 0.6), (0.3, -0.9), (1.2, -0.9), (1.35, 0.1)), eye=1.15, lid=0.05, browa=-1, browh=0.7, smile=-0.7, mw=0.1, open=0.12)
    s.blue.pose(**seat(2, 1), lookx=-0.6, lid=0.2 + blink(t, 0.95), browa=-0.6, smile=-0.4, mw=0.11)
    s.k.light('day', centre=(-1.6, 0))
    d = t / 1.9
    return (-1.72 - 0.16 * d, -5.0, 1.42), (-1.78 - 0.16 * d, 0, 1.02), 46, 2.2, 4.1


# ── 3. Scoot over ─────────────────────────────────────────────────────────
def shot_scoot(s, t):
    s.only(s.k.carton, s.pip, s.bruno, s.dot, s.pearl, s.blue)
    real = smooth(t, 1.95, 2.10)
    s.pip.act(lambda q: {**jump_seat(q, (1, 0), (0, 0), 0.42, 0.74), 'yaw': track(q, (0.2, -0.3), (0.7, -0.3), (0.95, 0.1), (1.9, 0.1), (2.05, -0.25), (2.35, -0.25), (2.5, -0.32)),
                         'lookx': track(q, (0.2, -0.9), (0.9, 0.7), (1.75, 0.7), (1.95, -1), (2.25, -1), (2.38, 0)), 'looky': track(q, (2.0, 0), (2.12, -0.3), (2.30, -0.3), (2.45, 0.05), (2.72, 0.05), (2.82, 1)),
                         'smile': track(q, (0.7, 0.7), (1.95, 0.8), (2.4, -0.5)), 'open': track(q, (2.4, 0), (2.55, 0.14)), 'mw': track(q, (1.9, 0.18), (2.4, 0.11)), 'lid': 0.12 * (1 - real) + blink(q, 1.2, 2.28), 'eye': 1 + 0.14 * real, 'browa': -0.6 * real, 'browh': 0.3 + 0.6 * real, 'pupil': 1 - 0.25 * smooth(q, 2.35, 2.5)}, t)
    b = jump_seat(t, (2, 0), (1, 0), 0.98, 1.32, 0.42)
    s.bruno.pose(**b, lid=0.42 + blink(t, 1.6) * 0.5, lookx=track(t, (0.8, -0.7), (1.4, 0.0), (2.2, 0), (2.35, -0.9)), smile=-0.15, mw=0.13, browh=-0.4, yaw=track(t, (0.8, -0.2), (1.4, -0.3), (2.3, -0.3), (2.5, -0.75)))
    e = jump_seat(t, (2, 1), (2, 0), 1.50, 1.84, 0.95)
    e['roll'] += settle(t, 1.84, 0.18, 11, 3)
    s.blue.pose(**e, lookx=track(t, (1.4, -0.2), (2.2, -0.2), (2.4, -1)), eye=1.05, lid=0.1 + blink(t, 1.86), browa=-0.5, browh=0.5, smile=0.5, mw=0.15, open=0.12 * smooth(t, 1.5, 1.6) * (1 - smooth(t, 1.9, 2.1)), yaw=-0.3)
    s.pearl.pose(**seat(1, 1), lookx=track(t, (0.5, -0.4), (1.0, -0.9), (1.4, 0.8), (2.2, 0.8), (2.4, -1)), browa=-0.7, lid=0.15 + blink(t, 1.4), smile=0.2, mw=0.12, yaw=-0.3)
    s.dot.pose(**seat(0, 1), lookx=track(t, (0.4, 0.9), (0.8, 0), (2.2, 0), (2.4, 0.2)), looky=-0.5, browa=-1, browh=0.5, eye=1.12, lid=0.05 + blink(t, 0.76), smile=-0.4, mw=0.1, yaw=-0.3, roll=track(t, (2.1, 0), (2.4, 0.10)))
    s.k.light('day', centre=(-1.6, 0))
    d = smooth(t, 1.9, 2.9)
    return lerp((-4.4, -6.3, 3.05), (-3.9, -4.6, 2.0), d), lerp((-1.75, -0.1, 0.80), (-2.55, -0.3, 0.92), d), 44, 3.0, None


# ── 4. Out at night ───────────────────────────────────────────────────────
def tiptoe(t, x0, speed, step, start=0.0, stop=99.0):
    """High, careful steps. Returns pose parts."""
    k = clamp(t, start, stop) - start
    ph = k / step
    out = {}
    for name, off in (('fl', 0.0), ('fr', 1.0)):
        u = ((ph + off) / 2) % 1.0
        if u < 0.5:  # swinging
            v = u * 2
            out[name] = (0, lerp(0.34, -0.34, v * v * (3 - 2 * v)), 0.42 * math.sin(math.pi * v))
        else:
            out[name] = (0, lerp(-0.34, 0.34, (u - 0.5) * 2), 0)
    out['x'] = x0 + speed * k
    out['z'] = 0.055 * abs(math.sin(math.pi * ph))
    out['sq'] = 0.045 * math.cos(math.tau * ph)
    out['roll'] = 0.05 * math.sin(math.pi * ph)
    return out


def shot_sneak(s, t):
    s.only(s.pip)
    freeze, go = 1.52, 2.28

    def f(q):
        if q < freeze:
            p = tiptoe(q, -0.55, 1.05, 0.40)
            p.update(yaw=1.15 + track(q, (0.5, 0), (0.7, -0.5), (1.0, -0.5), (1.2, 0)), lookx=track(q, (0.45, 0.7), (0.55, -0.9), (1.0, -0.9), (1.12, 0.8)), browa=-0.5, browh=0.3, smile=-0.1, mw=0.09)
        elif q < go:
            p = tiptoe(freeze, -0.55, 1.05, 0.40)
            p.update(yaw=track(q, (freeze, 1.15), (freeze + 0.09, 0.25, 'back')), eye=track(q, (freeze, 1), (freeze + 0.08, 1.28, 'back')), pupil=0.62, browh=1, browa=-1, lookx=track(q, (1.70, 0), (1.78, -1), (2.0, -1), (2.08, 1)), sq=settle(q, freeze, 0.10, 26, 7), smile=-0.6, mw=0.10, open=0.12, lid=0)
        else:
            p = tiptoe(q - go, 1.05, 3.9, 0.105)
            p.update(yaw=1.35, roll=0.20, lookx=0.8, browa=-0.8, browh=0.8, eye=1.15, open=0.2, smile=-0.5, mw=0.12)
        wide = 0.5 + 0.25 * math.sin(q * 9) if q < freeze else 0.95
        p['hl'] = (-1.05, -0.35, 0.05 + 0.3 * wide)
        p['hr'] = (1.05, -0.35, 0.30 - 0.3 * wide + (0.35 if q >= freeze else 0))
        p['y'] = -0.75
        return p

    s.pip.act(f, t)
    s.k.light('night', centre=(1.0, -0.4), key=(-3.4, -4.2, 7.0))
    s.k.key.data.energy *= 1.5
    d = smooth(t, 0, 2.4)
    return (0.0 + 1.0 * d, -7.4, 1.0), (0.25 + 1.0 * d, 0, 1.72), 36, 2.2, None


# ── 5. The list ───────────────────────────────────────────────────────────
def shot_list(s, t):
    s.only(s.k.card, s.pip)
    s.k.write(0, 0)
    s.k.page1.rotation_euler = (0, 0, 0)

    def f(q):
        w = tiptoe(q, 0, 0, 0.17, 0, 0.51)
        return dict(x=3.95, y=-2.35 + 1.0 * smooth(q, 0, 0.52) - 0.22 * smooth(q, 1.15, 1.32), z=w['z'] * (q < 0.5), yaw=math.pi - 0.42, fl=w['fl'] if q < 0.5 else (0, 0, 0), fr=w['fr'] if q < 0.5 else (0, 0, 0), pitch=track(q, (0.4, 0.05), (0.62, -0.20, 'back')), sq=settle(q, 0.52, -0.08), hl=(-1.0, -0.3, -0.5 + 0.25 * smooth(q, 1.1, 1.3)), hr=(1.0, -0.3, -0.5 + 0.25 * smooth(q, 1.1, 1.3)), eye=1.15, open=0.15, smile=-0.5, mw=0.1)

    s.pip.act(f, t)
    s.k.light('night', centre=(5.2, 0.6), key=(-3.0, -5.0, 7.0))
    s.k.key.data.energy *= 1.7
    d = smooth(t, 0.35, 2.1)
    return (5.35, -7.6 + 0.6 * d, 0.95), (5.0, 1.0, lerp(1.35, 2.15, d)), 37, 2.8, 6.4


# ── 6. It was a recipe ────────────────────────────────────────────────────
def shot_think(s, t):
    s.only(s.pip)

    def f(q):
        fear = 1 - smooth(q, 1.30, 1.55)
        idea = smooth(q, 2.45, 2.62)
        return dict(x=0.1, y=-1.1, yaw=track(q, (1.3, 0.05), (1.6, 0.22), (2.4, 0.22), (2.65, -0.10)), roll=shiver(q, 0.012 * fear) + track(q, (1.45, 0), (1.72, 0.17, 'back'), (2.42, 0.17), (2.60, -0.06, 'back')),
                    lookx=track(q, (0, 0), (0.5, -0.45), (0.62, 0.5), (0.95, 0.5), (1.05, 0), (1.85, 0), (2.0, 0.7), (2.35, 0.7), (2.5, 0)), looky=track(q, (0, 0.75), (1.5, 0.6), (2.35, 0.7), (2.6, 0.12)),
                    eye=1 + 0.24 * fear + 0.12 * idea, pupil=1 - 0.36 * fear + 0.12 * idea, lid=0.06 + blink(q, 1.36, 1.52, 2.44) + 0.16 * (1 - fear) * (1 - idea), lidr=(0.30 + blink(q, 1.52, 2.44)) if 1.55 < q < 2.45 else None,
                    browa=track(q, (1.35, -1), (1.6, 0.35), (2.45, 0.35), (2.6, 0.15)), browr=track(q, (1.35, -1), (1.6, -0.1), (2.45, -0.1), (2.6, 0.15)), browh=track(q, (0, 1), (1.4, 0.8), (1.6, 0.1), (2.45, 0.1), (2.62, 1.0, 'back'), (2.9, 0.5)),
                    smile=track(q, (1.3, -0.9), (1.6, -0.1), (2.5, -0.1), (2.75, 1.1, 'back')), mw=track(q, (1.3, 0.12), (1.6, 0.08), (2.5, 0.08), (2.75, 0.25, 'back')), mx=track(q, (1.4, 0), (1.6, 0.08), (2.5, 0.08), (2.7, 0)), open=track(q, (0, 0.34), (1.3, 0.24), (1.45, 0), (2.62, 0), (2.8, 0.30)), teeth=1 if q > 2.6 else 0,
                    hl=lerp((-0.55, -0.72, -0.62), (-0.95, -0.35, -0.55), smooth(q, 1.3, 1.6)), hr=track(q, (1.3, (0.55, -0.72, -0.62)), (1.7, (0.36, -0.86, -0.52)), (2.45, (0.36, -0.86, -0.52)), (2.62, (0.72, -0.55, 0.88), 'back')), sq=settle(q, 2.62, 0.08) - 0.05 * smooth(q, 2.35, 2.45) * (1 - smooth(q, 2.46, 2.55)))

    s.pip.act(f, t)
    s.k.light('night', centre=(0.1, -0.6), key=(-2.6, -4.6, 5.6))
    s.k.fill.data.energy *= 1.8
    d = t / 3.3
    return (0.25, -5.5 + 0.75 * d, 1.12), (0.14, -1.0, 0.93), 46, 1.8, None


# ── 7. Crossing it out ────────────────────────────────────────────────────
def card_point(x, z, off=0.0):
    """A point on page one, in room space. z is negative down from the top."""
    h = 4.1 + z
    return (CARD[0] + x, CARD[1] - 0.09 * 0.985 + 0.169 * h - off, 0.10 + 0.985 * h)


def shot_change(s, t):
    s.only(s.k.card, s.pip, s.crayon)
    s.k.page1.rotation_euler = (0, 0, 0)
    strike = track(t, (0.38, 0), (0.98, 1, 'out'))
    letters = 0 if t < 1.16 else min(5, 1 + int((t - 1.16) / 0.155))
    end = s.k.write(strike, letters)
    done = 1.16 + 0.155 * 4 + 0.06

    def tip(q):
        if q < 0.38:
            return card_point(-1.42, -2.84 + 0.35 * (1 - smooth(q, 0.12, 0.38)), 0.25 * (1 - smooth(q, 0.15, 0.38)))
        if q < 1.05:
            u = track(q, (0.38, 0), (0.98, 1, 'out'))
            i = min(4, int(u * 5))
            a, b = s.k.STRIKE[i], s.k.STRIKE[i + 1]
            return card_point(lerp(a[0], b[0], u * 5 - i), lerp(a[1], b[1], u * 5 - i))
        n = clamp((q - 1.10) / 0.155, 0, 4.4)
        return card_point(0.30 + 0.27 * n, -2.66 + 0.10 * math.sin(n * math.tau), 0.03 + 0.05 * abs(math.sin(n * math.pi)))

    def f(q):
        g = tip(q)
        run = smooth(q, 0.36, 1.0)
        out = smooth(q, done, done + 0.28)
        near = lerp(0.86, 0.60, smooth(q, 1.0, 1.15))
        x = g[0] + near if q < done else lerp(tip(done)[0] + 0.60, 7.12, out)
        w = tiptoe(q, 0, 0, 0.095, 0.38, 0.95) if 0.38 < q < 0.95 else {}
        hopz = 0.10 * abs(math.sin((q - 1.10) / 0.155 * math.pi)) if 1.10 < q < done else 0
        p = dict(x=x, y=0.10, z=hopz + w.get('z', 0) + hop(q, done + 0.02, done + 0.28, 0.35), fl=w.get('fl', (0, 0, 0)), fr=w.get('fr', (0, 0, 0)), yaw=track(q, (0, -0.75), (0.3, -0.65), (0.45, 0.85), (0.98, 0.85), (1.12, -0.55), (done, -0.5), (done + 0.26, -0.12)), roll=0.14 * run * (1 - smooth(q, 0.95, 1.1)) + settle(q, done + 0.28, 0.08),
                 sq=settle(q, done + 0.28, -0.13) - 0.06 * smooth(q, 0.2, 0.34) * (1 - smooth(q, 0.38, 0.45)), lookx=track(q, (0.3, -0.7), (0.5, -1), (1.0, -1), (1.1, -0.6), (done, -0.6), (done + 0.3, 0)), looky=track(q, (0, 0.25), (done, 0.2), (done + 0.3, 0)),
                 browa=track(q, (0, 0.8), (done, 0.6), (done + 0.3, 0.1)), browh=track(q, (0, -0.2), (done, 0), (done + 0.3, 0.7, 'back')), smile=track(q, (0, 0.1), (0.4, 0.5), (done, 0.2), (done + 0.3, 1.1)), open=track(q, (0.36, 0), (0.48, 0.45), (0.95, 0.45), (1.1, 0), (done + 0.1, 0), (done + 0.3, 0.42)), mw=track(q, (0, 0.13), (0.45, 0.2), (1.1, 0.09), (done, 0.09), (done + 0.3, 0.25)), mx=track(q, (1.0, 0), (1.12, 0.07), (done, 0.07), (done + 0.2, 0)), teeth=1, lid=0.14 + blink(q, 2.62))
        if q < done:
            p['hl'] = reach(p, (g[0] + 0.10, g[1] - 0.42, g[2] + 0.06))
            p['hr'] = (0.95, -0.3, 0.2 * math.sin(q * 20) if 0.38 < q < 0.95 else -0.35)
        else:
            p['hl'] = lerp((-1.0, -0.5, 0.3), (-1.00, -0.45, -0.42), out)
            p['hr'] = lerp((0.95, -0.3, -0.3), (0.80, -0.52, -0.42), out)
        return p

    s.pip.act(f, t)
    p = f(t)
    if t < done:
        g = tip(t)
        s.crayon.location = g
        s.crayon.rotation_euler = (1.25, 0.25, 0)  # leans back towards the hand
    else:
        cy, sy = math.cos(p['yaw']), math.sin(p['yaw'])
        hx, hy, hz = (v * S for v in p['hl'])
        s.crayon.location = (p['x'] + hx * cy - hy * sy, p['y'] + hx * sy + hy * cy - 0.02, p['z'] + (LEG + 1) * S + hz - 0.45)
        s.crayon.rotation_euler = (0.05, track(t, (done, 1.2), (done + 0.3, -0.10, 'back')), 0)
    s.k.light('night', centre=(5.2, 0.2), key=(-3.2, -5.0, 6.0))
    s.k.key.data.energy *= 1.6
    s.k.fill.data.energy *= 2.2
    d = smooth(t, 0.2, 2.6)
    d = smooth(t, 0.35, 1.45)
    return (4.95 + 0.85 * d, -6.5, 1.45), (4.95 + 0.85 * d, 0.6, 1.62), 37, 2.8, None


# ── 8. One spoon, three spoons ────────────────────────────────────────────
BOWL = (1.75, -0.75)
TIPS = (0.86, 1.92, 2.38, 2.90)


def shot_mix(s, t):
    s.only(s.k.bowl, s.k.scoop, s.pip)
    k = s.k
    k.bowl.location = (*BOWL, 0)
    k.bowl.scale = (1, 1, 1)
    px, py = 0.10, -0.95
    flax = t < 1.35
    tipped = 0.0
    lift = 0.0
    for i, at in enumerate(TIPS):
        tipped = max(tipped, smooth(t, at - 0.12, at) * (1 - smooth(t, at + 0.17, at + 0.30)))
        lift += [0.10, 0.12, 0.42, 0.18][i] * smooth(t, at - 0.24, at - 0.08) * (1 - smooth(t, at + 0.14, at + 0.32))
    swing = track(t, (0, -0.35), (0.6, 0.0), (1.25, 0), (1.45, -0.75), (1.55, -0.75), (1.78, 0), (2.10, 0), (2.18, -0.28), (2.28, 0), (2.56, 0), (2.66, -0.35), (2.80, 0), (3.2, 0), (3.5, -0.5))
    head = (BOWL[0] - 0.42 + swing, BOWL[1] - 0.12, 1.42 + lift + 0.25 * abs(swing))
    roll = -1.9 * tipped
    k.scoop.location = head
    k.scoop.rotation_euler = (0, 0.12 - 0.2 * swing, math.pi)
    k.scoop.rotation_mode = 'XYZ'
    k.scoop.rotation_euler = (roll, 0.10, math.pi)
    k.heap.hide_render = not (flax and tipped < 0.6)
    k.wetheap.hide_render = not (t > 1.5 and tipped < 0.6 and t < TIPS[3])
    # What is in the bowl so far
    k.powder.hide_render = t < TIPS[0] + 0.12
    k.powder.scale = (1, 1, 0.55 + 0.45 * smooth(t, TIPS[0] + 0.1, TIPS[0] + 0.3))
    wet = sum(smooth(t, a + 0.05, a + 0.3) for a in TIPS[1:]) / 3
    k.pool.hide_render = wet <= 0.02
    k.pool.location.z = 0.36 + 0.24 * wet
    k.pool.scale = (0.72 + 0.28 * wet,) * 2 + (1 + 1.4 * max(0, *(settle(t, a + 0.14, 0.9, 24, 7) for a in TIPS[1:])),)
    # Falling flax and water
    for j, o in enumerate(k.crumbs):
        q = t - TIPS[0] + 0.03 - 0.009 * j
        if 0 < q < 0.36:
            a = j * 2.4
            o.location = (head[0] + 0.20 * math.cos(a) * (0.5 + (j % 5) / 6), head[1] + 0.20 * math.sin(a) * 0.7 - 0.1, max(0.55, head[2] - 0.15 - 9 * q * q))
    for j, o in enumerate(k.drops):
        o.scale = (0.1, 0.1, 0.1)
        for n, at in enumerate(TIPS[1:]):
            q = t - at + 0.02
            if j < 6 and 0 < q - 0.018 * j < 0.30:
                q -= 0.018 * j
                o.location = (head[0] + 0.05 * math.sin(j * 2.1), head[1] - 0.12 + 0.03 * math.cos(j), max(0.6, head[2] - 0.12 - 9 * q * q))
                o.scale = (0.085 - 0.006 * j, 0.085 - 0.006 * j, 0.15)
            elif j >= 6 and 0.20 < q < 0.62:  # splash crown
                v, a = q - 0.20, j * 0.785 + n * 0.6
                o.location = (head[0] + (0.22 + 1.5 * v) * math.cos(a), head[1] + (0.22 + 1.3 * v) * math.sin(a), 0.65 + (2.5 + 0.35 * (j % 3)) * v - 7.5 * v * v)
                o.scale = (0.05 + 0.012 * (j % 3),) * 3

    def f(q):
        third = smooth(q, 2.58, 2.74)
        jump = hop(q, 2.20, 2.56, 0.42)
        p = dict(x=px + 0.12 * swing, y=py, z=jump + 0.05 * smooth(q, 0.62, 0.80) * (1 - smooth(q, 1.0, 1.2)), yaw=track(q, (0, 0.55), (0.6, 0.72), (1.25, 0.72), (1.42, 0.1), (1.76, 0.7), (2.6, 0.7), (2.78, 0.05), (3.6, 0.05)), roll=0.10 * swing + track(q, (0.6, 0), (0.85, 0.12), (1.2, 0)) - 0.10 * third,
                 sq=-0.10 * smooth(q, 2.08, 2.18) * (1 - smooth(q, 2.20, 2.26)) + settle(q, 2.56, -0.14) + 0.05 * math.sin(math.pi * clamp((q - 2.2) / 0.36)),
                 lookx=track(q, (0, 0.8), (1.3, 0.8), (1.45, -0.6), (1.8, 0.8), (2.6, 0.8), (2.76, 0)), looky=track(q, (0, 0.3), (0.9, -0.1), (1.4, 0), (2.6, 0.1), (2.76, 0.05)),
                 lid=0.14 + 0.34 * smooth(q, 0.5, 0.7) * (1 - smooth(q, 1.1, 1.25)) + blink(q, 1.40, 2.22), lidr=1.0 if 2.92 < q < 3.22 else None, browa=track(q, (0, 0.2), (0.6, 0.7), (1.2, 0.3), (2.7, 0)), browh=track(q, (0.6, -0.1), (1.3, 0.5), (2.7, 0.8)),
                 smile=track(q, (0, 0.3), (0.6, 0.0), (1.2, 0.7), (2.6, 0.8), (2.8, 1.1)), open=track(q, (0.6, 0.0), (1.25, 0.0), (2.24, 0.0), (2.32, 0.5), (2.56, 0.2), (2.8, 0.35)), mw=track(q, (0.5, 0.13), (0.7, 0.07), (1.2, 0.18), (2.8, 0.24)), mx=0.06 * smooth(q, 0.5, 0.7) * (1 - smooth(q, 1.1, 1.2)), teeth=1,
                 fl=(0, 0, 0.12 if 2.2 < q < 2.56 else 0), fr=(0, 0.1, 0.30 * jump if jump else 0))
        grip = (head[0] - 1.28, head[1] + 0.02, head[2] - 0.13)
        p['hr'] = reach(p, grip)
        h = reach(p, (grip[0] - 0.24, grip[1], grip[2] + 0.02))
        p['hl'] = lerp(h, (-0.80, -0.52, -0.42), third)
        return p

    s.pip.act(f, t)
    s.k.light('night', centre=(1.2, -0.6), key=(-2.6, -4.6, 6.0))
    s.k.key.data.energy *= 1.5
    s.k.fill.data.energy *= 3
    d = t / 3.6
    return (0.95 + 0.35 * d, -6.9 + 0.4 * d, 2.35), (1.12, -0.7, 1.03), 42, 2.6, None


# ── 9. Waiting ────────────────────────────────────────────────────────────
def shot_wait(s, t):
    s.only(s.k.bowl, s.pip)
    k = s.k
    k.bowl.location = (*BOWL, 0)
    k.powder.hide_render = True
    k.pool.hide_render = False
    k.pool.location.z, k.pool.scale = 0.60, (1, 1, 1)
    u = smooth(t, 0.1, 2.4)
    x, y = BOWL

    def f(q):
        if q < 0.78:  # chin on the rim, staring
            tap = max(0, math.sin(q * 16)) * 0.12
            return dict(x=x - 1.36, y=y - 0.72, yaw=0.55, roll=0.20, lookx=0.8, looky=-0.3, lid=0.30 + blink(q, 0.4), browh=-0.1, smile=-0.1, mw=0.09, hr=(0.62, -0.62, 0.28), hl=(-0.85, -0.45, -0.45), fl=(0, 0, 0), fr=(0, -0.05, tap))
        if q < 1.50:  # flat on the counter, legs kicking
            v = q - 0.78
            return dict(x=x - 0.65, y=y - 1.75, z=0.42, roll=-1.45, yaw=0.1, lookx=0.2, looky=0.9, lid=0.42, browh=-0.3, browa=-0.4, smile=-0.6, mw=0.10, open=0.10 + 0.10 * math.sin(v * 9), hl=(-0.9, -0.5, 0.2), hr=(0.95, -0.35, 0.3 + 0.35 * math.sin(v * 11)), fl=(0.1, -0.1, 0.10 + 0.08 * math.sin(v * 14)), fr=(-0.1, -0.1, 0.10 - 0.08 * math.sin(v * 14)))
        v = q - 1.50  # asleep on the rim
        br = 0.035 * math.sin(v * 5)
        nod = track(q, (2.05, 0), (2.22, 0.16, 'in'), (2.30, 0.0, 'back'))
        up = smooth(q, 2.22, 2.28)
        return dict(x=x + 1.30, y=y - 0.72, yaw=-0.45, roll=-0.24 - nod, sq=br, lid=1 - 0.95 * up, eye=1 + 0.2 * up, browh=0.1 + 0.8 * up, smile=0.1, mw=0.11, open=0.16 + 1.6 * abs(br) + 0.1 * up, hl=(-0.72, -0.60, 0.10), hr=(0.85, -0.4, -0.5), lookx=-0.7 * up, looky=-0.2)

    s.pip.act(f, t)
    s.k.light('night', 'dawn', u, centre=(1.6, -0.4), key=(-4.5 + 1.0 * u, -4.6, 5.0 + 2.0 * u))
    return (1.72, -8.1, 1.75), (1.68, 0, 1.95), 36, 3.2, 6.6


# ── 10. Gloopy ────────────────────────────────────────────────────────────
def shot_gloop(s, t):
    s.only(s.k.bowl, s.k.ladle, s.pip)
    k = s.k
    x, y = BOWL
    k.powder.hide_render = True
    k.pool.hide_render = False
    snap = 2.10
    pull = track(t, (0.10, 0), (0.72, 0.62, 'out'), (0.95, 0.55), (1.22, 0.24, 'in'), (1.36, 0.28), (snap, 1.0, 'in'))
    free = clamp((t - snap) / 0.30)
    k.bowl.location = (x + 0.10 * smooth(t, 1.5, snap) * (1 - smooth(t, snap, snap + 0.08)) + settle(t, snap, 0.05, 30, 6), y, 0)
    k.pool.location.z = 0.62
    k.pool.scale = (1, 1, 1 + 3.2 * pull * (t < snap) + settle(t, snap, 2.2, 22, 5))
    px = track(t, (0, x + 1.55), (0.72, x + 1.95, 'out'), (0.95, x + 1.92), (1.22, x + 1.52, 'in'), (1.36, x + 1.52), (snap, x + 2.05, 'in'), (snap + 0.30, x + 2.32, 'out'))
    pz = hop(t, snap, snap + 0.30, 0.42)
    sit = smooth(t, snap + 0.22, snap + 0.32)
    # Head of the ladle
    hx = lerp(x + 0.25, x + 0.62, pull)
    hz = lerp(0.62, 1.98, pull)
    if t > snap:
        hx = lerp(x + 0.62, px - 0.60, smooth(t, snap, snap + 0.35))
        hz = lerp(1.98, 1.62, smooth(t, snap, snap + 0.30)) + 0.3 * math.sin(math.pi * free) + settle(t, snap + 0.3, 0.05)
    heady = y - 0.05 - 0.25 * smooth(t, snap, snap + 0.35)
    k.ladle.location = (hx, heady, hz)
    lean = track(t, (0, 0.42), (0.72, 0.85), (1.22, 0.50), (snap, 1.45), (snap + 0.35, 0.30, 'back'))
    grip = (hx + 1.18 * math.sin(lean), heady, hz + 1.18 * math.cos(lean))
    if t > snap:  # held upright, looking at the prize
        lean = track(t, (snap, 1.45), (snap + 0.35, 0.12, 'back'))
        g = 1.35
        grip = (hx + g * math.sin(lean), heady, hz - 0.0 + g * math.cos(lean))
        turn = smooth(t, snap + 0.02, snap + 0.32)
        ang = lerp(lean, math.pi + 0.25, turn)
        k.ladle.rotation_euler = (0, ang, 0)
        grip = (hx + 1.0 * math.sin(ang), heady, hz + 1.0 * math.cos(ang))
    else:
        k.ladle.rotation_euler = (0, lean, 0)
    # The goo: a glob on the spoon, and strings from it down to the bowl
    wob = settle(t, snap + 0.30, 0.22, 17, 3.5) if t > snap else 0
    k.glob.location = (hx, heady - 0.03, hz + (0.02 if t < snap + 0.15 else 0.06))
    k.glob.scale = (0.30 * (1 - wob * 0.6), 0.24, (0.19 + 0.05 * pull) * (1 + wob))
    for i, st in enumerate(k.strings):
        side = i - 1
        if t < snap:
            gap = hz - 0.62
            st.o.hide_render = gap < 0.16
            a, b = (hx + side * 0.12, heady - 0.03 * i, hz - 0.02), (x + 0.12 + side * 0.24, y + 0.05 * side, 0.58)
            thin = (0.95 if i == 1 else 0.55) * (1 - 0.62 * pull)
            mids = [lerp(a, b, u) for u in (0, 0.25, 0.5, 0.75, 1)]
            sag = 0.10 * (1 - pull) * side
            mids[2] = (mids[2][0] - sag + 0.03 * math.sin(t * 9 + i), mids[2][1], mids[2][2] - 0.05 * (1 - pull))
            st.set(mids, [1.6, thin * 1.15, thin * 0.8, thin * 1.2, 2.2])
        else:  # what is left hangs off the spoon, bounces, and creeps down
            drop = (0.42, 0.62, 0.30)[i] * (1 - 0.45 * smooth(t, snap, snap + 0.3)) + settle(t, snap + 0.05, 0.20, 16, 4) + 0.10 * (t - snap)
            sway = 0.07 * math.sin(t * 12 + i) * math.exp(-1.4 * (t - snap))
            ox = side * 0.17
            st.o.hide_render = False
            st.set([(hx + ox + sway * u, heady - 0.10, hz + 0.02 - max(0.12, drop) * u) for u in (0, 0.25, 0.5, 0.75, 1)], [1.3, 0.85, 0.6, 0.65, 1.05])

    def f(q):
        strain = pull if q < snap else 0
        joy = smooth(q, snap + 0.45, snap + 0.62)
        p = dict(x=px, y=y - 0.35, z=pz - 0.17 * sit, yaw=track(q, (0, -0.75), (snap, -0.80), (snap + 0.3, -0.42)), roll=track(q, (0, 0.05), (0.72, 0.30), (1.22, -0.06), (snap, 0.42), (snap + 0.18, 0.60), (snap + 0.42, 0.0, 'back')), sq=0.05 * strain + settle(q, snap + 0.30, -0.18) + shiver(q, 0.010 * strain),
                 lid=track(q, (0, 0.15), (0.6, 0.45), (0.95, 0.15), (1.2, 0.05), (1.4, 0.55), (snap, 0.75), (snap + 0.1, 0.0)) + blink(q, snap + 0.40), squint=0.5 * strain, browa=track(q, (0, 0.2), (0.5, 0.95), (1.0, 0.4), (1.2, -0.8), (1.45, 1), (snap, 1), (snap + 0.1, -0.6), (snap + 0.6, 0)), browh=track(q, (0, 0.1), (1.0, -0.1), (1.2, 0.8), (1.45, -0.2), (snap, -0.2), (snap + 0.1, 1), (snap + 0.6, 0.8)),
                 eye=track(q, (1.05, 1), (1.2, 1.2), (1.4, 1), (snap, 1), (snap + 0.08, 1.25, 'back'), (snap + 0.6, 1.10)), lookx=track(q, (0, -0.8), (snap, -0.6), (snap + 0.4, -0.75), (2.95, -0.75), (3.08, 0.25)), looky=track(q, (0, 0), (snap, 0.1), (snap + 0.4, 0.35), (2.95, 0.35), (3.08, 0)),
                 smile=track(q, (0, 0.1), (0.5, -0.6), (1.2, -0.3), (snap, -0.8), (snap + 0.5, 0.2), (snap + 0.65, 1.2, 'back')), mw=track(q, (0, 0.13), (0.5, 0.2), (1.2, 0.1), (1.4, 0.21), (snap + 0.1, 0.14), (snap + 0.65, 0.27, 'back')), open=track(q, (0.2, 0), (0.5, 0.16), (1.0, 0.1), (1.2, 0.35), (1.42, 0.18), (snap, 0.22), (snap + 0.08, 0.7), (snap + 0.4, 0.15), (snap + 0.65, 0.65, 'back')), teeth=1,
                 fl=(0, -0.28 * strain - 0.55 * sit, 0.16 * sit), fr=(0.05, -0.12 * strain - 0.55 * sit, 0.16 * sit))
        p['hl'] = reach(p, grip)
        two = reach(p, (grip[0] + 0.24 * math.sin(lean), grip[1] - 0.02, grip[2] + 0.24 * math.cos(lean)))
        p['hr'] = two if q < snap else lerp((0.9, -0.3, 0.7), (0.85, -0.45, -0.2 + 0.5 * joy), smooth(q, snap, snap + 0.4))
        return p

    s.pip.act(f, t)
    s.k.light('dawn', centre=(2.6, -0.5), key=(-4.5, -4.6, 6.0))
    d, c = smooth(t, snap - 0.55, snap + 0.12), smooth(t, snap + 0.1, snap + 0.7)
    return (2.75 + 0.75 * d, -7.7 + 1.5 * c, 1.6 - 0.2 * c), (2.80 + 0.75 * d, -0.8, 1.30 - 0.08 * c), 42, 2.4, None


# ── 11. Eight o'clock ─────────────────────────────────────────────────────
def shot_clock(s, t):
    s.only(s.k.clock)
    k = s.k
    ring = smooth(t, 0.42, 0.48)
    k.minute.rotation_euler = (0, track(t, (0.22, -0.105), (0.34, 0, 'back')), 0)
    k.hour.rotation_euler = (0, math.tau * 8 / 12 - 0.008, 0)
    k.hammer.rotation_euler = (0, 0.62 * math.sin(t * 75) * ring, 0)
    k.clockbody.rotation_euler = (0, 0.045 * math.sin(t * 62) * ring, 0)
    k.clockbody.location = (0.02 * math.sin(t * 51) * ring, 0, 1.35 + 0.035 * abs(math.sin(t * 44)) * ring)
    k.light('day', centre=(8, 0.4))
    d = t / 1.5
    return (7.7, -4.9 + 0.5 * d, 1.25), (8.0, 1.0, 1.62), 44, 2.4, None


def shot_spared(s, t):
    s.only(s.k.carton, s.mitt.root, s.pip, s.bruno, s.dot, s.pearl, s.blue)
    vx = cup(0, 0)[0]
    stop = 0.62
    mz = track(t, (0, 6.2), (stop, 3.42, 'out'), (1.05, 3.40), (1.30, 3.75, 'back'), (1.70, 4.0))
    s.mitt.pose(x=track(t, (0, vx + 0.65), (1.05, vx + 0.62), (1.7, vx + 1.6, 'in')), y=-0.3, z=mz, tilt=track(t, (0, 0.05), (0.95, 0.05), (1.22, -0.36, 'back'), (1.7, -0.30)), swing=settle(t, stop, 0.05, 15, 4), yaw=0.15 + 0.25 * smooth(t, 1.0, 1.3), grip=track(t, (0, 0.0), (0.4, -0.35), (1.0, -0.35), (1.2, 0.35)))
    peek = smooth(t, 0.98, 1.12)
    s.pip.act(lambda q: {**seat(0, 0), 'sq': -0.17 + 0.12 * smooth(q, 1.0, 1.2) + shiver(q, 0.012), 'roll': shiver(q, 0.012), 'lid': 1.0, 'lidr': 1 - 0.8 * smooth(q, 0.98, 1.10), 'lookx': 0.35, 'looky': 0.9, 'browa': -1, 'browh': 0.2 + 0.5 * peek, 'smile': -0.9, 'mw': 0.18, 'open': 0.12, 'teeth': 1}, t)
    look = track(t, (0.9, 0), (1.25, 0.9))
    s.bruno.pose(**seat(1, 0), lid=0.40 + blink(t, 0.72) * 0.5, lookx=-0.7 + 1.2 * peek, looky=0.7, browh=-0.2, smile=-0.35, mw=0.13, yaw=-0.12)
    s.blue.pose(**seat(2, 0), lid=0.08, eye=1.15, lookx=-0.8 + 1.4 * peek, looky=0.7, browa=-1, browh=0.7, smile=-0.6, mw=0.11, open=0.2, roll=shiver(t + 4, 0.012))
    s.pearl.pose(**seat(1, 1), lid=0.95 - 0.7 * smooth(t, 1.1, 1.25), lookx=0.3, looky=0.8, browa=-0.9, smile=-0.6, mw=0.11, sq=-0.08)
    s.dot.pose(**seat(0, 1), lid=1 - 0.9 * smooth(t, 1.2, 1.3), looky=0.8, lookx=0.5, browa=-1, smile=-0.8, mw=0.1, sq=-0.14 + shiver(t + 2, 0.01))
    s.k.light('day', centre=(-1.6, 0))
    d = smooth(t, 0, 1.7)
    return (-3.4 + 0.3 * d, -7.2, 0.95), (-2.35, -0.1, 1.75), 38, 2.8, None


def shot_reads(s, t):
    s.only(s.k.card, s.k.bowl, s.mitt.root)
    k = s.k
    k.page1.rotation_euler = (0, 0, 0)
    k.write(1, 5)
    k.powder.hide_render = True
    k.pool.hide_render = False
    k.pool.location.z, k.pool.scale = 0.62, (1, 1, 1)
    bx, by = 4.0, -1.35
    grab = 1.20
    mx = track(t, (0, 9.0), (0.42, 7.75, 'out'), (0.85, 7.85), (1.12, bx + 1.25))
    mz = track(t, (0, 5.0), (0.42, 3.05, 'out'), (0.62, 3.20), (0.80, 3.0), (grab, 2.55), (1.36, 2.50), (1.9, 7.5, 'in'))
    up = max(0, mz - 2.50) if t > grab else 0
    s.mitt.pose(x=mx, y=track(t, (0.8, -0.45), (1.1, -1.35)), z=mz, tilt=track(t, (0, 0.35), (0.42, 0.10, 'back'), (0.62, 0.26), (0.80, 0.06), (1.1, 0.30)) + settle(t, 0.42, 0.04), yaw=0.1, grip=track(t, (0, 0.2), (0.8, 0.2), (1.0, -0.5), (grab + 0.1, 0.9, 'back')))
    k.bowl.location = (bx + (mx - bx - 1.25) * (t > grab), by, up)
    k.light('day', centre=(5.0, 0))
    return (5.35, -9.6, 1.75), (5.5, 0.4, 2.15), 39, 3.4, 9.2


# ── 12. Nobody missing ────────────────────────────────────────────────────
def shot_pancakes(s, t):
    s.only(s.k.stack, s.pip, s.bruno, s.dot, s.pearl, s.blue)
    k = s.k
    k.stack.location = (1.6, 0.1, 0)
    k.syrup(track(t, (0, 0.05), (1.5, 1.0, 'out')))
    for i, c in enumerate(k.cakes):
        c.location.z = 0.18 + i * 0.225 + settle(t, 0.02 + 0.02 * i, 0.03, 20, 5)

    def bounce(q, start, beat, height):
        u = (q - start) % beat / beat
        if q < start:
            return dict(z=0, sq=0)
        h = height * 4 * max(0, u - 0.25) * (1 - u) / 0.5625
        return dict(z=h, sq=-0.13 * math.sin(math.pi * min(1, u / 0.25)) if u < 0.25 else 0.07)

    def f(q):
        spin = track(q, (0.95, 0), (1.45, math.tau))
        j = hop(q, 0.98, 1.44, 0.95)
        arms = track(q, (0.1, 0), (0.35, 1, 'back'))
        wave = 0.16 * math.sin(q * 15)
        return dict(x=0.55, y=-1.55, z=j + 0.10 * abs(math.sin(q * 8)) * (q < 0.8), yaw=0.18 + spin, sq=-0.16 * smooth(q, 0.80, 0.94) * (1 - smooth(q, 0.97, 1.03)) + settle(q, 1.44, -0.17), roll=track(q, (0, 0), (0.3, 0.10), (0.55, -0.10), (0.8, 0)) + settle(q, 1.46, 0.06), smile=1.2, open=0.62, mw=0.26, teeth=1, browh=0.8, lid=track(q, (0.2, 0.1), (0.35, 0.1), (1.9, 0.12)) + blink(q, 1.7) , lookx=track(q, (0, 0.6), (1.6, 0), (1.9, 0), (2.05, 0.9)), looky=track(q, (0, 0.5), (1.6, 0)),
                    hl=(-1.0 + 0.1 * wave, -0.25, lerp(-0.4, 0.72, arms) + wave), hr=(1.0 + 0.1 * wave, -0.25, lerp(-0.4, 0.72, arms) - wave), fl=(-0.03, 0, 0.15 * (j > 0)), fr=(0.03, 0.05, 0.05 * (j > 0)))

    s.pip.act(f, t)
    base = dict(smile=1.1, teeth=1)
    s.bruno.pose(**base | dict(x=2.65, y=-1.45, z=0, yaw=-0.22, lid=track(t, (0, 0.44), (1.25, 0.44), (1.45, 0.20)), smile=track(t, (1.2, -0.2), (1.55, 0.75, 'back')), mw=track(t, (1.2, 0.12), (1.55, 0.19)), lookx=track(t, (1.1, 0), (1.25, -0.8), (1.6, -0.8), (1.75, 0)), browh=track(t, (1.2, -0.4), (1.5, 0.4)), sq=settle(t, 1.5, 0.05)))
    s.blue.pose(**base | dict(x=3.55, y=-0.35, yaw=-0.35, open=0.5, mw=0.2, lid=0.1, **bounce(t, 0.12, 0.52, 0.55), roll=0.1 * math.sin(t * 8)))
    s.dot.pose(**base | dict(x=-0.45, y=-0.35, yaw=0.40, eye=1.1, open=0.35, mw=0.16, browa=-0.6, browh=0.6, lid=0.05 + blink(t, 0.9), lookx=0.5, **bounce(t, 0.30, 0.66, 0.35)))
    s.pearl.pose(**base | dict(x=1.62, y=0.12, yaw=0.0, open=0.45, mw=0.2, lid=1 - 0.0 * t, browh=0.6, **{**bounce(t, 0.05, 0.60, 0.30), 'z': 1.66 + bounce(t, 0.05, 0.60, 0.30)['z']}))
    s.k.light('day', centre=(1.6, -0.6))
    d = smooth(t, 0, 2.6)
    return (1.75 - 0.4 * d, -8.2 + 1.1 * d, 1.9), (1.6, -0.3, 1.62), 38, 3.0, None


# ── 13. It turned the page ────────────────────────────────────────────────
def shot_page(s, t):
    s.only(s.k.card, s.mitt.root, s.pip, s.bruno, s.pearl)
    k = s.k
    k.write(1, 5)
    a = track(t, (0.45, 0), (1.15, 1.9, 'in'), (1.32, 2.85, 'out'))
    k.page1.rotation_euler = (-a, 0, 0)
    r = 3.75
    px, py, pz = CARD[0] + 1.35, CARD[1] - 0.2 - r * math.sin(a), 0.1 + 4.1 - r * math.cos(a)
    follow = smooth(t, 0.95, 1.2)
    s.mitt.pose(x=track(t, (0, 8.5), (0.38, px + 0.75, 'out'), (1.1, px + 0.75), (1.7, 9.5, 'in')), y=lerp(py - 0.2, -2.0, follow), z=lerp(pz + 1.55, 5.6, follow), tilt=track(t, (0, 0.5), (0.4, 0.25), (1.2, 0.5)), yaw=0.2, grip=track(t, (0.2, -0.3), (0.42, 0.9, 'back'), (1.1, 0.9), (1.3, 0)))
    # Backs of three heads, watching
    h = lambda q, d: -0.10 * smooth(q, 1.45 + d, 1.62 + d)
    s.pip.act(lambda q: dict(x=5.15, y=-2.35, yaw=math.pi, pitch=-0.14, sq=h(q, 0.0) + settle(q, 1.62, -0.03), hl=(-0.95, -0.2, -0.5), hr=(0.95, -0.2, -0.5)), t)
    s.bruno.pose(x=6.35, y=-2.15, z=0, yaw=math.pi, pitch=-0.12, sq=h(t, 0.05))
    s.pearl.pose(x=3.95, y=-2.15, z=0, yaw=math.pi, pitch=-0.12, sq=h(t, 0.10), roll=track(t, (1.5, 0), (1.75, -0.08)))
    k.light('day', centre=(5.0, -0.2))
    d = smooth(t, 1.2, 2.2)
    return (5.15, lerp(-8.6, -7.2, d), 1.7), (5.15, 1.0, lerp(2.05, 2.15, d)), 40, 3.4, lerp(8.9, 8.2, d)


# ── 14. Just the whites? ──────────────────────────────────────────────────
def shot_whites(s, t):
    s.only(s.k.carton, s.pip, s.bruno, s.dot, s.pearl, s.blue)
    line = 1.15

    def f(q):
        gulp = math.sin(math.pi * clamp((q - 0.78) / 0.26))
        return {**seat(1, 0), 'yaw': 0.0, 'lookx': track(q, (0.45, 0), (0.55, -0.9), (0.72, -0.9), (0.82, 0.9), (1.02, 0.9), (1.12, 0)), 'looky': track(q, (0, 0.4), (0.4, 0.1), (2.10, 0.0), (2.20, 1)), 'sq': -0.09 * gulp + settle(q, 2.14, -0.05), 'eye': 1.05 + 0.16 * smooth(q, 1.1, 1.25), 'pupil': 1 - 0.40 * smooth(q, 1.1, 1.3), 'lid': 0.08 + blink(q, 0.40, 1.95),
                'smile': track(q, (0, 0.9), (0.75, 0.9), (0.95, 0.1), (1.15, 0.5), (2.1, -0.6)), 'mw': 0.20 - 0.09 * gulp, 'open': (0.10 + 0.16 * abs(math.sin((q - line) * 10.5))) if line < q < line + 1.1 else 0.10, 'teeth': 1, 'mz': -0.27 - 0.03 * gulp, 'browa': -0.8, 'browh': 0.4 + 0.5 * smooth(q, 1.1, 1.3), 'roll': shiver(q, 0.006)}

    s.pip.act(f, t)
    turn = lambda a: smooth(t, a, a + 0.22)
    s.bruno.pose(**seat(0, 0), lid=0.40 + 0.5 * blink(t, 1.6), lookx=0.9 * turn(0.10), yaw=0.55 * turn(0.10), smile=-0.2, mw=0.13, browh=-0.3)
    s.blue.pose(**seat(2, 0), lid=0.10 + blink(t, 1.3), lookx=-0.9 * turn(0.22), yaw=-0.55 * turn(0.22), eye=1.1, browa=-0.7, browh=0.5, smile=-0.4, mw=0.10)
    s.dot.pose(**seat(0, 1), lid=0.05, lookx=0.8 * turn(0.32), looky=-0.35 * turn(0.32), yaw=0.35 * turn(0.32), eye=1.15, browa=-1, browh=0.7, smile=-0.7, mw=0.1, open=0.12)
    s.pearl.pose(**{**seat(1, 1), 'z': 0.13 + 0.20 * turn(0.42)}, lid=0.12, looky=-1.0 * turn(0.42), browa=-0.8, browh=0.6, smile=-0.5, mw=0.1, roll=0.12 * turn(0.42))
    s.k.light('day', centre=(-1.6, 0))
    dark = 1 - 0.72 * smooth(t, 1.92, 2.30)  # the shadow comes back
    for o in (s.k.key, s.k.fill, s.k.rim):
        o.data.energy *= dark
    s.k.bg.inputs[1].default_value *= dark
    d = smooth(t, 0.4, 2.4)
    return (-1.6, lerp(-6.0, -4.4, d), 1.45), (-1.6, 0, lerp(1.10, 1.0, d)), 44, 2.2, lerp(5.0, 3.5, d)


SHOTS = [
    ('taken', 0.0, 3.55, shot_taken),
    ('silence', 3.55, 5.40, shot_silence),
    ('scoot', 5.40, 8.45, shot_scoot),
    ('sneak', 8.45, 11.35, shot_sneak),
    ('list', 11.35, 13.60, shot_list),
    ('think', 13.60, 16.95, shot_think),
    ('change', 16.95, 19.95, shot_change),
    ('mix', 19.95, 23.55, shot_mix),
    ('wait', 23.55, 26.10, shot_wait),
    ('gloop', 26.10, 29.50, shot_gloop),
    ('clock', 29.50, 31.00, shot_clock),
    ('spared', 31.00, 32.70, shot_spared),
    ('reads', 32.70, 34.70, shot_reads),
    ('pancakes', 34.70, 37.65, shot_pancakes),
    ('page', 37.65, 39.90, shot_page),
    ('whites', 39.90, 42.50, shot_whites),
]
END = 42.75


# ── Sound ─────────────────────────────────────────────────────────────────
def score(m, a):
    """Music and effects, placed against the action above."""
    mu = lambda t, x, g=1.0, p=0.0: m.put('music', t, x, g, p)
    fx = lambda t, x, g=1.0, p=0.0: m.put('fx', t, x, g, p)
    # Morning theme: tiptoe pizzicato in A minor, 116 bpm, drops out for the grab
    b = 60 / 116
    walk = [45, None, 52, None, 44, None, 52, None, 45, None, 52, 57, 44, None, 51, None]
    for i in range(16):
        t = i * b / 2
        if walk[i] and not 1.45 < t < 2.5:
            mu(t, a.pizz(walk[i]), 0.26, -0.2)
    for t, n in ((0.0, 69), (b * 0.5, 72), (b, 76), (b * 1.5, 75)):
        mu(t, a.marimba(n), 0.13, 0.25)
    fx(0.0, a.pad([38, 45], 1.5), 0.22)
    fx(0.90, a.whoosh(0.5, 120, 900), 0.30)
    fx(1.30, a.whoosh(0.36, 200, 2600), 0.55)
    fx(1.60, a.thump(), 0.75), fx(1.63, a.squeak(700, 1900, 0.30), 0.20)
    fx(1.86, a.whoosh(0.55, 300, 4200), 0.55), fx(1.90, a.squeak(1500, 2900, 0.45), 0.10)
    fx(2.36, a.pop(300), 0.35)
    # Silence, except eyes
    for t, n in ((3.92, 1000), (4.42, 1250), (4.84, 900)):
        fx(t, a.tick(), 0.22), fx(t, a.squeak(n, n * 1.15, 0.07), 0.07)
    mu(4.95, a.celesta(76), 0.09)
    # Scoot: each hop a step up, last one sour
    for t0, n, p in ((5.40 + 0.42, 57, -0.4), (5.40 + 0.98, 60, 0.0), (5.40 + 1.50, 64, 0.4)):
        fx(t0, a.boing(150 + (n - 57) * 14), 0.26, p), mu(t0, a.pizz(n), 0.32, p)
    for t, p in ((6.14, -0.4), (6.72, 0.0), (7.24, 0.4)):
        fx(t, a.clack(), 0.40, p), mu(t, a.marimba(69 if t < 7 else 72), 0.20, p)
    mu(7.42, a.pizz(56), 0.36), mu(7.42, a.pizz(57), 0.30)
    mu(7.50, a.pad([44, 50, 56], 1.0), 0.20)
    # Night: low pad, celesta, crickets, footsteps
    mu(8.40, a.pad([45, 52, 60], 3.1), 0.22), mu(11.2, a.pad([41, 48, 56], 2.6), 0.26)
    for i, n in enumerate((81, 84, 83, 76)):
        mu(8.50 + i * 0.42, a.celesta(n), 0.075, 0.3)
    for i in range(4):
        fx(8.62 + i * 0.40, a.tick(), 0.30, -0.3 + 0.12 * i), mu(8.62 + i * 0.40, a.pizz((45, 48, 47, 51)[i]), 0.28)
    fx(9.97, a.clack(1, 3100), 0.42, 0.7), fx(9.97, a.bell(0.35), 0.05, 0.7)
    for i in range(6):
        fx(10.74 + i * 0.105, a.tick(), 0.30, 0.1 * i)
    fx(10.70, a.whoosh(0.4, 400, 3000), 0.20, 0.4)
    mu(12.45, a.pad([33, 45, 51], 1.3), 0.40), fx(12.50, a.thump(), 0.55)
    # Fear lets go; the idea arrives
    for i in range(3):
        fx(13.70 + i * 0.52, a.thump(), 0.40 - 0.08 * i), fx(13.84 + i * 0.52, a.thump(), 0.26 - 0.06 * i)
    mu(15.05, a.pizz(64), 0.22), mu(15.32, a.pizz(63), 0.22)
    for i, n in enumerate((69, 73, 76, 81)):
        mu(16.10 + i * 0.075, a.celesta(n), 0.16, 0.1 * i)
    # Crossing out: the theme goes major and starts to run
    b = 60 / 132
    line = [57, 64, 61, 64, 62, 66, 57, 64, 61, 64, 56, 62, 57, 64, 61, 69]
    tune = [73, None, 76, 78, None, 76, 73, None, 74, 78, None, 81, 80, None, 76, None]
    for i in range(29):
        t = 16.95 + i * b / 2
        mu(t, a.pizz(line[i % 16] - 12), 0.25, -0.25)
        if i % 2:
            mu(t, a.brush(), 0.07, 0.2)
        if tune[i % 16] and i > 3:
            mu(t, a.marimba(tune[i % 16]), 0.11, 0.3)
    fx(17.33, a.scrub(0.60), 0.32, -0.2)
    for i in range(5):
        fx(18.11 + i * 0.155, a.scrub(0.09), 0.26, 0.2), fx(18.13 + i * 0.155, a.pop(500 + 70 * i), 0.10, 0.2)
    fx(19.07, a.clack(), 0.34, 0.4)
    s = 19.95
    fx(s + 0.80, a.scrub(0.30), 0.24)
    for i, at in enumerate(TIPS[1:]):
        fx(s + at + 0.17, a.plop(1, 300 + 70 * i), 0.50), fx(s + at + 0.24, a.plop(1, 620), 0.18)
    fx(s + 2.20, a.boing(230), 0.20), fx(s + 2.56, a.clack(), 0.28)
    # Waiting: a clock, a yawn of a chord, a snore
    for i in range(6):
        fx(23.60 + i * 0.40, a.tick(), 0.20 if i % 2 else 0.30)
    mu(23.50, a.pad([57, 61, 64], 1.5), 0.20), mu(24.85, a.pad([54, 61, 66], 1.5), 0.20)
    for t in (24.33, 25.05):
        fx(t, a.whoosh(0.18, 500, 3000), 0.20)
    fx(25.10, a.goo(0.55, 95, 130), 0.16), fx(25.78, a.pop(700), 0.24)
    # Gloop
    s = 26.10
    fx(s + 0.10, a.goo(0.70, 120, 260), 0.26), fx(s + 0.98, a.goo(0.28, 260, 110), 0.30)
    fx(s + 1.36, a.goo(0.74, 130, 520), 0.30), fx(s + 1.36, a.squeak(500, 900, 0.72), 0.05)
    fx(s + 2.10, a.pop(260), 0.75), fx(s + 2.12, a.plop(1, 200), 0.50), fx(s + 2.40, a.thump(), 0.60), fx(s + 2.42, a.clack(), 0.30)
    for i, n in enumerate((57, 61, 64, 69, 73, 76)):
        mu(s + 2.58 + i * 0.07, a.marimba(n), 0.16, -0.3 + 0.1 * i)
    # Eight o'clock, and the hand that stops
    fx(29.52, a.tick(), 0.35), fx(29.74, a.clack(), 0.35), fx(29.92, a.bell(1.0), 0.13)
    mu(31.00, a.pad([38, 45], 1.4), 0.34), fx(31.00, a.whoosh(0.62, 150, 1800), 0.50)
    fx(31.62, a.thump(), 0.40), fx(32.06, a.squeak(420, 640, 0.16), 0.13)
    mu(32.10, a.pizz(57), 0.28), mu(32.38, a.pizz(63), 0.28)
    fx(32.75, a.whoosh(0.40, 200, 1500), 0.30, 0.5), fx(33.30, a.squeak(420, 560, 0.13), 0.12), fx(33.48, a.squeak(560, 420, 0.13), 0.12)
    mu(33.30, a.pizz(57), 0.26), mu(33.55, a.pizz(61), 0.26), mu(33.80, a.pizz(64), 0.26)
    fx(33.90, a.thump(), 0.55), fx(33.92, a.clack(1, 1100), 0.35), fx(34.10, a.whoosh(0.5, 300, 3500), 0.45)
    # Party
    fx(34.75, a.cheer(1.15), 0.16)
    b = 60 / 138
    for i in range(12):
        t = 34.70 + i * b / 2
        mu(t, a.pizz([45, 57, 52, 57, 50, 57, 52, 57, 45, 57, 52, 57][i]), 0.28, -0.25)
        mu(t, a.brush(), 0.08 if i % 2 else 0.04, 0.2)
        n = [81, 85, 88, None, 86, 85, 83, 81, 85, None, 88, 93][i]
        if n:
            mu(t, a.marimba(n - 12), 0.15, 0.25), mu(t, a.celesta(n), 0.05, 0.4)
    fx(35.68, a.boing(240), 0.22), fx(36.14, a.clack(), 0.30)
    # The page
    fx(38.10, a.scrub(0.25), 0.12), fx(38.35, a.whoosh(0.75, 500, 6000), 0.45, 0.2), fx(38.97, a.clack(1, 900), 0.40)
    mu(38.98, a.pad([44, 50, 56], 1.2), 0.42), fx(39.00, a.thump(), 0.55)
    for i, t in enumerate((40.02, 40.14, 40.24, 40.34)):
        fx(t, a.squeak(800 + 90 * i, 900 + 90 * i, 0.07), 0.07, (-0.5, 0.5, -0.3, 0.1)[i]), mu(t, a.pizz(45 + i), 0.20)
    fx(40.70, a.plop(1, 170), 0.30)
    mu(41.75, a.pad([33, 40], 0.75), 0.45), fx(41.85, a.whoosh(0.65, 120, 1400), 0.50), fx(42.48, a.thump(), 0.9)


# ── Words on screen ───────────────────────────────────────────────────────
PUNCH = {'egg', 'eight', 'scoot', 'list', 'recipe', 'changed', 'flax', 'gloopy', 'whites'}
# (from, to, lines): a paper note at the top, one line at a time
NOTES = [
    (20.60, 23.50, [(20.60, 'To replace 1 egg:'), (20.85, '1 tbsp ground flax'), (21.95, '+ 3 tbsp water')]),
    (24.05, 26.05, [(24.05, 'Stir, then let it'), (24.05, 'sit until thick')]),
]
