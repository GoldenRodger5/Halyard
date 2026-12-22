"""Butter in wool: Gary is in the pan, and Gary is fine with it.

The wool itself is in felt.py. Times come from flat/butter_felt.timing.js.

    python render.py butter_felt OUT --width 540 --samples 10
"""
import math
import random

import bpy

from felt import FPS, Face, Voices, fuzz, lump, plain, room_lights, stitches, wool  # noqa: F401  render.py reads FPS
from kit import Tube, ball, box, clamp, empty, lathe, lerp, settle, smooth, track

VOICES = Voices('butter_felt')
HOT, STOVE, CALM, MELT, WORTH = VOICES.lines
END, say = VOICES.end, VOICES.mouth


# ── Two friends ───────────────────────────────────────────────────────────
class Stage:
    def __init__(self):
        bead = plain('bead', (0.004, 0.004, 0.006), 0.05, 1.0)
        thread = wool('thread', (0.90, 0.84, 0.70))
        dark = wool('dark thread', (0.05, 0.022, 0.022))
        cheek = wool('cheek', (0.86, 0.22, 0.20))
        self.butter(wool('butter', (1.0, 0.60, 0.07)), bead, thread, cheek, dark)
        self.toast(bead, thread, cheek, dark)
        self.pan(thread)
        self.room(thread)
        self.glow = room_lights((-0.28, -1.75, 0.30))

    def butter(self, m, bead, thread, cheek, dark):
        self.gary = empty('gary', None, (-0.28, -0.55, 0.62))
        o = lump(box((0, 0, 0.62), (0.98, 0.72, 1.24), m, 0.12, self.gary), 0.045, 0.05)
        o.location = (0, 0, 0.62)
        base = o.shape_key_add(name='stick')
        slump, pool = o.shape_key_add(name='slump'), o.shape_key_add(name='pool')
        r = random.Random(3)
        lobes = [(r.uniform(0, 6.28), r.uniform(0.05, 0.13), n) for n in (2, 3, 5)]
        for i, v in enumerate(base.data):
            x, y, z = v.co
            h = clamp((z + 0.62) / 1.24)
            low = (1 - h) ** 1.6
            slump.data[i].co = (x * (1.0 + 0.62 * low) + 0.16 * h * h, y * (1 + 0.55 * low), -0.62 + (z + 0.62) * 0.66 - 0.05 * low * abs(x))
            a, d = math.atan2(y, x), math.hypot(x / 0.49, y / 0.36)
            edge = 1.0 + sum(k * math.sin(n * a + p) for p, k, n in lobes)
            top = 0.10 + 0.20 * math.exp(-(d * 0.9) ** 2 * 2.2)
            pool.data[i].co = (math.cos(a) * min(1.25, d) * 0.80 * edge, math.sin(a) * min(1.25, d) * 0.62 * edge, -0.60 + h * top)
        self.stick = fuzz(o, 5200, 0.050)
        self.keys = slump, pool
        self.gface = Face(self.gary, bead, thread, cheek, dark, 1.0)
        self.garms = [(Tube(3, 0.055, m, self.gary), fuzz(ball((0, 0, 0), 0.085, m, self.gary), 160, 0.05)) for _ in (0, 1)]

    def toast(self, bead, thread, cheek, dark):
        crust, crumb = wool('crust', (0.36, 0.145, 0.04)), wool('crumb', (0.90, 0.68, 0.40))
        self.bread = empty('toast', None, (1.12, 0.35, 0.36))
        def slab(w, h, d, y, m):
            a = box((0, y, h * 0.40), (w, d, h * 0.80), m, 0.10, self.bread)
            parts = [a] + [ball((s * w * 0.27, y, h * 0.80), (w * 0.31, d / 2, h * 0.22), m, self.bread) for s in (-1, 1)]
            bpy.ops.object.select_all(action='DESELECT')
            for p in parts:
                p.select_set(True)
                bpy.context.view_layer.objects.active = p
                for q in list(p.modifiers):
                    bpy.ops.object.modifier_apply(modifier=q.name)
                bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            bpy.context.view_layer.objects.active = a
            bpy.ops.object.join()
            return lump(a, 0.05, 0.03)
        fuzz(slab(1.36, 1.72, 0.36, 0, crust), 4200, 0.075)
        fuzz(slab(1.12, 1.50, 0.16, -0.16, crumb), 3000, 0.055).location.z += 0.10
        edge = [(-0.50, -0.262, 0.16), (-0.50, -0.262, 1.20), (-0.36, -0.262, 1.52), (0, -0.262, 1.40), (0.36, -0.262, 1.52), (0.50, -0.262, 1.20), (0.50, -0.262, 0.16), (-0.50, -0.262, 0.16)]
        stitches(edge, thread, self.bread, 0.14, 0.018)
        self.tface = Face(self.bread, bead, thread, cheek, dark, 1.05)
        self.tarms = [(Tube(3, 0.055, crust, self.bread), fuzz(ball((0, 0, 0), 0.095, crust, self.bread), 160, 0.05)) for _ in (0, 1)]

    def pan(self, thread):
        iron, ring = wool('pan', (0.045, 0.05, 0.07)), wool('hob', (0.16, 0.16, 0.18))
        p = lathe([(0.0, 0.50), (1.05, 0.50), (1.26, 0.60), (1.36, 0.86), (1.45, 0.86), (1.40, 0.56), (1.18, 0.40), (0.0, 0.40)], iron)
        p.location = (-0.28, -0.55, 0)
        fuzz(p, 5200, 0.055)
        h = lump(box((-2.35, -0.95, 0.76), (1.9, 0.30, 0.16), iron, 0.07), 0.05, 0.02)
        h.rotation_euler = (0, -0.06, 0.18)
        fuzz(h, 900, 0.055)
        fuzz(lathe([(0.0, 0.0), (1.0, 0.0), (1.06, 0.10), (0.9, 0.16), (0.0, 0.16)], ring, None, (-0.28, -0.55, 0)), 900, 0.05)
        self.flames = []
        hot, core = wool('flame', (0.95, 0.20, 0.03)), wool('flame core', (1.0, 0.62, 0.10))
        for i in range(9):
            a = -math.pi + (i + 0.5) * math.pi / 9
            g = empty('flame', None, (-0.28 + 0.98 * math.cos(a), -0.55 + 0.98 * math.sin(a), 0.10))
            for m, w, tall, y in ((hot, 0.115, 0.25, 0), (core, 0.06, 0.14, -0.10)):
                f = ball((0, y, tall * 0.8), (w, 0.07, tall), m, g)
                for v in f.data.vertices:  # a drop, not an egg
                    v.co.x *= 1 - 0.75 * clamp(v.co.z)
                fuzz(f, 200, 0.04)
            self.flames.append(g)

    def room(self, thread):
        top, wall = wool('counter', (0.70, 0.66, 0.58), 0.5), wool('wall', (0.045, 0.19, 0.20), 0.4)
        fuzz(box((0, -2.5, -0.15), (12, 9, 0.30), top, 0.05), 9000, 0.06)
        fuzz(box((0, 2.0, 3), (12, 0.3, 8), wall, 0.05), 7000, 0.07)
        for z in (0.55, 5.6):
            stitches([(-5, 1.83, z), (5, 1.83, z)], thread, None, 0.34, 0.035)
        # Morning, sewn on
        sky, sun, frame = wool('sky', (0.40, 0.66, 0.74)), wool('sun', (0.96, 0.50, 0.10)), wool('frame', (0.88, 0.80, 0.66))
        fuzz(box((-0.75, 1.80, 3.55), (2.3, 0.10, 2.0), frame, 0.05), 2600, 0.06)
        fuzz(box((-0.75, 1.74, 3.55), (1.96, 0.10, 1.66), sky, 0.04), 1800, 0.05)
        fuzz(ball((-0.45, 1.68, 3.65), (0.40, 0.06, 0.40), sun), 700, 0.06)
        for x, z, w in ((-1.15, 3.20, 0.42), (-0.86, 3.12, 0.34), (-0.95, 3.32, 0.28)):
            fuzz(ball((x, 1.63, z), (w, 0.07, w * 0.42), wool('cloud', (0.93, 0.91, 0.86))), 500, 0.07)
        box((-0.75, 1.66, 3.55), (0.09, 0.08, 1.7), frame, 0.02), box((-0.75, 1.66, 3.55), (2.0, 0.08, 0.09), frame, 0.02)
        stitches([(-1.82, 1.73, 2.63), (0.32, 1.73, 2.63), (0.32, 1.73, 4.47), (-1.82, 1.73, 4.47), (-1.82, 1.73, 2.63)], wool('red thread', (0.75, 0.12, 0.10)), None, 0.18, 0.02)

    # ── Acting ──
    def pose(self, t):
        """Everything is a function of the moment, so any picture can be drawn alone."""
        r = random.Random(int(round(t * FPS)))
        for f in self.flames:
            f.scale = (r.uniform(0.85, 1.1), 1, r.uniform(0.7, 1.25))
            f.rotation_euler = (0, r.uniform(-0.16, 0.16), 0)
        self.glow.data.energy = r.uniform(10, 17)
        gone = MELT['at'] + MELT['dur']
        # He slumps while he is saying how good it feels, and the rest goes while Toast shouts
        slump = track(t, (0, 0.0), (STOVE['at'], 0.10), (CALM['at'], 0.28), (CALM['at'] + CALM['dur'], 0.95), (gone, 0.7))
        pool = track(t, (MELT['at'] - 0.05, 0.0), (gone + 0.25, 1.0))
        a, b = self.keys
        a.value, b.value = slump * (1 - pool), pool
        self.stick.data.update_tag()
        wob = 0.05 * settle(t, STOVE['at'], speed=20, damp=6)
        self.gary.scale = (1 - wob * 0.5, 1 - wob * 0.5, 1 + wob + 0.012 * math.sin(t * 5))
        z = 0.80 * (1 - pool) * lerp(1, 0.70, slump) + 0.255 * pool
        y = lerp(-0.375 - 0.10 * slump * (1 - pool), -0.40, pool)
        f = self.gface
        f.g.location = (0.10 * slump * (1 - pool), y, z)
        f.g.rotation_euler = (lerp(0.03, -0.92, pool), 0.12 * slump * (1 - pool) + 0.05 * math.sin(t * 3) * pool, lerp(0.16, 0, slump))
        f.g.scale = (1 + 0.14 * pool,) * 3
        relaxed = clamp(slump * 1.4 - 0.15)
        wink = abs(t - 0.62) < 0.07
        f.set(say(t, 'butter'), smile=lerp(0.15, 1.5, max(relaxed, pool)), shut=1 if wink or relaxed > 0.55 or pool > 0.5 else 0, brow=lerp(lerp(0.4, 1.0, relaxed), -0.6, pool), angry=-0.5)
        for (arm, hand), s in zip(self.garms, (-1, 1)):
            fan = (0.62 + 0.03 * math.sin(t * 26), -0.36, 0.98 + 0.13 * math.sin(t * 26))  # with a hand, because it is hot
            rest = (s * 0.72, -0.22, 0.50)
            early = clamp(1 - slump * 2.4) if s > 0 else 0
            behind = (s * lerp(0.74, 1.02, pool), lerp(-0.15, -0.10, pool), lerp(0.62, 0.16, max(pool, slump * 0.7)))
            to = [lerp(lerp(u, v, early), w, max(pool, clamp(slump * 1.2))) for u, v, w in zip(rest, fan, behind)]
            root = (s * lerp(0.47, 0.70, pool), -0.05, lerp(0.62, 0.13, max(pool, slump * 0.55)))
            arm.set([root, [(u + v) / 2 + (0.06 * s if k == 0 else 0) for k, (u, v) in enumerate(zip(root, to))], to])
            hand.location = to
        # Toast
        shock = track(t, (MELT['at'] - 0.10, 0.0), (MELT['at'] + 0.10, 1.0, 'back'), (WORTH['at'] - 0.25, 1.0), (WORTH['at'] + 0.1, 0.15))
        lean = track(t, (STOVE['at'] - 0.12, 0.0), (STOVE['at'] + 0.12, 1.0, 'back'), (CALM['at'], 0.8), (CALM['at'] + 0.3, 0.45))
        hop = 0.10 * abs(math.sin((t - MELT['at']) * 13)) * (1 if MELT['at'] < t < gone else 0)
        self.bread.location = (1.36 - 0.06 * lean, 0.30 - 0.12 * shock, 0.02 + hop)
        self.bread.rotation_euler = (0.05 * lean + 0.14 * shock, -0.07 * lean, -0.34 - 0.10 * lean)
        self.bread.scale = (1.22 * (1 - 0.03 * shock), 1.22, 1.22 * (1 + 0.06 * shock - 0.05 * settle(t, MELT['at'], speed=22, damp=6)))
        f = self.tface
        f.g.location = (0, -0.275, 1.02)
        after = t > gone + 0.05
        f.set(say(t, 'toast') * (1 + 0.5 * shock), smile=-1.0 if t > STOVE['at'] - 0.2 else 0.2, shut=1 if abs(t - (CALM['at'] + 0.35)) < 0.07 or abs(t - (WORTH['at'] + 0.35)) < 0.07 else 0, brow=lerp(0.1, 1.5, shock), angry=-0.9 * shock if not after else -1.1, wide=1 + 0.30 * shock)
        for (arm, hand), s in zip(self.tarms, (-1, 1)):
            up = (s * 0.84, -0.30, 1.62 + 0.10 * math.sin(t * 40 + s))
            down = (s * 0.80, -0.22, 0.52)
            point = (-0.92, -0.42, 0.72 + 0.05 * math.sin(t * 9)) if s < 0 else down
            to = [lerp(lerp(u, v, lean if t < CALM['at'] else 0.0), w, clamp(shock)) for u, v, w in zip(down, point, up)]
            root = (s * 0.62, -0.05, 0.78)
            arm.set([root, [(u + v) / 2 + (0.10 * s if k == 0 else 0) for k, (u, v) in enumerate(zip(root, to))], to])
            hand.location = to


