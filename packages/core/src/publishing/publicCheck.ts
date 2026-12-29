/**
 * Does the public page show the post? A second opinion, independent of the provider's word.
 *
 * Probed 2026-12-29 with one real and one invented id on each platform. TikTok's oEmbed answers 200 for
 * ids that do not exist, so its page is read instead. Only a page that says "not here" counts
 * against a post: a block, a redirect or an unfamiliar page is `inconclusive`, never a failure.
 */
import { validatePermalink } from '../publicationPermalink.js';

export type PublicCheck = 'visible' | 'absent' | 'inconclusive';
const UA = 'Mozilla/5.0 (compatible; HalyardPublishingCheck/1.0)';

export async function checkPublicPost(input: { platform: string; url: string; handle: string }, fetchImpl: typeof fetch = fetch): Promise<{ result: PublicCheck; postId: string | null }> {
  let postId: string;
  try {
    // YouTube links carry no account, and its display name is not a handle.
    postId = validatePermalink({ platform: input.platform, permalink: input.url, handle: input.handle }).postId;
  } catch { return { result: 'inconclusive', postId: null }; }
  const handle = input.handle.replace(/^@/, '').toLowerCase();
  const read = async (url: string): Promise<{ status: number; body: string }> => {
    const r = await fetchImpl(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(15_000) });
    return { status: r.status, body: (await r.text()).slice(0, 2_000_000) };
  };
  const of = (result: PublicCheck): { result: PublicCheck; postId: string } => ({ result, postId });
  try {
    if (input.platform === 'youtube') {
      const { status } = await read(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${postId}`)}`);
      return of(status === 200 ? 'visible' : status === 400 || status === 404 ? 'absent' : 'inconclusive');
    }
    if (input.platform === 'x') {
      const { status } = await read(`https://publish.twitter.com/oembed?omit_script=1&url=${encodeURIComponent(input.url)}`);
      return of(status === 200 ? 'visible' : status === 404 ? 'absent' : 'inconclusive');
    }
    if (input.platform === 'instagram') {
      const { status, body } = await read(`https://www.instagram.com/reel/${postId}/embed/captioned/`);
      if (status !== 200) return of('inconclusive');
      if (body.toLowerCase().includes(`usernametext">${handle}`)) return of('visible');
      return of(/may be broken|may have been removed/i.test(body) ? 'absent' : 'inconclusive');
    }
    if (input.platform === 'tiktok') {
      const { status, body } = await read(input.url);
      if (status !== 200) return of('inconclusive');
      if (body.includes(`"id":"${postId}"`) && body.toLowerCase().includes(`"uniqueid":"${handle}"`)) return of('visible');
      return of(/"statusCode":(10204|10215|10216)\b/.test(body) ? 'absent' : 'inconclusive');
    }
  } catch { /* a network fault says nothing about the post */ }
  return of('inconclusive');
}
