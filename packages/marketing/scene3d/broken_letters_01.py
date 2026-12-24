"""Broken letters, 1. Q is leaving U, and has not thought about how he says his own name.

What is claimed, and where it comes from, is in facts/broken_letters-01.md.
"""
import math

from kit import Mouths, clamp, hop, lerp, settle, show, smooth, track
from broken_letters_world import Stage  # noqa: F401  render.py builds it

FPS = 24
TITLE = 'Broken letters'
SHOW = 'broken_letters'
FACTS = 'facts/broken_letters-01.md'
UNDERSTAND = [
    'Q is breaking up with U after a very long time together',
    'He is leaving for "qwerty", which is a real word in the dictionary, with a Q and no U',
    'He cannot say his own name without her, so he asks to come home, and she lets him',
]

LINES = [
    (0.15, "It's over, U."),
    (1.32, 'After seven hundred years?'),
    (3.20, 'I met someone.'),
    (4.45, 'Wait, who?'),
    (5.75, "It's... qwerty."),
    (7.47, 'That is a keyboard!'),
    (8.86, "It's a word! With a Q, and no U!"),
    (11.40, 'Fine. Then say your name. Without me.'),
    (14.40, 'Easy. My name is...'),
    (16.25, 'Kuh. Kuh...'),
    (17.95, 'Take your time.'),
    (19.90, 'Can I come home?'),
    (22.15, 'Kuh...'),
    (22.76, 'U.'),
]
SPEAKERS = {i: 'u' for i in (1, 3, 5, 7, 10, 13)}
LOUD = {0: 0, 1: 2, 2: -2, 3: 4, 4: -3, 5: 7, 6: 5, 7: -2, 8: 1, 9: -1, 10: -4, 11: -4, 12: -2, 13: -2}
say = Mouths('broken_letters_01', LINES, SPEAKERS, lead='q')
PUNCH = {'over', 'hundred', 'someone', 'who', 'qwerty', 'keyboard', 'word', 'dictionary', 'name', 'without', 'easy', 'kuh', 'time', 'home', 'q', 'wait'}
NOTES = [(1.75, 3.15, [(1.75, 'Q and U, in English:'), (1.75, 'together since about 1300')]), (22.15, 24.3, [(22.15, 'How you say Q:'), (22.76, 'kuh + U')])]

GONE = (0, 0, -9)


def blink(t, *at):
    return max(clamp(1 - abs(t - a) / 0.075) for a in at)


def props(s, case=None, keys=None, book=None):
    s.case.location = case or GONE
    s.book.location = book or GONE
    s.book.rotation_euler = (0, 0, 0.10)
    for i, k in enumerate(s.keys):
        k.location, k.rotation_euler = keys(i) if keys else (GONE, (0, 0, 0))


def row(up):
    """Six keys shoot up over his head, each a beat after the last."""
    return lambda i: ((-1.35 + 0.54 * i, 0.9, -0.6 + 3.05 * up(i)), (0, 0, 0))


# ── 1. Packed ─────────────────────────────────────────────────────────────
def shot_over(s, t):
    s.only(s.q, s.u)
    props(s, case=(-1.36, -0.45, 0))
    s.q.act(lambda q: dict(x=-0.62, yaw=track(q, (0, 0.55), (0.9, 0.40)), roll=-0.03, lookx=track(q, (0, 0.8), (0.75, 0.8), (0.9, -0.3)), lid=0.28 + 0.6 * blink(q, 0.80), browa=-0.35, browh=0.2, smile=-0.35, open=0.34 * say(q, 'q')), t)
    s.u.act(lambda q: dict(x=0.62, yaw=-0.50, lookx=-0.7, lid=track(q, (0, 0.30), (0.55, 0.30), (0.68, 0.0)), eye=1 + 0.22 * smooth(q, 0.62, 0.72), smile=track(q, (0, 0.6), (0.6, 0.6), (0.85, -0.3)), sq=0.05 * settle(q, 0.66), browh=smooth(q, 0.6, 0.7)), t)
    return (-0.12, -7.7 + 0.25 * t, 1.55), (-0.12, 0, 1.02), 41, 2.8, None


