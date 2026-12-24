"""Inside the fridge, and inside the freezer under it."""
import math
import random

from kit import ball, box, empty, lathe, mat, show
from episode_01 import Stage as First

COLD = 40.0


class ColdStage(First):
    def __init__(self):
        super().__init__()
        self._cold()

    def _cold(self):
        g = self.cold = empty('cold', None, (COLD, 0, 0))
        white = mat('fridge wall', (0.62, 0.74, 0.80), 0.35, coat=0.3)
        box((0, 2.2, 3), (12, 0.2, 9), white, 0.05, g)
        for x in (-3.6, 3.6):
            box((x, 0, 3), (0.2, 6, 9), white, 0.05, g)
        box((0, -0.6, -0.12), (12, 6, 0.24), mat('fridge shelf', (0.55, 0.74, 0.80), 0.08, coat=1), 0.05, g)
        box((0, 0.9, 3.9), (7.0, 2.4, 0.10), mat('fridge shelf', (0, 0, 0)), 0.03, g)
        for z in (0.9, 1.6, 2.3):
            box((0, 2.08, z), (7, 0.04, 0.05), mat('fridge rib', (0.45, 0.58, 0.66), 0.4), 0.01, g)
        # Company
        lathe([(0, 0), (0.55, 0), (0.58, 0.05), (0.58, 1.5), (0.42, 1.8), (0.42, 1.95)], mat('pickle jar', (0.24, 0.40, 0.10), 0.10, coat=1, sss=0.2), g, (-2.1, 1.35, 0))
        lathe([(0, 2.16), (0.45, 2.16), (0.47, 2.12), (0.47, 1.90), (0, 1.90)], mat('jar lid', (0.80, 0.62, 0.20), 0.3, metal=1), g, (-2.1, 1.35, 0))
        lathe([(0, 0), (0.42, 0), (0.45, 0.06), (0.45, 1.7), (0.20, 2.3), (0.17, 2.7), (0, 2.7)], mat('ketchup', (0.62, 0.03, 0.02), 0.18, coat=1), g, (2.15, 1.40, 0))
        box((0.75, 1.5, 0.35), (1.5, 0.8, 0.7), mat('butter box', (0.90, 0.72, 0.22), 0.6), 0.05, g)
        self.frost = empty('freezer frost', g)
        rnd, ice = random.Random(9), mat('frost', (0.88, 0.95, 1.0), 0.55, sss=0.3, bump=(22, 0.6))
        for i in range(260):  # thick along the edges, thin in the middle, the way it creeps in
            edge = rnd.random() ** 2.2
            if i % 3 == 0:
                x, z = rnd.uniform(-3.5, 3.5), 3.8 - 1.3 * edge
            elif i % 3 == 1:
                x, z = rnd.choice((-1, 1)) * (3.5 - 1.6 * edge), rnd.uniform(0, 3.8)
            else:
                x, z = rnd.uniform(-3.5, 3.5), 0.45 * edge
            k = 1.15 - 0.8 * edge
            ball((x, 2.1, z), (rnd.uniform(0.10, 0.24) * k, 0.10 * k, rnd.uniform(0.08, 0.20) * k), ice, self.frost, 10)
        for i in range(16):
            lathe([(0.10, 0), (0.06, -0.35), (0, -0.55 - 0.5 * rnd.random())], ice, self.frost, (-3.3 + 0.44 * i, -0.2, 3.88), 10)
        self.air = [ball((0, 0, -9), 1, mat('snow', (0.95, 0.98, 1.0), 0.8, emit=0.3), g, 8) for _ in range(40)]

    def only(self, *things):
        super().only(*things)
        show(self.cold, self.cold in things)
        for o in self.air:
            o.location.z = -9
        if self.cold in things:
            show(self.frost, False)

    def chill(self, t, freezer=False):
        """Light from the fridge's own lamp, or the bluer one below it."""
        self.k.light('day', to='night', u=0.45 if freezer else 0.16, centre=(COLD, 0), key=(-4.5, -5.0, 6.0))
        self.k.moon.hide_render = True
        self.k.fill.data.energy *= 1.7
        self.k.beam_in.data.energy = 0
        show(self.frost, freezer)
        for i, o in enumerate(self.air):
            k = (i * 0.618 + t * (0.05 + 0.03 * (i % 3))) % 1
            o.location = (-3 + 6 * ((i * 0.37 + 0.02 * math.sin(t + i)) % 1), -2.5 + 3.5 * ((i * 0.71) % 1), 4.2 * (1 - k))
            o.scale = ((0.022 if freezer else 0.012) * (1 + i % 2),) * 3
