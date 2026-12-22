"""Ten worked-up seconds of each character, for `perform.py` to act from.

    python voices/make_refs.py KOKORO.onnx VOICES.bin [who ...]

cast.json names a Kokoro voice and a pitch for each. A lively sample matters:
Chatterbox copies the mood of the sample as well as the voice.
"""
import json
import os
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
SAY = ["{range 1.5}Oh, no. No, no, *no*. That is *not* what I said, and you *know* it!",
       "{range 1.5, pace 1.15}Wait. [0.2] {range 1.5, pace 1.15}You're telling me he was in there the *whole time*? And nobody *said* anything?",
       "{range 1.5}Okay. Fine. I'll do it *myself*. How hard can it *be*?"]

model, bank, *names = sys.argv[1:]
cast = json.load(open(os.path.join(HERE, 'cast.json')))
names = names or [n for n in cast if not os.path.exists(os.path.join(HERE, n + '.wav'))]
with tempfile.TemporaryDirectory() as d:
    script = os.path.join(d, 'lines.json')
    json.dump([[s, 1.05, *cast[n]] for n in names for s in SAY], open(script, 'w'))
    subprocess.run([sys.executable, os.path.join(HERE, '..', 'voice.py'), script, d, '--model', model, '--voices', bank], check=True)
    for i, n in enumerate(names):
        x = np.concatenate([np.r_[sf.read(os.path.join(d, f'{3 * i + j:02d}.wav'))[0], np.zeros(6000)] for j in range(3)])
        sf.write(os.path.join(HERE, n + '.wav'), x[::2], 24000)
        print(n, len(x) / 48000)
