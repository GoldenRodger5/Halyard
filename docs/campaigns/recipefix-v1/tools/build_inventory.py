#!/usr/bin/env python3
"""Read-only inventory of the RecipeFix campaign v1 assets (writes only the JSON it is told to).

Every file is hashed from disk; scores, findings and checks come from the critique ledger.
Nothing here edits an original, the ledger or the media folders.
usage: build_inventory.py OUT.json
"""
import hashlib, json, os, re, sys, collections

MEDIA = '/Volumes/T9/Halyard-media'
LEDGER = f'{MEDIA}/critique-ledger/ledger.jsonl'
SLOTS_TS = '/Users/isaacmineo/PROJECT_2025/halyard-proofs-20261208/packages/marketing/src/critique/campaign-manifest.ts'

def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()

def parse_slots():
    src = open(SLOTS_TS).read()
    slots = []
    for m in re.finditer(r"^\s*(video|carousel|image|text)\((.*)\),\s*$", src, re.M):
        kind, args = m.group(1), m.group(2)
        parts = re.findall(r"'((?:[^'\\]|\\.)*)'|(\d+)", args)
        vals = [a if a != '' else int(b) for a, b in parts]
        if kind == 'video':
            sid, week, day, row, title, folder = vals[:6]; note = vals[6] if len(vals) > 6 else ''
            slots.append(dict(id=sid, type='video', week=week, day=day, planRow=row, title=title, folder=folder, planNote=note))
        elif kind == 'carousel':
            sid, week, title, folder, note = vals[:5]
            slots.append(dict(id=sid, type='carousel', week=week, day='Tue', planRow='C', title=title, folder=folder, planNote=note))
        elif kind == 'image':
            sid, week, title, folder = vals[:4]
            slots.append(dict(id=sid, type='image', week=week, day='Sun', planRow='D', title=title, folder=folder, planNote=''))
        else:
            week, day, post, title = vals[:4]
            slots.append(dict(id=f'w{week}-{day.lower()}-{post}', type='text', week=week, day=day, planRow='E', title=title, folder='claude-20261208-recipefix-x-posts-v2', postId=post, planNote=''))
    return slots

def load_ledger():
    reviews = collections.defaultdict(list); findings = {}; order = []; checks = collections.defaultdict(list)
    for line in open(LEDGER):
        r = json.loads(line)
        if r['type'] == 'review': reviews[r['review']['assetId']].append(r['review'])
        elif r['type'] == 'finding': findings[r['finding']['id']] = dict(r['finding']); order.append(r['finding']['id'])
        elif r['type'] == 'state':
            if r['findingId'] in findings: findings[r['findingId']]['state'] = r['state']
        elif r['type'] == 'check': checks[r['run']['assetId']].append(r['run'])
    return reviews, findings, checks

def ledger_view(asset, current_sha, reviews, findings, checks):
    rv = sorted(reviews.get(asset, []), key=lambda x: x['createdAt'])
    last = rv[-1] if rv else None
    fs = [f for f in findings.values() if f['assetId'] == asset]
    openf = [f for f in fs if f['state'] == 'open']
    sev = collections.Counter(f['severity'] for f in openf)
    ck = sorted(checks.get(asset, []), key=lambda x: x['at'])
    lastck = ck[-1] if ck else None
    return dict(
        reviewCount=len(rv),
        lastReview=None if not last else dict(file=last['assetVersion']['file'], sha256=last['assetVersion']['sha256'], total=last['total'], scores=last['scores'], pass_=last['pass'], at=last['createdAt'], reviewerKind=last['reviewerKind'], onCurrentBytes=(last['assetVersion']['sha256'] == current_sha) if current_sha else None),
        priorTotals=[dict(file=r['assetVersion']['file'], total=r['total'], pass_=r['pass']) for r in rv[:-1]],
        openFindings=dict(sev),
        openMajorOrBlocker=[dict(id=f['id'], severity=f['severity'], category=f['category'], detail=f['detail'][:240]) for f in openf if f['severity'] in ('blocker', 'major')],
        lastCheck=None if not lastck else dict(at=lastck['at'], onCurrentBytes=(lastck['assetVersion']['sha256'] == current_sha) if current_sha else None, results={r['check']: r['passed'] for r in lastck['results']}),
    )

def file_entry(role, path):
    e = dict(role=role, path=path, sha256=sha256(path), bytes=os.path.getsize(path))
    return e

