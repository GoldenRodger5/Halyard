/**
 * Performance, in three families that are never added together.
 *
 *   attention    did anyone see it?           impressions, reach, video views, watch time
 *   loyalty      did it earn something back?  saves, shares, follows from the post, comments
 *   acquisition  did it move someone toward the product?
 *                                              link clicks, profile visits, attributed sessions
 *
 * `performance.ts` blends reach, engagement and conversion into ONE number and
 * ranks every post by it. That number cannot say whether a post that scored 0.7
 * was seen by many people who did nothing or by few who saved it, and a strategy
 * built on it cannot tell the two apart either. They need opposite responses.
 *
 * So this module scores each family on its own metrics, within its own cohort,
 * and offers no function that combines them. A caller who wants to compare an
 * attention score with a loyalty score has to write that comparison themselves,
 * where a reviewer will see it.
 *
 * ## Missing is not zero
 *
 * A metric the provider did not return arrives here as `null`. It is excluded
 * from the cohort that ranks that metric and from the post's own family mean,
 * and `coverage` says how many posts each metric actually had. A zero in its
 * place would sit at the bottom of every percentile and drag every measured
 * post upward.
 *
 * ## What is deliberately not here
 *
 * Completion rate: nothing in `post_metrics` stores it, so it is not scored.
 * Likes: not one of the loyalty signals the strategy names, and the weakest
 * available. Revenue or signup attribution beyond `sessions`: the `attribution`
 * table has more columns, but sessions is the one measured against the post's
 * own UTM and the others are downstream of product behaviour, not of the post.
 */
import { LOW_CONFIDENCE_IMPRESSIONS, percentileRank } from './performance.js';

export const METRIC_FAMILIES = ['attention', 'loyalty', 'acquisition'] as const;
export type MetricFamily = (typeof METRIC_FAMILIES)[number];

/**
 * The family a creative-treatment decision is steered by.
 *
 * A belief is learned per family, so a reader has to say which one it wants; the
 * alternative is reading all three and letting whichever happens to sort first
 * win. `attention` is the placeholder because it is the only family every
 * transport reports. This is a product decision, not a technical one: if the
 * strategy is to be steered by saves or by clicks, change it here, in one place.
 */
export const CREATIVE_LEARNING_FAMILY: MetricFamily = 'attention';

/** Every metric a family score may read, spelled once. */
export const FAMILY_METRICS = {
  attention: ['impressions', 'reach', 'videoViews', 'watchTimeSeconds'],
  loyalty: ['saves', 'shares', 'follows', 'comments'],
  acquisition: ['linkClicks', 'profileVisits', 'sessions'],
} as const satisfies Record<MetricFamily, readonly string[]>;

export type FamilyMetric = (typeof FAMILY_METRICS)[MetricFamily][number];

/** Why one metric could not contribute to one post's family score. */
export type MissingReason = 'not_reported' | 'no_exposure_to_rate_against';

export type FamilyInputMetrics = Partial<Record<FamilyMetric, number | null>>;

export interface FamilyInput {
  contentItemId: string;
  /**
   * `null` or absent means the provider did not report it. `0` means it did,
   * and it was zero. The two never meet.
   */
  metrics: FamilyInputMetrics;
}

export interface FamilyScore {
  contentItemId: string;
  family: MetricFamily;
  /** Mean percentile of the metrics this post had, 0..1. Comparable within one family only. */
  score: number;
  measured: FamilyMetric[];
  missing: Partial<Record<FamilyMetric, MissingReason>>;
  /** Exposure unknown or under the same floor the blended score used. */
  lowConfidence: boolean;
}

export interface Coverage {
  /** Posts that had this metric. */
  measured: number;
  /** Posts in the cohort. */
  of: number;
}

export interface FamilyResult {
  family: MetricFamily;
  scores: FamilyScore[];
  /** Posts that had none of the family's metrics, and so were not scored. */
  excluded: string[];
  coverage: Record<string, Coverage>;
}

/**
 * What a rate is a rate OF. Impressions where the platform reports them, else
 * video views; never reach, which counts people rather than showings.
 */
