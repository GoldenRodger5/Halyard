import 'server-only';
import { headers } from 'next/headers';
import { POSTS_HOST } from './postsAddress';

/** Whether this visit came to the social media site's own address rather than the studio's. */
export async function isPostsHost(): Promise<boolean> {
  return POSTS_HOST.test((await headers()).get('host') ?? '');
}
