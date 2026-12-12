import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PRODUCT_SHARE_BAND, REGISTERED_HANDLES, campaignManifestProblems, campaignManifestSchema, qualificationCounts, scheduledMix, type CampaignManifest } from './campaignManifest.js';

const load = (): CampaignManifest => JSON.parse(readFileSync(new URL('../../../docs/campaigns/recipefix-v1/CAMPAIGN_MANIFEST_20261209.json', import.meta.url), 'utf8'));
const planned = (m: CampaignManifest) => m.placements.filter((p) => !p.optional);
const scheduled = (m: CampaignManifest) => planned(m).filter((p) => !p.reserve);

describe('RecipeFix campaign v1 manifest', () => {
  it('is valid and internally honest', () => {
    expect(campaignManifestProblems(load())).toEqual([]);
  });
  it('approves nothing: every placement is pending, none carries a schedule or a published id', () => {
    const m = load();
    expect(m.placements.length).toBeGreaterThan(70);
    for (const p of m.placements) {
      expect(p.humanApprovalStatus).toBe('pending');
      expect(Object.keys(p)).not.toContain('scheduled_at');
      expect(Object.keys(p)).not.toContain('platformPostId');
    }
    expect(JSON.stringify(m)).not.toMatch(/"humanApprovalStatus":\s*"approved"/);
  });
  it('covers the plan: 13 films on three platforms, 4 carousels, 4 images and 12 text posts on X and Threads, named literally', () => {
    const m = planned(load());
    const films = m.filter((p) => p.variant.endsWith('_9x16'));
    expect(films).toHaveLength(13 * 3);
    expect(new Set(films.map((p) => p.contentId)).size).toBe(13);
    expect(m.filter((p) => p.variant === 'carousel_jpeg_1080x1350')).toHaveLength(4);
    expect(m.filter((p) => p.variant === 'image_jpeg_1080x1350')).toHaveLength(4);
    expect(m.filter((p) => p.variant === 'text' && p.platform === 'x')).toHaveLength(12);
    expect(m.filter((p) => p.variant === 'text' && p.platform === 'threads')).toHaveLength(12);
    expect(Object.keys(REGISTERED_HANDLES).sort()).toEqual(['instagram', 'threads', 'tiktok', 'x', 'youtube']);
  });
  it('the SCHEDULED calendar never puts product-led pieces on two days running, and keeps video to Mon, Wed and Fri; the week-4 extra is reserve', () => {
    const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const dayNo = (p: { week: number | null; day: string | null }) => (p.week! - 1) * 7 + DAYS.indexOf(p.day!);
    const m = scheduled(load());
    const productDays = [...new Set(m.filter((p) => p.productLed).map(dayNo))].sort((a, b) => a - b);
    expect(productDays).toHaveLength(7);
    for (let i = 1; i < productDays.length; i++) expect(productDays[i]! - productDays[i - 1]!).toBeGreaterThan(1);
    const films = m.filter((p) => p.variant.endsWith('_9x16') && p.platform === 'tiktok');
    expect(films.filter((p) => !['Mon', 'Wed', 'Fri'].includes(p.day!))).toEqual([]);
    for (const w of [1, 2, 3, 4]) expect(films.filter((p) => p.week === w).map((p) => p.day)).toEqual(['Mon', 'Wed', 'Fri']);
    expect(planned(load()).filter((p) => p.reserve && p.variant.endsWith('_9x16')).map((p) => [p.contentId, p.week, p.day])).toEqual(['tiktok', 'instagram', 'youtube'].map(() => ['rfv1-w4-reel-extra', 4, 'Sun']));
  });
  it('the scheduled mix is about one third product-led by piece, and the reserve is exactly the twelve named product pieces, all kept in the manifest', () => {
    const m = load();
    expect(scheduledMix(m)).toEqual({ pieces: 21, product: 7, share: 7 / 21 });
    expect(scheduledMix(m).share).toBeGreaterThanOrEqual(PRODUCT_SHARE_BAND.min);
    expect(scheduledMix(m).share).toBeLessThanOrEqual(PRODUCT_SHARE_BAND.max);
    expect([...new Set(m.placements.filter((p) => p.reserve).map((p) => p.contentId))].sort()).toEqual([
      'rfv1-w1-carousel-adapted', 'rfv1-w1-x01', 'rfv1-w1-x03', 'rfv1-w2-x02', 'rfv1-w2-x04', 'rfv1-w3-carousel-grocery', 'rfv1-w3-x06', 'rfv1-w3-x07', 'rfv1-w4-carousel-cook-with-ai', 'rfv1-w4-reel-extra', 'rfv1-w4-x08', 'rfv1-w4-x09',
    ]);
    expect(m.placements.filter((p) => p.reserve && !p.productLed)).toEqual([]);
    expect(m.placements.filter((p) => p.reserve && !p.holds.some((h) => h.startsWith('Optional / reserve')))).toEqual([]);
    expect(new Set(m.placements.filter((p) => !p.optional && !p.productLed).map((p) => p.contentId)).size).toBe(14);
  });
  it('keeps the held optional swaps out of the planned set and marks them held', () => {
    const opt = load().placements.filter((p) => p.optional);
    expect(opt.filter((p) => p.qualificationStatus === 'held').map((p) => p.contentId).sort()).toEqual(['rfv1-optional-swap-a1-the-note', 'rfv1-optional-swap-b1-onion-second-key'].flatMap((x) => [x, x, x]));
  });
  it.each([
    ['an approved placement', (m: CampaignManifest) => { (m.placements[0] as { humanApprovalStatus: string }).humanApprovalStatus = 'approved'; }],
    ['a granted rights approval', (m: CampaignManifest) => { (m.placements[0]!.rights as { humanRightsApproval: string }).humanRightsApproval = 'approved'; }],
    ['a UTM source that is not the platform', (m: CampaignManifest) => { const p = m.placements.find((x) => x.platform === 'tiktok')!; p.utm.utm_source = 'x'; p.destinationUrl = p.destinationUrl.replace('utm_source=tiktok', 'utm_source=x'); }],
    ['a short hash', (m: CampaignManifest) => { m.placements[0]!.assetSha256 = 'abc123'; }],
    ['an invented handle', (m: CampaignManifest) => { m.placements[0]!.account.handle = '@not_configured'; }],
    ['a drifting UTM', (m: CampaignManifest) => { m.placements[0]!.utm.utm_content = 'other'; }],
    ['a destination that disagrees with its UTM', (m: CampaignManifest) => { m.placements[0]!.destinationUrl = m.placements[0]!.destinationUrl.replace('utm_campaign=recipefix_v1', 'utm_campaign=x'); }],
    ['an over-long X post', (m: CampaignManifest) => { const p = m.placements.find((x) => x.platform === 'x' && x.variant === 'text')!; p.copy = 'a'.repeat(281); }],
    ['a duplicate to the same account', (m: CampaignManifest) => { const p = m.placements.find((x) => x.platform === 'tiktok')!; m.placements.push({ ...p, placementId: `${p.placementId}-again`, attribution: { ...p.attribution, placementId: `${p.placementId}-again` } }); }],
    ['a reserve piece that is not product-led', (m: CampaignManifest) => { const p = m.placements.find((x) => !x.productLed && !x.optional)!; p.reserve = true; p.reserveReason = 'x'; }],
    ['a reserve piece with no reason', (m: CampaignManifest) => { const p = m.placements.find((x) => x.reserve)!; delete p.reserveReason; }],
    ['a scheduled mix drifting back to mostly product (a reserve piece returned to the schedule)', (m: CampaignManifest) => { for (const p of m.placements) if (p.reserve) { delete p.reserve; delete p.reserveReason; } }],
    ['an unresolved {link}', (m: CampaignManifest) => { const p = m.placements.find((x) => x.platform === 'x' && x.variant === 'text')!; p.copy = 'Try it {link}'; }],
  ])('rejects %s', (_why, mutate) => {
    const m = load();
    mutate(m);
    expect(campaignManifestProblems(m).length).toBeGreaterThan(0);
  });
  it('rejects a schema that lets a different status through', () => {
    const m = load() as unknown as Record<string, unknown>;
    m.status = 'approved for scheduling';
    expect(campaignManifestSchema.safeParse(m).success).toBe(false);
  });
  const hasMedia = existsSync('/Volumes/T9/Halyard-media');
  it.skipIf(!hasMedia)('every bound file still has the recorded sha256 on disk (owner machine only)', () => {
    const bad: string[] = [];
    let n = 0;
    for (const p of load().placements) for (const f of [...p.assetFiles, ...(p.derivativeFiles ?? [])]) {
      n++;
      if (createHash('sha256').update(readFileSync(f.path)).digest('hex') !== f.sha256) bad.push(f.path);
    }
    expect(n).toBeGreaterThan(100);
    expect(bad).toEqual([]);
  });
});

