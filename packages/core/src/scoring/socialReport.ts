/** Versioned, read-only exchange for Halyard and portfolio reports. Never publication authority. */
import { observeMetric, summarizeObservations, validInstant, type MetricObservation } from './observations.js';

export const SOCIAL_REPORT_SCHEMA = 'halyard-social-report/1' as const;
export const PUBLICATION_STATES = ['planned', 'approved', 'scheduled', 'published', 'failed', 'unverified'] as const;
export type ReportPublicationState = (typeof PUBLICATION_STATES)[number];
export const REPORT_METRICS = {
  reach: ['impressions', 'reach', 'videoViews', 'watchTimeSeconds'],
  engagement: ['likes', 'comments', 'shares', 'saves', 'follows'],
  acquisition: ['linkClicks', 'profileVisits', 'sessions', 'signups'],
  activation: ['activatedUsers'],
  retention: ['returningUsers'],
} as const;
export type ReportMetric = (typeof REPORT_METRICS)[keyof typeof REPORT_METRICS][number];

export interface SocialPublicationEvidence {
  publicationId: string;
  brand: string;
  /** Verified local Halyard UUID, never an external provider correlation label. */
  localContentItemId: string | null;
  externalCorrelationKey: string | null;
  placementId: string | null;
  experimentId: string | null;
  platform: string;
  /** Intended content format. Provider-native verification stays independent. */
  format: string;
  providerNativeFormat?: string | null;
  creative?: { creativeId: string; sourceCommit: string | null; mediaSha256: string[]; styleClass: string; hookClass: string; abTestId: string | null; variant: string | null; changedVariable: string | null; roughProofApproved: boolean; finalExactBytesApproved: boolean };
  /** Opaque local registry identity; never guessed from a similar display name. */
  accountScope: string;
  state: ReportPublicationState;
  platformPostId: string | null;
  permalink: string | null;
  publishedAt: string | null;
  scheduledAt: string | null;
  provenance: { source: string; sourceRef: string; collectedAt: string; verified: boolean; submissionId?: string | null; providerPublishedPostId?: string | null };
  metrics: Partial<Record<ReportMetric, MetricObservation>>;
  metricHistory?: Partial<Record<ReportMetric, MetricObservation[]>>;
}

export interface SocialReportInput {
  brand: string;
  /** Exact implementation source, or null for an explicitly unpinned working-tree view. */
  sourceCommit: string | null;
  collectedAt: string;
  windowHours: number;
  publications: SocialPublicationEvidence[];
  integrationGaps: string[];
}

/**
 * A second readback of one post is not a second publication. Conflicting brand/content
 * identities are quarantined, not resolved by ordering or by matching copy.
 */
