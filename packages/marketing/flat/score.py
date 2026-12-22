"""Music and effects for a flat or clay film, from recorded instruments.

    python score.py broken_letters_ink VOICE_DIR out.wav

Every film gets its own band, not the same band in a different key:

    paper   a harmonica that chugs like a train leaving, a bass recorder, an ocarina, a cajon
    ink     stride piano, a tenor sax and brushes on a hi-hat, 120 to the minute
    clay    a pipe organ that thinks this is a soap opera, and a flexatone
    felt    an electric piano in the lounge of a spa, a shaker, wind chimes
    doodle  log drum and claps, church bells for the mustard, one gong

A film with a file of its own, NAME.score.py, plays that instead. It holds one
function, `play(s)`: s.mu(t, sound, gain, pan) and s.fx(...) put something at a
second, s.lines are the spoken lines with their words and times, s.END is the
end, s.stop(line) is when a line is over, and s.a, s.Band and s.hit make sounds.
s.song('sunglasses') lays a finished track from the shelf under the voices.
"""
import importlib.util
import json
import os
import sys
from types import SimpleNamespace

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'scene3d'))
import sound as a  # noqa: E402
import tracks  # noqa: E402
from band import Band, hit  # noqa: E402

film, voices, out = sys.argv[1:4]
T = json.loads(open(os.path.join(HERE, film + '.timing.js')).read().split('=', 1)[1].strip().rstrip(';'))
END = T['end']
stop = lambda n: n['at'] + n['dur']  # noqa: E731
if film.startswith('broken_letters'):
    OVER, MET, WHO, QW, BOARD = T['lines']
    NAMED = QW['at'] + QW['dur'] - 0.06  # the band waits until the word has been heard
    WORD, SHOUT = QW['words'][-1]['at'], BOARD['words'][-1]['at']
    HURT, BUTTON = OVER['at'] + OVER['dur'] * 0.72, stop(BOARD) + 0.08
mix = a.Mix(END)
mu = lambda t, x, g=1.0, p=0.0: mix.put('music', t, x, 0.62 * g, p)  # noqa: E731
fx = lambda t, x, g=1.0, p=0.0: mix.put('fx', t, x, g, p)  # noqa: E731


def song(name, start=None, at=0.0, until=None, under=15.0):
    """A finished track from the shelf (tracks.py), quiet while somebody talks. `until` cuts it off, for a joke."""
    said, _ = sf.read(os.path.join(voices, 'voice.wav'))
    end = END if until is None else until
    x = tracks.song(name, end - at, said[int(at * a.SR):], start, under, fade=1.2 if until is None else 0.03, dip=False)  # the mix does the dipping
    i = int(at * a.SR)
    x = x[: len(mix.bus['music']) - i]
    mix.bus['music'][i: i + len(x)] += x


