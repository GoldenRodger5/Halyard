/**
 * H5. Everything a platform cannot take, or that Halyard has not qualified,
 * is refused HERE, before any network call, with a named reason the operator
 * can read. Nothing is truncated, dropped or defaulted to something wider.
 *
 * Every adapter (direct and unified) calls `preflightPublish` first, so the two
 * transports cannot disagree about what Halyard is willing to send.
 *
 * Limits are quoted from the providers' own documentation (read 2026-12-08):
 *  - X media upload: https://docs.x.com/x-api/media/quickstart/media-upload-chunked
 *    (tweet_image 5 MB; video must use INIT/APPEND/FINALIZE/STATUS), and
 *    https://docs.x.com/fundamentals/counting-characters (weighted 280).
 *  - Instagram content publishing:
 *    https://developers.facebook.com/docs/instagram-platform/content-publishing/
 *    and the media reference
 *    https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media
 *    (Reels 3 s to 15 min, 300 MB, ratio 0.01:1 to 10:1; image JPEG only,
 *    8 MB, ratio 4:5 to 1.91:1; carousel up to 20 children; is_ai_generated is
 *    not allowed on carousel children).
 *  - TikTok: https://developers.tiktok.com/doc/content-posting-api-reference-direct-post
 *    (unaudited clients are restricted to private viewing).
 *  - Blotato: https://help.blotato.com/api/publish-post (no idempotency key
 *    documented; YouTube privacyStatus is required).
 */
import { PublishError, composeCaption, type PlatformConstraints, type PublishAsset, type PublishItem } from './types.js';

/** A refusal made before any network call. Permanent: waiting does not change it. */
export class PreflightRejection extends PublishError {
  constructor(code: string, message: string) {
    super(`${code}: ${message}`, 'permanent');
    this.name = 'PreflightRejection';
    this.code = code;
  }
}

const reject = (code: string, message: string): never => {
  throw new PreflightRejection(code, message);
};

export interface PreflightContext {
  transport: 'direct' | 'unified';
  /** Unified only: whether the provider has been verified to post PUBLICLY on this platform. */
  providerPublishesPublicly?: boolean;
}

// ── limits, each with its source above ────────────────────────────────────
export const X_MAX_IMAGES = 4;
export const X_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const X_IMAGE_FORMATS = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const X_WEIGHTED_LIMIT = 280;

export const IG_REEL_MIN_SECONDS = 3;
export const IG_REEL_MAX_SECONDS = 900;
export const IG_VIDEO_MAX_BYTES = 300 * 1024 * 1024;
export const IG_REEL_RATIO_MIN = 0.01;
export const IG_REEL_RATIO_MAX = 10;
export const IG_IMAGE_MAX_BYTES = 8 * 1024 * 1024;
export const IG_IMAGE_RATIO_MIN = 4 / 5;
export const IG_IMAGE_RATIO_MAX = 1.91;
export const IG_CAROUSEL_MIN = 2;
export const IG_CAROUSEL_MAX = 20;

export const BLUESKY_BLOB_MAX_BYTES = 1_000_000;
export const BLUESKY_MAX_IMAGES = 4;

/**
 * TikTok's content-posting audit status for Halyard's own developer app.
 * While false, every direct post must be SELF_ONLY. Flip only in a reviewed
 * commit that cites the audit approval; never from configuration.
 */
export const TIKTOK_APP_AUDITED = false;

/** X counts most CJK and emoji code points as 2. https://docs.x.com/fundamentals/counting-characters */
export function xWeightedLength(text: string): number {
  let total = 0;
  for (const ch of text.normalize('NFC')) {
    const cp = ch.codePointAt(0)!;
    const light = cp <= 0x10ff || (cp >= 0x2000 && cp <= 0x200d) || (cp >= 0x2010 && cp <= 0x201f) || (cp >= 0x2032 && cp <= 0x2037);
    total += light ? 1 : 2;
  }
  return total;
}

/** The caption exactly as composed, or a refusal. composeCaption's silent slice never runs. */
export function composeCaptionStrict(
  item: PublishItem,
  constraints: PlatformConstraints,
  measure: (text: string) => number = (t) => [...t].length,
): { text: string; linkForReply?: string } {
  const composed = composeCaption(item, { ...constraints, maxChars: Number.MAX_SAFE_INTEGER });
  const length = measure(composed.text);
  if (length > constraints.maxChars) {
    reject(`${item.platform}_text_too_long`, `the ${item.platform} caption is ${length} characters and the limit is ${constraints.maxChars}. It was not truncated; shorten the copy and re-approve.`);
  }
  return composed;
}

