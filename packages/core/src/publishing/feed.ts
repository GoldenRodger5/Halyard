/**
 * The read-only feed another dashboard pulls. Contract: docs/PUBLISHING_FEED.md. Additive changes keep
 * the version; anything else raises it.
 *
 * It never carries a token, a key, media settings, or anything written by a follower.
 */
import { PLAYBOOK } from './failures.js';
import type { FailureCategory, PlacementStatus, Resolution } from './types.js';

export const FEED_SCHEMA_VERSION = '1.0';
export type FeedState = 'scheduled' | 'pending' | 'published' | 'failed' | 'recovered' | 'cancelled';

/** Six states for display. "published" always means the provider confirmed it. */
export function feedState(p: { status: PlacementStatus; retryCount: number; resolution: Resolution | null; /** It took the place of a post that failed. */ madeGood?: boolean }): FeedState {
  switch (p.status) {
    case 'waiting': case 'scheduled': return 'scheduled';
    case 'submitted': return 'pending';
    case 'published': case 'verified': return p.retryCount > 0 || p.madeGood ? 'recovered' : 'published';
    case 'cancelled': return 'cancelled';
    case 'failed': return p.resolution === 'recovered' || p.resolution === 'already_published' ? 'recovered' : p.resolution === 'replaced' ? 'pending' : p.resolution === 'dropped' ? 'cancelled' : 'failed';
  }
}
export function plainError(category: FailureCategory | null, message: string | null): string | null {
  if (!category && !message) return null;
  return category && category !== 'unknown' ? PLAYBOOK[category].plain : (message ?? '').slice(0, 200) || PLAYBOOK.unknown.plain;
}
/** Every published post is counted once; a failure that ended well is a success that took longer. */
export function successRate(states: FeedState[]): { published: number; recovered: number; failed: number; rate: number | null } {
  const n = (s: FeedState): number => states.filter((x) => x === s).length;
  const published = n('published'), recovered = n('recovered'), failed = n('failed');
  const all = published + recovered + failed;
  return { published, recovered, failed, rate: all === 0 ? null : (published + recovered) / all };
}

/** Microseconds, as Postgres keeps them: a millisecond cursor would skip or repeat rows. */
const cursorPattern = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?Z)~([0-9a-f-]{36})$/;
export const encodeCursor = (updatedAt: string, id: string): string => Buffer.from(`${updatedAt}~${id}`).toString('base64url');
export function decodeCursor(cursor: string): { updatedAt: string; id: string } | null {
  const m = cursorPattern.exec(Buffer.from(cursor, 'base64url').toString('utf8'));
  return m ? { updatedAt: m[1]!, id: m[2]! } : null;
}
