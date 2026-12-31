import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { enqueueFounderExecution, founderExecutorAllowed, readFounderLane } from '@/lib/founderExecution';
import { publishing as P } from '@halyard/core';
export const dynamic = 'force-dynamic';
const answer = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'cache-control': 'no-store' } });
export async function GET(request: Request) {
  if (!founderExecutorAllowed(request.headers.get('authorization'))) return answer({ error: 'unauthorized' }, 401);
  const lane=await readFounderLane(pool());
  const executions = await P.founderSource().list();
  return answer({ schema: 'halyard-founder-execution/1', source: process.env.VERCEL_GIT_COMMIT_SHA ?? null, control: lane.global,founderLane:P.founderControlSummary(lane.control),
    transport: 'existing_sync_publishing_job', dispatch: 'existing_submit_publishing_only', scopeStopAt:lane.control.authority?.expiresAt??null,legacyBatchStopAt:process.env.FOUNDER_PUBLISH_STOP_AT??null,
    executions: executions.filter(e=>e.route==='halyard').map(e=>({id:e.id,brand:e.brand,state:e.state,receipt:e.receipt})), newPublicPostVerified: false });
}
export async function POST(request: Request) {
  if (!founderExecutorAllowed(request.headers.get('authorization'))) return answer({ error: 'unauthorized' }, 401);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return answer({ error: 'json_required' }, 415);
  try {
    const body = await request.text();
    if (Buffer.byteLength(body) > 65536) return answer({ error: 'request_too_large' }, 413);
    return answer(await enqueueFounderExecution(pool(), JSON.parse(body)), 202);
  } catch (err) {
    const message = (err as Error).message;
    const clientError = message.startsWith('founder_') || ['invalid_founder_request', 'protected_calendar_review_required', 'execution_not_approved_or_already_claimed', 'immutable_intake_changed'].includes(message);
    return answer({ error: clientError ? message : 'intake_unavailable_reconcile_before_retry' }, clientError ? 409 : 503);
  }
}
