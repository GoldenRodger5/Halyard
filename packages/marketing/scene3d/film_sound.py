"""Sound for a film of a page being edited, timed to the pen's own strokes.

    python film_sound.py plan.json out.wav

`band` picks what plays under the voice, so films do not all sound alike:
`kitchen` is quick (bass, marimba, pad) and runs up the scale with the pen;
`guitar` is one guitar and a clock in a quiet room. `keys` is recorded electric
piano, vibraphone and shaker, in time with the clock: nothing plucked. `track` is a
real recording. All stop for `quiet`.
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


def keys(plan, put, music, fx, quick):
    """Short electric piano chords, a vibraphone tune, shaker and woodblock at 120, so every other beat is the clock's.

    The recordings are CC0, from the VCSL (see band.py); besides setup.sh's it needs
    "FMPiano_*", "Vibes_soft_*" and "Mid_ShakerLowFaster*".
    """
    import band
    band.INSTRUMENTS.update({'electric piano': '**/FM Piano/*_vl1.wav', 'vibraphone': '**/Vibraphone/Soft Mallets/*_v1_rr1_*.wav'})
    piano, vibes = band.Band('electric piano'), band.Band('vibraphone')
    shake = [band.hit(f'Mid_ShakerLowFaster_{way}_rr1', length=0.22) for way in ('Down', 'Up')]
    wood = band.hit('wood_click_f_rr2', length=0.2)
    total, end, cuts = plan['seconds'], plan['end'], plan['cuts']
    hush = plan.get('quiet') or (0, 0)
    beat, start = 0.5, 0.4
    # Fmaj9, Dm9, Bbmaj9, C9sus: open, sunny, never quite landing until the end card.
    bars = [(41, (57, 60, 64, 67)), (38, (57, 60, 64, 65)), (46, (57, 60, 62, 65)), (48, (58, 62, 65, 67))]
    tune = [(0, 76), (1.5, 72), (3, 74), (4, 72), (5.5, 69), (8, 74), (9.5, 77), (11, 74), (12, 79), (14, 77)]

    def rests(t):
        return hush[0] - 0.05 <= t < hush[1] or t >= end - 0.1

    put(fx, 0, noise(secs(total + 1), 90, 420), 0.04)
    for b in range(int((end - start) / (4 * beat)) + 1):
        root, chord = bars[b % 4]
        at = start + b * 4 * beat
        for when, long, vel in ((0.5, 0.16, 0.7), (1.5, 0.2, 0.9), (2.5, 0.16, 0.7), (3, 0.3, 0.6)):
            t = at + when * beat
            if not rests(t):
                long = min(long, hush[0] - t) if t < hush[0] else long
                put(music, t, piano.chord([n + 12 for n in chord], long, vel, roll=0.006, release=0.12), 0.42)
        for when, note in ((0, root), (2.5, root + 7 if root < 44 else root - 5), (3.5, root)):
            if not rests(at + when * beat):
                put(music, at + when * beat, piano.play(note + 12, 0.24, 0.9 if when == 0 else 0.6, release=0.1), 0.4)
        if at > cuts[1] - 0.3:
            for k in range(8):
                t = at + k * beat / 2
                if k in (3, 6) and not rests(t):
                    put(music, t, wood, 0.16)
                if not rests(t):
                    put(music, t, shake[k % 2] * (1.0 if k % 4 == 2 else 0.4), 0.2)
    for turn in range(int(total / 8) + 1):
        for when, note in tune:
            t = start + turn * 8 + when * beat
            if t > 2.3 and not rests(t):
                put(music, t, vibes.play(note, 0.5, 0.8, release=0.5), 0.42)
    for s in np.arange(start, total, 1.0):
        near = hush[0] - 0.2 < s < hush[1]
        put(fx, s, tick(0.9 if near else 0.2), 1.0)
        if near:
            put(fx, s, clack(0.16, 2100), 1.0)
    put(music, end, piano.chord((41, 57, 60, 64, 67), 2.4, 1.0, roll=0.03, release=0.6), 0.75)
    for j, note in enumerate((72, 76, 79, 84)):
        put(music, end + 0.1 + 0.125 * j, vibes.play(note, 1.6, 0.8, release=0.8), 0.4)


def track(plan, put, music, fx, quick):
    """A finished recording under the voice: `track` is its file, `pieces` say which part plays when.

    A piece is {at, from, to}: from second `from` of the recording, between film seconds `at` and `to`.
    Take the downbeats from the recording. Only recordings whose licence allows ads; keep the proof with the kit.
    """
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', plan['track'], '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    song = np.frombuffer(raw, np.float32)
    song = song / np.sqrt((song ** 2).mean()) * 0.2
    for p in plan['pieces']:
        long = p.get('to', plan['seconds']) - p['at']
        x = song[secs(p['from']):secs(p['from'] + long)].copy()
        for side, ease in ((1, p.get('in', 0.02)), (-1, p.get('out', 0.12))):
            n = secs(ease)
            x[::side][:n] *= np.linspace(0, 1, n)
        put(music, p['at'], x * p.get('level', 1))


BANDS = {'kitchen': kitchen, 'guitar': guitar, 'keys': keys, 'track': track}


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
        soft = plan.get('band') in ('guitar', 'keys', 'track')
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
    if len(sys.argv) > 3:  # the music and effects on their own, for check_sound.py
        alone = (music * 0.44 + fx * 0.3)[: secs(total)]
        with wave.open(sys.argv[3], 'wb') as w:
            w.setnchannels(1), w.setsampwidth(2), w.setframerate(SR)
            w.writeframes((alone / np.abs(alone).max() * 0.9 * 32767).astype('<i2').tobytes())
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
