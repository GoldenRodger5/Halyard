/**
 * Checks before a post goes out. An `unknown` is reported as unknown: a check that could not run has
 * not passed (CLAUDE.md, gotcha 6), and it does not block either, because it is not evidence of a fault.
 */
import { PLATFORM_RULES } from './platformRules.js';
import { xWeightedLength } from '../adapters/preflight.js';
import { sameContent } from './content.js';
import { fitsLimits } from './limits.js';
import { limitEvents } from './recovery.js';
import { DAY, LIVE, QUEUED, ms, type Finding, type Placement, type ProviderLimits, type PublishingAccount } from './types.js';

export interface MediaFacts {
  url: string; reachable: boolean | null; error: string | null; bytes: number | null; mediaType: string | null;
  width: number | null; height: number | null; durationS: number | null; videoCodec: string | null; hasAudio: boolean | null;
}
export interface ValidateContext {
  now: string;
  account: PublishingAccount | undefined;
  media: Map<string, MediaFacts>;
  others: Placement[];
  limits: ProviderLimits;
  subscriptionActive: boolean | null;
}

export function validatePlacement(p: Placement, ctx: ValidateContext): Finding[] {
  const out: Finding[] = [];
  const add = (level: Finding['level'], code: string, message: string): void => { out.push({ level, code, message }); };
  const rules = PLATFORM_RULES[p.platform];
  const a = ctx.account;

  // ── Who it goes to ──
  if (!a) add('error', 'account_missing', 'The account is not on the ledger.');
  else {
    if (a.platform !== p.platform) add('error', 'wrong_platform', `The post is for ${p.platform} but the account is on ${a.platform}.`);
    if (a.brand !== p.brand) add('error', 'wrong_brand', `The post is for ${p.brand} but the account belongs to ${a.brand}.`);
    if (a.health === 'needs_reconnect' || a.health === 'disconnected') add('error', 'account_not_connected', a.healthEvidence ?? 'The account is not connected.');
    else if (a.health === 'unknown') add('unknown', 'account_health_unknown', 'Nothing has been posted here recently, so the connection is not proven.');
  }
  if (ctx.subscriptionActive === false) add('error', 'subscription_inactive', 'The publishing subscription is not active.');
  if (p.approval !== 'approved') add('error', 'not_approved', p.approval === 'needs_changes' ? 'Changes were asked for.' : 'Waiting for approval.');

  // ── What it says ──
  if (!rules) add('unknown', 'platform_unknown', `There are no rules for ${p.platform} yet.`);
  else {
    const length = p.platform === 'x' ? xWeightedLength(p.caption) : [...p.caption].length;
    if (length > rules.captionMax) add('error', 'caption_too_long', `The caption is ${length} characters; the limit is ${rules.captionMax}.`);
    const tags = p.caption.match(/#[\p{L}\p{N}_]+/gu)?.length ?? 0;
    if (tags > rules.hashtagsMax) add('error', 'too_many_hashtags', `${tags} hashtags; the limit is ${rules.hashtagsMax}.`);
    if (/\{\w+\}|\bTODO\b|\bundefined\b|lorem ipsum/i.test(p.caption)) add('error', 'placeholder_text', 'The caption still has placeholder text.');
    if (rules.mediaRequired && p.mediaUrls.length === 0) add('error', 'media_missing', 'This platform needs a film or picture.');
    if (p.mediaUrls.length > rules.mediaMax) add('error', 'too_much_media', `${p.mediaUrls.length} files; the limit is ${rules.mediaMax}.`);
    for (const key of rules.requiredSettings) if (p.settings[key] === undefined && Object.keys(p.settings).length > 0) add('error', 'setting_missing', `The setting "${key}" is missing.`);
    if (p.platform === 'youtube') {
      const title = String(p.settings.title ?? p.title ?? '');
      if (Object.keys(p.settings).length > 0 && !title) add('error', 'title_missing', 'YouTube needs a title.');
      if (title.length > 100 || /[<>]/.test(title)) add('error', 'title_invalid', 'The YouTube title is over 100 characters or has < or >.');
      if (p.settings.privacyStatus && p.settings.privacyStatus !== 'public') add('warning', 'not_public', `YouTube visibility is ${String(p.settings.privacyStatus)}.`);
    }
    if (p.platform === 'tiktok' && p.settings.privacyLevel && p.settings.privacyLevel !== 'PUBLIC_TO_EVERYONE') add('warning', 'not_public', 'TikTok visibility is not public.');
    if (p.platform === 'tiktok' && p.settings.isDraft === true) add('warning', 'draft_only', 'This would only be saved as a TikTok draft.');
    // AI narration and generated pictures need the platform's label. Off is a choice someone must have made.
    if (rules.aiSetting && p.mediaUrls.length > 0 && Object.keys(p.settings).length > 0 && p.settings[rules.aiSetting] !== true) add('warning', 'ai_label_off', 'The AI label is off. Turn it on if the voice or pictures are made with AI.');
  }

  // ── The files ──
  for (const [i, url] of p.mediaUrls.entries()) {
    const m = ctx.media.get(url);
    const name = p.mediaUrls.length > 1 ? `File ${i + 1}` : 'The file';
    if (!m || m.reachable === null) { add('unknown', 'media_unchecked', `${name} has not been checked yet.`); continue; }
    if (!m.reachable) { add('error', 'media_unreachable', `${name} cannot be opened (${m.error ?? 'no reason given'}).`); continue; }
    if (!rules) continue;
    if (m.durationS !== null && m.videoCodec) {
      const v = rules.video;
      if (m.durationS < v.minS || m.durationS > v.maxS) add('error', 'video_length', `${name} is ${Math.round(m.durationS)} seconds; ${p.platform} takes ${v.minS} to ${v.maxS}.`);
      if (m.bytes !== null && m.bytes > v.maxBytes) add('error', 'file_too_large', `${name} is ${Math.round(m.bytes / 1e6)} MB; the limit is ${Math.round(v.maxBytes / 1e6)} MB.`);
      if (!v.codecs.includes(m.videoCodec)) add('error', 'video_codec', `${name} uses ${m.videoCodec}; ${p.platform} takes ${v.codecs.join(' or ')}.`);
      if (m.width && m.height) {
        if (Math.min(m.width, m.height) < 540) add('warning', 'low_resolution', `${name} is only ${m.width} by ${m.height}.`);
        if (rules.vertical && m.width / m.height > 0.7) add('warning', 'not_vertical', `${name} is ${m.width} by ${m.height}, not upright.`);
      }
      if (m.hasAudio === false) add('warning', 'no_sound', `${name} has no sound.`);
    } else if (m.width && m.height && rules.imageRatio) {
      const r = m.width / m.height;
      if (r < rules.imageRatio.min - 0.01 || r > rules.imageRatio.max + 0.01) add('error', 'image_ratio', `${name} is ${m.width} by ${m.height}, a shape ${p.platform} refuses.`);
    } else if (m.width === null && m.durationS === null) add('unknown', 'media_unprobed', `${name} opens, but its size and length have not been read.`);
  }

  // ── What else is going out ──
  const at = p.scheduledAt ?? p.plannedAt;
  const twin = ctx.others.find((o) => o.id !== p.id && o.accountId === p.accountId && sameContent(o, p)
    && ((LIVE.includes(o.status) && o.publishedAt !== null && ms(ctx.now) - ms(o.publishedAt) < 30 * DAY) || QUEUED.includes(o.status) || (o.status === 'waiting' && p.status !== 'waiting')));
  if (twin) add('error', LIVE.includes(twin.status) ? 'already_posted' : 'duplicate_queued', LIVE.includes(twin.status) ? 'This account already posted this in the last 30 days.' : 'The same post is queued twice on this account.');
  if (!fitsLimits({ id: p.id, accountId: p.accountId, platform: p.platform, at }, limitEvents(ctx.others.filter((o) => o.id !== p.id)), ctx.limits)) add('error', 'over_plan_limit', 'This time breaks the plan’s limit of accounts in 24 hours.');
  return out;
}

export const validationState = (f: Finding[]): 'passed' | 'warning' | 'failed' =>
  f.some((x) => x.level === 'error') ? 'failed' : f.length > 0 ? 'warning' : 'passed';
