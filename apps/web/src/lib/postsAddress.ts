/** The social media site's own address. The studio does not exist there. */
export const POSTS_HOST = /^socialmedia\./;

/** Where a visit to that address should go instead, or null to serve what was asked for. */
export function elsewhere(pathname: string): '/' | null {
  if (['/', '/posts', '/posts/key', '/make', '/chat', '/library'].includes(pathname) || /^\/(make|chat)\/[0-9a-f-]{36}$/.test(pathname)) return null;
  // Each of these checks who is asking: the key's sign-in, or a maker's one-job token.
  if (/^\/api\/creator\//.test(pathname)) return null;
  // Pictures and other files of the page itself.
  return /^\/(branding|_next)\//.test(pathname) || /^\/[\w-]+\.(png|svg|ico|txt)$/.test(pathname) ? null : '/';
}
