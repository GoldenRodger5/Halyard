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
  const entities = [...text.matchAll(/viewCountEntityKey":"([^"]+)"/g)];
  for (const [i, m] of entities.entries()) {
    const key = Buffer.from(m[1]!.replaceAll('%3D', '='), 'base64').toString('latin1');
    if (!key.includes(`\u0012\u000b${videoId}`)) continue;
    const end = Math.min((m.index ?? 0) + m[0].length + 700, entities[i + 1]?.index ?? text.length);
    const label = /accessibilityText":"([\d,]+|No) views?"/.exec(text.slice((m.index ?? 0) + m[0].length, end));
    if (label) return label[1] === 'No' ? 0 : Number(label[1]!.replaceAll(',', ''));
  }
  return null;
}

const count = (v: unknown): number | null => typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : null;
/** Parse the bounded containing object, never metrics belonging to the next recommendation. */
function ownObject(text: string, key: string, value: string): Record<string, unknown> | null {
  const identity = `"${key}":"${value}"`, at = text.indexOf(identity);
  if (at < 0) return null;
  let before = at;
  for (let tries = 0; tries < 64; tries++) {
    const start = text.lastIndexOf('{', before);
    if (start < 0) return null;
    let depth = 0, quoted = false, escaped = false;
    for (let i = start; i < Math.min(text.length, start + 2_000_000); i++) {
      const c = text[i];
      if (quoted) { if (escaped) escaped = false; else if (c === '\\') escaped = true; else if (c === '"') quoted = false; continue; }
      if (c === '"') quoted = true;
      else if (c === '{') depth++;
      else if (c === '}' && --depth === 0) {
        if (i >= at) { try { const object = JSON.parse(text.slice(start, i + 1)) as Record<string, unknown>; if (object[key] === value) return object; } catch { /* Unreadable is unavailable. */ } }
        break;
      }
    }
    before = start - 1;
  }
  return null;
}

export function tiktokCounts(page: string, videoId: string): PublicCounts | null {
  const own = ownObject(page, 'id', videoId);
  const stats = own?.stats as Record<string, unknown> | undefined;
  if (!stats || typeof stats !== 'object') return null;
  const of = (name: string): number | null => count(stats[name]);
  return { views: of('playCount'), likes: of('diggCount'), comments: of('commentCount'), shares: of('shareCount') };
}

/** A picture has likes and no view count. */
export function instagramCounts(page: string, shortcode: string): PublicCounts | null {
  const text = page.replaceAll('\\', '');
  const own = ownObject(text, 'shortcode', shortcode);
  if (!own) return null;
  const nestedCount = (key: string) => count((own[key] as { count?: unknown } | undefined)?.count);
  const views = count(own.video_view_count), likes = nestedCount('edge_liked_by') ?? nestedCount('edge_media_preview_like');
  return views === null && likes === null ? null : { views, likes, comments: nestedCount('edge_media_to_comment'), shares: null };
}

export async function readPublicCounts(post: { platform: string; postId: string; url: string }, fetchImpl: typeof fetch = fetch): Promise<PublicCounts | null> {
  const { platform, postId } = post;
  if (platform !== 'youtube' && platform !== 'tiktok' && platform !== 'instagram') return null;
  if (!ID[platform].test(postId)) return null;
  // Built from the id, so a stored address can never point this somewhere else.
  const url = platform === 'youtube' ? `https://www.youtube.com/shorts/${postId}` : platform === 'instagram' ? `https://www.instagram.com/reel/${postId}/embed/captioned/`
    : /^https:\/\/www\.tiktok\.com\/@[\w.]+\/video\/\d+$/.exec(post.url)?.[0];
  if (!url) return null;
  if (platform === 'tiktok' && url.split('/').at(-1) !== postId) return null;
  try {
    const r = await fetchImpl(url, { redirect: 'error', headers: { 'user-agent': UA, 'accept-language': 'en-US,en' }, signal: AbortSignal.timeout(15_000) });
    if (!r.ok) return null;
    const page = await r.text();
    if (page.length > 8_000_000) return null;
    if (platform === 'tiktok') return tiktokCounts(page, postId);
    if (platform === 'instagram') return instagramCounts(page, postId);
    const views = youtubeViews(page, postId);
    return views === null ? null : { views, likes: null, comments: null, shares: null };
  } catch { return null; }
}
