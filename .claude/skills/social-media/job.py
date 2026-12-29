#!/usr/bin/env python3
"""One post, one folder. The files the Halyard site reads and the checks before the owner looks.

    job.py new DIR --words "..." --platforms tiktok,x [--app ID] [--kind K] [--look L] [--seconds N]
    job.py brief DIR                      what was asked, which rules apply, where the app's kit is
    job.py status DIR film 60 "Drawing the second shot" [--left 12]     (minutes, when you really know)
    job.py ask DIR "Which ending?" "He keeps it*" "She takes it"     (* marks yours)
    job.py finish DIR                     measures every file in result.json, adds the checks
    job.py check DIR                      are the files in the shape the site expects
    job.py phone FILM OUT.jpg [--on tiktok,youtube]   what each app covers, over stills
    job.py fail DIR "why, in plain words"
    job.py catalog [looks|kinds|platforms]      job.py kit APP      job.py look-card

Only the standard library, and ffmpeg for the two that look at films. No network.
"""
import argparse
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
STATES = ('working', 'question', 'done', 'failed')
RESULTS = ('pass', 'warn', 'fail')
CARD = {'id': str, 'name': str, 'feels_like': list, 'made_of': list, 'light': str, 'colour': str, 'line': str, 'movement': str, 'camera': str, 'sound': str, 'never': list, 'good_for': list, 'method': str, 'start_from': list, 'quality': str, 'limits': str, 'sample': (str, type(None)), 'minutes': (int, float)}


def catalog():
    return json.loads((HERE / 'catalog.json').read_text())


def read(d, name, default=None):
    p = Path(d) / name
    return json.loads(p.read_text()) if p.exists() else default


def write(d, name, data):
    """Whole or not at all: the site may be reading."""
    p = Path(d) / name
    q = p.with_name(p.name + '.part')
    q.write_text(json.dumps(data, indent=1, ensure_ascii=False) + '\n')
    os.replace(q, p)


def status(d, state, step, percent, says, **more):
    write(d, 'status.json', {'state': state, 'step': step, 'percent': int(percent), 'says': says, **more, 'updated': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())})


def kit(app):
    """By folder, or by the name inside: an app that was renamed keeps its old folder."""
    places = [os.environ.get('HALYARD_KITS'), '~/.halyard-models/studio/app-kits', '~/.halyard-models/studio/kits', '/mnt/project-files/app-kits']
    want = re.sub(r'\W', '', app).lower()
    want = catalog()['renamed'].get(want, want)
    for root in (Path(x).expanduser() for x in places if x):
        if (p := root / want / 'kit.json').is_file():
            return p
        for p in sorted(root.glob('*/kit.json')):
            k = json.loads(p.read_text())
            if want in (re.sub(r'\W', '', str(k.get(f, ''))).lower() for f in ('id', 'name')):
                return p
    return None


def rules():
    """The shared instructions, with their header read."""
    out = {}
    for p in sorted((HERE / 'instructions').glob('*.md')):
        m = re.match(r'---\nid: (.+)\nwhen: (.+)\n---\n', p.read_text())
        if not m:
            sys.exit(f'{p.name} has no id and when')
        out[m[1]] = (m[2], p)
    return out


def find(rows, want):
    return next((r for r in rows if want and want.lower() in (r['id'], r['name'].lower())), None)


# ── what the site expects ─────────────────────────────────────────────────
PAGE = ('Where it comes from', 'What makes it look great', 'Light', 'Backgrounds', 'Movement', 'Materials', 'What gives it away as badly made', 'With our tools')


def card_faults(c, cat):
    out = [f'look card: {k} is missing or the wrong kind' for k, t in CARD.items() if k not in c or not isinstance(c[k], t)]
    if out:
        return out
    for k in ('feels_like', 'good_for'):
        out += [f'look card: {k} "{w}" is not one of the filter words' for w in c[k] if w not in cat['words'][k]]
    if c['method'] not in cat['words']['method']:
        out.append(f'look card: method "{c["method"]}" is unknown')
    if c['quality'] not in ('proven', 'tested', 'new'):
        out.append('look card: quality is proven, tested or new')
    return out


