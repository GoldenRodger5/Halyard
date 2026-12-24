"""Is the trend report sound, and is it still fresh?

    python trends.py latest.json [--for pip]

    { "date": "2026-12-22", "blocked": ["tiktok.com refuses robots"],
      "findings": [{ "id", "what", "status", "sure", "links": [], "use", "until"? }],
      "ideas": [{ "for": "pip", "idea", "because": "finding id", "opens" }] }
"""
import argparse
import datetime
import json
import os
import sys

FRESH = 10  # days
STATUS, SURE = ('rising', 'steady', 'fading', 'avoid'), ('measured', 'reported', 'guess')
PLACES = [os.environ.get('HALYARD_TRENDS', ''), os.path.expanduser('~/.halyard-models/studio/trends/latest.json'), '/mnt/project-files/trends/latest.json']


def age(d, today=None):
    return ((today or datetime.date.today()) - datetime.date.fromisoformat(d['date'])).days


def problems(d, today=None):
    today = today or datetime.date.today()
    out = []
    if age(d, today) > FRESH:
        out.append(f"{age(d, today)} days old, and {FRESH} is the limit. Look again before choosing an idea")
    if age(d, today) < 0:
        out.append('dated in the future')
    ids = {}
    for f in d.get('findings', []):
        name = f.get('id', '?')
        if name in ids:
            out.append(f'{name}: twice')
        ids[name] = f
        if f.get('status') not in STATUS:
            out.append(f'{name}: status must be one of {", ".join(STATUS)}')
        if f.get('sure') not in SURE:
            out.append(f'{name}: sure must be one of {", ".join(SURE)}')
        if f.get('sure') != 'guess' and not any(x.startswith('https://') for x in f.get('links', [])):
            out.append(f'{name}: says {f.get("sure")} and has no link')
        if not f.get('use', '').strip():
            out.append(f'{name}: says nothing about what to do')
    if not any(f.get('status') in ('avoid', 'fading') for f in ids.values()):
        out.append('nothing to stop doing. Nobody looked for that')
    for i in d.get('ideas', []):
        f = ids.get(i.get('because'))
        if not f:
            out.append(f"idea \"{i.get('idea', '')[:40]}\" rests on nothing in the report")
        elif f['status'] in ('avoid', 'fading'):
            out.append(f"idea \"{i['idea'][:40]}\" rests on {f['id']}, which is {f['status']}")
        elif f.get('until') and datetime.date.fromisoformat(f['until']) < today:
            out.append(f"idea \"{i['idea'][:40]}\" is over: {f['id']} ended {f['until']}")
    return out


def latest():
    return next((p for p in PLACES if p and os.path.exists(p)), None)


if __name__ == '__main__':
    a = argparse.ArgumentParser()
    a.add_argument('report', nargs='?', default=latest())
    a.add_argument('--for', dest='show')
    o = a.parse_args()
    if not o.report:
        sys.exit('no trend report. Use the trend-scout skill to make one')
    d = json.load(open(o.report))
    bad = problems(d)
    for b in bad:
        print('FAIL ', b)
    if o.show:
        for f in d['findings']:
            print(f"{f['status']:7} {f['what']}  ->  {f['use']}")
        for i in d['ideas']:
            if i['for'] == o.show:
                print(f"IDEA    {i['idea']}\n        opens: {i.get('opens', '')}")
    print(f"{o.report}: {age(d)} days old, {len(d['findings'])} findings, {len(d['ideas'])} ideas, {len(bad)} to fix")
    sys.exit(bool(bad))