# ── Shots: two friends, his face, the shout, the puddle ───────────────────
CUT_CALM, CUT_MELT, CUT_END = CALM['at'] - 0.10, MELT['at'] - 0.10, WORTH['at'] - 0.30


def shot_two(s, t):
    s.pose(t)
    return (0.28, -8.0 + 0.35 * smooth(t, 0, CUT_CALM), 2.55), (0.28, 0, 1.42), 45, 3.0, 7.2


def shot_calm(s, t):
    g = CUT_CALM + t
    s.pose(g)
    return (-0.55, -5.2 + 0.25 * smooth(g, CUT_CALM, CUT_MELT), 1.95), (-0.10, -0.5, 1.12), 45, 2.4, 4.2


def shot_melt(s, t):
    g = CUT_MELT + t
    s.pose(g)
    k = smooth(g, MELT['at'], MELT['at'] + 0.4)
    return (0.55, lerp(-7.0, -6.5, k), 2.2), (0.45, 0, 1.30), 44, 3.0, 6.2


def shot_end(s, t):
    g = CUT_END + t
    s.pose(g)
    return (-0.10, -5.0, 2.95), (0.05, -0.35, 0.98), 42, 2.6, 4.6


SHOTS = [('two', 0.0, CUT_CALM, shot_two), ('calm', CUT_CALM, CUT_MELT, shot_calm), ('melt', CUT_MELT, CUT_END, shot_melt), ('end', CUT_END, END, shot_end)]
