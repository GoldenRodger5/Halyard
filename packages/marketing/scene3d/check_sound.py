"""Do two shows sound alike? Listens to the music itself, not to what the card says about it.

    python check_sound.py SHOW music.wav          compare with every other show
    python check_sound.py SHOW music.wav --keep   and remember it as this show's sound

`music.wav` is the music and effects without the voice: flat/score.py and
`sound.py --music` write one. A fingerprint is how much there is in each band of
hearing, how it changes, how often something is struck, how fast it dies away
and how much of it is a steady note. Kept in sounds.json.

Its limit: it hears instruments and habits, not tunes. Two good tunes on the
same marimba are the same sound here, which is the point.
"""
import argparse
import json
import os
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
STORE = os.path.join(HERE, 'sounds.json')
SR, N, HOP = 24000, 1024, 256
ALIKE = 0.55  # Pip films score 0.60 to 0.90 against each other, films with different bands 0.02 to 0.45


def fingerprint(x, sr):
    x = x.mean(1) if x.ndim > 1 else x
    x = np.interp(np.arange(0, len(x), sr / SR), np.arange(len(x)), x)
    x = np.r_[x, np.zeros(N)]
    frames = np.lib.stride_tricks.sliding_window_view(x, N)[::HOP] * np.hanning(N)
    p = np.abs(np.fft.rfft(frames)) ** 2
    f = np.fft.rfftfreq(N, 1 / SR)
    edges = 700 * (10 ** (np.linspace(2595 * np.log10(1 + 60 / 700), 2595 * np.log10(1 + 10000 / 700), 21) / 2595) - 1)
    bands = np.stack([p[:, (f >= lo) & (f < max(hi, lo + SR / N))].sum(1) for lo, hi in zip(edges, edges[1:])], 1)
    loud = bands.sum(1)
    on = loud > loud.max() * 1e-4
    db = 10 * np.log10(bands[on] / loud.max() + 1e-7)
    env = 10 * np.log10(loud[on] / loud.max() + 1e-7)
    rise = np.maximum(0, np.diff(db, axis=0)).mean(1)
    struck = np.flatnonzero((rise[1:-1] > rise[:-2]) & (rise[1:-1] >= rise[2:]) & (rise[1:-1] > 2.5))
    fall = -np.diff(env)
    q = p[on][:, 2:] + 1e-12
    flat = np.exp(np.log(q).mean(1)) / q.mean(1)
    colour = db.mean(0) - db.mean()
    return dict(colour=[round(float(v), 2) for v in colour], motion=[round(float(v), 2) for v in db.std(0)],
                habits=[round(float(v), 3) for v in (len(struck) / (on.sum() * HOP / SR), np.median(fall[fall > 0]) if (fall > 0).any() else 0, np.log10(np.median(flat) + 1e-6), np.percentile(env, 90) - np.percentile(env, 20))])


def alike(a, b):
    """1 is the same recording. Each part is a distance measured in what people would call a clear difference."""
    colour = np.sqrt(np.mean((np.array(a['colour']) - b['colour']) ** 2)) / 7.0
    motion = np.sqrt(np.mean((np.array(a['motion']) - b['motion']) ** 2)) / 5.0
    habits = np.sqrt(np.mean(((np.array(a['habits']) - b['habits']) / (3.0, 0.5, 0.8, 10.0)) ** 2))
    return float(np.exp(-(colour ** 2 + 0.5 * motion ** 2 + 0.5 * habits ** 2) / 1.0))


def known():
    return json.load(open(STORE)) if os.path.exists(STORE) else {}


def against(show, print_):
    return sorted(((alike(print_, v), k) for k, v in known().items() if k.split('/')[0] != show.split('/')[0]), reverse=True)


if __name__ == '__main__':
    a = argparse.ArgumentParser()
    a.add_argument('show', help='show, or show/film')
    a.add_argument('music')
    a.add_argument('--keep', action='store_true')
    o = a.parse_args()
    mine = fingerprint(*sf.read(o.music))
    near = against(o.show, mine)
    for s, k in near[:6]:
        print(f'{"FAIL" if s > ALIKE else "pass"}  {s:.2f} like {k}')
    if o.keep:
        json.dump({**known(), o.show: mine}, open(STORE, 'w'), indent=None, separators=(',', ':'))
    sys.exit(bool(near and near[0][0] > ALIKE))
