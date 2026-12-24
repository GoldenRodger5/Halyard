"""Production receipts for the hybrid proofs: every asset of a finished film with its sha256, the model and request
that made it, estimated and actual cost, rights and the disclosure it implies.  Every paid generation is listed,
accepted or not, so the spend adds up.  Nothing here accepts anything: human acceptance stays PENDING.

    python3 -I receipts.py STUDIO_ROOT a1|b1 RENDER_JSON
RENDER_JSON is the JSON the entrypoint printed (pnpm mk hybrid-note / hybrid-onion)."""
import glob, hashlib, json, os, sys

ROOT, PROOF, RENDER = sys.argv[1], sys.argv[2], sys.argv[3]
sha = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()
raw = open(RENDER).read(); render = json.loads(raw[raw.index('\n{') + 1 if not raw.startswith('{') else 0:])
D = os.path.join(ROOT, 'A1-the-note' if PROOF == 'a1' else 'B1-onion-second-key'); prod = os.path.join(D, 'production')
prov = {f['file']: f for f in json.load(open(os.path.join(ROOT, 'provenance.json')))['files']}

def keyframe(rel):
    p = prov.get(rel, {}); f = os.path.join(ROOT, rel)
    return {'file': f, 'sha256': sha(f), 'kind': 'generated still (accepted storyboard keyframe)', 'model': p.get('model'), 'endpoint': p.get('endpoint'),
            'prompt': p.get('prompt'), 'costUsd': {'estimate': p.get('estimatedUsd') or p.get('estimateUsd'), 'actual': p.get('actualUsd')},
            'rights': 'AI-generated image (provider terms: output owned by the user); first-party prompt', 'madeBy': 'earlier round (studio provenance.json)'}

jobs = {}
for f in glob.glob(os.path.join(prod, '_generations/jobs/*.json')):
    j = json.load(open(f)); jobs[j.get('key') or os.path.basename(f)[:-5]] = j
paid, spend = [], {}
for f in sorted(glob.glob(os.path.join(prod, 'takes/*.receipt.json'))):
    r = json.load(open(f)); c = r.get('cost') or {}
    job = jobs.get(r.get('generationKey'), {}); rev = job.get('review') or {}
    out = r.get('output') or {}
    item = {'name': r['name'], 'model': r.get('model'), 'provider': r.get('provider'), 'operationId': r.get('operationId'), 'generationKey': r.get('generationKey'),
            'request': {k: v for k, v in (r.get('request') or {}).items() if k in ('mode', 'aspectRatio', 'seconds', 'params', 'references', 'prompt', 'text', 'voice')},
            'file': out.get('file'), 'sha256': out.get('sha256'), 'costUsd': {'estimate': c.get('estimateUsd'), 'actual': c.get('actualUsd')},
            'producerVerdict': rev.get('verdict', 'settled, not reviewed'), 'producerReason': rev.get('reason'), 'commercialRights': r.get('commercialRights'),
            'humanAcceptance': 'PENDING'}
    paid.append(item); m = spend.setdefault(r.get('model') or '?', {'calls': 0, 'estimateUsd': 0.0, 'actualUsd': 0.0})
    m['calls'] += 1; m['estimateUsd'] += c.get('estimateUsd') or 0; m['actualUsd'] += c.get('actualUsd') or 0
for m in spend.values(): m['estimateUsd'], m['actualUsd'] = round(m['estimateUsd'], 4), round(m['actualUsd'], 4)

if PROOF == 'a1':
    sel = json.load(open(os.path.join(prod, 'selection.json')))['shots']
    used = ['a1-k1v2-hook', 'a1-k2v2-books-try', 'a1-k2b-books-fail', 'a1-k4-attempt-inside', 'a1-k5-sealed-door', 'a1-k3-attempt-twine', 'a1-k3b-door-smack', 'a1-k6-silhouette-wide', 'a1-k7v2-closeup-half-cherry']
    stills = [keyframe(f'A1-the-note/keyframes/{k}.png') for k in used if os.path.exists(os.path.join(ROOT, f'A1-the-note/keyframes/{k}.png'))]
    derived = [{'file': f, 'sha256': sha(f), 'kind': 'deterministic derivative (tools/hybrid: board916.py, a1_frames.py, a1_clips.py)'} for f in
               sorted(glob.glob(os.path.join(prod, 'frames/*.png')) + glob.glob(os.path.join(prod, 'clips/*.mp4')) + glob.glob(os.path.join(prod, 'clips/*.json')))]
    disclosure = 'Images and video shots in this film are AI-generated. Sound effects are synthetic.'
    selection = sel
else:
    plates = json.load(open(os.path.join(prod, 'plates/plates.json')))
    stills = [keyframe('B1-onion-second-key/keyframes/b1-k2-relay.png'), keyframe('B1-onion-second-key/keyframes/b1-k4-knife.png'),
              {'file': plates['inputs']['photo']['file'], 'sha256': plates['inputs']['photo']['sha256'], 'kind': 'real photograph (frame 0)', 'rights': plates['inputs']['photo']['licence'], 'model': None}]
    derived = [{'file': os.path.join(prod, 'plates', k), 'sha256': v, 'kind': 'deterministic derivative (tools/hybrid/b1_plates.py)'} for k, v in plates['outputs'].items()]
    vc = json.load(open(os.path.join(prod, 'voice-compare.json')))
    selection = {'narration': 'el-brand (ElevenLabs eleven_v4, brand voice), lines l1 l2 l3r l4 l5 l6', 'comparison': {k: {kk: v.get(kk) for kk in ('meanWer', 'speechSeconds', 'termsHeard') if kk in v} for k, v in vc.items()}}
    disclosure = 'Diagrams and illustrations are AI-generated. Voiceover is synthetic. Onion photo: Ocdp, CC0, Wikimedia Commons.'

receipt = {
    'schema': 1, 'proof': PROOF, 'film': render.get('video'), 'cover': render.get('cover'),
    'status': {'preproduction': f"{render.get('status')} (independent: {', '.join(sorted(set((render.get('preproductionReview') or {}).get('reviewers', []))))}; producer {(render.get('preproductionReview') or {}).get('producer')})",
               'finalMediaReview': 'PENDING: needs an independent full-playback-and-audio review', 'humanAcceptance': 'PENDING: no take or film is accepted until a person accepts it'},
    'disclosure': disclosure, 'selection': selection, 'paidGenerations': paid, 'spendByModel': spend,
    'sourceStills': stills, 'derived': derived, 'foley': render.get('foley'),
    'fonts': 'Inter, Instrument Serif (SIL OFL 1.1) staged by openStudio; note lettering in macOS Noteworthy (system font, rendered locally)' if PROOF == 'a1' else 'Inter, Instrument Serif (SIL OFL 1.1) staged by openStudio',
    'code': ['packages/marketing/src/formats/hybridProofs.ts', 'packages/marketing/video/HybridFilm.tsx', 'packages/marketing/tools/hybrid/'],
}
out = os.path.join(D, 'final', 'production-receipt.json'); json.dump(receipt, open(out, 'w'), indent=1)
print(out, json.dumps(spend))
