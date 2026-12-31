/**
 * The recurring pass over everything the brands have queued or posted. docs/PUBLISHING_OPERATIONS.md.
 *
 * Reads the provider, brings the ledger into line, checks what is coming, decides what to do about
 * what failed, and keeps the list of exceptions. It never writes to the provider: what should be sent
 * becomes a `submit_publishing` job, and only when `publishing_control.mode` allows it.
 *
 * Safe to run twice, to interrupt, and to run on two workers: ledger writes happen in one
 * transaction holding the control row, and a pass holding an older reading than the last one
 * applied stands down.
 */
import { publishing as P } from '@halyard/core';
import type { HandlerContext, Job } from '../poller.js';
import { insertPlacement, loadAccounts, loadControl, loadLimits, loadPlacements, patchPlacement, type Db } from './publishingStore.js';
import { readMedia, type MediaReading } from './publishingMedia.js';
import { writeForecasts } from './publishingForecast.js';
import { intakeFounder,founderDispatchHold } from './founderIntake.js';
import { recordPublishingMetricEvidence } from './publishingMetricEvidence.js';

const MEDIA_PER_RUN = 80;
const PUBLIC_CHECKS_PER_RUN = 12;
const TOP_UP_PER_RUN = 20;
const PUBLIC_CHECK_TRIES = 6;
const COUNTS_PER_RUN = 10; // for each platform, so one that stops answering cannot starve the rest

export interface SyncDeps {
  provider?: P.PublishingProvider;
  media?: (url: string, probe: boolean) => Promise<MediaReading>;
  publicCheck?: typeof P.checkPublicPost;
  publicList?: typeof P.readPublicAccount;
  counts?: typeof P.readPublicCounts;
  founderSource?: P.FounderSource;
}

export async function syncPublishingHandler(_job: Job, ctx: HandlerContext, deps: SyncDeps = {}): Promise<void> {
  const provider = deps.provider ?? blotato();
  if (!provider) { ctx.log('publishing sync skipped', { why: 'BLOTATO_API_KEY is not set, so nothing can be read. This is not a clean result.' }); return; }
  const { rows: [run] } = await ctx.pool.query<{ id: string; started_at: Date; first: boolean }>(
    `insert into publishing_sync_runs default values returning id, started_at, not exists (select 1 from publishing_sync_runs where complete) as first`);
  try {
    const now = Date.now();
    const snap = await provider.read({ since: P.iso(now - (run!.first ? 30 : 8) * P.DAY), until: P.iso(now + P.MINUTE) });
    const first = await inTransaction(ctx, (db) => apply(db, provider.id, snap, run!.started_at));
    if (!first) { await finish(ctx, run!.id, false, {}, 'a newer pass was applied first'); return; }
    if (_job.payload?.founderIntake) await intakeFounder(_job, ctx, snap, deps.founderSource);
    await checkMedia(ctx, provider.id, deps.media ?? ((url, probe) => readMedia(url, { probe })));
    await checkPublic(ctx, deps.publicCheck ?? P.checkPublicPost);
    await measurePublic(ctx, deps.counts ?? P.readPublicCounts);
    const seen = await lookForFailures(ctx, provider.id, deps.publicList ?? P.readPublicAccount);
    // A post found on the public page is a fact like any other, and goes through the same door.
    const counts = seen.posts.length > 0 ? { ...first, foundPublic: seen.posts.length } : first;
    if (seen.posts.length > 0) await inTransaction(ctx, async (db) => {
      const accounts = new Map((await loadAccounts(db, provider.id)).map((a) => [a.providerAccountId, a]));
      for (const x of seen.posts) await insertPlacement(db, accounts.get(x.providerAccountId)!, x, { status: 'published', plannedAt: x.at, publishedAt: x.at, providerPostId: x.id, publicUrl: x.url, verification: 'provider_confirmed' });
    });
    const decided = await inTransaction(ctx, (db) => decide(db, provider.id, snap, seen.lists));
    await writeForecasts(ctx.pool);
    for (const s of decided.submit) await ctx.enqueue('submit_publishing', s, { dedupeKey: `submit_publishing:${s.placementId}`, priority: 5 });
    await finish(ctx, run!.id, snap.complete, { ...counts, ...decided.counts }, snap.complete ? null : 'some pages could not be read');
    ctx.log('publishing sync', { complete: snap.complete, ...counts, ...decided.counts });
  } catch (err) {
    await finish(ctx, run!.id, false, {}, (err as Error).message);
    throw err;
  }
}

