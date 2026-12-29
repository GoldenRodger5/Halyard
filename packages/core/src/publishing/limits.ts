/**
 * Rolling limits. A plan that allows three accounts "per 24 hours" counts back from each post, not
 * from midnight: posts at 9 PM on one day and 8 PM on the next share a window although the dates differ.
 */
import { HOUR, MINUTE, iso, ms, type ProviderLimits, type RollingLimit } from './types.js';

export interface LimitEvent { id: string; accountId: string; platform: string; at: string }
export interface LimitBreach { eventId: string; at: string; rule: 'distinct_accounts' | 'posts_per_account'; accounts: string[]; allowed: number; used: number }

/** Posts really go out up to about three minutes after their slot, so a window is held this much longer. */
export const LATENESS_MARGIN_MS = 4 * MINUTE;

/** Every event whose own trailing window is over the limit, with the limit applied exactly as the provider does. */
export function limitBreaches(events: LimitEvent[], limit: RollingLimit, marginMs = LATENESS_MARGIN_MS): LimitBreach[] {
  const mine = events.filter((e) => e.platform === limit.platform).sort((a, b) => ms(a.at) - ms(b.at));
  const windowMs = limit.windowHours * HOUR + marginMs;
  const out: LimitBreach[] = [];
  for (const [i, e] of mine.entries()) {
    const inWindow = mine.slice(0, i + 1).filter((x) => ms(x.at) > ms(e.at) - windowMs);
    const accounts = [...new Set(inWindow.map((x) => x.accountId))];
    if (accounts.length > limit.distinctAccounts) out.push({ eventId: e.id, at: e.at, rule: 'distinct_accounts', accounts, allowed: limit.distinctAccounts, used: accounts.length });
    const own = inWindow.filter((x) => x.accountId === e.accountId).length;
    if (own > limit.postsPerAccount) out.push({ eventId: e.id, at: e.at, rule: 'posts_per_account', accounts: [e.accountId], allowed: limit.postsPerAccount, used: own });
  }
  return out;
}

/** Would adding this post break a limit for it, or for a post already planned after it? */
export function fitsLimits(candidate: LimitEvent, events: LimitEvent[], limits: ProviderLimits): boolean {
  const others = events.filter((e) => e.id !== candidate.id);
  return limits.rolling.every((l) => {
    if (l.platform !== candidate.platform) return true;
    const before = new Set(limitBreaches(others, l).map((b) => `${b.eventId}|${b.rule}`));
    return limitBreaches([...others, candidate], l).every((b) => before.has(`${b.eventId}|${b.rule}`));
  });
}

export interface WindowOptions {
  timezone: string;
  /** Minutes after local midnight, best first. */
  preferred: number[];
  minLeadMs?: number;
  /** Space from this account's other posts. */
  spacingMs?: number;
  horizonDays?: number;
}

/** The first time that suits the account and every limit, or null inside the horizon. */
export function nextValidWindow(candidate: Omit<LimitEvent, 'at'>, events: LimitEvent[], limits: ProviderLimits, now: string, o: WindowOptions): string | null {
  const lead = o.minLeadMs ?? 20 * MINUTE;
  const spacing = o.spacingMs ?? 2 * HOUR;
  const own = events.filter((e) => e.accountId === candidate.accountId && e.id !== candidate.id).map((e) => ms(e.at));
  for (let day = 0; day <= (o.horizonDays ?? 14); day += 1) {
    const date = localDate(iso(ms(now) + day * 24 * HOUR), o.timezone);
    for (const minute of o.preferred) {
      const at = localInstant(date, minute, o.timezone);
      if (at < ms(now) + lead || own.some((t) => Math.abs(t - at) < spacing)) continue;
      if (fitsLimits({ ...candidate, at: iso(at) }, events, limits)) return iso(at);
    }
  }
  return null;
}

const partsIn = (t: number, timezone: string): Record<string, number> => {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: timezone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(new Date(t));
  return Object.fromEntries(parts.map((p) => [p.type, Number(p.value)]));
};
export function localDate(at: string, timezone: string): string {
  const p = partsIn(ms(at), timezone);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}
export function localMinutes(at: string, timezone: string): number {
  const p = partsIn(ms(at), timezone);
  return p.hour! * 60 + p.minute!;
}
/** Local wall time to an instant, across daylight-saving changes. */
export function localInstant(date: string, minutes: number, timezone: string): number {
  const wall = Date.parse(`${date}T00:00:00Z`) + minutes * MINUTE;
  let t = wall;
  for (let i = 0; i < 2; i += 1) {
    const p = partsIn(t, timezone);
    t += wall - Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!, p.second!);
  }
  return t;
}
