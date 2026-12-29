/** A stored picture or film for the page. Checks who is asking, then sends the browser to a link that lasts an hour. */
import { NextResponse, type NextRequest } from 'next/server';
import { readLinks } from '@/lib/creator/storage';
import { getReviewer } from '@/lib/reviewKey';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  if (!(await getReviewer())) return new NextResponse('Not signed in.', { status: 401 });
  const parts = (await params).path;
  if (!['versions', 'uploads', 'looks'].includes(parts[0] ?? '') || parts.some((p) => p.startsWith('.') || p.includes('/'))) return new NextResponse('Not found.', { status: 404 });
  const path = parts.join('/');
  const link = (await readLinks([path])).get(path);
  if (!link) return new NextResponse('Not found.', { status: 404 });
  const to = new URL(link);
  if (request.nextUrl.searchParams.has('download')) to.searchParams.set('download', parts.at(-1)!);
  // Shorter than the link lives, so a film keeps playing without asking again.
  return NextResponse.redirect(to, { status: 302, headers: { 'cache-control': 'private, max-age=3000' } });
}