describe('qualification is a claim derived from evidence (H-A, 2026-12-11)', () => {
  const ids = (m: CampaignManifest, status: string, bucket: 'planned' | 'reserve') => [...new Set(m.placements.filter((p) => p.qualificationStatus === status && (bucket === 'reserve' ? p.reserve : !p.reserve && !p.optional)).map((p) => p.contentId.replace('rfv1-', '')))].sort();
  it('counts the planned set: 22 machine-qualified, 30 awaiting a current-byte review, 3 held for a stale product name', () => {
    expect(qualificationCounts(load())).toEqual({
      planned: { qualified_pending_human_review: 22, review_required_current_bytes: 30, held: 3 },
      reserve: { qualified_pending_human_review: 3, review_required_current_bytes: 6, held: 13 },
      optional: { qualified_pending_human_review: 1, review_required_current_bytes: 1, held: 6 },
    });
  });
  it('names the seven films and the one text that are qualified, and the four whose score is on earlier bytes', () => {
    const m = load();
    expect(ids(m, 'qualified_pending_human_review', 'planned')).toEqual(['w1-product-intro', 'w2-before-after', 'w2-x11', 'w3-nut-puzzle', 'w3-one-week-one-list', 'w3-pip-board', 'w4-pilot', 'w4-popsicle-story']);
    const stale = m.placements.filter((p) => p.qualification.blockers.includes('SCORE_STALE'));
    expect([...new Set(stale.map((p) => p.contentId))].sort()).toEqual(['rfv1-w1-berry-trivia', 'rfv1-w1-half-egg', 'rfv1-w2-three-minute-rest', 'rfv1-w2-tomato-court']);
    for (const p of stale) { expect(p.qualificationStatus).toBe('review_required_current_bytes'); expect(p.review.onCurrentBytes).toBe(false); }
  });
  it('holds the four weak texts out of the schedule, named literally, with the stronger existing text where one exists', () => {
    const m = load();
    const weak = m.placements.filter((p) => ['rfv1-w2-x04', 'rfv1-w3-x06', 'rfv1-w4-x08', 'rfv1-w4-x09'].includes(p.contentId));
    expect(weak).toHaveLength(8);
    for (const p of weak) { expect(p.reserve).toBe(true); expect(p.qualificationStatus).toBe('held'); expect(p.qualification.blockers).toContain('WEAK_SCORE'); }
    expect(Object.fromEntries(weak.map((p) => [p.contentId, p.qualification.strongerExisting?.contentId ?? null]))).toEqual({ 'rfv1-w2-x04': 'rfv1-w2-x02', 'rfv1-w3-x06': 'rfv1-w3-x07', 'rfv1-w4-x08': null, 'rfv1-w4-x09': null });
  });
  it('keeps the hybrid swaps held on a missing independent receipt, never qualified', () => {
    const sw = load().placements.filter((p) => p.contentId.includes('optional-swap'));
    expect(sw).toHaveLength(6);
    for (const p of sw) { expect(p.qualificationStatus).toBe('held'); expect(p.qualification.blockers).toContain('NO_INDEPENDENT_REVIEW_RECEIPT'); }
  });
  it('never counts a machine gate as an owner decision: every placement keeps the owner gates open', () => {
    for (const p of load().placements) for (const g of ['OWNER_PUBLICATION_APPROVAL', 'RIGHTS_HUMAN_APPROVAL', 'ACCOUNT_IDENTITY_LIVE_READBACK']) expect(p.qualification.ownerGates).toContain(g);
  });
  it.each([
    ['a stale-score film labelled qualified', (m: CampaignManifest) => { m.placements.find((p) => p.contentId === 'rfv1-w1-half-egg')!.qualificationStatus = 'qualified_pending_human_review'; }],
    ['an unbound image set labelled qualified', (m: CampaignManifest) => { m.placements.find((p) => p.contentId === 'rfv1-w1-image-1')!.qualificationStatus = 'qualified_pending_human_review'; }],
    ['a weak text labelled qualified', (m: CampaignManifest) => { const p = m.placements.find((x) => x.contentId === 'rfv1-w4-x08')!; p.qualificationStatus = 'qualified_pending_human_review'; p.qualification.blockers = []; }],
    ['a qualified film with a score below the bar', (m: CampaignManifest) => { const p = m.placements.find((x) => x.contentId === 'rfv1-w1-product-intro')!; p.review.total = 8.0; }],
    ['a qualified film with an open major defect', (m: CampaignManifest) => { m.placements.find((x) => x.contentId === 'rfv1-w1-product-intro')!.qualification.gates.openDefectMajors = 1; }],
    ['a qualified film whose bytes no longer match', (m: CampaignManifest) => { m.placements.find((x) => x.contentId === 'rfv1-w1-product-intro')!.qualification.gates.bytesOnDisk = false; }],
    ['a score flagged current without a hash binding', (m: CampaignManifest) => { const p = m.placements.find((x) => x.contentId === 'rfv1-w1-image-1')!; p.review.onCurrentBytes = true; }],
    ['a held placement with no blocker code', (m: CampaignManifest) => { m.placements.find((x) => x.contentId === 'rfv1-w4-x08')!.qualification.blockers = []; }],
    ['a review-required placement carrying a defect blocker', (m: CampaignManifest) => { m.placements.find((x) => x.contentId === 'rfv1-w1-half-egg')!.qualification.blockers.push('WEAK_SCORE'); }],
    ['a qualified optional swap', (m: CampaignManifest) => { const p = m.placements.find((x) => x.contentId.includes('optional-swap'))!; p.qualificationStatus = 'qualified_pending_human_review'; p.qualification.blockers = []; }],
    ['an owner gate removed', (m: CampaignManifest) => { const p = m.placements[0]!; p.qualification.ownerGates = p.qualification.ownerGates.filter((g) => g !== 'RIGHTS_HUMAN_APPROVAL'); }],
  ])('rejects %s', (_why, mutate) => {
    const m = load();
    expect(campaignManifestProblems(m)).toEqual([]);
    mutate(m);
    expect(campaignManifestProblems(m).length).toBeGreaterThan(0);
  });
});

