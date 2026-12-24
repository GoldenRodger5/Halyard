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
import { REPORT_WINDOWS_HOURS, scoreFamilies, METRIC_FAMILIES, type FamilyInput } from '@halyard/core';
import type { HandlerContext } from '../poller.js';

interface SnapshotRow {
  content_item_id: string;
  product_id: string;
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
    const { rows } = await ctx.pool.query<SnapshotRow>(
      `select ci.id as content_item_id, ci.product_id,
              m.impressions, m.reach, m.video_views, m.watch_time_seconds,
              m.saves, m.shares, m.follows, m.comments, m.link_clicks, m.profile_visits,
              a.sessions
         from post_metrics m
         join publications p on p.id = m.publication_id
         join content_items ci on ci.id = p.content_item_id
         left join lateral (
           /* Sessions attributed to THIS post's own UTM, as of the end of the
              window (plus a grace for the daily collection). A later row would
              describe a different age than the snapshot beside it. */
           select at.sessions
             from attribution at
            where at.content_item_id = ci.id
              and at.collected_at <= coalesce(p.published_at, ci.published_at)
                                     + make_interval(hours => $1::int + 12)
            order by at.collected_at desc
            limit 1
         ) a on true
        where m.window_hours = $1 and ci.status = 'published'`,
      [windowHours],
    );

    const byProduct = new Map<string, SnapshotRow[]>();
    for (const row of rows) {
      byProduct.set(row.product_id, [...(byProduct.get(row.product_id) ?? []), row]);
    }

    for (const [productId, productRows] of byProduct) {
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
