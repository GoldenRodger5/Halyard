"""Fruit that comes back in more than one film."""
import math

from kit import ball, empty, lathe, lerp, mat, show, smooth, tube
from cast import Egg


def pear(z):
    u = (z + 1) / 2
    r = 0.80 * math.sqrt(max(0.0, 1 - ((z + 0.18) / 0.82) ** 2)) if z < -0.18 else lerp(0.80, 0.47, smooth(z, -0.18, 0.80))
    return r * (math.sqrt(max(0.0, 1 - ((z - 0.62) / 0.38) ** 2)) if z > 0.62 else 1) if u >= 0 else 0


GREEN, RIPE = (0.17, 0.36, 0.06), (0.085, 0.055, 0.050)


class Avocado(Egg):
    radius = staticmethod(pear)

    def _shell(self, shell):
        self.peel = shell
        lathe([(0, -1)] + [(pear(-1 + 2 * k / 70), -1 + 2 * k / 70) for k in range(1, 70)] + [(0, 1)], shell, self.mid, seg=90)
        ball((0, 0, 1.0), (0.10, 0.10, 0.07), mat('stem', (0, 0, 0)), self.mid, 14)

    def __init__(self, name, shell, **more):
        super().__init__(name, shell, **more)
        self.years = empty('years', self.mid)
        hair = mat('tache', (0.62, 0.60, 0.57), 0.75, bump=(40, 0.4))
        for s in (-1, 1):
            tube([self.skin(s * 0.01, -0.16, 0.035), self.skin(s * 0.13, -0.155, 0.055), self.skin(s * 0.26, -0.21, 0.03)], 0.075, hair, self.years, [1.0, 1.1, 0.35])
        red = mat('tie', (0.55, 0.03, 0.05), 0.6, sheen=0.4)
        for z, w, h in ((-0.50, 0.08, 0.06), (-0.72, 0.10, 0.17)):
            o = ball(self.skin(0, z, 0.02), (w, 0.03, h), red, self.years, 20)
            o.rotation_euler = (-0.2, 0, 0)

    def ripe(self, u, tache=False):
        self.peel.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = tuple(lerp(a, b, u) for a, b in zip(GREEN, RIPE)) + (1,)
        show(self.years, tache and not self.hidden)
