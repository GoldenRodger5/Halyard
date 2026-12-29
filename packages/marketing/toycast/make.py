"""A toy-cast film in one command. It prints a few lines; everything long goes to OUT/*.log.

    P=../scene3d/.venv/bin/python
    $P make.py NAME OUT --voices &      records what NAME.lines.json says (25 to 40 min on 4 cores), then finds every word
    $P make.py NAME OUT --stills        one picture of every shot in OUT/stills_1.jpg ... (times are made up until the voices are done)
    $P make.py NAME OUT --stills 4.2,9  only these moments, larger
    $P make.py NAME OUT --film          pictures, sound, NAME.mp4, checks, OUT/packet for somebody fresh
    $P make.py NAME OUT --all           waits for the voices, then the film. Needs nobody

Only what changed is done again. A line whose words, voice and mood are the same keeps its recording, wherever it now
stands, and a picture that would come out the same is not drawn twice. So change the film or the lines and give --film.
"""
import argparse
import glob
import json
import math
import os
import re
import shutil
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
PLAY, ACT = (os.path.join(HERE, '../scene3d', v, 'bin/python') for v in ('.venv', '.venv-acting'))
FPS, CORES = 24, os.cpu_count() or 4


def log(o, name, cmd, **k):
    """Run it quietly. If it fails, show the end of its log and stop."""
    with open(os.path.join(o.out, name + '.log'), 'w') as f:
        if subprocess.run(cmd, cwd=k.pop('cwd', HERE), stdout=f, stderr=subprocess.STDOUT, **k).returncode:
            sys.exit(f'{name} failed:\n' + ''.join(open(f.name).readlines()[-12:])[-1500:])
    return open(f.name).read()


def spoken(who):
    """The words of a human voice's own recording, or nothing for an older voice."""
    f = os.path.join(HERE, '../scene3d/voices', who + '.txt')
    return open(f).read() if os.path.exists(f) else ''


def ready(o):
    return os.path.exists(os.path.join(o.out, 'voice', 'heard.json'))


def voices(o, lines):
    d = os.path.join(o.out, 'voice')
    os.makedirs(d, exist_ok=True)
    key = lambda l: json.dumps([l.get(k) for k in ('who', 'say', 'heat', 'wpm', 'semis', 'then')] + ([spoken(l['who'])] if spoken(l['who']) else []))
    act = ACT.replace('.venv-acting', '.venv-human') if spoken(lines[0]['who']) else ACT
    book, wav = os.path.join(d, 'said.json'), lambda i: os.path.join(d, f'{i:02d}.wav')
    want, had = [key(l) for l in lines], json.load(open(book)) if os.path.exists(book) else None
    if had and had != want:
        kept = {}
        for i, k in enumerate(had):
            if k and os.path.exists(wav(i)):
                os.rename(wav(i), wav(i) + '.old')
                kept[k] = wav(i) + '.old'
        for i, k in enumerate(want):
            if k in kept:
                shutil.copy(kept[k], wav(i))
        [os.remove(f) for f in kept.values()]
        if os.path.exists(os.path.join(d, 'heard.json')):
            os.remove(os.path.join(d, 'heard.json'))
    json.dump(want, open(book, 'w'))
    todo = [i for i in range(len(lines)) if not os.path.exists(wav(i))]
    if todo:
        if os.path.exists(os.path.join(d, 'heard.json')):
            os.remove(os.path.join(d, 'heard.json'))
        log(o, 'acting', [act, '-W', 'ignore', 'perform.py', '../toycast/' + o.name, d, '--takes', str(o.takes), '--only', ','.join(map(str, todo))], cwd=os.path.join(HERE, '../scene3d'))
    if not ready(o):
        log(o, 'hear', [act, 'hear.py', d])
    heard, plain = json.load(open(os.path.join(d, 'heard.json'))), lambda s: re.sub(r"[^a-z' ]", '', s.lower().replace('-', ' ')).split()
    off = [f'{i}: wrote "{l["say"]}", heard "{" ".join(w for w, _ in heard.get(f"{i:02d}", []))}"' for i, l in enumerate(lines) if plain(l['say'].replace('*', '')) != plain(' '.join(w for w, _ in heard.get(f'{i:02d}', [])))]
    print(f'{len(lines)} lines recorded.' + (' Heard differently (often only a number or a name):\n  ' + '\n  '.join(off) if off else ' Every word heard as written.'))


