#!/usr/bin/env python3
"""Pip's Adventures: what has happened, what is next, and whether a new episode fits.

    python pip.py status                              where the story is, what is owed, what is resting, which songs are free
    python pip.py story [DAY]                         every episode in a few lines, or one with all its words
    python pip.py who gus                             one character: where they've been, their voice, and the file that draws them
    python pip.py new 22 forty "Dinner for Forty" --guest pot      start the files of an episode
    python pip.py check forty                         the rules a computer can check
    python pip.py song beach                          bring a free song in from the music shelf, licence and all
    python pip.py pack forty FILM.mp4 FOLDER --cover 1.2           the folder that gets posted
    python pip.py page FOLDER --covers DIR --cast DIR              the guide page, from series.json

series.json beside this file is the only source. Needs nothing installed; pack needs ffmpeg, page needs Pillow.
"""
import argparse
import datetime
import glob
import html
import json
import os
import re
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
FILMS = os.path.join(HERE, '..', '..', '..', 'packages', 'marketing')
DRAW, WORDS = os.path.join(FILMS, 'flat', 'pip'), os.path.join(FILMS, 'scene3d')
SOURCE = os.path.join(HERE, 'series.json')
series = json.load(open(SOURCE, encoding='utf-8'))
EPISODES, CAST = series['episodes'], {c['id']: c for c in series['cast']}
flat = lambda s: ' '.join(re.sub(r"[^a-z ]", '', s.lower().replace('-', ' ')).split())  # noqa: E731


def lines(e):
    path = os.path.join(WORDS, e['script'] + '.lines.json')
    return json.load(open(path, encoding='utf-8')) if os.path.exists(path) else []


def heard(who):
    return [e['day'] for e in EPISODES if any(n['who'] == who for n in lines(e))]


def songs():
    """song -> the episodes that play it"""
    used = {}
    for e in EPISODES:
        path = os.path.join(WORDS, e['script'] + '.py')
        m = re.search(r"^TRACK\b.*?=\s*'([\w-]+)'", open(path).read(), re.M) if os.path.exists(path) else None
        if m:
            used.setdefault(m[1], []).append(e['day'])
    return used


def shelf():
    return json.load(open(os.path.join(WORDS, 'music', 'shelf.json')))['tracks']


def song(o):
    t = next((t for t in shelf() if t['id'] == o.id), None) or sys.exit('not on the shelf. A new one needs its licence page read first: "Song" in making.md')
    if o.id in series['rests']['songs_taken'] or o.id in songs():
        sys.exit(f'{o.id} belongs to another film')
    sys.path.insert(0, WORDS)
    from tracks import get  # scene3d/.venv/bin/python has what this needs
    shutil.copy(get(o.id), os.path.join(WORDS, 'real', 'music', o.id + '.mp3'))
    path = os.path.join(WORDS, 'real', 'sources.json')
    real = json.load(open(path))
    real['music'][o.id] = {k: t[k] for k in ('title', 'artist', 'licence', 'page', 'licenceRead')}
    json.dump(real, open(path, 'w'), indent=1, ensure_ascii=False)
    print(f"TRACK, TRACK_FROM = '{o.id}', 0.0")


def drawn_in(who):
    for f in sorted(glob.glob(os.path.join(DRAW, '*.js')), key=lambda f: (os.path.basename(f) not in ('rig.js', 'props.js', 'xmas.js'), f)):
        if re.search(r'KIND, \{[^\n]*\b%s:|^  %s: \{ w:|KIND\.%s =' % (who, who, who), open(f).read(), re.M):
            return os.path.relpath(f, os.path.join(FILMS, '..', '..'))


def named(name):
    e = next((e for e in EPISODES if name in (e['drawing'], e['slug'], e['script'], str(e['day']))), None)
    return e or sys.exit(f'no episode "{name}" in series.json')


