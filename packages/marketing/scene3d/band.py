"""Real instruments, played by real people, one note at a time.

`sound.py` makes every note from sine waves and noise, so every show it scored
sounded like a cousin of the last. These are recordings: the Versilian Community
Sample Library, https://github.com/sgossner/VCSL, released as CC0 1.0 (public
domain, commercial use allowed, no credit required). `setup.sh` fetches the
instruments used here into ~/.halyard-models/vcsl.

    sax = Band('sax')
    mix.put('music', 1.2, sax.play(57, 0.8), 0.5)     # MIDI note, seconds
    mix.put('music', 1.2, hit('slapstick_rr1'), 0.5)
"""
import functools
import glob
import os
import re

import numpy as np
import soundfile as sf

SR = 48000
HOME = os.path.join(os.environ.get('HALYARD_MODELS') or os.path.expanduser('~/.halyard-models'), 'vcsl')
INSTRUMENTS = {
    'harmonica': '**/Harmonica-Hohner-Special20-C/Sustains/**/*Vib_*.wav',
    'sax': '**/Tenor Saxophone/Non-Vibrato/*_vl2_*.wav',
    'sax short': '**/Tenor Saxophone/Staccato/*_vl2_*.wav',
    'upright piano': '**/Upright Piano, Knight/Sustains/*_vl2_*.wav',
    'bass recorder': '**/Baroque Bass Recorder/Staccato/*.wav',
    'ocarina': '**/Ocarina, Small/Staccato/*.wav',
    'electric piano': '**/FM Piano/*_vl2.wav',
    'chimes': '**/Tubular Bells 1/*_ff_*.wav',
    'organ': '**/Pipe Organ/Loud/*.wav',
    'organ pedals': '**/Pipe Organ/Loud Pedal/*.wav',
    # Pip's shelf. Nothing plucked: Isaac is tired of it.
    'vibes': '**/Vibraphone/Soft Mallets/*_v2_*.wav',
    'marimba': '**/Marimba/*_med_*.wav',
    'bowed vibes': '**/Vibraphone/Bowed/*.wav',
    'xylophone': '**/Xylophone/Soft Mallets/*.wav',
    'glockenspiel': '**/Struck Idiophones/Glockenspiel/*.wav',
    'alto recorder': '**/Baroque Alto Recorder/Staccato/*.wav',
    'tenor recorder': '**/Baroque Tenor Recorder/Staccato/*.wav',
    'soprano recorder': '**/Baroque Soprano Recorder/Staccato/*.wav',
    'saxello': '**/Saxello/Non-Vibrato/*_vl2_*.wav',
    'saxello short': '**/Saxello/Staccato/*.wav',
}
STEP = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)


@functools.lru_cache(None)
def load(path):
    x, sr = sf.read(path, always_2d=True)
    x = x.mean(1)
    if sr != SR:
        x = np.interp(np.arange(0, len(x), sr / SR), np.arange(len(x)), x)
    on = np.flatnonzero(np.abs(x) > 0.04 * np.abs(x).max())
    x = x[max(0, on[0] - 60):]  # the breath before the note would make it late
    return x / np.abs(x[: 2 * SR]).max()


def heard(x):
    """The pitch of a recording, as a MIDI number."""
    a = x[int(0.15 * SR):int(0.45 * SR)]
    a = a - a.mean()
    s = np.fft.rfft(a, 1 << 16)
    r = np.fft.irfft(np.abs(s) ** 2)[: SR // 30]
    lo = SR // 2200
    k = lo + int(np.argmax(r[lo:]))
    first = next((j for j in range(lo + 1, k + 1) if r[j] > 0.86 * r[k] and r[j] >= r[j - 1] and r[j] >= r[j + 1]), k)
    return 69 + 12 * np.log2(SR / first / 440)


class Band:
    def __init__(self, name):
        files = sorted(glob.glob(os.path.join(HOME, INSTRUMENTS[name]), recursive=True))
        if not files:
            raise SystemExit(f'no recordings of {name} in {HOME}: run setup.sh')
        self.notes = {}
        for f in files:
            m = re.search(r'_([A-G])(#?)(-?\d)(?:_|\.wav)', os.path.basename(f))
            self.notes[12 * (int(m[3]) + 1) + STEP[m[1]] + bool(m[2])] = f
        # Libraries do not agree which octave is the fourth, so ask the recordings
        mid = sorted(self.notes)[len(self.notes) // 4: -len(self.notes) // 4 or None][:7]
        self.shift = 12 * round(float(np.median([heard(load(self.notes[n])) - n for n in mid])) / 12)

    def play(self, note, length, vel=1.0, bend=0.0, release=0.08):
        """`bend` slides into the note from that many semitones away."""
        near = min(self.notes, key=lambda n: abs(n + self.shift - note))
        x, n = load(self.notes[near]), int((length + release) * SR)
        t = np.arange(n) / SR
        pitch = note - near - self.shift + bend * np.exp(-t * 14)
        at = np.cumsum(2 ** (pitch / 12))
        y = np.interp(at, np.arange(len(x)), x, right=0.0)
        return vel * y * np.clip((length + release - t) / release, 0, 1) * np.minimum(1, t / 0.002)

    def chord(self, notes, length, vel=1.0, roll=0.0, **k):
        out = np.zeros(int((length + roll * len(notes) + 0.3) * SR))
        for i, n in enumerate(notes):
            x, a = self.play(n, length, vel / len(notes) ** 0.6, **k), int(i * roll * SR)
            out[a:a + len(x)] += x[: len(out) - a]
        return out


def hit(name, vel=1.0, length=None, tune=0.0):
    """A drum, a slapstick, a flexatone: anything with no note, by file name."""
    f = glob.glob(os.path.join(HOME, '**', name + '.wav'), recursive=True)
    if not f:
        raise SystemExit(f'no recording called {name} in {HOME}: run setup.sh')
    x = vel * load(f[0])
    if tune:  # semitones, by playing it faster or slower
        x = np.interp(np.arange(0, len(x) - 1, 2 ** (tune / 12)), np.arange(len(x)), x)
    if length:
        x = x[: int(length * SR)].copy()
        x[-2000:] *= np.linspace(1, 0, len(x[-2000:]))
    return x
