#!/usr/bin/env python3
"""Qualifies CAMPAIGN_MANIFEST_20261209.json against the CURRENT bytes (H-A) and writes the attribution join (H-B).

usage: qualify_manifest.py PACKET_DIR MANIFEST.json            (rewrites MANIFEST.json in place; idempotent)

It re-derives, never trusts: every file hash is recomputed from disk, every copy hash from the copy, every score is
compared with the review ledger entry in PACKET_DIR/inventory.json (hash-bound to the exact bytes, or not). Nothing is
regenerated and no historical iteration is re-scored. Nothing is approved, scheduled or published.

`qualified_pending_human_review` means ONLY: the machine gates below all pass and a person still has to listen, look and
approve. It never means accepted creative. Anything with a stale or unbound score, a weak score, an open defect-class major
finding, an unconfirmed provenance or a byte/hash mismatch is `review_required_current_bytes` or `held`, with a code.
"""
import hashlib, json, os, sys, uuid
from urllib.parse import urlencode

NS = uuid.UUID('6f0a3c2e-5b1d-4c7a-9e84-2d1f0b7a5c93')  # must equal CAMPAIGN_PLACEMENT_NAMESPACE in packages/core/src/campaignImport.ts
BAR = 8.5
sha = lambda b: hashlib.sha256(b if isinstance(b, bytes) else b.encode()).hexdigest()
QUALIFIED, REVIEW, HELD = 'qualified_pending_human_review', 'review_required_current_bytes', 'held'
# A weak kept text may point at a stronger EXISTING text on the same subject. Nothing is rewritten or generated.
STRONGER = {
    'rfv1-w2-x04': dict(contentId='rfv1-w2-x02', score=9.0, why='x02 makes the same point (the steps are the point) at 9.0 with no provenance hold; both are reserve'),
    'rfv1-w3-x06': dict(contentId='rfv1-w3-x07', score=8.5, why='x07 covers the plan-your-week-to-one-list message at 8.5; it carries its own hold (confirm the 41 lines)'),
    'rfv1-w4-x08': None,
    'rfv1-w4-x09': None,
}
NO_STRONGER = {
    'rfv1-w4-x08': 'No other existing text covers Cook with AI at 8.5 or above; a privacy-scoped rewrite already scored 7.0 and was not adopted. Stays reserve and held.',
    'rfv1-w4-x09': 'No other existing text covers Cook with AI; stays reserve and held (8.0).',
}


def stamp(base, platform, category, content_item_id):
    return base + '?' + urlencode([('utm_source', platform), ('utm_medium', 'social'), ('utm_campaign', category), ('utm_content', content_item_id)])


def attribution_join(p):
    cid = str(uuid.uuid5(NS, f"{p['brand']}|{p['campaignId']}|{p['placementId']}"))
    base = p['destinationUrl'].split('?')[0]
    final = stamp(base, p['platform'], p['utm']['utm_campaign'], cid)
    copy, final_copy = p.get('copy'), p.get('copy')
    tpl = p.get('copyTemplate')
    if tpl and '{link}' in tpl: final_copy = tpl.replace('{link}', final)
    elif copy and p['destinationUrl'] in copy: final_copy = copy.replace(p['destinationUrl'], final)
    return dict(
        contentItemId=cid, linkUrl=base, finalLinkUrl=final,
        scoringUtm=dict(utm_source=p['platform'], utm_medium='social', utm_campaign=p['utm']['utm_campaign'], utm_content=cid),
        finalCopy=final_copy if final_copy != copy else None,
        finalCopySha256=sha(final_copy) if final_copy is not None else None,
        manifestCopySha256=p.get('copySha256'),
        note='Production scoring join (scoring/attribution.ts): utm_medium=social, utm_content=content item UUID. The stable ids on this placement are the report keys; the UUID is only the join. Minted before any snapshot or copy hash; never restamped.')


