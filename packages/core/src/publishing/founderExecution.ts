/** Founder authorizes immutable packets; Halyard owns admission and its existing publisher. */
import { createHash } from 'node:crypto';
import { fitsLimits } from './limits.js';
import { limitEvents } from './recovery.js';
import { xWeightedLength } from '../adapters/preflight.js';
import { HOUR, MINUTE, ms, type Placement, type ProviderLimits, type ProviderSnapshot, type PublishingAccount } from './types.js';

export interface FounderPacket {
  id: string; brand: string; route: string; owner: string;
  experiment: { campaign: string; trackedUrl: string; publishUrl?: string;
    plan: { channel: string; format: string; copy: string } } | null;
}
export interface FounderClaim {
  claim: string; packet: FounderPacket;
  execution: { id: string; brand: string; route: string; state: string; approvedAt: string };
}
export interface FounderCalendar {
  complete: boolean; reviewedAt: string; sourceRef: string; stopAt: string;
  reservations: Array<{ id: string; accountId: string; platform: string; at: string }>;
}
export interface FounderRequest { id: string; accountId: string; at: string; calendar: FounderCalendar }
export interface FounderAdmissionContext {
  now: string; scopeStopAt: string; accounts: PublishingAccount[]; placements: Placement[]; snapshot: ProviderSnapshot; limits: ProviderLimits;
}
const brands: Record<string, { local: string; host: string }> = {
  recipefix: { local: 'recipefix', host: 'recipefix.app' }, wordcrag: { local: 'wordcrag', host: 'wordcrag.com' },
  pantry: { local: 'pantrylark', host: 'pantrylark.com' }, plantrant: { local: 'plantrant', host: 'plantrant.app' },
};
export const founderPacketDigest = (p: FounderPacket): string => createHash('sha256').update(JSON.stringify(p)).digest('hex');
export const founderPlacementKey = (id: string): string => `founder:${id}`;
export function validFounderId(id: unknown): id is string { return typeof id === 'string' && /^[a-z0-9][a-z0-9:_-]{7,99}$/.test(id); }
const validAt = (v: unknown): v is string => typeof v === 'string' && /(?:Z|[+-]\d\d:\d\d)$/.test(v) && Number.isFinite(ms(v));
export function parseFounderRequest(raw: unknown): FounderRequest {
  const x = raw as Partial<FounderRequest> | null;
  if (!x || typeof x !== 'object' || Object.keys(x).some(k => !['id', 'accountId', 'at', 'calendar'].includes(k))
    || !validFounderId(x.id) || typeof x.accountId !== 'string' || !x.accountId || !validAt(x.at)) throw new Error('invalid_founder_request');
  const c = x.calendar;
  if (!c || c.complete !== true || !validAt(c.reviewedAt) || !validAt(c.stopAt) || typeof c.sourceRef !== 'string' || !c.sourceRef.trim()
    || !Array.isArray(c.reservations) || c.reservations.length > 2000
    || c.reservations.some(r => !r || typeof r.id !== 'string' || !r.id || typeof r.accountId !== 'string' || !r.accountId || typeof r.platform !== 'string' || !validAt(r.at))) throw new Error('protected_calendar_review_required');
  return x as FounderRequest;
}