# ── 2. How long it has been ───────────────────────────────────────────────
def shot_years(s, t):
    s.only(s.u)
    props(s)
    g = 1.3
    up = smooth(t, 0.35, 0.60)
    s.u.act(lambda q: dict(x=0.1, yaw=track(q, (0, -0.35), (0.5, -0.15), (1.5, -0.30)), roll=track(q, (0, 0), (0.5, 0.09, 'back'), (1.4, -0.05)), z=hop(q, 0.40, 0.62, 0.10), eye=1.15, lid=0.05 + 0.9 * blink(q, 1.55), lookx=-0.5, looky=track(q, (0, 0), (0.6, 0.5), (1.5, 0)), browa=-0.7, browh=0.8, smile=-0.4, open=0.40 * say(g + q, 'u'), hl=lerp((-0.98, -0.2, -0.5), (-1.25, -0.4, 0.35), up), hr=lerp((0.98, -0.2, -0.5), (1.25, -0.4, 0.35), up)), t)
    return (-0.35, -5.3 + 0.12 * t, 1.25), (0.08, 0, 1.42), 41, 2.0, None


# ── 3. Someone ────────────────────────────────────────────────────────────
def shot_met(s, t):
    s.only(s.q)
    props(s)
    g = 3.2
    s.q.act(lambda q: dict(x=0, yaw=track(q, (0, 0.10), (0.7, -0.45)), pitch=0.05, lookx=track(q, (0, 0.6), (0.25, 0.6), (0.38, -0.8)), looky=-0.35, lid=0.42 + 0.5 * blink(q, 0.30), browa=-0.5, browh=0.35, smile=0.15 + 0.35 * smooth(q, 0.8, 1.1), open=0.32 * say(g + q, 'q'), hl=(-0.98, -0.70, -0.50), hr=(0.98, -0.70 + 0.07 * math.sin(q * 9), -0.45)), t)
    return (0.45, -4.4, 1.15), (0, 0, 1.0), 42, 2.0, None


# ── 4. With who ───────────────────────────────────────────────────────────
def shot_who(s, t):
    s.only(s.q, s.u)
    props(s)
    s.u.act(lambda q: dict(x=track(q, (0, 1.75), (0.22, 0.70, 'back'), (1.2, 0.66)), yaw=-0.75, roll=track(q, (0, 0.18), (0.24, -0.16, 'back'), (1.2, -0.10)), eye=1.28, lid=0, lookx=-0.8, browa=0.9, browh=-0.2, smile=-0.6, mw=0.20, open=0.42 * say(4.45 + q, 'u'), hl=(-1.0, -0.75, -0.05), hr=(1.0, -0.5, -0.30)), t)
    s.q.act(lambda q: dict(x=track(q, (0, -0.62), (0.08, -0.62), (0.24, -0.86, 'back')), yaw=track(q, (0, -0.2), (0.25, 0.5)), roll=track(q, (0.10, 0), (0.28, -0.17, 'back'), (1.1, -0.10)), lookx=0.6, eye=1.12, lid=0.1 + 0.9 * blink(q, 0.62, 0.82), browa=-0.7, browh=0.9, smile=-0.2, open=0.05), t)
    return (0.0, -6.8, 1.45), (-0.05, 0, 1.05), 42, 2.4, None


