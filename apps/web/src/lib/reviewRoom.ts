/**
 * What the post review room shows. docs/POST_REVIEW_ROOM.md.
 *
 * Reads the publishing ledger and writes nothing: marks go through `publishing_annotate`
 * (app/posts/actions.ts). Everything the browser gets is built here, because a client component may
 * not import the core barrel (clientBoundary.test.ts).
 */
import 'server-only';
import { publishing as P } from '@halyard/core';
import { query } from './db';
import type { RoomData, RoomHint, RoomPost, RoomStatus } from '@/app/posts/types';

const DAYS_BACK = 45;

interface Row {
  id: string; brand: string; account_id: string; handle: string; platform: string; status: string;
  at: Date; published_at: Date | null; title: string | null; caption: string; media_urls: string[]; media_fingerprint: string | null;
  category: string | null; pin_comment: string | null; pinned_at: Date | null; public_url: string | null;
  failure_message: string | null; next_action: string | null; approval: string; approval_note: string | null; approval_at: Date | null;
  width: number | null; height: number | null; duration_s: string | null;
  views: number | null; at_least: boolean | null; likes: number | null; measured_at: Date | null; first_day: number | null;
  likely: number | null; low: number | null; high: number | null; basis: Partial<P.Forecast['basis']> | null; reason: string | null;
}

const STATUS: Record<string, RoomStatus> = {
  waiting: 'waiting', scheduled: 'scheduled', submitted: 'scheduled', published: 'published', verified: 'published', failed: 'failed',
};

export async function readRoom(): Promise<RoomData | { missing: true }> {
  try {
    const rows = await query<Row>(
      `select r.id, r.brand, r.account_id, r.handle, r.platform, r.status, coalesce(r.published_at, r.scheduled_at, r.planned_at) as at, r.published_at,
              r.title, r.caption, r.media_urls, r.media_fingerprint, r.category, r.pin_comment, r.pinned_at, r.public_url,
              r.failure_message, r.next_action, r.approval, r.approval_note, r.approval_at, md.width, md.height, md.duration_s,
              last.views, last.at_least, last.likes, last.measured_at, first.views as first_day, f.likely, f.low, f.high, f.basis, f.reason
         from publishing_review r
         left join publishing_media md on md.url = r.media_urls->>0
         left join publishing_forecasts f on f.placement_id = r.id
         left join lateral (select coalesce(m.views, m.impressions)::int as views, m.likes::int as likes, m.measured_at, r.platform = 'instagram' and m.reach is null as at_least from publishing_metrics m
                             where m.placement_id = r.id and coalesce(m.views, m.impressions) is not null order by m.measured_at desc limit 1) last on true
         left join lateral (select coalesce(m.views, m.impressions)::int as views from publishing_metrics m
                             where m.placement_id = r.id and coalesce(m.views, m.impressions) is not null and m.measured_at >= r.published_at + make_interval(hours => $1)
                               and not (r.platform = 'instagram' and m.reach is null)
                             order by m.measured_at limit 1) first on true
        where r.status <> 'cancelled' and r.brand <> 'unassigned' and not (r.status = 'failed' and r.resolution is not null)
          and coalesce(r.published_at, r.scheduled_at, r.planned_at) > now() - make_interval(days => $2)
        order by at, r.id`, [P.SETTLED_HOURS, DAYS_BACK]);
    const [hints, [control], [sync]] = await Promise.all([
      query<RoomHint>(`select id, brand, kind, body, found_on::text as "foundOn" from publishing_hints where until is null or until >= current_date order by kind, brand nulls first, id`),
      query<{ timezone: string }>('select timezone from publishing_control'),
      query<{ at: Date }>('select finished_at as at from publishing_sync_runs where complete order by started_at desc limit 1'),
    ]);

    const measured: P.MeasuredPost[] = rows.flatMap((r) => r.published_at && r.first_day !== null
      ? [{ id: r.id, brand: r.brand, platform: r.platform, accountId: r.account_id, category: r.category, seconds: seconds(r), publishedAt: r.published_at.toISOString(), views: r.first_day }] : []);
    const posts = rows.map((r) => toPost(r, measured));
    return { posts, hints: hints.map((h) => withFits(h, posts)), timeZone: control?.timezone ?? 'America/New_York', now: new Date().toISOString(), syncedAt: sync?.at?.toISOString() ?? null };
  } catch (err) {
    // 42P01: the ledger's tables are not in this database yet.
    if ((err as { code?: string }).code === '42P01') return { missing: true };
    throw err;
  }
}

const seconds = (r: Row) => (r.duration_s === null ? null : Number(r.duration_s));

function toPost(r: Row, measured: P.MeasuredPost[]): RoomPost {
  const status = STATUS[r.status]!;
  const saved = r.likely !== null && r.low !== null && r.high !== null ? { likely: r.likely, low: r.low, high: r.high, basis: r.basis ?? {}, reason: r.reason } : null;
  // Posts that went out before forecasts existed get the one they would have had, marked as such.
  const late = !saved && r.published_at
    ? P.forecastViews({ platform: r.platform, accountId: r.account_id, category: r.category, seconds: seconds(r) }, P.settledBefore(measured, r.published_at.toISOString()), r.published_at.toISOString()) : null;
  return {
    id: r.id, brand: r.brand, platform: r.platform, handle: r.handle, status, at: r.at.toISOString(),
    title: r.title, caption: r.caption, media: r.media_urls, group: r.media_fingerprint ?? r.media_urls[0] ?? null,
    wide: r.width !== null && r.height !== null && r.width > r.height, seconds: seconds(r) === null ? null : Math.round(seconds(r)!),
    category: r.category ?? 'Not sorted yet', pinComment: r.pin_comment, pinned: r.pinned_at !== null, url: r.public_url,
    problem: status === 'failed' ? (r.next_action ?? r.failure_message ?? 'The provider gave no reason.') : null,
    // Posts start out approved, so only a dated verdict is one a person gave.
    verdict: r.approval_at === null || r.approval === 'pending' ? '' : r.approval === 'approved' ? 'good' : 'change', note: r.approval_note ?? '',
    views: r.views, atLeast: r.at_least === true, likes: r.likes, firstDay: r.first_day, measuredAt: r.measured_at?.toISOString() ?? null,
    forecast: saved ? { ...saved, after: false } : late ? { ...late, reason: null, after: true } : null,
  };
}

/** Which coming posts a search phrase could fit, by the pattern stored with it. */
function withFits(h: RoomHint, posts: RoomPost[]): RoomHint {
  if (h.kind !== 'word' || !h.body.phrase) return h;
  const coming = posts.filter((p) => p.brand === h.brand && (p.status === 'waiting' || p.status === 'scheduled'));
  const phrase = h.body.phrase.toLowerCase();
  const has = coming.filter((p) => p.caption.toLowerCase().includes(phrase));
  let pattern: RegExp | null = null;
  try { pattern = h.body.fits ? new RegExp(h.body.fits, 'i') : null; } catch { /* a bad pattern fits nothing */ }
  return { ...h, body: { ...h.body, fits: undefined }, used: has.length, fitIds: pattern ? coming.filter((p) => !has.includes(p) && pattern.test(p.caption)).map((p) => p.id) : [] };
}
