"""Everything about a film that can be measured, before anybody is asked to watch it.

    python check_film.py star_02 VOICE [--film out.mp4] [--packet DIR --ears WHISPER_DIR]
    python check_film.py film.json --lines lines.json [--show recipefix] [--film out.mp4]

The first form reads a 3D episode, the second the script of an app film (`mk
app-film`, `mk app-demo`: anything with `voice: [{at, file}]` and `seconds`).

FAIL is something a viewer would trip over. WARN wants a reason or a fix. The
limits come from films the owner judged: narration they called monotone swung 8 to 9
semitones in a line, the takes directed afterwards 10.6 to 13. They describe
flatness, not quality. --packet writes what a fresh reviewer needs for the rest.
"""
import argparse
import glob
import importlib
import json
import math
import os
import re
import subprocess
import sys
import types

import numpy as np

from check_voice import measure, script, spread, words

HERE = os.path.dirname(os.path.abspath(__file__))
SWING = 10.0       # semitones between the high and low notes of a line
SPEEDS = 1.45      # the quickest tenth of lines against the slowest
LOUDNESS = 4.0     # decibels between the loud lines and the quiet ones
FILM_WPM = (125, 180)  # words over the whole length. Aim for 150 and up; the roughs called slow ran at 83 to 133
LONG_SHOT = 5.0    # seconds without a cut
HELD = 100         # words a minute under which a line is a held beat
HELD_BEATS = 3     # more than this many and slow stops being special
DEAD_AIR = 2.5     # seconds with nobody speaking


class Report:
    def __init__(self):
        self.rows = []

    def add(self, state, name, detail):
        self.rows.append((state, name, detail))
        print(f'{state:<4}  {name:<20} {detail}', flush=True)

    def hold(self, ok, name, detail, otherwise='WARN'):
        self.add('pass' if ok else otherwise, name, detail)


def from_episode(name, voices):
    for m in ('bpy', 'mathutils'):
        sys.modules.setdefault(m, types.SimpleNamespace(Vector=None, Euler=None, Matrix=None))
    ep = importlib.import_module(name)
    lines = json.load(open(os.path.join(HERE, name + '.lines.json')))
    who = [n['who'] if isinstance(n, dict) else getattr(ep, 'SPEAKERS', {}).get(i, 'lead') for i, n in enumerate(lines)]
    loud = {i: script(n)[2] + getattr(ep, 'LOUD', {}).get(i, 0) for i, n in enumerate(lines)}
    return dict(lines=lines, starts=[a for a, _ in ep.LINES], who=who, loud=loud, seconds=ep.END, folder=voices, said=[t for _, t in ep.LINES],
                shots=[(n, a, b) for n, a, b, _ in ep.SHOTS], facts=getattr(ep, 'FACTS', None), must=getattr(ep, 'UNDERSTAND', []), show=getattr(ep, 'SHOW', None))


def from_script(file, lines):
    s = json.load(open(file))
    voice = s['voice']
    folder = os.path.join(os.path.dirname(os.path.abspath(file)), os.path.dirname(voice[0]['file']))
    lines = json.load(open(lines))
    return dict(lines=lines, starts=[v['at'] for v in voice], who=[script(l)[1] for l in lines], loud={}, seconds=s['seconds'], folder=folder,
                said=[' '.join(words(script(l)[0])) for l in lines], shots=[(str(i), x['from'], x['to']) for i, x in enumerate(s.get('shots', []))], facts=s.get('facts'), must=s.get('understand', []), show=None)


def from_flat(name, voices):
    """A film in flat/, or a clay one that shares its timing: <name>.lines.json and <name>.timing.js."""
    base = os.path.join(HERE, '..', 'flat', name)
    lines, card = json.load(open(base + '.lines.json')), json.load(open(base + '.film.json'))
    timing = json.loads(open(base + '.timing.js').read().split('=', 1)[1].strip().rstrip(';'))
    return dict(lines=lines, starts=[n['at'] for n in timing['lines']], who=[n['who'] for n in lines], loud={i: n.get('db', 0) for i, n in enumerate(lines)}, seconds=timing['end'], folder=voices,
                said=[n.get('show', n['say']) for n in lines], shots=[], facts=card.get('facts'), must=card.get('understand', []), show=card.get('show'))


