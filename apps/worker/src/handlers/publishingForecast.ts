/**
 * Writes the expected views of every post still waiting, after each sync. docs/POST_REVIEW_ROOM.md.
 *
 * A post that has left the queue keeps the forecast it had, so the comparison with its real views is
 * fair. The status is checked again inside the write for the same reason.
 */
import { publishing as P } from '@halyard/core';
import type { Db } from './publishingStore.js';

/** First count of each post taken after its first day, so every post is judged at the same age. */
export const FIRST_DAY_VIEWS = `
  select distinct on (p.id) p.id, p.brand, p.platform, p.account_id as "accountId", p.category, p.published_at as at, coalesce(m.views, m.impressions)::int as views
    from publishing_placements p join publishing_metrics m on m.placement_id = p.id
   where p.published_at is not null and coalesce(m.views, m.impressions) is not null
     and m.measured_at >= p.published_at + make_interval(hours => $1)
   order by p.id, m.measured_at`;

export async function writeForecasts(db: Db): Promise<number> {
  const { rows: measured } = await db.query<Omit<P.MeasuredPost, 'publishedAt'> & { at: Date }>(FIRST_DAY_VIEWS, [P.SETTLED_HOURS]);
  const earlier = measured.map(({ at, ...m }) => ({ ...m, publishedAt: at.toISOString() }));
  const { rows: waiting } = await db.query<{ id: string; platform: string; accountId: string; category: string | null }>(
    `select id, platform, account_id as "accountId", category from publishing_placements where status in ('waiting', 'scheduled')`);
  const rows = waiting.flatMap((w) => {
    const f = P.forecastViews(w, earlier);
    return f ? [{ id: w.id, low: f.low, high: f.high, basis: f.basis }] : [];
  });
  if (rows.length === 0) return 0;
  const { rowCount } = await db.query(
    `insert into publishing_forecasts as f (placement_id, low, high, basis, method)
     select p.id, x.low, x.high, x.basis, $2 from jsonb_to_recordset($1::jsonb) as x(id uuid, low int, high int, basis jsonb)
       join publishing_placements p on p.id = x.id and p.status in ('waiting', 'scheduled')
     on conflict (placement_id) do update set low = excluded.low, high = excluded.high, basis = excluded.basis, method = excluded.method, made_at = now()
      where (f.low, f.high, f.basis, f.method) is distinct from (excluded.low, excluded.high, excluded.basis, excluded.method)`,
    [JSON.stringify(rows), P.FORECAST_METHOD]);
  return rowCount ?? 0;
}
