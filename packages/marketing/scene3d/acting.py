"""What a character does with the rest of its body while the scene decides what it feels.

A scene poses a face and a place. That alone gives a talking sticker: two seconds of
the Onion could pass with nobody moving. This layer adds, to every pose, what an
animator adds by hand: a breath in before the line, a hit on each strong syllable, a
new attitude for each phrase, hands that say it too, and listeners who react. It
reads the recorded voices, so it is always in time with them.

A scene can hold it back with `calm` in a pose: 0 is full, 1 is none.
"""
import math

from kit import clamp, lerp, smooth

SCRIPT = []  # (start, who, mouth) in film time, set by whoever loads the voices
WHERE = {}  # the last place each character stood, so the others know where to look

# Attitudes: lean, turn, nod, sway, then both hands (None: leave them where they are)
TALK = [
    dict(roll=-0.15, yaw=0.16, pitch=0.06, x=-0.05, hl=(-1.02, -0.52, -0.02), hr=(0.62, -0.74, -0.30)),
    dict(roll=0.14, yaw=-0.14, pitch=0.12, x=0.06, hl=(-0.62, -0.74, -0.36), hr=(1.06, -0.50, 0.12)),
    dict(roll=0.02, yaw=0.04, pitch=-0.09, x=0.0, hl=(-1.02, -0.42, 0.34), hr=(1.02, -0.42, 0.34)),
    dict(roll=-0.10, yaw=-0.20, pitch=0.15, x=0.03, hl=(-0.40, -0.92, -0.18), hr=(0.96, -0.46, -0.30)),
    dict(roll=0.11, yaw=0.20, pitch=0.02, x=-0.03, hl=(-1.06, -0.36, -0.30), hr=(0.38, -0.92, 0.00)),
]
HEAR = [
    dict(roll=0.07, yaw=0.0, pitch=-0.05, x=0.02),
    dict(roll=-0.06, yaw=0.0, pitch=0.05, x=-0.02),
    dict(roll=0.02, yaw=0.0, pitch=-0.08, x=0.03),
]
PHRASE = 0.80  # seconds an attitude is held before the next


def spring(t, at, amount, rate=17.0, damp=7.0):
    """A hit that overshoots and dies away."""
    q = t - at
    return amount * math.exp(-damp * q) * math.sin(rate * q) if q > 0 else 0.0


def arrive(q, over=0.20):
    """0 to 1 in a sixth of a second, a little too far, then back."""
    if q <= 0:
        return 0.0
    return 1 - math.exp(-15 * q) * (math.cos(17 * q) + over * math.sin(17 * q))


_beats = {}


def beats(mouth):
    """Where the strong syllables are, in seconds from the start of the line, and how strong."""
    key = id(mouth)
    if key not in _beats:
        out, last = [], -9
        for i in range(1, len(mouth) - 1):
            if mouth[i] > 0.38 and mouth[i] >= mouth[i - 1] and mouth[i] > mouth[i + 1] and i - last > 4:
                out.append((max(0.0, i - 1.5) / 24, mouth[i]))
                last = i
        _beats[key] = out
    return _beats[key]


def _between(book, n, q, k):
    """The attitude at phrase `n`, `q` seconds in, on its way from the one before."""
    pick = lambda j: book[(j * 7 + k * 3 + (j * j) % 5) % len(book)]
    a, b = pick(n - 1), pick(n)
    if a is b:
        b = book[(book.index(a) + 1) % len(book)]
    u = arrive(q)
    mix = lambda x, y: tuple(lerp(i, j, u) for i, j in zip(x, y)) if isinstance(x, tuple) else lerp(x, y, u)
    return {key: mix(a[key], b[key]) for key in b}


