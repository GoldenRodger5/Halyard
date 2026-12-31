/** Runtime intake in the existing sync job. Dispatch remains submit_publishing, never this module. */
import { loadKey, openToken, sealToken, publishing as P } from '@halyard/core';
import type { HandlerContext, Job } from '../poller.js';
import { loadAccounts, loadLimits, loadPlacements } from './publishingStore.js';
import { founderCapHold, loadFounderControl, requireFounderAuthority } from './founderControl.js';

export async function intakeFounder(job: Job, ctx: HandlerContext, snapshot: P.ProviderSnapshot, source: P.FounderSource = P.founderSource()): Promise<void> {
  const request = P.parseFounderRequest(job.payload.founderIntake);
  const key = loadKey(); // Do not consume an upstream capability unless it can be sealed durably.

  const client = await ctx.pool.connect();
  let claim: P.FounderClaim;
  let authorityDigest: string;
  try {
    await client.query('begin');
    const { rows: [row] } = await client.query<{ payload: Record<string, unknown> }>('select payload from jobs where id = $1 for update', [job.id]);
    if (!row) throw new Error('founder_intake_job_missing');
    if (row.payload.founderClaimSealed) {
      if(typeof row.payload.founderAuthorityDigest!=='string')throw new Error('founder_authority_provenance_missing');
      authorityDigest=row.payload.founderAuthorityDigest;
      claim = JSON.parse(openToken(String(row.payload.founderClaimSealed), key)) as P.FounderClaim;
      await client.query('commit');
    } else {
      if (row.payload.founderClaimStarted) throw new Error('founder_source_claim_uncertain_reconcile_without_retry');
      const authority=await requireFounderAuthority(client);
      authorityDigest=P.founderAuthorityDigest(authority);
      const account=P.preflightFounderSlot(request, { now: new Date().toISOString(), scopeStopAt:authority.expiresAt,
        accounts: await loadAccounts(client, 'blotato'), placements: await loadPlacements(client, 'blotato'), snapshot,
        limits: await loadLimits(client, 'blotato') });
      if(!P.founderAuthorityAllows(authority,account))throw new Error('founder_authority_scope_mismatch');
      if(await founderCapHold(client,null,authority.maxPer24h))throw new Error('founder_rolling_approval_cap');
      await client.query(`update jobs set payload = payload || jsonb_build_object('founderClaimStarted',true,'founderAuthorityDigest',$2::text) where id = $1`, [job.id,authorityDigest]);
      await client.query('commit');
      // The durable intent precedes the remote claim. A lost response never triggers another claim/send.
      const taken = await source.claim(request.id);
      if (!taken) throw new Error('founder_execution_not_queued_reconcile');
      claim = taken;
      await ctx.pool.query(`update jobs set payload = payload || jsonb_build_object('founderClaimSealed',$2::text) where id = $1`, [job.id, sealToken(JSON.stringify(claim), key).toString('base64')]);
    }
  } catch (err) { await client.query('rollback').catch(() => undefined); throw err; }
  finally { client.release(); }
  const existing = await ctx.pool.query<{ id: string }>('select id from publishing_placements where placement_key = $1', [P.founderPlacementKey(request.id)]);
  let placementId = existing.rows[0]?.id;
  if (!placementId) {
    const tx = await ctx.pool.connect();
    try {
      await tx.query('begin');
      await tx.query('select id from publishing_control where id for update');
      const authority=await requireFounderAuthority(tx);
      if(P.founderAuthorityDigest(authority)!==authorityDigest)throw new Error('founder_authority_changed');
      const accounts=await loadAccounts(tx,'blotato');
      const account=accounts.find(a=>a.providerAccountId===request.accountId);
      if(!account||!P.founderAuthorityAllows(authority,account,claim.packet.experiment?.plan.format))throw new Error('founder_authority_scope_mismatch');
      const plan = P.admitFounderPacket(request, claim, { now: new Date().toISOString(), scopeStopAt:authority.expiresAt, accounts: await loadAccounts(tx, 'blotato'),
        placements: await loadPlacements(tx, 'blotato'), snapshot, limits: await loadLimits(tx, 'blotato') });
      // Unique immutable placement key, never publishing_enqueue's editable-waiting upsert.
      const { rows } = await tx.query<{ id: string }>(`insert into publishing_placements
        (placement_key,brand,campaign_id,account_id,platform,caption,caption_sha256,planned_at,provider,status,origin,approval,category,settings)
        select $1,$2,$3,a.id,a.platform,$4,encode(sha256(convert_to($4,'UTF8')),'hex'),$5,'blotato','waiting','planned',$6,'founder_experiment','{}'::jsonb
        from publishing_accounts a where a.provider='blotato' and a.provider_account_id=$7 and a.brand=$2
        on conflict (placement_key) do nothing returning id`, [plan.key, plan.brand, plan.campaignId, plan.caption, plan.plannedAt, plan.requiresFinalMediaReview ? 'pending' : 'approved', plan.accountId]);
      placementId = rows[0]?.id;
      if (!placementId) placementId = (await tx.query<{ id: string }>('select id from publishing_placements where placement_key=$1', [plan.key])).rows[0]?.id;
      if (!placementId) throw new Error('founder_account_changed_before_handoff');
      if (rows.length) await tx.query(`insert into publishing_events (placement_id,kind,detail) values ($1,'founder_intake',$2)`, [placementId,
        JSON.stringify({ authorityDigest,authorityId:authority.authorityId,ownerApprovalRef:authority.ownerApprovalRef,executionId: request.id, packetSha256: plan.packetSha256, format: plan.format, source: 'founder_owner_approved_outbox', calendarSource: request.calendar.sourceRef,
          accountId: request.accountId, scheduledAt: plan.plannedAt, captionSha256: P.captionSha256(plan.caption), approvedAt: claim.execution.approvedAt,
          requiresFinalMediaReview: plan.requiresFinalMediaReview, note: 'Handoff is not scheduling, public confirmation or customer attribution.' })]);
      await tx.query('commit');
    } catch (err) {
      await tx.query('rollback').catch(() => undefined);
      const reason = (err as Error).message;
      const admissionFailures = /^(founder_|unapproved_|execution_approval_|unsupported_|destination_|immutable_|unverified_|provider_|caption_|duplicate_|stale_|slot_|protected_|rolling_|outside_)/;
      if (!admissionFailures.test(reason)) throw err;
      await source.finish({ id: request.id, claim: claim.claim, state: 'blocked', receipt: null, detail: `Halyard admission held: ${reason}. No provider send.` });
      await ctx.pool.query(`update jobs set payload = payload || jsonb_build_object('founderResult',$2::jsonb) where id=$1`, [job.id, JSON.stringify({ state: 'blocked', reason })]);
      return;
    }
    finally { tx.release(); }
  }
  const { rows: [identity] } = await ctx.pool.query<{ detail: Record<string, unknown> }>(`select detail from publishing_events where placement_id=$1 and kind='founder_intake' order by id limit 1`, [placementId]);
  if (identity?.detail.packetSha256 !== P.founderPacketDigest(claim.packet) || identity.detail.executionId !== request.id) throw new Error('founder_existing_ledger_identity_conflict');
  const receipt = `halyard:${placementId}`;
  await source.finish({ id: request.id, claim: claim.claim, state: 'handed_off', receipt, detail: 'Exact immutable packet is on the Halyard ledger. Existing mode, publisher and final media/slot gates still apply; not a public-post receipt.' });
  await ctx.pool.query(`update jobs set payload = payload || jsonb_build_object('founderResult',$2::jsonb) where id=$1`, [job.id, JSON.stringify({ state: 'handed_off', receipt })]);
}