def status(_):
    last = EPISODES[-1]
    print(f"{series['promise']}\nSeason {last['season']} question: {series['seasons'][last['season'] - 1]['question']}\n")
    for e in EPISODES:
        print(f"{e['day']:>3}  {e['date']}  {e['title']:<28} {e['status']}")
    print(f"\nThe last one ends on: {last['ends_on']}\n\nOwed to viewers")
    for t in series['threads']:
        due = re.fullmatch(r'day (\d+)', t['by'])
        print(f"  {'LATE, ' if due and int(due[1]) <= last['day'] else ''}by {t['by']:<9} {t['what']} -> {t['do']}")
    print('\nWho is changing (one step at a time, and it sticks)')
    for a in series['arcs']:
        done = [s for s in a['steps'] if s['day'] and s['day'] <= last['day']]
        then = next((s for s in a['steps'] if s not in done), None)
        print(f"  {CAST[a['id']]['name']}: {a['goes']}\n    now   {done[-1]['what'] + ' (day ' + str(done[-1]['day']) + ')' if done else 'not started'}")
        if then:
            print(f"    next  {then['what']} ({'day ' + str(then['day']) if then['day'] else 'season ' + str(then['season'])})")
    print('\nJokes, and when they were last used')
    for j in series['running_jokes']:
        print(f"  {j['joke']:<44} day {j['used'][-1]:<3} {j['rule']}")
    print('\nHaven\'t been seen for a while')
    for d, c in sorted((heard(c['id'])[-1], c['name']) for c in series['cast'] if c['role'] == 'regular' and heard(c['id'])):
        print(f'  {c}: day {d}')
    print('\nFree songs (pip.py song ID)')
    for t in shelf():
        if t['id'] not in songs() and t['id'] not in series['rests']['songs_taken']:
            print(f"  {t['id']:<18} {t['feel']}, {t['seconds']} s")
    for p in series['plan'][:3]:
        print(f"\nPlanned, day {p['day']}: {p['title']}. {p['story']}\n  Fact: {p['lesson']}\n  Pip: {p['moves']}")


def story(o):
    for e in [named(o.day)] if o.day else EPISODES:
        print(f"\n{e['day']}. {e['title']}\n   wants    {e['want']}\n   trouble  {e['trouble']}\n   turn     {e['turn']}\n   fact     {e['lesson']}\n   why      {e['why']}\n   moves    {e['moves_pip']}\n   ends on  {e['ends_on']}")
        if o.day:
            for i, n in enumerate(lines(e)):
                print(f"   {i:>2} {n['who']}: {n['say']}")


def who(o):
    c = CAST.get(o.id) or next((c for c in series['cast'] if c['name'].lower() == o.id.lower()), None) or sys.exit('nobody by that name')
    for k, v in c.items():
        if v:
            print(f'{k:<8} {v}')
    for a in series['arcs']:
        if a['id'] == c['id']:
            print('story   ', a['goes'], *(f"\n  {'day ' + str(s['day']) if s['day'] else 'season ' + str(s['season'])}: {s['what']}" for s in a['steps']))
    print('speaks in', heard(c['id']), '\ndrawn in ', drawn_in(c['id']) or 'one of the scene files', '\nvoice    packages/marketing/scene3d/voices/' + c['id'] + '.wav')


def new(o):
    names = {'scene.js': os.path.join(DRAW, o.name + '.js'), 'lines.json': os.path.join(WORDS, f'toon_{o.name}.lines.json'), 'episode.py': os.path.join(WORDS, f'toon_{o.name}.py'),
             'facts.md': os.path.join(WORDS, 'facts', f'pip-{o.name}.md'), 'caption.txt': os.path.join(WORDS, 'facts', f'pip-{o.name}.caption.txt')}
    there = [p for p in names.values() if os.path.exists(p)]
    if there or any(e['day'] == o.day for e in EPISODES):
        sys.exit(f'already there: {there or "day " + str(o.day)}')
    if not re.fullmatch(r'[a-z][a-z0-9]*', o.name) or not re.fullmatch(r'[a-z][a-z0-9]*', o.guest):
        sys.exit('NAME and --guest are one lowercase word each')
    date = datetime.date.fromisoformat(EPISODES[-1]['date']) + datetime.timedelta(days=o.day - EPISODES[-1]['day'])
    for f, to in names.items():
        s = open(os.path.join(HERE, 'starter', f), encoding='utf-8').read()
        if f == 'scene.js' and o.guest in CAST:  # somebody who has been here before is copied from their own film
            s = re.sub(r"// w and h are.*?(?=\nconst STAND = )", f"// {CAST[o.guest]['name']} is drawn in {drawn_in(o.guest)}. If that isn't rig.js, props.js or xmas.js, copy the KIND, SKIN and LOOK lines here.\n", s, flags=re.S)
        for a, b in (("'GUEST'", f"'{o.guest}'"), ('"GUEST"', f'"{o.guest}"'), ('{ GUEST:', '{ ' + o.guest + ':'), ('.GUEST', '.' + o.guest), ("'EPISODE_TITLE'", repr(o.title)), ('EPISODE_TITLE', o.title), ('NAME', o.name), ('Day DAY', f'Day {o.day}'), ('WEEKDAY, DATE', f'{date:%A, %B} {date.day}')):
            s = s.replace(a, b)
        open(to, 'w', encoding='utf-8').write(s)
        print(os.path.relpath(to))
    p = next((p for p in series['plan'] if p['day'] == o.day), {})
    EPISODES.append(dict(day=o.day, date=str(date), slug=re.sub(r'[^a-z0-9]+', '-', o.title.lower().replace("'", '')).strip('-'), title=o.title, season=EPISODES[-1]['season'], drawing=o.name, script='toon_' + o.name, status='draft',
                         want='', trouble=p.get('story', ''), turn='', lesson=p.get('lesson', ''), why='', moves_pip=p.get('moves', ''), ends_on='', double_meanings=[], jokes=[], callbacks='', isaac='', fix=''))
    save()
    print('and day', o.day, 'in series.json. Fill in the empty answers there BEFORE writing a line.')


