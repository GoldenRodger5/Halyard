import { NextResponse, type NextRequest } from 'next/server';
import { elsewhere, POSTS_HOST } from './lib/postsAddress';

/**
 * The layout needs the pathname to mark the active nav item, and a server
 * component cannot read it. Passing it through as a header is the supported
 * route.
 */
export function middleware(request: NextRequest) {
  const headers = new Headers(request.headers);
  if (POSTS_HOST.test(request.headers.get('host') ?? '')) {
    // The social media site: its page is its home, and none of the studio's rooms or sign-in are there.
    if (elsewhere(request.nextUrl.pathname)) return NextResponse.redirect(new URL('/', request.url));
    if (request.nextUrl.pathname === '/') {
      headers.set('x-halyard-pathname', '/posts');
      return NextResponse.rewrite(new URL('/posts', request.url), { request: { headers } });
    }
  }
  headers.set('x-halyard-pathname', request.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
