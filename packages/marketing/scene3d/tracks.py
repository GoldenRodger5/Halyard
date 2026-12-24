"""Finished music we are allowed to use, laid under a voice.

    python tracks.py                                   what is on the shelf
    python tracks.py get                               download it all (about 60 MB) and check every file
    python tracks.py bed TRACK VOICE.wav OUT.wav       cut to the voice, quiet while somebody talks
        --start 42      begin 42 seconds in (default: the first strong beat after the intro)
        --tail 1.5      keep playing this long after the last word
        --under 15      how far below the voice the music sits, in dB

The shelf is music/shelf.json. Every track on it had its licence read on the
artist's own page, and allows adverts and app films with no credit. Nothing goes
on a film that is not on the shelf. In a NAME.score.py the same thing is
`s.song('sunglasses')`, and the show card gets `"track": "sunglasses"`.
"""
import argparse
import hashlib
import json
import os
import subprocess
import sys
import urllib.request

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
HOME = os.path.join(os.environ.get('HALYARD_MODELS') or os.path.expanduser('~/.halyard-models'), 'music')
SR = 48000
SHELF = {t['id']: t for t in json.load(open(os.path.join(HERE, 'music', 'shelf.json')))['tracks']}
rms = lambda x: float(np.sqrt((np.asarray(x) ** 2).mean()) + 1e-9)  # noqa: E731


def pick(name):
    if name not in SHELF:
        raise SystemExit(f'"{name}" is not on the shelf, so nobody has read its licence. On it: {", ".join(SHELF)}')
    return SHELF[name]


def get(name):
    """The file, downloaded once and the same one the licence was read for."""
    track, path = pick(name), os.path.join(HOME, name + '.mp3')
    good = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest() == track['sha256']  # noqa: E731
    if not (os.path.exists(path) and good(path)):
        os.makedirs(HOME, exist_ok=True)
        urllib.request.urlretrieve(track['download'], path + '.part')
        if not good(path + '.part'):
            raise SystemExit(f'{name} is not the file that was on the shelf. Read {track["page"]} again')
        os.replace(path + '.part', path)
    return path


def load(name):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', get(name), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)


def loudness(x, step):
    n = len(x) // step
    return np.sqrt((x[: n * step].reshape(n, step, -1) ** 2).mean((1, 2)))


def entry(x, length, bpm):
    """Where to come in: a strong hit, once the track has got going, with enough left to play."""
    step = SR // 100
    e = loudness(x, step)
    slow = np.convolve(e, np.ones(400) / 400, 'same')
    jump = np.maximum(0, e[8:] - e[:-8])
    last = max(1, int(min(len(jump), (len(x) / SR - length - 1) * 100)))
    first = min(int(4 * 60 / bpm * 100), last - 1)
    score = jump[first:last] * (slow[first:last] > 0.8 * np.median(slow))
    return max(0.0, (first + int(np.argmax(score)) + 2) / 100 - 0.01) if len(score) else 0.0


def song(name, length, voice=None, start=None, under=15.0, fade=1.2, dip=True):
    """`length` seconds of a track, stereo, sitting `under` dB below the voice and dipping while it speaks."""
    x = load(name)
    start = entry(x, length, SHELF[name]['bpm']) if start is None else start
    n = int(length * SR)
    if (start + length) * SR > len(x):
        raise SystemExit(f'{name} is {len(x) / SR:.0f} seconds: it cannot play {length:.0f} from {start:.0f}')
    x = x[int(start * SR): int(start * SR) + n].copy()
    k = min(n, SR // 200)
    x[:k] *= np.linspace(0, 1, k)[:, None]
    k = min(n, int(fade * SR))
    x[-k:] *= np.cos(np.linspace(0, np.pi / 2, k))[:, None]
    if voice is None:
        return x * (10 ** (-20 / 20) / rms(x))
    v = np.zeros(n)
    voice = np.asarray(voice, float)
    voice = voice.mean(1) if voice.ndim > 1 else voice
    v[: min(n, len(voice))] = voice[:n]
    step = SR // 50
    e = loudness(v[:, None], step)
    talk = e > 0.08 * np.percentile(e, 97)
    level = rms(v[: len(e) * step].reshape(-1, step)[talk]) if talk.any() else 0.1
    # Down fast when somebody starts, up slowly when they stop, so it breathes instead of pumping
    room, now = np.empty(len(e) + 1), 1.0
    ahead = np.convolve(talk, np.ones(9), 'same') > 0
    for i in range(len(room)):
        to = 0.0 if i < len(ahead) and ahead[i] else 1.0
        now += (to - now) * (0.30 if to < now else 0.045)
        room[i] = now
    room = np.interp(np.arange(n) / step, np.arange(len(room)), room)
    db = -under + (7 * room if dip else np.full(n, 5.0))
    return x / rms(x) * level * (10 ** (db / 20))[:, None]


if __name__ == '__main__':
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('do', nargs='?', default='list', choices=['list', 'get', 'bed'])
    a.add_argument('what', nargs='*')
    a.add_argument('--start', type=float)
    a.add_argument('--tail', type=float, default=1.5)
    a.add_argument('--under', type=float, default=15.0)
    o = a.parse_args()
    if o.do == 'list':
        for t in SHELF.values():
            print(f"{t['id']:20} {t['seconds']:4} s  {t['bpm']:3} bpm  {t['feel']}  ({t['artist']}, {t['licence']})")
    elif o.do == 'get':
        for n in o.what or SHELF:
            print(get(n))
    else:
        name, said, out = o.what
        v, rate = sf.read(said)
        if rate != SR:
            v = np.stack([np.interp(np.arange(int(len(v) * SR / rate)) * rate / SR, np.arange(len(v)), c) for c in (v.T if v.ndim > 1 else [v])], 1)
        bed = song(name, len(v) / SR + o.tail, v, o.start, o.under)
        sf.write(out, bed, SR)
        print(out, f'{len(bed) / SR:.1f} seconds of {SHELF[name]["title"]} by {SHELF[name]["artist"]}. {SHELF[name]["licence"]}: {SHELF[name]["page"]}')
        sys.exit(0)
