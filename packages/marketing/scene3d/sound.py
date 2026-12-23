"""Score, effects and voice for an episode, all made here from sine and noise.

    python sound.py episode_01 VOICE_DIR out.wav

VOICE_DIR holds one 48 kHz mono file per line, named 00.wav, 01.wav ...
"""
import importlib
import json
import math
import os
import sys
import types
import wave

import numpy as np

SR = 48000
rng = np.random.default_rng(7)


def tone(n, f0, f1=None):
    f = np.linspace(f0, f1 if f1 else f0, n)
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def env(n, attack=0.004, decay=6.0):
    t = np.arange(n) / SR
    return np.minimum(1, t / attack) * np.exp(-decay * t)


def noise(n, lo, hi):
    s = np.fft.rfft(rng.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    s *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    x = np.fft.irfft(s, n)
    return x / (np.abs(x).max() + 1e-9)


def secs(s):
    return int(s * SR)


# ── Instruments ───────────────────────────────────────────────────────────
def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def pizz(note, vel=1.0):
    """Plucked string, Karplus-Strong."""
    n, p = secs(0.7), int(SR / hz(note))
    buf = rng.uniform(-1, 1, p)
    buf = np.convolve(np.r_[buf[-4:], buf], np.ones(5) / 5, 'valid')
    out = np.empty(n)
    for i in range(0, n, p):
        m = min(p, n - i)
        out[i:i + m] = buf[:m]
        buf = 0.985 * 0.5 * (buf + np.roll(buf, 1))
    return vel * out * env(n, 0.001, 3.5)


def marimba(note, vel=1.0):
    n = secs(0.9)
    f = hz(note)
    return vel * (tone(n, f) * env(n, 0.002, 6) + 0.35 * tone(n, f * 3.93) * env(n, 0.001, 18) + 0.1 * tone(n, f * 9.2) * env(n, 0.001, 40))


def celesta(note, vel=1.0):
    n = secs(1.6)
    f = hz(note)
    return vel * (tone(n, f) * env(n, 0.002, 3) + 0.4 * tone(n, f * 2.0) * env(n, 0.002, 5) + 0.15 * tone(n, f * 5.4) * env(n, 0.001, 14))


def pad(notes, length, vel=1.0):
    n = secs(length)
    t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * hz(k) * (1 + d) * t + k) for k in notes for d in (-0.002, 0.0, 0.0023)) / len(notes) / 3
    return vel * x * np.minimum(1, t / 0.35) * np.minimum(1, (length - t) / 0.45).clip(0)


def brush(vel=1.0):
    n = secs(0.10)
    return vel * noise(n, 5000, 12000) * env(n, 0.002, 45)


def thump(vel=1.0):
    n = secs(0.32)
    return vel * tone(n, 115, 48) * env(n, 0.002, 13)


# ── Effects ───────────────────────────────────────────────────────────────
def whoosh(length=0.45, lo=200, hi=2200, vel=1.0):
    n = secs(length)
    return vel * noise(n, lo, hi) * np.sin(np.pi * np.linspace(0, 1, n)) ** 2


def pop(f=420, vel=1.0):
    n = secs(0.11)
    return vel * tone(n, f, f * 2.4) * env(n, 0.002, 32)


def boing(f=190, vel=1.0):
    n = secs(0.42)
    t = np.arange(n) / SR
    return vel * np.sin(2 * np.pi * np.cumsum(f * (1 + 0.5 * t / 0.4 + 0.10 * np.sin(2 * np.pi * 26 * t))) / SR) * env(n, 0.003, 8)


def clack(vel=1.0, f=1500):
    n = secs(0.09)
    return vel * (0.6 * tone(n, f) + 0.4 * tone(n, f * 1.73) + 0.25 * noise(n, 1500, 7000)) * env(n, 0.0008, 60)


def tick(vel=1.0):
    return clack(vel, 2300)[: secs(0.05)]


def squeak(f0=900, f1=1500, length=0.14, vel=1.0):
    n = secs(length)
    return vel * (tone(n, f0, f1) + 0.4 * tone(n, 2 * f0, 2 * f1)) * np.sin(np.pi * np.linspace(0, 1, n))


def plop(vel=1.0, f=330):
    n = secs(0.16)
    return vel * (tone(n, f, f * 2.9) * env(n, 0.004, 22) + 0.2 * noise(n, 800, 5000) * env(n, 0.002, 40))


def scrub(length, vel=1.0):
    n = secs(length)
    t = np.arange(n) / SR
    return vel * noise(n, 1200, 5200) * (0.55 + 0.45 * np.sin(2 * np.pi * 11 * t)) * np.minimum(1, (length - t) / 0.05).clip(0)


def goo(length, f0, f1, vel=1.0):
    n = secs(length)
    t = np.arange(n) / SR
    wob = 1 + 0.18 * np.sin(2 * np.pi * (9 + 6 * t) * t)
    return vel * np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f1, n) * wob) / SR) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 17 * t))) * np.minimum(1, (length - t) / 0.04).clip(0) * np.minimum(1, t / 0.03)