def voice_checks(r, f, rows):
    speech = [x for x in rows if x['words'] >= 3]
    swing = float(np.median([x['swing'] for x in rows if x['swing'] is not None] or [0]))
    r.hold(swing >= SWING, 'voice.melody', f'{swing:.1f} semitones in a typical line (flat is under {SWING:.0f}). Lean on one word a phrase, raise `range`')
    if len(speech) > 3:
        w = [x['wpm'] for x in speech]
        ratio = np.percentile(w, 90) / np.percentile(w, 10)
        r.hold(ratio >= SPEEDS, 'voice.speeds', f'{min(w):.0f} to {max(w):.0f} words a minute, spread {ratio:.2f} (want {SPEEDS})')
    # The mix levels every line, so only `db` or LOUD makes one louder than another.
    heard = spread([f['loud'].get(i, 0) for i in range(len(rows))]) if f['shots'] or f['loud'] else spread([x['db'] for x in rows])
    r.hold(heard >= LOUDNESS, 'voice.loudness', f'{heard:.1f} dB between loud and quiet lines (want {LOUDNESS:.0f}). Set `db` in the lines file, or LOUD in the episode')
    held = [x['line'] for x in speech if x['wpm'] < HELD]
    r.hold(len(held) <= HELD_BEATS, 'voice.held beats', f'{len(held)} lines under {HELD} words a minute {held if held else ""} (at most {HELD_BEATS})')


