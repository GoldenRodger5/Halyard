/**
 * What is on the account right now, whoever put it there.
 *
 * On 2026-12-28 two posts the provider reported as failed were both already on the account, put up
 * another way, and the provider's own list did not show them. So a failure that may have reached the
 * platform, or that a person may have fixed by hand, is never sent again on the provider's word.
 *
 * Only Instagram offers a public list to a logged-out reader (its profile embed, the latest six).
 * For every other platform the answer is null: nobody has looked.
 */
import { captionSha256 } from './content.js';
import { iso, ms, type Placement } from './types.js';

export interface PublicPost { postId: string; url: string; caption: string; at: string }
export interface PublicList { posts: PublicPost[]; /** Everything after this moment is in the list. Null: the list is the whole account. */ from: string | null }

export async function readPublicAccount(input: { platform: string; handle: string }, fetchImpl: typeof fetch = fetch): Promise<PublicList | null> {
  const handle = input.handle.replace(/^@/, '');
  if (input.platform !== 'instagram' || !/^[\w.]{1,30}$/.test(handle)) return null;
  try {
    const r = await fetchImpl(`https://www.instagram.com/${handle}/embed/`, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; HalyardPublishingCheck/1.0)' }, signal: AbortSignal.timeout(20_000) });
    if (!r.ok) return null;
    const raw = /"contextJSON":("(?:[^"\\]|\\.)*")/.exec(await r.text())?.[1];
    if (!raw) return null;
    const { context } = JSON.parse(JSON.parse(raw) as string) as { context?: { username?: string; posts_count?: number; graphql_media?: Array<{ shortcode_media?: Media }> } };
    if (context?.username?.toLowerCase() !== handle.toLowerCase() || !Array.isArray(context.graphql_media)) return null;
    const posts = context.graphql_media.flatMap(({ shortcode_media: m }) => (m?.shortcode && m.taken_at_timestamp
      ? [{ postId: m.shortcode, url: `https://www.instagram.com/reel/${m.shortcode}/`, caption: m.edge_media_to_caption?.edges?.[0]?.node?.text ?? '', at: iso(m.taken_at_timestamp * 1000) }] : []));
    if (posts.length !== context.graphql_media.length) return null;
    const whole = context.posts_count !== undefined && posts.length >= context.posts_count;
    if (posts.length === 0 && !whole) return null;
    // Newest first, except that old pinned posts may lead, so the last entry is where the list ends.
    return { posts, from: whole ? null : posts.at(-1)!.at };
  } catch { return null; }
}
interface Media { shortcode?: string; taken_at_timestamp?: number; edge_media_to_caption?: { edges?: Array<{ node?: { text?: string } }> } }

/** Does the list reach back past this failure? */
export const covers = (list: PublicList | null | undefined, p: Placement): boolean =>
  !!list && (list.from === null || ms(list.from) <= ms(p.scheduledAt ?? p.plannedAt));
/** The public post that is this failure, put up another way. */
export const findPublic = (list: PublicList | null | undefined, p: Placement): PublicPost | undefined =>
  list?.posts.find((x) => ms(x.at) >= ms(p.scheduledAt ?? p.plannedAt) - 24 * 3_600_000 && tidy(x.caption) === tidy(p.caption));
const tidy = (s: string): string => captionSha256(s.replace(/\s+/g, ' ').trim());
