import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
  CATEGORIES, DIMENSIONS, REVIEWER_KINDS, SEVERITIES, SEVERITY_RANK, STATES,
  type AssetVersion, type Category, type CheckRun, type Finding, type FindingState, type LedgerEvent, type Review, type Scores,
  isOwnerGate, oneOf, parseScores, passes, totalOf,
} from './schema.js';
import { pickFinalFile } from './final.js';
import { appendEvents, loadView, type LedgerView } from './store.js';

export const MEDIA_ROOT = process.env.HALYARD_MEDIA_ROOT ?? '/Volumes/T9/Halyard-media';

export function sha256File(file: string): string {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

/** The current final of a folder (see pickFinalFile: `file`, else record.json final.file, else the only mp4) as {file name, sha256}. */
export function assetVersionOf(folder: string, file?: string): AssetVersion {
  const picked = pickFinalFile(folder, file);
  return { file: picked.name, sha256: sha256File(path.join(folder, picked.name)) };
}

export function resolveFolder(asset: string): string {
  const folder = path.isAbsolute(asset) ? asset : path.join(MEDIA_ROOT, asset);
  if (!existsSync(folder)) throw new Error(`final folder not found: ${folder}`);
  return folder;
}

export function assetIdOf(asset: string): string {
  return path.basename(asset.replace(/\/+$/, ''));
}

export function findingId(assetId: string, reviewId: string, f: { category: string; timestampSec?: number; detail: string }): string {
  return `F${createHash('sha1').update([assetId, reviewId, f.category, f.timestampSec ?? '', f.detail].join('|')).digest('hex').slice(0, 8)}`;
}

export interface ReviewInput {
  assetId: string;
  assetVersion?: AssetVersion;
  reviewId?: string;
  reviewerKind: unknown;
  scores?: unknown;
  findings?: Array<Record<string, unknown>>;
}

export interface BuiltReview {
  events: LedgerEvent[];
  review?: Review;
  findings: Finding[];
}

/** Validate one review file's content and turn it into events. Does not write. */
export function buildReview(input: ReviewInput, now: Date, version: AssetVersion): BuiltReview {
  const reviewerKind = oneOf(REVIEWER_KINDS, input.reviewerKind, 'reviewerKind');
  const createdAt = now.toISOString();
  const reviewId = input.reviewId ?? `${reviewerKind}-${createdAt}`;
  const events: LedgerEvent[] = [];
  let review: Review | undefined;
  if (input.scores !== undefined) {
    const scores: Scores = parseScores(input.scores);
    review = { reviewId, assetId: input.assetId, assetVersion: version, reviewerKind, scores, total: totalOf(scores), pass: passes(scores), createdAt };
    events.push({ type: 'review', review });
  }
  const findings: Finding[] = [];
  for (const [i, raw] of (input.findings ?? []).entries()) {
    const where = `findings[${i}]`;
    const detail = typeof raw.detail === 'string' && raw.detail.trim() ? raw.detail.trim() : (() => { throw new Error(`${where}.detail is required`); })();
    const requestedFix = typeof raw.requestedFix === 'string' && raw.requestedFix.trim() ? raw.requestedFix.trim() : (() => { throw new Error(`${where}.requestedFix is required`); })();
    const ts = raw.timestampSec;
    if (ts !== undefined && (typeof ts !== 'number' || !Number.isFinite(ts) || ts < 0)) throw new Error(`${where}.timestampSec must be a number of seconds >= 0`);
    const category = oneOf(CATEGORIES, raw.category, `${where}.category`);
    const f: Finding = {
      id: findingId(input.assetId, reviewId, { category, timestampSec: ts as number | undefined, detail }),
      assetId: input.assetId,
      assetVersion: version,
      reviewId,
      reviewerKind,
      dimension: oneOf(DIMENSIONS, raw.dimension, `${where}.dimension`),
      category,
      severity: oneOf(SEVERITIES, raw.severity, `${where}.severity`),
      ...(ts !== undefined ? { timestampSec: ts as number } : {}),
      detail,
      requestedFix,
      state: 'open',
      createdAt,
    };
    findings.push(f);
    events.push({ type: 'finding', finding: f });
  }
  return { events, review, findings };
}

/** Add a review file to the ledger. A finding whose id is already present is skipped, so re-importing is safe. */
export function addReview(ledger: string, input: ReviewInput, opts: { now?: Date; version?: AssetVersion } = {}): { addedFindings: number; skipped: number; review?: Review } {
  const version = input.assetVersion ?? opts.version;
  if (!version) throw new Error('assetVersion is required (give it in the file, or run against a final folder that holds one .mp4)');
  const built = buildReview(input, opts.now ?? new Date(), version);
  const have = new Set(loadView(ledger).findings.map((f) => f.id));
  const haveReview = new Set(loadView(ledger).reviews.map((r) => r.reviewId + r.assetId));
  const events = built.events.filter((e) => {
    if (e.type === 'finding') return !have.has(e.finding.id);
    if (e.type === 'review') return !haveReview.has(e.review.reviewId + e.review.assetId);
    return true;
  });
  appendEvents(ledger, events);
  return { addedFindings: events.filter((e) => e.type === 'finding').length, skipped: built.findings.length - events.filter((e) => e.type === 'finding').length, review: built.review };
}

export function resolveFinding(ledger: string, id: string, state: FindingState, reason: string | undefined, now = new Date()): Finding {
  oneOf(STATES, state, 'state');
  const f = loadView(ledger).findings.find((x) => x.id === id);
  if (!f) throw new Error(`no finding with id ${id}`);
  if (state !== 'open' && !reason?.trim()) throw new Error(`--reason is required to mark a finding ${state}`);
  appendEvents(ledger, [{ type: 'state', findingId: id, state, ...(reason ? { reason: reason.trim() } : {}), at: now.toISOString() }]);
  return loadView(ledger).findings.find((x) => x.id === id)!;
}

export function bySeverityThenTime(a: Finding, b: Finding): number {
  return SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] || (a.timestampSec ?? Infinity) - (b.timestampSec ?? Infinity) || a.id.localeCompare(b.id);
}