def act(p, who, t, held, side=1.0):
    """Add the body to pose `p`. `held` is true when a hand is on a prop."""
    k = 1 - clamp(p.pop('calm', 0.0))
    if p['lid'] > 0.93:
        k *= 0.15  # asleep, or eyes screwed shut
    WHERE[who] = (p['x'], p['y'], p['z'])
    if not SCRIPT or k <= 0:
        return
    # A held attitude still travels: weight rolling slowly from side to side, each at its own pace
    w = 1.7 + 0.13 * len(who)
    p['roll'] += 0.030 * k * math.sin(w * t + len(who))
    p['yaw'] += 0.045 * k * math.sin(0.7 * w * t)
    p['x'] += 0.012 * k * math.sin(w * t + len(who) + 0.6)
    now = [(i, at, w, m) for i, (at, w, m) in enumerate(SCRIPT) if at - 0.20 <= t < at + len(m) / 24 + 0.35]
    mine = [s for s in now if s[2] == who]
    body = 0.6 if held else 1.45
    if mine:
        i, at, _, m = mine[-1]
        q, end = t - at, len(m) / 24
        on = smooth(q, -0.02, 0.10) * (1 - smooth(q, end + 0.05, end + 0.35))
        # The breath before, down and small, and the pop as the line begins
        dip = smooth(q, -0.20, -0.06) * (1 - smooth(q, -0.04, 0.05))
        p['sq'] += k * (-0.13 * dip + spring(q, -0.02, 0.17, 19, 7))
        n = int(max(0.0, q) / PHRASE)
        a = _between(TALK, n, max(0.0, q) - n * PHRASE, i)
        for key in ('roll', 'yaw', 'pitch', 'x'):
            p[key] += k * body * on * a[key]
        if not held:
            for key in ('hl', 'hr'):
                rest = p[key] or ((-0.98, -0.20, -0.52) if key == 'hl' else (0.98, -0.20, -0.52))
                p[key] = tuple(lerp(r, h, 0.85 * k * on) for r, h in zip(rest, a[key]))
        for b, loud in beats(m):
            hit = spring(q, b, loud, 16, 8)
            p['sq'] += 0.10 * k * hit
            p['pitch'] += 0.13 * k * body * hit
            p['browh'] += 0.45 * k * max(0.0, hit)
            if not held:
                p['hl'], p['hr'] = [(h[0], h[1], h[2] + 0.26 * k * hit) for h in (p['hl'], p['hr'])]
        return
    others = [s for s in now if s[2] != who]
    if others:
        i, at, w, m = others[-1]
        q = t - at
        # A small start when somebody speaks, then listening, which is not standing still
        p['sq'] += k * spring(q, 0.10, 0.11, 18, 7)
        p['browh'] += 0.25 * k * smooth(q, 0.08, 0.16) * (1 - smooth(q, 0.35, 0.6))
        n = int(max(0.0, q) / 1.05)
        a = _between(HEAR, n, max(0.0, q) - n * 1.05, i + len(who))
        on = smooth(q, 0.05, 0.25) * (1 - smooth(q, len(m) / 24, len(m) / 24 + 0.35))
        for key in ('roll', 'pitch', 'x'):
            p[key] += k * body * on * a[key]
        if w in WHERE and abs(p['lookx']) < 0.35 and p['lid'] < 0.7:
            to = WHERE[w][0] - p['x']
            p['lookx'] += 0.55 * k * on * math.copysign(min(1, abs(to)), to)


def loudness(t):
    """How hard anybody is hitting a syllable right now, 0 to about 1."""
    out = 0.0
    for at, _, m in SCRIPT:
        if at <= t < at + len(m) / 24 + 0.3:
            out = max(out, sum(max(0.0, spring(t - at, b, k, 9, 6)) for b, k in beats(m)))
    return min(out, 1.0)


def closeup(t, who):
    """A single on whoever is speaking: from the side they are talking toward, over a shoulder when there is one."""
    x, y, z = WHERE[who]
    others = [w for w in WHERE.values() if w is not WHERE[who]]
    side = 1 if sum(w[0] for w in others) / max(1, len(others)) > x else -1
    if y > 0.5:  # standing behind the others: straight on, between them
        return (x - 0.05, y - 4.4, z + 0.95), (x - 0.05, y, z + 0.62)
    return (x + 0.75 * side, y - 3.5, z + 0.95), (x + 0.10 * side, y, z + 0.66)


def speaker(t):
    """Who has the line now; a short line does not earn a cut."""
    for at, who, m in reversed(SCRIPT):
        if at - 0.06 <= t < at + len(m) / 24 + 0.12 and len(m) > 12 and who in WHERE:
            return who


def operator(loc, target, t, close=0.87, cover=False):
    """The person holding the camera: nearer than the set was built for, never quite still, leaning in on a hard word."""
    if cover and speaker(t):
        (loc, target), close = closeup(t, speaker(t)), 1.0
    k = close * (1 - 0.03 * loudness(t))
    sway = [0.022 * math.sin(1.3 * t) + 0.010 * math.sin(3.1 * t + 1), 0.0, 0.016 * math.sin(1.7 * t + 2) + 0.008 * math.sin(3.7 * t)]
    loc = tuple(b + (a - b) * k + s for a, b, s in zip(loc, target, sway))
    return loc, tuple(b + 0.35 * s for b, s in zip(target, sway))
