"""Structural review checks only. Never publishes."""
from pathlib import Path
import json,sys,hashlib
p=Path(sys.argv[1]); episode=json.loads(p.read_text())
for k in ['title','stage','premise','share_trigger','arc','fact','beats','script','cast','shots','gates','analytics']:
    assert k in episode, f'Missing {k}'
assert episode['fact']['source'].startswith('https://'), 'Fact lacks source'
assert len(episode['beats'])>=5
assert len({r['speaker'] for r in episode['script']})>=2
assert all(x['end']>x['start'] for x in episode['script'])
assert all(a['end']<=b['start'] for a,b in zip(episode['script'],episode['script'][1:])), 'Overlapping dialogue: document overlap explicitly'
for s in episode['shots']:
    assert all(k in s and s[k] for k in ['name','intent','blocking','listener','camera'])
print('Structural episode checks passed.')
g=episode['gates']
required=['script_review','fact_review','visual_review','technical_qc','cast_lock','identity_review','human_voice_review','owner_approval']
missing=[k for k in required if g.get(k)!='pass']
if missing: print('PUBLICATION HOLD:',', '.join(missing))
else: print('Required recorded gates pass; publishing remains a separate owner-authorized action.')