function blotato(): P.PublishingProvider | null {
  const key = process.env.BLOTATO_API_KEY?.trim();
  return key ? new P.BlotatoLedgerProvider(key) : null;
}
async function inTransaction<T>(ctx: HandlerContext, fn: (db: Db) => Promise<T>): Promise<T> {
  const client = await ctx.pool.connect();
  try {
    await client.query('begin');
    const out = await fn(client);
    await client.query('commit');
    return out;
  } catch (err) { await client.query('rollback').catch(() => undefined); throw err; }
  finally { client.release(); }
}
const finish = (ctx: HandlerContext, id: string, complete: boolean, counts: object, error: string | null) =>
  ctx.pool.query('update publishing_sync_runs set finished_at = now(), complete = $2, counts = $3, error = $4 where id = $1', [id, complete, JSON.stringify(counts), error?.slice(0, 500) ?? null]);

/** Provider facts into the ledger. */
async function apply(db: Db, provider: string, snap: P.ProviderSnapshot, startedAt: Date): Promise<Record<string, number> | null> {
  await loadControl(db, true);
  const { rows: newer } = await db.query('select 1 from publishing_sync_runs where complete and started_at > $1 limit 1', [startedAt]);
  if (newer.length > 0) return null;

  for (const a of snap.accounts) {
    await db.query(
      `insert into publishing_accounts (id, provider, provider_account_id, platform, handle) values ($1, $2, $3, $4, $5)
       on conflict (id) do update set handle = excluded.handle, updated_at = now() where publishing_accounts.handle is distinct from excluded.handle`,
      [`${provider}:${a.providerAccountId}`, provider, a.providerAccountId, a.platform, a.handle]);
  }
  // Seen before anyone said whose account it is; the answer reaches back.
  await db.query(`update publishing_placements p set brand = a.brand, updated_at = now() from publishing_accounts a where a.id = p.account_id and p.brand = 'unassigned' and a.brand <> 'unassigned'`);
  const accounts = new Map((await loadAccounts(db, provider)).map((a) => [a.id, a]));
  const key = (id: string): string => `${provider}:${id}`;
  const ledger = await loadPlacements(db, provider);
  // A post on an account that was since removed cannot be given a home; it is counted, not guessed at.
  const posts = snap.posts.filter((x) => accounts.has(key(x.providerAccountId)));
  const r = P.reconcile(ledger, { ...snap, posts }, key);

  for (const u of r.updates) await patchPlacement(db, u.id, u.patch, u.event, u.detail);
  const owner = new Map(r.owner);
  for (const i of r.inserts) {
    const id = await insertPlacement(db, accounts.get(key(i.post.providerAccountId))!, i.post, i.patch);
    if (i.post.kind !== 'schedule') owner.set(i.post.id, id);
    if (i.replaces) await patchPlacement(db, i.replaces, { resolutionPlacementId: id }, 'queued_again', { as: id });
  }
  // A failure queued again by hand ends when the new one is up.
  await db.query(`update publishing_placements f set resolution = 'recovered', resolution_note = 'The post that replaced it is live.', next_action = null, next_action_at = null, updated_at = now()
                    from publishing_placements n where f.status = 'failed' and f.resolution is null and f.resolution_placement_id = n.id and n.status in ('published','verified')`);

  /*
   * Settle writes. Found: the placement now carries a schedule or post id made after the claim.
   * Not found: two complete readings, ten minutes or more after the claim, both without it.
   */
  await db.query(`update publishing_attempts t set state = 'found', settled_at = now() from publishing_placements p
                   where p.id = t.placement_id and t.state in ('claimed','accepted','ambiguous') and (p.status in ('scheduled','submitted','published','verified') or (p.status = 'failed' and p.provider_post_id is not null))`);
  await db.query(
    `update publishing_attempts t set state = case when t.state = 'accepted' then 'lost' else 'not_created' end, settled_at = now()
      where t.state in ('claimed','accepted','ambiguous') and $1 and $2::timestamptz > t.created_at + case when t.state = 'accepted' then interval '45 minutes' else interval '10 minutes' end
        and exists (select 1 from publishing_sync_runs s where s.complete and s.started_at > t.created_at + interval '2 minutes')`, [snap.complete, snap.takenAt]);
  await db.query(`update publishing_placements p set status = 'failed', failure_category = 'lost', failure_message = 'The provider accepted the post but it is in neither its queue nor its history.', updated_at = now()
                    from publishing_attempts t where t.placement_id = p.id and t.state = 'lost' and p.status in ('waiting','failed') and p.resolution is null and p.failure_category is distinct from 'lost'
                     and t.attempt_no = (select max(attempt_no) from publishing_attempts where placement_id = p.id)`);

  let measured = 0;
  for (const x of posts) {
    const id = owner.get(x.id);
    if (!id || !x.metrics) continue;
    if (x.metrics === 'empty') {
      await db.query(`update publishing_placements set analytics = 'unavailable', updated_at = now() where id = $1 and analytics = 'waiting'`, [id]);
      await recordPublishingMetricEvidence(db, id, { source: 'provider', state: 'unavailable', observedAt: snap.takenAt, collectedAt: snap.takenAt, providerPostId: x.id, metrics: {}, reason: 'provider_returned_no_analytics' });
      continue;
    }
    const m = x.metrics;
    const { rowCount } = await db.query(
      `insert into publishing_metrics (placement_id, measured_at, views, likes, comments, shares, saves, reach, impressions, watch_seconds)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) on conflict do nothing`, [id, m.measuredAt, m.views, m.likes, m.comments, m.shares, m.saves, m.reach, m.impressions, m.watchSeconds]);
    await recordPublishingMetricEvidence(db, id, { source: 'provider', state: 'measured', observedAt: m.measuredAt, collectedAt: snap.takenAt,
      providerPostId: x.id, metrics: { ...m }, reason: null });
    if (rowCount) { measured += 1; await db.query(`update publishing_placements set analytics = 'collected', updated_at = now() where id = $1`, [id]); }
  }

  const queued = posts.filter((x) => x.kind === 'schedule').length;
  await db.query('update publishing_providers set status = $2, plan = coalesce($3, plan), queued = case when $4 then $5 else queued end, checked_at = $6 where id = $1',
    [provider, snap.subscription.active ? 'active' : 'inactive', snap.subscription.plan, snap.complete, snap.posts.filter((x) => x.kind === 'schedule').length, snap.takenAt]);
  await refreshHealth(db, provider, snap);
  return { read: snap.posts.length, noAccount: snap.posts.length - posts.length, queued, added: r.inserts.length, changed: r.updates.length, measured };
}

