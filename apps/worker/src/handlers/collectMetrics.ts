/**
 * Read one post's numbers at one window after publication, and say so honestly.
 *
 * Three things this handler used to get wrong, each of which looked like success:
 *
 * 1. It read every publication with the ACCOUNT'S OWN platform token. A post made
 *    through the unified provider has no such token, so `loadAccount` returned
 *    null and the handler logged a line and returned. Every unified post was
 *    never measured, and nothing recorded that it had not been.
 * 2. A window that could not be read left no trace. Now it leaves a
 *    `post_metric_unavailable` row with a reason.
 * 3. A retry wrote a second snapshot of the same age. Now (publication, window)
 *    is unique.
 *
 * A metric the provider did not return is stored as null with a reason, never 0.
 */
import {
  METRIC_COLUMNS,
  METRIC_WINDOWS_HOURS,
  PublishError,
  adapterForAccount,
  getAdapter,
  recordSnapshot,
  inObservationWindow,
  validInstant,
  type MetricSnapshot,
  type PlatformAdapter,
  type PlatformId,
  type ProviderCapabilities,
  type PublishAccount,
  type UnavailableReason,
} from '@halyard/core';
import { PermanentJobFailure } from '../poller.js';
import type { HandlerContext, JobHandler } from '../poller.js';
import { loadAccount } from './loadAccount.js';

interface PublicationRow {
  id: string;
  account_id: string;
  platform: PlatformId;
  platform_post_id: string | null;
  published_at: string | null;
  permalink: string | null;
  outcome: string | null;
  submission_id: string | null;
  provider_published_post_id: string | null;
  source_published_at: string | null;
  transport: 'direct' | 'unified';
  provider_account_id: string | null;
  handle: string;
}

/** The window a job is for. Legacy jobs carry none, so fall back to the nearest by age. */
export function windowFor(payloadWindow: unknown, publishedAt: Date | null, now = new Date()): number {
  const requested = Number(payloadWindow);
  if ((METRIC_WINDOWS_HOURS as readonly number[]).includes(requested)) return requested;
  const ageHours = publishedAt ? (now.getTime() - publishedAt.getTime()) / 3_600_000 : 0;
  return METRIC_WINDOWS_HOURS.reduce((best, w) =>
    Math.abs(w - ageHours) < Math.abs(best - ageHours) ? w : best,
  );
}

async function recordUnavailable(
  ctx: HandlerContext,
  publication: PublicationRow,
  windowHours: number,
  code: UnavailableReason,
  detail: string,
): Promise<void> {
  // Never replaces a real measurement: a window that was read is not unavailable.
  await ctx.pool.query(
    `insert into post_metric_unavailable (publication_id, window_hours, reason_code, detail, source)
     select $1, $2, $3, $4, $5
      where not exists (
        select 1 from post_metrics where publication_id = $1 and window_hours = $2
      )
     on conflict (publication_id, window_hours)
     do update set reason_code = excluded.reason_code, detail = excluded.detail,
                   source = excluded.source, recorded_at = now()`,
    [publication.id, windowHours, code, detail.slice(0, 1000), publication.transport],
  );
  ctx.log('metrics window recorded as unavailable', {
    publicationId: publication.id,
    platform: publication.platform,
    transport: publication.transport,
    windowHours,
    reason: code,
  });
}