def made_up(o, lines):
    """T.json before there are voices: words at the pace asked for, mouths that move."""
    t, out, fx = 0.0, [], {}
    for l in lines:
        t += l.get('gap', 0.35)
        w = l.get('show', l['say']).replace('*', '').split()
        dur, letters, at = len(l['say'].split()) * 60 / l.get('wpm', 180) + 0.15, sum(len(q) + 1 for q in w), t
        words = []
        for q in w:
            words.append(dict(text=q, at=round(at, 3), dur=round(dur * len(q) / letters, 3)))
            at += dur * (len(q) + 1) / letters
        n = int(dur * FPS) + 1
        out.append(dict(who=l['who'], at=round(t, 3), dur=round(dur, 3), words=words, mouth=[round(0.25 + 0.5 * abs(math.sin(k * 0.62)), 2) for k in range(n)] + [0], shape=[1.0] * (n + 1)))
        for f in l.get('fx', []):
            fx.setdefault(f['name'], []).append(round((words[f['word']]['at'] if 'word' in f else t) + f.get('plus', 0), 3))
        t += dur
    json.dump(dict(T=round(t + lines[-1].get('tail', 2.4), 3), lines=out, fx=fx), open(os.path.join(o.out, 'T.json'), 'w'))


def timing(o, lines):
    if ready(o):
        log(o, 'sound', [PLAY, 'sound.py', o.name, os.path.join(o.out, 'voice'), o.out])
    else:
        made_up(o, lines)
    return json.load(open(os.path.join(o.out, 'T.json')))


def shoot(o, folder, *more, part='0/1', name='shoot'):
    return ['node', 'shoot.mjs', folder, '--film', o.name, '--timing', os.path.join(o.out, 'T.json'), '--part', part, *more]