async function refreshHealth(db: Db, provider: string, snap: P.ProviderSnapshot): Promise<void> {
  const rows = await loadPlacements(db, provider);
  const listed = new Map(snap.accounts.map((a) => [`${provider}:${a.providerAccountId}`, a]));
  const { rows: external } = await db.query<{ id: string }>(`select id from publishing_placements where provider = $1 and origin = 'external'`, [provider]);
  const byHand = new Set(external.map((e) => e.id));
  for (const a of await loadAccounts(db, provider)) {
    const v = P.accountHealth(listed.get(a.id), rows.filter((r) => r.accountId === a.id && !byHand.has(r.id)), snap.takenAt);
    await db.query(`update publishing_accounts set health = $2, health_evidence = $3, health_checked_at = $4, last_published_at = coalesce($5, last_published_at), last_failed_at = coalesce($6, last_failed_at), updated_at = now() where id = $1`,
      [a.id, v.health, v.evidence, snap.takenAt, v.lastPublishedAt, v.lastFailedAt]);
  }
}

/** Outside any transaction: these are slow, and each result stands alone. */
async function checkMedia(ctx: HandlerContext, provider: string, read: (url: string, probe: boolean) => Promise<MediaReading>): Promise<void> {
  const { rows } = await ctx.pool.query<{ url: string; probe: boolean }>(
    `select u.url, bool_or(p.status in ('waiting','scheduled','failed')) and not coalesce(bool_or(m.probed_at is not null), false) as probe
       from publishing_placements p cross join lateral jsonb_array_elements_text(p.media_urls) u(url)
       left join publishing_media m on m.url = u.url
      where p.provider = $1 and (p.status in ('waiting','scheduled','submitted') or (p.status = 'failed' and p.resolution is null) or p.published_at > now() - interval '30 days')
        and (m.url is null
             or ((m.reachable is distinct from true or m.fingerprint is null) and m.checked_at < now() - interval '1 hour')
             or (p.status = 'scheduled' and p.scheduled_at < now() + interval '1 day' and m.checked_at < now() - interval '12 hours'))
      group by u.url order by min(case when p.status in ('scheduled','waiting') then p.planned_at else p.planned_at + interval '1 year' end) limit $2`, [provider, MEDIA_PER_RUN]);
  const work = [...rows];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let w = work.shift(); w; w = work.shift()) {
      const m = await read(w.url, w.probe);
      await ctx.pool.query(
        `insert into publishing_media (url, fingerprint, bytes, media_type, width, height, duration_s, video_codec, has_audio, reachable, error, checked_at, probed_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,now(),case when $12 then now() end)
         on conflict (url) do update set fingerprint = coalesce(excluded.fingerprint, publishing_media.fingerprint), bytes = coalesce(excluded.bytes, publishing_media.bytes), media_type = coalesce(excluded.media_type, publishing_media.media_type),
           width = coalesce(excluded.width, publishing_media.width), height = coalesce(excluded.height, publishing_media.height), duration_s = coalesce(excluded.duration_s, publishing_media.duration_s),
           video_codec = coalesce(excluded.video_codec, publishing_media.video_codec), has_audio = coalesce(excluded.has_audio, publishing_media.has_audio),
           reachable = excluded.reachable, error = excluded.error, checked_at = now(), probed_at = coalesce(excluded.probed_at, publishing_media.probed_at)`,
        [m.url, m.fingerprint, m.bytes, m.mediaType, m.width, m.height, m.durationS, m.videoCodec, m.hasAudio, m.reachable, m.error, m.probed]);
    }
  }));
}

