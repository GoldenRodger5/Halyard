import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { addReview, briefFor, patterns, resolveFinding, status, type ReviewInput } from './ops.js';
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

describe('status', () => {
  it('uses the latest independent scores, counts open blockers, and gates readiness', () => {
    const l = tmpLedger();
    addReview(l, { ...review('good', [], scores(2, 2, 1.5, 1.5, 2)), reviewId: 'r1' }, { version: V('g'), now: new Date('2026-12-08T10:00:00Z') });
    addReview(l, { ...review('blocked', [finding('ending_clipped', 'blocker')], scores(2, 2, 2, 2, 2)), reviewId: 'r2' }, { version: V('b') });
    addReview(l, { ...review('majorOpen', [finding('caption_overlap', 'major')], scores(2, 2, 2, 2, 2)), reviewId: 'r4' }, { version: V('m') });
    addReview(l, { ...review('failing', [], scores(1, 1.5, 1, 2, 2)), reviewId: 'r3' }, { version: V('f') });
    addReview(l, { assetId: 'good', reviewId: 'auto', reviewerKind: 'automated', findings: [finding('static_motion', 'minor')] }, { version: V('g') });
    const s = status(loadView(l));
    const by = Object.fromEntries(s.assets.map((a) => [a.assetId, a]));
    expect(by.good).toMatchObject({ pass: true, openBlockers: 0, openTotal: 1, ready: true });
    expect(by.blocked).toMatchObject({ pass: true, openBlockers: 1, ready: false });
    expect(by.majorOpen).toMatchObject({ pass: true, openBlockers: 0, openMajors: 1, ready: false });
    expect(by.failing).toMatchObject({ pass: false, total: 7.5, ready: false });
    expect(s.ready).toBe(1);
    expect(s.reviewed).toBe(4);
  });
});