export function reconcileSocialPublications(brand: string, evidence: SocialPublicationEvidence[], windowHours = 72): {
  publications: SocialPublicationEvidence[];
  duplicates: number;
  issues: string[];
} {
  const identities = new Map<string, SocialPublicationEvidence[]>();
  const issues: string[] = [];
  let duplicates = 0;
  for (const publication of evidence) {
    if (publication.brand !== brand) { issues.push(`foreign_brand:${publication.publicationId}`); continue; }
    if (!PUBLICATION_STATES.includes(publication.state)) { issues.push(`unknown_state:${publication.publicationId}`); continue; }
    if (!publication.publicationId || !publication.provenance.source || !publication.provenance.sourceRef || !validInstant(publication.provenance.collectedAt)) { issues.push(`invalid_evidence_identity_or_time:${publication.publicationId}`); continue; }
    if (publication.localContentItemId !== null && !/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(publication.localContentItemId)) { issues.push(`invalid_local_content_uuid:${publication.publicationId}`); continue; }
    const group = identities.get(publication.publicationId) ?? [];
    group.push(publication);
    identities.set(publication.publicationId, group);
  }
  const proven = (p: SocialPublicationEvidence) => p.provenance.verified && p.state === 'published' && p.platformPostId && p.accountScope && p.permalink && validInstant(p.publishedAt) && Date.parse(p.publishedAt) <= Date.parse(p.provenance.collectedAt) + 60_000;
  const groups = new Map<string, SocialPublicationEvidence[]>();
  for (const rows of identities.values()) {
    const proof = [...rows].sort((a, b) => Date.parse(b.provenance.collectedAt) - Date.parse(a.provenance.collectedAt)).find(proven);
    const latest = proof ?? rows.at(-1)!;
    const key = proof ? `${proof.platform}|${proof.accountScope}|${proof.platformPostId}` : `local|${latest.publicationId}`;
    groups.set(key, [...(groups.get(key) ?? []), ...rows]);
  }
  const publications = [...groups.values()].map((rows) => {
    duplicates += rows.length - 1;
    const ordered = [...rows].sort((a, b) => Date.parse(b.provenance.collectedAt) - Date.parse(a.provenance.collectedAt));
    const publication = ordered.find(proven) ?? ordered[0]!;
    const conflicting = (['localContentItemId', 'externalCorrelationKey', 'placementId', 'experimentId', 'platform', 'accountScope', 'format'] as const).some((field) => new Set(rows.map((p) => p[field]).filter(Boolean)).size > 1)
      || new Set(rows.filter(proven).map((p) => `${p.platform}|${p.accountScope}|${p.platformPostId}|${Date.parse(p.publishedAt!)}`)).size > 1;
    if (conflicting || (publication.state === 'published' && !proven(publication))) {
      issues.push(`${conflicting ? 'conflicting_publication_identity' : 'unverified_publication'}:${publication.publicationId}`);
      return { ...publication, state: 'unverified' as const, metrics: {}, metricHistory: {} };
    }
    if (publication.state !== 'published') return { ...publication, metrics: {}, metricHistory: {} };
    const metrics: Partial<Record<ReportMetric, MetricObservation>> = {};
    const metricHistory: Partial<Record<ReportMetric, MetricObservation[]>> = {};
    for (const metric of Object.values(REPORT_METRICS).flat()) {
      const candidates = rows.flatMap((p) => [...(p.metricHistory?.[metric] ?? []), ...(p.metrics[metric] ? [p.metrics[metric]!] : [])].map((o) => ({ ...o, collectedAt: o.collectedAt ?? p.provenance.collectedAt })));
      metricHistory[metric] = candidates;
      const normalized = candidates.map((candidate) => candidate.state === 'measured'
        ? observeMetric({ ...candidate, publishedAt: publication.publishedAt, windowHours }) : { ...candidate, value: null });
      const target = Date.parse(publication.publishedAt!) + windowHours * 3_600_000;
      normalized.sort((a, b) => (a.state === 'measured' ? 0 : 1) - (b.state === 'measured' ? 0 : 1)
        || (validInstant(a.observedAt) ? Math.abs(Date.parse(a.observedAt) - target) : Infinity) - (validInstant(b.observedAt) ? Math.abs(Date.parse(b.observedAt) - target) : Infinity));
      if (normalized[0]) metrics[metric] = normalized[0];
    }
    return { ...publication, providerNativeFormat: rows.find((p) => p.providerNativeFormat)?.providerNativeFormat ?? null, placementId: rows.find((p) => p.placementId)?.placementId ?? null, experimentId: rows.find((p) => p.experimentId)?.experimentId ?? null, metrics, metricHistory };
  });
  return { publications, duplicates, issues };
}