# ── 5. The other word ─────────────────────────────────────────────────────
def shot_qwerty(s, t):
    s.only(s.q)
    at = 0.78  # the word itself
    props(s, keys=row(lambda i: track(t, (at + 0.045 * i, 0), (at + 0.22 + 0.045 * i, 1, 'back'))))
    lit = smooth(t, at, at + 0.2)
    s.q.act(lambda q: dict(x=0, y=-0.2, yaw=track(q, (0, -0.35), (0.6, -0.35), (0.8, 0.0)), lookx=track(q, (0, -0.7), (0.62, -0.7), (0.74, 0)), lid=track(q, (0, 0.45), (0.6, 0.45), (0.85, 0.32)), browa=-0.4, browh=0.6 * smooth(q, 0.7, 0.85), smile=0.7 * smooth(q, 0.8, 1.2), teeth=1, open=0.32 * say(5.6 + q, 'q'), hl=lerp((-0.98, -0.2, -0.5), (-1.30, -0.25, 0.10), lit), hr=lerp((0.98, -0.2, -0.5), (1.30, -0.25, 0.10), lit)), t)
    return (0, lerp(-6.0, -7.6, smooth(t, 0.55, 0.95)), 1.45), (0, 0, lerp(1.10, 1.50, smooth(t, 0.55, 0.95))), 36, 3.5, None


# ── 6. That is a keyboard ─────────────────────────────────────────────────
def shot_keyboard(s, t):
    s.only(s.u)
    props(s)
    s.u.act(lambda q: dict(x=0, y=-0.25 * smooth(q, 0.1, 0.5), pitch=track(q, (0, 0), (0.45, 0.13, 'back')), roll=0.035 * math.sin(q * 46) * smooth(q, 0.35, 0.5), eye=1.35, pupil=0.75, lid=0, browa=track(q, (0, -0.5), (0.35, 1.0)), browh=0.3, smile=-0.7, mw=0.25, teeth=1, open=0.62 * say(7.45 + q, 'u'), hl=(-1.18, -0.55, 0.42 + 0.10 * math.sin(q * 30)), hr=(1.18, -0.55, 0.42 - 0.10 * math.sin(q * 30))), t)
    return (0.12, -4.5 + 0.45 * smooth(t, 0.2, 0.6), 0.80), (0, 0, 0.98), 38, 2.0, None


# ── 7. Proof ──────────────────────────────────────────────────────────────
def shot_word(s, t):
    s.only(s.q, s.u)
    land = 1.30
    props(s, book=(0.0, -0.95, track(t, (land - 0.32, 4.6), (land, 0.0, 'in')) + 0.07 * abs(settle(t, land)) * (t > land)))
    s.q.act(lambda q: dict(x=-1.0, yaw=0.45, z=hop(q, land, land + 0.24, 0.22), roll=-0.10 * math.sin(clamp(q / 0.5) * math.pi), eye=1.18, lid=0.04, lookx=track(q, (0, 0.8), (1.5, 0.8), (1.65, 0.3)), browa=0.7, browh=0.1, smile=track(q, (0, -0.5), (1.5, -0.5), (1.8, 0.6)), mw=0.21, open=0.52 * say(8.85 + q, 'q'), hr=track(q, (0, (0.98, -0.2, -0.5)), (0.20, (1.15, -0.6, 0.55), 'back'), (1.05, (1.15, -0.6, 0.55)), (land, (1.05, -0.75, -0.35), 'in'))), t)
    s.u.act(lambda q: dict(x=1.02, yaw=-0.40, z=hop(q, land, land + 0.30, 0.34), sq=0.08 * settle(q, land + 0.30), eye=1.1 + 0.2 * smooth(q, land, land + 0.08), lid=0.10, lookx=-0.6, looky=track(q, (land - 0.3, 0), (land - 0.2, 0.9), (land + 0.1, -0.9)), browa=track(q, (0, 0.8), (land, 0.8), (land + 0.1, -0.3)), browh=smooth(q, land, land + 0.1), smile=-0.5, open=0.3 * smooth(q, land, land + 0.08)), t)
    jolt = 0.05 * settle(t, land, speed=50, damp=9) if t > land else 0
    return (0, -7.4, 1.55 + jolt), (0, 0, 0.98 + jolt), 40, 3.0, None


