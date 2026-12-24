/**
 * The critique ledger: typed records. A review produces scores and findings; a finding is one
 * concrete, fixable thing. State changes are appended events and never edit a line (see store.ts).
 */

export const REVIEWER_KINDS = ['independent', 'automated', 'owner'] as const;
export type ReviewerKind = (typeof REVIEWER_KINDS)[number];

export const DIMENSIONS = ['hook', 'story', 'craft', 'truth', 'brand'] as const;
export type Dimension = (typeof DIMENSIONS)[number];

export const CATEGORIES = [
  'cover_frame_incomplete',
  'ending_clipped',
  'caption_fragment_end',
  'caption_overlap',
  'subject_cropped',
  'empty_frame_area',
  'text_too_small',
  'weak_hook',
  'overstated_claim',
  'thin_sourcing',
  'missing_disclosure',
  'static_motion',
  'audio_unverified',
  'other',
] as const;
export type Category = (typeof CATEGORIES)[number];

export const SEVERITIES = ['blocker', 'major', 'minor'] as const;
export type Severity = (typeof SEVERITIES)[number];

export const STATES = ['open', 'fixed_verified', 'waived', 'superseded'] as const;
export type FindingState = (typeof STATES)[number];

/**
 * Owner gates are not defects in the film: only a person can clear them (listen to the audio,
 * decide on a disclosure), so they are reported as "awaiting owner" and never make an asset
 * "not ready for owner review".
 */
export const OWNER_GATE_CATEGORIES: readonly Category[] = ['audio_unverified', 'missing_disclosure'];
export const isOwnerGate = (f: { category: Category }): boolean => OWNER_GATE_CATEGORIES.includes(f.category);

export interface AssetVersion {
  file: string;
  sha256: string;
}

export type Scores = Record<Dimension, number>;

export interface Finding {
  id: string;
  assetId: string;
  assetVersion: AssetVersion;
  reviewId: string;
  reviewerKind: ReviewerKind;
  dimension: Dimension;
  category: Category;
  severity: Severity;
  timestampSec?: number;
  detail: string;
  requestedFix: string;
  state: FindingState;
  stateReason?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface Review {
  reviewId: string;
  assetId: string;
  assetVersion: AssetVersion;
  reviewerKind: ReviewerKind;
  scores: Scores;
  total: number;
  pass: boolean;
  createdAt: string;
}

/** One run of the automated checks on one file version: which checks ran and whether each passed. */
export interface CheckRun {
  assetId: string;
  assetVersion: AssetVersion;
  results: Array<{ check: string; passed: boolean; method?: string }>;
  at: string;
}

/** The line shapes in the JSONL file. */
export type LedgerEvent =
  | { type: 'review'; review: Review }
  | { type: 'finding'; finding: Finding }
  | { type: 'check'; run: CheckRun }
  | { type: 'state'; findingId: string; state: FindingState; reason?: string; at: string };

export const PASS_TOTAL = 8.5;
export const PASS_DIMENSION_FLOOR = 1.5;
export const MAX_DIMENSION = 2;

/** Campaign quality gate (RECIPEFIX_CAMPAIGN_V1 section 5): total >= 8.5 and every dimension >= 1.5. */
export function totalOf(scores: Scores): number {
  return DIMENSIONS.reduce((sum, d) => sum + scores[d], 0);
}

export function passes(scores: Scores): boolean {
  return totalOf(scores) >= PASS_TOTAL - 1e-9 && DIMENSIONS.every((d) => scores[d] >= PASS_DIMENSION_FLOOR - 1e-9);
}

export function parseScores(raw: unknown): Scores {
  if (!raw || typeof raw !== 'object') throw new Error('scores must be an object with hook, story, craft, truth, brand');
  const out = {} as Scores;
  for (const d of DIMENSIONS) {
    const v = (raw as Record<string, unknown>)[d];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > MAX_DIMENSION) throw new Error(`score "${d}" must be a number from 0 to ${MAX_DIMENSION}`);
    out[d] = v;
  }
  return out;
}

export const SEVERITY_RANK: Record<Severity, number> = { blocker: 0, major: 1, minor: 2 };

export function oneOf<T extends string>(list: readonly T[], value: unknown, label: string): T {
  if (typeof value !== 'string' || !(list as readonly string[]).includes(value)) throw new Error(`${label} must be one of ${list.join(', ')} (got ${JSON.stringify(value)})`);
  return value as T;
}