async function checkPublic(ctx: HandlerContext, check: typeof P.checkPublicPost): Promise<void> {
  const { rows } = await ctx.pool.query<{ id: string; platform: string; public_url: string; handle: string; verification_attempts: number }>(
    `select p.id, p.platform, p.public_url, a.handle, p.verification_attempts from publishing_placements p join publishing_accounts a on a.id = p.account_id
      where p.status = 'published' and p.verification = 'provider_confirmed' and p.public_url is not null and p.verification_attempts < $1 and p.published_at < now() - interval '3 minutes'
      order by p.verification_attempts, p.published_at desc limit $2`, [PUBLIC_CHECK_TRIES, PUBLIC_CHECKS_PER_RUN]);
  for (const r of rows) {
    const { result, postId } = await check({ platform: r.platform, url: r.public_url, handle: r.handle });
    if (result === 'visible') {
      await patchPlacement(ctx.pool, r.id, { status: 'verified', verification: 'public_confirmed' }, 'verified');
      await ctx.pool.query('update publishing_placements set verified_at = now(), platform_post_id = coalesce($2, platform_post_id), verification_attempts = verification_attempts + 1 where id = $1', [r.id, postId]);
    } else {
      // "Not here" must be said on every try: a new post can take a while to appear.
      const { rows: [n] } = await ctx.pool.query<{ absent: number }>(
        `with e as (insert into publishing_events (placement_id, kind, detail) values ($1, $2, '{}') returning 1)
         update publishing_placements set verification_attempts = verification_attempts + 1, platform_post_id = coalesce($3, platform_post_id) where id = $1
         returning (select count(*)::int from publishing_events where placement_id = $1 and kind = 'public_absent') + (select ($2 = 'public_absent')::int from e) as absent`, [r.id, `public_${result}`, postId]);
      if (result === 'absent' && n!.absent >= 3) await patchPlacement(ctx.pool, r.id, { verification: 'not_visible' }, 'not_visible');
    }
  }
}