def paper():
    bass, harp, whistle = Band('bass recorder'), Band('harmonica'), Band('ocarina')
    beat, t, i = 0.215, 0.0, 0
    low = (50, 57, 50, 57, 54, 59, 54, 59, 55, 50, 57, 52)
    puff = ((62, 66, 69), (62, 66, 69), (62, 66, 71), (62, 66, 71), (62, 67, 71), (61, 64, 69))
    while t < WHO['at'] - 0.20:  # a tune that sounds like leaving
        if i % 2 == 0:
            mu(t, bass.play(low[i // 2 % len(low)], 0.17), 0.42, -0.25)
            fx(t, hit('Cajon_hit1_mp_rr1', length=0.25), 0.22)
        else:  # in, out, the way a harmonica does a train
            mu(t, harp.chord(puff[i // 4 % len(puff)], 0.10), 0.17 if i % 4 == 1 else 0.24, 0.2)
        t, i = t + beat, i + 1
    mu(HURT, harp.play(69, max(0.5, MET['at'] - HURT), bend=-1.2), 0.17, 0.3)
    mu(MET['at'] + 0.35, harp.play(66, MET['dur'] - 0.1, bend=1.0), 0.15, 0.3)
    fx(MET['at'] + MET['dur'] * 0.55, a.noise(a.secs(0.14), 2500, 9000) * a.env(a.secs(0.14), 0.01, 20), 0.30)  # the heart, cut
    fx(WHO['at'] - 0.12, hit('slapstick_rr1'), 0.55)
    mu(WHO['at'], harp.chord((81, 84), WHO['dur'], bend=-3), 0.12)
    for k, n in enumerate((57, 58)):
        mu(QW['at'] + 0.1 + k * 0.42, bass.play(n, 0.28), 0.40)
    for k in range(6):  # six cards drop in
        fx(WORD + k * 0.05 + 0.12, hit('SoloClap_vl2', length=0.12), 0.10, -0.7 + 0.28 * k)
        mu(NAMED + k * 0.05, whistle.play((81, 83, 86, 90, 93, 95)[k], 0.12), 0.24, -0.5 + 0.2 * k)
    mu(NAMED + 0.12, harp.chord((74, 78, 81), BOARD['at'] - NAMED - 0.16), 0.20, 0.2)
    fx(BOARD['at'] - 0.08, hit('Tamb1_Hit_v2_rr1_Mid'), 0.40)
    fx(SHOUT, hit('slapstick_rr2'), 0.55)
    fx(SHOUT, hit('Tamb1_Roll_v3_rr1_Mid', length=max(0.3, BUTTON - SHOUT)), 0.35)
    t = SHOUT
    while t < BUTTON - 0.05:
        mu(t, harp.chord((62, 68, 71, 74), 0.08), 0.34), mu(t, bass.play(50, 0.08), 0.40)
        t += beat / 2
    mu(BUTTON + 0.02, harp.play(66, 0.22), 0.20), mu(BUTTON + 0.27, harp.play(62, END - BUTTON - 0.36, bend=1.5), 0.20)
    fx(BUTTON + 0.32, a.clack(1, 420), 0.40, 0.5)


def ink():
    piano, sax, short = Band('upright piano'), Band('sax'), Band('sax short')
    beat, t, i = 0.25, 0.0, 0
    left = ((36, (52, 55, 60)), (43, (52, 55, 60)), (33, (52, 55, 60)), (40, (54, 57, 60)), (38, (53, 57, 60)), (43, (53, 59, 62)))
    while t < WHO['at'] - 0.22:
        low, chord = left[(i // 2) % len(left)]
        mu(t, piano.chord((low, low + 12), 0.30) if i % 2 == 0 else piano.chord(chord, 0.13), 0.50 if i % 2 == 0 else 0.42, -0.3)
        fx(t, hit('HiHat_HitC_v2_rr1_Mid' if i % 2 else 'HiHat_HitC_v1_rr1_Mid', length=0.12), 0.10, 0.4)
        t, i = t + beat, i + 1
    for d, n in ((0.0, 67), (0.125, 69), (0.25, 72), (0.5, 69)):
        mu(d + 0.02, short.play(n, 0.16), 0.20, 0.35)
    for d, n, ln in ((0.0, 63, 0.22), (0.24, 62, 0.22), (0.48, 60, 0.5)):  # she has heard him
        mu(HURT + d, sax.play(n, ln, bend=-0.6), 0.19, 0.35)
    fx(WHO['at'] - 0.12, hit('Snare2_HitSN_v7_rr1_Mid', length=0.3), 0.35)
    mu(WHO['at'] - 0.10, short.chord((70, 76), 0.25), 0.36)
    mu(WHO['at'] - 0.10, piano.chord((46, 52, 58, 64), 0.35), 0.45)
    mu(QW['at'] + 0.05, piano.play(43, 0.5), 0.45), mu(QW['at'] + 0.45, piano.play(44, 0.5), 0.45)
    # The other word walks in
    for d, n, ln in ((0.0, 56, 0.24), (0.25, 60, 0.12), (0.375, 63, 0.12), (0.5, 65, 0.5)):
        if NAMED + d < BOARD['at']:
            mu(NAMED + d, sax.play(n, min(ln, BOARD['at'] - NAMED - d), bend=-2.0), 0.30, 0.3)
    for k in range(3):
        mu(NAMED + k * beat, piano.chord((44, 56) if k % 2 == 0 else (60, 63, 67), 0.2), 0.45, -0.3)
        fx(NAMED + k * beat, hit('Snare2_taps_v4_rr1_Mid', length=0.15), 0.22)
    fx(SHOUT - max(0.2, SHOUT - BOARD['at']), hit('Snare2_rollSN_v4_rr1_Mid', length=max(0.2, SHOUT - BOARD['at'])), 0.22)
    fx(SHOUT, hit('BDrumNew_hit_v7_rr1_Sum', length=0.6), 0.50), fx(SHOUT, hit('HiHat_HitO_rr1_Mid', length=0.8), 0.30)
    for k, n in enumerate((84, 80, 77, 74, 71, 68, 65, 62, 59, 56, 53, 50, 47)):  # down the stairs
        if SHOUT + 0.06 * k < BUTTON:
            mu(SHOUT + 0.06 * k, piano.chord((n, n - 6), 0.09), 0.50)
    mu(BUTTON, sax.play(58, 0.24, bend=1.0), 0.30, 0.2), mu(BUTTON + 0.27, sax.play(53, 0.45, bend=1.5), 0.30, 0.2)
    fx(BUTTON + 0.62, hit('BDrumNew_hit_v3_rr1_Sum', length=0.3), 0.5), mu(BUTTON + 0.62, piano.chord((36, 48), 0.2), 0.5)


def clay():
    organ, pedal = Band('organ'), Band('organ pedals')
    held = lambda t, notes, ln, g: mu(t, organ.chord(notes, ln, release=0.16) * (1 + 0.16 * np.sin(np.arange(int((ln + 0.3) * a.SR)) / a.SR * 2 * np.pi * 6.2)), g)  # noqa: E731
    held(0.0, (60, 63, 67), HURT - 0.02, 0.17)
    held(HURT, (56, 60, 63, 66), WHO['at'] - HURT - 0.20, 0.24), mu(HURT, pedal.play(44, 0.9), 0.26)
    fx(HURT, a.goo(0.30, 210, 330), 0.16, 0.4)
    held(WHO['at'] - 0.10, (59, 62, 65, 68, 71), stop(WHO) - WHO['at'] + 0.12, 0.40), mu(WHO['at'] - 0.10, pedal.play(35, 0.7), 0.40)
    fx(WHO['at'] - 0.12, a.goo(0.24, 160, 520), 0.26)
    held(QW['at'] + 0.02, (60, 65), max(0.2, WORD - QW['at'] - 0.10), 0.13)
    for k in range(6):
        fx(WORD + 0.045 * k, a.plop(1, 260 + 40 * k), 0.17, -0.6 + 0.24 * k)
    for k, n in enumerate((65, 69, 72, 77, 81, 84)):  # as if somebody had won a car
        held(NAMED + 0.05 * k, (n,), max(0.15, BOARD['at'] - NAMED - 0.05 * k - 0.12), 0.18)
    mu(NAMED, pedal.play(41, 0.8), 0.26)
    held(SHOUT, (56, 59, 62, 65, 68, 71, 74), BUTTON - SHOUT, 0.52), mu(SHOUT, pedal.chord((32, 38), BUTTON - SHOUT), 0.50)
    fx(SHOUT, a.thump(), 0.55)
    fx(BUTTON, a.goo(0.26, 420, 90), 0.42), fx(BUTTON + 0.05, hit('flexatone_slap1', length=0.8), 0.22)
    held(BUTTON + 0.34, (48,), END - BUTTON - 0.50, 0.26)


def felt():
    keys = Band('electric piano')
    hot, stove, calm, melt, worth = T['lines']
    bed = ((45, (60, 64, 67, 71)), (50, (60, 64, 66, 69)), (43, (59, 62, 66, 69)), (48, (59, 62, 64, 67)))  # two, five, one: nobody in a hurry
    beat, t, i = 0.36, 0.0, 0
    while t < melt['at'] - 0.16:
        low, chord = bed[(i // 4) % 4]
        if i % 4 == 0:
            mu(t, keys.play(low, beat * 3.4), 0.42, -0.1), mu(t + 0.02, keys.chord(chord, beat * 3.2, roll=0.018), 0.34, 0.15)
        elif i % 4 == 2:
            mu(t, keys.play(low + 7, beat * 0.9), 0.30, -0.1)
        fx(t, hit('Mid_ShakerDouble_Down_rr1' if i % 2 == 0 else 'Mid_ShakerDouble_Up_rr1', length=0.2), 0.10 if i % 2 else 0.06, 0.45)
        t, i = t + beat, i + 1
    fx(stove['at'] - 0.12, a.pop(), 0.14, 0.4)
    fx(calm['at'] - 0.05, hit('windchimes_slowDesc1', length=1.8), 0.11, -0.4)
    for k in range(9):  # the pan, busy under everything
        fx(k * (melt['at'] / 9), a.noise(a.secs(0.7), 3800, 9500) * a.env(a.secs(0.7), 0.25, 3), 0.022 + 0.004 * k, -0.2)
    shout = melt['words'][-1]['at']
    mu(melt['at'] - 0.10, keys.chord((49, 55, 61, 66, 72), 0.5), 0.55)
    for k, n in enumerate((84, 81, 78, 75, 72, 69, 66, 63, 60, 57)):  # all the way down
        if shout + 0.05 * k < worth['at'] - 0.2:
            mu(shout + 0.05 * k, keys.play(n, 0.10), 0.32)
    fx(shout, a.noise(a.secs(0.9), 3000, 9500) * a.env(a.secs(0.9), 0.04, 4), 0.16)
    fx(stop(melt) - 0.05, a.goo(0.34, 380, 80), 0.34)
    mu(stop(worth) - 0.05, keys.chord((43, 59, 62, 66, 69, 74), END - stop(worth), roll=0.045), 0.46)
    fx(stop(worth) + 0.05, hit('windchimes_fastAsc1', length=0.9), 0.08, 0.3)


def doodle():
    bells = Band('chimes')
    here, change, mustard, cheese, older = T['lines']
    beat, t, i = 0.21, 0.24, 0
    fx(0.06, a.clack(1, 300), 0.42, 0.4), fx(0.10, a.noise(a.secs(0.18), 200, 1400) * a.env(a.secs(0.18), 0.01, 16), 0.20, 0.4)  # the door
    word, burn = mustard['words'][-1]['at'], older['words'][-1]['at']
    tune = (0, None, 5, 0, None, 3, -2, None)
    while t < burn - 0.12:
        quiet = mustard['at'] + mustard['dur'] * 0.45 < t < cheese['at'] - 0.10 or stop(cheese) - 0.05 < t < older['at'] + 0.1  # a drum that stops is a stare
        if not quiet:
            n = tune[i % 8]
            if n is not None:
                mu(t, hit('LogDrumLo_MedM_v2_rr1_Sum', length=0.5, tune=n), 0.55, -0.2)
            if i % 8 == 4:
                mu(t, hit('SoloClap_vl2', length=0.2), 0.20, 0.3)
            elif i % 2:
                mu(t, hit('LogDrumHi_MedM_v2_rr1_Sum', length=0.25, tune=(2, 7)[i % 4 // 2]), 0.17, 0.35)
        t, i = t + beat, i + 1
    fx(change['at'] + change['dur'] * 0.6, a.squeak(500, 700, 0.10), 0.05)  # his eyes
    for k, n in enumerate((60, 64, 67, 72)):  # behold
        mu(word - 0.04 + 0.03 * k, bells.play(n, max(0.5, cheese['at'] - word)), 0.26, -0.4 + 0.25 * k)
    fx(cheese['at'] - 0.10, a.plop(1, 200), 0.22, 0.4)
    fx(burn, hit('gong_mf', length=2.0), 0.36), fx(burn, a.thump(), 0.50)
    bite = stop(older) + 0.62
    fx(bite, a.noise(a.secs(0.10), 900, 6000) * a.env(a.secs(0.10), 0.004, 30), 0.42, 0.2)
    k = bite + 0.30
    while k < END - 0.12:
        fx(k, a.goo(0.10, 240, 170), 0.16, 0.1)
        k += 0.24


own = os.path.join(HERE, film + '.score.py')
if os.path.exists(own):
    spec = importlib.util.spec_from_file_location('own', own)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    module.play(SimpleNamespace(lines=T['lines'], END=END, stop=stop, mu=mu, fx=fx, a=a, Band=Band, hit=hit, np=np, song=song))
else:
    {'broken_letters_paper': paper, 'broken_letters_ink': ink, 'broken_letters_clay': clay, 'butter_felt': felt, 'fridge_doodle': doodle}[film]()
sf.write(os.path.join(voices, 'music.wav'), mix.bus['music'] + mix.bus['fx'], a.SR, subtype='FLOAT')  # for check_sound.py
voice, _ = sf.read(os.path.join(voices, 'voice.wav'))
mix.put('voice', 0, voice)
x = mix.finish()
sf.write(out, x / max(1, np.abs(x).max() / 0.97), a.SR)
print(film, 'music', round(float(20 * np.log10(np.sqrt((mix.bus['music'] ** 2).mean()) + 1e-9)), 1), 'dB, voice', round(float(20 * np.log10(np.sqrt((voice ** 2).mean()) + 1e-9)), 1), 'dB')
