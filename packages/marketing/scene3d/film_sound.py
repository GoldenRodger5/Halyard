"""Sound for a film of a page being edited, timed to the pen's own strokes.

    python film_sound.py plan.json out.wav

`band` picks what plays under the voice, so films do not all sound alike:
`kitchen` is quick (bass, marimba, pad) and runs up the scale with the pen;
`guitar` is one guitar and a clock in a quiet room. Both stop for `quiet`.
"""
import json
import re
import subprocess
import sys
import wave

import numpy as np

from sound import SR, celesta, clack, hz, marimba, noise, pad, pizz, pop, read, rng, secs, thump, tick, whoosh

BEAT = 60 / 104
# F, Dm, Bb, C: warm, never sad. (bass, chord)
CHORDS = [(41, (57, 60, 65, 69)), (38, (57, 62, 65, 69)), (46, (58, 62, 65, 70)), (48, (55, 60, 64, 67))]
RUN = [65, 67, 69, 70, 72, 74, 76, 77, 79, 81, 82, 84, 86, 88]


def nib(length, seed):
    """Felt on paper: a hiss that swells and catches as the hand moves."""
    n = secs(length)
    t = np.arange(n) / SR
    return noise(n, 1800, 6500) * (0.6 + 0.4 * np.sin(2 * np.pi * (13 + seed % 5) * t + seed)) * np.minimum(1, np.minimum(t / 0.012, (length - t) / 0.03)).clip(0)


