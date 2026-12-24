"""Real sounds for a film: recordings of real things, and one finished piece of music.

Isaac, 23 December 2026, on the sounds this folder used to make in code: "horrible ...
don't just make custom ones". So a film with a `TRACK` gets nothing synthesized. Its
`cues(real)` places recordings from real/fx where the thing is seen to happen, and
real/sources.json says where each came from and that it may be used.
"""
import os
import subprocess

import numpy as np

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'real')
SR = 48000


def load(path, channels=1):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', str(channels), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, channels).astype(float)


class Real:
    """`at(time, name)` puts a recording where it happens; `music(a, b)` lets the track play from a to b."""

    def __init__(self, mix, track, seconds, film=lambda t: t):
        self.mix, self.film = mix, film
        self.song = load(os.path.join(HERE, 'music', track + '.mp3'), 2)
        self.song *= 0.10 / np.sqrt((self.song ** 2).mean())
        self.level = np.zeros(mix.n)

    def at(self, t, name, db=0.0, pan=0.0, skip=0.0, until=None):
        """`skip` starts that far into the recording; `until` fades it out by then, before a voice comes in."""
        x = load(os.path.join(HERE, 'fx', name + '.wav'))[:, 0]
        x = (x / np.abs(x).max() * 0.5 * 10 ** (db / 20))[int(skip * SR):]
        if until is not None:
            x = x[:max(0, int((self.film(until) - self.film(t)) * SR))]
        if not len(x):
            return
        n = min(len(x) // 4, SR // 20)
        x[-n:] *= np.linspace(1, 0, n)
        self.mix.put('fx', self.film(t), x, 1.0, pan)

    def music(self, a, b, db=0.0, rise=0.02, fall=0.04):
        """The track keeps its own time underneath, so it comes back in where a band would have been."""
        t = np.arange(self.mix.n) / SR
        a, b = self.film(a), self.film(b)
        on = np.clip((t - a) / rise, 0, 1) * np.clip((b - t) / fall, 0, 1)
        self.level = np.maximum(self.level, on * 10 ** (db / 20))

    def finish(self, start=0.0):
        song = self.song[int(start * SR):][: self.mix.n]
        self.mix.bus['music'][: len(song)] += song * self.level[: len(song), None]