const ratioOf = (a: PublishAsset): number | null => (a.width && a.height ? a.width / a.height : null);
const videos = (assets: PublishAsset[]) => assets.filter((a) => a.kind === 'video');
const images = (assets: PublishAsset[]) => assets.filter((a) => a.kind === 'image');

function noAudioAssets(platform: string, assets: PublishAsset[]): void {
  if (assets.some((a) => a.kind === 'audio')) reject(`${platform}_audio_asset_unsupported`, `${platform} cannot take a standalone audio asset.`);
}

// ── X ─────────────────────────────────────────────────────────────────────
function preflightX(item: PublishItem, assets: PublishAsset[], constraints: PlatformConstraints): void {
  noAudioAssets('x', assets);
  if (videos(assets).length > 0) {
    reject('x_video_unqualified', 'X video is not qualified. Video needs the chunked INIT/APPEND/FINALIZE/STATUS upload with a processing poll, which Halyard has not implemented or rehearsed. Publish text or up to four images only.');
  }
  const imgs = images(assets);
  if (imgs.length > X_MAX_IMAGES) reject('x_too_many_images', `${imgs.length} images attached; X takes at most ${X_MAX_IMAGES}. Nothing was dropped.`);
  for (const a of imgs) {
    if (!(X_IMAGE_FORMATS as readonly string[]).includes(a.mimeType)) reject('x_image_format_unsupported', `asset ${a.id} is ${a.mimeType}; X images must be JPEG, PNG or WebP (animated GIF is not qualified).`);
    if (a.bytes !== undefined && a.bytes > X_IMAGE_MAX_BYTES) reject('x_image_too_large', `asset ${a.id} is ${a.bytes} bytes; X images are limited to ${X_IMAGE_MAX_BYTES}.`);
  }
  const { text } = composeCaptionStrict(item, constraints, xWeightedLength);
  if (!text.trim() && imgs.length === 0) reject('x_empty_post', 'an X post needs text or an image.');
}

// ── Instagram ─────────────────────────────────────────────────────────────
function checkIgImage(a: PublishAsset): void {
  if (a.mimeType !== 'image/jpeg') reject('instagram_image_format_unsupported', `asset ${a.id} is ${a.mimeType}; Instagram accepts JPEG only. Export the slide as JPEG and re-approve.`);
  if (a.bytes !== undefined && a.bytes > IG_IMAGE_MAX_BYTES) reject('instagram_image_too_large', `asset ${a.id} is ${a.bytes} bytes; the limit is ${IG_IMAGE_MAX_BYTES}.`);
  const r = ratioOf(a);
  if (r === null) reject('instagram_image_dimensions_unknown', `asset ${a.id} has no width and height, so its aspect ratio cannot be checked.`);
  else if (r < IG_IMAGE_RATIO_MIN - 1e-6 || r > IG_IMAGE_RATIO_MAX + 1e-6) reject('instagram_image_aspect_ratio', `asset ${a.id} is ${r.toFixed(3)}:1; Instagram images must be between 4:5 and 1.91:1.`);
}
function checkIgVideo(a: PublishAsset): void {
  if (a.durationSeconds === undefined) reject('instagram_duration_unknown', `video ${a.id} has no known duration.`);
  else if (a.durationSeconds < IG_REEL_MIN_SECONDS || a.durationSeconds > IG_REEL_MAX_SECONDS) reject('instagram_reel_duration', `video ${a.id} is ${a.durationSeconds}s; Reels must be ${IG_REEL_MIN_SECONDS} to ${IG_REEL_MAX_SECONDS} seconds.`);
  if (a.bytes !== undefined && a.bytes > IG_VIDEO_MAX_BYTES) reject('instagram_video_too_large', `video ${a.id} is ${a.bytes} bytes; the limit is ${IG_VIDEO_MAX_BYTES}.`);
  const r = ratioOf(a);
  if (r === null) reject('instagram_video_dimensions_unknown', `video ${a.id} has no width and height.`);
  else if (r < IG_REEL_RATIO_MIN || r > IG_REEL_RATIO_MAX) reject('instagram_reel_aspect_ratio', `video ${a.id} is ${r.toFixed(3)}:1; Reels must be between 0.01:1 and 10:1.`);
}
function preflightInstagram(item: PublishItem, assets: PublishAsset[], constraints: PlatformConstraints): void {
  noAudioAssets('instagram', assets);
  if (assets.length === 0) reject('instagram_media_required', 'Instagram requires media; a text-only post is not possible.');
  composeCaptionStrict(item, constraints);
  if (item.format === 'carousel') {
    if (assets.length < IG_CAROUSEL_MIN) reject('instagram_carousel_too_few', `a carousel needs at least ${IG_CAROUSEL_MIN} children; ${assets.length} attached.`);
    if (assets.length > IG_CAROUSEL_MAX) reject('instagram_carousel_too_many', `a carousel takes at most ${IG_CAROUSEL_MAX} children; ${assets.length} attached. Nothing was dropped.`);
    for (const a of assets) (a.kind === 'video' ? checkIgVideo : checkIgImage)(a);
    const ratios = assets.map(ratioOf).filter((r): r is number => r !== null);
    if (ratios.some((r) => Math.abs(r - ratios[0]!) / ratios[0]! > 0.005)) reject('instagram_carousel_mixed_aspect', 'carousel children do not share the first child\'s aspect ratio; Instagram would crop them.');
    return;
  }
  if (assets.length !== 1) reject('instagram_multi_asset_unsupported', `a ${item.format} post carries exactly one asset; ${assets.length} attached. Nothing was dropped.`);
  const only = assets[0]!;
  if (item.format === 'video') {
    if (only.kind !== 'video') reject('instagram_format_mismatch', 'a video post needs a video asset.');
    checkIgVideo(only);
  } else if (only.kind === 'video') {
    checkIgVideo(only);
  } else {
    checkIgImage(only);
  }
}

