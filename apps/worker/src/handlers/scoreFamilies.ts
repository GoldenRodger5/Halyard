/**
 * Score every measured post in three families, per product and per window.
 *
 * Each family is its own cohort: attention percentiles rank posts by exposure,
 * loyalty by saves, shares, follows and comments per 1,000 exposures, acquisition
 * by clicks, profile visits and attributed sessions per 1,000 exposures. Nothing
 * here, or downstream of it, combines the three into one number.
 *
 * Cohorts are per PRODUCT. A percentile is a statement about "compared with the
 * others", and others from a different brand are not a fair comparison and are
 * not this brand's evidence.
 *
 * A post is scored only from a snapshot that was actually collected (a
 * `post_metrics` row for that window). A window recorded as unavailable has no
 * such row, so the post is simply not in that window's cohort: absent, not zero.
 */
import { REPORT_WINDOWS_HOURS, scoreFamilies, METRIC_FAMILIES, validInstant, type FamilyInput } from '@halyard/core';
import type { HandlerContext } from '../poller.js';

interface SnapshotRow {
  content_item_id: string;
  product_id: string;
  platform: string;
  format: string;
  transport: string;
  published_at: Date | string;
  source_published_at: string | null;
  impressions: number | null;
  reach: number | null;
  video_views: number | null;
  watch_time_seconds: number | null;
  saves: number | null;
  shares: number | null;
  follows: number | null;
  comments: number | null;
  link_clicks: number | null;
  profile_visits: number | null;
  sessions: number | null;
}

export async function scoreFamilyPerformance(
  ctx: Pick<HandlerContext, 'pool' | 'log'>,
): Promise<{ scored: number }> {
  let scored = 0;

  for (const windowHours of REPORT_WINDOWS_HOURS) {
    const { rows: candidates } = await ctx.pool.query<SnapshotRow>(
      `select ci.id as content_item_id, ci.product_id, p.platform, ci.format, sa.transport, p.published_at,
              p.raw_response->'halyardPublishedPost'->>'publishedAt' as source_published_at,
              m.impressions, m.reach, m.video_views, m.watch_time_seconds,
              m.saves, m.shares, m.follows, m.comments, m.link_clicks, m.profile_visits,
              null::integer as sessions
         from post_metrics m
         join publications p on p.id = m.publication_id
         join content_items ci on ci.id = p.content_item_id
         join social_accounts sa on sa.id = p.account_id and sa.product_id = ci.product_id
        where m.window_hours = $1 and ci.status = 'published'
          and p.outcome = 'published' and p.platform_post_id is not null
          and m.metric_reasons->>'_observation' = 'measured'
          and p.published_at is not null
          and abs(extract(epoch from (m.collected_at - p.published_at)) / 3600 - $1) <= 1
          and m.collected_at <= now() + interval '1 minute'
          and (m.purge_after is null or m.purge_after >= now())
          and (sa.transport = 'direct' or (sa.transport = 'unified'
               and p.raw_response->'halyardPublishedPost'->>'id' is not null
               and p.raw_response->'halyardPublishedPost'->>'providerAccountId' = sa.provider_account_id
               and p.raw_response->'halyardPublishedPost'->>'platform' = sa.platform))
          /* Content-level destination cohorts cannot be silently split across
             publications; legacy attribution has no source/window provenance. */
          and (select count(*) from publications duplicate where duplicate.content_item_id = ci.id and duplicate.outcome = 'published') = 1`,
      [windowHours],
    );

    // Validate source time without casting untrusted JSON in SQL. The source
    // must name the same publication instant, not merely contain a date string.
    const rows = candidates.filter((row) => row.transport === 'direct' ||
      (validInstant(row.source_published_at) && Date.parse(row.source_published_at) === new Date(row.published_at).getTime()));

    // Derived scores whose source/window has become untrusted must not survive
    // merely because the new cohort excludes them. Raw evidence is preserved.
    await ctx.pool.query(
      `delete from performance_family_scores where window_hours = $1
        and not (content_item_id = any($2::uuid[]))`,
      [windowHours, rows.map((row) => row.content_item_id)],
    );

    const byProduct = new Map<string, SnapshotRow[]>();
    for (const row of rows) {
      const cohort = `${row.product_id}|${row.platform}|${row.format}`;
      byProduct.set(cohort, [...(byProduct.get(cohort) ?? []), row]);
    }

    for (const productRows of byProduct.values()) {
      const productId = productRows[0]!.product_id;
      const inputs: FamilyInput[] = productRows.map((r) => ({
        contentItemId: r.content_item_id,
        metrics: {
          impressions: r.impressions,
          reach: r.reach,
          videoViews: r.video_views,
          watchTimeSeconds: r.watch_time_seconds,
          saves: r.saves,
          shares: r.shares,
          follows: r.follows,
          comments: r.comments,
          linkClicks: r.link_clicks,
          profileVisits: r.profile_visits,
          sessions: r.sessions,
        },
      }));

      const results = scoreFamilies(inputs);
      for (const family of METRIC_FAMILIES) {
        const result = results[family];
        if (result.excluded.length > 0) {
          await ctx.pool.query(`delete from performance_family_scores where window_hours = $1 and family = $2 and content_item_id = any($3::uuid[])`, [windowHours, family, result.excluded]);
          ctx.log('family scoring excluded posts with none of the family metrics', {
            productId,
            family,
            windowHours,
            excluded: result.excluded.length,
            scored: result.scores.length,
          });
        }
        for (const s of result.scores) {
          await ctx.pool.query(
            `insert into performance_family_scores
               (content_item_id, family, window_hours, product_id, score,
                metrics_measured, metrics_missing, low_confidence, computed_at)
             values ($1,$2,$3,$4,$5,$6,$7,$8,now())
             on conflict (content_item_id, family, window_hours) do update
               set product_id = excluded.product_id,
                   score = excluded.score,
                   metrics_measured = excluded.metrics_measured,
                   metrics_missing = excluded.metrics_missing,
                   low_confidence = excluded.low_confidence,
                   computed_at = now()`,
            [
              s.contentItemId,
              family,
              windowHours,
              productId,
              s.score,
              s.measured,
              s.missing,
              s.lowConfidence,
            ],
          );
          scored += 1;
        }
      }
    }
  }
  return { scored };
}
