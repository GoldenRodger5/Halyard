/** Builds the read-only publishing feed. Contract: docs/PUBLISHING_FEED.md. */
import { createHash } from 'node:crypto';
import type pg from 'pg';
import { publishing as P } from '@halyard/core';

type Db = Pick<pg.Pool, 'query'>;
export interface FeedQuery { cursor: string | null; updatedSince: string | null; limit: number }

/** The key arrives in a header and only its hash is ever compared, stored or logged. */
export async function feedKeyAllowed(db: Db, authorization: string | null): Promise<boolean> {
  const key = /^Bearer ([\x21-\x7e]{32,200})$/.exec(authorization ?? '')?.[1];
  if (!key) return false;
  const { rowCount } = await db.query('select 1 from publishing_feed_keys where key_sha256 = $1 and revoked_at is null', [createHash('sha256').update(key).digest('hex')]);
  return rowCount === 1;
}

export function parseFeedQuery(params: URLSearchParams): FeedQuery | { error: string } {
  const cursor = params.get('cursor'), since = params.get('updated_since'), limit = Number(params.get('limit') ?? 200);
  if (cursor && !P.decodeCursor(cursor)) return { error: 'cursor is not one this feed gave out' };
  if (since && !(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(since) && Number.isFinite(Date.parse(since)))) return { error: 'updated_since must be a UTC time such as 2027-01-01T00:00:00Z' };
  if (!Number.isInteger(limit) || limit < 1 || limit > 500) return { error: 'limit must be 1 to 500' };
  return { cursor, updatedSince: since, limit };
}

const UTC = (c: string): string => `to_char((${c}) at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`;
/** Every placement as the feed sees it. `made_good`: a failed post points here. */
const POSTS = `
  select p.*, a.handle, ${UTC('p.planned_at')} as planned_utc, ${UTC('p.scheduled_at')} as scheduled_utc, ${UTC('p.published_at')} as published_utc,
         to_char(p.updated_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as updated_utc,
         exists (select 1 from publishing_placements f where f.resolution_placement_id = p.id and f.status = 'failed') as made_good
    from publishing_placements p join publishing_accounts a on a.id = p.account_id`;

const state = (r: Row): P.FeedState => P.feedState({ status: r.status, retryCount: r.retry_count, resolution: r.resolution, madeGood: r.made_good });
/** A failure whose place was taken by another row. That other row is the one to count. */
const replacedBy = (r: Row): string | null => (r.status === 'failed' ? r.resolution_placement_id : null);
// Rows come straight from Postgres; the shape is the query above.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;

export async function buildFeed(db: Db, q: FeedQuery): Promise<Record<string, unknown>> {
  const after = q.cursor ? P.decodeCursor(q.cursor)! : null;
  // Held back a minute: a pass still committing carries the time it began, and would be paged past.
  const { rows } = await db.query<Row>(
    `with page as (${POSTS} where p.updated_at < now() - interval '1 minute' and ($1::timestamptz is null or (p.updated_at, p.id) > ($1::timestamptz, $2::uuid)) and ($3::timestamptz is null or p.updated_at >= $3::timestamptz)
        order by p.updated_at, p.id limit $4)
     select page.*, m.*, (select ${UTC('max(t.created_at)')} from publishing_attempts t where t.placement_id = page.id) as attempted_utc,
            exists (select 1 from publishing_issues i where i.placement_id = page.id and i.resolved_at is null and i.needs_person) as needs_person,
            (select i.what_to_do from publishing_issues i where i.placement_id = page.id and i.resolved_at is null order by i.needs_person desc, i.opened_at limit 1) as what_to_do,
            (select jsonb_agg(s.detail) from (select distinct on (detail->>'source') detail from publishing_events
              where placement_id=page.id and kind='metric_snapshot' order by detail->>'source',at desc,id desc) s) as metric_evidence
       from page left join lateral (select ${UTC('measured_at')} as measured_utc, views::float8, likes::float8, comments::float8, shares::float8, saves::float8, reach::float8, impressions::float8, watch_seconds::float8
         from publishing_metrics where placement_id = page.id order by measured_at desc limit 1) m on true
      order by page.updated_at, page.id`, [after?.updatedAt ?? null, after?.id ?? null, q.updatedSince, q.limit]);
  const last = rows.at(-1);
  const posts = rows.map((r) => ({
    id: r.id, blotato_id: r.provider === 'blotato' && !r.provider_post_id?.startsWith('public:') ? (r.provider_post_id ?? r.provider_schedule_id) : null, provider: r.provider, platform_post_id: r.platform_post_id,
    brand: r.brand, platform: r.platform, handle: r.handle, account_id: r.account_id, campaign_id: r.campaign_id, asset_id: r.asset_id ?? r.media_fingerprint, asset_version: r.asset_version, category: r.category,
    title: r.title, caption: r.caption, public_url: r.public_url, link: linkLabel(r.caption),
    state: state(r), replaced_by: replacedBy(r), verified: r.verification === 'public_confirmed', attempts: (r.status === 'waiting' || r.status === 'scheduled') && r.retry_count === 0 ? 0 : r.retry_count + 1,
    error: r.status === 'failed' ? P.plainError(r.failure_category, r.failure_message) : null, needs_person: r.needs_person, what_to_do: r.what_to_do,
    planned_at: r.planned_utc, scheduled_at: r.scheduled_utc, published_at: r.published_utc, last_attempt_at: r.attempted_utc ?? (r.status === 'failed' ? r.scheduled_utc : r.published_utc), updated_at: r.updated_utc,
    performance: r.measured_utc ? { measured_at: r.measured_utc, views: r.views, likes: r.likes, comments: r.comments, shares: r.shares, saves: r.saves, reach: r.reach, impressions: r.impressions, watch_seconds: r.watch_seconds } : null,
    metric_evidence: r.metric_evidence ?? [],
  }));
  const more = rows.length === q.limit;
  return {
    schema_version: P.FEED_SCHEMA_VERSION, generated_at: new Date().toISOString(), posts,
    next_cursor: last ? P.encodeCursor(last.updated_utc, last.id) : q.cursor, has_more: more,
    // The rest describes now, whatever page was asked for, so it comes once: with the last page.
    ...(more ? {} : await summary(db)),
  };
}

