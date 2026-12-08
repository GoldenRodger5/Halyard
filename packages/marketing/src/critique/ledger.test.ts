import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { addReview, briefFor, currentVersion, patterns, recordCheckRun, resolveFinding, status, type ReviewInput } from './ops.js';
import { loadView, readEvents } from './store.js';
import { passes, totalOf, type Scores } from './schema.js';

const V = (n: string) => ({ file: `${n}.mp4`, sha256: `${n}`.padEnd(64, '0') });
const tmpLedger = () => path.join(mkdtempSync(path.join(tmpdir(), 'ledger-')), 'ledger.jsonl');
const scores = (h: number, s: number, c: number, t: number, b: number): Scores => ({ hook: h, story: s, craft: c, truth: t, brand: b });
const finding = (category: string, severity: string, extra: Record<string, unknown> = {}) => ({ dimension: 'craft', category, severity, detail: `${category} ${severity} ${JSON.stringify(extra)}`, requestedFix: 'fix it', ...extra });
const review = (assetId: string, findings: ReviewInput['findings'], sc?: Scores, reviewId = 'r1'): ReviewInput => ({ assetId, reviewId, reviewerKind: 'independent', scores: sc, findings });

describe('pass rule', () => {
  it('needs total 8.5 or more AND every dimension 1.5 or more', () => {
    expect(passes(scores(2, 2, 1.5, 1.5, 2))).toBe(true); // 9.0
    expect(passes(scores(1.5, 1.5, 1.5, 2, 2))).toBe(true); // exactly 8.5
    expect(passes(scores(1.5, 1.5, 1.5, 1.5, 2))).toBe(false); // 8.0: total short
    expect(passes(scores(2, 2, 2, 2, 1))).toBe(false); // 9.0 total but one dimension at 1.0
    expect(passes(scores(1, 1.5, 1, 2, 2))).toBe(false); // 7.5
    expect(totalOf(scores(1, 1.5, 1, 2, 2))).toBe(7.5);
  });
  it('rejects out-of-range or missing scores', () => {
    const l = tmpLedger();
    expect(() => addReview(l, review('a', [], { ...scores(2, 2, 2, 2, 2), hook: 3 }), { version: V('a') })).toThrow(/hook/);
    expect(() => addReview(l, { ...review('a', []), scores: { hook: 1 } }, { version: V('a') })).toThrow(/story/);
  });
});

describe('append-only store and reducer', () => {
  it('state changes append events and never rewrite earlier lines', () => {
    const l = tmpLedger();
    addReview(l, review('a', [finding('weak_hook', 'major')], scores(1, 2, 2, 2, 2)), { version: V('a') });
    const before = readFileSync(l, 'utf8');
    const id = loadView(l).findings[0]!.id;
    resolveFinding(l, id, 'fixed_verified', 'recut and rechecked', new Date('2026-12-09T00:00:00Z'));
    const after = readFileSync(l, 'utf8');
    expect(after.startsWith(before)).toBe(true);
    expect(after.length).toBeGreaterThan(before.length);
    const f = loadView(l).findings[0]!;
    expect(f.state).toBe('fixed_verified');
    expect(f.stateReason).toBe('recut and rechecked');
    expect(f.resolvedAt).toBe('2026-12-09T00:00:00.000Z');
    expect(readEvents(l).filter((e) => e.type === 'finding')).toHaveLength(1);
  });
  it('replays the last state and a reopen clears the resolution', () => {
    const l = tmpLedger();
    addReview(l, review('a', [finding('weak_hook', 'major')]), { version: V('a') });
    const id = loadView(l).findings[0]!.id;
    resolveFinding(l, id, 'waived', 'owner accepts');
    resolveFinding(l, id, 'open', undefined);
    const f = loadView(l).findings[0]!;
    expect(f.state).toBe('open');
    expect(f.resolvedAt).toBeUndefined();
    expect(f.stateReason).toBeUndefined();
  });
  it('requires a reason to close and refuses unknown ids and bad enums', () => {
    const l = tmpLedger();
    addReview(l, review('a', [finding('weak_hook', 'major')]), { version: V('a') });
    const id = loadView(l).findings[0]!.id;
    expect(() => resolveFinding(l, id, 'fixed_verified', '  ')).toThrow(/reason/);
    expect(() => resolveFinding(l, 'Fnope', 'waived', 'x')).toThrow(/no finding/);
    expect(() => addReview(l, review('a', [finding('not_a_category', 'major')]), { version: V('a') })).toThrow(/category/);
    expect(() => addReview(l, review('a', [finding('weak_hook', 'huge')]), { version: V('a') })).toThrow(/severity/);
  });
  it('importing the same review twice adds nothing', () => {
    const l = tmpLedger();
    const r = review('a', [finding('weak_hook', 'major')], scores(2, 2, 2, 2, 2));
    expect(addReview(l, r, { version: V('a') }).addedFindings).toBe(1);
    const again = addReview(l, r, { version: V('a') });
    expect(again.addedFindings).toBe(0);
    expect(again.skipped).toBe(1);
    expect(readEvents(l)).toHaveLength(2); // one review, one finding
  });
});

