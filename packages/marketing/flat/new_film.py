"""Start a film in felt or in the quick cartoon: its lines, its cast, its own band, and pictures that already draw.

    python new_film.py meeting --look doodle --voices dana=af_kore:1.02,rob=am_michael:0.94 --music "log drum, a bored tuba"

Then write the joke in meeting.lines.json, the pictures in meeting.js (or
scene3d/meeting.py for felt), the band in meeting.score.py, and run

    python make.py meeting OUT --stills 0.5,2,4      look first
    python make.py meeting OUT                       the film, and every check

What comes out is two plain people on a plain floor. It proves the machinery and
nothing else: change the outlines, the room and the light before showing anybody.
"""
import argparse
import glob
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
STUDIO = os.path.join(HERE, '..', 'scene3d')

DOODLE = '''/** One sentence: who is in trouble, and why they cannot just leave. */
/* global W, H, G, L, ease, held, voice, blink, Pad, person, face, words */
const [first, answer] = L;
const CUT = answer.at - 0.10; // the picture changes just before the voice does
window.END = window.TIMING.end;
const {A} = { skin: '#f3b083', shade: '#e39a6c', shirt: '#4b7bec', hair: 'spikes', hairColor: '#3a2436' };
const {B} = { skin: '#8d5a3b', shade: '#7a4b30', shirt: '#ffc928', hair: 'bun', hairColor: '#1d1420' };

function room(g, p, wall = '#7fb6a4', floor = '#e9d9b8') {
  g.fillStyle = wall; g.fillRect(0, 0, W, H);
  g.fillStyle = floor; g.fillRect(0, 1180, W, H);
  p.line([[-20, 1180], [W + 20, 1180]], 12);
}

const shots = {
  two(g, p, t) {
    room(g, p);
    person(p, 300, 430, 1.05, { ...{A}, talk: voice(t, '{a}'), look: [0.8, 0], lid: blink(t, 0.9) ? 1 : 0.4 });
    person(p, 760, 430, 1.05, { ...{B}, talk: voice(t, '{b}'), look: [-0.8, 0], lid: 0.5 });
  },
  close(g, p, t) { // the face is the joke, so get close and hold it
    room(g, p);
    const near = ease(t, CUT, CUT + 0.4);
    person(p, 480, 300, 2.4 + 0.15 * near, { ...{B}, talk: voice(t, '{b}'), look: [-0.7, 0.1], lid: 0.3, brow: 0.8, mood: -0.7 });
  },
};

window.seek = (time) => {
  const t = held(time, 15), g = G;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, W, H);
  shots[t < CUT ? 'two' : 'close'](g, new Pad(g, Math.floor(t * 8 + 1e-6)), t);
  words(g, time);
};
'''

FELT = '''"""One sentence: who is in trouble, and why they cannot just leave.

    python ../flat/make.py {name} OUT
"""
import math

from felt import FPS, Arm, Face, Voices, fuzz, lump, plain, room_lights, stitches, wool  # noqa: F401  render.py reads FPS
from kit import ball, box, empty, lerp, settle, smooth, track

VOICES = Voices('{name}')
FIRST, ANSWER = VOICES.lines
END, say = VOICES.end, VOICES.mouth


class Friend:
    """A felt body, a face sewn on the front, two arms. Change `body` first: the outline is the character."""

    def __init__(self, name, body, at, front, threads):
        self.g = empty(name, None, at)
        self.at, self.front = at, front
        body.parent = self.g
        self.body = fuzz(lump(body, 0.05, 0.05), 5000, 0.055)
        self.face = Face(self.g, *threads)
        self.arms = [Arm(self.g, body.data.materials[0]) for _ in (0, 1)]

    def pose(self, talk, turn=0.0, squash=0.0, up=(0, 0), **mood):
        """`up` lifts the left and the right hand, 0 to 1. `mood` goes to Face.set."""
        self.g.rotation_euler = (0, 0, turn)
        self.g.scale = (1 + squash * 0.4, 1 + squash * 0.4, 1 - squash)
        self.face.g.location = self.front
        self.face.set(talk, **mood)
        for arm, s, k in zip(self.arms, (-1, 1), up):
            arm.set((s * 0.50, -0.10, 0.70), (s * lerp(0.80, 0.86, k), lerp(-0.30, -0.35, k), lerp(0.35, 1.45, k)), 0.10 * s)


class Stage:
    def __init__(self):
        bead, thread = plain('bead', (0.004, 0.004, 0.006), 0.05, 1.0), wool('thread', (0.90, 0.84, 0.70))
        dark, cheek = wool('dark thread', (0.05, 0.022, 0.022)), wool('cheek', (0.86, 0.22, 0.20))
        threads = bead, thread, cheek, dark
        self.{a} = Friend('{a}', box((0, 0, 0.75), (1.0, 0.8, 1.5), wool('{a}', (0.90, 0.36, 0.10)), 0.2), (-0.75, 0, 0), (0, -0.43, 0.95), threads)
        self.{b} = Friend('{b}', ball((0, 0, 0.70), (0.62, 0.52, 0.72), wool('{b}', (0.20, 0.42, 0.62))), (0.80, 0.1, 0), (0, -0.53, 0.85), threads)
        fuzz(box((0, -2.5, -0.15), (12, 9, 0.30), wool('table', (0.70, 0.62, 0.50), 0.5), 0.05), 9000, 0.06)
        fuzz(box((0, 2.0, 3), (12, 0.3, 8), wool('wall', (0.42, 0.14, 0.16), 0.4), 0.05), 7000, 0.07)
        stitches([(-5, 1.83, 0.5), (5, 1.83, 0.5)], thread, None, 0.34, 0.035)
        room_lights()

    def pose(self, t):
        """Everything is a function of the moment, so any picture can be drawn alone."""
        shock = track(t, (ANSWER['at'] - 0.1, 0.0), (ANSWER['at'] + 0.1, 1.0, 'back'))
        self.{a}.pose(say(t, '{a}'), turn=0.25, smile=0.3, shut=1 if abs(t - 0.9) < 0.07 else 0)
        self.{b}.pose(say(t, '{b}'), turn=-0.25, squash=0.1 * settle(t, ANSWER['at']), up=(shock, shock), smile=-1, brow=1.4 * shock, wide=1 + 0.3 * shock)


CUT = ANSWER['at'] - 0.10


def shot_two(s, t):
    s.pose(t)
    return (0, -8.0 + 0.3 * smooth(t, 0, CUT), 2.4), (0, 0, 1.0), 45, 3.0, 7.4


def shot_close(s, t):
    g = CUT + t
    s.pose(g)
    return (0.70, -5.0 + 0.05 * math.sin(g), 1.8), (0.70, 0, 1.0), 45, 2.6, 4.6


SHOTS = [('two', 0.0, CUT, shot_two), ('close', CUT, END, shot_close)]
'''

