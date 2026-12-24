"""A film that is only ever drawn (flat/pip): its words, and when each is heard.

    from drawn import film
    LINES, SHOTS, NOTES, END, cut, say = film('toon_steak')

toon_steak.lines.json is what perform.py acts, with one thing more in each entry:

    "gap"  the silence before the line, in seconds. Under 0.15 is an argument, 0.3 a normal
           turn, over 0.6 a held beat. Below zero it talks over the line before

`calm=True` gives every turn the pace of the approved Onion. The drawings do their half of it
with ZOOM, PACE and LEAD at the top of the scene file.

Times are film times. There is no story clock, because the drawings hang off the lines.
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))


class Clock:
    """The same names a `kit.Cut` has, for the tools that ask."""
    old, new = [0.0], [0.0]
    play = story = staticmethod(lambda t: t)


class Said:
    def __init__(self, lines):
        self.lines = lines


def aired(gap):
    """The calmer pace: a normal turn gets room to land, an interruption stays an interruption."""
    return gap if gap < 0 else gap + (0.10 if gap <= 0.06 else 0.18 if gap < 0.35 else 0.08)


def film(name, start=0.30, hold=2.3, calm=False):
    script = json.load(open(os.path.join(HERE, name + '.lines.json')))
    lips = json.load(open(os.path.join(HERE, name + '.mouth.json')))
    assert len(script) == len(lips), 'record every line first'
    heard, now = [], start
    for i, (n, m) in enumerate(zip(script, lips)):
        gap = n.get('gap', 0.1)
        at = now + ((aired(gap) if calm else gap) if i else 0)
        heard.append((at, n['who'], m))
        now = max(now, at + len(m) / 24)
    end = now + hold
    lines = [(at, n['say']) for (at, _, _), n in zip(heard, script)]
    return lines, [('film', 0.0, end, None)], [], end, Clock, Said(heard)