export function latestReview(view: LedgerView, assetId: string, kinds?: readonly string[]): Review | undefined {
  const rs = view.reviews.filter((r) => r.assetId === assetId && (!kinds || kinds.includes(r.reviewerKind)));
  return rs.length ? rs.reduce((a, b) => (b.createdAt >= a.createdAt ? b : a)) : undefined;
}

export function openFindings(view: LedgerView, assetId?: string): Finding[] {
  return view.findings.filter((f) => f.state === 'open' && (!assetId || f.assetId === assetId)).sort(bySeverityThenTime);
}

const fmtTime = (s?: number) => (s === undefined ? 'whole film' : `${s.toFixed(1)} s`);

/** The check an automated finding came from: its detail starts with `[finalHold]`, `[coverFrame]`, ... */
export function checkOf(f: Finding): string | undefined {
  return f.reviewerKind === 'automated' ? f.detail.match(/^\[([A-Za-z]+)\]/)?.[1] : undefined;
}

/**
 * An open automated finding already on file for this asset, version and check. A check's detail
 * text is its measurement and may be reworded (finalHold now names its method), which changes the
 * finding id; matching on asset + version + check keeps one defect from being filed twice.
 */
export function openCheckFinding(view: LedgerView, assetId: string, version: AssetVersion, check: string): Finding | undefined {
  return view.findings.find((f) => f.assetId === assetId && f.state === 'open' && checkOf(f) === check && sameVersion(f.assetVersion, version));
}

/**
 * A WAIVED automated finding for this asset, version and check: a reviewer looked at the frame the
 * check flagged and judged it a false positive (OCR noise) rather than a defect. The match is the
 * same three keys as `openCheckFinding`, so a waiver never carries to a new file: a new version is
 * checked afresh.
 */
export function waivedCheckFinding(view: LedgerView, assetId: string, version: AssetVersion, check: string): Finding | undefined {
  return view.findings.find((f) => f.assetId === assetId && f.state === 'waived' && checkOf(f) === check && sameVersion(f.assetVersion, version));
}

/**
 * Turn a failed check into a pass when a waived automated finding covers it (same asset, same
 * version, same check). The result keeps the measurement and names the waiver, so the run line
 * still shows what was read and who waived it, and `status` grades the run as passed.
 */
export function applyWaivers<R extends { check: string; passed: boolean; detail: string }>(view: LedgerView, assetId: string, version: AssetVersion, results: R[]): R[] {
  return results.map((r) => {
    if (r.passed) return r;
    const w = waivedCheckFinding(view, assetId, version, r.check);
    return w ? { ...r, passed: true, detail: `waived by ${w.id} for this version: ${r.detail}` } : r;
  });
}

/**
 * The version of an asset that is current: the file of the most recent record about it (a check
 * run, a review or a finding; the later one wins a tie). A check run counts even when every check
 * passed, so a clean new version still becomes current.
 */
export function currentVersion(view: LedgerView, assetId: string): AssetVersion | undefined {
  let best: { at: string; version: AssetVersion } | undefined;
  const consider = (at: string, version: AssetVersion) => { if (!best || at >= best.at) best = { at, version }; };
  for (const r of view.reviews) if (r.assetId === assetId) consider(r.createdAt, r.assetVersion);
  for (const f of view.findings) if (f.assetId === assetId) consider(f.createdAt, f.assetVersion);
  for (const c of view.checks) if (c.assetId === assetId) consider(c.at, c.assetVersion);
  return (best as { version: AssetVersion } | undefined)?.version;
}