/**
 * The provider measures a post about a day after it goes out and again days later, and never YouTube.
 * Between those, the post's own public page is read about four times a day. Instagram's page counts
 * differently; both sources retain their own evidence instead of erasing history.
 */
async function measurePublic(ctx: HandlerContext, read: typeof P.readPublicCounts): Promise<void> {
  const { rows } = await ctx.pool.query<{ id: string; platform: string; post_id: string; public_url: string }>(
    `select id, platform, post_id, public_url from (
       select p.id, p.platform, p.platform_post_id as post_id, p.public_url, row_number() over (partition by p.platform order by greatest(m.at,e.at) nulls first, p.published_at desc) as turn
         from publishing_placements p left join lateral (select max(measured_at) as at, bool_or(reach is not null) as from_provider from publishing_metrics where placement_id = p.id) m on true
         left join lateral (select max(at) as at from publishing_events where placement_id=p.id and kind='metric_snapshot' and detail->>'source'='public_page') e on true
        where p.platform = any($1::text[]) and p.status = 'verified' and p.platform_post_id is not null and p.published_at > now() - interval '30 days'
          and (greatest(m.at,e.at) is null or greatest(m.at,e.at) < now() - interval '6 hours') and not (p.platform = 'instagram' and coalesce(m.from_provider, false))) x
      where turn <= $2`, [P.PUBLIC_COUNT_PLATFORMS, COUNTS_PER_RUN]);
  for (const r of rows) {
    const c = await read({ platform: r.platform, postId: r.post_id, url: r.public_url });
    const observedAt = new Date().toISOString();
    await recordPublishingMetricEvidence(ctx.pool, r.id, { source: 'public_page', state: c ? 'measured' : 'unavailable', observedAt, collectedAt: observedAt,
      providerPostId: r.post_id, metrics: c ? { ...c } : {}, reason: c ? null : 'exact_public_counter_unavailable' });
    if (!c) continue;
    await ctx.pool.query('insert into publishing_metrics (placement_id, measured_at, views, likes, comments, shares) values ($1, now(), $2, $3, $4, $5) on conflict do nothing', [r.id, c.views, c.likes, c.comments, c.shares]);
    await ctx.pool.query(`update publishing_placements set analytics = 'collected', updated_at = now() where id = $1`, [r.id]);
  }
}

/** Read the public page of each account with an open failure, and pick out the ones that are up after all. */
async function lookForFailures(ctx: HandlerContext, provider: string, read: typeof P.readPublicAccount): Promise<{ lists: Map<string, P.PublicList | null>; posts: P.ProviderPost[] }> {
  const failures = (await loadPlacements(ctx.pool, provider)).filter((p) => p.status === 'failed' && !p.resolution && !p.pendingAttemptFor && Date.now() - P.ms(p.plannedAt) < 14 * P.DAY);
  const accounts = new Map((await loadAccounts(ctx.pool, provider)).map((a) => [a.id, a]));
  const known = new Set((await ctx.pool.query<{ url: string }>('select public_url as url from publishing_placements where provider = $1 and public_url is not null', [provider])).rows.map((r) => r.url));
  const lists = new Map<string, P.PublicList | null>();
  const posts: P.ProviderPost[] = [];
  for (const p of failures) {
    const a = accounts.get(p.accountId);
    if (!a) continue;
    if (!lists.has(a.id)) lists.set(a.id, await read({ platform: a.platform, handle: a.handle }));
    const up = P.findPublic(lists.get(a.id), p);
    if (!up || known.has(up.url)) continue;
    known.add(up.url);
    posts.push({ kind: 'published', id: `public:${up.postId}`, providerAccountId: a.providerAccountId, platform: a.platform, caption: up.caption, title: null, mediaUrls: [], settings: null, at: up.at, url: up.url, error: null, external: true, metrics: null });
  }
  return { lists, posts };
}

export interface SubmitPayload extends Record<string, unknown> { placementId: string; reason: 'recovery' | 'queue'; at: string }

