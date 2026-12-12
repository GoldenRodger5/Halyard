#!/usr/bin/env python3
"""Writes the owner approval packet (index.html + OWNER_CHECKLIST) and the calendar proposal from the manifest. Read-only on media.
usage: build_packet.py PACKET_DIR MANIFEST.json DOCS_DIR
"""
import html, json, os, re, sys, collections
from urllib.parse import quote

DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
e = html.escape
furl = lambda p: 'file://' + quote(p)
HYB = '/Volumes/T9/Halyard-media/claude-20261208-hybrid-studio'
HINTS = {  # words and moments to listen for, taken from each film's own on-screen text
 'half-egg': 'Pip voice; "weigh it", "about 50 g"; the line "half the weight".', 'product-intro': 'Voice and pace over the app screens; "Ingredients and steps, rewritten"; the Plus line.',
 'berry-trivia': 'Quiz pace; "botanically"; the reveal that strawberry is not a berry.', 'three-minute-rest': 'The 3:00 timer beats; "145 degrees F" and "rest three minutes".',
 'before-after': 'The flour swap and "two more batches" lines; pace over the screen.', 'tomato-court': '"Nix v. Hedden", 1893; "botanically a fruit, legally a vegetable".',
 'pip-board': 'The damp paper towel step; Pip lines; sound effects.', 'one-week-one-list': 'Plan your dinners wording; "Plus"; the free list line.',
 'nut-puzzle': '"drupes, not true nuts"; the 5 second pause; "hazelnut".', 'popsicle-story': '"Epperson" and "Eppsicle"; "Pop\'s \'sicles"; the 1923 patent line.',
 'cook-with-ai-story': 'HELD: the film says "Cook with AI" on screen; the product is now Ask RecipeFix. Do not post; substitute from the qualified reserve.', 'reel-extra': 'Same checks as the before-and-after film: flour, "three batches".',
 'pilot': 'The 65 to 90 s pilot: pacing over a long film; "SURPRISE"; the recipe steps read out.'}

