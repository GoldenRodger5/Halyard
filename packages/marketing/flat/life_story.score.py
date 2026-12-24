"""A vibraphone waltz like an old film, a hi-hat pedal, a needle scratch. Nobody else's instruments, nobody else's tune: see scene3d/shows/life_story.json.

The waltz belongs to the recipe. It plays while she remembers, the needle comes
off when he interrupts, and it never gets to its last chord.
"""


def play(s):
    vibes = s.Band('vibes')
    ask, autumn, number, butter, bake, hush = s.lines
    three = 0.27
    bars = ((41, (57, 60, 64), 72), (38, (57, 60, 65), 74), (43, (58, 62, 65), 77), (36, (58, 60, 64), 76))

    def waltz(start, end, bar=0):
        t, beat = start, 0
        while t < end:
            low, chord, tune = bars[(bar + beat // 3) % 4]
            left = min(1.0, end - t + 0.05)
            if beat % 3 == 0:
                s.mu(t, vibes.play(low + 12, left), 0.52, -0.25)
                s.mu(t, vibes.play(tune, left), 0.34, 0.25)
            else:
                s.mu(t, vibes.chord(chord, min(0.3, left)), 0.26, 0.05)
                s.fx(t, s.hit('HiHat_HitC_v1_rr1_Mid', length=0.12), 0.10, 0.5)
            t, beat = t + three, beat + 1
        return bar + beat // 3

    def crackle(start, end):  # the record under the memory
        n = s.a.secs(end - start)
        dust = (s.np.random.default_rng(3).random(n) > 0.99985) * 1.0
        s.fx(start, s.np.convolve(dust, s.np.hanning(24), 'same') * 0.5 + s.a.noise(n, 900, 5000) * 0.05, 0.12)

    def scratch(t):  # a needle pulled across: noise whose pitch goes up and comes back
        for d, low, high in ((0.0, 500, 2200), (0.07, 1200, 5200), (0.15, 400, 1800)):
            n = s.a.secs(0.09)
            s.fx(t + d, s.a.noise(n, low, high) * s.np.hanning(n), 0.55)

    s.fx(ask['at'] + 0.1, s.a.noise(s.a.secs(1.2), 300, 1500) * s.a.env(s.a.secs(1.2), 0.3, 2), 0.02)  # the kitchen
    crackle(autumn['at'] - 0.25, number['at'])
    bar = waltz(autumn['at'] - 0.20, number['at'] - 0.10)
    scratch(number['at'] - 0.10)
    crackle(butter['at'] - 0.15, bake['at'])
    waltz(butter['at'] - 0.12, bake['at'] - 0.12, bar)
    scratch(bake['at'] - 0.12)
    # He has guessed. Nothing plays at all until she has spoken.
    s.mu(s.stop(hush) + 0.16, vibes.play(77, 0.24), 0.24, 0.3)
    s.mu(s.stop(hush) + 0.42, vibes.chord((53, 57, 60, 63), max(0.3, s.END - s.stop(hush) - 0.45)), 0.30)