describe('brief', () => {
  it('lists only open findings for that asset, blockers first, then by time', () => {
    const l = tmpLedger();
    addReview(l, review('a', [
      finding('weak_hook', 'minor', { timestampSec: 1 }),
      finding('ending_clipped', 'blocker', { timestampSec: 30 }),
      finding('caption_overlap', 'major', { timestampSec: 9 }),
      finding('subject_cropped', 'major', { timestampSec: 2 }),
      finding('thin_sourcing', 'minor'),
    ], scores(1.5, 1.5, 1.5, 2, 2)), { version: V('a') });
    addReview(l, review('b', [finding('static_motion', 'blocker')], undefined, 'r2'), { version: V('b') });
    const closed = loadView(l).findings.find((f) => f.category === 'caption_overlap')!;
    resolveFinding(l, closed.id, 'fixed_verified', 'checked');
    const text = briefFor(loadView(l), 'a');
    const order = ['ending_clipped', 'subject_cropped', 'weak_hook', 'thin_sourcing'].map((c) => text.indexOf(c));
    expect(order.every((i) => i > 0)).toBe(true);
    expect([...order].sort((x, y) => x - y)).toEqual(order); // blocker, major, then minors by time (1 s before untimed)
    expect(text).not.toContain('caption_overlap'); // fixed
    expect(text).not.toContain('static_motion'); // other asset
    expect(text).toContain('Open findings: 4');
    expect(briefFor(loadView(l), 'zzz')).toContain('no open findings');
  });
});

describe('patterns', () => {
  it('reports categories open now or raised on 2+ distinct assets, with counts', () => {
    const l = tmpLedger();
    addReview(l, review('a', [finding('cover_frame_incomplete', 'major'), finding('thin_sourcing', 'minor')]), { version: V('a') });
    addReview(l, review('b', [finding('cover_frame_incomplete', 'major', { timestampSec: 0 }), finding('weak_hook', 'minor')], undefined, 'r2'), { version: V('b') });
    addReview(l, review('c', [finding('cover_frame_incomplete', 'major', { timestampSec: 0.1 })], undefined, 'r3'), { version: V('c') });
    // close every thin_sourcing and weak_hook: single-asset, no longer open, so they drop out
    for (const f of loadView(l).findings.filter((x) => x.category !== 'cover_frame_incomplete')) resolveFinding(l, f.id, 'waived', 'ok');
    let rows = patterns(loadView(l));
    expect(rows.map((r) => r.category)).toEqual(['cover_frame_incomplete']);
    expect(rows[0]).toMatchObject({ distinctAssets: 3, findings: 3, open: 3, repeat: true, coveredBy: 'coverFrame' });
    // fix them all: still reported, because it was raised on 3 assets
    for (const f of loadView(l).findings.filter((x) => x.category === 'cover_frame_incomplete')) resolveFinding(l, f.id, 'fixed_verified', 'ok');
    rows = patterns(loadView(l));
    expect(rows[0]).toMatchObject({ category: 'cover_frame_incomplete', open: 0, distinctAssets: 3, repeat: true });
  });
  it('two findings of one category on ONE asset is not a repeat', () => {
    const l = tmpLedger();
    addReview(l, review('a', [finding('caption_overlap', 'major', { timestampSec: 1 }), finding('caption_overlap', 'major', { timestampSec: 2 })]), { version: V('a') });
    for (const f of loadView(l).findings) resolveFinding(l, f.id, 'waived', 'ok');
    expect(patterns(loadView(l))).toEqual([]);
  });
});

