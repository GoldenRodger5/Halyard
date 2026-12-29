/** One message to the creative partner, answered as a stream of small JSON lines. The answer is finished and saved even if the page leaves. */
import { after, NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { carryOn, readChat, say } from '@/lib/creator/chat';
import { pathSchema } from '@/lib/creator/contract';
import { getReviewer } from '@/lib/reviewKey';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const body = z.object({ chatId: z.string().uuid().nullable(), text: z.string().trim().min(1).max(8000), files: z.array(pathSchema).max(10).default([]) });

export async function POST(request: NextRequest) {
  if (!(await getReviewer())) return NextResponse.json({ error: 'Not signed in. Reload the page.' }, { status: 401 });
  const sent = body.safeParse(await request.json().catch(() => null));
  if (!sent.success) return NextResponse.json({ error: 'Write something first.' }, { status: 400 });
  if (!process.env.ANTHROPIC_API_KEY?.trim()) return NextResponse.json({ error: 'The chat is not connected to Claude yet. Make works without it.' }, { status: 503 });
  const { stream, done } = carryOn(say(sent.data));
  // Keeps the server working until the answer is saved, even with nobody listening.
  after(done);
  return new Response(stream, { headers: { 'content-type': 'application/x-ndjson', 'cache-control': 'no-store', 'x-accel-buffering': 'no' } });
}

/** What a page that was away reads to catch up. */
export async function GET(request: NextRequest) {
  if (!(await getReviewer())) return NextResponse.json({ error: 'Not signed in. Reload the page.' }, { status: 401 });
  const id = z.string().uuid().safeParse(request.nextUrl.searchParams.get('id'));
  const chat = id.success ? await readChat(id.data) : null;
  return chat ? NextResponse.json(chat, { headers: { 'cache-control': 'no-store' } }) : NextResponse.json({ error: 'No such chat.' }, { status: 404 });
}
