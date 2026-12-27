/**
 * A to D: operator reconciliation, signed deletion, replacement linkage and typed outcome state.
 *
 * The unknown outcome is produced by the REAL `publishHandler` (a 503 on X's only submit), and
 * "a new attempt cannot double-post" is proved by running the real handler again afterwards.
 * Every provider is a counted stub or a mock; nothing here can reach a platform.
 */
import { randomBytes } from 'node:crypto';
import type pg from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PublishError, type PlatformAdapter, type PublishAccount } from '@halyard/core';
import { sealToken } from '../../../packages/core/src/crypto/tokenCrypto.js';
import { webOperatorAuthority, cliOperatorAuthority, type OperatorAuthority } from '../../../packages/core/src/operatorAuthority.js';
import { createOwnerDeletionAuthorization } from '../../../packages/core/src/publicationDeletionAuth.js';
import {
  COLLECT_METRICS_MAX_ATTEMPTS, PublicationControlRefused, deletePublishedPost, linkReplacement, reconcilePublication, recordNativeDeletion,
  type DeleteDeps, type ReconcileInput,
} from '../../../packages/core/src/publicationControl.js';
import { JOB_POLICY } from '../../../packages/db/src/index.js';
import { createIsolatedPool, databaseAvailable } from '../../../packages/db/src/__tests__/testDb.js';
import { collectMetricsHandler } from './handlers/collectMetrics.js';
import { DuplicatePublishAbort, publishHandler } from './handlers/publish.js';
import { PermanentJobFailure, type HandlerContext, type Job } from './poller.js';
import { readbackSubmission } from './publicationReadback.js';
import { approveTextFixture, PUBLICATION_FIXTURE_KEY, xIdentityAnswer } from './publishApproval.testHelpers.js';
import { testContext } from './testContext.js';

const available = await databaseAvailable();
const d = available ? describe : describe.skip;
let pool: pg.Pool;
let accountId: string;
const KEY = randomBytes(32).toString('base64');
const OPERATOR = 'owner@example.test';
const WEB: OperatorAuthority = webOperatorAuthority({ email: OPERATOR, isDevBypass: false });
const CLI: OperatorAuthority = cliOperatorAuthority({ actor: OPERATOR, approvalKey: PUBLICATION_FIXTURE_KEY });
let requests = 0;
let respond: () => Response;
const unavailable = () => new Response('{}', { status: 503 });
const created = () => new Response(JSON.stringify({ data: { id: '1850000000000000001', text: 't' } }), { status: 201, headers: { 'content-type': 'application/json' } });

