import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import {
  CATEGORIES, DIMENSIONS, REVIEWER_KINDS, SEVERITIES, SEVERITY_RANK, STATES,
  type AssetVersion, type Category, type Finding, type FindingState, type LedgerEvent, type Review, type Scores,
  oneOf, parseScores, passes, totalOf,
} from './schema.js';
import { appendEvents, loadView, type LedgerView } from './store.js';

export const MEDIA_ROOT = process.env.HALYARD_MEDIA_ROOT ?? '/Volumes/T9/Halyard-media';

export function sha256File(file: string): string {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

/** The one MP4 in a final folder, as {file name, sha256}. */
export function assetVersionOf(folder: string): AssetVersion {
  const mp4s = readdirSync(folder).filter((f) => f.toLowerCase().endsWith('.mp4'));
  if (mp4s.length !== 1) throw new Error(`${folder} must hold exactly one .mp4 to version it (found ${mp4s.length})`);
  return { file: mp4s[0]!, sha256: sha256File(path.join(folder, mp4s[0]!)) };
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

/** The targeted-fix brief: only the open findings for one asset, worst first, plain text. */
export function briefFor(view: LedgerView, assetId: string): string {
  const open = openFindings(view, assetId);
  if (!open.length) return `${assetId}: no open findings. Nothing to fix.`;
  const latest = latestReview(view, assetId);
  const v = open[0]!.assetVersion;
  const lines = [
    `TARGETED FIX BRIEF: ${assetId}`,
    `Version: ${v.file} (sha256 ${v.sha256.slice(0, 12)})`,
    ...(latest ? [`Latest scores: ${DIMENSIONS.map((d) => `${d} ${latest.scores[d]}`).join(', ')}; total ${latest.total}; ${latest.pass ? 'PASS' : 'FAIL'}`] : []),
    `Open findings: ${open.length}. Change only what is listed here. Do not alter anything else in the film; the next review looks at these findings only.`,
    '',
  ];
  open.forEach((f, i) => {
    lines.push(`${i + 1}. [${f.severity.toUpperCase()}] ${f.category} (${f.dimension}) at ${fmtTime(f.timestampSec)}  id ${f.id}`);
    lines.push(`   Problem: ${f.detail}`);
    lines.push(`   Fix: ${f.requestedFix}`);
  });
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
};

/** Categories that are open now, or were ever raised on 2+ distinct assets: the candidates for an automated check. */
export function patterns(view: LedgerView): PatternRow[] {
  const rows: PatternRow[] = [];
  for (const category of CATEGORIES) {
    const fs = view.findings.filter((f) => f.category === category);
    if (!fs.length) continue;
    const assets = [...new Set(fs.map((f) => f.assetId))].sort();
    const open = fs.filter((f) => f.state === 'open').length;
    const repeat = assets.length >= 2;
    if (!repeat && open === 0) continue;
    rows.push({ category, distinctAssets: assets.length, findings: fs.length, open, assets, repeat, coveredBy: CATEGORY_CHECK[category] });
  }
  return rows.sort((a, b) => b.distinctAssets - a.distinctAssets || b.open - a.open || a.category.localeCompare(b.category));
}

export interface AssetStatus {
  assetId: string;
  scores?: Scores;
  total?: number;
  pass?: boolean;
  openBlockers: number;
  openMajors: number;
  openTotal: number;
  ready: boolean;
}

export function status(view: LedgerView): { assets: AssetStatus[]; ready: number; reviewed: number } {
  const ids = [...new Set([...view.reviews.map((r) => r.assetId), ...view.findings.map((f) => f.assetId)])].sort();
  const assets: AssetStatus[] = ids.map((assetId) => {
    // Scores come from independent or owner reviews; automated reviews carry no scores.
    const r = latestReview(view, assetId, ['independent', 'owner']);
    const open = openFindings(view, assetId);
    const openBlockers = open.filter((f) => f.severity === 'blocker').length;
    const openMajors = open.filter((f) => f.severity === 'major').length;
    // Ready = passing independent scores AND nothing blocker or major still open (minors may ship).
    return { assetId, scores: r?.scores, total: r?.total, pass: r?.pass, openBlockers, openMajors, openTotal: open.length, ready: !!r?.pass && openBlockers === 0 && openMajors === 0 };
  });
  return { assets, ready: assets.filter((a) => a.ready).length, reviewed: assets.filter((a) => a.scores).length };
}
