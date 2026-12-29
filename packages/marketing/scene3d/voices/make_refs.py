"""Ten worked-up seconds of each character, for `perform.py` to act from.

    python voices/make_refs.py KOKORO.onnx VOICES.bin [who ...]

cast.json names a Kokoro voice and a pitch for each. A lively sample matters:
Chatterbox copies the mood of the sample as well as the voice. Someone who is
never worked up gets "tired" as a third entry, and a pitch of 1.0: a shifted
sample of an angry man, asked to be weary, sounds wrong to everybody. "smooth"
is for the ones who lean in, "story" for a narrator telling a friend what happened.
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
TIRED = ["{range 1.1, pace 0.9}I was there. [0.4] You weren't there. You don't know what it's like, when the water starts to move.",
         "{range 1.1, pace 0.9}It gets quiet. [0.3] And you think, well, that's it. That's the end of me.",
         "{range 1.1, pace 0.9}And then somebody turns the light on, and they ask you how you slept."]
SMOOTH = ["{range 1.3, pace 0.92}You're leaving. [0.3] *Already*? No, no. That's fine. I'm not upset.",
          "{range 1.3, pace 0.92}I never asked you to *stay*. I only said, it smells like me in here now.",
          "{range 1.3, pace 0.95}Look at me. [0.3] You *missed* me. Of course you did. Everybody does."]
STORY = ["{range 1.45, pace 1.1}So I'm standing in the kitchen, right? [0.2] And he looks at me, and he goes, [0.2] oh, I thought you *knew*.",
         "{range 1.45, pace 1.1}And I'm like, [0.2] knew *what*? [0.3] And nobody says anything. [0.3] Nobody.",
         "{range 1.35, pace 1.05}Anyway. [0.3] That was *Tuesday*. By Friday, the whole building had heard about it."]
MOOD = {'story': (1.0, STORY), 'tired': (0.95, TIRED), 'smooth': (0.98, SMOOTH)}

model, bank, *names = sys.argv[1:]
cast = json.load(open(os.path.join(HERE, 'cast.json')))
names = names or [n for n in cast if not os.path.exists(os.path.join(HERE, n + '.wav'))]
with tempfile.TemporaryDirectory() as d:
    script = os.path.join(d, 'lines.json')
    json.dump([[s, pace, *cast[n][:2]] for n in names for pace, script in [MOOD.get(cast[n][-1], (1.05, SAY))] for s in script], open(script, 'w'))
    subprocess.run([sys.executable, os.path.join(HERE, '..', 'voice.py'), script, d, '--model', model, '--voices', bank], check=True)
    for i, n in enumerate(names):
        x = np.concatenate([np.r_[sf.read(os.path.join(d, f'{3 * i + j:02d}.wav'))[0], np.zeros(6000)] for j in range(3)])
        sf.write(os.path.join(HERE, n + '.wav'), x[::2], 24000)
        print(n, len(x) / 48000)
