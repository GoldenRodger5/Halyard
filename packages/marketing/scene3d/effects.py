#!/usr/bin/env python3
"""Can each sound effect of a drawn film be heard?  .venv/bin/python effects.py toon_garlic

One line an effect: when it is loudest, how loud against the voices (aim for -7 to 0), and UNDER when somebody is talking over it.
"""
import importlib
import sys
import types

import numpy as np

for m in ('bpy', 'mathutils'):  # the drawn films never use Blender, but share a module that names it
    sys.modules.setdefault(m, types.SimpleNamespace(Vector=None, Euler=None, Matrix=None))
from foley import HERE, SR, load  # noqa: E402

VOICE = 0.115  # how loud the voices are in the mix
STEP = SR // 20


class Listen:
    def __init__(self, talk):
        self.talk = talk

    def music(self, *a, **k):
        pass

    def at(self, t, name, db=0.0, pan=0.0, skip=0.0, until=None):
        x = load(f'{HERE}/fx/{name}.wav')[:, 0]
        x = (x / abs(x).max() * 0.5 * 10 ** (db / 20))[int(skip * SR):]
        x = x[:int((until - t) * SR)] if until else x
        loud = np.array([np.sqrt((x[i:i + STEP] ** 2).mean()) for i in range(0, max(1, len(x) - STEP), STEP)])
        parts = [i for i, v in enumerate(loud) if v > 0.3 * loud.max()]
        under = sum(any(a <= t + i / 20 < b for a, b in self.talk) for i in parts) / max(1, len(parts))
        print(f'{t + loud.argmax() / 20:6.1f} s  {name:<16} {20 * np.log10(loud.max() / VOICE):+4.0f} dB', f'  UNDER a voice {under:.0%}' if under > 0.1 else '')


for name in sys.argv[1:]:
    film = importlib.import_module(name)
    print(name)
    film.cues(Listen([(t, t + len(m) / 24) for t, _, m in film.say.lines]))
