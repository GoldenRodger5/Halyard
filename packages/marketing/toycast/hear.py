"""When each word is really said, for captions that land with the voice.

    ../scene3d/.venv-acting/bin/python hear.py VOICE_DIR        writes VOICE_DIR/heard.json, which sound.py reads
"""
import glob
import json
import os
import sys

from faster_whisper import WhisperModel

d = sys.argv[1]
m = WhisperModel('base.en', device='cpu', compute_type='int8')
heard = {}
for f in sorted(glob.glob(os.path.join(d, '[0-9][0-9].wav'))):
    parts, _ = m.transcribe(f, word_timestamps=True)
    heard[os.path.basename(f)[:2]] = [[w.word.strip(), round(float(w.start), 3)] for p in parts for w in p.words]
json.dump(heard, open(os.path.join(d, 'heard.json'), 'w'))
print(len(heard), 'lines heard')