def save():
    json.dump(series, open(SOURCE, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    open(SOURCE, 'a').write('\n')


def check(o):
    e, bad = named(o.name), 0
    said = lines(e)
    here = e['day']
    read = lambda p: open(p, encoding='utf-8').read() if os.path.exists(p) else ''  # noqa: E731
    scene, episode = read(os.path.join(DRAW, e['drawing'] + '.js')), read(os.path.join(WORDS, e['script'] + '.py'))

    def say(ok, what, otherwise, must=True):
        nonlocal bad
        bad += must and not ok
        print(('ok  ' if ok else 'FIX ' if must else 'look'), what if ok else otherwise)
    empty = [k for k in ('want', 'trouble', 'turn', 'lesson', 'why', 'moves_pip', 'ends_on') if not e[k]]
    say(not empty, 'the story questions are answered in series.json', f'series.json has no answer for {empty}')
    say(len(e['double_meanings']) >= 2, f"{len(e['double_meanings'])} double meanings", 'write down at least two double meanings')
    lengths = sorted(len(n['say'].split()) for n in said) or [0]
    say(26 <= len(said) <= 36, f'{len(said)} lines', f'{len(said)} lines. The approved ones have 28 to 35', False)
    say(lengths[len(lengths) // 2] <= 6 and lengths[-1] <= 16, f'a typical line is {lengths[len(lengths) // 2]} words, the longest {lengths[-1]}', f'lines are long: typical {lengths[len(lengths) // 2]} words, longest {lengths[-1]}. Aim for 6 and 14')
    words = ' '.join(flat(n['say']) for n in said)
    say(re.search(r'\b(chef|cook|cooking|staff|hired|kitchen|menu)\b', words), "Pip's dream is said out loud", 'nobody mentions the chef dream. A new viewer needs it once')
    old = {flat(n['say']): x['day'] for x in EPISODES if x['day'] < here for n in lines(x) if len(n['say'].split()) >= 3}
    again = [(n['say'], old[flat(n['say'])]) for n in said if flat(n['say']) in old]
    say(not again, 'no line has been used before', f'used before, so mean it or change it: {again}', False)
    unknown = sorted({n['who'] for n in said} - set(CAST) - {'baby', 'grown', 'both'})
    say(not unknown, 'everybody is on the cast list', f'add to "cast" in series.json: {unknown}')
    silent = sorted({n['who'] for n in said if not os.path.exists(os.path.join(WORDS, 'voices', n['who'] + '.wav'))})
    say(not silent, 'everybody has a voice', f'no voice yet for {silent}: "A new voice" in making.md')
    say(sum('honey' in n['say'].lower() for n in said) <= 2 and all(n['who'] == 'milk' for n in said if 'honey' in n['say'].lower()), '"honey" is only Milk\'s, and rare', '"honey" belongs to Milk, once an episode')
    no = 'absolutely not'
    uses = [x['day'] for x in EPISODES if here - 4 <= x['day'] < here and any(flat(n['say']) == no for n in lines(x))]
    say(not uses or not any(flat(n['say']) == no for n in said), '"Absolutely not." is rested', f'"Absolutely not." was said on day {uses}. It needs four days off: give Pip a line only this story could end on')
    last = flat(said[-1]['say']) if said else ''
    say(last == no or not any(x['day'] < here and lines(x) and flat(lines(x)[-1]['say']) == last for x in EPISODES), 'nobody has ended on this line before', 'an earlier episode ends on this very line')
    say('LOOK.hand(' not in scene, 'no loose hands are drawn', 'LOOK.hand( usually draws a third hand. Use held, grab or inFist, or look closely at each one', False)
    say(all(k in scene for k in ('ZOOM = 0.86', 'PACE = 0.62', 'LEAD = 0.22')), "the approved Onion's pace and distance", 'set ZOOM = 0.86; PACE = 0.62; LEAD = 0.22')
    say('LIGHTS = true' not in scene or e['date'][5:] <= '01-06' or e['date'][5:] >= '12-01', 'no Christmas lights out of season', 'the Christmas lights are still up')
    left = [w for w in ('LABEL', 'THE FACT', 'ONE SENTENCE', 'in words you could repeat', 'PASTE THE ADDRESS', "'SONG'") if w in scene + episode + json.dumps(said) + read(os.path.join(WORDS, 'facts', f"pip-{e['drawing']}.md"))]
    say(not left, 'nothing is left over from the starter', f'still from the starter: {left}. The words clear in step 3, the drawing and the song in step 4', bool(set(left) & {'THE FACT', 'in words you could repeat', 'PASTE THE ADDRESS'}))
    m = re.search(r"facts/[\w-]+\.md", episode)
    say(m and 'https://' in read(os.path.join(WORDS, m[0])), 'the facts file has a source', 'no web address in the facts file, or the episode file does not name it')
    clash = [(s, d) for s, d in songs().items() if here in d and len(d) > 1]
    say(not clash, 'its song is its own', f'song already used: {clash}', False)
    print(f"\n{bad} to fix. A computer can't tell whether it's funny: read it aloud, then go through `rules` in series.json.")
    sys.exit(1 if bad else 0)


def pack(o):
    e = named(o.name)
    to = os.path.join(o.folder, f"{e['day']:02d}-{e['slug']}")
    os.makedirs(to, exist_ok=True)
    film, size = os.path.join(to, e['slug'] + '.mp4'), os.path.getsize(o.film) / 1e6
    if size < 25:
        shutil.copy(o.film, film)
    else:  # his Mac's copy limit
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', o.film, '-c:v', 'libx264', '-crf', '21', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', film], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(o.cover), '-i', film, '-frames:v', '1', os.path.join(to, 'cover.png')], check=True)
    caption = open(os.path.join(WORDS, 'facts', f"pip-{e['drawing']}.caption.txt"), encoding='utf-8').read()
    open(os.path.join(to, 'caption.txt'), 'w', encoding='utf-8').write(re.sub(r'Cover moment: \d+ ms', f'Cover moment: {round(o.cover * 1000)} ms', caption))
    print(to, f'{os.path.getsize(film) / 1e6:.1f} MB')


def page(o):
    from PIL import Image
    os.makedirs(os.path.join(o.folder, 'img'), exist_ok=True)
    covers = {}
    for e in EPISODES:
        found = glob.glob(os.path.join(o.covers, f"*-{e['slug']}", 'cover.png'))
        if found:
            covers[e['day']] = f"img/ep-{e['slug']}.jpg"
            im = Image.open(found[0]).convert('RGB')
            im.crop((0, 240, im.width, 240 + round(im.width * 1.25))).resize((480, 600), Image.LANCZOS).save(os.path.join(o.folder, covers[e['day']]), quality=84)
    faces = {}
    for f in glob.glob(os.path.join(o.cast, '*.png')):
        im = Image.open(f).convert('RGBA')
        im = im.crop(im.getbbox())
        im.thumbnail((360, 360), Image.LANCZOS)
        faces[os.path.basename(f)[:-4]] = f'img/{os.path.basename(f)[:-4]}.webp'
        im.save(os.path.join(o.folder, faces[os.path.basename(f)[:-4]]), quality=86)
    data = dict(series, covers=covers, faces=faces, heard={c: heard(c) for c in CAST}, seen={e['day']: sorted({n['who'] for n in lines(e)} & set(CAST), key=list(CAST).index) for e in EPISODES})
    body = open(os.path.join(HERE, 'page.html'), encoding='utf-8').read()
    open(os.path.join(o.folder, 'index.html'), 'w', encoding='utf-8').write(body.replace('/*SERIES*/null', json.dumps(data, ensure_ascii=False).replace('</', '<\\/')).replace('UPDATED', html.escape(series['updated'])))
    print(os.path.join(o.folder, 'index.html'), 'covers missing:', [e['day'] for e in EPISODES if e['day'] not in covers], 'faces missing:', [c for c in CAST if c not in faces])


p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
sub = p.add_subparsers(required=True)
for f, args in ((status, []), (story, [('day', dict(nargs='?'))]), (who, [('id', {})]), (new, [('day', dict(type=int)), ('name', {}), ('title', {}), ('--guest', dict(required=True, help='a new id, or somebody from the cast'))]),
                (check, [('name', {})]), (song, [('id', {})]), (pack, [('name', {}), ('film', {}), ('folder', {}), ('--cover', dict(type=float, required=True))]), (page, [('folder', {}), ('--covers', dict(required=True)), ('--cast', dict(required=True))])):
    s = sub.add_parser(f.__name__)
    s.set_defaults(run=f)
    for name, kw in args:
        s.add_argument(name, **kw)
if __name__ == '__main__':
    o = p.parse_args()
    o.run(o)
