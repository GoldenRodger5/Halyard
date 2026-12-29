/**
 * GET /api/founder-hub: the publishing ledger, read only, for the Founder dashboard.
 * Contract: docs/PUBLISHING_FEED.md. Signed in with its own key, never an operator session.
 */
import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { buildFeed, feedKeyAllowed, parseFeedQuery } from '@/lib/publishingFeed';

export const dynamic = 'force-dynamic';
const answer = (body: unknown, status = 200): NextResponse => NextResponse.json(body, { status, headers: { 'cache-control': 'no-store' } });

export async function GET(request: Request): Promise<NextResponse> {
  try {
    if (!(await feedKeyAllowed(pool(), request.headers.get('authorization')))) return answer({ error: 'unauthorized' }, 401);
    const query = parseFeedQuery(new URL(request.url).searchParams);
    if ('error' in query) return answer(query, 400);
    return answer(await buildFeed(pool(), query));
  } catch (err) {
    console.error('publishing feed failed', (err as Error).message);
    return answer({ error: 'unavailable' }, 503);
  }
}
