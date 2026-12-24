"""Measure whether a set of recorded lines is alive or flat.

    python check_voice.py VOICE_DIR lines.json

It cannot tell a good performance from a bad one. It catches the failures an ear
would call monotone: every line at one speed, one loudness, one note, with the
same pause after each. A pass means "worth listening to", never "good".
"""
import argparse
import json
import os
import re
import sys

import numpy as np
import soundfile as sf

HOP = 0.01


def words(text):
    """The words a line says, without its directions."""
    return re.findall(r"[A-Za-z0-9'’]+", re.sub(r'\{[^}]*\}|\[[\d.]+\]|[*_]', ' ', text))


def pitch(x, sr):
    """The note of each 10 ms that has one, in semitones."""
    n, hop = int(0.04 * sr), int(HOP * sr)
    lo, hi = int(sr / 520), int(sr / 70)
    out = []
    for i in range(0, len(x) - n - hi, hop):
        a = x[i:i + n + hi]
        if np.sqrt((a ** 2).mean()) < 0.02:
            continue
        a = a - a.mean()
        size = 1 << (2 * len(a)).bit_length()
        s = np.fft.rfft(a, size)
        r = np.fft.irfft(s * np.conj(s), size)[:hi]
        k = lo + int(np.argmax(r[lo:hi]))
        if r[k] > 0.45 * r[0]:
            out.append(12 * np.log2(sr / k / 100))
    return np.array(out)


def script(line):
    """What is said, by whom, and how loud: for a `voice.py` line (a list) or a `perform.py` line (a dict)."""
    if isinstance(line, dict):
        return line['say'], line['who'], line.get('db', 0)
    return line[0], line[2] if len(line) > 2 else 'lead', 0


def measure(folder, lines):
    rows = []
    for i, line in enumerate(lines):
        x, sr = sf.read(os.path.join(folder, f'{i:02d}.wav'))
        if x.ndim > 1:
            x = x.mean(1)
        hop = int(HOP * sr)
        level = np.sqrt((x[:len(x) // hop * hop].reshape(-1, hop) ** 2).mean(1))
        loud = level > 0.08 * level.max()
        # Pauses inside a line are direction, not speed, so they are taken out.
        gap, silent = 0, 0.0
        for v in [*loud, True]:
            if v:
                silent += gap * HOP if gap * HOP > 0.15 else 0
                gap = 0
            else:
                gap += 1
        notes = pitch(x, sr)
        say, who, _ = script(line)
        n = len(words(say))
        rows.append(dict(line=i, words=n, seconds=len(x) / sr, pause=silent, wpm=60 * n / max(0.1, len(x) / sr - silent), who=who,
                         swing=float(np.percentile(notes, 90) - np.percentile(notes, 10)) if len(notes) > 8 else None, note=float(np.median(notes)) if len(notes) > 8 else None,
                         db=float(20 * np.log10(np.sqrt((x[np.repeat(loud, hop)[:len(x)].nonzero()[0]] ** 2).mean()) + 1e-9))))
    return rows


def spread(values, lo=10, hi=90):
    return float(np.percentile(values, hi) - np.percentile(values, lo)) if len(values) > 2 else 0.0


def summary(rows):
    speech = [r for r in rows if r['words'] >= 3]
    by = {}
    for r in rows:
        if r['note'] is not None:
            by.setdefault(r['who'], []).append(r['note'])
    longest = max(by.values(), key=len, default=[0])
    return dict(wpm=float(np.median([r['wpm'] for r in speech])) if speech else 0.0,
                wpm_spread=float(np.percentile([r['wpm'] for r in speech], 90) / np.percentile([r['wpm'] for r in speech], 10)) if len(speech) > 2 else 1.0,
                swing=float(np.median([r['swing'] for r in rows if r['swing'] is not None] or [0])), note_spread=spread(longest), db_spread=spread([r['db'] for r in rows]))


if __name__ == '__main__':
    a = argparse.ArgumentParser()
    a.add_argument('voices')
    a.add_argument('lines')
    o = a.parse_args()
    rows = measure(o.voices, json.load(open(o.lines)))
    for r in rows:
        print(f"{r['line']:02d} {r['who']:<12} {r['words']:>2} words {r['wpm']:>4.0f} wpm  swing {r['swing'] or 0:>4.1f}  note {r['note'] or 0:>5.1f}  {r['db']:>5.1f} dB  pause {r['pause']:.2f}")
    print(json.dumps({k: round(v, 2) for k, v in summary(rows).items()}))