/** Checks, plans and exceptions, over the ledger as it now stands. */
async function decide(db: Db, provider: string, snap: P.ProviderSnapshot, lists: Map<string, P.PublicList | null>): Promise<{ submit: SubmitPayload[]; counts: Record<string, number> }> {
  const control = await loadControl(db, true);
  const limits = await loadLimits(db, provider);
  const accounts = await loadAccounts(db, provider);
  const byId = new Map(accounts.map((a) => [a.id, a]));
  const media = await loadMedia(db);

  // Fingerprints first: every duplicate rule below reads them.
  for (const p of await loadPlacements(db, provider)) {
    if (p.mediaFingerprint || p.mediaUrls.length === 0) continue;
    const mark = P.combineFingerprints(p.mediaUrls.map((u) => media.marks.get(u)));
    if (mark) await db.query('update publishing_placements set media_fingerprint = $2 where id = $1', [p.id, mark]);
  }
  const rows = await loadPlacements(db, provider);
  const {rows:founderRows}=await db.query<{id:string}>("select id from publishing_placements where provider=$1 and placement_key like 'founder:%'",[provider]);
  const founderIds=new Set(founderRows.map(r=>r.id));
  const now = snap.takenAt;

  for (const p of rows) {
    if (p.status !== 'scheduled' && p.status !== 'waiting') continue;
    const findings = P.validatePlacement(p, { now, account: byId.get(p.accountId), media: media.facts, others: rows, limits, subscriptionActive: snap.subscription.active });
    const state = P.validationState(findings);
    await db.query(`update publishing_placements set validation = $2, validation_findings = $3, validated_at = $4, updated_at = case when validation = $2 and validation_findings = $3::jsonb then updated_at else now() end where id = $1`, [p.id, state, JSON.stringify(findings), now]);
    p.validation = state;
  }

  const { rows: last } = await db.query<{ id: string; at: Date | null }>('select id, last_published_at as at from publishing_accounts where provider = $1', [provider]);
  const lastBy = new Map(last.map((l) => [l.id, l.at?.toISOString() ?? null]));
  const submit: SubmitPayload[] = [];
  let asks = 0;
  // Two failures planned in one pass must not be given the same hour.
  const given = new Map<string, string>();
  for (const p of rows) {
    const account = byId.get(p.accountId);
    // Older than two weeks and never settled: history, not work.
    if (p.status !== 'failed' || p.resolution || !account || P.ms(now) - P.ms(p.plannedAt) > 14 * P.DAY) continue;
    if(founderIds.has(p.id)){await note(db,p.id,'Founder exact appointment requires reconciliation; automatic recovery is disabled.',null);continue;}
    let plan = P.planRecovery(p, { now, timezone: control.timezone, account, others: rows.map((r) => (given.has(r.id) ? { ...r, pendingAttemptFor: given.get(r.id)! } : r)), limits, lastPublishedAt: lastBy.get(p.accountId) ?? null, looked: P.covers(lists.get(p.accountId), p) });
    if (plan.action === 'repost') {
      const problem = blocking(p, plan.at, { now, account, media: media.facts, others: rows, limits, subscriptionActive: snap.subscription.active });
      if (problem) plan = { action: 'ask', why: problem };
    }
    if (plan.action === 'resolve' && plan.resolution === 'already_published') {
      await patchPlacement(db, p.id, { resolution: 'already_published', resolutionPlacementId: plan.by }, 'resolved', { why: plan.why });
      await note(db, p.id, null, null);
      // Its place in the feed changes too: it is now the post that made good a failure.
      await db.query('update publishing_placements set updated_at = now() where id = $1', [plan.by]);
      p.resolution = 'already_published';
    } else if (plan.action === 'resolve') {
      // Replaced by a queued copy: stays open until that copy is live.
      if (p.resolutionPlacementId !== plan.by) await patchPlacement(db, p.id, { resolutionPlacementId: plan.by }, 'queued_again', { why: plan.why });
      p.resolutionPlacementId = plan.by;
      await note(db, p.id, plan.why, null);
    } else if (plan.action === 'repost') {
      given.set(p.id, plan.at);
      await note(db, p.id, `${control.mode === 'observe' ? 'Suggested repost. ' : 'Will be reposted. '}${plan.why}`, plan.at);
      if (control.mode !== 'observe') submit.push({ placementId: p.id, reason: 'recovery', at: plan.at });
    } else {
      if (plan.action === 'ask') asks += 1;
      await note(db, p.id, plan.why, plan.action === 'wait' ? plan.until : null);
    }
  }

  const queued = snap.posts.filter((x) => x.kind === 'schedule').length;
  // A partial reading undercounts the queue, so it never decides there is room.
  const occupied=queued+rows.filter(r=>r.pendingAttemptFor).length;
  if(control.mode==='manage'&&snap.complete)for(const p of P.pickForQueue(rows,limits,{now,queued:occupied,max:TOP_UP_PER_RUN,eligibleIds:new Set(rows.filter(r=>!founderIds.has(r.id)).map(r=>r.id))}))submit.push({placementId:p.id,reason:'queue',at:p.plannedAt});
  if(snap.complete&&['observe','manage'].includes(control.mode)){
    const eligible=new Set<string>();
    for(const p of rows)if(founderIds.has(p.id)&&p.status==='waiting'&&!(await founderDispatchHold(db,p,p.plannedAt,rows,snap)))eligible.add(p.id);
    for(const p of P.pickForQueue(rows,limits,{now,queued:occupied+submit.length,max:TOP_UP_PER_RUN-submit.length,eligibleIds:eligible}))submit.push({placementId:p.id,reason:'queue',at:p.plannedAt});
  }

  let open = 0;
  if (snap.complete) {
    const issues = P.detectIssues({ now, timezone: control.timezone, accounts, rows, limits, queued });
    open = issues.length;
    for (const i of issues) await db.query(
      `insert into publishing_issues (issue_key, kind, severity, needs_person, brand, platform, account_id, placement_id, title, what_to_do) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       on conflict (issue_key) where resolved_at is null do update set severity = excluded.severity, brand = excluded.brand, needs_person = excluded.needs_person, title = excluded.title, what_to_do = excluded.what_to_do, last_seen_at = now()`,
      [i.key, i.kind, i.severity, i.needsPerson, i.brand, i.platform, i.accountId, i.placementId, i.title, i.whatToDo]);
    await db.query('update publishing_issues set resolved_at = now() where resolved_at is null and not (issue_key = any($1::text[]))', [issues.map((i) => i.key)]);
  }
  return { submit, counts: { issues: open, toSend: submit.length, asks } };
}