def catalog_faults(cat):
    out, ids = [], [p['id'] for p in cat['platforms']]
    for c in cat['looks']:
        out += [f'{c.get("id")}: {x}' for x in card_faults(c, cat)]
        page = HERE / 'looks' / f'{c.get("id")}.md'
        if not page.exists():
            out.append(f'{c.get("id")}: has no page in looks/')
        else:
            out += [f'{c["id"]}: its page says nothing about "{h}"' for h in PAGE if f'**{h}' not in page.read_text()]
    known = rules()
    for k in cat['kinds']:
        out += [f'kind {k["id"]}: no instructions called {i}' for i in k['instructions'] if i not in known]
        out += [f'kind {k["id"]}: no platform called {p}' for p in k['platforms'] if p not in ids]
        out += [f'kind {k["id"]}: "{g}" is not a filter word' for g in k['good_for'] if g not in cat['words']['good_for']]
    for p in sorted((HERE / 'templates').glob('*.json')):
        t = json.loads(p.read_text())
        blanks = set(re.findall(r'\{(\w+)\}', t['words']))
        if blanks != {b['id'] for b in t['blanks']}:
            out.append(f'template {p.stem}: the blanks in its words and its list differ')
        if not find(cat['kinds'], t['kind']) or (t['look'] and not find(cat['looks'], t['look'])):
            out.append(f'template {p.stem}: unknown kind or look')
        out += [f'template {p.stem}: no platform called {x}' for x in t['platforms'] if x not in ids]
    return out


def job_faults(d):
    cat, out = catalog(), []
    ids = {p['id'] for p in cat['platforms']}
    r = read(d, 'request.json')
    if not r:
        return ['request.json is missing']
    if not (r.get('words') or '').strip():
        out.append('request: words are empty')
    if 'app' not in r:
        out.append('request: app is missing (null is fine)')
    if not r.get('platforms') or set(r['platforms']) - ids:
        out.append(f'request: platforms must be some of {", ".join(sorted(ids))}')
    if r.get('stop_after') not in (None, 'plan', 'rough', 'look'):
        out.append('request: stop_after is plan, rough, look or null')
    if r.get('look_card'):
        out += card_faults(r['look_card'], cat)
    if (c := read(d, 'look.json')):
        out += card_faults(c, cat)
    v = read(d, 'review.json')
    if v is not None:
        for n in v.get('notes', []):
            if not n.get('who') or not (n.get('says') or '').strip():
                out.append('review: a note needs who and says')
            elif n['who'] == 'owner' and not n.get('fixed') and read(d, 'result.json'):
                out.append(f'review: the owner\'s note is not answered: "{n["says"][:60]}"')
    s = read(d, 'status.json')
    if s:
        if s.get('state') not in STATES or s.get('step') not in {x['id'] for x in cat['steps']}:
            out.append('status: unknown state or step')
        if s.get('state') == 'question' and not (s.get('question') or {}).get('options'):
            out.append('status: a question needs choices')
    p = read(d, 'plan.json')
    if p:
        out += [f'plan: {k} is missing' for k in ('idea', 'method', 'time', 'cost') if not p.get(k)]
        if not p.get('scenes'):
            out.append('plan: scenes are missing')
        for n, x in enumerate(p.get('scenes') or [], 1):
            if not all(k in x for k in ('n', 'seconds', 'see', 'hear')):
                out.append(f'plan: scene {n} needs n, seconds, see and hear')
            if x.get('picture') and not (Path(d) / x['picture']).is_file():
                out.append(f'plan: {x["picture"]} is not in this folder')
        o = p.get('original')
        if o and not all(o.get(k) for k in ('asked', 'made', 'why')):
            out.append('plan: original needs asked, made and why')
        out += ['plan: each paid row needs what, price and why' for x in p.get('paid', []) if not all(x.get(k) for k in ('what', 'price', 'why'))]
    z = read(d, 'result.json')
    if s and s['state'] == 'done' and not z:
        out.append('done, but there is no result.json')
    if z:
        root = Path(d).resolve()
        if not z.get('files'):
            out.append('result: no files')
        for f in z.get('files', []):
            if f.get('platform') not in ids:
                out.append(f'result: unknown platform {f.get("platform")}')
            for q in [f.get('path'), f.get('cover'), *f.get('slides', [])]:
                if q and (not (root / q).resolve().is_relative_to(root) or not (root / q).is_file()):
                    out.append(f'result: {q} is not a file in this folder')
            if not (f.get('path') or f.get('slides') or f.get('text')):
                out.append(f'result: {f.get("platform")} has no film, slides or text')
        out += ['result: a check needs name, result and says' for c in z.get('checks', []) if not c.get('name') or c.get('result') not in RESULTS or not c.get('says')]
        if not z.get('not_checked'):
            out.append('result: say what was not checked')
        out += [f'result: "{k}" is the owner\'s to say' for k in ('approved', 'posted') if k in z]
    return out


