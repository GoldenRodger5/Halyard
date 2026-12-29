import { NextResponse, type NextRequest } from 'next/server';

/** The review room's own address. Anything else on that host behaves as it does everywhere. */
const POSTS_HOST = /^socialmedia\./;

/**
 * The layout needs the pathname to mark the active nav item, and a server
 * component cannot read it. Passing it through as a header is the supported
 * route.
 */
export function middleware(request: NextRequest) {
  const headers = new Headers(request.headers);
  if (request.nextUrl.pathname === '/' && POSTS_HOST.test(request.headers.get('host') ?? '')) {
    headers.set('x-halyard-pathname', '/posts');
    return NextResponse.rewrite(new URL('/posts', request.url), { request: { headers } });
  }
  headers.set('x-halyard-pathname', request.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