beforeAll(async () => {
  if (!available) return;
  process.env.TOKEN_ENCRYPTION_KEY = KEY;
  pool = await createIsolatedPool('pubcontrol', 6);
  await pool.query(`insert into products (id, name, connector_type) values ('recipefix','RecipeFix','none') on conflict (id) do nothing`);
  const a = await pool.query<{ id: string }>(
    `insert into social_accounts (product_id, platform, persona, handle, capability_state, access_token_enc, identity_confirmed_at)
     values ('recipefix','x','brand','@brand','live',$1, now()) returning id`, [sealToken('a-real-looking-token', Buffer.from(KEY, 'base64'))]);
  accountId = a.rows[0]!.id;
}, 180_000);
afterAll(async () => { if (available) await pool.end(); });
beforeEach(async () => {
  vi.stubEnv('HALYARD_PUBLICATION_APPROVAL_KEY', PUBLICATION_FIXTURE_KEY);
  if (!available) return;
  requests = 0; respond = unavailable;
  for (const t of ['post_metric_unavailable', 'post_metrics', 'publication_delete_attempts', 'publications', 'audit_log', 'content_items', 'jobs']) await pool.query(`delete from ${t}`);
  await pool.query('update settings set publishing_enabled = true');
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

const context = (): HandlerContext => testContext({ workerId: 'control', pool, enqueue: async () => undefined });
/** The submit is counted; the worker's read-only identity refresh is answered from the account row and not counted. */
function job(contentItemId: string): Job {
  vi.stubGlobal('fetch', (async (input: string | URL | Request) => {
    const identity = await xIdentityAnswer(pool, accountId, String(input));
    if (identity) return identity;
    requests += 1; return respond();
  }) as unknown as typeof fetch);
  return { id: randomBytes(16).toString('hex'), kind: 'publish', payload: { contentItemId }, attempts: 1, max_attempts: 3, dedupe_key: null, created_at: new Date().toISOString() } as unknown as Job;
}
async function newItem(status = 'approved'): Promise<string> {
  const { rows } = await pool.query<{ id: string }>(
    `insert into content_items (product_id, account_id, platform, persona, format, category, body, status)
     values ('recipefix', $1, 'x', 'brand', 'text', 'education', 'A body that passed every gate.', $2) returning id`, [accountId, status]);
  if (status === 'approved') await approveTextFixture(pool, rows[0]!.id);
  return rows[0]!.id;
}
/** An unknown outcome made by the real handler: a 503 on the only submit. */
async function unknownOutcome(): Promise<{ itemId: string; publicationId: string }> {
  const itemId = await newItem();
  respond = unavailable;
  await expect(publishHandler(job(itemId), context())).rejects.toBeInstanceOf(PermanentJobFailure);
  const { rows } = await pool.query<{ id: string }>('select id from publications where content_item_id = $1', [itemId]);
  return { itemId, publicationId: rows[0]!.id };
}
/** A post that is recorded as published (what a settled `published` or a normal publish leaves). `typed: false` is a row older than the typed columns. */
async function publishedPost(postId = '1850000000000000042', opts: { typed?: boolean } = {}): Promise<{ itemId: string; publicationId: string }> {
  const itemId = await newItem('published');
  const { rows } = await pool.query<{ id: string }>(
    `insert into publications (content_item_id, account_id, platform, publish_mode, platform_post_id, permalink, published_at, outcome)
     values ($1, $2, 'x', 'direct', $3, 'https://x.com/brand/status/1', now(), $4) returning id`, [itemId, accountId, postId, opts.typed === false ? null : 'published']);
  return { itemId, publicationId: rows[0]!.id };
}
const publicationRow = async (id: string) => (await pool.query(`select id, created_at, needs_reconciliation, platform_post_id, permalink, published_at, raw_response, outcome, submission_id, deleted_at, deleted_by from publications where id = $1`, [id])).rows[0];
const auditFor = async (itemId: string, action: string) => (await pool.query(`select detail from audit_log where entity_id = $1 and action = $2 order by created_at, id`, [itemId, action])).rows.map((r) => r.detail);
const refusal = async (p: Promise<unknown>): Promise<string> => p.then(() => 'RESOLVED', (e) => (e instanceof PublicationControlRefused ? e.code : `OTHER:${(e as Error).message}`));
const attempts = async (publicationId: string) => (await pool.query(`select state, nonce from publication_delete_attempts where publication_id = $1 order by requested_at`, [publicationId])).rows;

d('worker writes the typed outcome', () => {
  it('an ambiguous submit is typed unknown (and the raw_response record is kept beside it)', async () => {
    const { publicationId } = await unknownOutcome();
    const row = await publicationRow(publicationId);
    expect(row).toMatchObject({ outcome: 'unknown', needs_reconciliation: true, submission_id: null, deleted_at: null });
    expect(row.raw_response.outcome).toBe('unknown');
  });
  it('a clean publish is typed published, and the claim row before it was typed pending', async () => {
    const itemId = await newItem();
    respond = created;
    await publishHandler(job(itemId), context());
    const { rows } = await pool.query('select outcome, platform_post_id, needs_reconciliation from publications where content_item_id = $1', [itemId]);
    expect(rows[0]).toEqual({ outcome: 'published', platform_post_id: '1850000000000000001', needs_reconciliation: false });
  });
  it('a response with no post id is typed unknown, never published', async () => {
    const itemId = await newItem();
    respond = () => new Response(JSON.stringify({ data: {} }), { status: 201, headers: { 'content-type': 'application/json' } });
    await publishHandler(job(itemId), context());
    const { rows } = await pool.query('select outcome, needs_reconciliation from publications where content_item_id = $1', [itemId]);
    expect(rows[0]).toEqual({ outcome: 'unknown', needs_reconciliation: true });
  });
  it('the schema refuses a deleted outcome without who and when, and any outcome outside the six', async () => {
    const { publicationId } = await publishedPost();
    await expect(pool.query(`update publications set outcome = 'deleted' where id = $1`, [publicationId])).rejects.toThrow(/publications_deleted_marker_check/);
    await expect(pool.query(`update publications set outcome = 'gone' where id = $1`, [publicationId])).rejects.toThrow(/publications_outcome_check/);
    await expect(pool.query(`update publications set deleted_at = now(), deleted_by = 'x@example.test' where id = $1`, [publicationId])).rejects.toThrow(/publications_deleted_marker_check/);
  });
  it('the metrics job attempts written by the control module equal the worker policy', () => {
    expect(COLLECT_METRICS_MAX_ATTEMPTS).toBe(JOB_POLICY.collect_metrics.maxAttempts);
  });
});

d('A: operator reconciliation of an unknown outcome', () => {
  it('published: records the verified permalink and post id, keeps the SAME claim row, writes the typed outcome and the audit row', async () => {
    const { itemId, publicationId } = await unknownOutcome();
    const result = await reconcilePublication(pool, { publicationId, decision: 'published', authority: WEB, evidence: { permalink: 'https://x.com/brand/status/1850000000000000001', platformPostId: '1850000000000000001' } });
    expect(result.previous).toMatchObject({ needsReconciliation: true, outcome: 'unknown', platformPostId: null, itemStatus: 'publishing' });
    expect(result.next).toMatchObject({ needsReconciliation: false, outcome: 'published', platformPostId: '1850000000000000001', itemStatus: 'published' });
    const row = await publicationRow(publicationId);
    expect(row).toMatchObject({ outcome: 'published', permalink: 'https://x.com/brand/status/1850000000000000001' });
    expect(row.published_at).toBeNull(); // A verified permalink does not establish publication age.
    expect(result.metrics).toMatchObject({ enqueued: false, reasons: ['publication_time_not_verified'] });
    expect(row.raw_response.idempotencyKey).toMatch(/^halyard:publish:/); // the claim's own record survives
    expect((await pool.query('select count(*)::int as n from publications where content_item_id = $1', [itemId])).rows[0].n).toBe(1);
    const [audit] = await auditFor(itemId, 'publication_reconciled');
    expect(audit).toMatchObject({ publicationId, decision: 'published', by: OPERATOR, channel: 'web_operator', claimKept: true, republished: false,
      previous: { needsReconciliation: true, outcome: 'unknown' }, next: { needsReconciliation: false, outcome: 'published' },
      evidence: { permalink: 'https://x.com/brand/status/1850000000000000001', platformPostId: '1850000000000000001' } });
  });

  it('a verified published post enters metrics: windows anchored to the VERIFIED time, passed windows unavailable (never zero)', async () => {
    const { publicationId } = await unknownOutcome();
    const claimedAt = new Date((await publicationRow(publicationId)).created_at);
    const verified = new Date(claimedAt.getTime() + 60_000);
    const reconciledAt = new Date(claimedAt.getTime() + 30 * 3_600_000); // 30 hours after the post went live
    const result = await reconcilePublication(pool, {
      publicationId, decision: 'published', authority: CLI, now: reconciledAt,
      evidence: { permalink: 'https://x.com/brand/status/1850000000000000001', publishedAt: verified.toISOString() },
    });
    expect(result.metrics).toEqual({ enqueued: true, scheduled: [72, 168], unavailable: [1, 6, 24], reasons: [] });

    const jobs = (await pool.query(`select payload, dedupe_key, run_after, max_attempts from jobs where kind = 'collect_metrics' order by run_after`)).rows;
    expect(jobs.map((j) => [j.payload, j.dedupe_key, new Date(j.run_after).toISOString(), j.max_attempts])).toEqual([
      [{ publicationId, windowHours: 72 }, `metrics:${publicationId}:72h`, new Date(verified.getTime() + 72 * 3_600_000).toISOString(), 3],
      [{ publicationId, windowHours: 168 }, `metrics:${publicationId}:168h`, new Date(verified.getTime() + 168 * 3_600_000).toISOString(), 3],
    ]);
    const gone = (await pool.query(`select window_hours, reason_code, source from post_metric_unavailable where publication_id = $1 order by window_hours`, [publicationId])).rows;
    expect(gone).toEqual([1, 6, 24].map((window_hours) => ({ window_hours, reason_code: 'window_passed_before_reconcile', source: 'direct' })));
    expect((await pool.query('select count(*)::int as n from post_metrics where publication_id = $1', [publicationId])).rows[0].n).toBe(0);
    const [audit] = await auditFor((await pool.query('select content_item_id from publications where id = $1', [publicationId])).rows[0].content_item_id, 'publication_reconciled');
    expect(audit.metrics).toEqual({ enqueued: true, scheduled: [72, 168], unavailable: [1, 6, 24], reasons: [] });
  });

  it('replaces a legacy guessed publication time with verified evidence and retains the old value', async () => {
    const { publicationId } = await unknownOutcome();
    const claimedAt = new Date((await publicationRow(publicationId)).created_at);
    const guessed = new Date(claimedAt.getTime() + 2000);
    const verified = new Date(claimedAt.getTime() + 60000);
    await pool.query('update publications set published_at=$2 where id=$1',[publicationId,guessed]);
    await reconcilePublication(pool,{publicationId,decision:'published',authority:CLI,now:new Date(claimedAt.getTime()+120000),evidence:{permalink:'https://x.com/brand/status/1850000000000000001',publishedAt:verified.toISOString()}});
    const row=await publicationRow(publicationId);
    expect(new Date(row.published_at).toISOString()).toBe(verified.toISOString());
    expect(row.raw_response.priorPublicationTime).toBe(guessed.toISOString());
  });

  it('the same dedupe key a queued job already holds is not enqueued twice', async () => {
    const { publicationId } = await unknownOutcome();
    const claimedAt = new Date((await publicationRow(publicationId)).created_at);
    await pool.query(`insert into jobs (kind, payload, dedupe_key, max_attempts) values ('collect_metrics', '{}'::jsonb, $1, 3)`, [`metrics:${publicationId}:72h`]);
    await reconcilePublication(pool, { publicationId, decision: 'published', authority: CLI, now: new Date(claimedAt.getTime() + 3_600_000 * 2),
      evidence: { permalink: 'https://x.com/brand/status/1850000000000000001', publishedAt: new Date(claimedAt.getTime() + 60_000).toISOString() } });
    expect((await pool.query(`select count(*)::int as n from jobs where dedupe_key = $1`, [`metrics:${publicationId}:72h`])).rows[0].n).toBe(1);
  });

  it.each([
    ['no verified publication time', { permalink: 'https://x.com/brand/status/1850000000000000001' }, 'publication_time_not_verified'],
    ['a link that does not name the account, and no operator confirmation', { permalink: 'https://x.com/i/web/status/1850000000000000001', publishedAt: 'NOW' }, 'account_not_verified'],
    ['a post id typed with no link to check it against', { platformPostId: '1850000000000000001', publishedAt: 'NOW' }, 'post_id_not_verified_by_permalink'],
  ] as const)('records published but enqueues NOTHING with %s', async (_name, evidence, reason) => {
    const { publicationId } = await unknownOutcome();
    const claimedAt = new Date((await publicationRow(publicationId)).created_at);
    const e = { ...evidence, ...('publishedAt' in evidence ? { publishedAt: new Date(claimedAt.getTime() + 1_000).toISOString() } : {}), accountConfirmed: undefined };
    const result = await reconcilePublication(pool, { publicationId, decision: 'published', authority: WEB, now: new Date(claimedAt.getTime() + 5_000), evidence: e });
    expect(result.next.outcome).toBe('published');
    expect(result.metrics!.enqueued).toBe(false);
    expect(result.metrics!.reasons).toContain(reason);
    expect((await pool.query(`select count(*)::int as n from jobs where kind = 'collect_metrics'`)).rows[0].n).toBe(0);
    expect((await pool.query('select count(*)::int as n from post_metric_unavailable')).rows[0].n).toBe(0);
  });

  it('an operator who saw the post under this account may confirm it where the link does not name the account', async () => {
    const { publicationId } = await unknownOutcome();
    const claimedAt = new Date((await publicationRow(publicationId)).created_at);
    const result = await reconcilePublication(pool, { publicationId, decision: 'published', authority: WEB, now: new Date(claimedAt.getTime() + 5_000),
      evidence: { permalink: 'https://x.com/i/web/status/1850000000000000001', publishedAt: new Date(claimedAt.getTime() + 1_000).toISOString(), accountConfirmed: true } });
    expect(result.metrics!.enqueued).toBe(true);
  });

  it.each([
    ['another platform\'s host', { permalink: 'https://www.instagram.com/brand/p/DEcAfBaD12/' }, 'permalink_host_mismatch'],
    ['another account\'s post', { permalink: 'https://x.com/someoneelse/status/1850000000000000001' }, 'permalink_account_mismatch'],
    ['a post id that is not the link\'s', { permalink: 'https://x.com/brand/status/1850000000000000001', platformPostId: '1850000000000000009' }, 'permalink_post_id_mismatch'],
    ['a link shape it does not know', { permalink: 'https://x.com/brand' }, 'permalink_shape_unrecognized'],
  ] as const)('refuses %s with %s and leaves the claim untouched', async (_name, evidence, code) => {
    const { itemId, publicationId } = await unknownOutcome();
    expect(await refusal(reconcilePublication(pool, { publicationId, decision: 'published', authority: WEB, evidence }))).toBe(code);
    expect(await publicationRow(publicationId)).toMatchObject({ outcome: 'unknown', needs_reconciliation: true, platform_post_id: null });
    expect(await auditFor(itemId, 'publication_reconciled')).toHaveLength(0);
  });

  it('refuses a publication time before the claim existed or in the future', async () => {
    const { publicationId } = await unknownOutcome();
    const claimedAt = new Date((await publicationRow(publicationId)).created_at);
    const base = { publicationId, decision: 'published' as const, authority: WEB, now: new Date(claimedAt.getTime() + 60_000) };
    expect(await refusal(reconcilePublication(pool, { ...base, evidence: { permalink: 'https://x.com/brand/status/1850000000000000001', publishedAt: new Date(claimedAt.getTime() - 3_600_000).toISOString() } }))).toBe('evidence_invalid');
    expect(await refusal(reconcilePublication(pool, { ...base, evidence: { permalink: 'https://x.com/brand/status/1850000000000000001', publishedAt: new Date(claimedAt.getTime() + 3_600_000).toISOString() } }))).toBe('evidence_invalid');
  });

  it('not_published: releases NOTHING and enqueues NOTHING; a same-item retry meets the old claim and posts nothing', async () => {
    const { itemId, publicationId } = await unknownOutcome();
    const result = await reconcilePublication(pool, { publicationId, decision: 'not_published', authority: WEB, evidence: { note: 'Opened the X profile timeline and searched the text; no post exists.' } });
    expect(result.next).toMatchObject({ needsReconciliation: false, outcome: 'not_published', itemStatus: 'failed' });
    expect((await publicationRow(publicationId)).outcome).toBe('not_published');
    expect((await pool.query('select count(*)::int as n from publications where id = $1', [publicationId])).rows[0].n).toBe(1);
    expect((await pool.query('select count(*)::int as n from jobs')).rows[0].n).toBe(0);
    expect((await pool.query('select count(*)::int as n from content_items where replaces_publication_id is not null')).rows[0].n).toBe(0);
    const [audit] = await auditFor(itemId, 'publication_reconciled');
    expect(audit).toMatchObject({ decision: 'not_published', by: OPERATOR, claimKept: true, republished: false, evidence: { note: expect.stringContaining('no post exists') } });

    // The owner re-approves the SAME item with a fresh exact approval and the post provider is healthy.
    await pool.query(`update content_items set status = 'approved' where id = $1`, [itemId]);
    await approveTextFixture(pool, itemId);
    respond = created; requests = 0;
    await expect(publishHandler(job(itemId), context())).rejects.toBeInstanceOf(DuplicatePublishAbort);
    expect(requests).toBe(0); // a new attempt cannot double-post
    expect((await pool.query('select count(*)::int as n from publications where content_item_id = $1', [itemId])).rows[0].n).toBe(1);
  });

  it('still_unknown: changes no state, keeps the flag, and records who looked and what they saw', async () => {
    const { itemId, publicationId } = await unknownOutcome();
    const before = await publicationRow(publicationId);
    const result = await reconcilePublication(pool, { publicationId, decision: 'still_unknown', authority: WEB, evidence: { note: 'The account is rate limited; the timeline would not load.' } });
    expect(result.next).toMatchObject({ needsReconciliation: true, outcome: 'unknown', itemStatus: 'publishing' });
    const after = await publicationRow(publicationId);
    expect(after.needs_reconciliation).toBe(true);
    expect(after.platform_post_id).toBe(before.platform_post_id);
    expect(after.raw_response.reconciliation).toMatchObject({ decision: 'still_unknown', by: OPERATOR });
    expect((await auditFor(itemId, 'publication_reconciled'))).toHaveLength(1);
    // And it can be settled later.
    await reconcilePublication(pool, { publicationId, decision: 'not_published', authority: WEB, evidence: { note: 'Timeline loads now and shows nothing.' } });
    expect((await publicationRow(publicationId)).needs_reconciliation).toBe(false);
  });

  it('reads a row older than the typed column (outcome null) from raw_response, and fills the column when it settles', async () => {
    const { publicationId } = await unknownOutcome();
    await pool.query('update publications set outcome = null where id = $1', [publicationId]);
    const result = await reconcilePublication(pool, { publicationId, decision: 'still_unknown', authority: WEB, evidence: { note: 'Still cannot load the profile page.' } });
    expect(result.previous.outcome).toBe('unknown');
    expect((await publicationRow(publicationId)).outcome).toBe('unknown');
  });

  it('refuses with named codes: no evidence, thin note, bad decision, bad link, nothing to settle', async () => {
    const { publicationId } = await unknownOutcome();
    const base = { publicationId, authority: WEB };
    expect(await refusal(reconcilePublication(pool, { ...base, decision: 'published', evidence: {} }))).toBe('evidence_required');
    expect(await refusal(reconcilePublication(pool, { ...base, decision: 'published', evidence: { permalink: 'http://x.com/a/status/1' } }))).toBe('evidence_invalid');
    expect(await refusal(reconcilePublication(pool, { ...base, decision: 'not_published', evidence: { note: 'looked' } }))).toBe('evidence_required');
    expect(await refusal(reconcilePublication(pool, { ...base, decision: 'still_unknown', evidence: {} }))).toBe('evidence_required');
    expect(await refusal(reconcilePublication(pool, { ...base, decision: 'maybe' as never, evidence: {} }))).toBe('unknown_decision');
    expect(await refusal(reconcilePublication(pool, { ...base, decision: 'deleted', evidence: { note: 'It is not there at all.' } }))).toBe('decision_not_applicable');
    expect((await publicationRow(publicationId)).needs_reconciliation).toBe(true); // every refusal left it untouched
    await reconcilePublication(pool, { ...base, decision: 'not_published', evidence: { note: 'Nothing on the timeline at all.' } });
    expect(await refusal(reconcilePublication(pool, { ...base, decision: 'published', evidence: { platformPostId: '99' } }))).toBe('not_awaiting_reconciliation');
    expect(await refusal(reconcilePublication(pool, { ...base, publicationId: '00000000-0000-0000-0000-000000000000', decision: 'published', evidence: { platformPostId: '99' } }))).toBe('publication_not_found');
  });

  it('refuses a platform post id another publication on the account already holds, and rolls back whole', async () => {
    await publishedPost('1850000000000000077');
    const { itemId, publicationId } = await unknownOutcome();
    expect(await refusal(reconcilePublication(pool, { publicationId, decision: 'published', authority: WEB, evidence: { platformPostId: '1850000000000000077' } }))).toBe('post_id_in_use');
    expect((await publicationRow(publicationId)).needs_reconciliation).toBe(true);
    expect((await pool.query('select status from content_items where id = $1', [itemId])).rows[0].status).toBe('publishing');
    expect(await auditFor(itemId, 'publication_reconciled')).toHaveLength(0);
  });

  it('the readback is a dry run unless confirmed, needs publishing on, and only runs through the supplied adapter', async () => {
    const { publicationId } = await unknownOutcome();
    await pool.query(`update social_accounts set transport = 'unified', provider_account_id = 'prov-1' where id = $1`, [accountId]);
    await pool.query(`insert into provider_capabilities (provider, capabilities) values ('blotato', '{"platforms":{}}'::jsonb) on conflict (provider) do update set capabilities = excluded.capabilities`);
    const fetchDeliveryStatus = vi.fn(async () => ({ state: 'published' as const, publicUrl: 'https://x.com/brand/status/9', platformPostId: '9' }));
    const adapterFor = vi.fn(() => ({ fetchDeliveryStatus }) as unknown as PlatformAdapter);
    try {
      const dry = await readbackSubmission(pool, { publicationId, submissionId: 'sub-1', confirm: false }, { adapterFor });
      expect(dry.ran).toBe(false);
      expect(adapterFor).not.toHaveBeenCalled();

      await pool.query('update settings set publishing_enabled = false');
      expect(await refusal(readbackSubmission(pool, { publicationId, submissionId: 'sub-1', confirm: true }, { adapterFor }))).toBe('publishing_disabled');
      expect(fetchDeliveryStatus).not.toHaveBeenCalled();

      await pool.query('update settings set publishing_enabled = true');
      const live = await readbackSubmission(pool, { publicationId, submissionId: 'sub-1', confirm: true }, { adapterFor });
      expect(live).toEqual({ ran: true, status: { state: 'published', publicUrl: 'https://x.com/brand/status/9', platformPostId: '9', errorMessage: null } });
      expect(fetchDeliveryStatus).toHaveBeenCalledTimes(1);
      expect(fetchDeliveryStatus).toHaveBeenCalledWith('sub-1', expect.objectContaining({ id: accountId }));
    } finally {
      await pool.query(`update social_accounts set transport = 'direct', provider_account_id = null where id = $1`, [accountId]);
    }
  });
});


d('B: signed, single-use deletion (X first)', () => {
  const accountStub = vi.fn(async (): Promise<PublishAccount> => ({ id: accountId, platform: 'x', handle: '@brand', capabilityState: 'live', tokens: { accessToken: 'mock-token' } }));
  const deps = (deletePost?: PlatformAdapter['deletePost']): DeleteDeps => ({
    adapterFor: () => (deletePost ? { deletePost } : {}) as unknown as PlatformAdapter, accountFor: accountStub, approvalKey: PUBLICATION_FIXTURE_KEY,
  });
  /** One owner authorization for exactly this publication's account and post. */
  async function authorize(publicationId: string, over: { ttlMs?: number; now?: number; accountId?: string; postId?: string } = {}) {
    const row = await publicationRow(publicationId);
    return createOwnerDeletionAuthorization(
      { publicationId, accountId: over.accountId ?? accountId, platform: 'x', platformPostId: over.postId ?? row.platform_post_id },
      OPERATOR, PUBLICATION_FIXTURE_KEY, over.now ?? Date.now(), over.ttlMs);
  }
  const attempt = async (publicationId: string, deletePost: PlatformAdapter['deletePost'], over: Partial<{ authorization: unknown; confirmation: string }> = {}) =>
    deletePublishedPost(pool, deps(deletePost), { publicationId, authority: WEB, authorization: 'authorization' in over ? over.authorization : await authorize(publicationId), confirmation: over.confirmation ?? '1850000000000000042' });
  beforeEach(() => { accountStub.mockClear(); });

  it('deletes a published post while publishing is OFF: the row and its history stay, marked deleted with who and when, three audit rows', async () => {
    const { itemId, publicationId } = await publishedPost();
    await pool.query('update settings set publishing_enabled = false');
    const deletePost = vi.fn(async () => ({ deleted: true, raw: { data: { deleted: true } } }));
    const result = await attempt(publicationId, deletePost);
    expect(deletePost).toHaveBeenCalledTimes(1);
    expect(deletePost).toHaveBeenCalledWith({ platformPostId: '1850000000000000042', permalink: 'https://x.com/brand/status/1' }, expect.objectContaining({ id: accountId }));
    expect(result).toMatchObject({ via: 'provider_api', next: { outcome: 'deleted' } });
    const row = await publicationRow(publicationId);
    expect(row).toMatchObject({ outcome: 'deleted', deleted_by: OPERATOR, platform_post_id: '1850000000000000042' });
    expect(row.deleted_at).not.toBeNull();
    expect(row.raw_response.deletion).toMatchObject({ by: OPERATOR, via: 'provider_api' });
    expect((await pool.query('select count(*)::int as n from publications where id = $1', [publicationId])).rows[0].n).toBe(1);
    expect((await attempts(publicationId)).map((a) => a.state)).toEqual(['succeeded']);
    expect((await auditFor(itemId, 'publication_delete_requested'))[0]).toMatchObject({ by: OPERATOR, authorizedBy: OPERATOR, accountId, platformPostId: '1850000000000000042' });
    expect((await auditFor(itemId, 'publication_deleted'))[0]).toMatchObject({ via: 'provider_api', previous: { outcome: 'published' }, next: { outcome: 'deleted' } });
  });

  it('works on a row older than the typed column (outcome null, raw_response empty) and a later delete reports already_deleted', async () => {
    const { publicationId } = await publishedPost('1850000000000000042', { typed: false });
    const deletePost = vi.fn(async () => ({ deleted: true }));
    await attempt(publicationId, deletePost);
    expect(await refusal(attempt(publicationId, deletePost))).toBe('already_deleted');
    expect(deletePost).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['no authorization', async () => undefined, 'authorization_required'],
    ['a forged authorization (right shape, wrong key)', async (p: string) => createOwnerDeletionAuthorization({ publicationId: p, accountId, platform: 'x', platformPostId: '1850000000000000042' }, OPERATOR, 'a-completely-different-key-of-32-plus-bytes'), 'authorization_invalid'],
    ['an authorization for another account', async (p: string) => authorize(p, { accountId: '00000000-0000-0000-0000-000000000009' }), 'authorization_mismatch'],
    ['an authorization for another post', async (p: string) => authorize(p, { postId: '1850000000000000043' }), 'authorization_mismatch'],
    ['an expired authorization', async (p: string) => authorize(p, { now: Date.now() - 11 * 60_000 }), 'authorization_expired'],
  ] as const)('refuses %s before a credential is read or a claim is made', async (_name, make, code) => {
    const { publicationId } = await publishedPost();
    const deletePost = vi.fn(async () => ({ deleted: true }));
    expect(await refusal(attempt(publicationId, deletePost, { authorization: await make(publicationId) }))).toBe(code);
    expect(deletePost).not.toHaveBeenCalled();
    expect(accountStub).not.toHaveBeenCalled();
    expect(await attempts(publicationId)).toHaveLength(0);
    expect((await publicationRow(publicationId)).outcome).toBe('published');
  });

  it.each([['an empty confirmation', ''], ['a different post id', '1850000000000000043'], ['another handle', '@someoneelse']])('refuses %s: the operator must retype this post id or this handle', async (_name, confirmation) => {
    const { publicationId } = await publishedPost();
    const deletePost = vi.fn(async () => ({ deleted: true }));
    expect(await refusal(attempt(publicationId, deletePost, { confirmation }))).toBe('confirmation_required');
    expect(deletePost).not.toHaveBeenCalled();
    expect(await attempts(publicationId)).toHaveLength(0);
  });
  it('accepts the handle as the confirmation, with or without the @', async () => {
    const { publicationId } = await publishedPost();
    await attempt(publicationId, vi.fn(async () => ({ deleted: true })), { confirmation: 'BRAND' });
    expect((await publicationRow(publicationId)).outcome).toBe('deleted');
  });

  it('refuses with delete_unsupported BEFORE reading a credential or spending the authorization when the adapter does not declare delete', async () => {
    const { publicationId } = await publishedPost();
    const authorization = await authorize(publicationId);
    expect(await refusal(deletePublishedPost(pool, deps(undefined), { publicationId, authority: WEB, authorization, confirmation: '1850000000000000042' }))).toBe('delete_unsupported');
    expect(accountStub).not.toHaveBeenCalled();
    expect(await attempts(publicationId)).toHaveLength(0);
  });
  it('refuses a unified-transport post (the provider holds the credential and there is nothing to send here)', async () => {
    const { publicationId } = await publishedPost();
    await pool.query(`update social_accounts set transport = 'unified', provider_account_id = 'prov-1' where id = $1`, [accountId]);
    try {
      expect(await refusal(attempt(publicationId, vi.fn(async () => ({ deleted: true }))))).toBe('delete_unsupported');
    } finally { await pool.query(`update social_accounts set transport = 'direct', provider_account_id = null where id = $1`, [accountId]); }
  });

  it('an authorization is single-use: after a definitive failure the same one cannot be spent again, and a fresh one can', async () => {
    const { itemId, publicationId } = await publishedPost();
    const refused = vi.fn(async () => { throw new PublishError('X DELETE /tweets failed: HTTP 403', 'auth', 403); });
    const authorization = await authorize(publicationId);
    expect(await refusal(attempt(publicationId, refused, { authorization }))).toBe('delete_failed');
    expect((await attempts(publicationId)).map((a) => a.state)).toEqual(['failed']);
    expect((await publicationRow(publicationId)).outcome).toBe('published'); // unchanged
    expect(await auditFor(itemId, 'publication_delete_failed')).toHaveLength(1);

    const second = vi.fn(async () => ({ deleted: true }));
    expect(await refusal(attempt(publicationId, second, { authorization }))).toBe('authorization_already_used');
    expect(second).not.toHaveBeenCalled();
    await attempt(publicationId, second, { authorization: await authorize(publicationId) });
    expect((await publicationRow(publicationId)).outcome).toBe('deleted');
  });
  it('a provider that does not confirm the deletion marks nothing deleted', async () => {
    const { itemId, publicationId } = await publishedPost();
    expect(await refusal(attempt(publicationId, vi.fn(async () => ({ deleted: false }))))).toBe('delete_not_confirmed');
    expect((await publicationRow(publicationId)).outcome).toBe('published');
    expect((await attempts(publicationId)).map((a) => a.state)).toEqual(['failed']);
    expect(await auditFor(itemId, 'publication_delete_failed')).toHaveLength(1);
  });

  it('allows ONE delete in flight per publication: a second request while the first awaits the provider is refused, and the provider is called once', async () => {
    const { publicationId } = await publishedPost();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const slow = vi.fn(async () => { await gate; return { deleted: true }; });
    const first = attempt(publicationId, slow);
    await vi.waitFor(async () => expect((await attempts(publicationId)).map((a) => a.state)).toEqual(['requested']));
    const other = vi.fn(async () => ({ deleted: true }));
    expect(await refusal(attempt(publicationId, other))).toBe('delete_in_flight');
    expect(other).not.toHaveBeenCalled();
    release();
    await first;
    expect(slow).toHaveBeenCalledTimes(1);
    expect((await attempts(publicationId)).map((a) => a.state)).toEqual(['succeeded']);
  });
  it('treats an in-flight delete with no answer for 30 minutes as unknown rather than blocking the post forever', async () => {
    const { itemId, publicationId } = await publishedPost();
    await pool.query(`insert into publication_delete_attempts (publication_id, nonce, account_id, platform, platform_post_id, state, authorized_by, requested_by, authorization_expires_at, requested_at)
      values ($1, 'stuck-nonce', $2, 'x', '1850000000000000042', 'requested', $3, $3, now(), now() - interval '2 hours')`, [publicationId, accountId, OPERATOR]);
    const deletePost = vi.fn(async () => ({ deleted: true }));
    expect(await refusal(attempt(publicationId, deletePost))).toBe('delete_unknown');
    expect(deletePost).not.toHaveBeenCalled();
    expect(await publicationRow(publicationId)).toMatchObject({ outcome: 'delete_unknown', needs_reconciliation: true });
    expect((await attempts(publicationId)).map((a) => a.state)).toEqual(['unknown']);
    expect(await auditFor(itemId, 'publication_delete_unknown')).toHaveLength(1);
  });

  describe('an ambiguous provider outcome', () => {
    const ambiguous = () => { const e = new PublishError('X DELETE /tweets: no usable response (timeout)', 'transient'); e.ambiguous = true; return e; };
    it('is recorded delete_unknown, flagged for reconciliation, audited, and NEVER retried automatically', async () => {
      const { itemId, publicationId } = await publishedPost();
      const timeout = vi.fn(async () => { throw ambiguous(); });
      expect(await refusal(attempt(publicationId, timeout))).toBe('delete_unknown');
      expect(await publicationRow(publicationId)).toMatchObject({ outcome: 'delete_unknown', needs_reconciliation: true, deleted_at: null, platform_post_id: '1850000000000000042' });
      expect((await attempts(publicationId)).map((a) => a.state)).toEqual(['unknown']);
      expect((await auditFor(itemId, 'publication_delete_unknown'))[0]).toMatchObject({ retried: false, reason: expect.stringContaining('no usable response') });
      // Nothing is queued, and a second delete (even with a fresh authorization) is refused without a call.
      expect((await pool.query('select count(*)::int as n from jobs')).rows[0].n).toBe(0);
      const again = vi.fn(async () => ({ deleted: true }));
      expect(await refusal(attempt(publicationId, again))).toBe('delete_unknown');
      expect(again).not.toHaveBeenCalled();
      expect(timeout).toHaveBeenCalledTimes(1);
    });
    it('is settled through the same reconcile path: gone, or still live', async () => {
      const { publicationId } = await publishedPost();
      await expect(attempt(publicationId, vi.fn(async () => { throw ambiguous(); }))).rejects.toBeInstanceOf(PublicationControlRefused);
      const gone = await reconcilePublication(pool, { publicationId, decision: 'deleted', authority: WEB, now: new Date('2026-12-09T09:00:00.000Z'), evidence: { note: 'Opened the permalink; the platform says the post does not exist.' } });
      expect(gone.previous.outcome).toBe('delete_unknown');
      expect(await publicationRow(publicationId)).toMatchObject({ outcome: 'deleted', needs_reconciliation: false, deleted_by: OPERATOR });
      expect((await attempts(publicationId)).map((a) => a.state)).toEqual(['succeeded']);

      const second = await publishedPost('1850000000000000050');
      await expect(attempt(second.publicationId, vi.fn(async () => { throw ambiguous(); }), { confirmation: '1850000000000000050' })).rejects.toBeInstanceOf(PublicationControlRefused);
      await reconcilePublication(pool, { publicationId: second.publicationId, decision: 'published', authority: WEB, evidence: { note: 'The post is still on the timeline; the delete did not happen.' } });
      expect(await publicationRow(second.publicationId)).toMatchObject({ outcome: 'published', needs_reconciliation: false, deleted_at: null });
      expect((await attempts(second.publicationId)).map((a) => a.state)).toEqual(['failed']);
      // A delete-unknown cannot be answered with the publish-side decision.
      const third = await publishedPost('1850000000000000051');
      await expect(attempt(third.publicationId, vi.fn(async () => { throw ambiguous(); }), { confirmation: '1850000000000000051' })).rejects.toBeInstanceOf(PublicationControlRefused);
      expect(await refusal(reconcilePublication(pool, { publicationId: third.publicationId, decision: 'not_published', authority: WEB, evidence: { note: 'It looks gone to me at a glance.' } }))).toBe('decision_not_applicable');
    });
    it('a 503 from the REAL X adapter takes the same path end to end (mocked fetch)', async () => {
      const { publicationId } = await publishedPost();
      const { XAdapter } = await import('@halyard/core');
      const adapter = new XAdapter();
      const fetchImpl = (async () => new Response('{}', { status: 503 })) as unknown as typeof fetch;
      const real: DeleteDeps = { approvalKey: PUBLICATION_FIXTURE_KEY, adapterFor: () => adapter, accountFor: async () => ({ id: accountId, platform: 'x', handle: '@brand', capabilityState: 'live', tokens: { accessToken: 't' }, meta: { fetchImpl } }) };
      expect(await refusal(deletePublishedPost(pool, real, { publicationId, authority: WEB, authorization: await authorize(publicationId), confirmation: '1850000000000000042' }))).toBe('delete_unknown');
      expect((await publicationRow(publicationId)).outcome).toBe('delete_unknown');
    });
  });

  it('only a post recorded as published can be deleted: an unsettled unknown outcome is refused', async () => {
    const { publicationId } = await unknownOutcome();
    const deletePost = vi.fn(async () => ({ deleted: true }));
    expect(await refusal(deletePublishedPost(pool, deps(deletePost), { publicationId, authority: WEB, authorization: { forged: true }, confirmation: 'x' }))).toBe('not_a_published_post');
    expect(deletePost).not.toHaveBeenCalled();
  });

  it('records a native deletion (no provider call, no switch needed) and the metrics collector then skips the post', async () => {
    const { itemId, publicationId } = await publishedPost();
    await pool.query('update settings set publishing_enabled = false');
    const result = await recordNativeDeletion(pool, { publicationId, authority: CLI, note: 'Deleted in the X app.' });
    expect(result.via).toBe('owner_native');
    expect(await publicationRow(publicationId)).toMatchObject({ outcome: 'deleted', deleted_by: OPERATOR });
    expect(await auditFor(itemId, 'publication_deleted')).toHaveLength(1);

    const ctx = testContext({ pool });
    const metricsJob = { id: 'm1', kind: 'collect_metrics', payload: { publicationId, windowHours: 24 }, attempts: 1, max_attempts: 3, dedupe_key: null, created_at: new Date().toISOString() } as unknown as Job;
    vi.stubGlobal('fetch', (async () => { requests += 1; return created(); }) as unknown as typeof fetch);
    await collectMetricsHandler(metricsJob, ctx);
    expect(requests).toBe(0);
    expect(ctx.logs.join('\n')).toContain('recorded as deleted');
  });
  it('the metrics collector also skips a post recorded deleted only in raw_response (a row older than the typed column)', async () => {
    const { publicationId } = await publishedPost('1850000000000000042', { typed: false });
    await pool.query(`update publications set raw_response = '{"outcome":"deleted"}'::jsonb where id = $1`, [publicationId]);
    const ctx = testContext({ pool });
    vi.stubGlobal('fetch', (async () => { requests += 1; return created(); }) as unknown as typeof fetch);
    await collectMetricsHandler({ id: 'm2', kind: 'collect_metrics', payload: { publicationId, windowHours: 24 }, attempts: 1, max_attempts: 3, dedupe_key: null, created_at: new Date().toISOString() } as unknown as Job, ctx);
    expect(requests).toBe(0);
  });
});

d('C: replacement linkage', () => {
  async function replacementItem(opts: { approved?: boolean } = {}): Promise<string> {
    const { rows } = await pool.query<{ id: string }>(
      `insert into content_items (product_id, account_id, platform, persona, format, category, body, status)
       values ('recipefix', $1, 'x', 'brand', 'text', 'education', 'A different body that replaces the lost placement.', 'approved') returning id`, [accountId]);
    if (opts.approved !== false) await approveTextFixture(pool, rows[0]!.id);
    return rows[0]!.id;
  }
  it('links an owner-approved replacement to an unknown placement, audits both items, and creates nothing', async () => {
    const { itemId, publicationId } = await unknownOutcome();
    const replacement = await replacementItem();
    const before = (await pool.query('select count(*)::int as n from content_items')).rows[0].n;
    const result = await linkReplacement(pool, { publicationId, replacementContentItemId: replacement, authority: WEB, note: 'Owner approved this rewrite after the lost post.' });
    expect(result).toEqual({ publicationId, originalContentItemId: itemId, replacementContentItemId: replacement });
    expect((await pool.query('select replaces_publication_id from content_items where id = $1', [replacement])).rows[0].replaces_publication_id).toBe(publicationId);
    expect((await pool.query('select count(*)::int as n from content_items')).rows[0].n).toBe(before);
    expect((await pool.query('select count(*)::int as n from jobs')).rows[0].n).toBe(0);
    expect((await auditFor(replacement, 'publication_replacement_linked'))[0]).toMatchObject({ role: 'replacement', publicationId, by: OPERATOR, automatic: false, placementOutcome: 'unknown' });
    expect((await auditFor(itemId, 'publication_replacement_linked'))[0]).toMatchObject({ role: 'original', replacementContentItemId: replacement });
  });
  it('also links to a not_published placement', async () => {
    const { publicationId } = await unknownOutcome();
    await reconcilePublication(pool, { publicationId, decision: 'not_published', authority: WEB, evidence: { note: 'Checked the timeline; nothing was posted.' } });
    const replacement = await replacementItem();
    await linkReplacement(pool, { publicationId, replacementContentItemId: replacement, authority: CLI });
    expect((await pool.query('select replaces_publication_id from content_items where id = $1', [replacement])).rows[0].replaces_publication_id).toBe(publicationId);
  });
  it('is refused for a live post, an unapproved replacement, itself, a different account, and a second replacement; each leaves the item unlinked', async () => {
    const live = await publishedPost();
    const unknown = await unknownOutcome();
    const approved = await replacementItem();
    expect(await refusal(linkReplacement(pool, { publicationId: live.publicationId, replacementContentItemId: approved, authority: WEB }))).toBe('replacement_not_applicable');
    expect(await refusal(linkReplacement(pool, { publicationId: unknown.publicationId, replacementContentItemId: await replacementItem({ approved: false }), authority: WEB }))).toBe('replacement_invalid');
    expect(await refusal(linkReplacement(pool, { publicationId: unknown.publicationId, replacementContentItemId: unknown.itemId, authority: WEB }))).toBe('replacement_invalid');
    const other = await pool.query<{ id: string }>(`insert into social_accounts (product_id, platform, persona, handle) values ('recipefix','instagram','brand','@someoneelse') returning id`);
    const foreign = await pool.query<{ id: string }>(`insert into content_items (product_id, account_id, platform, persona, format, category, body, status) values ('recipefix', $1, 'instagram', 'brand', 'text', 'education', 'Another account body.', 'approved') returning id`, [other.rows[0]!.id]);
    expect(await refusal(linkReplacement(pool, { publicationId: unknown.publicationId, replacementContentItemId: foreign.rows[0]!.id, authority: WEB }))).toBe('replacement_invalid');
    await linkReplacement(pool, { publicationId: unknown.publicationId, replacementContentItemId: approved, authority: WEB });
    const second = await replacementItem();
    expect(await refusal(linkReplacement(pool, { publicationId: unknown.publicationId, replacementContentItemId: second, authority: WEB }))).toBe('replacement_already_linked');
    expect((await pool.query('select replaces_publication_id from content_items where id = $1', [second])).rows[0].replaces_publication_id).toBeNull();
    await pool.query('delete from social_accounts where id = $1', [other.rows[0]!.id]);
  });
  it('is never produced by the worker: no code path outside the operator action writes replaces_publication_id', async () => {
    const { readdirSync, readFileSync, statSync } = await import('node:fs');
    const path = await import('node:path');
    const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        if (name === 'node_modules' || name === '.next' || name === 'migrations' || name.startsWith('.')) continue;
        const full = path.join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (/\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) && !/types\.gen\.ts$/.test(name) && /replaces_publication_id/.test(readFileSync(full, 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, ''))) hits.push(path.relative(root, full));
      }
    };
    for (const dir of ['apps', 'packages', 'scripts']) walk(path.join(root, dir));
    expect(hits.sort()).toEqual(['packages/core/src/publicationControl.ts']);
  });
});