# ── 8. Then say it ────────────────────────────────────────────────────────
def shot_fine(s, t):
    s.only(s.u)
    props(s)
    s.u.act(lambda q: dict(x=0, yaw=track(q, (0, 0.55), (0.75, 0.55), (1.05, 0.0)), roll=track(q, (1.7, 0), (2.4, 0.08)), lid=track(q, (0, 0.95), (0.35, 0.95), (0.55, 0.50), (1.9, 0.50), (2.3, 0.62)), lookx=track(q, (0, 0.5), (0.8, 0.5), (0.95, 0)), browa=track(q, (0, 0), (1.0, 0.25)), browr=track(q, (1.6, 0.25), (2.0, 0.9)), browh=0.1, smile=track(q, (0, -0.2), (1.9, -0.1), (2.6, 0.55)), open=0.28 * say(11.05 + q, 'u'), hl=(-1.04, -0.55, -0.42), hr=(1.04, -0.55, -0.42)), t)
    push = smooth(t, 0.3, 2.9)
    return (0, lerp(-5.4, -4.4, push), 1.15), (0, 0, lerp(1.08, 0.98, push)), 42, 2.0, None


# ── 9. Easy ───────────────────────────────────────────────────────────────
def shot_try(s, t):
    s.only(s.q)
    props(s)
    a, b = 2.02, 2.60  # each attempt
    strain = max(smooth(t, a - 0.25, a) * (1 - smooth(t, a + 0.25, a + 0.4)), smooth(t, b - 0.12, b) * (1 - smooth(t, b + 0.62, b + 0.85)))
    s.q.act(lambda q: dict(x=0, yaw=0.12, sq=track(q, (0, 0), (0.35, 0.07, 'back'), (1.4, 0.05), (1.8, 0)) - 0.06 * strain, roll=0.030 * strain * math.sin(q * 58), pitch=-0.05 + 0.10 * strain + 0.10 * smooth(q, 2.55, 2.7), eye=1 + 0.18 * strain, pupil=1 - 0.3 * strain, lid=track(q, (0, 0.35), (1.5, 0.35), (1.7, 0.0)) + 0.9 * blink(q, 1.62, 3.45), lookx=track(q, (0, 0.5), (1.45, 0.5), (1.6, -0.5), (1.9, 0), (3.2, 0), (3.4, 0.7)), browa=track(q, (0, 0.2), (1.5, 0.2), (1.75, -0.8)), browh=track(q, (0, 0.4), (1.7, 0.4), (2.0, 1.0)), smile=track(q, (0, 0.7), (1.4, 0.7), (1.7, -0.3)), mw=lerp(0.18, 0.12, strain), open=0.40 * say(14.15 + q, 'q'), hl=track(q, (0, (-1.02, -0.6, -0.40)), (1.5, (-1.02, -0.6, -0.40)), (1.9, (-1.12, -0.5, -0.25)), (2.5, (-1.12, -0.5, -0.25)), (2.7, (-1.10, -0.6, 0.45), 'back')), hr=track(q, (0, (1.05, -0.3, -0.35)), (1.6, (1.05, -0.3, -0.35)), (1.95, (1.12, -0.5, -0.25)), (2.5, (1.12, -0.5, -0.25)), (2.7, (1.10, -0.6, 0.45), 'back'))), t)
    return (-0.2, lerp(-5.2, -4.2, smooth(t, 1.3, 2.9)), 1.10), (0, 0, 0.98), 42, 2.0, None


