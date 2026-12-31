/** Existing executor credential can enqueue approved IDs, never supply approval or publication copy. */
import { timingSafeEqual } from 'node:crypto';
import type pg from 'pg';
import { publishing as P } from '@halyard/core';
export function founderExecutorAllowed(header: string | null, expected = process.env.FOUNDER_GROWTH_EXECUTOR_TOKEN): boolean {
  const actual = /^Bearer ([\x21-\x7e]{32,200})$/.exec(header ?? '')?.[1];
  if (!actual || !expected) return false;
  const a = Buffer.from(actual), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
export async function readFounderLane(db:Pick<pg.Pool,'query'>){
  const{rows}=await db.query<P.FounderControlRow>(P.FOUNDER_CONTROL_READ_SQL);
  return{global:{mode:rows[0]?.mode??'unknown',timezone:rows[0]?.timezone??null},control:P.founderControl(rows[0])};
}
export async function enqueueFounderExecution(db: Pick<pg.Pool, 'query' | 'connect'>, raw: unknown, source: P.FounderSource = P.founderSource()) {
  const request = P.parseFounderRequest(raw);
  const{control}=await readFounderLane(db);
  if(control.hold||!control.authority)throw new Error(control.hold??'founder_lane_unconfigured');
  if(!control.authority.accounts.some(a=>a.providerAccountId===request.accountId))throw new Error('founder_authority_scope_mismatch');
  if(P.ms(request.at)>P.ms(control.authority.expiresAt)||P.ms(request.calendar.stopAt)>P.ms(control.authority.expiresAt))throw new Error('founder_authority_boundary');
  const { rows: existing } = await db.query<{ id: string; status: string; payload: Record<string, unknown> }>('select id,status,payload from jobs where dedupe_key=$1', [`founder-execution:${request.id}`]);
  if (existing[0]) {
    const old = P.parseFounderRequest(existing[0].payload.founderIntake);
    if (old.accountId !== request.accountId || old.at !== request.at) throw new Error('immutable_intake_changed');
    // Refresh facts only. This does not reclaim the source, change the slot/copy or dispatch anything.
    await db.query(`update jobs set payload=jsonb_set(payload,'{founderIntake,calendar}',$2::jsonb) where id=$1`, [existing[0].id, JSON.stringify(request.calendar)]);
    return { jobId: existing[0].id, state: existing[0].status, result: existing[0].payload.founderResult ?? null, recreated: false };
  }
  const approved = (await source.list()).find(e => e.id === request.id);
  if (!approved || approved.route !== 'halyard' || approved.state !== 'queued') throw new Error('execution_not_approved_or_already_claimed');
  const tx = await db.connect();
  try {
    await tx.query('begin');
    // The same control-row lock as the existing publisher; completed/failed jobs also retain identity.
    await tx.query('select id from publishing_control where id for update');
    const old = await tx.query<{ id: string; status: string }>('select id,status from jobs where dedupe_key=$1 order by created_at limit 1', [`founder-execution:${request.id}`]);
    if (old.rows[0]) { await tx.query('commit'); return { jobId: old.rows[0].id, state: old.rows[0].status, result: null, recreated: false }; }
    const { rows } = await tx.query<{ id: string; status: string }>(`insert into jobs (kind,payload,dedupe_key,priority) values ('sync_publishing',$1,$2,5) returning id,status`, [JSON.stringify({ founderIntake: request }), `founder-execution:${request.id}`]);
    await tx.query('commit');
    return { jobId: rows[0]?.id, state: rows[0]?.status ?? 'unknown', result: null, recreated: true };
  } catch (err) { await tx.query('rollback').catch(() => undefined); throw err; }
  finally { tx.release(); }
}
