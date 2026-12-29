/**
 * How many views a post is likely to get on its first day: one number, and a range around it.
 *
 * Counted from our own earlier posts and nothing else. Posts like it on the same account count most
 * (same type, similar length, recent), the account's other posts fill in where those are few, and an
 * account with no history borrows from the others. This is the starting point; a considered guess,
 * with its reason, may replace it (`publishing_forecasts.method`).
 */
export const FORECAST_METHOD = 'like-posts-v2';
/** A post is judged on its first count taken at least this long after it went out. */
export const SETTLED_HOURS = 20;
/** Accounts change fast, so a result counts half as much every this many days. */
const HALF_LIFE_DAYS = 2.5;
/** Three and a half times the usual is a post that took off, which is not what a normal day does. */
const JUMP = Math.log(3.5);
/** Below this a "jump" is three people instead of one. */
const JUMP_VIEWS = 60;

export interface MeasuredPost {
  id: string;
  brand: string;
  platform: string;
  accountId: string;
  category: string | null;
  seconds?: number | null;
  publishedAt: string;
  views: number;
}
export type ForecastBy = 'like' | 'account' | 'single' | 'platform';
export interface Forecast {
  likely: number; low: number; high: number;
  basis: { by: ForecastBy; /** The latest results of posts like it. */ like: number[]; /** What the source usually gets. */ usual: number; jump: { posts: number; of: number; least: number } | null };
}

/** `earlier` must hold only posts whose first day was over at `at`. */
export function forecastViews(post: Pick<MeasuredPost, 'platform' | 'accountId' | 'category' | 'seconds'>, earlier: readonly MeasuredPost[], at: string): Forecast | null {
  const peers = earlier.filter((e) => e.platform === post.platform).sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));
  const account = peers.filter((e) => e.accountId === post.accountId);
  const own = account.length >= 2, single = account.length === 1 ? account[0]! : null;
  const source = own ? account : peers.filter((e) => e.accountId !== post.accountId);
  if (source.length < 2) return null;

  const age = (e: MeasuredPost) => 0.5 ** (Math.max(0, Date.parse(at) - Date.parse(e.publishedAt)) / 86_400_000 / HALF_LIFE_DAYS);
  const apart = (e: MeasuredPost) => (post.seconds && e.seconds ? Math.abs(Math.log(post.seconds / e.seconds)) : 0);
  const similar = (e: MeasuredPost): Weighted => [Math.log1p(e.views), age(e) * Math.max(0.35, 1 - apart(e))];
  const like = post.category === null ? [] : source.filter((e) => e.category === post.category && apart(e) < 0.7);

  // One lucky post must not set the guess, so a few results are pulled towards what is usual there.
  const usual = centre(source.map(like.length === 1 ? (e) => [Math.log1p(e.views), age(e)] : similar));
  const trust = like.length / (like.length + (like.length < 2 ? 1.5 : 0.5));
  let middle = like.length ? trust * centre(like.map(similar)) + (1 - trust) * usual : usual;
  if (single) middle = (middle + Math.log1p(single.views)) / 2;
  // An account nobody has seen yet starts below the established ones.
  else if (!own) middle = Math.log1p(Math.expm1(middle) / 2);

  const misses = (like.length ? like : source).map(similar).filter(([v]) => v - middle < JUMP).map(([v, w]): Weighted => [Math.abs(v - middle), w]);
  const spread = Math.min(1.8, Math.max(like.length < 3 || !own ? 1.6 : 1.4, Math.exp(1.25 * (misses.length ? weightedMedian(misses) : 0.5))));
  const likely = Math.expm1(middle), jumps = own ? account.filter((e) => e.views >= JUMP_VIEWS && Math.log1p(e.views) - middle >= JUMP).map((e) => e.views) : [];
  return {
    likely: round(likely), low: round(likely / spread), high: Math.max(round(likely * spread), round(likely) + 2),
    basis: {
      by: single ? 'single' : !own ? 'platform' : like.length ? 'like' : 'account',
      like: own ? like.slice(-4).map((e) => e.views) : single ? [single.views] : [], usual: round(Math.expm1(usual)),
      jump: jumps.length ? { posts: jumps.length, of: account.length, least: Math.min(...jumps) } : null,
    },
  };
}

/** The posts whose first day was already over at `at`. */
export function settledBefore(posts: readonly MeasuredPost[], at: string): MeasuredPost[] {
  const limit = Date.parse(at) - SETTLED_HOURS * 3_600_000;
  return posts.filter((p) => Date.parse(p.publishedAt) <= limit);
}

type Weighted = [value: number, weight: number];
/** With two or three results the middle one says little, so those are averaged. */
const centre = (v: readonly Weighted[]): number => (v.length < 4 ? v.reduce((s, [x, w]) => s + x * w, 0) / v.reduce((s, [, w]) => s + w, 0) : weightedMedian(v));
export function weightedMedian(values: readonly Weighted[]): number {
  const s = [...values].sort((a, b) => a[0] - b[0]);
  let left = s.reduce((n, [, w]) => n + w, 0) / 2;
  for (const [x, w] of s) { left -= w; if (left <= 0) return x; }
  return s.at(-1)![0];
}

/** 45, not 44.7: the numbers should look as rough as they are. */
function round(x: number): number {
  const step = x < 20 ? 1 : x < 200 ? 5 : x < 500 ? 10 : 50;
  return Math.max(0, Math.round(x / step) * step);
}
