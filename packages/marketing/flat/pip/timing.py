"""When everything is said, for a drawn film. The words, gaps and beats live in the scene3d episode.

    python timing.py star_01 VOICE_DIR OUT.json
"""
import importlib
import json
import os
import sys
import types

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'scene3d'))
for m in ('bpy', 'mathutils'):  # times only, nothing is modelled
    sys.modules.setdefault(m, types.SimpleNamespace(Vector=None, Euler=None, Matrix=None))
from finish import chunks  # noqa: E402

name, voices, out = sys.argv[1:4]
ep = importlib.import_module(name)
json.dump({
    'lines': [{'at': round(at, 3), 'who': who, 'm': m} for at, who, m in ep.say.lines],
    'caps': chunks(ep, voices), 'notes': ep.NOTES, 'end': ep.END,
    'shots': {s[0]: s[1] for s in ep.SHOTS}, 'old': ep.cut.old, 'new': ep.cut.new,
}, open(out, 'w'))
print(round(ep.END, 2), 'seconds')