# ── measuring ─────────────────────────────────────────────────────────────
def run(*a):
    r = subprocess.run(a, capture_output=True, text=True)
    return r.stdout + r.stderr


def probe(path):
    j = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', str(path)], capture_output=True, text=True, check=True).stdout)
    v = next((s for s in j['streams'] if s['codec_type'] == 'video'), None)
    return v, any(s['codec_type'] == 'audio' for s in j['streams']), float(j['format'].get('duration', 0))


def film_checks(path, p):
    v, sound, long = probe(path)
    out = []
    say = lambda name, ok, says, soft=False: out.append({'name': name, 'result': 'pass' if ok else 'warn' if soft else 'fail', 'says': says})  # noqa: E731
    w, h = v['width'], v['height']
    say('Size', (w, h) == (p['width'], p['height']), f'{w} by {h}; {p["name"]} wants {p["width"]} by {p["height"]}')
    if p.get('seconds'):
        a, b = p['seconds']
        say('Length', a <= long <= b, f'{long:.1f} s; {a} to {b} s does best here', soft=True)
    say('Sound', sound, 'has a sound track' if sound else 'there is no sound track')
    if sound:
        t = run('ffmpeg', '-hide_banner', '-nostats', '-i', str(path), '-af', 'ebur128=peak=true', '-vn', '-f', 'null', '-')
        lufs, peak = re.findall(r'I:\s+(-?[\d.]+) LUFS', t), re.findall(r'Peak:\s+(-?[\d.]+) dBFS', t)
        if lufs and peak:
            say('Loudness', -17 <= float(lufs[-1]) <= -12 and float(peak[-1]) <= -0.5, f'{lufs[-1]} LUFS, peak {peak[-1]} dB; wanted about -14 and under -0.5')
        q = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', run('ffmpeg', '-hide_banner', '-nostats', '-t', '3', '-i', str(path), '-af', 'silencedetect=n=-45dB:d=0.25', '-vn', '-f', 'null', '-'))]
        s0 = re.search(r'silence_start: (-?[\d.]+)', run('ffmpeg', '-hide_banner', '-nostats', '-t', '3', '-i', str(path), '-af', 'silencedetect=n=-45dB:d=0.25', '-vn', '-f', 'null', '-'))
        first = q[0] if q and s0 and float(s0[1]) < 0.05 else 0.0
        say('First sound', first <= 0.4, f'sound starts at {first:.2f} s', soft=True)
    t = run('ffmpeg', '-hide_banner', '-nostats', '-i', str(path), '-vf', 'scale=180:-2,blackdetect=d=0.4:pix_th=0.06,freezedetect=n=0.0006:d=2.5', '-an', '-f', 'null', '-')
    black, still = re.findall(r'black_start:([\d.]+)', t), re.findall(r'freeze_start: ([\d.]+)', t)
    say('Black picture', not black, 'none' if not black else 'at ' + ', '.join(f'{float(x):.1f} s' for x in black))
    say('Frozen picture', not still, 'none longer than 2.5 s' if not still else 'from ' + ', '.join(f'{float(x):.1f} s' for x in still), soft=True)
    return out