def sheets(o, files, wide, each, stem):
    from PIL import Image, ImageDraw
    made = []
    for k in range(0, len(files), each):
        some = [Image.open(f) for f in files[k:k + each]]
        h = round(wide * some[0].height / some[0].width)
        cols = min(len(some), max(1, each // 2 if each > 4 else each))
        page = Image.new('RGB', (cols * (wide + 6), ((len(some) - 1) // cols + 1) * (h + 6)), '#fff')
        for i, p in enumerate(some):
            x, y = i % cols * (wide + 6), i // cols * (h + 6)
            page.paste(p.convert('RGB').resize((wide, h), Image.LANCZOS), (x, y))
            t = re.search(r't?(\d+(?:\.\d+)?)\.jpg', os.path.basename(files[k + i]))[1]
            ImageDraw.Draw(page).text((x + 8, y + 8), f'{float(t):.1f}s' if '.' in t else f'{int(t) / FPS:.1f}s', fill='#fff', stroke_width=3, stroke_fill='#000', font_size=22)
        made.append(os.path.join(o.out, f'{stem}_{len(made) + 1}.jpg'))
        page.save(made[-1], quality=86)
    return made


def stills(o, lines):
    timing(o, lines)
    d = os.path.join(o.out, 'stills')
    shutil.rmtree(d, ignore_errors=True)
    each = o.stills == 'each'
    log(o, 'stills', shoot(o, d, '--at', o.stills, '--scale', '0.34' if each else '0.6', '--samples', '4'))
    print(*sheets(o, sorted(glob.glob(d + '/t*.jpg')), 262 if each else 420, 10 if each else 3, 'stills'), '' if ready(o) else '(times are made up)')


def many(o, d, todo, prints=False):
    """Several browsers side by side, each with a short run of pictures and then a new one, or they fill the memory. A run that dies goes back in the pile."""
    for f in glob.glob(o.out + '/prints_*.json'):
        os.remove(f)
    size = 400 if prints else 120
    pile, going, hands, failed = [todo[k:k + size] for k in range(0, len(todo), size)], [], min(4, CORES), 0
    pile.reverse()
    k = 0
    while pile or going:
        while pile and len(going) < hands:
            run, k = pile.pop(), k + 1
            only, note = os.path.join(o.out, f'only_{k}.json'), open(os.path.join(o.out, f'draw_{k}.log'), 'w')
            json.dump(run, open(only, 'w'))
            how = ('--samples', '1', '--fine', '0.2', '--prints', os.path.join(o.out, f'prints_{k}.json')) if prints else ('--samples', '8', '--fine', '0.7')
            going.append((subprocess.Popen(shoot(o, d, *how, '--only', only), cwd=HERE, stdout=note, stderr=subprocess.STDOUT), run, note.name, only))
        time.sleep(0.5)
        for g in [g for g in going if g[0].poll() is not None]:
            going.remove(g)
            os.remove(g[3])
            if g[0].returncode:
                failed, hands = failed + 1, max(1, hands - 1)
                if failed > 5:
                    [h[0].terminate() for h in going]
                    sys.exit('drawing failed:\n' + open(g[2]).read()[-900:])
                pile.append(g[1])


def film(o, lines):
    if not ready(o):
        sys.exit('no voices yet: --voices first, or --all')
    T, d = timing(o, lines), os.path.join(o.out, 'frames')
    os.makedirs(d, exist_ok=True)
    t0, count, book = time.time(), round(T['T'] * FPS), os.path.join(o.out, 'prints.json')
    name = lambda i: os.path.join(d, f'{i:05d}.jpg')
    if o.keep:  # go on where drawing stopped
        new = json.load(open(book)) if os.path.exists(book) else {}
    else:  # a small rough version of every picture says which ones changed, also when a new line moved the rest along
        many(o, d, list(range(count)), prints=True)
        new = {k: v for f in glob.glob(o.out + '/prints_*.json') for k, v in json.load(open(f)).items()}
        had = json.load(open(book)) if os.path.exists(book) else {}
        at, old = {v: k for k, v in had.items() if os.path.exists(name(int(k)))}, d + '_old'
        shutil.rmtree(old, ignore_errors=True)
        os.rename(d, old)
        os.makedirs(d)
        a, b = (float(v) for v in o.redo.split('-')) if o.redo else (1, 0)
        for k, v in new.items():
            if not a <= int(k) / FPS <= b and (same := k if had.get(k) == v and k in at.values() else at.get(v)):
                shutil.copy(os.path.join(old, os.path.basename(name(int(same)))), name(int(k)))
        shutil.rmtree(old)
        json.dump(new, open(book, 'w'))
    todo = [i for i in range(count) if not os.path.exists(name(i))]
    print(f'{len(todo)} of {count} pictures to draw', flush=True)
    many(o, d, todo)
    mp4 = os.path.join(o.out, o.name + '.mp4')
    log(o, 'mux', ['ffmpeg', '-y', '-v', 'error', '-framerate', str(FPS), '-i', d + '/%05d.jpg', '-i', os.path.join(o.out, 'mix.wav'), '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', mp4])
    print(f'{mp4}  {T["T"]:.1f} s, drawn in {(time.time() - t0) / 60:.0f} min')
    checked(o, lines, T, d, mp4)


def checked(o, lines, T, d, mp4):
    found = log(o, 'look', [PLAY, 'look_over.py', mp4]).strip().splitlines()
    print('look_over: ' + ('; '.join(' '.join(v.split()) for v in found[:-1][:8]) or 'nothing found'))
    loud = subprocess.run(['ffmpeg', '-hide_banner', '-i', mp4, '-af', 'loudnorm=I=-14:TP=-1.5:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    loud = json.loads(loud[loud.rindex('{'):loud.rindex('}') + 1])
    print(f'loudness {float(loud["input_i"]):.1f} LUFS (aim -14), peak {float(loud["input_tp"]):.1f} dB')
    packet(o, lines, T, d)


def back(o, lines):
    """A film drawn on the Mac (on_mac.sh) comes back without sound. Here it gets it, and the usual checks."""
    T, d = timing(o, lines), os.path.join(o.out, 'frames')
    shutil.rmtree(d, ignore_errors=True)
    os.makedirs(d)
    if os.path.exists(os.path.join(o.out, 'prints.json')):
        os.remove(os.path.join(o.out, 'prints.json'))  # these pictures came through a video, a later change is drawn whole
    log(o, 'frames', ['ffmpeg', '-y', '-v', 'error', '-i', o.back, '-start_number', '0', '-q:v', '2', d + '/%05d.jpg'])
    n = len(glob.glob(d + '/*.jpg'))
    if abs(n - T['T'] * FPS) > 1.5:
        sys.exit(f'{o.back} has {n} pictures, the voices need {T["T"] * FPS:.0f}: it was drawn for other voices. --send again')
    mp4 = os.path.join(o.out, o.name + '.mp4')
    log(o, 'mux', ['ffmpeg', '-y', '-v', 'error', '-i', o.back, '-i', os.path.join(o.out, 'mix.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', mp4])
    print(f'{mp4}  {T["T"]:.1f} s')
    checked(o, lines, T, d, mp4)


def packet(o, lines, T, d):
    """What somebody who knows nothing needs to watch it: pictures in order, and what is heard."""
    p, last = os.path.join(o.out, 'packet'), len(glob.glob(d + '/*.jpg')) - 1
    shutil.rmtree(p, ignore_errors=True)
    os.makedirs(p)
    pick = [os.path.join(d, f'{min(last, round((k + 0.5) * T["T"] / 40 * FPS)):05d}.jpg') for k in range(40)]
    hold, o.out = o.out, p
    made = sheets(o, pick, 216, 10, 'sheet')
    o.out = hold
    with open(os.path.join(p, 'heard.txt'), 'w') as f:
        for n, l in zip(lines, T['lines']):
            f.write(f'{l["at"]:.1f}s {"(through a wall) " if n.get("through") else ""}{n["say"].replace("*", "")}\n')
    print('packet:', p, f'({len(made)} sheets and heard.txt)')


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('name')
    a.add_argument('out')
    a.add_argument('--voices', action='store_true')
    a.add_argument('--stills', nargs='?', const='each')
    a.add_argument('--film', action='store_true')
    a.add_argument('--all', action='store_true')
    a.add_argument('--redo', help='12.0-14.5: draw only these seconds again')
    a.add_argument('--keep', action='store_true', help='go on where drawing stopped')
    a.add_argument('--send', action='store_true', help='write NAME.timing.json, which on_mac.sh draws from')
    a.add_argument('--back', help='the silent film that came back from the Mac')
    a.add_argument('--takes', type=int, default=3)
    o = a.parse_args()
    o.out = os.path.abspath(o.out)
    os.makedirs(o.out, exist_ok=True)
    lines = json.load(open(os.path.join(HERE, o.name + '.lines.json')))
    if o.voices:
        voices(o, lines)
    if o.stills:
        stills(o, lines)
    if o.all:
        while not ready(o):
            if not subprocess.run(['pgrep', '-f', f'make.py {o.name} .*--voices'], capture_output=True).stdout:
                voices(o, lines)
            time.sleep(5)
    if o.send:
        if not ready(o):
            sys.exit('no voices yet: --voices first')
        timing(o, lines)
        shutil.copy(os.path.join(o.out, 'T.json'), os.path.join(HERE, o.name + '.timing.json'))
        print(f'{o.name}.timing.json written. Commit and push it with the film, then docs/DRAW_ON_THE_MAC.md')
    if o.back:
        o.back = os.path.abspath(o.back)
        back(o, lines)
    if o.film or o.all or o.redo:
        film(o, lines)


if __name__ == '__main__':
    main()