const auto = (assetId: string, check: string, category: string, v: string, reviewId: string, ts = 0) => ({
  assetId, reviewId, reviewerKind: 'automated' as const,
  findings: [{ dimension: 'craft', category, severity: 'major', timestampSec: ts, detail: `[${check}] ${check} failed on ${v}`, requestedFix: 'fix it' }],
});
const PASSING = (...checks: string[]) => checks.map((check) => ({ check, passed: true }));
const T = (n: number) => new Date(Date.UTC(2026, 11, 8, 10, n));

describe('status', () => {
  it('uses the latest independent scores, counts open blockers, and gates readiness', () => {
    const l = tmpLedger();
    addReview(l, { ...review('good', [], scores(2, 2, 1.5, 1.5, 2)), reviewId: 'r1' }, { version: V('g'), now: new Date('2026-12-08T10:00:00Z') });
    recordCheckRun(l, 'good', V('g'), PASSING('finalHold'), T(1));
    addReview(l, { ...review('blocked', [finding('ending_clipped', 'blocker')], scores(2, 2, 2, 2, 2)), reviewId: 'r2' }, { version: V('b') });
    addReview(l, { ...review('majorOpen', [finding('caption_overlap', 'major')], scores(2, 2, 2, 2, 2)), reviewId: 'r4' }, { version: V('m') });
    addReview(l, { ...review('failing', [], scores(1, 1.5, 1, 2, 2)), reviewId: 'r3' }, { version: V('f') });
    addReview(l, { assetId: 'good', reviewId: 'auto', reviewerKind: 'automated', findings: [finding('static_motion', 'minor')] }, { version: V('g'), now: T(2) });
    const s = status(loadView(l));
    const by = Object.fromEntries(s.assets.map((a) => [a.assetId, a]));
    expect(by.good).toMatchObject({ pass: true, openBlockers: 0, openTotal: 1, level: 'approved' });
    expect(by.blocked).toMatchObject({ pass: true, openBlockers: 1, level: 'not_ready' });
    expect(by.majorOpen).toMatchObject({ pass: true, openBlockers: 0, openMajors: 1, level: 'not_ready' });
    expect(by.failing).toMatchObject({ pass: false, total: 7.5, level: 'not_ready' });
    expect(s.readyForOwner).toBe(1);
    expect(s.reviewed).toBe(4);
  });

  it('owner gates are awaiting owner, not defects: they never block ready_for_owner, but they block approved', () => {
    const l = tmpLedger();
    addReview(l, review('a', [finding('audio_unverified', 'major'), finding('missing_disclosure', 'minor')], scores(2, 2, 2, 2, 2)), { version: V('a'), now: T(0) });
    recordCheckRun(l, 'a', V('a'), PASSING('finalHold', 'coverFrame'), T(1));
    let a = status(loadView(l)).assets[0]!;
    expect(a).toMatchObject({ openMajors: 0, openBlockers: 0, openTotal: 0, awaitingOwner: 2, checks: 'pass', level: 'ready_for_owner' });
    for (const f of loadView(l).findings) resolveFinding(l, f.id, 'waived', 'owner listened', T(2));
    a = status(loadView(l)).assets[0]!;
    expect(a).toMatchObject({ awaitingOwner: 0, level: 'approved' });
    expect(status(loadView(l))).toMatchObject({ readyForOwner: 1, approved: 1 });
  });

  it('a real defect still blocks, even beside owner gates; and an owner-gate blocker does not count as a defect', () => {
    const l = tmpLedger();
    addReview(l, review('a', [finding('audio_unverified', 'blocker'), finding('caption_overlap', 'major')], scores(2, 2, 2, 2, 2)), { version: V('a'), now: T(0) });
    recordCheckRun(l, 'a', V('a'), PASSING('finalHold'), T(1));
    expect(status(loadView(l)).assets[0]).toMatchObject({ openBlockers: 0, openMajors: 1, awaitingOwner: 1, level: 'not_ready' });
  });

  it('is not ready until the automated checks have run and passed on the CURRENT version', () => {
    const l = tmpLedger();
    addReview(l, review('a', [], scores(2, 2, 2, 2, 2)), { version: V('a1'), now: T(0) });
    expect(status(loadView(l)).assets[0]).toMatchObject({ checks: 'not_run', level: 'not_ready' });
    recordCheckRun(l, 'a', V('a1'), PASSING('finalHold'), T(1));
    expect(status(loadView(l)).assets[0]!.level).toBe('approved');
    recordCheckRun(l, 'a', V('a2'), [{ check: 'finalHold', passed: false }], T(2)); // a newer file fails a check
    expect(status(loadView(l)).assets[0]).toMatchObject({ checks: 'fail', level: 'not_ready' });
    recordCheckRun(l, 'a', V('a3'), PASSING('finalHold'), T(3));
    expect(currentVersion(loadView(l), 'a')).toEqual(V('a3'));
    expect(status(loadView(l)).assets[0]!.level).toBe('approved');
  });
});

