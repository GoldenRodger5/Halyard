"""One bulb over the counter: interrogations, crime scenes, anything after midnight."""
import math

import bpy

from kit import empty, lathe, mat, show, tube
from episode_01 import Stage as First

X = -1.6


class LampStage(First):
    def __init__(self):
        super().__init__()
        g = self.lamp = empty('lamp', None, (X, -0.1, 4.75))
        tin = mat('lamp tin', (0.10, 0.16, 0.13), 0.35, coat=0.6)
        shade = lathe([(0.16, 0.0), (0.22, -0.10), (0.30, -0.28), (1.0, -0.92), (1.04, -0.92), (0.34, -0.24), (0.2, 0.04), (0, 0.06)], tin, g)
        shade.data.materials.append(tin)
        lathe([(0, -0.60), (0.20, -0.52), (0.23, -0.36), (0, -0.22)], mat('bulb', (1.0, 0.82, 0.50), 0.4, emit=14), g)
        tube([(0, 0, 0), (0, 0, 5)], 0.03, mat('flex', (0.02, 0.02, 0.02), 0.6), g)
        data = bpy.data.lights.new('beam', 'SPOT')
        data.spot_size, data.spot_blend, data.shadow_soft_size, data.color = 1.75, 0.35, 0.16, (1.0, 0.80, 0.52)
        self.beam = bpy.data.objects.new('beam', data)
        bpy.context.scene.collection.objects.link(self.beam)
        self.beam.parent, self.beam.location = g, (0, 0, -0.65)

    def only(self, *things):
        super().only(*things)
        show(self.lamp, True)
        self.room()

    def room(self, lamp=1.0, swing=0.0, dark=1.0):
        """Everything off but the one bulb. `dark` 0 puts the kitchen lights back."""
        show(self.lamp, dark > 0.5)
        self.k.light('day', to='night', u=dark, centre=(X, 0))
        self.k.moon.hide_render = True
        if dark > 0.5:
            self.k.key.data.energy *= 0.16
            self.k.fill.data.energy *= 0.5
            self.k.bg.inputs[1].default_value *= 0.5
        self.beam.data.energy = 1150 * lamp
        self.lamp.rotation_euler = (0, swing, 0)
        mat('bulb', None).node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 14 * lamp + 0.05


def sway(t):
    return 0.05 * math.sin(t * 1.9)