const note = (db: Db, id: string, action: string | null, when: string | null) =>
  db.query('update publishing_placements set next_action = $2, next_action_at = $3, updated_at = now() where id = $1 and (next_action is distinct from $2 or next_action_at is distinct from $3::timestamptz)', [id, action, when]);

/** The first reason this post may not go out at that time, or null. */
export function blocking(p: P.Placement, at: string, ctx: P.ValidateContext): string | null {
  // The failed row holds no place in the queue, so it is judged as the post it would become.
  const f = P.validatePlacement({ ...p, status: 'scheduled', scheduledAt: at }, ctx);
  if (Object.keys(p.settings).length === 0 && (P.PLATFORM_RULES[p.platform]?.requiredSettings.length ?? 0) > 0) return 'The post’s settings were never recorded, so it cannot be rebuilt safely.';
  const unread = f.find((x) => x.code === 'media_unchecked');
  return f.find((x) => x.level === 'error')?.message ?? unread?.message ?? null;
}

export async function loadMedia(db: Db): Promise<{ facts: Map<string, P.MediaFacts>; marks: Map<string, string | null> }> {
  const { rows } = await db.query('select * from publishing_media');
  const facts = new Map<string, P.MediaFacts>();
  const marks = new Map<string, string | null>();
  for (const m of rows) {
    facts.set(m.url, { url: m.url, reachable: m.reachable, error: m.error, bytes: m.bytes === null ? null : Number(m.bytes), mediaType: m.media_type, width: m.width, height: m.height, durationS: m.duration_s === null ? null : Number(m.duration_s), videoCodec: m.video_codec, hasAudio: m.has_audio });
    marks.set(m.url, m.fingerprint);
  }
  return { facts, marks };
}
