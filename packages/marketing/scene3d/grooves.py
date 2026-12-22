"""Small bands for Pip, on recorded instruments (see band.py). One per film, so no two films sound alike.

    g = Groove(m, beat=60 / 112, swing=0.62)
    g.noir(t0, t1)          # in film seconds; stops dead at t1
    g.sax(t, [(74, 0.2), (0, 0.1), (69, 0.5)])

A groove that stops for a joke is worth more than one that never stops.
"""
from band import Band, hit


class Groove:
    def __init__(self, m, beat, swing=0.5, level=0.5):
        self.m, self.beat, self.swing, self.level = m, beat, swing, level
        self._bands = {}

    def band(self, name):
        return self._bands.setdefault(name, None) or self._bands.update({name: Band(name)}) or self._bands[name]

    def note(self, name, t, n, length, gain, pan=0.0, **k):
        self.m.put('music', t, self.band(name).play(n, length, **k), gain * self.level, pan)

    def drum(self, t, name, gain, pan=0.0, length=0.6):
        self.m.put('music', t, hit(name, length=length), gain * self.level, pan)

    def beats(self, t0, t1):
        i = 0
        while t0 + i * self.beat < t1 - 0.05:
            yield i, t0 + i * self.beat
            i += 1

    def off(self, t):
        return t + self.beat * self.swing

    def line(self, name, t, notes, gain, pan=0.0, **k):
        """notes: (pitch, beats); pitch 0 is a rest."""
        for n, beats in notes:
            if n:
                self.note(name, t, n, beats * self.beat * 0.86, gain, pan, **k)
            t += beats * self.beat
        return t

    # ── The bands ─────────────────────────────────────────────────────────
    def noir(self, t0, t1, drums=True, walk=True):
        """An office at midnight: vibraphone, walking marimba, a hand drum with its collar up."""
        chords = ((62, 65, 69, 72), (62, 65, 70, 74), (61, 64, 67, 73), (60, 65, 69, 74))
        steps = (50, 53, 57, 56, 55, 58, 62, 58, 57, 55, 52, 49, 48, 53, 57, 53)
        for i, t in self.beats(t0, t1):
            if walk:
                self.note('marimba', t, steps[i % 16], 0.35, 0.36, -0.15)
            if i % 4 == 1:
                self.m.put('music', self.off(t), self.band('vibes').chord(chords[i // 4 % 4], 1.5 * self.beat, roll=0.012), 0.24 * self.level, 0.25)
            if drums:
                self.drum(t, 'Tumba_HitN_v2_rr%d_Sum' % (1 + i // 2 % 2), 0.30 if i % 2 == 0 else 0.10)
                if i % 2:
                    self.drum(t, 'wood_click_pp_rr1' if i % 4 == 1 else 'wood_click_pp_rr2', 0.10, 0.1)
                self.drum(self.off(t), 'Mid_ShakerLowFaster_Up_rr%d' % (1 + i % 2), 0.07, 0.4)

    def pool(self, t0, t1, low=True, full=True):
        """A hotel pool at noon: marimba on the off beats, hand drums, a shaker."""
        roots = (50, 50, 55, 55, 57, 57, 50, 52)
        chords = ((66, 69, 74), (66, 69, 74), (67, 71, 74), (67, 71, 76), (67, 73, 76), (67, 73, 76), (66, 69, 74), (66, 71, 74))
        for i, t in self.beats(t0, t1):
            bar = i // 2 % 8
            half = t + self.beat / 2
            if low:
                self.note('marimba', t, roots[bar] - (12 if i % 2 == 0 else 5), 0.4, 0.40, -0.1)
            for at in ((half,) if i % 2 else (t + self.beat * 0.75, half)):
                self.m.put('music', at, self.band('marimba').chord(chords[bar], 0.18, roll=0.004), 0.20 * self.level, 0.3)
            if full:
                self.drum(t, 'Conga_HitN_v2_rr%d_Sum' % (1 + i % 2), 0.20, -0.35)
                self.drum(half, 'Tumba_HitN_v3_rr%d_Sum' % (1 + i % 2), 0.20 if i % 2 else 0.10, -0.25)
                self.drum(t + self.beat * 0.75, 'Conga_HitN_v3_rr1_Sum', 0.10, -0.4)
            for k in range(4):
                self.drum(t + k * self.beat / 4, 'Mid_ShakerHighFaster_%s_rr%d' % ('Down' if k % 2 == 0 else 'Up', 1 + i % 2), 0.09 if k == 2 else 0.05, 0.45, 0.2)

    def chase(self, t0, t1, n=62):
        """Everybody run: hand drums in a panic under one climbing note."""
        for i, t in self.beats(t0, t1):
            for k in range(4):
                self.drum(t + k * self.beat / 4, ('Tumba', 'Conga', 'Quinto', 'Conga')[k] + '_HitN_v3_rr1_Sum', 0.24 if k == 0 else 0.15, (-1) ** k * 0.3)
            self.note('marimba', t, n - 12 + i % 6, 0.16, 0.34)
            self.note('marimba', t + self.beat / 2, n + i % 6, 0.16, 0.26)


class Orchestra:
    """Hands a film's own instruments to a score written for sound.py's four synthesized ones.

        BAND = dict(low='marimba', lead='saxello short', top='vibes', bed='bowed vibes')

    `pizz` plays low, `marimba` lead, `celesta` top and `pad` bed. Effects pass
    straight through. Give every film a band no other film has.
    """

    LEVEL = dict(low=0.62, lead=0.80, top=0.70, bed=0.55)
    LONG = dict(low=0.38, lead=0.30, top=1.10)

    def __init__(self, a, band):
        self.a, self.bands, self.cache = a, {k: Band(v) for k, v in band.items()}, {}
        self.span = {k: (min(b.notes) + b.shift, max(b.notes) + b.shift) for k, b in self.bands.items()}

    def __getattr__(self, name):
        return getattr(self.a, name)

    def _play(self, part, note, vel):
        lo, hi = self.span[part]
        while note < lo - 8:  # an octave up beats a recording dragged down until it growls
            note += 12
        while note > hi + 8:
            note -= 12
        if (part, note) not in self.cache:
            self.cache[part, note] = self.bands[part].play(note, self.LONG[part], self.LEVEL[part])
        return vel * self.cache[part, note]

    def pizz(self, note, vel=1.0):
        return self._play('low', note, vel)

    def marimba(self, note, vel=1.0):
        return self._play('lead', note, vel)

    def celesta(self, note, vel=1.0):
        return self._play('top', note, vel)

    def pad(self, notes, length, vel=1.0):
        lo = self.span['bed'][0]
        up = sorted({n + 12 * max(0, -(-(lo - 5 - n) // 12)) for n in notes})
        return self.bands['bed'].chord(up, length, vel * self.LEVEL['bed'], roll=0.02, release=0.45)