# ── 10. No hurry ──────────────────────────────────────────────────────────
def shot_time(s, t):
    s.only(s.q, s.u)
    props(s)
    s.u.act(lambda q: dict(x=0.30, y=-0.9, yaw=0.30, roll=0.04, lid=0.58 + 0.4 * blink(q, 1.75), lookx=0.45, looky=track(q, (0, 0.1), (1.3, 0.1), (1.6, -0.2)), browh=0.25, smile=0.45, open=0.26 * say(17.85 + q, 'u'), hr=(0.72, -1.02, 0.10 + 0.03 * math.sin(q * 5))), t)
    s.q.act(lambda q: dict(x=-1.02, y=1.0, yaw=0.45, eye=1.2, pupil=0.8, lid=0, lookx=0.6, browa=-0.8, browh=1, smile=-0.3, sq=-0.04, open=0.12 + 0.06 * math.sin(q * 11), roll=0.02 * math.sin(q * 40)), t)
    return (0.25, -5.8, 1.35), (-0.10, 0, 1.02), 42, 1.8, None


# ── 11. Home ──────────────────────────────────────────────────────────────
def shot_home(s, t):
    s.only(s.q, s.u)
    at = lambda q: track(q, (0, -1.95), (0.85, -0.62), (3, -0.62))
    going = lambda q: 1 - smooth(q, 0.70, 0.85)
    props(s, case=(at(t - 0.06) - 0.74, -0.30, 0.05 * abs(math.sin(t * 9 - 0.5)) * going(t)))
    s.q.act(lambda q: dict(x=at(q), z=0.06 * abs(math.sin(q * 9)) * going(q), yaw=0.50, pitch=0.10, roll=0.05, lid=0.30 + 0.65 * blink(q, 1.80), lookx=0.6, looky=track(q, (0, -0.8), (0.3, -0.8), (0.5, 0.3)), eye=1.15, browa=-1.0, browh=0.7, smile=-0.45, mw=0.12, open=0.28 * say(19.55 + q, 'q')), t)
    s.u.act(lambda q: dict(x=0.88, yaw=track(q, (0, 0.50), (1.55, 0.50), (1.85, -0.35)), lid=track(q, (0, 0.62), (1.5, 0.62), (1.8, 0.42)), lookx=track(q, (0, 0.5), (1.35, 0.5), (1.50, -0.9), (1.9, -0.5)), browr=track(q, (1.4, 0.1), (1.8, 0.8)), browh=0.15, smile=0.05, hl=(-1.04, -0.55, -0.42), hr=(1.04, -0.55, -0.42)), t)
    return (-0.12, -7.6 + 0.12 * t, 1.50), (-0.12, 0, 0.98), 41, 2.8, None


# ── 12. Together, it is a name ────────────────────────────────────────────
def shot_name(s, t):
    s.only(s.q, s.u)
    props(s, case=(-1.36, -0.30, 0))
    hit = 0.34  # she bumps up against him, and the two letters read as one
    s.u.act(lambda q: dict(x=track(q, (0.05, 1.15), (hit, 0.47, 'in')), yaw=0, roll=track(q, (0, 0), (0.18, 0.10), (hit, 0.06), (hit + 0.12, 0, 'back')), lid=track(q, (0, 0.40), (1.75, 0.40), (1.9, 0.95), (2.05, 0.40)), lookx=track(q, (0, -0.7), (0.9, -0.7), (1.0, 0), (1.7, 0), (1.8, -0.6)), browh=0.3, smile=track(q, (0, 0.2), (1.7, 0.4), (2.0, 0.85)), open=0.30 * say(21.75 + q, 'u')), t)
    s.q.act(lambda q: dict(x=-0.47 + 0.05 * settle(q, hit), yaw=0, roll=-0.07 * settle(q, hit), eye=1.12, lid=track(q, (0, 0.25), (1.55, 0.05), (1.9, 0.30)) + 0.6 * blink(q, 0.40), lookx=track(q, (0, 0.6), (0.35, 0), (1.05, 0), (1.2, 0.8)), browa=track(q, (0, -0.9), (1.7, -0.6), (1.95, -0.1)), browh=0.7, smile=track(q, (0, -0.4), (1.4, -0.3), (1.9, 0.8)), open=0.34 * say(21.75 + q, 'q'), teeth=1), t)
    return (-0.08, lerp(-6.8, -6.1, smooth(t, 0.4, 2.2)), 1.40), (-0.06, 0, 1.02), 42, 2.8, None