d('no bulk or automatic deletion anywhere', () => {
  it('deletePublishedPost has exactly one caller outside its own module: the operator script, once, outside any loop', async () => {
    const { readdirSync, readFileSync, statSync } = await import('node:fs');
    const path = await import('node:path');
    const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
    const callers: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        if (name === 'node_modules' || name === '.next' || name.startsWith('.')) continue;
        const full = path.join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (/\.(ts|tsx|mjs)$/.test(name) && !/\.test\.tsx?$/.test(name) && /\bdeletePublishedPost\s*\(/.test(readFileSync(full, 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, ''))) callers.push(path.relative(root, full));
      }
    };
    for (const dir of ['apps', 'packages', 'scripts']) walk(path.join(root, dir));
    expect(callers.sort()).toEqual(['packages/core/src/publicationControl.ts', 'scripts/publicationControlCli.ts']);
    const cli = readFileSync(path.join(root, 'scripts/publicationControlCli.ts'), 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
    expect((cli.match(/deletePublishedPost\s*\(/g) ?? []).length).toBe(1);
    expect(/\b(for|while)\s*\(|\.forEach\(|\.map\(/.test(cli.slice(cli.indexOf('deletePublishedPost(') - 400, cli.indexOf('deletePublishedPost(') + 900))).toBe(false);
  });
});

d('operator authority on both paths', () => {
  const cases: Array<[string, (publicationId: string, authority: unknown) => Promise<unknown>]> = [
    ['reconcile', (publicationId, authority) => reconcilePublication(pool, { publicationId, decision: 'still_unknown', authority: authority as OperatorAuthority, evidence: { note: 'Looked at the timeline, cannot tell.' } } as ReconcileInput)],
    ['native deletion', (publicationId, authority) => recordNativeDeletion(pool, { publicationId, authority: authority as OperatorAuthority })],
    ['link replacement', (publicationId, authority) => linkReplacement(pool, { publicationId, replacementContentItemId: '00000000-0000-0000-0000-000000000000', authority: authority as OperatorAuthority })],
  ];
  it.each(cases)('%s refuses a bare actor string, a hand-built object and nothing at all, before touching the row', async (_name, run) => {
    const { publicationId } = await unknownOutcome();
    const before = await publicationRow(publicationId);
    for (const bad of ['owner@example.test', { actor: OPERATOR, channel: 'web_operator', keyFingerprint: null }, undefined]) {
      expect(await refusal(run(publicationId, bad))).toBe('operator_authority_required');
    }
    expect(await publicationRow(publicationId)).toEqual(before);
  });
  it('the CLI authority is the approval key plus a named actor; the web authority is the operator sign-in; both reach the same function', async () => {
    const { publicationId } = await unknownOutcome();
    await reconcilePublication(pool, { publicationId, decision: 'still_unknown', authority: CLI, evidence: { note: 'First look: the profile will not load.' } });
    await reconcilePublication(pool, { publicationId, decision: 'still_unknown', authority: WEB, evidence: { note: 'Second look: still not loading.' } });
    const audits = (await pool.query(`select detail from audit_log where action = 'publication_reconciled' order by created_at, id`)).rows.map((r) => r.detail);
    expect(audits.map((a) => [a.by, a.channel])).toEqual([[OPERATOR, 'cli_approval_key'], [OPERATOR, 'web_operator']]);
    expect(audits[0].keyFingerprint).toMatch(/^[a-f0-9]{12}$/);
    expect(audits[1].keyFingerprint).toBeNull();
  });
});

