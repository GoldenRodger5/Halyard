"""Everything between the words and the finished film, in one command.

    python make.py NAME OUT --stills 0.5,2,4     voices, timing, and a sheet of pictures to look at first
    python make.py NAME OUT                      the whole film, every check, and a packet for a fresh reviewer
    python make.py NAME OUT --redo 3             act line 3 again, because it came out wrong

Run it with scene3d/.venv/bin/python. Only what changed is done again: a line is
acted again when its words or its delivery changed, and pictures are drawn again
when the drawing or the timing changed. Cartoon, paper and ink films take a
minute or two after the voices. Felt and clay take 10 to 15 seconds a picture,
12 pictures a second.
"""
import argparse
import glob
import hashlib
import json
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
STUDIO = os.path.join(HERE, '..', 'scene3d')
MODELS = os.environ.get('HALYARD_MODELS') or os.path.expanduser('~/.halyard-models')
WOOL = ('felt', 'clay')  # drawn in 3D

a = argparse.ArgumentParser()
a.add_argument('name')
a.add_argument('out')
a.add_argument('--stills', help='seconds, comma separated: draw only these')
a.add_argument('--redo', default='', help='lines to act again, by number')
a.add_argument('--takes', type=int, default=3)
a.add_argument('--tail', type=float, default=1.2, help='seconds after the last word')
a.add_argument('--width', type=int, default=540, help='3D looks only')
a.add_argument('--samples', type=int, default=10, help='3D looks only')
o = a.parse_args()
out, voice = os.path.abspath(o.out), os.path.join(os.path.abspath(o.out), 'voice')
os.makedirs(voice, exist_ok=True)
at = lambda *p: os.path.join(HERE, *p)  # noqa: E731
card = json.load(open(at(o.name + '.film.json')))
look = card.get('look') or o.name.rsplit('_', 1)[-1]
lines = json.load(open(at(o.name + '.lines.json')))


def run(*cmd, cwd=HERE, ok=(0,)):
    print('·', ' '.join(os.path.basename(str(c)) if os.path.isabs(str(c)) else str(c) for c in cmd), flush=True)
    code = subprocess.run([str(c) for c in cmd], cwd=cwd).returncode
    if code not in ok:
        sys.exit(f'stopped: {os.path.basename(str(cmd[1]))} failed')
    return code


def mark(*files):
    h = hashlib.sha256()
    for f in files:
        h.update(open(f, 'rb').read())
    return h.hexdigest()


# Voices: a sample for anybody new, then the lines that are not acted yet or were changed
new = sorted({n['who'] for n in lines if not os.path.exists(os.path.join(STUDIO, 'voices', n['who'] + '.wav'))})
if new:
    run(sys.executable, os.path.join(STUDIO, 'voices', 'make_refs.py'), os.path.join(MODELS, 'kokoro-v1.0.onnx'), os.path.join(MODELS, 'voices-v1.0.bin'), *new)
said_file = os.path.join(voice, 'said.json')
said = json.load(open(said_file)) if os.path.exists(said_file) else {}
key = lambda n: [n.get(k) for k in ('who', 'say', 'heat', 'wpm', 'semis')]  # noqa: E731
redo = {int(v) for v in o.redo.split(',') if v}
todo = [i for i, n in enumerate(lines) if i in redo or said.get(str(i)) != key(n) or not os.path.exists(os.path.join(voice, f'{i:02d}.wav'))]
if todo:
    acting = os.path.join(STUDIO, '.venv-acting', 'bin', 'python')
    if not os.path.exists(acting):
        sys.exit('no acting voices here yet: scene3d/setup.sh --acting')
    if redo and os.path.exists(at(o.name + '.lines.json')):
        print('  the same words are acted with the same dice, so change `heat` or `wpm`, or ask for more --takes, to hear something else')
    run(acting, 'perform.py', f'../flat/{o.name}', voice, '--takes', o.takes, '--only', ','.join(map(str, todo)), cwd=STUDIO)
    json.dump({str(i): key(n) for i, n in enumerate(lines)}, open(said_file, 'w'))

run(sys.executable, 'timing.py', o.name, voice, '--tail', o.tail)
timing, sound = at(o.name + '.timing.js'), os.path.join(out, 'sound.wav')
run(sys.executable, 'score.py', o.name, voice, sound)

# Pictures. A changed drawing throws the old ones away; an interrupted run carries on.
drawing = [os.path.join(STUDIO, o.name + '.py'), os.path.join(STUDIO, 'felt.py')] if look in WOOL else [at(o.name + '.js'), at(look + '.js'), at('stage.js')]
now, frames, stamp = mark(timing, *drawing) + f' {o.width} {o.samples}', os.path.join(out, 'frames'), os.path.join(out, 'drawn-from.txt')
if not o.stills and (open(stamp).read() if os.path.exists(stamp) else '') != now:
    shutil.rmtree(frames, ignore_errors=True)
    open(stamp, 'w').write(now)
film = os.path.join(out, 'film.mp4')
if look in WOOL:
    render = [sys.executable, 'render.py', o.name]
    if o.stills:
        shutil.rmtree(os.path.join(out, 'stills'), ignore_errors=True)
        run(*render, os.path.join(out, 'stills'), '--width', 270, '--samples', 6, '--at', o.stills, cwd=STUDIO)
    else:
        run(*render, frames, '--width', o.width, '--samples', o.samples, cwd=STUDIO)
        run(sys.executable, 'join.py', frames, sound, film, *(['--patches', timing, '--rich', 1.15] if look == 'felt' else []))
else:
    for old in glob.glob(os.path.join(out, 'still-*.jpg')):
        os.remove(old)
    page = f'packages/marketing/flat/film.html?{look}&{o.name}&{o.name}.timing.js'
    run('pnpm', 'mk', 'app-page', page, '--out', out, *(['--stills', o.stills] if o.stills else ['--sound', sound]), cwd=ROOT)
if o.stills:
    from PIL import Image
    pics = sorted(glob.glob(os.path.join(out, 'stills', '*.jpg')) if look in WOOL else glob.glob(os.path.join(out, 'still-*.jpg')), key=lambda f: float(os.path.basename(f)[:-4].replace('still-', '')))
    across = min(5, len(pics))
    sheet = Image.new('RGB', (across * 324, -(-len(pics) // across) * 576), (20, 20, 24))
    for i, f in enumerate(pics):
        sheet.paste(Image.open(f).convert('RGB').resize((320, 570)), (i % across * 324, i // across * 576))
    sheet.save(os.path.join(out, 'look.jpg'), quality=88)
    print('look at', os.path.join(out, 'look.jpg'))
else:
    code = run(sys.executable, os.path.join(STUDIO, 'check_film.py'), o.name, voice, '--film', film, '--packet', os.path.join(out, 'packet'), '--ears', os.path.join(MODELS, 'sherpa-onnx-whisper-base.en'), ok=(0, 1))
    print(film)
    sys.exit(code)
