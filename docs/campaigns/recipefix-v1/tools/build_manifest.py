#!/usr/bin/env python3
"""Builds CAMPAIGN_MANIFEST_20261209.json from inventory.json (hashes from disk), video_qc.json, image_qc.json and text_posts_20261209.json.
Nothing is scheduled, approved or published: humanApprovalStatus is 'pending' for every placement.
usage: build_manifest.py PACKET_DIR TEXTS.json OUT.json
"""
import hashlib, json, os, sys

REG = {  # configured account registry: docs/PLATFORM_STATE.md (2026-08-28) and supabase/migrations/0041_expected_handles_per_platform.sql
    'tiktok': '@recipefix', 'instagram': '@recipe.fix', 'youtube': '@recipefix', 'x': '@Recipe_Fix', 'threads': '@recipe.fix',
}
REG_SOURCE = 'docs/PLATFORM_STATE.md section A (connected accounts, 2026-08-28) and supabase/migrations/0041_expected_handles_per_platform.sql; live provider account map NOT re-verified here'
BASE = 'https://recipefix.app'
CAMPAIGN = 'recipefix-v1'
EVIDENCE = 'recipe-fix origin/main docs/marketing/PRODUCT_EVIDENCE_PACK_v1_20261208.md'
sha = lambda b: hashlib.sha256(b if isinstance(b, bytes) else b.encode()).hexdigest()

# destination per content id: (path, cta, product_led)
DEST = {
 'w1-mon-half-egg': ('/', 'none (bio link)', False), 'w1-wed-product-intro': ('/adapt', 'Try one free adaptation', True),
 'w1-fri-berry-trivia': ('/', 'none (bio link)', False), 'w2-mon-three-minute-rest': ('/', 'none (bio link)', False),
 'w2-wed-before-after': ('/adapt', 'Try one free adaptation', True), 'w2-fri-tomato-court': ('/', 'none (bio link)', False),
 'w3-mon-pip-board': ('/', 'none (bio link)', False), 'w3-wed-one-week-one-list': ('/plan', 'Plan your dinners (Plus)', True),
 'w3-fri-nut-puzzle': ('/', 'none (bio link)', False), 'w4-mon-popsicle-story': ('/', 'none (bio link)', False),
 'w4-wed-cook-with-ai-story': ('/pricing', 'See Cook with AI (Plus)', True), 'w4-thu-reel-extra': ('/adapt', 'Try one free adaptation', True),
 'w4-fri-pilot': ('/', 'none (bio link)', False),
 'w1-tue-carousel-adapted': ('/adapt', 'Try one free adaptation', True), 'w2-tue-carousel-halve': ('/', 'none (utility, source credited)', False),
 'w3-tue-carousel-grocery': ('/plan', 'Plan your week (Plus)', True), 'w4-tue-carousel-cook-with-ai': ('/pricing', 'See Cook with AI (Plus)', True),
 'w1-sun-image-1': ('/adapt', 'Try one free adaptation', True), 'w2-sun-image-2': ('/adapt', 'Try one free adaptation', True),
 'w3-sun-image-3': ('/', 'none (bio link)', False), 'w4-sun-image-4': ('/', 'none (bio link)', False),
 'optional-carousel-pan-areas': ('/', 'none (utility, computed)', False), 'optional-carousel-temperatures': ('/', 'none (utility, source credited)', False),
 'optional-swap-a1-the-note': ('/', 'none (bio link)', False), 'optional-swap-b1-onion-second-key': ('/', 'none (bio link)', False),
}