def timing_checks(r, f, rows):
    ends = [a + x['seconds'] for a, x in zip(f['starts'], rows)]
    over = [i for i, e in enumerate(ends) if e > f['seconds'] + 0.02]
    r.hold(not over, 'time.cut off', f'lines {over} run past the end of the film' if over else 'every line finishes before the film does', 'FAIL')
    itself = [(i, j) for i in range(len(rows)) for j in range(i + 1, len(rows)) if f['who'][i] == f['who'][j] and f['starts'][j] < ends[i] - 0.05]
    r.hold(not itself, 'time.self overlap', f'one voice talks over itself on lines {itself}' if itself else 'nobody talks over themselves', 'FAIL')
    n = sum(x['words'] for x in rows)
    pace = 60 * n / f['seconds']
    r.hold(FILM_WPM[0] <= pace <= FILM_WPM[1], 'time.pace', f'{pace:.0f} words a minute over the whole film (want {FILM_WPM[0]} to {FILM_WPM[1]}, best 150 and up, unless it is a silent idea)')
    order = sorted(range(len(rows)), key=lambda i: f['starts'][i])
    gaps = [f['starts'][b] - ends[a] for a, b in zip(order, order[1:])]
    if gaps:
        quick = sum(g < 0.12 for g in gaps)
        if len(set(f['who'])) > 1:
            r.hold(quick >= max(1, len(gaps) // 6), 'time.cut ins', f'{quick} of {len(gaps)} lines jump in on the one before. People arguing do not wait')
        r.hold(np.std(gaps) > 0.12, 'time.pauses', f'pauses of {min(gaps):.2f} to {max(gaps):.2f} s. The same pause every time sounds read out')
        r.hold(max(gaps) <= DEAD_AIR, 'time.dead air', f'longest silence {max(gaps):.1f} s. Fine if the picture is the joke')
    long = [f'{n} {b - a:.1f} s' for n, a, b in f['shots'] if b - a > LONG_SHOT]
    r.hold(not long, 'time.long shots', ', '.join(long) if long else f'no shot over {LONG_SHOT:.0f} s')
    if f['starts']:
        r.hold(min(f['starts']) <= 1.0, 'time.hook', f'first words at {min(f["starts"]):.1f} s')


PLUCKED = re.compile(r'pluck|pizz|guitar|ukulele|\bharp\b|strum|harpsichord|banjo|mandolin|\blute\b|zither|koto|upright bass|double bass', re.I)


def identity_checks(r, f, name, folders, scripts=(), beside=None):
    cards = {}
    for d in folders:
        for p in sorted(glob.glob(os.path.join(d, '*.json'))):
            c = json.load(open(p))
            cards[c['id']] = c
    mine = cards.get(name)
    if not mine:
        r.add('WARN', 'identity.card', f'no card for "{name}" in shows/. Without one nothing stops two apps sounding the same')
        return
    cast = json.load(open(os.path.join(HERE, 'voices', 'cast.json')))
    if beside and os.path.exists(own := os.path.join(beside, 'cast.json')):  # a film kept out of this repository brings its own people
        cast |= json.load(open(own))
    used = {tuple(cast[l['who']][:2]) for l in f['lines'] if isinstance(l, dict)}
    used |= {(l[2], round(l[3], 2) if len(l) > 3 else 1.0) for l in f['lines'] if isinstance(l, list) and len(l) > 2}
    own = {(v[0], round(v[1], 2)) for v in mine['voices'].values()}
    r.hold(used <= own, 'identity.voices', f'voices not on the card: {sorted(used - own)}' if used - own else 'every voice is on the card')
    # A series has a big cast. Only the voices heard in this film can be mistaken for another show's
    clash = [f"{v[0]} also speaks for {c['id']} ({k})" for who, v in mine['voices'].items() if who not in mine.get('shared_ok', {}) and (not used or (v[0], round(v[1], 2)) in used) for c in cards.values() if c['id'] != name for k, v2 in c['voices'].items() if v[0] == v2[0] and abs(v[1] - v2[1]) < 0.05]
    r.hold(not clash, 'identity.shared voice', '; '.join(clash) or 'no other show or app uses these voices', 'FAIL')
    same = [c['id'] for c in cards.values() if c['id'] != name and c['music'].strip().lower() == mine['music'].strip().lower()]
    r.hold(not same, 'identity.music', f'same music as {same}' if same else mine['music'], 'FAIL')
    shelf = {t['id']: t for t in json.load(open(os.path.join(HERE, 'music', 'shelf.json')))['tracks']}
    track = mine.get('track')
    code = '\n'.join(open(s).read() for s in scripts if os.path.exists(s))
    finished = re.search(r"^TRACK\b.*?=\s*'([\w-]+)'", code, re.M)
    if finished:  # one finished song and real recordings (foley.py). An older score() left in the file is not played
        read = json.load(open(os.path.join(HERE, 'real', 'sources.json')))['music'].get(finished[1])
        r.hold(read, 'rights.track', f"{read['title']} by {read['artist']}, {read['licence']}, read {read['licenceRead']}: {read['page']}" if read else f'"{finished[1]}" is not in real/sources.json, so nobody has read its licence', 'FAIL')
        code = ''
    for played in set(re.findall(r'''\bsong\(['"]([\w-]+)''', code)) - {track}:
        r.add('FAIL', 'identity.track', f'plays "{played}", and the card does not say so. Put "track": "{played}" on it')
    if track:
        r.hold(track in shelf, 'rights.track', f"{shelf[track]['title']} by {shelf[track]['artist']}, {shelf[track]['licence']}, read {shelf[track]['licenceRead']}: {shelf[track]['page']}" if track in shelf else f'"{track}" is not in music/shelf.json, so nobody has read its licence', 'FAIL')
        others = [c['id'] for c in cards.values() if c['id'] != name and c.get('track') == track]
        r.hold(not others, 'identity.track', f'{others} already use this track' if others else 'no other show or app uses this track', 'FAIL')
    strings = PLUCKED.findall(mine['music'])
    strings += re.findall(r'\b(pizz|guitar)\(', code)
    r.hold(not strings or mine.get('strings_ok'), 'identity.plucked strings', f'{sorted(set(strings))}: the owner is tired of them. Use wind, keys, bells or drums, or put his words in `strings_ok`' if strings else 'none', 'FAIL')


NUMBER = re.compile(r"\d|\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|sixty|hundred|thousand|half|percent)\b", re.I)


def fact_checks(r, f):
    if f['facts'] == 'none':
        r.add('pass', 'facts.file', 'declared to claim nothing. The reviewer still looks for claims')
        return
    path = os.path.join(HERE, f['facts']) if f['facts'] else None
    if not path or not os.path.exists(path):
        r.add('FAIL', 'facts.file', "no fact file. Set FACTS = 'facts/<name>.md', or 'none' if nothing in it is a claim")
        return
    body = open(path).read()
    links = re.findall(r'https?://\S+', body)
    r.hold(bool(links), 'facts.sources', f'{len(links)} sources in {f["facts"]}', 'FAIL')
    numbers = [f'"{t}"' for t in f['said'] if NUMBER.search(t)]
    if numbers:
        r.add('look', 'facts.numbers', 'open the source again for ' + ', '.join(numbers))


def film_checks(r, film):
    p = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', film], capture_output=True, text=True, check=True).stdout)
    v = next(s for s in p['streams'] if s['codec_type'] == 'video')
    r.hold((v['width'], v['height']) == (1080, 1920), 'film.size', f"{v['width']}x{v['height']}", 'FAIL')
    log = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', film, '-vf', 'scale=270:-2,blackdetect=d=0.3:pix_th=0.06,freezedetect=n=-60dB:d=2', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    tail = log[log.rfind('Summary:'):]
    lufs, peak = (float(re.search(p, tail).group(1)) for p in (r'I:\s+(-?[\d.]+) LUFS', r'Peak:\s+(-?[\d.]+) dBFS'))
    r.hold(-16 <= lufs <= -12.5, 'film.loudness', f'{lufs:.1f} LUFS (phones want about -14)', 'FAIL')
    r.hold(peak <= -0.9, 'film.peak', f'{peak:.1f} dB')
    length = float(p['format']['duration'])
    black = [m for m in re.findall(r'black_start:([\d.]+)', log) if float(m) < length - 1]
    r.hold(not black, 'film.black', f'black at {black}' if black else 'no black gaps', 'FAIL')
    still = re.findall(r'freeze_start: ([\d.]+)', log)
    r.hold(not still, 'film.frozen', f'nothing moves from {still} s' if still else 'something is always moving')


QUESTIONS = """# Watch this as a stranger

You have not seen the script and nobody has told you what the film is for. Look at
the sheets in order and read what is heard. Answer from what is there, not from
what was probably meant. "I could not tell" is a useful answer.

1. By second three: who is this, and what do they want?
2. Tell the story back, one sentence for each thing that happens, with its time.
3. Where did you have to guess? Name every word, joke or object nobody explained.
4. What would you know or do tomorrow because of this?
5. Every claim about the real world, word for word. Is it true? Open a source.
6. Every picture where something is cut off, hidden, inside something else, or covered by words.
7. Which two moments look or sound most alike? Which one second would you cut?
8. Would you send it to anyone? Who, and what would you write?

Finish with the three changes that would help most, the biggest first.
"""


def packet(r, f, film, out, ears):
    os.makedirs(out, exist_ok=True)
    length = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', film], capture_output=True, text=True, check=True).stdout)
    # Two pictures a second, twelve to a sheet, each stamped with its time.
    from PIL import Image, ImageDraw, ImageFont
    font = ImageFont.truetype(os.path.join(HERE, 'fonts', 'lilita-one.ttf'), 30)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', film, '-vf', 'fps=2,scale=360:640', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
    shots = np.frombuffer(raw, np.uint8).reshape(-1, 640, 360, 3)
    for s in range(math.ceil(len(shots) / 12)):
        sheet = Image.new('RGB', (6 * 366, 2 * 646), (20, 20, 24))
        d = ImageDraw.Draw(sheet)
        for k, im in enumerate(shots[s * 12:s * 12 + 12]):
            x, y = k % 6 * 366, k // 6 * 646
            sheet.paste(Image.fromarray(im), (x, y))
            d.text((x + 10, y + 6), f'{(s * 12 + k) / 2:.1f}s', font=font, fill=(255, 255, 255), stroke_width=4, stroke_fill=(0, 0, 0))
        sheet.save(os.path.join(out, f'sheet-{s + 1}.jpg'), quality=88)
    heard = []
    if ears:
        from voice import listener
        hear = listener(ears)
        a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', film, '-ac', '1', '-ar', '24000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
        cuts = [0.0]  # a cut where each line begins: one inside a sentence loses its words, and so does a second line in the same piece
        for t in sorted(f['starts']):
            if t - cuts[-1] >= .8:
                cuts.append(max(0.0, t - .1))
        for t, u in zip(cuts, cuts[1:] + [length]):  # what comes out of the speaker, music and all
            heard.append(f'{t:.0f} to {u:.0f} s: {hear(a[int(t * 24000):int((u + .3) * 24000)])}')
    else:
        heard = [f'{a:.1f} s: {t}' for a, t in sorted(zip(f['starts'], f['said']))]
    open(os.path.join(out, 'heard.txt'), 'w').write('\n'.join(heard) + '\n')
    open(os.path.join(out, 'QUESTIONS.md'), 'w').write(QUESTIONS)
    r.add('look', 'review.packet', f'{out}: give this folder, and nothing else, to a reviewer who has not seen the script')
    # Kept beside the packet, not in it, so the reviewer cannot read the answers.
    must = out.rstrip('/') + '.must-understand.txt'
    open(must, 'w').write('\n'.join(f['must']) + '\n')
    r.hold(bool(f['must']), 'review.answers', f'{len(f["must"])} things a stranger has to be able to say back: {must}' if f['must'] else 'UNDERSTAND is empty: write what a stranger must be able to say back')


def main():
    a = argparse.ArgumentParser()
    a.add_argument('what')
    a.add_argument('voices', nargs='?')
    a.add_argument('--lines')
    a.add_argument('--show', help='the card in shows/ this belongs to')
    a.add_argument('--shows', action='append', default=[], help='more folders of cards, for apps kept out of this repository')
    a.add_argument('--film')
    a.add_argument('--music', help='the music and effects without the voice')
    a.add_argument('--packet')
    a.add_argument('--ears')
    o = a.parse_args()
    sys.path.insert(0, HERE)
    f = from_script(o.what, o.lines) if o.what.endswith('.json') else from_flat(o.what, o.voices) if os.path.exists(os.path.join(HERE, '..', 'flat', o.what + '.timing.js')) else from_episode(o.what, o.voices)
    r = Report()
    sys.path.insert(0, os.path.join(HERE, '..'))
    import trends
    report = trends.latest()
    old = trends.problems(json.load(open(report))) if report else ['no trend report. Use the trend-scout skill']
    r.hold(not old, 'idea.trends', old[0] if old else 'the trend report is fresh')
    rows = measure(f['folder'], f['lines'])
    voice_checks(r, f, rows)
    timing_checks(r, f, rows)
    identity_checks(r, f, o.show or f['show'] or o.what, [os.path.join(HERE, 'shows'), *o.shows], [os.path.join(HERE, o.what + '.py'), os.path.join(HERE, '..', 'flat', o.what + '.score.py')], os.path.dirname(o.what) if os.path.isabs(o.what) else None)
    music = o.music or (f['folder'] and os.path.join(f['folder'], 'music.wav'))
    if music and os.path.exists(music):
        import soundfile
        from check_sound import ALIKE, against, fingerprint
        near = against(o.show or f['show'] or o.what, fingerprint(*soundfile.read(music)))[:1]
        r.hold(not near or near[0][0] <= ALIKE, 'identity.sound', f'closest is {near[0][1]}, {near[0][0]:.2f} alike (over {ALIKE} is the same band)' if near else 'nothing to compare with yet', 'FAIL')
    else:
        r.add('look', 'identity.sound', 'no music.wav to listen to. Make one with score.py or `sound.py ... --music` and pass --music')
    fact_checks(r, f)
    if o.film:
        film_checks(r, o.film)
        if o.packet:
            packet(r, f, o.film, o.packet, o.ears)
    bad = sum(s == 'FAIL' for s, _, _ in r.rows)
    warn = sum(s == 'WARN' for s, _, _ in r.rows)
    print(f'\n{bad} to fix, {warn} to fix or explain. Nobody has listened to it yet.')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
