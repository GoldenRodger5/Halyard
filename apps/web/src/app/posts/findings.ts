import type { RoomPost } from './types';

export interface TypeResult { brand: string; platform: string; category: string; posts: number; usual: number; best: RoomPost }
const RECENT = 6;
const median = (v: number[]) => { const a = [...v].sort((x, y) => x - y), m = a.length >> 1; return Math.round(a.length % 2 ? a[m]! : (a[m - 1]! + a[m]!) / 2); };

/** First-day views by type of post. Only the last few count, because new accounts change quickly. */
export function byType(posts: readonly RoomPost[]): TypeResult[] {
  const groups = new Map<string, RoomPost[]>();
  for (const p of posts) if (p.firstDay !== null) { const k = `${p.brand}|${p.platform}|${p.category}`; groups.set(k, [...(groups.get(k) ?? []), p]); }
  return [...groups.values()].map((g) => {
    const list = [...g].sort((a, b) => a.at.localeCompare(b.at));
    return { brand: g[0]!.brand, platform: g[0]!.platform, category: g[0]!.category, posts: g.length, usual: median(list.slice(-RECENT).map((p) => p.firstDay!)), best: list.reduce((a, b) => (b.firstDay! > a.firstDay! ? b : a)) };
  }).sort((a, b) => b.usual - a.usual);
}

/** Only a gap of half again or more is called a lead: smaller ones are noise at these numbers. */
export function lead(types: readonly TypeResult[]): { first: TypeResult; second: TypeResult; clear: boolean } | null {
  const [first, second] = types;
  return first && second ? { first, second, clear: first.usual >= second.usual * 1.5 && first.usual > 0 } : null;
}

/** The one post far above its own type's usual, if there is one. */
export function standout(types: readonly TypeResult[]): TypeResult | null {
  return types.filter((t) => t.best.firstDay! >= Math.max(300, t.usual * 5)).sort((a, b) => b.best.firstDay! - a.best.firstDay!)[0] ?? null;
}

/** How many times too high or too low the middle guess was. 1 is exact; 2 is double or half. */
export function typicalMiss(guesses: readonly { likely: number; got: number }[]): number | null {
  if (!guesses.length) return null;
  const off = guesses.map((g) => Math.exp(Math.abs(Math.log1p(g.got) - Math.log1p(g.likely)))).sort((a, b) => a - b);
  return off[off.length >> 1]!;
}