// ── Threads ───────────────────────────────────────────────────────────────
function preflightThreads(item: PublishItem, assets: PublishAsset[], constraints: PlatformConstraints): void {
  noAudioAssets('threads', assets);
  composeCaptionStrict(item, constraints);
  if (assets.length > 1 || item.format === 'carousel') {
    reject('threads_multi_asset_unsupported', `Threads cannot carry ${assets.length} assets in this transport; only the first would post. Nothing was dropped.`);
  }
}

// ── TikTok ────────────────────────────────────────────────────────────────
export type TikTokDeliveryMode = 'draft' | 'direct';
export function tiktokDeliveryMode(item: PublishItem): TikTokDeliveryMode {
  const mode = (item.tiktokOptions as { deliveryMode?: unknown } | null | undefined)?.deliveryMode;
  if (mode !== 'draft' && mode !== 'direct') {
    reject('tiktok_delivery_mode_missing', 'choose draft (creator inbox) or direct post explicitly; Halyard will not pick one.');
  }
  return mode as TikTokDeliveryMode;
}
function preflightTikTok(item: PublishItem, assets: PublishAsset[], ctx: PreflightContext, constraints: PlatformConstraints): void {
  noAudioAssets('tiktok', assets);
  const options = item.tiktokOptions;
  if (!options) reject('tiktok_options_missing', 'the creator must choose visibility and interaction settings first.');
  const privacy = options!.privacyLevel;
  if (!privacy) reject('tiktok_privacy_missing', 'privacy level must be chosen explicitly; it is never defaulted.');
  const mode = tiktokDeliveryMode(item);
  const publicLevel = privacy !== 'SELF_ONLY';
  if (mode === 'direct' && publicLevel) {
    const allowed = ctx.transport === 'direct' ? TIKTOK_APP_AUDITED : ctx.providerPublishesPublicly === true;
    if (!allowed) reject('tiktok_public_unaudited', `${privacy} is refused: the TikTok app is unaudited, so every direct post must be SELF_ONLY until the audit is recorded in code.`);
  }
  if (ctx.transport === 'direct' && item.format === 'carousel') reject('tiktok_direct_carousel_unimplemented', 'the direct TikTok adapter posts video only; photo carousels are not implemented.');
  const vids = videos(assets);
  if (item.format !== 'carousel' && vids.length !== 1) reject('tiktok_video_required', `a TikTok video post needs exactly one video asset; ${vids.length} attached.`);
  for (const v of vids) {
    if (v.durationSeconds !== undefined && constraints.video && (v.durationSeconds < constraints.video.minSeconds || v.durationSeconds > constraints.video.maxSeconds)) {
      reject('tiktok_duration', `video ${v.id} is ${v.durationSeconds}s; TikTok needs ${constraints.video.minSeconds} to ${constraints.video.maxSeconds} seconds.`);
    }
  }
  composeCaptionStrict(item, constraints);
}