export function buildSocialReport(input: SocialReportInput) {
  if (!input.brand.trim() || ![1, 6, 24, 72, 168].includes(input.windowHours)) throw new Error('A brand and declared observation window are required');
  if (!validInstant(input.collectedAt)) throw new Error('Report collection time needs an explicit timezone');
  if (input.publications.some((p) => validInstant(p.provenance.collectedAt) && Date.parse(p.provenance.collectedAt) > Date.parse(input.collectedAt) + 60_000)) throw new Error('A report cannot contain evidence collected in its future');
  if (input.publications.some((p) => [...Object.values(p.metrics), ...Object.values(p.metricHistory ?? {}).flat()].some((o) => o && validInstant(o.collectedAt) && Date.parse(o.collectedAt) > Date.parse(input.collectedAt) + 60_000))) throw new Error('Metric evidence cannot be collected after its report');
  if (input.sourceCommit !== null && !/^[a-f0-9]{40}$/.test(input.sourceCommit)) throw new Error('sourceCommit must be an exact commit or null');
  const reconciled = reconcileSocialPublications(input.brand, input.publications, input.windowHours);
  const contentUses = new Map<string, number>();
  for (const p of reconciled.publications.filter((p) => p.state === 'published' && p.localContentItemId)) contentUses.set(p.localContentItemId!, (contentUses.get(p.localContentItemId!) ?? 0) + 1);
  for (const publication of reconciled.publications) {
    publication.metrics = Object.fromEntries(Object.entries(publication.metrics).map(([metric, observation]) => {
      if (!observation) return [metric, observation];
      const sharedAttribution = ['sessions', 'signups', 'activatedUsers', 'returningUsers'].includes(metric) && (contentUses.get(publication.localContentItemId ?? '') ?? 0) > 1;
      if (['sessions', 'signups', 'activatedUsers', 'returningUsers'].includes(metric) && !publication.localContentItemId) return [metric, { ...observation, state: 'unavailable', value: null, reason: 'verified_local_content_join_unavailable' }];
      if (sharedAttribution) return [metric, { ...observation, state: 'unavailable', value: null, reason: 'content_attribution_cannot_be_split_between_publications' }];
      if (observation.state !== 'measured') return [metric, { ...observation, value: null }];
      return [metric, observeMetric({ ...observation, publishedAt: publication.publishedAt, windowHours: input.windowHours })];
    }));
  }
  const counts = Object.fromEntries(PUBLICATION_STATES.map((state) => [state, reconciled.publications.filter((p) => p.state === state).length]));
  const cohorts = new Map<string, SocialPublicationEvidence[]>();
  for (const publication of reconciled.publications.filter((p) => p.state === 'published')) {
    const key = `${publication.platform}|${publication.providerNativeFormat ?? `unverified:${publication.format}`}`;
    cohorts.set(key, [...(cohorts.get(key) ?? []), publication]);
  }
  const missing = (source: string): MetricObservation => ({ state: 'missing', value: null, observedAt: null, collectedAt: null, source, reason: 'no_snapshot_for_window' });
  return {
    schema: SOCIAL_REPORT_SCHEMA,
    brand: input.brand,
    sourceCommit: input.sourceCommit,
    collectedAt: input.collectedAt,
    observationWindow: { hours: input.windowHours, toleranceHours: 1, basis: 'actual_publication_time' },
    operations: { states: counts, duplicateReadbacksRemoved: reconciled.duplicates, note: 'Scheduled placements are operations, not reach, acquisition or product use.' },
    cohorts: [...cohorts.entries()].map(([key, publications]) => ({
      platform: key.split('|')[0]!,
      format: key.split('|')[1]!,
      publications: publications.length,
      families: Object.fromEntries(Object.entries(REPORT_METRICS).map(([family, metrics]) => [family,
        Object.fromEntries(metrics.map((metric) => [metric, summarizeObservations(publications.map((p) => p.metrics[metric] ?? missing(p.provenance.source)))])),
      ])),
    })),
    publications: reconciled.publications,
    integrationGaps: [...new Set([...input.integrationGaps, ...reconciled.issues])],
    interpretation: 'Descriptive observations only. Compare the same brand, platform, format and age. No global views rank, universal success cutoff, or causal activation claim.',
  };
}

export type SocialReport = ReturnType<typeof buildSocialReport>;

export function socialReportMarkdown(report: SocialReport): string {
  const lines = [`# ${report.brand}: social experiment observations`, '', `Source: ${report.sourceCommit ?? 'UNPINNED'} · Collected: ${report.collectedAt} · Window: ${report.observationWindow.hours}h ±1h`, '', report.interpretation, '', '## Operations', '', report.operations.note, '', ...Object.entries(report.operations.states).map(([state, count]) => `- ${state}: ${count}`), ''];
  for (const cohort of report.cohorts) {
    lines.push(`## ${cohort.platform} / ${cohort.format}`, '', '| Family | Metric | Measured sum | Coverage | Missing | Unavailable | Stale |', '|---|---|---:|---:|---:|---:|---:|');
    for (const [family, metrics] of Object.entries(cohort.families)) for (const [metric, summary] of Object.entries(metrics)) {
      lines.push(`| ${family} | ${metric} | ${summary.value ?? '—'} | ${summary.measured}/${summary.total} | ${summary.coverage.missing} | ${summary.coverage.unavailable} | ${summary.coverage.stale} |`);
    }
    lines.push('');
  }
  lines.push('## Integration gaps / holds', '', ...(report.integrationGaps.length ? report.integrationGaps.map((gap) => `- ${gap}`) : ['- No gaps supplied; this is not a claim of verified integration.']));
  return lines.join('\n') + '\n';
}