/** A successful admission is only a durable handoff. It is never a public-post receipt. */
export function admitFounderPacket(request: FounderRequest, claimed: FounderClaim, ctx: FounderAdmissionContext) {
  parseFounderRequest(request);
  const { packet: p, execution: e } = claimed;
  if (!p || !e || p.id !== request.id || e.id !== p.id || e.brand !== p.brand || e.route !== 'halyard'
    || p.route !== 'halyard' || p.owner !== 'halyard' || e.state !== 'claimed' || !claimed.claim) throw new Error('unapproved_or_mismatched_execution');
  if (!validAt(e.approvedAt) || ms(e.approvedAt) > ms(ctx.now) || ms(ctx.now) - ms(e.approvedAt) > 72 * HOUR) throw new Error('execution_approval_expired');
  const brand = brands[p.brand], exp = p.experiment;
  if (!brand || !exp || !/^growth-[a-f0-9]{24}$/.test(exp.campaign)) throw new Error('unsupported_brand_or_campaign');
  const { channel, format, copy } = exp.plan;
  const supported = channel === 'x' ? ['text', 'image', 'video'] : channel === 'youtube' ? ['video'] : ['instagram', 'tiktok'].includes(channel) ? ['image', 'video', 'carousel'] : [];
  if (!supported.includes(format) || typeof copy !== 'string' || !copy.trim()) throw new Error('unsupported_channel_or_format');
  const tracked = new URL(exp.trackedUrl);
  if (tracked.protocol !== 'https:' || tracked.hostname !== brand.host || tracked.username || tracked.password || tracked.port
    || ['utm_source', 'utm_campaign', 'utm_content'].some(k => tracked.searchParams.getAll(k).length !== 1)
    || tracked.searchParams.get('utm_source') !== channel || tracked.searchParams.get('utm_campaign') !== exp.campaign || tracked.searchParams.get('utm_content') !== 'a') throw new Error('destination_or_campaign_mismatch');
  const publishUrl = channel === 'x' ? `https://founder.isaacmineo.com/g/${exp.campaign.slice(7)}` : exp.trackedUrl;
  if (exp.publishUrl && exp.publishUrl !== publishUrl) throw new Error('immutable_publish_url_mismatch');
  const account = preflightFounderSlot(request, ctx);
  if (account.brand !== brand.local || account.platform !== channel) throw new Error('unverified_brand_account');
  const caption = `${copy.trim()}\n\n${publishUrl}`;
  if (channel === 'x' && xWeightedLength(caption) > 280) throw new Error('caption_exceeds_platform_limit');
  if (ctx.placements.some(r => r.accountId === account.id && r.caption === caption && ['waiting', 'scheduled', 'submitted', 'published', 'verified'].includes(r.status))
    || ctx.snapshot.posts.some(r => r.providerAccountId === account.providerAccountId && r.caption === caption && r.kind !== 'failed')) throw new Error('duplicate_existing_publication');
  return { key: founderPlacementKey(p.id), campaignId: exp.campaign, accountId: account.providerAccountId, provider: account.provider, brand: brand.local,
    caption, plannedAt: request.at, mediaUrls: [], category: 'founder_experiment', packetSha256: founderPacketDigest(p),
    requiresFinalMediaReview: format !== 'text', format };
}

/** Review current room and protected appointments before consuming an upstream claim. */
export function preflightFounderSlot(request: FounderRequest, ctx: FounderAdmissionContext): PublishingAccount {
  parseFounderRequest(request);
  const account = ctx.accounts.find(a => a.providerAccountId === request.accountId && a.provider === 'blotato');
  if (!account || !account.active || account.health !== 'healthy'
    || ctx.accounts.some(a => a.providerAccountId === request.accountId && a.brand !== account.brand)) throw new Error('unverified_brand_account');
  const channel = account.platform;
  if (!ctx.snapshot.accounts.some(a => a.providerAccountId === account.providerAccountId && a.platform === channel && a.connected)) throw new Error('provider_account_not_verified');
  const fresh = (at: string) => validAt(at) && ms(ctx.now) - ms(at) >= 0 && ms(ctx.now) - ms(at) <= 5 * MINUTE;
  if (!ctx.snapshot.complete || !fresh(ctx.snapshot.takenAt) || !fresh(request.calendar.reviewedAt)) throw new Error('stale_or_incomplete_calendar');
  if (ctx.snapshot.subscription.active !== true || ctx.snapshot.posts.filter(x => x.kind === 'schedule').length >= ctx.limits.queuedPosts) throw new Error('provider_capacity_unavailable');
  if (!validAt(ctx.scopeStopAt) || ms(request.calendar.stopAt) > ms(ctx.scopeStopAt)
    || ms(request.at) < ms(ctx.now) + 30 * MINUTE || ms(request.at) > ms(request.calendar.stopAt)) throw new Error('slot_lead_or_stop_boundary');
  const clock = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date(request.at));
  const minute = Number(clock.find(v => v.type === 'hour')?.value) * 60 + Number(clock.find(v => v.type === 'minute')?.value);
  if (minute < 9 * 60 || minute > 21 * 60) throw new Error('outside_owner_hours');
  const reservations = [...request.calendar.reservations,
    ...ctx.placements.filter(r => ['waiting', 'scheduled', 'submitted'].includes(r.status)).map(r => ({ id: r.id, accountId: r.accountId, platform: r.platform, at: r.scheduledAt ?? r.plannedAt })),
    ...ctx.snapshot.posts.filter(r => r.kind === 'schedule').map(r => ({ id: `provider:${r.id}`, accountId: ctx.accounts.find(a => a.providerAccountId === r.providerAccountId)?.id ?? r.providerAccountId, platform: r.platform, at: r.at }))];
  if (reservations.some(r => (r.accountId === account.id || r.accountId === account.providerAccountId) && Math.abs(ms(r.at) - ms(request.at)) < 2 * HOUR)) throw new Error('protected_slot_unavailable');
  const limitReservations = request.calendar.reservations.map(r => ({ ...r, accountId: ctx.accounts.find(a => a.providerAccountId === r.accountId)?.id ?? r.accountId }));
  if (!fitsLimits({ id: founderPlacementKey(request.id), accountId: account.id, platform: channel, at: request.at }, [...limitEvents(ctx.placements), ...limitReservations], ctx.limits)) throw new Error('rolling_account_limit');
  return account;
}
