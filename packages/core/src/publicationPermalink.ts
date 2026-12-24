/**
 * Is this link really the post the operator says it is?
 *
 * A reconciliation records "published" on the strength of a link an operator pasted. A link to
 * someone else's post, to another platform's host, or with a different id than the one typed
 * would record a post that is not ours and then measure it. So a permalink must (a) be on the
 * platform's own host, (b) carry the expected account where the platform puts the account in
 * the path, and (c) yield a post id equal to any id supplied beside it.
 *
 * Shapes are the public URL forms of each platform. They are patterns, not a claim that the
 * platform will never change them; an unrecognised shape is REFUSED (`permalink_shape_unrecognized`),
 * never accepted, and the operator can record the post id alone.
 *
 * What the id means per platform (VERIFIED in the adapters' permalink output, not guessed):
 *  - x:        numeric post id, equals `platform_post_id`.
 *  - tiktok:   numeric video id, equals the id TikTok reports once public.
 *  - youtube:  the 11 character video id, equals `platform_post_id`.
 *  - instagram, threads: the URL carries a SHORTCODE. The API's own media id is a different,
 *    numeric value, and this module does not convert between them. The operator supplies the
 *    shortcode (or the link alone); a numeric id beside an Instagram link is refused as a mismatch.
 *    Metrics keyed by the Graph media id will then be recorded unavailable, not wrong.
 */

export type PermalinkCode =
  | 'permalink_not_https'
  | 'permalink_platform_unsupported'
  | 'permalink_host_mismatch'
  | 'permalink_shape_unrecognized'
  | 'permalink_account_mismatch'
  | 'permalink_post_id_mismatch';

export class PermalinkRefused extends Error {
  constructor(readonly code: PermalinkCode, message: string) {
    super(message);
    this.name = 'PermalinkRefused';
  }
}

export interface PermalinkExpectation {
  platform: string;
  permalink: string;
  /** The account's handle as stored (with or without an "@"). */
  handle: string;
  /** The platform user id as stored, where there is one. */
  platformUserId?: string | null;
  /** A post id the operator also supplied; must equal the one in the link. */
  suppliedPostId?: string | null;
}

export interface ValidatedPermalink {
  host: string;
  /** The post id as the link states it. */
  postId: string;
  /**
   * True only when the link's PATH carried an account and it matched. False when the platform
   * does not put the account in this link shape (a bare YouTube watch link, `instagram.com/p/x`).
   */
  accountVerified: boolean;
}

const HOSTS: Record<string, readonly string[]> = {
  x: ['x.com', 'www.x.com', 'mobile.x.com', 'twitter.com', 'www.twitter.com', 'mobile.twitter.com'],
  instagram: ['instagram.com', 'www.instagram.com'],
  tiktok: ['tiktok.com', 'www.tiktok.com', 'm.tiktok.com'],
  youtube: ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'],
  threads: ['threads.net', 'www.threads.net', 'threads.com', 'www.threads.com'],
};
export const PERMALINK_PLATFORMS: readonly string[] = Object.keys(HOSTS);

const norm = (s: string): string => s.trim().replace(/^@/, '').toLowerCase();

interface Shape { accountSegment: string | null; id: string }