SCORE = '''"""{music}. Nobody else's instruments, nobody else's tune: see scene3d/shows/{name}.json."""


def play(s):
    first, answer = s.lines
    # A quiet bed that stops dead before the line that matters. Replace it: this one is only here to prove the wiring.
    t, i = 0.0, 0
    while t < answer['at'] - 0.15:
        s.fx(t, s.hit('wood_click_pp_rr%d' % (1 + i % 2)), 0.20, 0.3)
        t, i = t + 0.30, i + 1
    s.fx(answer['at'] - 0.05, s.a.thump(), 0.40)
'''


def main():
    a = argparse.ArgumentParser()
    a.add_argument('name')
    a.add_argument('--look', required=True, choices=['doodle', 'felt'], help='for paper, ink or clay copy the files of the sample film')
    a.add_argument('--voices', required=True, help='character=voice:pitch, comma separated. Two, to start with')
    a.add_argument('--music', required=True, help='instruments and mood in one line')
    o = a.parse_args()
    if not o.name.isidentifier():
        sys.exit('the name has to work as a Python name: lower case, underscores')
    voices = {}
    for part in o.voices.split(','):
        who, voice = part.split('=')
        voice, _, pitch = voice.partition(':')
        voices[who] = [voice, float(pitch or 1)]
    if len(voices) != 2 or not all(v.isalpha() and v.islower() for v in voices):
        sys.exit('name two characters, each one lower case word. Add more in the files afterwards')
    for p in glob.glob(os.path.join(STUDIO, 'shows', '*.json')):
        other = json.load(open(p))
        for v in voices.values():
            if any(v[0] == w[0] and abs(v[1] - w[1]) < 0.05 for w in other['voices'].values()):
                sys.exit(f'{v[0]} already speaks for {other["id"]}. Pick another voice, or move its pitch by more than 0.05')
    first, second = voices
    fill = lambda s: s.replace('{name}', o.name).replace('{music}', o.music[0].upper() + o.music[1:]).replace('{a}', first).replace('{b}', second).replace('{A}', first.upper()).replace('{B}', second.upper())  # noqa: E731
    line = lambda who, say, heat, wpm, db, gap: {'who': f'{who}_{o.name}', 'say': say, 'heat': heat, 'wpm': wpm, 'db': db, 'gap': gap, 'show': say}  # noqa: E731
    files = {
        os.path.join(HERE, o.name + '.lines.json'): json.dumps([line(first, 'We need to talk about the thing.', 0.5, 180, 0, 0.3), line(second, 'Which thing?', 0.9, 200, 4, 0.1)], indent=1) + '\n',
        os.path.join(HERE, o.name + '.film.json'): json.dumps({'show': o.name, 'look': o.look, 'facts': 'none', 'understand': []}, indent=1) + '\n',
        os.path.join(HERE, o.name + '.score.py'): fill(SCORE),
        os.path.join(STUDIO, 'shows', o.name + '.json'): json.dumps({'id': o.name, 'voices': voices, 'music': o.music, 'style': o.look}, indent=1) + '\n',
        (os.path.join(HERE, o.name + '.js') if o.look == 'doodle' else os.path.join(STUDIO, o.name + '.py')): fill(DOODLE if o.look == 'doodle' else FELT),
    }
    for f in files:
        if os.path.exists(f):
            sys.exit(f'{f} exists already')
    for f, body in files.items():
        with open(f, 'w') as out:
            out.write(body)
        print(os.path.relpath(f, os.path.join(HERE, '..')))
    cast_file = os.path.join(STUDIO, 'voices', 'cast.json')
    cast = json.load(open(cast_file))
    cast.update({f'{w}_{o.name}': v for w, v in voices.items()})
    with open(cast_file, 'w') as out:
        json.dump(cast, out, indent=1)


main()