/** Called by the existing publisher inside its transaction. Intake credentials cannot approve media. */
export async function founderDispatchHold(db: Pick<HandlerContext['pool'], 'query'>, placement: P.Placement, at: string, others: P.Placement[], snapshot?:P.ProviderSnapshot): Promise<string | null> {
  const { rows: [row] } = await db.query<{ placement_key: string }>('select placement_key from publishing_placements where id=$1', [placement.id]);
  if (!row?.placement_key.startsWith('founder:')) return null;
  const control=await loadFounderControl(db);
  if(control.hold||!control.authority)return control.hold??'founder_lane_unconfigured';
  const authority=control.authority;
  if(placement.approval!=='approved')return 'founder_packet_not_approved';
  const account=(await loadAccounts(db,'blotato')).find(a=>a.id===placement.accountId);
  if(!account)return 'founder_account_not_verified';
  const { rows: [event] } = await db.query<{ detail: Record<string, unknown> }>(`select detail from publishing_events where placement_id=$1 and kind='founder_intake' order by id limit 1`, [placement.id]);
  const proof = event?.detail;
  if (!proof || proof.authorityDigest!==P.founderAuthorityDigest(authority) || proof.source !== 'founder_owner_approved_outbox' || proof.accountId !== placement.accountId.replace(/^blotato:/, '')
    || proof.captionSha256 !== P.captionSha256(placement.caption) || proof.scheduledAt !== at) return 'founder_immutable_placement_changed';
  const approved = Date.parse(String(proof.approvedAt));
  if (!Number.isFinite(approved) || Date.now() - approved > 72 * P.HOUR) return 'founder_dispatch_approval_expired';
  if (P.ms(at) - Date.now() < 30 * P.MINUTE) return 'founder_dispatch_minimum_lead';
  const { rows: [job] } = await db.query<{ payload: Record<string, unknown> }>('select payload from jobs where dedupe_key=$1', [`founder-execution:${proof.executionId}`]);
  if (!job || job.payload.founderAuthorityDigest!==proof.authorityDigest) return 'founder_intake_provenance_missing';
  try {
    const claim=JSON.parse(openToken(String(job.payload.founderClaimSealed),loadKey())) as P.FounderClaim;
    if(P.founderPacketDigest(claim.packet)!==proof.packetSha256||claim.execution.id!==proof.executionId||claim.execution.approvedAt!==proof.approvedAt||claim.packet.experiment?.plan.format!==proof.format)return 'founder_sealed_packet_changed';
  }catch{return 'founder_sealed_packet_unreadable';}
  if(!P.founderAuthorityAllows(authority,account,String(proof.format)))return 'founder_authority_scope_mismatch';
  if(await founderCapHold(db,placement.id,authority.maxPer24h))return 'founder_rolling_approval_cap';
  const request = P.parseFounderRequest(job.payload.founderIntake);
  if (Date.now() - P.ms(request.calendar.reviewedAt) > 5 * P.MINUTE || P.ms(request.calendar.reviewedAt) > Date.now()) return 'founder_calendar_review_stale';
  const { rows: [fresh] } = await db.query<{ fresh: boolean }>(`select max(finished_at) > now()-interval '5 minutes' as fresh from publishing_sync_runs where complete`);
  const currentSnapshot=snapshot?.complete&&Date.now()-P.ms(snapshot.takenAt)>=0&&Date.now()-P.ms(snapshot.takenAt)<=5*P.MINUTE;
  if ((!fresh?.fresh&&!currentSnapshot) || P.ms(request.calendar.stopAt)>P.ms(authority.expiresAt) || P.ms(at)>P.ms(request.calendar.stopAt))return 'founder_provider_readback_or_authority_boundary';
  const{rows:[provider]}=await db.query<{status:string;queued:number}>('select status,queued from publishing_providers where id=$1',['blotato']);
  const limits=await loadLimits(db,'blotato');
  if(provider?.status!=='active'||!Number.isFinite(provider.queued)||provider.queued+others.filter(p=>p.pendingAttemptFor).length>=limits.queuedPosts)return 'founder_provider_capacity_unavailable';
  const slots = [...others.filter(p => p.id !== placement.id && ['waiting','scheduled','submitted'].includes(p.status)).map(p => ({ accountId: p.accountId, at: p.scheduledAt ?? p.plannedAt })), ...request.calendar.reservations];
  if (slots.some(s => (s.accountId === placement.accountId || s.accountId === String(proof.accountId)) && Math.abs(P.ms(s.at)-P.ms(at)) < 2*P.HOUR)) return 'founder_protected_slot_changed';
  if (proof.format === 'text') return placement.mediaUrls.length ? 'founder_text_media_not_approved' : null;
  const { rows: [review] } = await db.query<{ detail: Record<string, unknown> }>(`select detail from publishing_events where placement_id=$1 and kind='founder_final_media_review' order by id desc limit 1`, [placement.id]);
  const r = review?.detail;
  if (!r || r.packetSha256 !== proof.packetSha256 || !placement.mediaFingerprint || r.mediaFingerprint !== placement.mediaFingerprint
    || r.nativeGrokEvidenceVerified !== true || typeof r.nativeGrokReceipt !== 'string' || !r.nativeGrokReceipt
    || r.exactOwnerApproval !== true || r.fullPlaybackReviewed !== true || r.rightsAndCaptionsCleared !== true
    || !Array.isArray(r.mediaSha256) || r.mediaSha256.length !== placement.mediaUrls.length || !r.mediaSha256.length
    || r.mediaSha256.some(s => typeof s !== 'string' || !/^[a-f0-9]{64}$/.test(s))) return 'founder_final_media_and_native_grok_review_required';
  return null;
}