// ── YouTube (unified transport policy; direct has validateYouTubeUpload) ───
export type YouTubePrivacy = 'private' | 'unlisted' | 'public';
/** Private unless a caller explicitly said otherwise. Never defaulted to public. */
export function youtubePrivacyFor(item: PublishItem): YouTubePrivacy {
  const p = item.privacyStatus;
  if (p === undefined || p === null) return 'private';
  if (p === 'private' || p === 'unlisted' || p === 'public') return p;
  return reject('youtube_privacy_invalid', `unknown privacy status ${JSON.stringify(p)}.`);
}
function preflightYouTube(item: PublishItem, assets: PublishAsset[], ctx: PreflightContext): void {
  if (videos(assets).length !== 1 || assets.length !== 1) reject('youtube_single_video_required', `YouTube takes exactly one video; ${assets.length} assets attached.`);
  const privacy = youtubePrivacyFor(item);
  if (privacy === 'public' && ctx.transport === 'unified' && ctx.providerPublishesPublicly !== true) {
    reject('youtube_public_unqualified', 'public YouTube visibility was requested but public posting is not verified on the unified provider. Use private.');
  }
}

// ── Pinterest, Bluesky: reject, never drop ─────────────────────────────────
function preflightPinterest(assets: PublishAsset[]): void {
  noAudioAssets('pinterest', assets);
  if (videos(assets).length > 0) reject('pinterest_video_unsupported', 'Pinterest video pins are not implemented: the adapter would send a Halyard asset id as a Pinterest media id.');
  if (assets.length > 1) reject('pinterest_multi_asset_unsupported', `a pin carries one image; ${assets.length} attached. Nothing was dropped.`);
}
function preflightBluesky(item: PublishItem, assets: PublishAsset[], constraints: PlatformConstraints): void {
  if (videos(assets).length > 0) reject('bluesky_video_unsupported', 'Bluesky video is not implemented; the post would silently become text only.');
  noAudioAssets('bluesky', assets);
  if (assets.length > BLUESKY_MAX_IMAGES) reject('bluesky_too_many_images', `${assets.length} images attached; Bluesky takes ${BLUESKY_MAX_IMAGES}. Nothing was dropped.`);
  for (const a of assets) if (a.bytes !== undefined && a.bytes > BLUESKY_BLOB_MAX_BYTES) reject('bluesky_image_too_large', `asset ${a.id} is ${a.bytes} bytes; Bluesky blobs are limited to ${BLUESKY_BLOB_MAX_BYTES}.`);
  void item; void constraints;
}

/** Throws a `PreflightRejection` for anything unsupported. Returns nothing: it only refuses. */
export function preflightPublish(
  item: PublishItem,
  assets: PublishAsset[],
  ctx: PreflightContext,
  constraints: PlatformConstraints,
): void {
  switch (item.platform) {
    case 'x': return preflightX(item, assets, constraints);
    case 'instagram': return preflightInstagram(item, assets, constraints);
    case 'threads': return preflightThreads(item, assets, constraints);
    case 'tiktok': return preflightTikTok(item, assets, ctx, constraints);
    case 'youtube': return preflightYouTube(item, assets, ctx);
    case 'pinterest': return preflightPinterest(assets);
    case 'bluesky': return preflightBluesky(item, assets, constraints);
  }
}

/**
 * One deterministic key per placement and exact approved snapshot. Providers do
 * not honour it (Blotato documents no idempotency key), so Halyard enforces it
 * itself: the `publications` claim row is unique per (content item, account) and
 * is KEPT after an ambiguous response, so a retry meets the claim and stops.
 */
export function placementIdempotencyKey(input: { contentItemId: string; accountId: string; snapshotSha256: string }): string {
  return `halyard:publish:${input.contentItemId}:${input.accountId}:${input.snapshotSha256.slice(0, 16)}`;
}