def caption_checks(text, p):
    c, out = p['caption'], []
    tags = re.findall(r'#\w+', text)
    out.append({'name': 'Caption length', 'result': 'pass' if len(text) <= c['limit'] else 'fail', 'says': f'{len(text)} of {c["limit"]} characters'})
    first = text.strip().split('\n')[0]
    out.append({'name': 'First line', 'result': 'pass' if len(first) <= c['shown'] else 'warn', 'says': f'{len(first)} characters; the phone shows about {c["shown"]}'})
    out.append({'name': 'Hashtags', 'result': 'pass' if len(tags) <= c['hashtags'] else 'warn', 'says': f'{len(tags)}; {c["hashtags"]} at most here'})
    if p['id'] == 'x' and 'http' in text:
        out.append({'name': 'Link', 'result': 'fail', 'says': 'a link on X goes in the first reply'})
    if re.search(r'tag a friend|like and (follow|share)|link in bio', text, re.I):
        out.append({'name': 'Begging', 'result': 'warn', 'says': 'asks for tags or likes'})
    return out


def finish(d):
    cat, z = catalog(), read(d, 'result.json')
    if not z:
        sys.exit('write result.json first: files, checks, not_checked')
    rows, by = [], {p['id']: p for p in cat['platforms']}
    seen = {}
    for f in z['files']:
        p = by[f['platform']]
        found = []
        if f.get('path'):
            found += film_checks(Path(d) / f['path'], p)
        want = tuple(p.get('still') or (p['width'], p['height']))
        for q in f.get('slides', []):
            v, _, _ = probe(Path(d) / q)
            if (v['width'], v['height']) != want:
                found.append({'name': 'Slide size', 'result': 'fail', 'says': f'{q} is {v["width"]} by {v["height"]}, wanted {want[0]} by {want[1]}'})
        if f.get('caption') or f.get('text'):
            found += caption_checks(f.get('caption') or f['text'], p)
        elif p['id'] != 'x':
            found.append({'name': 'Caption', 'result': 'fail', 'says': 'there is none'})
        for c in found:
            key = (c['name'], c['result'], c['says'])
            if key in seen:
                seen[key]['on'].append(p['name'])
            else:
                seen[key] = {**c, 'on': [p['name']], 'measured': True}
                rows.append(seen[key])
    z['checks'] = [c for c in z.get('checks', []) if not c.get('measured')] + rows
    z.setdefault('not_checked', [])
    if not any('listen' in x.lower() or 'heard' in x.lower() for x in z['not_checked']):
        z['not_checked'].append('Nobody has listened to it.')
    write(d, 'result.json', z)
    for c in rows:
        print(f'{c["result"]:4}  {c["name"]}: {c["says"]}  ({", ".join(c["on"])})')
    faults = job_faults(d)
    for x in faults:
        print('fail ', x)
    bad = faults or [c for c in z['checks'] if c['result'] == 'fail']
    if not bad:
        status(d, 'done', 'done', 100, 'Ready to look at')
    return 1 if bad else 0