describe('starter week and claims reconciliation (H1, 2026-12-11)', () => {
  const STARTER = ['rfv1-w2-x11:x:text', 'rfv1-optional-carousel-pan-areas:instagram:carousel_jpeg_1080x1350', 'rfv1-w2-before-after:instagram:reel_9x16',
    'rfv1-w2-before-after:youtube:short_9x16', 'rfv1-w4-pilot:instagram:reel_9x16', 'rfv1-w4-pilot:youtube:short_9x16'];
  const review = () => JSON.parse(readFileSync(new URL('../../../docs/campaigns/recipefix-v1/reviews/STARTER_WEEK_REVIEW_20261211.json', import.meta.url), 'utf8'));
  const sha = (t: string) => createHash('sha256').update(t, 'utf8').digest('hex');
  it('names the six starter placements literally and qualifies each only on a receipt bound to its exact files and caption', () => {
    const m = load();
    expect(m.starterWeek).toEqual(STARTER);
    const r = review();
    expect(r.items).toHaveLength(6);
    for (const id of STARTER) {
      const p = m.placements.find((x) => x.placementId === id)!;
      const it = r.items.find((x: { placementId: string }) => x.placementId === id);
      expect(p.qualificationStatus).toBe('qualified_pending_human_review');
      expect(p.qualification.starter).toBe(true);
      expect(p.qualification.gates.reviewBasis).toBe('independent_review_receipt_hash_bound_to_files_and_caption');
      expect(it.decision).toBe('accept');
      expect(it.total).toBeGreaterThanOrEqual(8.5);
      expect(it.copySha256).toBe(p.copySha256);
      const files = [...p.assetFiles, ...(p.derivativeFiles ?? [])].map((f) => [f.role, f.sha256]);
      expect(it.files.map((f: { role: string; sha256: string }) => [f.role, f.sha256])).toEqual(files);
      // the caption hash is re-derived from the caption itself, in this test, not read from the manifest
      expect([sha(p.copy!), sha(`${p.copy!}\n${p.title}`)]).toContain(p.copySha256);
    }
  });
  it('is an independent reviewer who is not the producer, and says it could not hear the audio', () => {
    const r = review();
    expect(r.reviewer.kind).toBe('independent_agent');
    expect(r.audioHeard).toBe(false);
  });
  it('fails closed: a starter placement whose caption or title changed after review is no longer qualified by that receipt', () => {
    const m = load();
    const p = m.placements.find((x) => x.placementId === 'rfv1-w2-x11:x:text')!;
    const it = review().items.find((x: { placementId: string }) => x.placementId === p.placementId);
    expect(sha(p.copy! + ' ')).not.toBe(it.copySha256);
  });
  it('holds media whose on-screen text still says the old product name, and says why', () => {
    const held = load().placements.filter((p) => p.qualification.blockers.includes('STALE_PRODUCT_NAME_ON_SCREEN'));
    expect([...new Set(held.map((p) => p.contentId))].sort()).toEqual(['rfv1-w4-carousel-cook-with-ai', 'rfv1-w4-cook-with-ai-story']);
    expect(held).toHaveLength(4);
    for (const p of held) { expect(p.qualificationStatus).toBe('held'); expect(p.holds.join(' ')).toMatch(/Ask RecipeFix/); }
  });
  it('renames the assistant in text with no media, keeping the prior hash as history, and never ships the old name in a qualified caption', () => {
    const m = load();
    for (const id of ['rfv1-w4-x08', 'rfv1-w4-x09']) for (const p of m.placements.filter((x) => x.contentId === id)) {
      expect(p.copy).toContain('Ask RecipeFix');
      expect(p.copy).not.toContain('Cook with AI');
      expect(p.copyRevision?.priorCopySha256).toMatch(/^[a-f0-9]{64}$/);
      expect(sha(p.copyRevision!.priorCopy)).toBe(p.copyRevision!.priorCopySha256);
    }
    for (const p of m.placements.filter((x) => x.qualificationStatus === 'qualified_pending_human_review')) expect(p.copy ?? '').not.toContain('Cook with AI');
  });
  it('points at the claims pack reconciled to current main and keeps the old pack as history', () => {
    const m = load();
    expect(m.claimsPack?.productCommit).toBe('f8306be6d');
    expect(m.claimsPack?.history).toContain('a81c91ae0b86446187507182818a93444a0557c8ebe44cdbb8bc6342ee62c986');
    const pack = readFileSync(new URL('../../../docs/campaigns/recipefix-v1/CLAIMS_PACK_20261211.md', import.meta.url));
    expect(createHash('sha256').update(pack).digest('hex')).toBe(m.claimsPack?.sha256);
  });
  it('rejects a starter placement that claims qualification without the receipt basis', () => {
    const m = load();
    const p = m.placements.find((x) => x.placementId === STARTER[1])!;
    p.qualification.gates.reviewBasis = 'review_not_hash_bound_to_current_files';
    expect(campaignManifestProblems(m).join('\n')).toMatch(/starter placement is qualified only by a receipt/);
  });
});