SHOTS = [
    ('over', 0.0, 1.30, shot_over),
    ('years', 1.30, 3.20, shot_years),
    ('met', 3.20, 4.45, shot_met),
    ('who', 4.45, 5.60, shot_who),
    ('qwerty', 5.60, 7.45, shot_qwerty),
    ('keyboard', 7.45, 8.85, shot_keyboard),
    ('word', 8.85, 11.05, shot_word),
    ('fine', 11.05, 14.15, shot_fine),
    ('try', 14.15, 17.85, shot_try),
    ('time', 17.85, 19.55, shot_time),
    ('home', 19.55, 21.75, shot_home),
    ('name', 21.75, 24.30, shot_name),
]
END = 24.3


def score(m, a):
    """An upright bass that knew this was coming, and a clock in a cold room."""
    mu = lambda t, x, g=1.0, p=0.0: m.put('music', t, x, g, p)
    fx = lambda t, x, g=1.0, p=0.0: m.put('fx', t, x, g, p)
    bass = lambda t, notes, gap, g=0.34: [mu(t + i * gap, a.pizz(n), g, -0.15) for i, n in enumerate(notes) if n]
    for t in (0.0, 0.62, 3.2, 3.82):
        fx(t, a.tick(), 0.12, 0.4)
    bass(0.05, (33, 0, 36, 35), 0.31), bass(1.35, (33, 36, 40, 45, 43, 40), 0.29)
    bass(3.25, (31, 0, 30, 0), 0.31, 0.26)
    fx(4.45, a.whoosh(0.28, 300, 2600), 0.34, 0.5), fx(4.68, a.thump(), 0.34), fx(4.72, a.squeak(700, 380, 0.16), 0.10, -0.4)
    for i in range(6):  # six keys, landing as they are typed
        fx(6.50 + 0.045 * i, a.clack(1, 1500 + 130 * (i % 3)), 0.42, -0.5 + 0.2 * i)
    mu(6.45, a.pad([57, 61, 64, 68], 1.0), 0.42)
    bass(7.47, (45, 44, 45, 44, 45, 46, 47), 0.19, 0.20)
    bass(8.88, (49, 0, 48, 0, 47, 0, 46), 0.17, 0.22)
    fx(9.82, a.whoosh(0.34, 200, 1800), 0.26), fx(10.15, a.thump(), 0.85), fx(10.16, a.clack(1, 240), 0.45), fx(10.22, a.noise(a.secs(0.5), 300, 2400) * a.env(a.secs(0.5), 0.02, 9), 0.10)
    bass(12.10, (33, 0, 32, 0, 31), 0.40, 0.26)
    # Nothing under his name but the clock
    mu(14.25, a.pizz(45), 0.30), mu(14.60, a.pizz(52), 0.26), mu(14.95, a.pizz(57), 0.24)
    for t in (15.65, 16.27, 16.89, 17.51, 18.13, 18.75, 19.37):
        fx(t, a.tick(), 0.20, 0.4)
    for i in range(5):
        fx(19.55 + i * 0.17, a.clack(1, 500 + 60 * (i % 2)), 0.10, -0.6 + 0.06 * i)
    mu(19.85, a.pad([45, 52, 57, 60], 2.2), 0.36)
    fx(22.09, a.clack(1, 700), 0.45), fx(22.09, a.thump(), 0.30)  # two tiles, side by side again
    mu(23.10, a.pad([41, 48, 57, 60, 64], 1.2), 0.40), bass(23.10, (29, 36, 41, 45), 0.20, 0.36), mu(23.75, a.celesta(81), 0.12)
