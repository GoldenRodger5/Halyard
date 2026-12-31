/**
 * Send ONE placement to the provider. The only ledger code that writes to a public account.
 *
 *   1. In a transaction: check everything again, then record the claim. Commit.
 *   2. Send, always scheduled ahead, so the post can be found in the queue if the answer is lost.
 *   3. Record the answer.
 *
 * A crash between 1 and 3 leaves an open claim. An open claim blocks every later send of that
 * placement, by index as well as by check, until a sync has found the post or ruled it out.
 */
import { publishing as P } from '@halyard/core';
import type { HandlerContext, Job } from '../poller.js';
import { loadAccounts, loadControl, loadLimits, loadPlacements, patchPlacement } from './publishingStore.js';
import { blocking, loadMedia } from './publishingSync.js';
import { founderDispatchHold } from './founderIntake.js';
import { founderPlacement,loadFounderControl } from './founderControl.js';

const MAX_LEDGER_AGE_MS = 40 * P.MINUTE;
/** Enough time to be found in the queue, and for a person to stop it. */
const MIN_LEAD_MS = 8 * P.MINUTE;

export async function submitPublishingHandler(job: Job, ctx: HandlerContext, deps: { provider?: P.PublishingProvider; publicList?: typeof P.readPublicAccount } = {}): Promise<void> {
  const { placementId, reason, at } = job.payload as { placementId?: string; reason?: 'recovery' | 'queue'; at?: string };
  if (!placementId || !at || (reason !== 'recovery' && reason !== 'queue')) throw new Error('submit_publishing needs placementId, reason and at');
  const key = process.env.BLOTATO_API_KEY?.trim();
  const provider = deps.provider ?? (key ? new P.BlotatoLedgerProvider(key) : null);
  if (!provider) throw new Error('BLOTATO_API_KEY is not set');
  const stop = (why: string): null => { ctx.log('publishing submit stood down', { placementId, why }); return null; };

  // One last look at the account, outside the transaction because it is slow.
  let list: P.PublicList | null = null;
  if (reason === 'recovery') {
    const { rows: [a] } = await ctx.pool.query<{ platform: string; handle: string }>('select a.platform, a.handle from publishing_placements p join publishing_accounts a on a.id = p.account_id where p.id = $1', [placementId]);
    if (a) list = await (deps.publicList ?? P.readPublicAccount)(a);
  }

  const client = await ctx.pool.connect();
  let claim: { id: string; input: P.SubmitInput } | null;
  try {
    await client.query('begin');
    // One claim at a time across all workers, so two posts cannot each see room for one.
    const control = await loadControl(client, true);
    claim = await (async () => {
      const isFounder=await founderPlacement(client,placementId);
      if(isFounder&&reason!=='queue')return stop('Founder exact appointments do not use recovery dispatch');
      const founderControl=isFounder?await loadFounderControl(client):null;
      if(isFounder&&founderControl?.hold)return stop(founderControl.hold);
      const founderObserve=isFounder&&reason==='queue'&&control.mode==='observe'&&!!founderControl?.authority;
      if (!founderObserve&&(control.mode==='observe'||(reason==='queue'&&control.mode!=='manage')))return stop(`mode is ${control.mode}`);
      const { rows: [run] } = await client.query<{ fresh: boolean }>(`select max(finished_at) > now() - $1 * interval '1 millisecond' as fresh from publishing_sync_runs where complete`, [MAX_LEDGER_AGE_MS]);
      if (!run?.fresh) return stop('the ledger has not been checked against the provider recently');
      const rows = await loadPlacements(client, provider.id);
      const p = rows.find((r) => r.id === placementId);
      if (!p) return stop('no such placement');
      if (p.pendingAttemptFor) return stop('an earlier try is still being looked for');
      const account = (await loadAccounts(client, provider.id)).find((a) => a.id === p.accountId)!;
      const limits = await loadLimits(client, provider.id);
      const now = new Date().toISOString();
      if (reason === 'queue' ? p.status !== 'waiting' : p.status !== 'failed' || p.resolution !== null) return stop(`it is ${p.status}${p.resolution ? `, ${p.resolution}` : ''}`);
      let when = at;
      if (reason === 'recovery') {
        const { rows: [l] } = await client.query<{ at: Date | null }>('select last_published_at as at from publishing_accounts where id = $1', [p.accountId]);
        if (P.findPublic(list, p)) return stop('it is already on the account');
        const plan = P.planRecovery(p, { now, timezone: control.timezone, account, others: rows, limits, lastPublishedAt: l?.at?.toISOString() ?? null, looked: P.covers(list, p) });
        if (plan.action !== 'repost') return stop(`the plan is now: ${plan.why}`);
        when = plan.at;
      }
      if (P.ms(when) - Date.now() < MIN_LEAD_MS) return stop('its time is too close to be checked');
      const media = await loadMedia(client);
      // A copy that no longer opens is swapped for another copy of the same bytes, never for a different file.
      const mediaUrls = p.mediaUrls.map((u) => {
        const mark = media.marks.get(u);
        if (media.facts.get(u)?.reachable !== false || !mark) return u;
        return [...media.marks].find(([v, m]) => m === mark && media.facts.get(v)?.reachable === true)?.[0] ?? u;
      });
      const problem = blocking({ ...p, mediaUrls }, when, { now, account, media: media.facts, others: rows, limits, subscriptionActive: null });
      if (problem) return stop(problem);
      const founderHold = await founderDispatchHold(client, { ...p, mediaUrls }, when, rows);
      if (founderHold) return stop(founderHold);

      const { rows: [t] } = await client.query<{ id: string }>(
        `insert into publishing_attempts (placement_id, attempt_no, reason, scheduled_for) select $1, coalesce(max(attempt_no), 0) + 1, $2, $3 from publishing_attempts where placement_id = $1 returning id`, [p.id, reason, when]);
      await patchPlacement(client, p.id, {
        mediaUrls,
        ...(reason === 'recovery' ? { retryCount: p.retryCount + 1, providerPostId: null, providerScheduleId: null, pastPostIds: [...p.pastPostIds, ...(p.providerPostId ? [p.providerPostId] : [])] } : {}),
      }, 'claimed', { attempt: t!.id, for: when, reason });
      return { id: t!.id, input: { providerAccountId: account.providerAccountId, platform: p.platform, caption: p.caption, mediaUrls, settings: p.settings, at: when } };
    })();
    await client.query('commit');
  } catch (err) { await client.query('rollback').catch(() => undefined); throw err; }
  finally { client.release(); }
  if (!claim) return;

  const answer = await provider.schedule(claim.input);
  await ctx.pool.query(
    `update publishing_attempts set state = $2, provider_submission_id = $3, error = $4, settled_at = case when $2 = 'refused' then now() end where id = $1 and state = 'claimed'`,
    [claim.id, answer.outcome, answer.outcome === 'accepted' ? answer.submissionId : null, answer.outcome === 'accepted' ? null : answer.error]);
  if (answer.outcome === 'accepted') {
    await ctx.pool.query('update publishing_placements set provider_submission_id = $2, updated_at = now() where id = $1', [placementId, answer.submissionId]);
    await ctx.pool.query(`insert into publishing_events (placement_id, kind, detail) values ($1, 'accepted', $2)`, [placementId, JSON.stringify({ for: claim.input.at })]);
  } else if (answer.outcome === 'refused') {
    const category = P.classifyFailure(answer.error);
    // Refused for want of room: it keeps its place in the line and the next pass tries again.
    const keepWaiting = reason === 'queue' && (category === 'account_limit' || category === 'rate_limited' || category === 'temporary');
    await patchPlacement(ctx.pool, placementId, keepWaiting ? { failureMessage: answer.error } : { status: 'failed', scheduledAt: claim.input.at, failureCategory: category, failureMessage: answer.error }, 'refused', { error: answer.error });
  } else {
    await ctx.pool.query(`insert into publishing_events (placement_id, kind, detail) values ($1, 'no_answer', $2)`, [placementId, JSON.stringify({ error: answer.error })]);
  }
  ctx.log('publishing submit', { placementId, reason, outcome: answer.outcome });
}
