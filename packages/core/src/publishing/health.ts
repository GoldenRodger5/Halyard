/** Is the account working? Claimed only from evidence, and the evidence is kept beside the claim. */
import { DAY, LIVE, ms, type AccountHealth, type Placement, type ProviderAccount } from './types.js';

export interface HealthVerdict { health: AccountHealth; evidence: string; lastPublishedAt: string | null; lastFailedAt: string | null }

export function accountHealth(listed: ProviderAccount | undefined, rows: Placement[], now: string): HealthVerdict {
  const latest = (xs: Array<string | null>): string | null => xs.filter((x): x is string => !!x).sort((a, b) => ms(b) - ms(a))[0] ?? null;
  // Posts made by hand prove the account exists, not that the provider can reach it.
  const lastPublishedAt = latest(rows.filter((r) => LIVE.includes(r.status)).map((r) => r.publishedAt));
  const failures = rows.filter((r) => r.status === 'failed');
  const lastFailedAt = latest(failures.map((r) => r.scheduledAt));
  const lastAuth = latest(failures.filter((r) => r.failureCategory === 'auth_expired').map((r) => r.scheduledAt));
  const base = { lastPublishedAt, lastFailedAt };
  if (!listed) return { ...base, health: 'disconnected', evidence: 'The provider no longer lists this account.' };
  if (!listed.connected) return { ...base, health: 'needs_reconnect', evidence: listed.note ?? 'The provider reports no usable connection.' };
  if (lastAuth && (!lastPublishedAt || ms(lastPublishedAt) < ms(lastAuth))) return { ...base, health: 'needs_reconnect', evidence: 'The last try failed because the connection had expired, and nothing has gone out since.' };
  if (lastPublishedAt && ms(now) - ms(lastPublishedAt) < 7 * DAY) return { ...base, health: 'healthy', evidence: `A post went out on ${lastPublishedAt.slice(0, 16).replace('T', ' ')} UTC.` };
  return { ...base, health: 'unknown', evidence: 'The provider lists it, but no post has gone out in the last week to prove it works.' };
}
