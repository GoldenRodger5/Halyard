/**
 * Writes the expected views of every post still waiting, after each sync. docs/POST_REVIEW_ROOM.md.
 *
 * A post that has left the queue keeps the forecast it had, so the comparison with its real views is
 * fair, and a considered guess (another `method`) is never overwritten. The status is checked again inside the write for the same reason.
 */
import { publishing as P } from '@halyard/core';
import type { Db } from './publishingStore.js';

/** First count of each post taken after its first day, so every post is judged at the same age. */
export const FIRST_DAY_VIEWS = `
  select distinct on (p.id) p.id, p.brand, p.platform, p.account_id as "accountId", p.category, md.duration_s::float as seconds, p.published_at as at, coalesce(m.views, m.impressions)::int as views
    from publishing_placements p join publishing_metrics m on m.placement_id = p.id left join publishing_media md on md.url = p.media_urls->>0
   where p.published_at is not null and coalesce(m.views, m.impressions) is not null
     and m.measured_at >= p.published_at + make_interval(hours => $1)
     and not (p.platform = 'instagram' and m.reach is null)  -- the public page reads low, so it never stands for a first day
   order by p.id, m.measured_at`;

export async function writeForecasts(db: Db): Promise<number> {
  const { rows: measured } = await db.query<Omit<P.MeasuredPost, 'publishedAt'> & { at: Date }>(FIRST_DAY_VIEWS, [P.SETTLED_HOURS]);
  const earlier = measured.map(({ at, ...m }) => ({ ...m, publishedAt: at.toISOString() }));
  const { rows: waiting } = await db.query<{ id: string; platform: string; accountId: string; category: string | null; seconds: number | null }>(
    `select p.id, p.platform, p.account_id as "accountId", p.category, md.duration_s::float as seconds
       from publishing_placements p left join publishing_media md on md.url = p.media_urls->>0 where p.status in ('waiting', 'scheduled')`);
  const at = P.iso(Date.now());
  const rows = waiting.flatMap((w) => {
    const f = P.forecastViews(w, earlier, at);
    return f ? [{ id: w.id, ...f }] : [];
  });
  if (rows.length === 0) return 0;
  const { rowCount } = await db.query(
    `insert into publishing_forecasts as f (placement_id, likely, low, high, basis, method)
     select p.id, x.likely, x.low, x.high, x.basis, $2 from jsonb_to_recordset($1::jsonb) as x(id uuid, likely int, low int, high int, basis jsonb)
       join publishing_placements p on p.id = x.id and p.status in ('waiting', 'scheduled')
     on conflict (placement_id) do update set likely = excluded.likely, low = excluded.low, high = excluded.high, basis = excluded.basis, made_at = now()
      where f.method = excluded.method and (f.likely, f.low, f.high, f.basis) is distinct from (excluded.likely, excluded.low, excluded.high, excluded.basis)`,
    [JSON.stringify(rows), P.FORECAST_METHOD]);
  return rowCount ?? 0;
}
