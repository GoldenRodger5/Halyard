/** Is this the same post? Used for duplicate checks, never for deciding who a post belongs to. */
import { createHash } from 'node:crypto';

export const captionSha256 = (caption: string): string => createHash('sha256').update(caption, 'utf8').digest('hex');

/** Words only: case, punctuation, emoji, links and hashtags do not make a post new. */
export function normalizeCaption(caption: string): string {
  return caption
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/#[\p{L}\p{N}_]+/gu, ' ')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export interface Content { caption: string; mediaFingerprint: string | null; mediaUrls: string[] }

/**
 * The media decides. A provider copies a film to a new address each time it is queued, so an
 * address proves sameness but never difference; the fingerprint proves both.
 *
 * Captions alone only count when they are word-for-word equal: a daily game's captions differ by
 * one word ("Can you take WHEAT down to one letter?") and are different posts.
 */
export function sameContent(a: Content, b: Content): boolean {
  if (a.mediaFingerprint && b.mediaFingerprint && a.mediaFingerprint === b.mediaFingerprint) return true;
  if (a.mediaUrls.length > 0 && a.mediaUrls.join('|') === b.mediaUrls.join('|')) return true;
  const words = normalizeCaption(a.caption);
  return words.split(' ').length >= 4 && words === normalizeCaption(b.caption);
}

/** One value for a post's media, in order. Null until every file has been read. */
export function combineFingerprints(parts: Array<string | null | undefined>): string | null {
  if (parts.length === 0 || parts.some((p) => !p)) return null;
  return parts.length === 1 ? parts[0]! : `set:${createHash('sha256').update(parts.join('|')).digest('hex').slice(0, 40)}`;
}

/** Words that tie a post to a day or to its place in a story, so a machine must not move it. */
export function isTiedToADay(caption: string): boolean {
  return /\b(today|tonight|tomorrow|yesterday|this (morning|afternoon|evening|weekend)|day \d+|(mon|tues|wednes|thurs|fri|satur|sun)day|christmas|new year'?s?)\b/i.test(caption);
}