def main(out):
    slots = parse_slots()
    reviews, findings, checks = load_ledger()
    reg = {}
    for s in slots:
        folder = f"{MEDIA}/{s['folder']}"
        rec = json.load(open(f'{folder}/record.json'))
        a = reg.setdefault(s['folder'], dict(folder=s['folder'], path=folder, type=s['type'], brand=rec.get('brand'), format=rec.get('format'), recordId=rec.get('id'), files=[], slots=[], posts={}, sources=[], disclosures={}))
        a['slots'].append(s['id'])
        if a['files']:  # text folder is shared by 12 slots
            continue
        final = rec.get('final') or {}
        if s['type'] == 'video':
            a['files'].append(file_entry('final_video', final['file'] if os.path.isabs(final['file']) else f"{folder}/{final['file']}"))
            a['durationSeconds'] = final.get('durationSeconds')
        elif s['type'] in ('carousel', 'image'):
            for i, sl in enumerate(final['slides'], 1):
                e = file_entry(f'slide_{i:02d}' if s['type'] == 'carousel' else f'image_{i}', f'{folder}/{sl}')
                a['files'].append(e)
            deriv = f'{folder}/ig-jpeg/derivation.json'
            if os.path.exists(deriv):
                d = json.load(open(deriv))
                a['derivation'] = dict(path=deriv, sha256=sha256(deriv), files=[dict(post=x.get('post'), source=x['source'], sourceSha256=x['sourceSha256'], jpeg=x['jpeg'], jpegSha256=x['jpegSha256'], dims=x['dims']) for x in d['files']])
        else:
            a['files'].append(file_entry('post_txt', f'{folder}/post.txt'))
        pt = f'{folder}/post.txt'
        if os.path.exists(pt) and s['type'] != 'text':
            a['captionFile'] = dict(path=pt, sha256=sha256(pt), text=open(pt).read().strip())
        a['posts'] = {k: dict(platform=v.get('platform'), kind=v.get('kind'), text=v.get('text'), ai_voice=v.get('ai_voice'), media=v.get('media'), mediaNote=v.get('mediaNote')) for k, v in (rec.get('posts') or {}).items()}
        a['sources'] = [dict(id=x.get('id'), name=x.get('name'), url=x.get('url')) for x in (rec.get('sources') or [])]
        d = rec.get('disclosures') or {}
        a['disclosures'] = {k: d[k] for k in d if k in ('audioListened', 'voiceCommercialRights', 'review', 'productionReview', 'screens', 'imagery', 'recordedText')}
        a['qaPassed'] = (rec.get('qa') or {}).get('passed')
        cur = a['files'][0]['sha256'] if s['type'] == 'video' else (sha256(f'{folder}/post.txt') if s['type'] == 'text' else None)
        if s['type'] in ('carousel', 'image'):
            cur = None
        a['ledger'] = ledger_view(s['folder'], cur, reviews, findings, checks)
    out_obj = dict(generatedAt='2026-12-09', slots=slots, assets=list(reg.values()))
    # optional additions and hybrid candidates (not in the 33)
    opt = {}
    for name, d in (('carousel-pan-areas', 'claude-20261208-premium-pilot/carousel-pan-areas'), ('carousel-know-your-number', 'claude-20261208-premium-pilot/carousel-know-your-number')):
        folder = f'{MEDIA}/{d}'; rec = json.load(open(f'{folder}/record.json')); slides = rec['final']['slides']
        files = [file_entry(f'slide_{i:02d}', f'{folder}/{s}') for i, s in enumerate(slides, 1)]
        jp = sorted(f for f in os.listdir(f'{folder}/ig-jpeg') if f.endswith('.jpg') and any(s.replace('.png', '') == f[:-4] for s in slides)) if False else None
        opt[name] = dict(folder=d, path=folder, type='carousel', brand=rec.get('brand'), files=files, captionFile=dict(path=f'{folder}/post.txt', sha256=sha256(f'{folder}/post.txt'), text=open(f'{folder}/post.txt').read().strip()), sources=[dict(id=x.get('id'), name=x.get('name'), url=x.get('url')) for x in rec.get('sources', [])], ledger=ledger_view(name, None, reviews, findings, checks), version=rec['final'].get('version'))
    out_obj['optionalCarousels'] = opt
    json.dump(out_obj, open(out, 'w'), indent=1)
    print(len(slots), 'slots;', len(reg), 'assets;', sum(len(a['files']) for a in reg.values()), 'files hashed')

if __name__ == '__main__':
    main(sys.argv[1])