describe('version awareness (superseded)', () => {
  const setup = () => {
    const l = tmpLedger();
    addReview(l, auto('a', 'finalHold', 'ending_clipped', 'v1', 'auto-1', 28), { version: V('v1'), now: T(0) });
    addReview(l, auto('a', 'coverFrame', 'cover_frame_incomplete', 'v1', 'auto-1b', 0), { version: V('v1'), now: T(0) });
    return l;
  };
  it('a new version that passes the check supersedes the older open automated finding (not fixed_verified)', () => {
    const l = setup();
    const r = recordCheckRun(l, 'a', V('v2'), [{ check: 'finalHold', passed: true }, { check: 'coverFrame', passed: false }], T(1));
    const f = loadView(l).findings;
    const hold = f.find((x) => x.category === 'ending_clipped')!;
    expect(hold.state).toBe('superseded');
    expect(hold.stateReason).toContain('finalHold passes on v2.mp4');
    expect(r.superseded.map((x) => x.id)).toEqual([hold.id]); // coverFrame still fails but no v2 finding exists yet: left open, never closed blind
    expect(f.find((x) => x.category === 'cover_frame_incomplete')!.state).toBe('open');
  });
  it('a new version that fails again replaces the older finding: one defect, one open finding', () => {
    const l = setup();
    addReview(l, auto('a', 'finalHold', 'ending_clipped', 'v2', 'auto-2', 28), { version: V('v2'), now: T(1) });
    recordCheckRun(l, 'a', V('v2'), [{ check: 'finalHold', passed: false }, { check: 'coverFrame', passed: true }], T(2));
    const f = loadView(l).findings;
    const old = f.find((x) => x.category === 'ending_clipped' && x.assetVersion.file === 'v1.mp4')!;
    const next = f.find((x) => x.category === 'ending_clipped' && x.assetVersion.file === 'v2.mp4')!;
    expect(old.state).toBe('superseded');
    expect(old.stateReason).toContain(`replaced by ${next.id}`);
    expect(next.state).toBe('open');
    expect(f.find((x) => x.category === 'cover_frame_incomplete')!.state).toBe('superseded');
    // counted once everywhere
    const view = loadView(l);
    expect(view.findings.filter((x) => x.state === 'open' && x.category === 'ending_clipped')).toHaveLength(1);
    expect(patterns(view).find((r) => r.category === 'ending_clipped')).toMatchObject({ findings: 1, open: 1 });
    expect(status(view).assets[0]).toMatchObject({ openTotal: 1 });
  });
  it('touches only automated findings of the same check on the same asset and an older version', () => {
    const l = setup();
    addReview(l, review('a', [finding('ending_clipped', 'major', { timestampSec: 5 })], undefined, 'human'), { version: V('v1'), now: T(0) }); // independent: left alone
    addReview(l, auto('other', 'finalHold', 'ending_clipped', 'v1', 'auto-o', 28), { version: V('v1'), now: T(0) }); // other asset: left alone
    addReview(l, auto('a', 'frameUse', 'empty_frame_area', 'v1', 'auto-f', 0), { version: V('v1'), now: T(0) }); // check not in this run: left alone
    recordCheckRun(l, 'a', V('v2'), [{ check: 'finalHold', passed: true }], T(1));
    const by = (pred: (x: ReturnType<typeof loadView>['findings'][number]) => boolean) => loadView(l).findings.filter(pred).map((x) => x.state);
    expect(by((x) => x.reviewerKind === 'independent')).toEqual(['open']);
    expect(by((x) => x.assetId === 'other')).toEqual(['open']);
    expect(by((x) => x.category === 'empty_frame_area')).toEqual(['open']);
    expect(by((x) => x.assetId === 'a' && x.reviewerKind === 'automated' && x.category === 'ending_clipped')).toEqual(['superseded']);
  });
  it('re-checking the same version supersedes nothing and appends nothing the second time', () => {
    const l = setup();
    recordCheckRun(l, 'a', V('v1'), PASSING('finalHold', 'coverFrame'), T(1));
    const lines = readFileSync(l, 'utf8').split('\n').filter(Boolean).length;
    recordCheckRun(l, 'a', V('v1'), PASSING('finalHold', 'coverFrame'), T(2));
    expect(readFileSync(l, 'utf8').split('\n').filter(Boolean).length).toBe(lines);
    expect(recordCheckRun(l, 'a', V('v1'), PASSING('finalHold', 'coverFrame'), T(1)).superseded).toEqual([]);
    expect(loadView(l).findings.every((x) => x.state === 'open')).toBe(true);
  });
  it('brief prints only open findings, current version first, and counts the superseded ones', () => {
    const l = setup();
    addReview(l, review('a', [finding('weak_hook', 'major', { timestampSec: 1 })], undefined, 'human'), { version: V('v1'), now: T(0) });
    addReview(l, auto('a', 'finalHold', 'ending_clipped', 'v2', 'auto-2', 28), { version: V('v2'), now: T(1) });
    recordCheckRun(l, 'a', V('v2'), [{ check: 'finalHold', passed: false }, { check: 'coverFrame', passed: true }], T(2));
    const text = briefFor(loadView(l), 'a');
    expect(text).toContain('Current version: v2.mp4');
    expect(text.indexOf('OPEN ON THE CURRENT VERSION')).toBeLessThan(text.indexOf('OPEN FROM AN EARLIER VERSION'));
    expect(text.match(/finalHold failed on v2/g)).toHaveLength(1);
    expect(text).not.toContain('finalHold failed on v1'); // superseded: not printed
    expect(text).not.toContain('coverFrame failed on v1'); // superseded: not printed
    expect(text).toContain('weak_hook'); // a human finding on v1 is still open: shown, in the carried group
    expect(text).toContain('2 older findings are superseded');
    expect(text).toContain('Open findings: 2');
  });
  it('superseded can also be set by hand, needs a reason, and reopening works', () => {
    const l = setup();
    const id = loadView(l).findings[0]!.id;
    expect(() => resolveFinding(l, id, 'superseded', undefined)).toThrow(/reason/);
    resolveFinding(l, id, 'superseded', 'replaced by v2');
    expect(loadView(l).findings[0]!.state).toBe('superseded');
    resolveFinding(l, id, 'open', undefined);
    expect(loadView(l).findings[0]!.state).toBe('open');
  });
});