def phone(film, out, on):
    """Six stills with the covered parts greyed and the line words must stay inside."""
    cat = catalog()
    ps = [p for p in cat['platforms'] if p.get('covered') and (not on or p['id'] in on.split(','))]
    _, _, long = probe(film)
    n, cells = 6, []
    for p in ps:
        c, k = p['covered'], p['keep_words']
        W, H = p['width'], p['height']
        g = 'color=black@0.62:t=fill'
        boxes = [f'0:0:{W}:{c["y"][0]}', f'0:{c["y"][1]}:{W}:{H - c["y"][1]}', f'0:{c["y"][0]}:{c["x"][0]}:{c["y"][1] - c["y"][0]}', f'{c["x"][1]}:{c["y"][0]}:{W - c["x"][1]}:{c["y"][1] - c["y"][0]}', f'{c["buttons"]["x_from"]}:{c["buttons"]["y_from"]}:{c["x"][1] - c["buttons"]["x_from"]}:{c["y"][1] - c["buttons"]["y_from"]}']
        vf = ['scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:-1:-1'] + ['drawbox=' + ':'.join(f'{a}={b}' for a, b in zip('xywh', x.split(':'))) + ':' + g for x in boxes]
        vf.append(f'drawbox=x={k["x"][0]}:y={k["y"][0]}:w={k["x"][1] - k["x"][0]}:h={k["y"][1] - k["y"][0]}:color=yellow@0.8:t=4')
        cells.append(','.join(vf))
    cmd, graph = ['ffmpeg', '-v', 'error', '-y'], []
    for i in range(n):
        cmd += ['-ss', f'{long * (i + 0.5) / n if i else min(0.3, long / 2):.2f}', '-i', str(film)]
    for r, vf in enumerate(cells):
        for i in range(n):
            graph.append(f'[{i}:v]trim=end_frame=1,{vf},scale=300:-2[r{r}c{i}]')
        graph.append(''.join(f'[r{r}c{i}]' for i in range(n)) + f'hstack={n}[r{r}]')
    last = '[r0]'
    if len(cells) > 1:
        graph.append(''.join(f'[r{r}]' for r in range(len(cells))) + f'vstack={len(cells)}[o]')
        last = '[o]'
    subprocess.run(cmd + ['-filter_complex', ';'.join(graph), '-map', last, '-frames:v', '1', '-q:v', '3', str(out)], check=True)
    print(out, '- rows:', ', '.join(p['name'] for p in ps), '- grey is covered, words stay inside yellow')


def owner_notes(d):
    """Each line of `changes` is a note of the owner. It goes into review.json, so that none is forgotten."""
    r = read(d, 'request.json') or {}
    v = read(d, 'review.json') or {'looked_at': r.get('parent'), 'by': [], 'notes': []}
    have, new = {(n.get('who'), n.get('says')) for n in v['notes']}, []
    for line in (r.get('changes') or '').splitlines():
        m = re.match(r'\s*(?:at (\d+):(\d\d)\s*:\s*)?(.+)', line, re.I)
        if m and ('owner', m[3].strip()) not in have:
            new.append({'who': 'owner', **({'at': int(m[1]) * 60 + int(m[2])} if m[1] else {}), 'says': m[3].strip(), 'weight': 1})
    if new:
        v['notes'] = new + v['notes']
        write(d, 'review.json', v)


def beside(old, new, out, start_old, start_new, seconds):
    """The same seconds of two films next to each other, before on the left, after on the right, with the sound of the new one."""
    one = 'scale=720:1280:force_original_aspect_ratio=decrease,pad=720:1280:-1:-1,setsar=1,fps=24'
    graph = f'[0:v]{one}[a];[1:v]{one}[b];[a][b]hstack=2[o]'
    cut = [str(x) for x in (['-t', seconds] if seconds else [])]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(start_old), *cut, '-i', str(old), '-ss', str(start_new), *cut, '-i', str(new), '-filter_complex', graph, '-map', '[o]', '-map', '1:a?', '-shortest', '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(out)], check=True)
    print(out, '- before on the left, after on the right')