export const collectMetricsHandler: JobHandler = async (job, ctx) => {
  /**
   * §155. A job without a publication id cannot become valid by retrying; the
   * uuid cast would otherwise fail with a message about the database.
   */
  const publicationId = String(job.payload.publicationId ?? '');
  if (!publicationId) {
    throw new PermanentJobFailure(
      'collect_metrics job has no publicationId. It is enqueued by `publish` after a real ' +
        'publication; a job without one cannot be made valid by retrying.',
      'a missing payload field is not transient',
    );
  }

  const { rows } = await ctx.pool.query<PublicationRow>(
    `select p.id, p.account_id, p.platform, p.platform_post_id, p.published_at, p.permalink,
            -- The typed column; a row written before it falls back to the legacy raw_response field.
            coalesce(p.outcome, p.raw_response->>'outcome') as outcome, p.submission_id,
            case when p.raw_response->'halyardPublishedPost'->>'providerAccountId' = sa.provider_account_id and p.raw_response->'halyardPublishedPost'->>'platform' = sa.platform then p.raw_response->'halyardPublishedPost'->>'id' else null end as provider_published_post_id,
            p.raw_response->'halyardPublishedPost'->>'publishedAt' as source_published_at,
            sa.transport, sa.provider_account_id, sa.handle
       from publications p
       join social_accounts sa on sa.id = p.account_id
      where p.id = $1`,
    [publicationId],
  );
  const publication = rows[0];
  if (!publication?.platform_post_id) {
    // A publication that never went live has nothing to measure, and recording an
    // "unavailable" window for it would claim a post existed. Said, not silent.
    ctx.log('metrics skipped: the publication has no platform post id', { publicationId });
    return;
  }
  if (publication.outcome === 'deleted' || publication.outcome === 'delete_unknown') {
    // A post an operator deleted (or tried to delete and could not confirm) has nothing reliable left
    // to measure; asking the platform for it only errors or measures a post that may be gone.
    ctx.log('metrics skipped: the post is recorded as deleted or its deletion is unconfirmed', { publicationId, outcome: publication.outcome });
    return;
  }

  const windowHours = windowFor(
    job.payload.windowHours,
    publication.published_at ? new Date(publication.published_at) : null,
  );
  const publicationDate = publication.published_at ? new Date(publication.published_at) : null;
  const publishedAt = publicationDate && Number.isFinite(publicationDate.getTime()) ? publicationDate.toISOString() : null;

  let adapter: PlatformAdapter;
  let account: PublishAccount;

  if (publication.transport === 'unified') {
    // The account has no platform token of its own — the provider holds it — so
    // the direct credential path below is the wrong one and would skip this post.
    const capabilities = (
      await ctx.pool.query<{ capabilities: ProviderCapabilities }>(
        `select capabilities from provider_capabilities where provider = 'blotato'`,
      )
    ).rows[0]?.capabilities;
    if (!capabilities) {
      await recordUnavailable(
        ctx,
        publication,
        windowHours,
        'provider_not_verified',
        'No unified-provider capability record exists, so the provider has never been verified and cannot be asked for analytics.',
      );
      return;
    }
    adapter = adapterForAccount(
      {
        platform: publication.platform,
        transport: 'unified',
        provider_account_id: publication.provider_account_id,
      },
      capabilities,
    );
    account = {
      id: publication.account_id,
      platform: publication.platform,
      handle: publication.handle,
      capabilityState: 'live',
      tokens: { accessToken: 'managed-by-unified-provider', scopes: [] },
      meta: { providerAccountId: publication.provider_account_id },
    };
  } else {
    const direct = await loadAccount(ctx, publication.account_id);
    if (!direct) {
      await recordUnavailable(
        ctx,
        publication,
        windowHours,
        'no_stored_credential',
        'The account has no stored credential, so the platform cannot be asked for this post.',
      );
      return;
    }
    adapter = getAdapter(publication.platform);
    account = direct;
  }

  const availability = adapter.metricsAvailability?.() ?? { available: true as const };
  if (!availability.available) {
    await recordUnavailable(ctx, publication, windowHours, availability.code, availability.reason);
    return;
  }

  const publicationTimeVerified = publication.transport !== 'unified' || Boolean(
    publication.provider_published_post_id && validInstant(publication.source_published_at) && publishedAt &&
    Date.parse(publication.source_published_at) === Date.parse(publishedAt),
  );
  let snapshot: MetricSnapshot;
  try {
    // Direct adapters use the public platform post ID. The unified adapter separately needs an
    // account-bound provider published-post ID, or resolves the exact account/permalink readback.
    // A submission receipt is never an analytics identity; unresolved identity is unavailable, not zero.
    const analyticsId = publication.platform_post_id;
    const observationTarget = publishedAt && publicationTimeVerified
      ? new Date(Date.parse(publishedAt) + windowHours * 3_600_000).toISOString() : undefined;
    snapshot = await adapter.collectMetrics({ platformPostId: analyticsId, observationTarget,
      permalink: publication.permalink,
      ...(publication.provider_published_post_id ? { providerPublishedPostId: publication.provider_published_post_id } : {}),
    }, account);
  } catch (err) {
    // The provider's answer, not a delay: retrying on a schedule will not change it.
    if (err instanceof PublishError && (err.kind === 'permanent' || err.kind === 'auth')) {
      await recordUnavailable(ctx, publication, windowHours, 'provider_refused', err.message);
      return;
    }
    throw err; // transient: the retry policy applies.
  }

  const { values, reasons } = recordSnapshot(snapshot);
  const retrievedAt = new Date().toISOString();
  // Direct adapters query the live platform now. Unified analytics are a cached source:
  // downloading them now must never relabel yesterday's provider snapshot as today's.
  const observedAt = snapshot.observedAt ?? (publication.transport === 'direct' ? retrievedAt : undefined);
  const comparable = Boolean(publicationTimeVerified && observedAt && publishedAt && inObservationWindow(publishedAt, windowHours, observedAt) && Date.parse(observedAt) <= Date.parse(retrievedAt) + 60_000);
  reasons._publication_time_provenance = publicationTimeVerified ? 'verified' : 'unverified';
  reasons._observation = !publicationTimeVerified ? 'unavailable' : observedAt && validInstant(observedAt) ? (comparable ? 'measured' : 'stale') : 'unavailable';
  reasons._observation_reason = !publicationTimeVerified ? 'publication_time_not_source_verified' : observedAt ? (comparable ? 'within_declared_window' : 'outside_comparable_observation_window') : 'source_observation_time_unknown';
  reasons._observed_at = observedAt ?? '';
  reasons._retrieved_at = retrievedAt;
  reasons._time_basis = publication.transport === 'direct' && !snapshot.observedAt ? 'direct_live_query' : 'provider_timestamp';
  const columns = Object.values(METRIC_COLUMNS);
  await ctx.pool.query(
    `insert into post_metrics (publication_id, window_hours, source, metric_reasons, raw, purge_after,
                               collected_at, ${columns.join(', ')})
     values ($1,$2,$3,$4,$5,$6,$7, ${columns.map((_, i) => `$${i + 8}`).join(', ')})
     on conflict (publication_id, window_hours) where window_hours is not null do update
       set collected_at = excluded.collected_at, metric_reasons = excluded.metric_reasons,
           raw = case when post_metrics.metric_reasons->>'_observation' is null
             then coalesce(excluded.raw, '{}'::jsonb) || jsonb_build_object('_halyardPreviousObservation', jsonb_build_object('collectedAt', post_metrics.collected_at, 'values', to_jsonb(post_metrics) - 'raw', 'raw', post_metrics.raw))
             else excluded.raw end,
           source = excluded.source, purge_after = excluded.purge_after,
           ${columns.map((column) => `${column} = excluded.${column}`).join(', ')}
       where coalesce(post_metrics.metric_reasons->>'_observation', 'unknown') <> 'measured'
         and excluded.metric_reasons->>'_observation' = 'measured'`,
    [
      publicationId,
      windowHours,
      publication.transport,
      reasons,
      snapshot.raw ?? null,
      snapshot.purgeAfter ?? null,
      observedAt && validInstant(observedAt) ? observedAt : retrievedAt,
      ...columns.map((c) => values[c]),
    ],
  );
  // A window that has now been read is no longer unavailable.
  if (comparable) await ctx.pool.query(
      'delete from post_metric_unavailable where publication_id = $1 and window_hours = $2',
      [publicationId, windowHours],
    );
  if (!comparable) ctx.log('source snapshot retained outside comparable scoring', { publicationId, windowHours, observedAt: observedAt ?? null, retrievedAt, state: reasons._observation });
};
