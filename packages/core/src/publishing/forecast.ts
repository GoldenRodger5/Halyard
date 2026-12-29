/**
 * How many views a post is likely to get on its first day, as a range.
 *
 * Counted from our own earlier posts and nothing else: no model, no industry average. The accounts
 * are new and change quickly, so only the last few posts count, and the range is wide on purpose.
 */
export const FORECAST_METHOD = 'recent-6-v1';
/** A post is judged on its first count taken at least this long after it went out. */
export const SETTLED_HOURS = 20;
const RECENT = 6;
const ENOUGH = 3;

export interface MeasuredPost {
  id: string;
  brand: string;
  platform: string;
  accountId: string;
  category: string | null;
  publishedAt: string;
  views: number;
}
export type ForecastBy = 'category' | 'account' | 'platform';
export interface Forecast { low: number; high: number; basis: { by: ForecastBy; posts: number; best: number } }

/** `earlier` must hold only posts whose first day was over when the forecast is made. */
export function forecastViews(post: Pick<MeasuredPost, 'platform' | 'accountId' | 'category'>, earlier: readonly MeasuredPost[]): Forecast | null {
  const account = earlier.filter((e) => e.accountId === post.accountId);
  const groups: [ForecastBy, MeasuredPost[]][] = [
    ['category', post.category === null ? [] : account.filter((e) => e.category === post.category)],
    ['account', account],
    ['platform', earlier.filter((e) => e.platform === post.platform)],
  ];
  const found = groups.find(([, g]) => g.length >= ENOUGH);
  if (!found) return null;
  const views = [...found[1]].sort((a, b) => a.publishedAt.localeCompare(b.publishedAt)).slice(-RECENT).map((e) => e.views);
  const mid = quantile(views, 0.5);
  const low = round(Math.min(quantile(views, 0.2), mid * 0.7));
  const high = Math.max(round(Math.max(quantile(views, 0.8), mid * 1.3, 3)), low + 1);
  return { low, high, basis: { by: found[0], posts: views.length, best: Math.max(...views) } };
}

/** The posts whose first day was already over at `at`. */
export function settledBefore(posts: readonly MeasuredPost[], at: string): MeasuredPost[] {
  const limit = Date.parse(at) - SETTLED_HOURS * 3_600_000;
  return posts.filter((p) => Date.parse(p.publishedAt) <= limit);
}

export function quantile(values: readonly number[], q: number): number {
  const s = [...values].sort((a, b) => a - b);
  const at = (s.length - 1) * q;
  const i = Math.floor(at);
  return s[i]! + ((s[i + 1] ?? s[i]!) - s[i]!) * (at - i);
}

/** 5 to 95, not 4.7 to 93.4: the numbers should look as rough as they are. */
function round(x: number): number {
  const step = x < 20 ? 1 : x < 100 ? 5 : x < 300 ? 10 : x < 1000 ? 50 : 100;
  return Math.max(0, Math.round(x / step) * step);
}
