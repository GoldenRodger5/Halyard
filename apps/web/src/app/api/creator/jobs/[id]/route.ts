/**
 * The maker's side of a job: `scripts/creator/maker.py` is the only caller. docs/CREATOR.md.
 * The one-job token opens this version and nothing else.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { lookCardSchema, pathSchema, planSchema, resultSchema, statusSchema } from '@/lib/creator/contract';
import { finish, handover, hear, jobFor, sendNext } from '@/lib/creator/maker';
import { uploadLink } from '@/lib/creator/storage';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const body = z.discriminatedUnion('do', [
  z.object({ do: z.literal('report'), status: statusSchema.optional(), plan: planSchema.optional(), look: lookCardSchema.optional(), pictures: z.array(pathSchema).max(80).optional(), hasWork: z.boolean().optional() }),
  z.object({ do: z.literal('uploads'), paths: z.array(pathSchema).min(1).max(80) }),
  z.object({ do: z.literal('finish'), result: resultSchema, hasWork: z.boolean().default(false) }),
]);
type Ctx = { params: Promise<{ id: string }> };
const no = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function GET(request: NextRequest, { params }: Ctx) {
  const job = await jobFor((await params).id, request.headers.get('authorization'));
  if (!job) return no(401, 'This job is closed, or the token is wrong.');
  return NextResponse.json(await handover(job));
}

export async function POST(request: NextRequest, { params }: Ctx) {
  const job = await jobFor((await params).id, request.headers.get('authorization'));
  if (!job) return no(401, 'This job is closed, or the token is wrong.');
  if (job.state === 'stopped') return NextResponse.json({ stop: true });
  const sent = body.safeParse(await request.json().catch(() => null));
  if (!sent.success) return no(400, sent.error.issues.slice(0, 5).map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
  const it = sent.data;
  if (it.do === 'uploads') {
    const urls = await Promise.all(it.paths.map((p) => uploadLink(`versions/${job.id}/${p}`)));
    return NextResponse.json({ urls: Object.fromEntries(it.paths.map((p, i) => [p, urls[i]])) });
  }
  if (it.do === 'finish') {
    const { missing, saved } = await finish(job.id, it.result, it.hasWork);
    if (missing.length) return no(409, `These files have not arrived: ${missing.join(', ')}`);
    if (saved) await sendNext(request.nextUrl.origin);
    return NextResponse.json({ stop: !saved });
  }
  const heard = await hear(job.id, it);
  if (it.status && it.status.state !== 'working') await sendNext(request.nextUrl.origin);
  return NextResponse.json({ stop: !heard });
}
