"""Start a new 3D show: its world, its cast, its own voices and music, and a first episode that already draws.

    python new_show.py night_shift --voices lamp=am_puck:0.96,moth=af_sarah:1.06 --music "bass clarinet and brushes, slow"

Writes shows/<name>.json (the card), <name>_world.py, <name>_01.py, its lines file
and a fact file. Then change all of it: what comes out is a working skeleton with
two plain blocks on a plain floor, not a look. It refuses a voice another show uses.
"""
import argparse
import glob
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))

WORLD = '''"""The world of {title}: one set, its light, and who lives there."""
import math

import bpy

from cast import Egg
from kit import aim, ball, box, lathe, link, mat, text, track, tube

X = 0.72  # half the width of a block


class Block(Egg):
    """A square body with the shared face. Change the outline first: it is the character."""

    def skin(self, x, z, lift=0.0):
        return (x, -X - lift, z)

    def _shell(self, shell):
        box((0, 0, 0.05), (X * 2, X * 2, 2.1), shell, 0.16, self.mid)


class Set:
    def __init__(self):
        floor = mat('floor', (0.42, 0.30, 0.20), 0.7, bump=(9, 0.2))
        wall = mat('wall', (0.10, 0.26, 0.30), 0.9)
        box((0, 0, -0.25), (16, 9, 0.5), floor, 0.05)
        box((0, 4.2, 4), (16, 0.4, 9), wall, 0.05)
        # One warm key, one cool fill, and a rim behind the heads. Keep all three when you move them.
        for size, loc, at, energy, colour in ((3, (-4, -5, 6), (0, 0, 1), 620, (1.0, 0.80, 0.58)), (4, (5, -4, 4), (0, 0, 1), 220, (0.55, 0.72, 1.0)), (2, (1, 3.4, 4.5), (0, 0, 1.2), 420, (1.0, 0.88, 0.70))):
            d = bpy.data.lights.new('area', 'AREA')
            d.size, d.energy, d.color = size, energy, colour
            o = link(bpy.data.objects.new('area', d))
            o.location = loc
            aim(o, at)
        w = bpy.data.worlds.new('w')
        bpy.context.scene.world = w
        w.use_nodes = True
        w.node_tree.nodes['Background'].inputs[0].default_value = (0.05, 0.06, 0.09, 1)


class Stage:
    def __init__(self):
        self.set = Set()
{cast}
        self.all = [{members}]

    def only(self, *who):
        for c in self.all:
            c.show(c in who)
'''

EPISODE = '''"""{title}, 1. One sentence: who is in trouble, and why they cannot just leave."""
import math

from kit import Mouths, clamp, hop, lerp, settle, smooth, track
from {name}_world import Stage  # noqa: F401  render.py builds it

FPS = 24
TITLE = '{title}'
SHOW = '{name}'
FACTS = 'facts/{name}-01.md'  # or 'none', if nothing in it is a claim about the world
# What somebody who has never seen this must be able to say back. check_film holds a fresh reviewer's answers against it.
UNDERSTAND = []

LINES = [
    (0.20, 'We need to talk.'),
    (1.45, 'Oh no.'),
]
SPEAKERS = {{0: '{a}', 1: '{b}'}}
# Decibels. A shout is +4 or more, an aside -4 or less. Left empty, everybody speaks at one volume.
LOUD = {{0: -1, 1: 4}}
say = Mouths('{name}_01', LINES, SPEAKERS, lead='{a}')
PUNCH = {{'talk'}}
NOTES = []


def shot_two(s, t):
    s.only(s.{a}, s.{b})
    s.{a}.act(lambda q: dict(x=-0.8, yaw=track(q, (0, 0.5), (0.5, 0.4)), lookx=0.6, lid=0.2, open=0.34 * say(q, '{a}')), t)
    jump = hop(t, 1.45, 1.75, 0.25)
    s.{b}.act(lambda q: dict(x=0.8, yaw=-0.45, z=hop(q, 1.45, 1.75, 0.25), sq=0.12 * settle(q, 1.75), eye=lerp(1, 1.25, smooth(q, 1.4, 1.5)), lookx=-0.6, browh=smooth(q, 1.4, 1.5), open=0.34 * say(q, '{b}')), t)
    return (0, -7.2 + 0.3 * t, 1.5), (0, 0, 1.15), 42, 2.8, None


SHOTS = [('two', 0.0, 2.6, shot_two)]
END = 2.6


def score(m, a):
    """This show's own sound. Nobody else's instruments, nobody else's tune: see the card."""
    m.put('music', 0, a.pad([45, 52, 57, 60], 2.6), 0.3)
'''


def main():
    a = argparse.ArgumentParser()
    a.add_argument('name')
    a.add_argument('--voices', required=True, help='character=voice:pitch, comma separated, two or more')
    a.add_argument('--music', required=True, help='instruments, tempo and mood in one line')
    o = a.parse_args()
    if not o.name.isidentifier():
        sys.exit('the name has to work as a Python name: lower case, underscores')
    voices = {}
    for part in o.voices.split(','):
        who, voice = part.split('=')
        voice, _, pitch = voice.partition(':')
        voices[who] = [voice, float(pitch or 1)]
    if len(voices) < 2 or not all(v.isidentifier() for v in voices):
        sys.exit('name at least two characters, each a plain word')
    for p in glob.glob(os.path.join(HERE, 'shows', '*.json')):
        other = json.load(open(p))
        if other['id'] == o.name:
            sys.exit(f'{p} exists already')
        for v in voices.values():
            if any(v[0] == w[0] and abs(v[1] - w[1]) < 0.05 for w in other['voices'].values()):
                sys.exit(f'{v[0]} already speaks for {other["id"]}. Pick another voice, or move its pitch by more than 0.05')
    title = o.name.replace('_', ' ').capitalize()
    first, second = list(voices)[:2]
    shades = [(0.86, 0.62, 0.36), (0.36, 0.60, 0.72), (0.72, 0.30, 0.26), (0.46, 0.62, 0.30)]
    cast = '\n'.join(f"        self.{w} = Block('{w.capitalize()}', mat('{w} body', {shades[i % 4]}, 0.5, coat=0.2), limbs=True)" for i, w in enumerate(voices))
    files = {
        f'shows/{o.name}.json': json.dumps(dict(id=o.name, voices=voices, music=o.music), indent=1) + '\n',
        f'{o.name}_world.py': WORLD.format(title=title, cast=cast, members=', '.join(f'self.{w}' for w in voices)),
        f'{o.name}_01.py': EPISODE.format(title=title, name=o.name, a=first, b=second),
        f'{o.name}_01.lines.json': json.dumps([['We need to *talk*.', 0.95, *voices[first]], ['{pitch 2, range 1.5} Oh *no*.', 1.15, *voices[second]]]) + '\n',
        f'{o.name}_01.mouth.json': '[[], []]\n',
        f'facts/{o.name}-01.md': f'# {title}, 1\n\nEvery claim, the words of the source, and its address.\n',
    }
    for f in files:
        if os.path.exists(os.path.join(HERE, f)):
            sys.exit(f'{f} exists already')
    for f, body in files.items():
        with open(os.path.join(HERE, f), 'w') as out:
            out.write(body)
        print(f)


main()
