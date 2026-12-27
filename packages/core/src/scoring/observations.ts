/** Source-time measurements, shared by collection, scoring and review exports. */
export type MetricState = 'missing' | 'unavailable' | 'stale' | 'measured';

export interface MetricObservation {
  state: MetricState;
  value: number | null;
  /** When the provider observed the count, not when Halyard downloaded it. */
  observedAt: string | null;
  collectedAt: string | null;
  source: string;
  reason: string | null;
}

export const OBSERVATION_TOLERANCE_HOURS = 1;

/** Providers return numbers OR decimal strings. Empty, invalid and negative are absent. */
export function metricNumber(raw: unknown): number | undefined {
  if (typeof raw !== 'number' && (typeof raw !== 'string' || !/^\d+(?:\.\d+)?$/.test(raw.trim()))) return undefined;
  const value = typeof raw === 'number' ? raw : Number(raw.trim());
  return Number.isFinite(value) && value >= 0 ? value : undefined;
}

export function validInstant(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) || !Number.isFinite(Date.parse(value))) return false;
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return month! >= 1 && month! <= 12 && day! >= 1 && day! <= new Date(Date.UTC(year!, month!, 0)).getUTCDate();
}

export function inObservationWindow(publishedAt: string, windowHours: number, observedAt: string): boolean {
  if (!validInstant(publishedAt) || !validInstant(observedAt) || !Number.isFinite(windowHours) || windowHours <= 0) return false;
  const age = Date.parse(observedAt) - Date.parse(publishedAt);
  return age >= 0 && Math.abs(age - windowHours * 3_600_000) <= OBSERVATION_TOLERANCE_HOURS * 3_600_000;
}

export function observeMetric(input: {
  value?: unknown;
  source: string;
  publishedAt: string | null;
  windowHours: number;
  observedAt?: string | null;
  collectedAt?: string | null;
  unavailableReason?: string | null;
}): MetricObservation {
  const base = {
    value: null,
    observedAt: input.observedAt ?? null,
    collectedAt: input.collectedAt ?? null,
    source: input.source,
    reason: null,
  };
  if (input.unavailableReason) return { ...base, state: 'unavailable', reason: input.unavailableReason };
  const value = metricNumber(input.value);
  if (value === undefined) return { ...base, state: 'missing', reason: 'not_returned_by_source' };
  if (!input.observedAt || !validInstant(input.observedAt)) {
    return { ...base, state: 'unavailable', reason: 'source_observation_time_unknown' };
  }
  if (!input.collectedAt || !validInstant(input.collectedAt)) return { ...base, state: 'unavailable', reason: 'collection_time_unknown' };
  if (!input.publishedAt || !inObservationWindow(input.publishedAt, input.windowHours, input.observedAt)) {
    return { ...base, state: 'stale', reason: 'outside_comparable_observation_window' };
  }
  if (input.collectedAt && (!validInstant(input.collectedAt) || Date.parse(input.observedAt) > Date.parse(input.collectedAt) + 60_000)) {
    return { ...base, state: 'stale', reason: 'source_timestamp_after_collection' };
  }
  return { ...base, state: 'measured', value };
}

/** A fresh zero stays zero. An incomplete total does not imply missing rows were zero. */
export function summarizeObservations(observations: MetricObservation[]): {
  value: number | null;
  measured: number;
  total: number;
  coverage: Record<MetricState, number>;
} {
  const coverage: Record<MetricState, number> = { missing: 0, unavailable: 0, stale: 0, measured: 0 };
  let sum = 0;
  for (const observation of observations) {
    coverage[observation.state] += 1;
    if (observation.state === 'measured' && observation.value !== null) sum += observation.value;
  }
  return { value: coverage.measured ? sum : null, measured: coverage.measured, total: observations.length, coverage };
}