# Product-led pieces held in RESERVE so the scheduled mix is about 1/3 product (7 of 21 pieces). Text posts and pieces that repeat a message another scheduled piece already makes go first.
RESERVE = {
 'w1-x01': 'text; repeats the week-1 intro film', 'w1-carousel-adapted': 'repeats the intro film and image 1', 'w1-x03': 'text; one recorded example, image 1 already shows an example',
 'w2-x02': 'text; repeats the before-and-after film', 'w2-x04': 'text; repeats image 2', 'w3-x06': 'text; repeats the plan-your-dinners film (second reviewer 7)',
 'w3-carousel-grocery': 'repeats the plan-your-dinners film', 'w3-x07': 'text; repeats the plan-your-dinners film', 'w4-x08': 'text; repeats the Cook with AI film (second reviewer 6)',
 'w4-carousel-cook-with-ai': 'repeats the Cook with AI film', 'w4-x09': 'text; repeats the Cook with AI film', 'w4-reel-extra': 'repeats the before-and-after film (a week-4 extra)',
}
import re
clean = lambda c: re.sub(r'^(w\d)-(mon|tue|wed|thu|fri|sat|sun)-', r'\1-', c)

def url(path, platform, content):
    return f"{BASE}{path}{'' if path == '/' else ''}?utm_source={platform}&utm_medium=organic_social&utm_campaign={CAMPAIGN.replace('-', '_')}&utm_content={content}"

def account(platform):
    h = REG.get(platform)
    return {'handle': h, 'source': REG_SOURCE} if h else {'handle': None, 'source': 'no account configured'}

CALKEY = {'w1-tue-carousel-adapted': 'w1-fri-carousel-adapted', 'w3-tue-carousel-grocery': 'w3-fri-carousel-grocery', 'w4-tue-carousel-cook-with-ai': 'w4-fri-carousel-cook-with-ai',
          'w2-sun-image-2': 'w2-sun-image-2', 'w3-sun-image-3': 'w3-tue-image-3', 'w4-sun-image-4': 'w4-thu-image-4', 'w4-thu-reel-extra': 'w4-sun-reel-extra'}
CAL = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'calendar_days.json')))
def when(slot_id):
    k = CALKEY.get(slot_id, slot_id)
    return CAL.get(k) if k in CAL else None

