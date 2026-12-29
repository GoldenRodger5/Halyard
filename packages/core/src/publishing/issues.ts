/**
 * Exceptions. An issue exists only while its cause does: the worker opens the ones returned here and
 * closes the rest, so a quiet list means a quiet system and nobody has to tidy it.
 */
import { sameContent } from './content.js';
import { PLAYBOOK } from './failures.js';
import { limitBreaches, localDate } from './limits.js';
import { limitEvents } from './recovery.js';
import { LOST_AFTER_MS } from './reconcile.js';
import { DAY, HOUR, LIVE, MINUTE, QUEUED, iso, ms, type Placement, type ProviderLimits, type PublishingAccount } from './types.js';

export type IssueKind =
  | 'account_connection' | 'account_unassigned' | 'post_failed' | 'never_published' | 'missing_url' | 'not_visible' | 'off_schedule'
  | 'duplicate_upcoming' | 'duplicate_published' | 'limit_ahead' | 'day_without_post' | 'content_running_out' | 'queue_full' | 'fails_checks' | 'analytics_missing';
export interface Issue {
  key: string; kind: IssueKind; severity: 'act' | 'watch'; needsPerson: boolean;
  brand: string | null; platform: string | null; accountId: string | null; placementId: string | null;
  title: string; whatToDo: string;
}
export interface IssueContext { now: string; timezone: string; accounts: PublishingAccount[]; rows: Placement[]; limits: ProviderLimits; queued: number }