const sameVersion = (a: AssetVersion, b: AssetVersion) => a.sha256 === b.sha256;
const short = (v: AssetVersion) => `${v.file} (sha256 ${v.sha256.slice(0, 8)})`;

/** Is this finding about a file that is no longer the asset's current version? */
export function isOlderVersion(view: LedgerView, f: Finding): boolean {
  const cur = currentVersion(view, f.assetId);
  return !!cur && !sameVersion(cur, f.assetVersion);
}

/**
 * Record one run of the automated checks on `version` and close what it makes stale. Every OPEN
 * automated finding of the same check on the same asset but an older version is superseded: when
 * the new run passes that check, or when it fails again (then the new finding replaces it, so one
 * defect is never counted across versions). Call after the new run's findings were added.
 */
export function recordCheckRun(ledger: string, assetId: string, version: AssetVersion, results: Array<{ check: string; passed: boolean; method?: string }>, now = new Date()): { superseded: Array<{ id: string; reason: string }> } {
  const at = now.toISOString();
  const view = loadView(ledger);
  // Re-running the same version with the same outcome adds nothing (the ledger stays idempotent, like `add`).
  const lastRun = [...view.checks].reverse().find((c) => c.assetId === assetId && sameVersion(c.assetVersion, version));
  const sig = (rs: Array<{ check: string; passed: boolean }>) => JSON.stringify(rs.map((r) => [r.check, r.passed]).sort());
  const events: LedgerEvent[] = lastRun && sig(lastRun.results) === sig(results) ? [] : [{ type: 'check', run: { assetId, assetVersion: version, results, at } }];
  const superseded: Array<{ id: string; reason: string }> = [];
  for (const f of view.findings) {
    const check = checkOf(f);
    if (f.assetId !== assetId || f.state !== 'open' || !check || sameVersion(f.assetVersion, version)) continue;
    const r = results.find((x) => x.check === check);
    if (!r) continue;
    let reason: string | undefined;
    if (r.passed) reason = `check ${check} passes on ${short(version)}`;
    else {
      const next = view.findings.find((n) => n.assetId === assetId && n.state === 'open' && checkOf(n) === check && sameVersion(n.assetVersion, version));
      if (next) reason = `replaced by ${next.id}: check ${check} fails again on ${short(version)}`;
    }
    if (!reason) continue;
    superseded.push({ id: f.id, reason });
    events.push({ type: 'state', findingId: f.id, state: 'superseded', reason, at });
  }
  appendEvents(ledger, events);
  return { superseded };
}

/**
 * The targeted-fix brief: the asset's open findings, worst first, plain text. Grouped by version:
 * open findings on the current file, then open findings still carried from an earlier file (human
 * reviews not yet re-verified). Superseded findings are never listed, only counted.
 */
export function briefFor(view: LedgerView, assetId: string): string {
  const open = openFindings(view, assetId);
  const supersededCount = view.findings.filter((f) => f.assetId === assetId && f.state === 'superseded').length;
  if (!open.length) return `${assetId}: no open findings. Nothing to fix.${supersededCount ? ` (${supersededCount} superseded by a newer version, not listed)` : ''}`;
  const latest = latestReview(view, assetId);
  const cur = currentVersion(view, assetId) ?? open[0]!.assetVersion;
  const now = open.filter((f) => sameVersion(f.assetVersion, cur));
  const carried = open.filter((f) => !sameVersion(f.assetVersion, cur));
  const lines = [
    `TARGETED FIX BRIEF: ${assetId}`,
    `Current version: ${cur.file} (sha256 ${cur.sha256.slice(0, 12)})`,
    ...(latest ? [`Latest scores: ${DIMENSIONS.map((d) => `${d} ${latest.scores[d]}`).join(', ')}; total ${latest.total}; ${latest.pass ? 'PASS' : 'FAIL'}`] : []),
    `Open findings: ${open.length}. Change only what is listed here. Do not alter anything else in the film; the next review looks at these findings only.${supersededCount ? ` ${supersededCount} older findings are superseded by a newer version and not listed.` : ''}`,
  ];
  let n = 0;
  const group = (title: string, fs: Finding[]) => {
    if (!fs.length) return;
    lines.push('', title);
    for (const f of fs) {
      lines.push(`${++n}. [${f.severity.toUpperCase()}] ${f.category} (${f.dimension}) at ${fmtTime(f.timestampSec)}  id ${f.id}${isOwnerGate(f) ? '  (owner gate: only the owner can clear it)' : ''}`);
      lines.push(`   Problem: ${f.detail}`);
      lines.push(`   Fix: ${f.requestedFix}`);
    }
  };
  group(`OPEN ON THE CURRENT VERSION (${cur.file}): ${now.length}`, now);
  group(`OPEN FROM AN EARLIER VERSION, not yet re-verified on the current file: ${carried.length}`, carried);
  lines.push('', `When fixed: re-run "critique check" on the new final folder, then resolve each finding with "critique resolve --id <id> --state fixed_verified --reason <what you checked>".`);
  return lines.join('\n');
}