def main(packet, path):
    m = json.load(open(path))
    inv = json.load(open(f'{packet}/inventory.json'))
    led = {a['folder']: a['ledger'] for a in inv['assets'] if a.get('ledger')}
    counts = {}
    for p in m['placements']:
        blockers, owner, notes = [], [], []
        files = [*p['assetFiles'], *(p.get('derivativeFiles') or [])]
        ok_bytes = all(os.path.exists(f['path']) and sha(open(f['path'], 'rb').read()) == f['sha256'] for f in files) if files else None
        if ok_bytes is False: blockers.append('BYTES_MISMATCH')
        title = p.get('title')
        ok_copy = None
        if p.get('copy') is not None:
            ok_copy = sha(p['copy'] + (('\n' + title) if title else '')) == p['copySha256'] or sha(p['copy']) == p['copySha256']
            if not ok_copy: blockers.append('COPY_HASH_MISMATCH')
        qcp = (p.get('qc') or {}).get('passed')
        if qcp is False: blockers.append('TECHNICAL_QC_FAILED')
        rv = p['review']
        crit = p['attribution'].get('criticAssetId')
        l = led.get(crit)
        lr = (l or {}).get('lastReview')
        is_video = p['variant'].endswith('_9x16')
        if is_video and l:
            bound = bool(lr) and len(p['assetFiles']) == 1 and lr['sha256'] == p['assetFiles'][0]['sha256']
            basis = 'review_sha_equals_current_bytes' if bound else 'review_is_of_earlier_bytes'
        elif p['variant'] == 'text':
            bound, basis = False, 'text_score_is_not_hash_bound_to_this_copy'
        elif l:
            bound, basis = False, 'review_not_hash_bound_to_current_files'
        elif p.get('optional') and 'swap' in p['contentId']:
            bound, basis = False, 'sampled_frame_candidate_no_independent_receipt'
        else:
            bound, basis = False, 'no_ledger_entry_for_this_asset'
        # the manifest flag must agree with what was recomputed; a true flag that is not bound is corrected, never kept
        rv['onCurrentBytes'] = True if bound else (False if basis == 'review_is_of_earlier_bytes' else None)  # a sampled-frame producer score is not an independent score on the bytes
        if basis == 'review_is_of_earlier_bytes': blockers.append('SCORE_STALE')
        elif not bound and basis != 'sampled_frame_candidate_no_independent_receipt': blockers.append('CURRENT_BYTES_UNVERIFIED')
        if basis == 'sampled_frame_candidate_no_independent_receipt': blockers += ['NO_INDEPENDENT_REVIEW_RECEIPT', 'NO_APPROVED_COPY']
        if rv['total'] is None or rv['total'] < BAR: blockers.append('WEAK_SCORE')
        majors = [f for f in (l or {}).get('openMajorOrBlocker', []) if f.get('category') != 'audio_unverified']
        if majors: blockers.append('OPEN_MAJOR_DEFECT')
        if any('confirm the recording provenance' in h.lower() or 'confirm the 41 ingredient lines' in h.lower() for h in p['holds']): blockers.append('PROVENANCE_UNCONFIRMED')
        # owner gates: always open, never cleared by a machine
        owner += ['OWNER_PUBLICATION_APPROVAL', 'RIGHTS_HUMAN_APPROVAL', 'ACCOUNT_IDENTITY_LIVE_READBACK']
        if p['disclosure'].get('aiVoice'): owner += ['LISTEN_TO_AUDIO', 'VERIFY_AI_DISCLOSURE_ON_PLATFORM']
        if is_video and p['platform'] == 'tiktok': owner.append('TIKTOK_SANDBOX_MANUAL_ONLY')
        if p['variant'] != 'text' and not is_video: owner.append('LOOK_AT_EXACT_FILES')
        if p['variant'] == 'text': owner.append('READ_FINAL_COPY')
        if p.get('reserve'): notes.append('reserve: not in the scheduled calendar')
        if p.get('optional'): notes.append('optional: not one of the planned pieces')
        status = HELD if (set(blockers) - {'SCORE_STALE', 'CURRENT_BYTES_UNVERIFIED'}) else (REVIEW if blockers else QUALIFIED)
        q = dict(verifiedOn='2026-12-11', planned=not p.get('optional') and not p.get('reserve'), blockers=sorted(set(blockers)), ownerGates=owner,
                 gates=dict(bytesOnDisk=ok_bytes, copyHash=ok_copy, technicalQc=qcp, scoreAtLeast8_5=bool(rv['total'] is not None and rv['total'] >= BAR), scoreBoundToCurrentBytes=bound, reviewBasis=basis, openDefectMajors=len(majors)))
        if p['contentId'] in STRONGER or p['contentId'] in NO_STRONGER:
            q['strongerExisting'] = STRONGER.get(p['contentId']) or dict(contentId=None, why=NO_STRONGER[p['contentId']])
        if notes: q['notes'] = notes
        p['qualification'] = q
        p['qualificationStatus'] = status
        p['attributionJoin'] = attribution_join(p)
        # honest human-readable hold for anything not machine-qualified
        want = {'SCORE_STALE': 'The independent score is on earlier bytes than the file that would post; a new independent review of the exact current bytes is required before this can qualify.',
                'CURRENT_BYTES_UNVERIFIED': 'No independent score is hash-bound to these exact current bytes; an independent review of the current bytes is required before this can qualify.',
                'WEAK_SCORE': f"Independent score {rv['total']} is below the {BAR} bar; it cannot qualify as it stands."}
        for b in q['blockers']:
            if b in want and want[b] not in p['holds'] and not (b == 'SCORE_STALE' and any('is on an earlier file' in h for h in p['holds'])): p['holds'].append(want[b])
        key = (status, 'planned' if q['planned'] else 'reserve' if p.get('reserve') else 'optional')
        counts[key] = counts.get(key, 0) + 1
    m['revision'] = '2026-12-11 qualification: scores bound to bytes, attribution join minted, status vocabulary tightened'
    m['qualifiedOn'] = '2026-12-11'
    m['qualificationPolicy'] = ('qualified_pending_human_review = every machine gate passes (bytes, copy hash, technical QC, score >= 8.5 hash-bound to the exact current bytes, no open defect-class major finding, no unconfirmed provenance) '
                                'and a person must still listen, look and approve. review_required_current_bytes = bytes and copy verified but no independent score is bound to them. held = anything else. None of the three is acceptance.')
    json.dump(m, open(path, 'w'), indent=1)
    for k in sorted(counts): print(k, counts[k])


if __name__ == '__main__':
    main(*sys.argv[1:3])