def main(packet, texts_path, out):
    inv = json.load(open(f'{packet}/inventory.json'))
    qc = {q['folder']: q for q in json.load(open(f'{packet}/qc/video_qc.json'))}
    imgqc = json.load(open(f'{packet}/qc/image_qc.json'))
    texts = json.load(open(texts_path))
    assets = {a['folder']: a for a in inv['assets']}
    place = []

    def base(content, platform, variant, week, day, product_led):
        path, cta, _ = DEST[content]
        d = url(path, platform, clean(content))
        content_raw, content = content, clean(content)
        return dict(campaignId=CAMPAIGN, contentId=f'rfv1-{content}', placementId=f'rfv1-{content}:{platform}:{variant}', brand='recipefix', platform=platform, variant=variant,
                    account=account(platform), week=week, day=day, productLed=product_led, cta=cta, destinationUrl=d,
                    utm=dict(utm_source=platform, utm_medium='organic_social', utm_campaign=CAMPAIGN.replace('-', '_'), utm_content=content),
                    attribution=dict(campaignId=CAMPAIGN, contentId=f'rfv1-{content}', placementId=f'rfv1-{content}:{platform}:{variant}', criticAssetId=None),
                    humanApprovalStatus='pending')

    def set_sha(files): return sha('\n'.join(f['sha256'] for f in files))

    for s in inv['slots']:
        if s['type'] == 'text': continue
        a = assets[s['folder']]; c = s['id']; prod = DEST[c][2]
        lv = a['ledger']; lr = lv['lastReview']
        if s['type'] == 'video':
            q = qc[s['folder']]; f = a['files'][0]
            caption = a['captionFile']['text']
            ai = any(p.get('ai_voice') for p in a['posts'].values())
            for plat, variant in (('tiktok', 'video_9x16'), ('instagram', 'reel_9x16'), ('youtube', 'short_9x16')):
                wk, dy = when(c); p = base(c, plat, variant, wk, dy, prod)
                title = s['title'] if plat == 'youtube' else None
                copy = caption
                p.update(attribution={**p['attribution'], 'criticAssetId': s['folder']},
                         assetFiles=[dict(role='final_video', path=f['path'], sha256=f['sha256'])], assetSha256=f['sha256'], derivativeSha256=None,
                         copy=copy, copySha256=sha(copy + (('\n' + title) if title else '')), title=title,
                         source=dict(kind='video', recordId=a['recordId'], sources=a['sources']),
                         rights=dict(summary=str(a['disclosures'].get('voiceCommercialRights'))[:400], humanRightsApproval='pending'),
                         disclosure=dict(aiVoice=ai, captionLine='Synthetic narration / #AIvoiceover in caption; "Voiceover is synthetic." on the end card', platformLabel={'tiktok': 'turn ON the AI-generated content label', 'instagram': 'turn ON the AI info label', 'youtube': 'answer the altered or synthetic content question for synthetic voice'}[plat], verifiedByHuman=False),
                         qc=dict(width=q['probe']['width'], height=q['probe']['height'], fps=q['probe']['fps'], durationSeconds=q['probe']['duration'], lufs=q['loudness']['integratedLufs'], truePeakDb=q['loudness']['truePeakDb'], audio=q['probe']['audio'], passed=q['pass_']),
                         review=dict(total=lr['total'], onCurrentBytes=lr['onCurrentBytes'], reviewedFile=lr['file']))
                holds = ['Audio not listened to by a person (owner gate).']
                if not lr['onCurrentBytes']: holds.append(f"Independent score ({lr['total']}) is on an earlier file ({lr['file']}); later fixes are verified by automated checks and stills only.")
                if plat == 'tiktok': holds.append('TikTok: manual upload or draft only until the app leaves sandbox (docs/RECIPEFIX_CAMPAIGN_V1_20261208.md section 4).')
                p.update(holds=holds, qualificationStatus='qualified_pending_human_review')
                place.append(p)
        else:
            files = a['files']; kind = s['type']
            der = a.get('derivation'); jp = None
            if der:
                jp = [dict(role=f"ig_jpeg_{i+1:02d}", path=f"{a['path']}/{x['jpeg']}", sha256=x['jpegSha256']) for i, x in enumerate(der['files'])]
            caption = a['captionFile']['text']
            igtext = next((v['text'] for k, v in a['posts'].items() if k.startswith('instagram')), caption)
            specs = []
            if kind == 'carousel':
                specs.append(('instagram', 'carousel_jpeg_1080x1350', files, jp, igtext))
            else:
                specs.append(('instagram', 'image_jpeg_1080x1350', files[:1], jp, igtext))
                # X and Threads image placements; an image carried by a campaign text post goes out through that post only (no duplicate to the same account)
                dup = {'claude-20261208-recipefix-image-2': 'x02'}.get(s['folder'])
                xt = a['posts'].get('x_image'); tt = a['posts'].get('threads_image')
                if not dup: specs.append(('x', 'image_png_1600x900', files[1:2], None, xt['text'] if xt else caption))
                if not dup: specs.append(('threads', 'image_png_1080x1350', files[:1], None, tt['text'] if tt else caption))
            for plat, variant, fl, jpl, copy in specs:
                wk, dy = when(c); p = base(c, plat, variant, wk, dy, prod)
                holds = []
                if not (lr and lr['pass_']): holds.append('no passing independent review')
                p.update(attribution={**p['attribution'], 'criticAssetId': s['folder']},
                         assetFiles=[dict(role=x['role'], path=x['path'], sha256=x['sha256']) for x in fl], assetSha256=set_sha(fl),
                         derivativeFiles=jpl, derivativeSha256=set_sha(jpl) if jpl else None,
                         copy=copy, copySha256=sha(copy), altText=texts['altText'][s['folder']],
                         source=dict(kind=kind, recordId=a['recordId'], sources=a['sources'], footnotesOnSlides=True),
                         rights=dict(summary='Halyard typography and illustration plus unretouched crops of the real app; no publisher photos (record imagery/screens disclosures).', humanRightsApproval='pending'),
                         disclosure=dict(aiVoice=False, captionLine=None, platformLabel='none required for typeset and illustrated cards; confirm at upload', verifiedByHuman=False),
                         qc=dict(slides=len(fl), dims=imgqc[s['folder']]['dims'], passed=not imgqc[s['folder']]['problems']),
                         review=dict(total=lr['total'], onCurrentBytes=None, reviewedFile=lr['file']),
                         holds=holds, qualificationStatus='qualified_pending_human_review')
                place.append(p)
    # optional carousels
    for key, cid in (('carousel-pan-areas', 'optional-carousel-pan-areas'), ('carousel-know-your-number', 'optional-carousel-temperatures')):
        o = inv['optionalCarousels'][key]; lr = o['ledger']['lastReview']
        p = base(cid, 'instagram', 'carousel_jpeg_1080x1350', None, None, False)
        jdir = 'ig-jpeg-v4' if key == 'carousel-know-your-number' else 'ig-jpeg'
        jp = [dict(role=f"ig_jpeg_{i+1:02d}", path=f"{o['path']}/{jdir}/{os.path.basename(f['path']).replace('.png', '.jpg')}") for i, f in enumerate(o['files'])]
        for j in jp: j['sha256'] = hashlib.sha256(open(j['path'], 'rb').read()).hexdigest()
        copy = o['captionFile']['text'].split('\n\n')[0].split(']\n', 1)[1].strip() if o['captionFile']['text'].startswith('[') else o['captionFile']['text']
        p.update(attribution={**p['attribution'], 'criticAssetId': key}, assetFiles=[dict(role=f['role'], path=f['path'], sha256=f['sha256']) for f in o['files']], assetSha256=set_sha(o['files']),
                 derivativeFiles=jp, derivativeSha256=set_sha(jp), copy=copy, copySha256=sha(copy), altText=texts['altText'][key],
                 source=dict(kind='carousel', recordId=key, sources=o['sources'], footnotesOnSlides=True),
                 rights=dict(summary='Halyard typography; computed pan areas or FoodSafety.gov public-domain chart facts credited on the slides.', humanRightsApproval='pending'),
                 disclosure=dict(aiVoice=False, captionLine=None, platformLabel='none required', verifiedByHuman=False),
                 qc=dict(slides=len(o['files']), dims=[[1080, 1350]] * len(o['files']), passed=True), review=dict(total=lr['total'], onCurrentBytes=None, reviewedFile=lr['file']),
                 holds=['Optional addition: used only if the owner chooses it as a swap (not one of the 33 planned pieces).'], qualificationStatus='qualified_pending_human_review', optional=True)
        place.append(p)
    # text posts
    for t in texts['posts']:
        for plat in ('x', 'threads'):
            c = f"w{t['week']}-{t['day'].lower()}-{t['id']}"
            DEST.setdefault(c, (t['path'], t['cta'], t['productLed']))
            tw, td = next(v for k, v in CAL.items() if k.endswith('-' + t['id'])); p = base(c, plat, 'text', tw, td, t['productLed'])
            copy = t['text'].replace('{link}', p['destinationUrl']) if '{link}' in t['text'] else t['text']
            media = []
            if t.get('media'):
                for m in t['media']:
                    mp = m if os.path.isabs(m) else f'/Volumes/T9/Halyard-media/{m}'
                    media.append(dict(role='image', path=mp, sha256=hashlib.sha256(open(mp, 'rb').read()).hexdigest()))
            p.update(attribution={**p['attribution'], 'criticAssetId': t['asset']}, assetFiles=media, assetSha256=set_sha(media) if media else None, derivativeSha256=None,
                     copy=copy, copyTemplate=t['text'], copySha256=sha(copy), altText=t.get('altText'),
                     source=dict(kind='text', sources=t['claims'], note=t['basis']), rights=dict(summary='Original copy; product statements from the evidence pack claim ids listed.', humanRightsApproval='pending'),
                     disclosure=dict(aiVoice=False, captionLine=t.get('disclosureLine'), platformLabel='none', verifiedByHuman=False),
                     qc=dict(chars=t['chars'], limit=280 if plat == 'x' else 500, passed=t['chars'] <= (280 if plat == 'x' else 500)),
                     review=dict(total=t['score'], onCurrentBytes=None, reviewedFile=t['scoreOf']), holds=t['holds'] + (['Threads: post after the X copy goes out.'] if plat == 'threads' else []),
                     qualificationStatus=t['status'], textRewrite=t['rewrite'])
            place.append(p)
    # optional hybrid swaps, held
    for cid, name, path, h in (('optional-swap-a1-the-note', 'A1 The Note v2', '/Volumes/T9/Halyard-media/claude-20261208-hybrid-studio/A1-the-note/final/A1-the-note-v2-candidate.mp4', '245339482f80fe8820a2023e5fd618d5d9d411c3437f1ba8bb9a7830fafbf432'),
                               ('optional-swap-b1-onion-second-key', 'B1 The Onion\'s Second Key v5', '/Volumes/T9/Halyard-media/claude-20261208-hybrid-studio/B1-onion-second-key/final/B1-onion-second-key-v5-candidate.mp4', '78a7d7780c65bc097cd7d77e01c0e66fc4d5d8864389c04f6ac463e7cee0a127')):
        assert sha(open(path, 'rb').read()) == h
        for plat, variant in (('tiktok', 'video_9x16'), ('instagram', 'reel_9x16'), ('youtube', 'short_9x16')):
            p = base(cid, plat, variant, None, None, False)
            p.update(attribution={**p['attribution'], 'criticAssetId': 'hybrid-proof-a-pip' if 'a1' in cid else 'hybrid-proof-b-food-mystery'},
                     assetFiles=[dict(role='final_video', path=path, sha256=h)], assetSha256=h, derivativeSha256=None, copy=None, copySha256=None, title=None,
                     source=dict(kind='video', recordId=cid, sources=[]), rights=dict(summary='Generated art and audio; see the run production-receipt.json and provenance.json. Not re-verified here.', humanRightsApproval='pending'),
                     disclosure=dict(aiVoice=True, captionLine=None, platformLabel='AI label required; copy not written', verifiedByHuman=False),
                     qc=dict(note='technical QC not re-run for the hybrid swaps'), review=dict(total=8.7 if 'a1' in cid else 8.6, onCurrentBytes=True, reviewedFile=os.path.basename(path)),
                     holds=['Optional swap only; requires human listening (OWNER_LISTENING_SHEET_20261209.md).', 'Needs an independent_review_receipt over the pinned historical inputs and the exact final file before it can qualify (packages/core/src/production/reviewReceipt.ts); none exists.', 'No approved copy.'],
                     qualificationStatus='held', optional=True)
            place.append(p)
    # reserve: product-led pieces the owner can add back; kept whole (never deleted) so the scheduled mix is about one third product
    for p in place:
        r = RESERVE.get(p['contentId'].replace('rfv1-', ''))
        if r:
            p['reserve'] = True; p['reserveReason'] = r
            p['holds'] = p['holds'] + [f'Optional / reserve: not in the scheduled mix ({r}); the owner may add it back.']
    # no duplicate posting: one placement per account and asset set
    seen = {}
    for p in place:
        if p.get('optional'): continue
        k = (p['account']['handle'], p['platform'], p['assetSha256'] if p['assetSha256'] and p['variant'] != 'text' else p['copySha256'])
        assert k not in seen, f"duplicate posting {p['placementId']} vs {seen[k]}"
        seen[k] = p['placementId']
    m = dict(schema='recipefix-campaign-manifest/1', campaignId=CAMPAIGN, generatedOn='2026-12-09', status='PROPOSAL: nothing approved, scheduled or published; humanApprovalStatus is pending for every placement',
             accountRegistrySource=REG_SOURCE, evidenceSource=EVIDENCE, placements=place)
    json.dump(m, open(out, 'w'), indent=1)
    print(len(place), 'placements')

if __name__ == '__main__':
    main(*sys.argv[1:4])
