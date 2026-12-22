"""Sound for an app demo, timed to what really happened in the recording.

    python demo_sound.py plan.json out.wav

Key presses click where a key was pressed, each step up plays the next note of
a rising scale, and the beat under it gets quicker as the film does.

`music` is full or quiet: quiet keeps the held chords and drops the pulse, for a
riddle, where a beat hurries people who are trying to think. `hush` is a list
of [from, to] seconds with no music at all, so a punchline lands in silence.
"""
import json
import sys
import wave

import numpy as np

from sound import SR, bell, celesta, clack, marimba, pad, pizz, pop, read, secs, thump, tick, whoosh

SCALE = [50, 53, 55, 57, 60, 62, 65, 67, 69, 72, 74, 77]


def main():
    plan = json.load(open(sys.argv[1]))
    fps, total = plan['fps'], plan['frames'] / plan['fps']
    fx = np.zeros(secs(total + 2))
    music = np.zeros_like(fx)
    talk = np.zeros_like(fx)

    def put(bus, t, x, g=1.0):
        i = secs(t)
        if i < 0:
            x, i = x[-i:], 0
        x = x[: max(0, len(bus) - i)]
        bus[i:i + len(x)] += g * x

    for k, e in enumerate(plan['events']):
        t = e['frame'] / fps
        if e['kind'] == 'key':
            put(fx, t, clack(0.5, 1250 + 90 * (k * 5 % 7)), 0.5)
        elif e['kind'] == 'fall':
            put(fx, t, clack(0.9, 420 + 60 * (k * 3 % 5)), 0.8)
            put(fx, t + 0.5, thump(0.5), 0.35)
        elif e['kind'] == 'tick':
            put(fx, t, tick(1.0), 0.9)
        elif e['kind'] == 'tap':
            put(fx, t, pop(520, 0.7), 0.6)

    quiet = plan.get('music') == 'quiet'
    marks = [m / fps for m in plan['marks']] + [plan['end'] / fps]
    for i, m in enumerate(marks[:-1]):
        note = SCALE[i % len(SCALE)]
        if i:
            put(fx, m - 0.12, whoosh(0.3, 400, 3000, 0.5), 0.5)
            put(music, m, celesta(note + 12, 0.8), 0.6)
            if not quiet:
                put(music, m, marimba(note, 0.9), 0.7)
        # The pulse divides each step into beats that get shorter as the steps do.
        gap = marks[i + 1] - m
        beats = max(2, round(gap / (0.62 if i < 3 else 0.5 if i < 6 else 0.4)))
        final = i == len(marks) - 2 and plan.get('clock', True)
        for b in range(beats):
            at = m + gap * b / beats
            if final:
                put(fx, at, tick(1.0), 0.9)
                continue
            if quiet:
                continue
            put(music, at, pizz(note - 12 if b % 2 == 0 else note - 5, 0.8), 0.55)
            if b % 2 == 0 and i > 1:
                put(music, at, thump(0.7), 0.5)
        put(music, m, pad([note - 12, note - 5, note], gap + 0.4, 0.5), 0.5)

    end = plan['end'] / fps
    put(fx, end - 0.3, whoosh(0.6, 200, 2600, 0.9), 0.7)
    put(music, end, pad([38, 50, 57, 62, 65], total - end + 1, 0.9), 0.8)
    for j, n in enumerate([62, 65, 69, 74]):
        put(music, end + 0.09 * j, celesta(n + 12, 0.9), 0.7)
    put(music, end, thump(1.0), 0.8)

    for line in plan['voice']:
        put(talk, line['at'], read(line['file']), 1.0)

    # Music steps back while someone is speaking.
    level = np.convolve(np.abs(talk), np.ones(secs(0.12)) / secs(0.12), 'same')
    duck = 1 - 0.6 * np.clip(level / 0.03, 0, 1)
    duck = np.convolve(duck, np.ones(secs(0.15)) / secs(0.15), 'same')
    for a, b in plan.get('hush', []):
        t = np.arange(len(music)) / SR
        duck *= np.clip(np.maximum((a - t) / 0.25, (t - b) / 0.2), 0, 1)
    mix = talk * 1.0 / (np.abs(talk).max() + 1e-9) * 0.85 + music * duck * 0.42 + fx * 0.32
    mix = np.tanh(mix[: secs(total)] * 1.1)
    fade = secs(0.4)
    mix[-fade:] *= np.linspace(1, 0, fade)
    with wave.open(sys.argv[2], 'wb') as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(SR)
        w.writeframes((mix / np.abs(mix).max() * 0.89 * 32767).astype('<i2').tobytes())


main()