def kitchen(plan, put, music, fx, quick):
    """Plucked bass, marimba and a soft pad at 104: quick, bright, busy hands."""
    total, end, cuts = plan['seconds'], plan['end'], plan['cuts']
    racing = (quick[0]['at'], quick[-1]['at'] + 0.2) if quick else (0, 0)
    hush = plan.get('quiet') or (0, 0)
    b, t = 0, 0.0
    while t < end - 0.05:
        bass, chord = CHORDS[(b // 8) % 4]
        step = b % 8
        if step == 0:
            put(music, t, pad([bass + 12, *chord[:3]], min(BEAT * 4.2, end - t + 0.3), 0.5), 0.42)
        if hush[0] <= t < hush[1]:
            b, t = b + 1, (b + 1) * BEAT / 2
            continue
        if step in (0, 3, 6):
            put(music, t, pizz(bass, 0.9), 0.75)
        if t > 3.0 and step in (2, 5, 7) and not racing[0] - 0.1 < t < racing[1]:
            put(music, t, marimba(chord[(b * 3 + step) % 4], 0.6), 0.5)
        if t > cuts[1] - 0.05 and step in (0, 4):
            put(music, t, thump(0.55), 0.42)
        if t > cuts[1] - 0.05 and step % 2:
            put(fx, t, tick(0.35), 0.25)
        b, t = b + 1, (b + 1) * BEAT / 2
    put(music, end, pad([41, 53, 60, 65, 69], total - end + 1, 0.9), 0.75)
    for j, n in enumerate([65, 69, 72, 77]):
        put(music, end + 0.1 * j, celesta(n, 0.8), 0.55)
    put(music, end, pizz(41, 1.0), 0.8)


def nylon(note, vel=1.0, length=2.6):
    """A gut string near the sound hole: soft attack, long ring, a little wood under it."""
    n, p = secs(length), int(SR / hz(note))
    buf = rng.uniform(-1, 1, p)
    k = 9 if note < 55 else 6
    buf = np.convolve(np.r_[buf[-k:], buf], np.ones(k + 1) / (k + 1), 'valid')
    # Plucked a sixth of the way along: that harmonic and its multiples go missing.
    buf = buf - 0.9 * np.roll(buf, max(1, p // 6))
    out, keep = np.empty(n), 0.9975 if note < 55 else 0.996
    for i in range(0, n, p):
        m = min(p, n - i)
        out[i:i + m] = buf[:m]
        buf = keep * (0.62 * buf + 0.38 * np.roll(buf, 1))
    t = np.arange(n) / SR
    body = 0.16 * np.sin(2 * np.pi * 98 * t) * np.exp(-26 * t)
    fade = np.minimum(1, (length - t) / 0.25)
    return vel * (out / (np.abs(out).max() + 1e-9) * np.minimum(1, t / 0.003) + body) * fade


def guitar(plan, put, music, fx, quick):
    """One guitar picking a slow waltz in a quiet kitchen, with a clock on the wall.

    In the hush the guitar stops and only the clock is left.
    """
    total, end = plan['seconds'], plan['end']
    hush = plan.get('quiet') or (0, 0)
    # G, Em, C, D over their roots, and a tune that only leans on the chord.
    bars = [(43, (59, 62, 67), 71), (47, (59, 62, 67), 74), (40, (59, 64, 67), 71), (45, (60, 64, 69), 72), (48, (60, 64, 67), 76), (48, (60, 64, 67), 74), (50, (57, 62, 66), 69), (50, (60, 62, 66), 66)]
    beat = 60 / 92
    room = noise(secs(total + 1), 90, 420)
    put(fx, 0, room, 0.05)
    t, b = 0.0, 0
    while t < end - 0.1:
        root, chord, tune = bars[b % len(bars)]
        for k, note in enumerate([root, chord[0], chord[1], chord[2], chord[1], chord[0]]):
            at = t + k * beat / 2 + rng.uniform(-0.008, 0.012)
            if hush[0] <= at < hush[1] or at >= end - 0.1:
                continue
            put(music, at, nylon(note, (0.85 if k == 0 else 0.5) * rng.uniform(0.88, 1.08)), 0.8)
            if k == 0 and at > 1.5:
                put(music, at + 0.012, nylon(tune, 0.62), 0.8)
            if k == 4 and b % 2 and at > 1.5:
                put(music, at, nylon(tune - (2 if tune in (76, 74, 69) else 0), 0.42), 0.8)
        t, b = t + 3 * beat, b + 1
    for s in np.arange(0.4, total, 1.0):
        near = hush[0] - 0.2 < s < hush[1] + 0.3
        put(fx, s, tick(0.9 if near else 0.22), 1.0)
        if near:
            put(fx, s, clack(0.16, 2100), 1.0)
    for j, note in enumerate([43, 50, 55, 59, 62, 67, 71]):
        put(music, end + 0.055 * j, nylon(note, 0.8, 3.6), 0.85)


BANDS = {'kitchen': kitchen, 'guitar': guitar}


def main():
    plan = json.load(open(sys.argv[1]))
    total, cuts = plan['seconds'], plan['cuts']
    fx, music, talk = (np.zeros(secs(total + 3)) for _ in range(3))

    def put(bus, t, x, g=1.0):
        i = secs(max(0, t))
        x = x[: len(bus) - i]
        bus[i:i + len(x)] += g * x

    quick = [e for e in plan['edits'] if e['do'] == 'write' and e['takes'] < 0.12]
    for k, e in enumerate(plan['edits']):
        if e['takes'] < 0.05:
            continue
        put(fx, e['at'], nib(max(0.09, e['takes']), k), 0.75 if e['do'] == 'write' else 1.1)
    for k, e in enumerate(quick):
        put(music, e['at'], marimba(RUN[k % len(RUN)], 0.8), 0.85)
        put(fx, e['at'], tick(0.6), 0.5)
    for t in plan['taps']:
        put(fx, t, pop(480, 0.8), 0.8)
        put(fx, t, clack(0.35, 900), 0.5)
    for c in cuts[1:]:
        soft = plan.get('band') == 'guitar'
        put(fx, c - 0.16, whoosh(0.36, 300, 2600, 0.7), 0.25 if soft else 0.7)
        if not soft:
            put(music, c, thump(0.7), 0.5)
    for t in plan.get('shutters', []):
        put(fx, t, clack(0.9, 2600), 1.0)
        put(fx, t + 0.07, clack(0.7, 1700), 1.0)

    BANDS[plan.get('band', 'kitchen')](plan, put, music, fx, quick)

    for line in plan['voice']:
        x = read(line['file'])
        put(talk, line['at'], x / (np.sqrt((x[np.abs(x) > 0.02] ** 2).mean()) + 1e-9) * 0.16)
    level = np.convolve(np.abs(talk), np.ones(secs(0.12)) / secs(0.12), 'same')
    duck = 1 - 0.55 * np.clip(level / 0.04, 0, 1)
    duck = np.convolve(duck, np.ones(secs(0.18)) / secs(0.18), 'same')
    mix = np.tanh((talk + music * duck * 0.44 + fx * (0.4 + 0.6 * duck) * 0.3)[: secs(total)])
    fade = secs(0.7)
    mix[-fade:] *= np.linspace(1, 0, fade)
    raw = sys.argv[2] + '.raw.wav'
    with wave.open(raw, 'wb') as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(SR)
        w.writeframes((mix / np.abs(mix).max() * 0.9 * 32767).astype('<i2').tobytes())
    # One gain for the whole film. A levelling pass would pump the band up in every pause and flatten the voice.
    said = subprocess.run(['ffmpeg', '-hide_banner', '-i', raw, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, check=True).stderr
    gain = -15 - float(re.findall(r'I:\s+(-?[\d.]+) LUFS', said)[-1])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'volume={gain:.2f}dB,alimiter=limit=0.87:attack=3:release=60:level=0', '-ar', '48000', '-ac', '2', sys.argv[2]], check=True)


main()