def bell(length, vel=1.0):
    n = secs(length)
    t = np.arange(n) / SR
    strike = 0.55 + 0.45 * np.abs(np.sin(2 * np.pi * 12 * t))
    return vel * sum(a * np.sin(2 * np.pi * f * t) for f, a in ((2093, 1), (2637, 0.7), (4430, 0.4), (5970, 0.2))) / 2.3 * strike * np.minimum(1, (length - t) / 0.12).clip(0)


def cheer(length, vel=1.0):
    """Six small voices going 'yaay'."""
    n = secs(length)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for k in range(6):
        d = 0.03 * k
        f = (520 + 95 * k) * (1 + 0.22 * np.sin(np.pi * np.clip((t - d) / length, 0, 1))) * (1 + 0.012 * np.sin(2 * np.pi * (5.5 + 0.4 * k) * t + k))
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = sum(np.sin(h * ph) * a for h, a in ((1, 1), (2, 0.55), (3, 0.30), (4, 0.12)))
        out += x * np.clip((t - d) / 0.06, 0, 1) * np.clip((length - t) / 0.35, 0, 1)
    return vel * out / 9


class Mix:
    def __init__(self, length):
        self.n = secs(length)
        self.bus = {k: np.zeros((self.n, 2)) for k in ('music', 'fx', 'voice')}

    def put(self, bus, at, x, gain=1.0, pan=0.0):
        i = secs(at)
        x = x[: max(0, self.n - i)]
        self.bus[bus][i:i + len(x), 0] += x * gain * math.cos((pan + 1) * math.pi / 4) * 1.414
        self.bus[bus][i:i + len(x), 1] += x * gain * math.sin((pan + 1) * math.pi / 4) * 1.414

    def finish(self, hall=0.30):
        def room(x, amount):
            n = secs(0.5)
            wet = np.zeros_like(x)
            size = 1 << (len(x) + n).bit_length()
            for c in (0, 1):
                ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 11)
                ir = np.convolve(ir, np.ones(6) / 6, 'same')
                ir /= np.sqrt((ir ** 2).sum())
                wet[:, c] = np.fft.irfft(np.fft.rfft(x[:, c], size) * np.fft.rfft(ir, size), size)[: len(x)]
            return x + amount * wet

        v = self.bus['voice']
        level = np.convolve(np.abs(v).max(1)[::48], np.ones(120) / 120, 'same')
        duck = 1 - 0.50 * np.clip(level * 9, 0, 1)
        duck = np.interp(np.arange(self.n), np.arange(len(duck)) * 48, duck)[:, None]
        x = room(self.bus['music'], hall) * duck + room(self.bus['fx'], 0.16) * (0.35 + 0.65 * duck) + room(v, 0.05)
        x = np.tanh(x * 1.05)
        fade = secs(0.05)
        x[-fade:] *= np.linspace(1, 0, fade)[:, None]
        return x


def read(path):
    with wave.open(path) as w:
        assert w.getframerate() == SR and w.getnchannels() == 1, path
        return np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768


def main():
    name, voices, out = sys.argv[1:4]
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    for m in ('bpy', 'mathutils'):  # the cue sheet needs times, not Blender
        sys.modules.setdefault(m, types.SimpleNamespace(Vector=None, Euler=None, Matrix=None))
    ep = importlib.import_module(name)
    mix = Mix(ep.END)
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), name + '.lines.json')) as f:
        louder = [n.get('db', 0) if isinstance(n, dict) else 0 for n in json.load(f)]
    for i, (at, _) in enumerate(ep.LINES):
        x = read(os.path.join(voices, f'{i:02d}.wav'))
        # Lines start equal. `db` in the lines file, or LOUD in the episode, makes a shout a shout and an aside an aside.
        level = 0.115 * 10 ** ((louder[i] + getattr(ep, 'LOUD', {}).get(i, 0)) / 20)
        mix.put('voice', at, x * level / (np.sqrt((x[np.abs(x) > 0.02] ** 2).mean()) + 1e-9))
    kit = sys.modules[__name__]
    if hasattr(ep, 'BAND') and not hasattr(ep, 'TRACK'):  # recorded instruments, chosen by the film
        from grooves import Orchestra
        kit = Orchestra(kit, ep.BAND)
    if hasattr(ep, 'TRACK'):  # a finished recording and real sounds; nothing made here
        from foley import Real
        real = Real(mix, ep.TRACK, ep.END, ep.cut.play)
        ep.cues(real)
        real.finish(getattr(ep, 'TRACK_FROM', 0.0))
    else:
        ep.score(mix, kit)
    if '--music' in sys.argv:  # what plays under the voice, for check_sound.py
        import soundfile
        soundfile.write(out + '.music.wav', mix.bus['music'] + mix.bus['fx'], SR, subtype='FLOAT')
    x = mix.finish(0.0 if hasattr(ep, 'TRACK') else 0.30)
    with wave.open(out, 'wb') as w:
        w.setnchannels(2), w.setsampwidth(2), w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32000).astype(np.int16).tobytes())


if __name__ == '__main__':
    main()
