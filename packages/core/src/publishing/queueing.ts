/** Which waiting posts to hand to the provider now. Soonest first, and never one that would be refused. */
import { fitsLimits, type LimitEvent } from './limits.js';
import { limitEvents } from './recovery.js';
import { MINUTE, ms, type Placement, type ProviderLimits } from './types.js';

export function pickForQueue(rows: Placement[], limits: ProviderLimits, o: { now: string; queued: number; max: number; eligibleIds?:ReadonlySet<string> }): Placement[] {
  const events: LimitEvent[] = limitEvents(rows);
  const room = Math.max(0, Math.min(o.max, limits.queuedPosts - o.queued));
  const out: Placement[] = [];
  const due = rows.filter((p) => (!o.eligibleIds||o.eligibleIds.has(p.id)) && p.status === 'waiting' && !p.pendingAttemptFor && p.approval === 'approved' && (p.validation === 'passed' || p.validation === 'warning') && ms(p.plannedAt) > ms(o.now) + 15 * MINUTE)
    .sort((a, b) => ms(a.plannedAt) - ms(b.plannedAt) || (a.id < b.id ? -1 : 1));
  for (const p of due) {
    if (out.length >= room) break;
    const e = { id: p.id, accountId: p.accountId, platform: p.platform, at: p.plannedAt };
    if (!fitsLimits(e, events, limits)) continue;
    events.push(e);
    out.push(p);
  }
  return out;
}