const PLATFORM: Record<string, string> = { tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube', x: 'X', threads: 'Threads', pinterest: 'Pinterest', bluesky: 'Bluesky' };
const BRAND: Record<string, string> = { recipefix: 'RecipeFix', wordcrag: 'Wordcrag', pantrylark: 'Pantrylark', plantrant: 'PlantRant' };
export const brandName = (b: string): string => BRAND[b] ?? b;
export const platformName = (p: string): string => PLATFORM[p] ?? p;
/** Days ahead that every account should already have a post for. */
const COVER_DAYS = 3;

export function detectIssues(ctx: IssueContext): Issue[] {
  const now = ms(ctx.now);
  const out: Issue[] = [];
  const byAccount = new Map(ctx.accounts.map((a) => [a.id, a]));
  const where = (a: PublishingAccount): string => `${brandName(a.brand)} on ${platformName(a.platform)}`;
  const when = (t: string): string => new Intl.DateTimeFormat('en-US', { timeZone: ctx.timezone, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(t));
  const forAccount = (a: PublishingAccount, i: Pick<Issue, 'kind' | 'severity' | 'needsPerson' | 'title' | 'whatToDo'>, suffix = ''): void => {
    out.push({ key: `${i.kind}:${a.id}${suffix}`, brand: a.brand, platform: a.platform, accountId: a.id, placementId: null, ...i });
  };
  const forPost = (p: Placement, i: Pick<Issue, 'kind' | 'severity' | 'needsPerson' | 'title' | 'whatToDo'>): void => {
    out.push({ key: `${i.kind}:${p.id}`, brand: p.brand, platform: p.platform, accountId: p.accountId, placementId: p.id, ...i });
  };

  for (const a of ctx.accounts) {
    if (!a.active) continue;
    if (a.brand === 'unassigned') { forAccount(a, { kind: 'account_unassigned', severity: 'watch', needsPerson: true, title: `A new ${platformName(a.platform)} account has no brand`, whatToDo: `Say which brand ${a.handle || a.id} belongs to.` }); continue; }
    if (a.health === 'needs_reconnect' || a.health === 'disconnected') {
      forAccount(a, { kind: 'account_connection', severity: 'act', needsPerson: true, title: `${where(a)} is not connected`, whatToDo: `Reconnect it in Blotato under Settings, Social accounts. ${a.healthEvidence ?? ''}`.trim() });
      continue; // Gaps on a disconnected account are the same problem, not another one.
    }
    if (a.expectEveryDays === 0) continue;
    const times = ctx.rows.filter((p) => p.accountId === a.id && (LIVE.includes(p.status) || QUEUED.includes(p.status) || p.status === 'waiting'))
      .map((p) => p.publishedAt ?? p.scheduledAt ?? p.plannedAt);
    const days = new Set(times.map((t) => localDate(t, ctx.timezone)));
    // A failed post is reported by itself; the gap it leaves is the same news.
    const broken = new Set(ctx.rows.filter((p) => p.accountId === a.id && p.status === 'failed' && !p.resolution).map((p) => localDate(p.scheduledAt ?? p.plannedAt, ctx.timezone)));
    const day = (n: number): string => localDate(iso(now + n * DAY), ctx.timezone);
    const last = [...days].sort().at(-1);
    if (!last || last < day(COVER_DAYS)) forAccount(a, { kind: 'content_running_out', severity: 'watch', needsPerson: false, title: `${where(a)} has posts only until ${last ?? 'now'}`, whatToDo: 'Plan more posts for this account.' });
    // A hole counts only between posts; past the last one it is the shortage above. Today is not judged until it is over.
    for (let n = 1; n <= COVER_DAYS; n += 1) {
      if (!last || day(n) > last) break;
      const span = Array.from({ length: a.expectEveryDays }, (_, k) => day(n - k));
      if (!span.some((d) => days.has(d) || broken.has(d))) forAccount(a, { kind: 'day_without_post', severity: 'act', needsPerson: false, title: `${where(a)} has nothing on ${day(n)}`, whatToDo: 'Move or add a post for that day.' }, `:${day(n)}`);
    }
  }

  for (const p of ctx.rows) {
    const a = byAccount.get(p.accountId);
    if (!a || p.status === 'cancelled') continue;
    const at = ms(p.scheduledAt ?? p.plannedAt);
    if (p.status === 'failed' && !p.resolution) {
      const book = PLAYBOOK[p.failureCategory ?? 'unknown'];
      forPost(p, { kind: 'post_failed', severity: 'act', needsPerson: book.needsPerson && p.failureCategory !== 'auth_expired', title: `${where(a)}: the post of ${when(p.plannedAt)} did not go out`, whatToDo: p.pendingAttemptFor ? 'It was sent again and is being checked.' : p.failureCategory === 'auth_expired' && a.health === 'healthy' ? 'The connection works again, so the post can be sent again.' : `${book.plain}${p.resolutionPlacementId ? ' The same post is queued again.' : ''}` });
    }
    if (p.status === 'submitted' && now - at > LOST_AFTER_MS) forPost(p, { kind: 'never_published', severity: 'act', needsPerson: true, title: `${where(a)}: the post of ${when(p.plannedAt)} left the queue and never appeared`, whatToDo: 'Look at the account before anyone sends it again.' });
    if (LIVE.includes(p.status) && p.publishedAt) {
      const age = now - ms(p.publishedAt);
      if (age > 7 * DAY) continue;
      if (!p.publicUrl && age > HOUR) forPost(p, { kind: 'missing_url', severity: 'watch', needsPerson: false, title: `${where(a)}: the post of ${when(p.publishedAt)} has no public link`, whatToDo: 'The link is asked for again on every check.' });
      if (p.verification === 'not_visible') forPost(p, { kind: 'not_visible', severity: 'act', needsPerson: true, title: `${where(a)}: the post of ${when(p.publishedAt)} is reported as live but the public page does not show it`, whatToDo: 'Open the link. The platform may have hidden or removed it.' });
      if (p.scheduledAt && Math.abs(ms(p.publishedAt) - ms(p.scheduledAt)) > 30 * MINUTE) forPost(p, { kind: 'off_schedule', severity: 'watch', needsPerson: false, title: `${where(a)}: the post planned for ${when(p.scheduledAt)} went out at ${when(p.publishedAt)}`, whatToDo: 'Nothing, unless it keeps happening.' });
      if (p.analytics === 'waiting' && age > 3 * DAY) forPost(p, { kind: 'analytics_missing', severity: 'watch', needsPerson: false, title: `${where(a)}: no numbers yet for the post of ${when(p.publishedAt)}`, whatToDo: 'Numbers are asked for again on every check.' });
      const twin = ctx.rows.find((o) => o.id !== p.id && o.accountId === p.accountId && LIVE.includes(o.status) && o.publishedAt && ms(o.publishedAt) < ms(p.publishedAt!) && ms(p.publishedAt!) - ms(o.publishedAt) < 30 * DAY && sameContent(o, p));
      if (twin && age < 2 * DAY) forPost(p, { kind: 'duplicate_published', severity: 'watch', needsPerson: true, title: `${where(a)} posted the same thing twice, on ${when(twin.publishedAt!)} and ${when(p.publishedAt)}`, whatToDo: 'Delete the one with fewer views in the app, if you want only one.' });
    }
    if (p.status === 'scheduled' && at > now) {
      const twin = ctx.rows.find((o) => o.id !== p.id && o.accountId === p.accountId && sameContent(o, p)
        && ((LIVE.includes(o.status) && o.publishedAt && at - ms(o.publishedAt) < 30 * DAY) || (QUEUED.includes(o.status) && (ms(o.scheduledAt ?? o.plannedAt) < at || (ms(o.scheduledAt ?? o.plannedAt) === at && o.id < p.id)))));
      if (twin) forPost(p, { kind: 'duplicate_upcoming', severity: 'act', needsPerson: false, title: `${where(a)}: the post of ${when(iso(at))} repeats the one of ${when(twin.publishedAt ?? twin.scheduledAt ?? twin.plannedAt)}`, whatToDo: 'Swap it for another post before it goes out.' });
      else if (p.validation === 'failed' && at - now < 7 * DAY) forPost(p, { kind: 'fails_checks', severity: 'act', needsPerson: false, title: `${where(a)}: the post of ${when(iso(at))} does not pass its checks`, whatToDo: 'Fix it before it goes out. The checks are listed on the post.' });
    }
  }

  const events = limitEvents(ctx.rows);
  for (const l of ctx.limits.rolling) for (const b of limitBreaches(events, l)) {
    if (ms(b.at) <= now) continue;
    const p = ctx.rows.find((r) => r.id === b.eventId);
    const a = p && byAccount.get(p.accountId);
    if (p && a) forPost(p, { kind: 'limit_ahead', severity: 'act', needsPerson: false, title: `${where(a)}: the post of ${when(b.at)} would break the plan’s limit`, whatToDo: `${b.used} ${platformName(l.platform)} ${b.rule === 'distinct_accounts' ? 'accounts' : 'posts'} fall in the same ${l.windowHours} hours; ${b.allowed} are allowed. Move it later.` });
  }
  const pressed = ctx.rows.filter((p) => p.status === 'waiting' && ms(p.plannedAt) - now < DAY && ms(p.plannedAt) > now).length;
  if (ctx.queued >= ctx.limits.queuedPosts && pressed > 0) out.push({ key: 'queue_full:provider', kind: 'queue_full', severity: 'act', needsPerson: false, brand: null, platform: null, accountId: null, placementId: null, title: `The queue is full and ${pressed} post${pressed === 1 ? '' : 's'} due within a day cannot get in`, whatToDo: 'Give them the slot of a later post.' });
  return out;
}
