/**
 * What each content category has actually converted at, for idea scoring.
 *
 * Reads the ACQUISITION family score at the one learning window (`LEARNING_WINDOW_HOURS`): how well a
 * category's posts turned attention into clicks and follows, as a percentile against posts of the
 * same product and age. A low-confidence score (computed on unmeasured exposure) is excluded.
 *
 * This used to average `performance_scores.conversion_score`, the legacy blended table the scoring job
 * still writes. It stays in the schema; nothing here reads it. A category with no measurement is
 * ABSENT from the map (the scorer's own neutral applies), never zero.
 */
import { LEARNING_WINDOW_HOURS } from '@halyard/core';
import type pg from 'pg';

export async function historicalConversionByCategory(pool: Pick<pg.Pool, 'query'>, productId: string): Promise<Map<string, number>> {
  const { rows } = await pool.query<{ category: string; mean: string }>(
    `select ci.category, avg(pf.score) as mean
       from performance_family_scores pf
       join content_items ci on ci.id = pf.content_item_id
      where pf.product_id = $1 and pf.family = 'acquisition' and pf.window_hours = $2
        and pf.low_confidence is not true
      group by ci.category`,
    [productId, LEARNING_WINDOW_HOURS],
  );
  return new Map(rows.map((r) => [r.category, Number(r.mean)]));
}