export interface PatternRow {
  category: Category;
  distinctAssets: number;
  findings: number;
  open: number;
  assets: string[];
  repeat: boolean;
  coveredBy?: string;
}

/** Which categories already have an automated check. Keep in step with checks.ts. */
export const CATEGORY_CHECK: Partial<Record<Category, string>> = {
  ending_clipped: 'finalHold',
  cover_frame_incomplete: 'coverFrame',
  empty_frame_area: 'frameUse',
  text_too_small: 'disclosureSize',
};

/** Categories that are open now, or were ever raised on 2+ distinct assets: the candidates for an automated check. */
export function patterns(view: LedgerView): PatternRow[] {
  const rows: PatternRow[] = [];
  for (const category of CATEGORIES) {
    const fs = view.findings.filter((f) => f.category === category && f.state !== 'superseded');
    if (!fs.length) continue;
    const assets = [...new Set(fs.map((f) => f.assetId))].sort();
    const open = fs.filter((f) => f.state === 'open').length;
    const repeat = assets.length >= 2;
    if (!repeat && open === 0) continue;
    rows.push({ category, distinctAssets: assets.length, findings: fs.length, open, assets, repeat, coveredBy: CATEGORY_CHECK[category] });
  }
  return rows.sort((a, b) => b.distinctAssets - a.distinctAssets || b.open - a.open || a.category.localeCompare(b.category));
}

/** The latest automated check run on the asset's CURRENT version (the run `status` grades), or undefined when none has run on it. */
export function latestCheckRun(view: LedgerView, assetId: string): CheckRun | undefined {
  const cur = currentVersion(view, assetId);
  const runs = view.checks.filter((c) => c.assetId === assetId && cur && sameVersion(c.assetVersion, cur));
  return runs.length ? runs.reduce((a, b) => (b.at >= a.at ? b : a)) : undefined;
}

export type ReadinessLevel = 'approved' | 'ready_for_owner' | 'not_ready';
export type ChecksState = 'pass' | 'fail' | 'not_run';

export interface AssetStatus {
  assetId: string;
  scores?: Scores;
  total?: number;
  pass?: boolean;
  /** Open blockers and majors, owner gates excluded: these are defects in the film. */
  openBlockers: number;
  openMajors: number;
  /** All open findings that are not owner gates. */
  openTotal: number;
  /** Open owner gates (audio_unverified, missing_disclosure): only the owner can clear them. */
  awaitingOwner: number;
  checks: ChecksState;
  level: ReadinessLevel;
}

/**
 * Two readiness levels. ready_for_owner: the latest independent or owner scores pass, the latest
 * automated check run on the current version passed, and no blocker or major is open apart from
 * owner gates. approved: ready_for_owner and no owner gate is open either. Owner gates never block
 * ready_for_owner: they are the owner's to clear, not defects to fix.
 */
export function status(view: LedgerView): { assets: AssetStatus[]; readyForOwner: number; approved: number; reviewed: number } {
  const ids = [...new Set([...view.reviews.map((r) => r.assetId), ...view.findings.map((f) => f.assetId), ...view.checks.map((c) => c.assetId)])].sort();
  const assets: AssetStatus[] = ids.map((assetId) => {
    // Scores come from independent or owner reviews; automated reviews carry no scores.
    const r = latestReview(view, assetId, ['independent', 'owner']);
    const open = openFindings(view, assetId);
    const defects = open.filter((f) => !isOwnerGate(f));
    const awaitingOwner = open.length - defects.length;
    const openBlockers = defects.filter((f) => f.severity === 'blocker').length;
    const openMajors = defects.filter((f) => f.severity === 'major').length;
    const lastRun = latestCheckRun(view, assetId);
    const checks: ChecksState = !lastRun ? 'not_run' : lastRun.results.every((x) => x.passed) ? 'pass' : 'fail';
    const readyForOwner = !!r?.pass && checks === 'pass' && openBlockers === 0 && openMajors === 0;
    const level: ReadinessLevel = readyForOwner ? (awaitingOwner === 0 ? 'approved' : 'ready_for_owner') : 'not_ready';
    return { assetId, scores: r?.scores, total: r?.total, pass: r?.pass, openBlockers, openMajors, openTotal: defects.length, awaitingOwner, checks, level };
  });
  return {
    assets,
    readyForOwner: assets.filter((a) => a.level !== 'not_ready').length,
    approved: assets.filter((a) => a.level === 'approved').length,
    reviewed: assets.filter((a) => a.scores).length,
  };
}