# ── what a maker reads first ──────────────────────────────────────────────
def brief(d):
    cat, r = catalog(), read(d, 'request.json')
    owner_notes(d)
    if (bad := job_faults(d)):
        print('\n'.join('! ' + x for x in bad))
    print('ASKED   ', r['words'])
    for k in ('kind_words', 'look_words', 'changes', 'seconds', 'stop_after', 'files', 'look_pictures', 'characters', 'scenes', 'redo', 'parent', 'template'):
        if r.get(k):
            print(f'{k.upper():9}', json.dumps(r[k], ensure_ascii=False) if not isinstance(r[k], str) else r[k])
    a = read(d, 'answer.json')
    if a:
        print('ANSWER  ', json.dumps(a, ensure_ascii=False), '\n         Go on from where this folder stands. Do not start again.')
    for where in (d, r.get('parent') and Path(d).parent / Path(r['parent']).name):  # what is still wrong with the last one
        for n in (read(where, 'review.json', {}) if where else {}).get('notes', []):
            if not n.get('fixed'):
                print(f'NOTE     {n["who"]}' + (f' at {n["at"]:g} s' if n.get('at') is not None else '') + f': {n["says"]}')
    if r.get('app'):
        k = kit(r['app'])
        print('KIT     ', k or f'none for {r["app"]}. Make one with app-brand before having an idea.')
        if k and (old := json.loads(k.read_text())['name']).lower() != r['app'].lower() and r['app'].lower() in catalog()['renamed']:
            print(f'NAME     {r["app"].capitalize()} is its name today. The kit still says {old}: never show that.')
    kd, lk = find(cat['kinds'], r.get('kind')), find(cat['looks'], r.get('look'))
    print('KIND    ', f'{kd["name"]}: {kd["says"]} Uses {", ".join(kd["uses"])}.' if kd else (r.get('kind') or 'yours to choose') + '. Not on the shelf is fine: take the nearest kind\'s rules and invent the rest.')
    card = r.get('look_card') or lk
    print('LOOK    ', f'{card["name"]} ({card["quality"]}): start from {", ".join(card["start_from"])}. {card["limits"]}' if card else (r.get('look') or 'yours to choose') + '. Read new-look.')
    for p in cat['platforms']:
        if p['id'] in r['platforms']:
            c = p['caption']
            print('FOR     ', f'{p["name"]}: {p["width"]}x{p["height"]}, {p["seconds"] or "stills"}, words inside {json.dumps(p["keep_words"])}, {c["hashtags"]} hashtags, first line {c["shown"]} characters. {p["fact"]}')
    known = rules()
    want = ['always', 'original', *(kd['instructions'] if kd else ['script', 'opening', 'voice', 'picture', 'movement', 'sound', 'facts'])]
    want += ['stills'] if not kd and set(r['platforms']) & {'instagram-carousel', 'threads', 'pinterest'} else []
    want += ['game'] if not kd and re.search(r'game|quiz|riddle|guess|play', r['words'], re.I) else []
    want += [] if card and not r.get('look_words') and not r.get('new_look') else ['new-look']
    want += ['app'] if r.get('app') else []
    want += ['together'] if r.get('changes') or r.get('parent') or a else []
    want += ['background'] if {'picture', 'stills'} & set(want) else []
    want += ['acting', 'review'] if 'movement' in want else []
    want += ['caption', 'checks']
    if (tell := re.findall(r'(?im)^narrat.*$', '\n'.join(filter(None, (r['words'], r.get('changes')))))):
        print('VOICE   ', tell[-1], '\n         This is the owner\'s choice of who tells it. It wins over the kit and over voice.md.')
    if r.get('seconds'):
        print('WORDS   ', f'about {round(r["seconds"] * 2.3)} spoken words fit {r["seconds"]:g} s with room to breathe')
    films = [p['id'] for p in cat['platforms'] if p['id'] in r['platforms'] and p.get('covered')]
    if films:
        print('LATER   ', f'job.py phone FILM pictures/phone.jpg --on {",".join(films)}')
    print('READ')
    if 'background' in want:
        print(f'  looks/{(lk["id"] if lk else "others") + ".md":19} ' + ('this look: where it comes from, light, backgrounds, movement, usual mistakes' if lk else 'styles not on the shelf. Then search the web for how the originals were made'))
    for i in dict.fromkeys(want):
        print(f'  instructions/{known[i][1].name:14} {known[i][0]}')


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = p.add_subparsers(dest='do', required=True)
    n = s.add_parser('new')
    n.add_argument('dir')
    for k in ('words', 'platforms'):
        n.add_argument('--' + k, required=True)
    for k in ('app', 'kind', 'look', 'stop_after', 'look_words', 'kind_words'):
        n.add_argument('--' + k)
    n.add_argument('--seconds', type=float)
    for k in ('brief', 'finish'):
        s.add_parser(k).add_argument('dir')
    s.add_parser('check').add_argument('dir', nargs='?')
    q = s.add_parser('status')
    for k in ('dir', 'step', 'percent', 'says'):
        q.add_argument(k)
    q.add_argument('--left', type=float)
    q = s.add_parser('ask')
    q.add_argument('dir')
    q.add_argument('text')
    q.add_argument('options', nargs='+')
    q = s.add_parser('fail')
    q.add_argument('dir')
    q.add_argument('why')
    q = s.add_parser('phone')
    q.add_argument('film')
    q.add_argument('out')
    q.add_argument('--on')
    q = s.add_parser('beside')
    for x in ('old', 'new', 'out'):
        q.add_argument(x)
    q.add_argument('--old-from', type=float, default=0)
    q.add_argument('--new-from', type=float, default=0)
    q.add_argument('--seconds', type=float)
    s.add_parser('catalog').add_argument('what', nargs='?', default='looks')
    s.add_parser('kit').add_argument('app')
    s.add_parser('look-card')
    a = p.parse_args()
    if a.do == 'new':
        if (Path(a.dir) / 'request.json').exists():
            sys.exit('there is a job here already. A new version is a new folder.')
        for x in ('files', 'pictures', 'out', 'tmp'):
            (Path(a.dir) / x).mkdir(parents=True, exist_ok=True)
        folder = Path(a.dir).resolve()
        v = re.fullmatch(r'v(\d+)', folder.name)
        write(a.dir, 'request.json', {'id': folder.parent.name if v else folder.name, 'version': int(v[1]) if v else 1, 'app': a.app, 'platforms': a.platforms.split(','), 'kind': a.kind, 'kind_words': a.kind_words, 'words': a.words, 'seconds': a.seconds, 'look': a.look, 'look_words': a.look_words, 'files': [], 'template': None, 'spend_limit': 0, 'stop_after': a.stop_after, 'parent': None, 'changes': None})
        status(a.dir, 'working', 'idea', 0, 'Finding the idea')
        brief(a.dir)
    elif a.do == 'brief':
        brief(a.dir)
    elif a.do == 'finish':
        sys.exit(finish(a.dir))
    elif a.do == 'check':
        bad = catalog_faults(catalog()) + (job_faults(a.dir) if a.dir else [])
        print('\n'.join(bad) or 'fine')
        sys.exit(1 if bad else 0)
    elif a.do == 'status':
        if a.step not in {x['id'] for x in catalog()['steps']}:
            sys.exit('step is one of ' + ', '.join(x['id'] for x in catalog()['steps']))
        status(a.dir, 'working', a.step, a.percent, a.says, **({'minutes_left': a.left} if a.left is not None else {}))
    elif a.do == 'ask':
        now, r = read(a.dir, 'status.json', {}), read(a.dir, 'request.json', {})
        if r.get('stop_after') == 'rough' and read(a.dir, 'plan.json') and now.get('step') in ('film', 'checks') and not (Path(a.dir) / 'pictures/rough.mp4').exists():
            sys.exit('put the rough film at pictures/rough.mp4 first: the question page plays it')
        status(a.dir, 'question', now.get('step', 'idea'), now.get('percent', 0), a.text, question={'text': a.text, 'options': [o.rstrip('*') for o in a.options], 'suggested': next((i for i, o in enumerate(a.options) if o.endswith('*')), 0)})
        print('Stop here. The answer comes as answer.json, and brief shows it.')
    elif a.do == 'fail':
        now = read(a.dir, 'status.json', {})
        status(a.dir, 'failed', now.get('step', 'idea'), now.get('percent', 0), a.why)
    elif a.do == 'phone':
        phone(a.film, a.out, a.on)
    elif a.do == 'beside':
        beside(a.old, a.new, a.out, a.old_from, a.new_from, a.seconds)
    elif a.do == 'catalog':
        for x in catalog()[a.what]:
            print(f'{x["id"]:20} {x["name"]:28} ' + (f'{x["quality"]:7} about {x["minutes"]} min. {x["limits"]}' if a.what == 'looks' else x.get('says') or x.get('fact')))
    elif a.do == 'kit':
        print(kit(a.app) or sys.exit(f'no kit for {a.app}: make one with app-brand'))
    elif a.do == 'look-card':
        print(json.dumps({k: [] if t is list else 0 if k == 'minutes' else 'new' if k == 'quality' else None if k == 'sample' else '' for k, t in CARD.items()}, indent=1))


if __name__ == '__main__':
    main()
