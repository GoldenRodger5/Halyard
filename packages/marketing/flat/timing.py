"""When every word is said, worked out from the recordings.

    python timing.py broken_letters_paper VOICE_DIR [--tail 0.9]

Reads <film>.lines.json: `show` is the caption when it is spelled differently from
what is said, `gap` the silence before the line. Writes <film>.timing.js, which the
page loads, and VOICE_DIR/voice.wav, every line in place at its own loudness.
"""
import argparse
import json
import os

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
RATE = 48000


def runs(on):
    edge = np.diff(np.r_[False, on, False].astype(int))
    return list(zip(np.flatnonzero(edge == 1), np.flatnonzero(edge == -1)))


a = argparse.ArgumentParser()
a.add_argument('film')
a.add_argument('voices')
a.add_argument('--tail', type=float, default=0.9)
o = a.parse_args()
lines = json.load(open(os.path.join(HERE, o.film + '.lines.json')))
at, out, takes = 0.0, [], []
for i, n in enumerate(lines):
    x, sr = sf.read(os.path.join(o.voices, f'{i:02d}.wav'))
    assert sr == RATE, sr
    at += n.get('gap', 0.1)
    step = RATE // 24
    e = np.array([np.sqrt((x[k:k + step] ** 2).mean()) for k in range(0, len(x), step)])
    mouth = np.clip(e / (np.percentile(e, 92) + 1e-9), 0, 1)
    # Words share out the time that is not silence, by length. A pause inside a line stays a pause.
    loud = np.repeat(mouth > 0.10, step)[:len(x)]
    spoken = np.cumsum(loud) / max(1, loud.sum())
    text = n.get('show', n['say']).split()
    size = np.array([len(w.strip('.,?!')) + 1.5 for w in text])
    starts = np.r_[0, np.cumsum(size)[:-1]] / size.sum()
    words = [dict(text=w, at=round(at + float(np.searchsorted(spoken, s + 0.004)) / RATE, 3)) for w, s in zip(text, starts)]
    # After a real silence the next word starts where the sound does
    quiet = [(k, m) for k, m in runs(~loud) if (m - k) / RATE > 0.16 and k > 0 and m < len(x)]
    for k, m in quiet:
        j = min(range(len(words)), key=lambda j: abs(words[j]['at'] - at - m / RATE))
        if j:
            words[j]['at'] = round(at + m / RATE, 3)
    out.append(dict(at=round(at, 3), dur=round(len(x) / RATE, 3), who=n['who'].split('_')[0], words=words, mouth=[round(float(v), 2) for v in mouth]))
    takes.append((at, x * 0.115 * 10 ** (n.get('db', 0) / 20) / (np.sqrt((x[np.abs(x) > 0.02] ** 2).mean()) + 1e-9)))
    at += len(x) / RATE
end = round(at + o.tail, 3)
mix = np.zeros(int(end * RATE))
for t, x in takes:
    k = int(t * RATE)
    mix[k:k + len(x)] += x[:len(mix) - k]
sf.write(os.path.join(o.voices, 'voice.wav'), mix, RATE, subtype='FLOAT')
with open(os.path.join(HERE, o.film + '.timing.js'), 'w') as f:
    f.write('window.TIMING = ' + json.dumps(dict(end=end, lines=out)) + ';\n')
print(o.film, end, 'seconds,', round(60 * sum(len(l['words']) for l in out) / end), 'words a minute')
