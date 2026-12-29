/**
 * Counts from a post's own public page, for what the provider does not report or has not yet.
 *
 * Pages carry other posts' counts too, so a count is only taken where the page ties it to our post.
 * Anything else is null: unmeasured, never zero.
 *
 * YouTube: the provider reports nothing. TikTok: the same count the provider reports a day later.
 * Instagram: a stricter count that reads lower than the provider's (44 against 132 on one reel), so it
 * stands in only until the provider's arrives. X shows no count without a login.
 */
const UA = 'Mozilla/5.0 (compatible; HalyardPublishingCheck/1.0)';

export interface PublicCounts { views: number | null; likes: number | null; comments: number | null; shares: number | null }
export const PUBLIC_COUNT_PLATFORMS = ['youtube', 'tiktok', 'instagram'] as const;
const ID = { youtube: /^[\w-]{11}$/, tiktok: /^\d{5,25}$/, instagram: /^[\w-]{5,20}$/ };

export function youtubeViews(page: string, videoId: string): number | null {
  const text = page.replace(/\\x([0-9a-f]{2})/gi, (_, h: string) => String.fromCharCode(parseInt(h, 16)));
  for (const m of text.matchAll(/viewCountEntityKey":"([^"]+)".{0,700}?accessibilityText":"([\d,]+|No) views?"/g)) {
    const key = Buffer.from(m[1]!.replaceAll('%3D', '='), 'base64').toString('latin1');
    if (key.includes(videoId)) return m[2] === 'No' ? 0 : Number(m[2]!.replaceAll(',', ''));
  }
  return null;
}

const number = (text: string, pattern: RegExp): number | null => { const m = pattern.exec(text); return m ? Number(m[1]) : null; };

export function tiktokCounts(page: string, videoId: string): PublicCounts | null {
  const at = page.indexOf(`"itemStruct":{"id":"${videoId}"`);
  if (at < 0) return null;
  const stats = /"stats":\{([^{}]*)\}/.exec(page.slice(at))?.[1];
  if (!stats) return null;
  const of = (name: string): number | null => number(stats, new RegExp(`"${name}":"?(\\d+)`));
  return { views: of('playCount'), likes: of('diggCount'), comments: of('commentCount'), shares: of('shareCount') };
}

/** A picture has likes and no view count. */
export function instagramCounts(page: string, shortcode: string): PublicCounts | null {
  const text = page.replaceAll('\\', '');
  const at = text.indexOf(`"shortcode":"${shortcode}"`);
  if (at < 0) return null;
  const own = text.slice(at);
  const views = number(own, /"video_view_count":(\d+)/), likes = number(own, /"edge_(?:liked_by|media_preview_like)":\{"count":(\d+)/);
  return views === null && likes === null ? null : { views, likes, comments: number(own, /"edge_media_to_comment":\{"count":(\d+)/), shares: null };
}

export async function readPublicCounts(post: { platform: string; postId: string; url: string }, fetchImpl: typeof fetch = fetch): Promise<PublicCounts | null> {
  const { platform, postId } = post;
  if (platform !== 'youtube' && platform !== 'tiktok' && platform !== 'instagram') return null;
  if (!ID[platform].test(postId)) return null;
  // Built from the id, so a stored address can never point this somewhere else.
  const url = platform === 'youtube' ? `https://www.youtube.com/shorts/${postId}` : platform === 'instagram' ? `https://www.instagram.com/reel/${postId}/embed/captioned/`
    : /^https:\/\/www\.tiktok\.com\/@[\w.]+\/video\/\d+$/.exec(post.url)?.[0];
  if (!url) return null;
  try {
    const r = await fetchImpl(url, { headers: { 'user-agent': UA, 'accept-language': 'en-US,en' }, signal: AbortSignal.timeout(15_000) });
    if (!r.ok) return null;
    const page = await r.text();
    if (platform === 'tiktok') return tiktokCounts(page, postId);
    if (platform === 'instagram') return instagramCounts(page, postId);
    const views = youtubeViews(page, postId);
    return views === null ? null : { views, likes: null, comments: null, shares: null };
  } catch { return null; }
}
