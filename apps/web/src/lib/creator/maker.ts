/**
 * Sending work to Claude, and hearing back.
 *
 * A finished request is one row. `sendNext` hands the oldest one to the owner's Claude scheduled task through its
 * API trigger; the session that starts gets only that version's id and a one-job token, and does the rest through
 * /api/creator/jobs/[id]. There is no worker in between: every page view, every report and a timer every ten minutes move the line on.
 */
import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { openToken, sealToken } from '@halyard/core';
import { one, query } from '../db';
import type { LookCard, MakerPlan, MakerResult, MakerStatus } from './contract';
import { readLinks } from './storage';

export const AT_ONCE = 3;
const FIRE = /^https:\/\/api\.anthropic\.com\/v1\/claude_code\/routines\/trig_\w+\/fire$/;
const API_VERSION = '2026-10-21';
const sha = (t: string) => createHash('sha256').update(t).digest('hex');

export async function makerReady(): Promise<boolean> {
  return (await one<{ ready: boolean }>('select url is not null as ready from creator_maker'))?.ready ?? false;
}

/** Saves which Claude task makes things. Only Anthropic's own address is accepted, so the token cannot be sent elsewhere. */
export async function connectMaker(url: string, token: string): Promise<string | null> {
  if (!FIRE.test(url)) return 'That address does not look right. It starts with https://api.anthropic.com and ends with /fire.';
  if (!/^sk-ant-\S{20,300}$/.test(token)) return 'That token does not look right. It starts with sk-ant-.';
  await query('update creator_maker set url = $1, sealed_token = $2, set_at = now(), pause_until = null', [url, sealToken(token)]);
  return null;
}

/** Sends waiting versions until the line is full. `base` is the address the maker reports back to. */
export async function sendNext(base: string): Promise<number> {
  let sent = 0;
  for (let i = 0; i < AT_ONCE; i += 1) {
    const job = randomBytes(32).toString('base64url');
    const row = await one<{ id: string }>('select id from creator_claim($1, $2)', [AT_ONCE, sha(job)]);
    if (!row) return sent;
    const maker = await one<{ url: string; sealed_token: Buffer }>('select url, sealed_token from creator_maker');
    if (!(await fire(row.id, maker!, { base, job }))) return sent;
    sent += 1;
  }
  return sent;
}

async function fire(id: string, maker: { url: string; sealed_token: Buffer }, job: { base: string; job: string }): Promise<boolean> {
  let res: Response;
  try {
    res = await fetch(maker.url, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(20_000),
      headers: { authorization: `Bearer ${openToken(maker.sealed_token)}`, 'anthropic-version': API_VERSION, 'content-type': 'application/json' },
      body: JSON.stringify({ text: `Make Halyard job ${id}\nsite: ${job.base}\ntoken: ${job.job}` }),
    });
  } catch {
    // It may have started. Sending again could make it twice, so it waits to be heard from, then goes quiet.
    await query(`update creator_versions set problem = 'Claude did not answer. If it started, it will report here.' where id = $1 and state = 'sending'`, [id]);
    return false;
  }
  if (res.ok) {
    const body = (await res.json().catch(() => ({}))) as { claude_code_session_url?: unknown };
    const url = typeof body.claude_code_session_url === 'string' && body.claude_code_session_url.startsWith('https://claude.ai/') ? body.claude_code_session_url : null;
    await query(`update creator_versions set session_url = $2, heard_at = coalesce(heard_at, now()), state = case when state = 'sending' then 'working' else state end where id = $1`, [id, url]);
    return true;
  }
  if (res.status === 429 || res.status >= 500) {
    const after = Number(res.headers.get('retry-after'));
    await query('update creator_maker set pause_until = now() + make_interval(secs => $1)', [Math.min(Math.max(after || 60, 30), 6 * 3600)]);
    await query(`update creator_versions set state = 'waiting', token_hash = null, problem = $2 where id = $1 and state = 'sending'`,
      [id, res.status === 429 ? 'Claude is at its limit for now. Your place is kept and it starts by itself.' : 'Claude is busy. It starts by itself in a few minutes.']);
    return false;
  }
  await query(`update creator_versions set state = 'failed', token_hash = null, finished_at = now(), problem = $2 where id = $1 and state = 'sending'`,
    [id, res.status === 401 || res.status === 403 || res.status === 404 ? 'Claude did not accept the connection. Connect it again, then try again.' : `Claude refused this one (${res.status}).`]);
  return true;
}