function parseX(path: string[]): Shape | null {
  // /{handle|userId}/status/{id}      /i/status/{id}      /i/web/status/{id}
  if (path.length === 3 && path[1] === 'status' && /^\d{1,25}$/.test(path[2]!)) return { accountSegment: path[0] === 'i' ? null : path[0]!, id: path[2]! };
  if (path.length === 4 && path[0] === 'i' && path[1] === 'web' && path[2] === 'status' && /^\d{1,25}$/.test(path[3]!)) return { accountSegment: null, id: path[3]! };
  return null;
}
function parseInstagram(path: string[]): Shape | null {
  // /p|reel|reels|tv/{code}     /{username}/p|reel|tv/{code}
  const kinds = ['p', 'reel', 'reels', 'tv'];
  const code = /^[A-Za-z0-9_-]{5,40}$/;
  if (path.length === 2 && kinds.includes(path[0]!) && code.test(path[1]!)) return { accountSegment: null, id: path[1]! };
  if (path.length === 3 && kinds.includes(path[1]!) && code.test(path[2]!)) return { accountSegment: path[0]!, id: path[2]! };
  return null;
}
function parseTikTok(path: string[]): Shape | null {
  // /@{handle}/video/{id}    /@{handle}/photo/{id}
  if (path.length === 3 && path[0]!.startsWith('@') && (path[1] === 'video' || path[1] === 'photo') && /^\d{8,25}$/.test(path[2]!)) return { accountSegment: path[0]!, id: path[2]! };
  return null;
}
function parseThreads(path: string[]): Shape | null {
  // /@{handle}/post/{code}
  if (path.length === 3 && path[0]!.startsWith('@') && path[1] === 'post' && /^[A-Za-z0-9_-]{5,40}$/.test(path[2]!)) return { accountSegment: path[0]!, id: path[2]! };
  return null;
}
function parseYouTube(host: string, path: string[], query: URLSearchParams): Shape | null {
  const id = /^[A-Za-z0-9_-]{11}$/;
  if (host === 'youtu.be') return path.length === 1 && id.test(path[0]!) ? { accountSegment: null, id: path[0]! } : null;
  if (path.length === 1 && path[0] === 'watch') { const v = query.get('v'); return v && id.test(v) ? { accountSegment: null, id: v } : null; }
  if (path.length === 2 && (path[0] === 'shorts' || path[0] === 'live') && id.test(path[1]!)) return { accountSegment: null, id: path[1]! };
  return null;
}

/** Validate one permalink against the expected platform, account and any supplied post id. */
export function validatePermalink(expect: PermalinkExpectation): ValidatedPermalink {
  const platform = expect.platform.toLowerCase();
  const link = expect.permalink.trim();
  let url: URL;
  try { url = new URL(link); } catch { throw new PermalinkRefused('permalink_not_https', `"${link.slice(0, 80)}" is not a link.`); }
  if (url.protocol !== 'https:' || link.length > 2000 || url.username || url.password) {
    throw new PermalinkRefused('permalink_not_https', `"${link.slice(0, 80)}" is not a plain https link to the post.`);
  }
  const hosts = HOSTS[platform];
  if (!hosts) throw new PermalinkRefused('permalink_platform_unsupported', `There are no permalink rules for ${platform}; record the platform post id alone.`);
  const host = url.hostname.toLowerCase();
  if (!hosts.includes(host)) throw new PermalinkRefused('permalink_host_mismatch', `${host} is not a ${platform} host (expected ${hosts.join(', ')}).`);

  let path: string[];
  try { path = url.pathname.split('/').filter(Boolean).map((s) => decodeURIComponent(s)); } catch { throw new PermalinkRefused('permalink_shape_unrecognized', 'The link path is not valid.'); }
  const shape =
    platform === 'x' ? parseX(path)
    : platform === 'instagram' ? parseInstagram(path)
    : platform === 'tiktok' ? parseTikTok(path)
    : platform === 'threads' ? parseThreads(path)
    : parseYouTube(host, path, url.searchParams);
  if (!shape) throw new PermalinkRefused('permalink_shape_unrecognized', `That is not a ${platform} post link shape this system recognises. Record the platform post id alone, or paste the post's own link.`);

  let accountVerified = false;
  if (shape.accountSegment !== null) {
    const seen = norm(shape.accountSegment);
    const handle = norm(expect.handle);
    const userId = expect.platformUserId ? norm(expect.platformUserId) : null;
    if (seen !== handle && !(userId && seen === userId)) {
      throw new PermalinkRefused('permalink_account_mismatch', `The link is under "${seen}", but this publication belongs to "${handle}". It is not this account's post.`);
    }
    accountVerified = true;
  }
  const supplied = expect.suppliedPostId?.trim();
  if (supplied && supplied !== shape.id) {
    throw new PermalinkRefused('permalink_post_id_mismatch', `The link says the post id is "${shape.id}" but "${supplied.slice(0, 60)}" was supplied. They must be the same post.`);
  }
  return { host, postId: shape.id, accountVerified };
}