async function summary(db: Db): Promise<Record<string, unknown>> {
  const [accounts, issues, providers, runs, all, control, assets] = await Promise.all([
    db.query<Row>(`select a.*, ${UTC('a.last_published_at')} as last_utc, ${UTC('a.token_expires_at')} as token_utc, ${UTC('a.health_checked_at')} as checked_utc,
      (select ${UTC('min(coalesce(p.scheduled_at, p.planned_at))')} from publishing_placements p where p.account_id = a.id and p.status in ('scheduled','waiting')) as next_utc,
      (select ${UTC('max(coalesce(p.scheduled_at, p.planned_at))')} from publishing_placements p where p.account_id = a.id and p.status in ('scheduled','waiting')) as until_utc from publishing_accounts a order by a.brand, a.platform`),
    db.query<Row>(`select id, kind, severity, needs_person, brand, platform, placement_id, title, what_to_do, ${UTC('opened_at')} as opened_at from publishing_open_issues order by severity, opened_at`),
    db.query<Row>(`select id, plan, limits, status, queued, ${UTC('checked_at')} as checked_at from publishing_providers`),
    db.query<Row>(`select ${UTC('max(finished_at) filter (where complete)')} as good, bool_or(complete and finished_at > now() - interval '45 minutes') as fresh from publishing_sync_runs`),
    db.query<Row>(`${POSTS} where p.status <> 'cancelled'`),
    db.query<Row>('select mode from publishing_control where id'),
    db.query<Row>(`select coalesce(p.asset_id, p.media_fingerprint) as asset_id, p.brand, min(coalesce(p.title, left(p.caption, 80))) as title, count(*)::int as posts, sum(m.views)::float8 as views, sum(m.likes)::float8 as likes, count(m.views)::int as posts_with_views
      from publishing_placements p left join lateral (select views, likes from publishing_metrics where placement_id = p.id order by measured_at desc limit 1) m on true
      where p.status in ('published','verified') and coalesce(p.asset_id, p.media_fingerprint) is not null group by 1, 2 order by views desc nulls last limit 100`),
  ]);
  const counted = all.rows.filter((r: Row) => replacedBy(r) === null);
  const by = (key: (r: Row) => string | null) => {
    const groups = new Map<string, P.FeedState[]>();
    for (const r of counted) { const k = key(r); if (k !== null) groups.set(k, [...(groups.get(k) ?? []), state(r)]); }
    return [...groups];
  };
  const inWindow = await rolling(db, providers.rows);
  return {
    mode: control.rows[0]?.mode ?? 'observe',
    last_checked_at: runs.rows[0]?.good ?? null, stale: runs.rows[0]?.fresh !== true,
    accounts: accounts.rows.map((a: Row) => ({ id: a.id, brand: a.brand, platform: a.platform, handle: a.handle, health: a.health, evidence: a.health_evidence, checked_at: a.checked_utc, last_published_at: a.last_utc, next_post_at: a.next_utc, queued_until: a.until_utc, token_expires_at: a.token_utc })),
    limits: inWindow,
    campaigns: by((r) => r.campaign_id).map(([id, s]) => ({ id, planned: s.length, finished: s.filter((x) => x === 'published' || x === 'recovered').length, failed: s.filter((x) => x === 'failed').length })),
    success_by_brand: by((r) => r.brand).map(([brand, s]) => ({ brand, ...P.successRate(s) })),
    success_by_platform: by((r) => r.platform).map(([platform, s]) => ({ platform, ...P.successRate(s) })),
    assets: assets.rows, issues: issues.rows,
  };
}

async function rolling(db: Db, providers: Row[]): Promise<unknown[]> {
  const out: unknown[] = [];
  for (const p of providers) {
    const l = p.limits as Partial<P.ProviderLimits>;
    if (typeof l.queuedPosts === 'number') out.push({ provider: p.id, name: 'Posts in the queue', used: p.queued, allowed: l.queuedPosts, resets_at: null, checked_at: p.checked_at });
    for (const r of l.rolling ?? []) {
      const { rows: [u] } = await db.query<Row>(
        `select count(distinct account_id)::int as used, ${UTC(`min(last) + $2::int * interval '1 hour'`)} as resets from (select account_id, max(published_at) as last from publishing_placements
          where provider = $3 and platform = $1 and status in ('published','verified') and origin <> 'external' and published_at > now() - $2::int * interval '1 hour' group by account_id) x`, [r.platform, r.windowHours, p.id]);
      out.push({ provider: p.id, name: `${P.platformName(r.platform)} accounts in ${r.windowHours} hours`, used: u.used, allowed: r.distinctAccounts, resets_at: u.used > 0 ? u.resets : null, checked_at: p.checked_at });
    }
  }
  return out;
}

/** The label on a clickable link, so visits can be tied to a post. */
export function linkLabel(caption: string): { source: string | null; campaign: string | null; content: string | null } | null {
  const url = caption.match(/https?:\/\/\S+[?&]utm_\S+/)?.[0];
  if (!url) return null;
  try { const q = new URL(url).searchParams; return { source: q.get('utm_source'), campaign: q.get('utm_campaign'), content: q.get('utm_content') }; } catch { return null; }
}