export function exposureOf(metrics: FamilyInputMetrics): number | null {
  const impressions = metrics.impressions;
  if (typeof impressions === 'number') return impressions;
  const views = metrics.videoViews;
  if (typeof views === 'number') return views;
  return null;
}

/**
 * Attention is scored on the raw counts, because those ARE the exposure.
 * Loyalty and acquisition are scored as events per 1,000 exposures: a post that
 * reached ten times as many people should not outrank a better one on volume.
 * Where exposure is unknown or zero a rate is undefined, and the metric is
 * missing for that post rather than silently scored as a raw count beside rates.
 */
function valueFor(
  family: MetricFamily,
  metric: FamilyMetric,
  metrics: FamilyInputMetrics,
): { value: number } | { missing: MissingReason } {
  const raw = (metrics as Record<string, number | null | undefined>)[metric];
  if (typeof raw !== 'number') return { missing: 'not_reported' };
  if (family === 'attention') return { value: raw };
  const exposure = exposureOf(metrics);
  if (exposure === null || exposure <= 0) return { missing: 'no_exposure_to_rate_against' };
  return { value: (raw / exposure) * 1000 };
}

export function scoreFamily(family: MetricFamily, inputs: FamilyInput[]): FamilyResult {
  const metrics = FAMILY_METRICS[family] as readonly FamilyMetric[];

  // metric -> content item -> value, for the posts that have it.
  const populations = new Map<FamilyMetric, Map<string, number>>();
  const missing = new Map<string, Partial<Record<FamilyMetric, MissingReason>>>();
  for (const metric of metrics) populations.set(metric, new Map());
  for (const input of inputs) {
    const gaps: Partial<Record<FamilyMetric, MissingReason>> = {};
    for (const metric of metrics) {
      const result = valueFor(family, metric, input.metrics);
      if ('value' in result) populations.get(metric)!.set(input.contentItemId, result.value);
      else gaps[metric] = result.missing;
    }
    missing.set(input.contentItemId, gaps);
  }

  const coverage: Record<string, Coverage> = {};
  for (const metric of metrics) {
    coverage[metric] = { measured: populations.get(metric)!.size, of: inputs.length };
  }

  const scores: FamilyScore[] = [];
  const excluded: string[] = [];
  for (const input of inputs) {
    const percentiles: number[] = [];
    const measured: FamilyMetric[] = [];
    for (const metric of metrics) {
      const population = populations.get(metric)!;
      const value = population.get(input.contentItemId);
      if (value === undefined) continue;
      percentiles.push(percentileRank(value, [...population.values()]));
      measured.push(metric);
    }
    if (percentiles.length === 0) {
      excluded.push(input.contentItemId);
      continue;
    }
    const exposure = exposureOf(input.metrics);
    scores.push({
      contentItemId: input.contentItemId,
      family,
      score: Number((percentiles.reduce((a, b) => a + b, 0) / percentiles.length).toFixed(4)),
      measured,
      missing: missing.get(input.contentItemId) ?? {},
      lowConfidence: exposure === null || exposure < LOW_CONFIDENCE_IMPRESSIONS,
    });
  }

  return { family, scores, excluded, coverage };
}

/** Each family scored against its own cohort. The three results are kept apart. */
export function scoreFamilies(inputs: FamilyInput[]): Record<MetricFamily, FamilyResult> {
  return {
    attention: scoreFamily('attention', inputs),
    loyalty: scoreFamily('loyalty', inputs),
    acquisition: scoreFamily('acquisition', inputs),
  };
}

/**
 * How many posts had each metric, for a set of already-scored posts.
 * `learn` reports this beside every belief so a cohort mean over 3 of 25 posts
 * cannot read as a mean over 25.
 */
export function coverageOf(
  family: MetricFamily,
  rows: Array<{ measured: readonly string[] }>,
): Record<string, Coverage> {
  const out: Record<string, Coverage> = {};
  for (const metric of FAMILY_METRICS[family]) {
    out[metric] = {
      measured: rows.filter((r) => r.measured.includes(metric)).length,
      of: rows.length,
    };
  }
  return out;
}