export interface Job { id: string; piece_id: string; n: number; state: string; request: { app: string | null; uploads?: string[] } & Record<string, unknown>; answer: unknown; has_work: boolean }

/** The version this token opens, or null. A stopped version still answers, so the maker learns that it should stop. */
export async function jobFor(id: string, authorization: string | null): Promise<Job | null> {
  const token = /^Bearer ([\w-]{20,100})$/.exec(authorization ?? '')?.[1];
  if (!token || !/^[0-9a-f-]{36}$/.test(id)) return null;
  return one<Job>(`select id, piece_id, n, state, request, answer, has_work from creator_versions where id = $1 and token_hash = $2`, [id, sha(token)]);
}

/** What the maker downloads first. An earlier version's folder comes along, so a change does not start from nothing. */
export async function handover(job: Job) {
  const from = job.has_work ? job : await one<{ id: string; n: number }>(
    'select id, n from creator_versions where piece_id = $1 and n < $2 and has_work order by n desc limit 1', [job.piece_id, job.n]);
  const uploads = job.request.uploads ?? [];
  const kit = job.request.app ? `kits/${job.request.app}.tgz` : null;
  const work = from ? `versions/${from.id}/work.tgz` : null;
  const links = await readLinks([...uploads.map((f) => `uploads/${f}`), ...(kit ? [kit] : []), ...(work ? [work] : [])], 6 * 3600);
  const request: Record<string, unknown> = { ...job.request };
  delete request.draft; delete request.uploads;
  return {
    state: job.state, request, answer: job.answer, kit: (kit && links.get(kit)) ?? null, work: (work && links.get(work)) ?? null, resume: job.has_work, from: from ? `v${from.n}` : null,
    files: uploads.map((f) => ({ path: `files/${f.split('/').at(-1)}`, url: links.get(`uploads/${f}`) ?? null })),
  };
}

const LISTENING = `state in ('sending', 'working', 'quiet')`;

/** A report from the maker. False means this version is no longer wanted. */
export async function hear(id: string, report: { status?: MakerStatus; plan?: MakerPlan; look?: LookCard; pictures?: string[]; hasWork?: boolean }): Promise<boolean> {
  const s = report.status;
  const state = s?.state === 'question' && s.question ? 'question' : s?.state === 'failed' ? 'failed' : 'working';
  const rows = await query(
    `update creator_versions set state = $2, heard_at = now(), status = coalesce($3, status), plan = coalesce($4, plan),
        pictures = case when $5::jsonb is null then pictures else $5 end, has_work = has_work or $6,
        look_card = coalesce($8, look_card),
        problem = case when $2 = 'failed' then $7 else null end, token_hash = case when $2 = 'working' then token_hash end,
        finished_at = case when $2 = 'failed' then now() end
      where id = $1 and ${LISTENING} returning id`,
    [id, state, s ? JSON.stringify(s) : null, report.plan ? JSON.stringify(report.plan) : null, report.pictures ? JSON.stringify(report.pictures) : null,
      report.hasWork ?? false, s?.says || 'It did not work out.', report.look ? JSON.stringify(report.look) : null]);
  return rows.length > 0;
}

/** The finished piece. Every file it names must have arrived. Returns the missing ones. */
export async function finish(id: string, result: MakerResult, hasWork: boolean): Promise<{ missing: string[]; saved: boolean }> {
  const at = (p: string) => `versions/${id}/${p}`, names = [...new Set(result.files.flatMap((f) => [f.path, f.cover, ...f.slides]).concat(result.review?.beside).filter((p) => p != null))];
  const there = await readLinks(names.map(at), 60);
  const missing = names.filter((p) => !there.has(at(p)));
  if (missing.length) return { missing, saved: false };
  const rows = await query(
    `with done as (update creator_versions set state = 'done', result = $2, has_work = has_work or $3, heard_at = now(), finished_at = now(), problem = null, token_hash = null
        where id = $1 and ${LISTENING} returning piece_id, n)
     update creator_pieces p set title = coalesce($4, p.title) from done where p.id = done.piece_id returning p.id`,
    [id, JSON.stringify(result), hasWork, result.title ?? null]);
  return { missing: [], saved: rows.length > 0 };
}
