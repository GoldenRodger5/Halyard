/**
 * What to do with one failed placement. Pure: the worker supplies every fact, and nothing here sends.
 *
 * The order matters. "Is it already up?" comes before "can we send it?", because the expensive
 * mistake is a second copy on a public account, not a post that is a day late.
 */
import { sameContent, isTiedToADay } from './content.js';
import { PLAYBOOK, backoffMs, classifyFailure } from './failures.js';
import { localMinutes, nextValidWindow, type LimitEvent } from './limits.js';
import { DAY, HOUR, LIVE, QUEUED, iso, ms, type Placement, type ProviderLimits, type PublishingAccount } from './types.js';

export type RecoveryPlan =
  | { action: 'repost'; at: string; why: string }
  | { action: 'resolve'; resolution: 'already_published' | 'replaced'; by: string; why: string }
  /** Nothing to do yet; look again on the next pass. */
  | { action: 'wait'; until: string | null; why: string }
  | { action: 'ask'; why: string };

export interface RecoveryContext {
  now: string;
  timezone: string;
  account: PublishingAccount;
  /** Everything else on the ledger, all accounts. */
  others: Placement[];
  limits: ProviderLimits;
  /** When this account last succeeded, whatever the post. */
  lastPublishedAt: string | null;
  /** The account's public page was read, reaches back past the failure, and does not show the post. */
  looked: boolean;
}
/** The post may have reached the platform, or a person may have posted it by hand meanwhile. */
const NEEDS_A_LOOK = new Set(['auth_expired', 'temporary']);

export function limitEvents(rows: Placement[]): LimitEvent[] {
  return rows.flatMap((p) => {
    const at = LIVE.includes(p.status) ? p.publishedAt : p.pendingAttemptFor ?? (QUEUED.includes(p.status) ? p.scheduledAt : null);
    return at ? [{ id: p.id, accountId: p.accountId, platform: p.platform, at }] : [];
  });
}

export function planRecovery(p: Placement, ctx: RecoveryContext): RecoveryPlan {
  const own = ctx.others.filter((o) => o.id !== p.id && o.accountId === p.accountId);
  const failedAt = ms(p.scheduledAt ?? p.plannedAt);

  if (p.pendingAttemptFor) return { action: 'wait', until: null, why: 'A repost was sent and is being looked for. Nothing else is sent until it is found.' };

  // Up already, by hand or by another tool. Looks back as well: the original may predate the failure.
  const live = own.find((o) => LIVE.includes(o.status) && o.publishedAt && Math.abs(ms(o.publishedAt) - failedAt) < 30 * DAY && sameContent(o, p));
  if (live) return { action: 'resolve', resolution: 'already_published', by: live.id, why: 'The same post is already on this account.' };
  const coming = own.find((o) => (QUEUED.includes(o.status) || o.status === 'waiting') && sameContent(o, p));
  if (coming) return { action: 'resolve', resolution: 'replaced', by: coming.id, why: 'The same post is already planned again on this account.' };

  const category = p.failureCategory ?? classifyFailure(p.failureMessage);
  const book = PLAYBOOK[category];

  if (p.approval !== 'approved') return { action: 'ask', why: 'The post is not approved.' };
  if (category === 'auth_expired') {
    // A later success on the account is the evidence that it works again. A health label is not.
    if (!ctx.lastPublishedAt || ms(ctx.lastPublishedAt) <= failedAt) return { action: 'wait', until: null, why: 'Waiting for the account to be connected again. The post is kept.' };
  } else if (book.maxAttempts === 0 || book.action === 'repair_media' || book.action === 'fix_settings') {
    return { action: 'ask', why: book.plain };
  }
  if (p.retryCount >= book.maxAttempts) return { action: 'ask', why: `Tried ${p.retryCount} more time${p.retryCount === 1 ? '' : 's'} without success. ${book.plain}` };
  if (ctx.account.health === 'needs_reconnect' || ctx.account.health === 'disconnected') return { action: 'wait', until: null, why: 'The account is not connected. The post is kept.' };
  if (ms(ctx.now) - failedAt > 14 * DAY) return { action: 'ask', why: 'The post is more than two weeks old.' };

  if (!ctx.looked && NEEDS_A_LOOK.has(category)) return { action: 'ask', why: 'Look at the account first: it may already be up, and this system cannot see the account’s own list.' };

  const events = limitEvents(ctx.others);
  const candidate = { id: p.id, accountId: p.accountId, platform: p.platform };
  const original = localMinutes(p.plannedAt, ctx.timezone);

  if (book.action === 'retry' || book.action === 'refresh_media') {
    const at = Math.max(ms(ctx.now) + 10 * 60_000, failedAt + backoffMs(p.retryCount + 1));
    // Close to its own slot the words still fit, so a short delay beats a new day.
    if (at - ms(p.plannedAt) < 6 * HOUR) {
      const slot = iso(at);
      const clash = own.some((o) => [o.pendingAttemptFor, o.scheduledAt, o.publishedAt].some((t) => t && Math.abs(ms(t) - at) < HOUR));
      if (!clash && nextValidWindow(candidate, events, ctx.limits, iso(at - 1), { timezone: ctx.timezone, preferred: [localMinutes(slot, ctx.timezone) + 1], minLeadMs: 0, spacingMs: HOUR, horizonDays: 0 })) return { action: 'repost', at: slot, why: `${book.plain} Trying again shortly.` };
    }
  }
  if (isTiedToADay(p.caption)) return { action: 'ask', why: 'The caption belongs to a certain day or place in a story, so a person should choose the new date.' };

  const at = nextValidWindow(candidate, events, ctx.limits, ctx.now, { timezone: ctx.timezone, preferred: [...new Set([original, 750, 1050, 1200, 1140, 960])] });
  return at ? { action: 'repost', at, why: `${book.plain} Next free time that keeps every limit.` } : { action: 'ask', why: 'There is no free time in the next two weeks.' };
}