def main(packet, manifest, docs):
    m = json.load(open(manifest))
    inv = json.load(open(f'{packet}/inventory.json'))
    qc = {q['folder']: q for q in json.load(open(f'{packet}/qc/video_qc.json'))}
    titles = {}
    for s in inv['slots']:
        titles[re.sub(r'^(w\d)-(mon|tue|wed|thu|fri|sat|sun)-', r'\1-', s['id'])] = s['title']
    groups = collections.OrderedDict()
    for p0 in m['placements']:
        if p0['variant'] == 'text': titles[p0['contentId'].replace('rfv1-', '')] = re.sub(r'^w\d-', '', p0['contentId'].replace('rfv1-', '')) + ': ' + (p0['copyTemplate'] if 'copyTemplate' in p0 else p0['copy'])[:60].rstrip() + '...'
    for p in m['placements']:
        groups.setdefault(p['contentId'], []).append(p)
    def key(cid):
        p = groups[cid][0]
        return (p['week'] or 9, DAYS.index(p['day']) if p['day'] else 9, 0 if p['variant'].endswith('_9x16') else 1 if 'carousel' in p['variant'] else 2 if 'image' in p['variant'] else 3, cid)
    order = sorted(groups, key=key)
    kind = lambda p: 'video' if p['variant'].endswith('_9x16') else 'carousel' if 'carousel' in p['variant'] else 'image' if 'image' in p['variant'] else 'text'
    allplanned = [c for c in order if not groups[c][0].get('optional')]
    planned = [c for c in allplanned if not groups[c][0].get('reserve')]
    reserve = [c for c in allplanned if groups[c][0].get('reserve')]
    n_prod = sum(1 for c in planned if groups[c][0]['productLed'])
    # ---------------- calendar markdown
    L = ['# RecipeFix campaign v1: four-week calendar PROPOSAL (2026-12-09)', '',
         'Status: PROPOSAL. Nothing here is approved, scheduled or published; every placement is `humanApprovalStatus: pending` in `CAMPAIGN_MANIFEST_20261209.json`. Days are for the owner to move.',
         'Authority: `docs/RECIPEFIX_CAMPAIGN_V1_20261208.md` (set and order), `docs/DISTRIBUTION_QUALIFICATION_20261208.md` (per-platform rules), `FINAL_PRODUCT_CAMPAIGN_CLOSURE_20261209.md` H3.', '',
         '## Rules this calendar keeps', '',
         '- Video on Mon, Wed and Fri of weeks 1 to 4 (12 slots). The 13th video (`w4-reel-extra`, the Reel cut) is RESERVE: a week-4 Sunday extra the owner may add back.',
         '- **Scheduled mix about one third product** (about two thirds useful, witty or entertaining). Twelve product-led pieces are marked `reserve` (kept whole in the manifest, never deleted) and are NOT in the tables below; see "Reserve" at the end of the weeks.',
         '- **No product-led piece on two days running.** Product-led pieces sit only on Wed, Fri and Sun; Mon, Tue, Thu and Sat carry brand, useful or witty pieces. Checked by `campaignManifest.test.ts`.',
         '- One placement per account and asset: the X and Threads copies of an image that a text post already carries are not posted twice (image 2 goes to X and Threads through the week-2 Wednesday text post only).',
         '- X text goes first; the Threads copy follows it. Videos: the same file to TikTok, Instagram Reels and YouTube Shorts on the same day (three accounts, no duplicate within one).',
         '- A1 "The Note" and B1 "The Onion\'s Second Key" appear ONLY as optional swaps for a brand slot (Mon or Fri video), after the owner has listened and an independent receipt exists (see the packet checklist). They are not scheduled.', '',
         '- **Week 4 Wednesday "Cook with AI story" is HELD** (film and carousel still say "Cook with AI"; the product is now Ask RecipeFix). Substitute `w4-reel-extra` (qualified reserve) or leave the slot empty; no re-render.',
         '- **Starter week (2026-12-11):** the six reviewed placements are listed at the top of the packet gallery. This calendar is unchanged by them.',
         '## Weeks', '']
    for w in (1, 2, 3, 4):
        L += [f'### Week {w}', '', '| Day | Piece | Type | Where (account) | Product-led | Score (status) | Holds |', '|---|---|---|---|---|---|---|']
        for d in DAYS:
            for c in planned:
                g = groups[c]; p = g[0]
                if p['week'] != w or p['day'] != d: continue
                where = ', '.join(f"{x['platform']} {x['account']['handle']}" for x in g)
                tag = ' (WEEK-4 EXTRA)' if c == 'rfv1-w4-reel-extra' else ''
                rv = p['review']; hold = '; '.join(h.split('.')[0][:70] for h in p['holds'][:2])
                L.append(f"| {d} | {titles.get(c.replace('rfv1-', ''), c)}{tag} | {kind(p)} | {where} | {'yes' if p['productLed'] else 'no'} | {rv['total']} ({p['qualificationStatus'].replace('qualified_pending_human_review','qualified, pending human review').replace('review_required_current_bytes','review of current bytes required')}) | {e(hold)} |")
        L.append('')
    nv = sum(1 for c in planned if kind(groups[c][0]) == 'video'); pv = sum(1 for c in planned if kind(groups[c][0]) == 'video' and groups[c][0]['productLed'])
    kinds = collections.Counter((kind(groups[c][0]), groups[c][0]['productLed']) for c in planned)
    L += [f'## Mix (by piece, {len(planned)} scheduled of {len(allplanned)} planned)', '',
          f'- Product-led pieces: **{n_prod} of {len(planned)} ({100*n_prod/len(planned):.0f}%)**; useful, witty or entertaining: {len(planned)-n_prod} ({100*(len(planned)-n_prod)/len(planned):.0f}%).',
          f"- Scheduled by type, product-led of total: videos {pv} of {nv}; carousels {kinds[('carousel',True)]} of {kinds[('carousel',True)]+kinds[('carousel',False)]}; images {kinds[('image',True)]} of {kinds[('image',True)]+kinds[('image',False)]}; text posts {kinds[('text',True)]} of {kinds[('text',True)]+kinds[('text',False)]} (all 12 campaign texts were product posts; three were rewritten into a witty observation, a pan-area fact and a question, and eight product texts are now reserve).",
          f'- Reserve (product-led, held out of the schedule, status `reserve`): {len(reserve)} pieces. Adding any back raises the product share above one third; adding all of them is the original 58%. The test `campaignManifest.test.ts` pins the scheduled share to 30 to 37%.', '',
          '## Reserve (product-led pieces, kept whole, not scheduled)', '', 'Original slot shown; the owner may restore any of them. Text posts first because they repeat a message a scheduled film or image already makes.', '', '| Original slot | Piece | Type | Why reserve |', '|---|---|---|---|',
          *[f"| W{groups[c][0]['week']} {groups[c][0]['day']} | {titles.get(c.replace('rfv1-', ''), c)} | {kind(groups[c][0])} | {groups[c][0]['reserveReason']} |" for c in reserve], '',
          '## Optional additions and swaps (not scheduled)', '',
          '- Carousel "Pan math" (`carousel-pan-areas`, 8.75) and carousel "Three numbers, six food groups" (`carousel-know-your-number`, 8.75): utility, no product; slot on a Thursday if wanted. The pan carousel pairs with the week-2 pan-area text (x11).',
          '- A1 and B1: swap for a Mon or Fri brand video only after human listening plus a receipt; both have no approved copy yet.', '',
          '## Platform notes (from the adapters and qualification doc)', '',
          '- TikTok: manual upload or draft until the app leaves sandbox. Instagram Reels 3 to 900 s in the adapter; YouTube Shorts up to 180 s (`youtube/variant.ts`), so the 69 s pilot is a Short; TikTok 3 to 600 s. All 13 films are 1080x1920 at 30 fps.',
          '- X: text or one image now (video upload unverified); X length counts a URL as 23. Threads: text and one image, 500 characters. Carousels are Instagram only (JPEG derivatives, originals kept).',
          '- Links: captions on TikTok, Reels and Shorts carry plain `recipefix.app`; the UTM destination is for the bio or description link. Every URL carries `utm_source` (platform), `utm_medium=organic_social`, `utm_campaign=recipefix_v1`, `utm_content` (content id).',
          '- Accounts (configured registry, not re-verified live): TikTok @recipefix, Instagram @recipe.fix, YouTube @recipefix, X @Recipe_Fix, Threads @recipe.fix. Pinterest and Bluesky are out of this campaign; no account is configured for them here.', '']
    open(f'{docs}/CALENDAR_PROPOSAL_20261209.md', 'w').write('\n'.join(L))
    # ---------------- html
    css = 'body{font:15px/1.45 system-ui;margin:24px auto;max-width:1100px;padding:0 16px;color:#222}h1{font-size:24px}h2{margin-top:32px;border-bottom:2px solid #eee}.card{border:1px solid #ddd;border-radius:8px;padding:12px;margin:12px 0}.hold{color:#9a3b00}.ok{color:#14661f}code{font-size:12px;background:#f4f4f4;padding:1px 4px}.sl img{height:180px;margin:2px;border:1px solid #ccc}video{max-width:260px;margin-right:8px;vertical-align:top}.small{font-size:12px;color:#555}.tag{display:inline-block;padding:1px 6px;border-radius:4px;background:#eee;font-size:12px;margin-right:4px}.p{background:#ffe8cc}.n{background:#d8f2dc}.st-q{background:#d8f2dc}.st-r{background:#fff1b8}.st-h{background:#ffd6d6}.ck{margin-top:8px;padding:8px;border:1px dashed #bbb;border-radius:6px;font-size:13px}.ck label{display:block}table.cnt td,table.cnt th{border:1px solid #ddd;padding:3px 8px}'
    H = [f'<!doctype html><meta charset="utf-8"><title>RecipeFix campaign v1: owner approval packet</title><style>{css}</style>',
         '<h1>RecipeFix campaign v1: owner approval packet (qualified against current bytes 2026-12-11)</h1>',
         '<p><b>Nothing here is approved, scheduled or published.</b> Every placement is <code>pending</code>. Reviewers cannot hear audio: you must listen to all 13 films. Scores are independent-review scores recorded in the critique ledger; they are not approval.</p>',
         '<h2>Start here</h2><ul>',
         f'<li><a href="{furl(packet + "/OWNER_CHECKLIST_20261209.md")}">One-page checklist: exactly what to watch, listen to and approve</a></li>',
         f'<li><a href="{furl(HYB + "/OWNER_LISTENING_SHEET_20261209.md")}">Listening sheet for the optional hybrid films A1 and B1</a> and <a href="{furl(HYB + "/OWNER_GALLERY_20261209.md")}">hybrid gallery</a></li>',
         f'<li><a href="{furl("/Volumes/T9/Halyard-media/claude-20261208-owner-gallery/index.html")}">Ledger-generated owner gallery (2026-12-08, every finding)</a>; the machine-readable <a href="{furl("/Users/isaacmineo/PROJECT_2025/halyard-qualify-20261211/docs/campaigns/recipefix-v1/CAMPAIGN_MANIFEST_20261209.json")}">manifest</a> and <a href="{furl("/Users/isaacmineo/PROJECT_2025/halyard-qualify-20261211/docs/campaigns/recipefix-v1/CALENDAR_PROPOSAL_20261209.md")}">calendar</a></li>',
         f'<li>Technical QC stills: <a href="{furl(packet + "/qc/sheet1.jpg")}">films 1 to 7</a>, <a href="{furl(packet + "/qc/sheet2.jpg")}">films 8 to 13</a> (frame 0, middle, last frame); <a href="{furl(packet + "/qc/video_qc.json")}">ffprobe and loudness data</a></li></ul>']

    STL = {'qualified_pending_human_review': ('st-q', 'machine gates pass; still needs YOUR listening, looking and approval (this is not acceptance)'),
           'review_required_current_bytes': ('st-r', 'bytes and copy verified, but no independent score is bound to these exact bytes: an independent review of the current bytes is required'),
           'held': ('st-h', 'held: a defect, weak score, unconfirmed provenance or missing receipt blocks it')}
    cnt = collections.Counter(); 
    for c in order:
        b = 'optional' if groups[c][0].get('optional') else 'reserve' if groups[c][0].get('reserve') else 'scheduled'
        for x in groups[c]: cnt[(b, x['qualificationStatus'])] += 1
    rows = ''.join(f"<tr><td>{b}</td>" + ''.join(f"<td>{cnt[(b, st)]}</td>" for st in STL) + f"<td>{sum(cnt[(b, st)] for st in STL)}</td></tr>" for b in ('scheduled', 'reserve', 'optional'))

    # ---------------- starter week (the small first set, reviewed on the exact current files and caption)
    rvp = os.path.join(os.path.dirname(os.path.abspath(manifest)), 'reviews', 'STARTER_WEEK_REVIEW_20261211.json')
    R = json.load(open(rvp)) if os.path.exists(rvp) else {}
    rit = {i['placementId']: i for i in R.get('items', [])}
    byid = {x['placementId']: x for x in m['placements']}
    SW = [byid[i] for i in m.get('starterWeek', [])]
    def sw_card(p):
        it = rit.get(p['placementId']); j = p['attributionJoin']
        files = [*(p.get('derivativeFiles') or p['assetFiles'])]
        out = [f'<div class="card"><b>{e(p["placementId"])}</b> <span class="tag">{e(p["platform"])} {e(str(p["account"]["handle"]))}</span> <span class="tag st-q">machine-qualified, pending you</span>']
        k = 'video' if p['variant'].endswith('_9x16') else 'carousel' if 'carousel' in p['variant'] else 'text'
        if k == 'video': out.append(f'<video controls preload="none" src="{furl(files[0]["path"])}"></video>')
        elif k == 'carousel': out.append('<div class="sl">' + ''.join(f'<a href="{furl(f["path"])}"><img src="{furl(f["path"])}" loading="lazy"></a>' for f in files) + '</div>')
        out.append('<div class="small"><b>Exact files</b>: ' + ('none (text only)' if not files else '<br>'.join(f'{e(os.path.basename(f["path"]))} <code>{f["sha256"]}</code>' for f in files)) + '</div>')
        out.append(f'<div class="small"><b>Final caption</b> (sha256 <code>{p["copySha256"]}</code>' + (f'; hashed with the title' if p.get('title') else '') + ')</div>')
        out.append(f'<blockquote>{e(j["finalCopy"] or p["copy"])}</blockquote>')
        if p.get('title'): out.append(f'<div class="small"><b>Title</b>: {e(p["title"])}</div>')
        d = p['disclosure']
        out.append(f'<div class="small"><b>Disclosure</b>: AI voice {"yes" if d["aiVoice"] else "no"}; caption line: {e(str(d.get("captionLine")))}; platform label: {e(str(d["platformLabel"]))}; verified by a human: no.</div>')
        out.append(f'<div class="small"><b>Final link field</b> (minted, frozen): <code>{e(j["finalLinkUrl"])}</code><br>content item id <code>{j["contentItemId"]}</code></div>')
        if it:
            sc = it['scores']
            out.append(f'<div class="small"><b>Independent review</b>: {it["total"]} ({", ".join(f"{k} {v}" for k, v in sc.items())}), decision <b>{e(it["decision"])}</b>, reviewer {e(R["reviewer"]["id"])} ({e(R["reviewer"]["kind"])}), round {R.get("round")}, audio not heard. Bound to the file hashes and caption hash above.</div>')
            out.append('<div class="small">' + e(it['summary']) + '</div>')
            for f in it['findings']:
                if f['severity'] != 'minor' or f['category'] in ('audio_unverified', 'truth', 'brand'): out.append(f'<div class="hold small">{e(f["severity"])} / {e(f["category"])}: {e(f["detail"][:260])}</div>')
        out.append(f'<div class="small"><b>Rights</b>: {e(p["rights"]["summary"][:200])} Human rights approval: <b>{e(p["rights"]["humanRightsApproval"])}</b>. Owner gates open: {e(", ".join(p["qualification"]["ownerGates"]))}.</div>')
        out.append('<div class="ck"><label><input type="checkbox" disabled> Owner: approve THIS exact placement (pending; nothing is approved or scheduled)</label></div></div>')
        return ''.join(out)
    H.append('<h2>Starter week: the first small set (read this first)</h2><p>Six placements across four pieces, each reviewed by an independent fresh-context reviewer on the exact files and the exact final caption shown here (hashes recorded in <code>reviews/STARTER_WEEK_REVIEW_20261211.json</code>, bound by <code>qualify_manifest.py</code>). Order to consider: the X text first (no link, canary), then the carousel, the before and after film, the Pip film. This is a proposal: nothing is approved, scheduled or published, and the reviewers could not hear audio.</p>')
    H.extend(sw_card(p) for p in SW)
    H.append('<h2>Everything else</h2>')
    H.append('<h2>Where each placement stands (placements, not pieces)</h2><table class="cnt"><tr><th></th>' + ''.join(f'<th>{k}</th>' for k in STL) + '<th>total</th></tr>' + rows + '</table>')
    H.append('<p class="small">' + ' | '.join(f'<span class="tag {v[0]}">{k}</span> {e(v[1])}' for k, v in STL.items()) + '</p>')
    H.append('<h2>Approval checklist (every box is yours; all pending)</h2><div class="ck">' + ''.join(f'<label><input type="checkbox" disabled> {e(t)}</label>' for t in (
        'I listened to every scheduled film with sound on (headphones, then a phone speaker). Reviewers cannot hear audio.',
        'Four films are scored on EARLIER bytes (half-egg v5 vs v3, berry v5 vs v2, three-minute-rest v4 vs v2, tomato-court v4 vs v2): I will either wait for an independent review of the current file or accept that risk knowingly.',
        'Images, carousels and the four scheduled texts have no score hash-bound to their exact bytes: an independent current-byte review is required, or I accept the risk knowingly.',
        'Optional A1 "The Note" 8.7 and B1 "The Onion\'s Second Key" 8.6 are sampled-frame candidates over exact prior hashes; the legacy acceptance record is still ABSENT. Playback: A1 door 8.3 to 9.6 s, chews 10.4, 11.1, 11.8 s, click 12.8 s; B1 "alliinase" about 4.5 to 9.5 s, last line 28.45 s. Not scheduled; need my listening plus an independent receipt.',
        'Required legacy review: the independent_review_receipt over the pinned historical inputs and the exact final file for A1/B1 (packages/core/src/production/reviewReceipt.ts) does not exist; nothing here substitutes for it.',
        'Current caption and AI disclosure: I checked the caption line and turned ON the platform AI label at upload (TikTok AI-generated content label, Instagram AI info label, YouTube altered or synthetic content). No platform label is pre-set.',
        'Rights: I accept or reject the voice (Kokoro Apache-2.0; eSpeak GPL-3.0 runtime retained locally) and the recorded-example provenance (x03, x04, x09 are reserve and held).',
        'Accounts: the handles come from the August 2026 registry, NOT a live readback. A fresh signed identity readback is required immediately before any canary.',
        'Links: the final link is minted at import (utm_medium=social, utm_content=content item UUID) and frozen before any snapshot; I approve the exact link shown on each link-bearing card.',
        'Product claims were reconciled to RecipeFix main f8306be6d on 2026-12-11 (CLAIMS_PACK_20261211.md): the assistant is Ask RecipeFix, Find is a web tab, adaptation starts from Open recipe then Make it fit. Main after the last full test run is not release-qualified, so re-read the product before posting.',
        'Publication itself: nothing is scheduled. Approval of any placement is a separate signed owner publication approval, not a tick here.')) + '</div>')
    H.append(f'<p>Scheduled: {len(planned)} pieces, {n_prod} product-led ({100*n_prod//len(planned)}%); plus {len(reserve)} product-led RESERVE pieces (labelled below, kept whole). See the calendar.</p><h2>Pieces in posting order</h2>')
    for c in order:
        g = groups[c]; p = g[0]; k = kind(p)
        wk = (f"RESERVE (was week {p['week']} {p['day']})" if p.get('reserve') else f"Week {p['week']} {p['day']}") if p['week'] else 'Optional'
        H.append(f'<div class="card"><b>{e(wk)}: {e(titles.get(c.replace("rfv1-", ""), c))}</b> <span class="tag {"p" if p["productLed"] else "n"}">{"product" if p["productLed"] else "no product"}</span><span class="tag">{k}</span> <span class="tag {STL[p["qualificationStatus"]][0]}">{e(p["qualificationStatus"])}</span><br>')
        q = p['qualification']
        H.append(f'<div class="small"><b>{e(STL[p["qualificationStatus"]][1])}</b>' + (' | blockers: ' + ', '.join(q['blockers']) if q['blockers'] else '') + f' | review basis: {e(q["gates"]["reviewBasis"])} | open owner gates: {e(", ".join(q["ownerGates"]))}</div>')
        sk = q.get('strongerExisting')
        if sk: H.append('<div class="hold small">Stronger existing alternative: ' + (e(str(sk['contentId'])) + ' (' + str(sk.get('score')) + '). ' if sk.get('contentId') else 'none. ') + e(sk['why']) + '</div>')
        j = p['attributionJoin']
        H.append(f'<div class="small">Final link (minted at import, frozen): <code>{e(j["finalLinkUrl"])}</code></div>')
        H.append('<span class="small">' + ', '.join(f"{x['platform']} {e(str(x['account']['handle']))}" for x in g) + f' | CTA: {e(p["cta"])} | <code>{e(p["destinationUrl"])}</code></span><br>')
        if k == 'video':
            f = p['assetFiles'][0]; qd = p['qc']
            H.append(f'<video controls preload="none" src="{furl(f["path"])}"></video><div class="small">{os.path.basename(f["path"])}<br>sha256 <code>{f["sha256"]}</code><br>{qd.get("width")}x{qd.get("height")} @ {qd.get("fps")} fps, {qd.get("durationSeconds")} s, {qd.get("lufs")} LUFS, audio {qd.get("audio")}; technical QC {"PASS" if qd.get("passed") else "see note"}</div>')
        elif k in ('carousel', 'image'):
            H.append('<div class="sl">' + ''.join(f'<a href="{furl(f["path"])}"><img src="{furl(f["path"])}" loading="lazy"></a>' for f in p['assetFiles']) + '</div>')
            H.append(f'<div class="small">asset set sha256 <code>{p["assetSha256"]}</code><br>Instagram JPEG derivative set sha256 <code>{p.get("derivativeSha256")}</code> (originals untouched)</div>')
            at = p.get('altText'); H.append('<details><summary>Alt text</summary>' + ('<ol>' + ''.join(f'<li>{e(a)}</li>' for a in at) + '</ol>' if isinstance(at, list) else f'<p>{e(str(at))}</p>') + '</details>')
        else:
            H.append(f'<blockquote>{e(p["copy"])}</blockquote>')
            H.append('<div class="small">' + ''.join(f"{x['platform']}: {x['qc']['chars']} chars (limit {x['qc']['limit']}); " for x in g) + (f'rewrite of {p["textRewrite"]["replaces"]}: {p["textRewrite"]["originalScore"]} to {p["textRewrite"]["score"]}' if p.get('textRewrite') else '') + '</div>')
        if k != 'text' and p.get('copy'): H.append(f'<details><summary>Caption (sha256 {p["copySha256"][:12]})</summary><p>{e(p["copy"])}</p></details>')
        H.append(f'<div class="small">Score {p["review"]["total"]} ({e(str(p["review"]["reviewedFile"]))}) | rights: {e(p["rights"]["summary"][:160])}</div>')
        for h in p['holds']: H.append(f'<div class="hold small">HOLD: {e(h)}</div>')
        H.append('<div class="ck"><label><input type="checkbox" disabled> Owner: approve THIS piece exactly as shown (pending; nothing is approved)</label></div>')
        H.append('</div>')
    H.append('<p class="small">Generated by docs/campaigns/recipefix-v1/tools/build_packet.py from the manifest. Not edited by hand.</p>')
    open(f'{packet}/index.html', 'w').write('\n'.join(H))
    # ---------------- checklist

    swl = ['## 0b. Starter week (decide this first; six placements, four pieces)', '',
           'Each was reviewed by an independent fresh-context reviewer on the exact current files and the exact final caption (receipt: `reviews/STARTER_WEEK_REVIEW_20261211.json`). The gallery leads with them. Not approved, not scheduled.', '']
    for p in SW:
        it = rit.get(p['placementId'])
        swl.append(f"- [ ] `{p['placementId']}`: {p['platform']} {p['account']['handle']}; review {it['total'] if it else 'none'} ({it['decision'] if it else 'missing'}); caption sha256 `{p['copySha256'][:16]}`; AI voice {'yes: confirm the platform AI label' if p['disclosure']['aiVoice'] else 'no'}. You listen/look, then approve or change.")
    swl.append('')
    C = ['# Owner checklist: RecipeFix campaign v1 (one session, about 90 minutes)', '',
         'Nothing is approved, scheduled or published. Open `index.html` beside this file. Tick nothing on anyone\'s behalf; every box below is yours.', '',
         *swl,
         '## 0. What the status labels mean (read first)', '',
         '- `qualified_pending_human_review`: the machine gates pass (file and copy hashes recomputed from disk, technical QC, an independent score of 8.5 or more that is hash-bound to the exact current bytes, no open defect-class major finding). A person still has to listen, look and approve. It is NOT accepted creative.',
         '- `review_required_current_bytes`: bytes and copy verified, but the independent score is on earlier bytes (four films) or is not bound to these exact bytes (images, carousels, the scheduled texts). An independent review of the exact current bytes is required before it can qualify.',
         '- `held`: a weak score, unconfirmed provenance or missing receipt blocks it (x04, x06, x08, x09 and the two hybrid swaps).',
         '- Audio is never verified by a machine: every AI-voice film keeps the listening gate. Every placement keeps owner publication approval, rights approval and a live account identity readback open.', '',
         '## 1. Listen to every film (13, plus 2 optional)', '',
         'Headphones, then a phone speaker. Pass only if you would be happy to hear it in a feed; otherwise write FIX and the time. The voice is synthetic (Kokoro); the end card says so.', '',
         '| Done | Film | Length | What to listen for |', '|---|---|---|---|']
    for c in allplanned:
        p = groups[c][0]
        if kind(p) != 'video': continue
        t = titles.get(c.replace('rfv1-', ''), c); d = p['qc']['durationSeconds']
        hint = HINTS.get(re.sub(r'^w\d-', '', c.replace('rfv1-', '')), '')
        C.append(f"| [ ] | W{p['week']} {p['day']}: {t}{' (week-4 extra, RESERVE: listen only if you add it back)' if c == 'rfv1-w4-reel-extra' else ''} | {d:.1f} s | {hint} |")
    C += ['', '- Optional A1 "The Note" (door 8.3 to 9.6 s, chews 10.4, 11.1, 11.8 s, click 12.8 s) and B1 "Onion\'s Second Key" ("alliinase" about 4.5 to 9.5 s, last line 28.45 s): use `OWNER_LISTENING_SHEET_20261209.md`. A1 v2 and B1 v5 can qualify only with an independent receipt over their pinned historical inputs; none exists, so they stay swaps on hold.', '',
         '## 2. Watch the 13 films once at full speed', '',
         '- [ ] Frame 0 reads as a complete cover; captions never cover the subject; the last line is not clipped; "Voiceover is synthetic." is readable at the end.',
         '- [ ] Product films only (intro, before and after, plan your dinners, Cook with AI, reel cut): screens match the real app and the claims below.', '',
         '## 3. Look at the 4 carousels and 4 images on a phone', '',
         '- [ ] Carousels: adapted (7), halve (7), grocery (6; slides 4 and 5 are typeset and labelled), Cook with AI (6). Each slide readable at phone size, footnotes present, order correct.',
         '- [ ] Images 1 to 4, both sizes. Read the alt text in the index for each and change any wording you dislike.',
         '- [ ] Optional: pan-areas and safe-temperatures carousels.', '',
         '## 4. Approve or change the text (12 posts)', '',
         '- [ ] Three posts were rewritten and independently scored: x05 (witty, 9.0), x11 (pan-area fact, 9.5), x12 (question, 8.5). The originals are kept in the manifest record.',
         '- [ ] Read x04, x06, x08 and x09 with care: a second reviewer scored them below 8.5 (8.0, 7.5, 6.5, 8.0) though the ledger set review passed 9.0. A privacy-scoped rewrite of x08 scored 7.0 and was NOT adopted.',
         '- [ ] x07: confirm the 41 ingredient lines against the live landing before it goes out.', '',
         '## 5. Decide', '',
         '- [ ] Scheduled mix is now 7 product-led of 21 pieces (33%). Twelve product-led pieces are RESERVE (listed in the calendar): leave them out, or restore any you want. Check that no two product-led pieces fall on consecutive days if you move anything.',
         '- [ ] Platform-native AI labels (TikTok, Instagram, YouTube) are set at upload; you confirm them.',
         '- [ ] Accounts: TikTok @recipefix, Instagram @recipe.fix, YouTube @recipefix, X @Recipe_Fix, Threads @recipe.fix come from the repo registry (August 2026); confirm they are the intended accounts and that the Blotato map matches before any canary.',
         '- [ ] Privacy wording: do not repeat an absolute ("never saves", "only you") in social copy. The Cook with AI carousel and film are HELD (they carry the old product name); claims C11 and C12 are not approved for social use (CLAIMS_PACK_20261211.md).',
         '## What stays held until you do the above', '',
         '- Every placement (85, including the 22 reserve placements) is `pending`. Publication also needs your signed publication approval and the first-publication canary; this packet is neither.']
    t = '\n'.join(C)
    open(f'{packet}/OWNER_CHECKLIST_20261209.md', 'w').write(t); open(f'{docs}/OWNER_CHECKLIST_20261209.md', 'w').write(t)
    print('planned', len(planned), 'product', n_prod, 'placements', len(m['placements']))

if __name__ == '__main__':
    main(*sys.argv[1:4])
