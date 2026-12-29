/** The social media site's own address. The studio does not exist there. */
export const POSTS_HOST = /^socialmedia\./;

/** Where a visit to that address should go instead, or null to serve what was asked for. */
export function elsewhere(pathname: string): '/' | null {
  if (pathname === '/' || pathname === '/posts' || pathname === '/posts/key') return null;
  // Pictures and other files of the page itself.
  return /^\/(branding|_next)\//.test(pathname) || /^\/[\w-]+\.(png|svg|ico|txt)$/.test(pathname) ? null : '/';
}
