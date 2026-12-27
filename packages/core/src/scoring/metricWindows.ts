/**
 * When a post is measured, what a measurement is, and how an absence is said.
 *
 * ## Windows
 *
 * A post's numbers move for days, so a snapshot without an age is not a
 * comparable observation: 40 saves at one hour and 40 saves at a week are not
 * the same post. Every snapshot is therefore keyed by (publication, window), and
 * only the REPORT windows feed scoring and learning, so a post is always compared
 * with other posts of the same age.
 *
 * The 1h and 6h snapshots are early-signal only and are kept, because they are
 * what an operator watching a launch wants to see.
 *
 * ## Absence
 *
 * `MetricSnapshot` leaves a field `undefined` when the provider did not return
 * it. That becomes `null` plus a reason, never `0`. And a whole window that
 * could not be read is recorded as unavailable with a reason, never skipped.
 */
import type { MetricSnapshot } from '../adapters/types.js';
import { metricNumber } from './observations.js';

/** Every poll, in hours after publication. */
export const METRIC_WINDOWS_HOURS = [1, 6, 24, 72, 168] as const;
/** The windows that score and learn. 168 is "7 days". */
export const REPORT_WINDOWS_HOURS = [24, 72, 168] as const;
/**
 * The one window learning compares posts at. 72 hours: long enough that a
 * short-form post has done most of its distributing, short enough that a lesson
 * arrives while it can still change the next plan. An operator may change it;
 * what may not change is that every post in a cohort is read at the same age.
 */
export const LEARNING_WINDOW_HOURS = 72;

export function metricsDedupeKey(publicationId: string, windowHours: number): string {
  return `metrics:${publicationId}:${windowHours}h`;
}

/** Why a window could not be read. Stored in `post_metric_unavailable.reason_code`. */
export type UnavailableReason =
  | 'no_stored_credential'
  | 'provider_not_verified'
  | 'provider_no_analytics'
  | 'provider_refused'
  /** A reconciled post whose measurement window ended before anyone recorded the post as published. */
  | 'window_passed_before_reconcile';

export interface PlannedMetricWindows {
  /** Windows still ahead: enqueue a `collect_metrics` job at `runAfter` with this dedupe key. */
  due: Array<{ windowHours: number; runAfter: Date; dedupeKey: string }>;
  /** Windows already over: record them unavailable (never zero) with `window_passed_before_reconcile`. */
  passed: number[];
}

/**
 * Plan every window for a post, anchored to the time it ACTUALLY went live. Used when a post is
 * recorded after the fact (an operator reconciliation): a window whose end is already past
 * cannot be measured at its age and is said so, rather than polled late and filed under an age
 * it does not have. The dedupe keys are the same ones the publish path uses.
 */
export function planMetricWindows(publicationId: string, verifiedPublishedAt: Date, now: Date): PlannedMetricWindows {
  const plan: PlannedMetricWindows = { due: [], passed: [] };
  for (const windowHours of METRIC_WINDOWS_HOURS) {
    const runAfter = new Date(verifiedPublishedAt.getTime() + windowHours * 3_600_000);
    if (runAfter.getTime() <= now.getTime()) plan.passed.push(windowHours);
    else plan.due.push({ windowHours, runAfter, dedupeKey: metricsDedupeKey(publicationId, windowHours) });
  }
  return plan;
}

/** Snapshot field -> `post_metrics` column. The only place the mapping is written. */
export const METRIC_COLUMNS = {
  impressions: 'impressions',
  reach: 'reach',
  likes: 'likes',
  comments: 'comments',
  shares: 'shares',
  saves: 'saves',
  videoViews: 'video_views',
  watchTimeSeconds: 'watch_time_seconds',
  profileVisits: 'profile_visits',
  linkClicks: 'link_clicks',
  follows: 'follows',
} as const satisfies Record<string, string>;

export type SnapshotMetric = keyof typeof METRIC_COLUMNS;

export interface SnapshotRecord {
  /** Column -> value; `null` where the provider returned nothing. */
  values: Record<(typeof METRIC_COLUMNS)[SnapshotMetric], number | null>;
  /** Column -> why it is null. */
  reasons: Record<string, string>;
}

export function recordSnapshot(snapshot: MetricSnapshot): SnapshotRecord {
  const values = {} as SnapshotRecord['values'];
  const reasons: Record<string, string> = {};
  for (const [metric, column] of Object.entries(METRIC_COLUMNS) as Array<
    [SnapshotMetric, (typeof METRIC_COLUMNS)[SnapshotMetric]]
  >) {
    const value = metricNumber(snapshot[metric]);
    if (value !== undefined) {
      values[column] = value;
    } else {
      values[column] = null;
      reasons[column] = 'not_returned_by_provider';
    }
  }
  return { values, reasons };
}
