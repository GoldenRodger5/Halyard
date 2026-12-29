/** One message to the creative partner, answered as a stream of small JSON lines. */
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { say } from '@/lib/creator/chat';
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
  const encoder = new TextEncoder(), events = say(sent.data);
  const stream = new ReadableStream({
    async pull(controller) {
      try {
        const { value, done } = await events.next();
        if (done) controller.close(); else controller.enqueue(encoder.encode(`${JSON.stringify(value)}\n`));
      } catch (err) {
        console.error('creator chat', err instanceof Error ? err.message : err);
        controller.enqueue(encoder.encode(`${JSON.stringify({ type: 'error', message: 'Something broke. Try again.' })}\n`)); controller.close();
      }
    },
  });
  return new Response(stream, { headers: { 'content-type': 'application/x-ndjson', 'cache-control': 'no-store', 'x-accel-buffering': 'no' } });
}
