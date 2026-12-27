/** Existing publications/metrics read model. No collection, scheduling or writes. */
import 'server-only';
import { buildSocialReport, observeMetric, type SocialPublicationEvidence, type ReportMetric, type ReportPublicationState } from '@halyard/core';
import { query } from './db';

const COLUMNS: Partial<Record<ReportMetric, string>> = { impressions: 'impressions', reach: 'reach', videoViews: 'video_views', watchTimeSeconds: 'watch_time_seconds', likes: 'likes', comments: 'comments', shares: 'shares', saves: 'saves', follows: 'follows', linkClicks: 'link_clicks', profileVisits: 'profile_visits' };
const iso = (v: unknown): string | null => v instanceof Date ? v.toISOString() : typeof v === 'string' ? v : null;

export async function getSocialObservationReport(brand: string, windowHours: number) {
  const publications = await query<Record<string, unknown>>(
    `select ci.id as content_item_id, ci.experiment_id, ci.format, ci.status,
       p.id, p.platform_post_id, p.permalink, p.published_at, p.outcome, p.raw_response,
       p.submission_id, ci.scheduled_at, ci.platform, sa.id as account_scope, sa.provider_account_id, sa.transport
     from content_items ci
     join social_accounts sa on sa.id = ci.account_id and sa.product_id = ci.product_id
     left join publications p on p.content_item_id = ci.id and p.account_id = sa.id
     where ci.product_id = $1 order by ci.created_at desc limit 2000`, [brand]);
  const snapshots = await query<Record<string, unknown>>(
    `select m.* from post_metrics m join publications p on p.id = m.publication_id
     join content_items ci on ci.id = p.content_item_id
     join social_accounts sa on sa.id = p.account_id and sa.product_id = ci.product_id
     where ci.product_id = $1 and m.window_hours = $2`, [brand, windowHours]);
  const unavailable = await query<{ publication_id: string; detail: string }>(
    `select u.publication_id, u.detail from post_metric_unavailable u
     join publications p on p.id = u.publication_id join content_items ci on ci.id = p.content_item_id
     where ci.product_id = $1 and u.window_hours = $2`, [brand, windowHours]);
  const collectedAt = new Date().toISOString();
  const evidence: SocialPublicationEvidence[] = publications.map((row) => {
    const raw = (row.raw_response ?? {}) as { halyardPublishedPost?: { publishedAt?: string; providerAccountId?: string; platform?: string }; placementId?: string };
    const sourceBound = row.transport !== 'unified' || (raw.halyardPublishedPost?.providerAccountId === row.provider_account_id && raw.halyardPublishedPost?.platform === row.platform);
    const publishedAt = row.transport === 'unified' ? sourceBound ? raw.halyardPublishedPost?.publishedAt ?? null : null : iso(row.published_at);
    const state: ReportPublicationState = row.outcome === 'published' ? 'published' : row.outcome === 'failed' || row.status === 'failed' ? 'failed' : row.scheduled_at ? 'scheduled' : row.status === 'approved' ? 'approved' : ['draft', 'pending_approval'].includes(String(row.status)) ? 'planned' : 'unverified';
    const snapshot = snapshots.find((m) => m.publication_id === row.id);
    const reasons = (snapshot?.metric_reasons ?? {}) as Record<string, string>;
    const gap = unavailable.find((u) => u.publication_id === row.id);
    const metrics: Partial<Record<ReportMetric, ReturnType<typeof observeMetric>>> = Object.fromEntries(Object.entries(COLUMNS).map(([metric, column]) => [metric,
      observeMetric({ value: snapshot?.[column], source: String(row.transport), publishedAt, windowHours,
        observedAt: iso(snapshot?.collected_at), collectedAt: reasons._retrieved_at ?? collectedAt,
        unavailableReason: gap?.detail ?? (snapshot && reasons._observation !== 'measured' ? reasons._observation === 'stale' ? null : 'legacy_or_unknown_observation_provenance' : null) }),
    ]));
    for (const metric of ['sessions', 'signups', 'activatedUsers', 'returningUsers']) metrics[metric as ReportMetric] = observeMetric({ source: 'destination', publishedAt, windowHours, unavailableReason: 'source_verified_destination_cohort_and_window_join_unavailable' });
    return { publicationId: String(row.id ?? `planned:${row.content_item_id}`), brand, localContentItemId: String(row.content_item_id), externalCorrelationKey: null, placementId: raw.placementId ?? null, experimentId: row.experiment_id ? String(row.experiment_id) : null,
      platform: String(row.platform), format: String(row.format), accountScope: String(row.account_scope), state,
      platformPostId: row.platform_post_id ? String(row.platform_post_id) : null, permalink: row.permalink ? String(row.permalink) : null,
      publishedAt, scheduledAt: iso(row.scheduled_at), providerNativeFormat: null, provenance: { source: 'halyard_existing_database', sourceRef: `publications:${row.id ?? 'none'}`, collectedAt, verified: Boolean(publishedAt && row.platform_post_id && row.permalink), submissionId: row.submission_id ? String(row.submission_id) : null, providerPublishedPostId: ((row.raw_response ?? {}) as { halyardPublishedPost?: { id?: string } }).halyardPublishedPost?.id ?? null }, metrics };
  });
  return buildSocialReport({ brand, sourceCommit: process.env.HALYARD_SOURCE_COMMIT ?? null, collectedAt, windowHours, publications: evidence,
    integrationGaps: ['Intended content format is not a provider-native format readback; unverified-format cohorts are labeled and must not be treated as verified photo-mode publications.', 'Destination acquisition, activation and retention need a source-linked product cohort export and exact content/placement/window join. Legacy attribution rows do not prove this.', 'Legacy publication ages or metric rows without source provenance are held until read-only reconciliation/backfill is reviewed.', 'Local database coverage may exclude posts scheduled outside Halyard; connector readbacks must be reconciled before declaring a complete campaign.'] });
}
