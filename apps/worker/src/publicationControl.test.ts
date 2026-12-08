/**
 * A and B: operator reconciliation of an unknown outcome, and capability-aware deletion.
 *
 * The unknown outcome is produced by the REAL `publishHandler` (a 503 on X's only submit), and
 * "a new attempt cannot double-post" is proved by running the real handler again afterwards.
 * Every provider is a counted stub or a mock; nothing here can reach a platform.
 */
import { randomBytes } from 'node:crypto';
import type pg from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlatformAdapter, PublishAccount } from '@halyard/core';
import { sealToken } from '../../../packages/core/src/crypto/tokenCrypto.js';
import { PublicationControlRefused, deletePublishedPost, reconcilePublication, recordNativeDeletion } from '../../../packages/core/src/publicationControl.js';
import { createIsolatedPool, databaseAvailable } from '../../../packages/db/src/__tests__/testDb.js';
import { collectMetricsHandler } from './handlers/collectMetrics.js';
import { DuplicatePublishAbort, publishHandler } from './handlers/publish.js';
import { PermanentJobFailure, type HandlerContext, type Job } from './poller.js';
import { readbackSubmission } from './publicationReadback.js';
import { approveTextFixture, PUBLICATION_FIXTURE_KEY } from './publishApproval.testHelpers.js';
import { testContext } from './testContext.js';

const available = await databaseAvailable();
const d = available ? describe : describe.skip;
let pool: pg.Pool;
let accountId: string;
const KEY = randomBytes(32).toString('base64');
const OPERATOR = 'owner@example.test';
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
  await pool.query('delete from publications'); await pool.query('delete from audit_log'); await pool.query('delete from content_items'); await pool.query('delete from jobs');
  await pool.query('update settings set publishing_enabled = true');
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

const context = (): HandlerContext => testContext({ workerId: 'control', pool, enqueue: async () => undefined });
function job(contentItemId: string): Job {
  vi.stubGlobal('fetch', (async () => { requests += 1; return respond(); }) as unknown as typeof fetch);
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
/** A post that is recorded as published (what a settled `published` or a normal publish leaves). */
async function publishedPost(postId = 'post-1'): Promise<{ itemId: string; publicationId: string }> {
  const itemId = await newItem('published');
  const { rows } = await pool.query<{ id: string }>(
    `insert into publications (content_item_id, account_id, platform, publish_mode, platform_post_id, permalink, published_at)
     values ($1, $2, 'x', 'direct', $3, 'https://x.com/brand/status/1', now()) returning id`, [itemId, accountId, postId]);
  return { itemId, publicationId: rows[0]!.id };
}
const publicationRow = async (id: string) => (await pool.query(`select id, needs_reconciliation, platform_post_id, permalink, published_at, raw_response from publications where id = $1`, [id])).rows[0];
const auditFor = async (itemId: string, action: string) => (await pool.query(`select detail from audit_log where entity_id = $1 and action = $2 order by id`, [itemId, action])).rows.map((r) => r.detail);
const refusal = async (p: Promise<unknown>): Promise<string> => p.then(() => 'RESOLVED', (e) => (e instanceof PublicationControlRefused ? e.code : `OTHER:${(e as Error).message}`));

d('A: operator reconciliation of an unknown outcome', () => {
  it('published: records the verified permalink and post id, keeps the SAME claim row, writes the audit row', async () => {
    const { itemId, publicationId } = await unknownOutcome();
    const result = await reconcilePublication(pool, { publicationId, decision: 'published', actor: OPERATOR, evidence: { permalink: 'https://x.com/brand/status/1850000000000000001', platformPostId: '1850000000000000001' } });
    expect(result.previous).toMatchObject({ needsReconciliation: true, outcome: 'unknown', platformPostId: null, itemStatus: 'publishing' });
    expect(result.next).toMatchObject({ needsReconciliation: false, outcome: 'published', platformPostId: '1850000000000000001', itemStatus: 'published' });
    const row = await publicationRow(publicationId);
    expect(row.permalink).toBe('https://x.com/brand/status/1850000000000000001');
    expect(row.published_at).not.toBeNull();
    expect(row.raw_response.idempotencyKey).toMatch(/^halyard:publish:/); // the claim's own record survives
    expect((await pool.query('select count(*)::int as n from publications where content_item_id = $1', [itemId])).rows[0].n).toBe(1);
    const [audit] = await auditFor(itemId, 'publication_reconciled');
    expect(audit).toMatchObject({ publicationId, decision: 'published', by: OPERATOR, claimKept: true, enqueued: false,
      previous: { needsReconciliation: true, outcome: 'unknown' }, next: { needsReconciliation: false, outcome: 'published' },
      evidence: { permalink: 'https://x.com/brand/status/1850000000000000001', platformPostId: '1850000000000000001' } });
  });

  it('not_published: releases NOTHING and enqueues NOTHING; a same-item retry meets the old claim and posts nothing', async () => {
    const { itemId, publicationId } = await unknownOutcome();
    const result = await reconcilePublication(pool, { publicationId, decision: 'not_published', actor: OPERATOR, evidence: { note: 'Opened the X profile timeline and searched the text; no post exists.' } });
    expect(result.next).toMatchObject({ needsReconciliation: false, outcome: 'not_published', itemStatus: 'failed' });
    expect((await pool.query('select count(*)::int as n from publications where id = $1', [publicationId])).rows[0].n).toBe(1);
    expect((await pool.query('select count(*)::int as n from jobs')).rows[0].n).toBe(0);
    const [audit] = await auditFor(itemId, 'publication_reconciled');
    expect(audit).toMatchObject({ decision: 'not_published', by: OPERATOR, claimKept: true, enqueued: false, evidence: { note: expect.stringContaining('no post exists') } });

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
    const result = await reconcilePublication(pool, { publicationId, decision: 'still_unknown', actor: OPERATOR, evidence: { note: 'The account is rate limited; the timeline would not load.' } });
    expect(result.next).toMatchObject({ needsReconciliation: true, outcome: 'unknown', itemStatus: 'publishing' });
    const after = await publicationRow(publicationId);
    expect(after.needs_reconciliation).toBe(true);
    expect(after.platform_post_id).toBe(before.platform_post_id);
    expect(after.raw_response.reconciliation).toMatchObject({ decision: 'still_unknown', by: OPERATOR });
    expect((await auditFor(itemId, 'publication_reconciled'))).toHaveLength(1);
    // And it can be settled later.
    await reconcilePublication(pool, { publicationId, decision: 'not_published', actor: OPERATOR, evidence: { note: 'Timeline loads now and shows nothing.' } });
    expect((await publicationRow(publicationId)).needs_reconciliation).toBe(false);
  });

  it('refuses with named codes: no evidence, thin note, no actor, bad decision, bad link, nothing to settle', async () => {
    const { publicationId } = await unknownOutcome();
    const base = { publicationId, actor: OPERATOR };
    expect(await refusal(reconcilePublication(pool, { ...base, decision: 'published', evidence: {} }))).toBe('evidence_required');
    expect(await refusal(reconcilePublication(pool, { ...base, decision: 'published', evidence: { permalink: 'http://x.com/a/status/1' } }))).toBe('evidence_invalid');
    expect(await refusal(reconcilePublication(pool, { ...base, decision: 'not_published', evidence: { note: 'looked' } }))).toBe('evidence_required');
    expect(await refusal(reconcilePublication(pool, { ...base, decision: 'still_unknown', evidence: {} }))).toBe('evidence_required');
    expect(await refusal(reconcilePublication(pool, { ...base, actor: ' ', decision: 'still_unknown', evidence: { note: 'cannot tell yet at all' } }))).toBe('actor_required');
    expect(await refusal(reconcilePublication(pool, { ...base, decision: 'maybe' as never, evidence: {} }))).toBe('unknown_decision');
    expect((await publicationRow(publicationId)).needs_reconciliation).toBe(true); // every refusal left it untouched
    await reconcilePublication(pool, { ...base, decision: 'not_published', evidence: { note: 'Nothing on the timeline at all.' } });
    expect(await refusal(reconcilePublication(pool, { ...base, decision: 'published', evidence: { platformPostId: '99' } }))).toBe('not_awaiting_reconciliation');
    const { rows } = await pool.query('select 1 from publications where id = $1', ['00000000-0000-0000-0000-000000000000']);
    expect(rows).toHaveLength(0);
    expect(await refusal(reconcilePublication(pool, { ...base, publicationId: '00000000-0000-0000-0000-000000000000', decision: 'published', evidence: { platformPostId: '99' } }))).toBe('publication_not_found');
  });

  it('refuses a platform post id another publication on the account already holds, and rolls back whole', async () => {
    await publishedPost('dup-id-1');
    const { itemId, publicationId } = await unknownOutcome();
    expect(await refusal(reconcilePublication(pool, { publicationId, decision: 'published', actor: OPERATOR, evidence: { platformPostId: 'dup-id-1' } }))).toBe('post_id_in_use');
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

d('B: capability-aware deletion', () => {
  const accountStub = vi.fn(async (): Promise<PublishAccount> => ({ id: accountId, platform: 'x', handle: '@brand', capabilityState: 'live', tokens: { accessToken: 'mock-token' } }));
  const withDelete = (deletePost: PlatformAdapter['deletePost']) => ({ adapterFor: () => ({ deletePost }) as unknown as PlatformAdapter, accountFor: accountStub });
  const withoutDelete = { adapterFor: () => ({}) as unknown as PlatformAdapter, accountFor: accountStub };
  beforeEach(() => { accountStub.mockClear(); });

  it('refuses with delete_unsupported BEFORE reading a credential when the adapter does not declare delete', async () => {
    const { publicationId } = await publishedPost();
    expect(await refusal(deletePublishedPost(pool, withoutDelete, { publicationId, actor: OPERATOR }))).toBe('delete_unsupported');
    expect(accountStub).not.toHaveBeenCalled();
    expect((await publicationRow(publicationId)).raw_response?.outcome).toBeUndefined();
  });

  it('refuses with publishing_disabled when the switch is off, and never touches the adapter', async () => {
    const { publicationId } = await publishedPost();
    await pool.query('update settings set publishing_enabled = false');
    const deletePost = vi.fn(async () => ({ deleted: true }));
    expect(await refusal(deletePublishedPost(pool, withDelete(deletePost), { publicationId, actor: OPERATOR }))).toBe('publishing_disabled');
    expect(deletePost).not.toHaveBeenCalled();
    expect(accountStub).not.toHaveBeenCalled();
  });

  it('deletes through a mocked adapter that declares support: the row and its history stay, marked deleted with who and when', async () => {
    const { itemId, publicationId } = await publishedPost('post-42');
    const deletePost = vi.fn(async () => ({ deleted: true, raw: { ok: 1 } }));
    const at = new Date('2026-12-10T16:00:00.000Z');
    const result = await deletePublishedPost(pool, withDelete(deletePost), { publicationId, actor: OPERATOR, now: at });
    expect(deletePost).toHaveBeenCalledTimes(1);
    expect(deletePost).toHaveBeenCalledWith({ platformPostId: 'post-42', permalink: 'https://x.com/brand/status/1' }, expect.objectContaining({ id: accountId }));
    expect(result.via).toBe('provider_api');
    const row = await publicationRow(publicationId);
    expect(row.platform_post_id).toBe('post-42');
    expect(row.raw_response).toMatchObject({ outcome: 'deleted', deletion: { by: OPERATOR, at: '2026-12-10T16:00:00.000Z', via: 'provider_api' } });
    expect((await pool.query('select count(*)::int as n from publications where id = $1', [publicationId])).rows[0].n).toBe(1);
    const [audit] = await auditFor(itemId, 'publication_deleted');
    expect(audit).toMatchObject({ by: OPERATOR, via: 'provider_api', claimKept: true, previous: { outcome: null }, next: { outcome: 'deleted' } });
    expect(await refusal(deletePublishedPost(pool, withDelete(deletePost), { publicationId, actor: OPERATOR }))).toBe('already_deleted');
    expect(deletePost).toHaveBeenCalledTimes(1);
  });

  it('a provider failure or an unconfirmed delete marks nothing deleted and is audited', async () => {
    const { itemId, publicationId } = await publishedPost();
    const boom = vi.fn(async () => { throw new Error('HTTP 500 from provider'); });
    expect(await refusal(deletePublishedPost(pool, withDelete(boom), { publicationId, actor: OPERATOR }))).toBe('delete_failed');
    const no = vi.fn(async () => ({ deleted: false }));
    expect(await refusal(deletePublishedPost(pool, withDelete(no), { publicationId, actor: OPERATOR }))).toBe('delete_not_confirmed');
    expect((await publicationRow(publicationId)).raw_response?.outcome).toBeUndefined();
    expect(await auditFor(itemId, 'publication_delete_failed')).toHaveLength(2);
  });

  it('only a post recorded as published can be deleted: an unsettled unknown outcome is refused', async () => {
    const { publicationId } = await unknownOutcome();
    const deletePost = vi.fn(async () => ({ deleted: true }));
    expect(await refusal(deletePublishedPost(pool, withDelete(deletePost), { publicationId, actor: OPERATOR }))).toBe('not_a_published_post');
    expect(deletePost).not.toHaveBeenCalled();
  });

  it('records a native deletion (no provider call, no switch needed) and the metrics collector then skips the post', async () => {
    const { itemId, publicationId } = await publishedPost('post-7');
    await pool.query('update settings set publishing_enabled = false');
    const result = await recordNativeDeletion(pool, { publicationId, actor: OPERATOR });
    expect(result.via).toBe('owner_native');
    expect((await publicationRow(publicationId)).raw_response).toMatchObject({ outcome: 'deleted', deletion: { by: OPERATOR, via: 'owner_native' } });
    expect(await auditFor(itemId, 'publication_deleted')).toHaveLength(1);

    const ctx = testContext({ pool });
    const metricsJob = { id: 'm1', kind: 'collect_metrics', payload: { publicationId, windowHours: 24 }, attempts: 1, max_attempts: 3, dedupe_key: null, created_at: new Date().toISOString() } as unknown as Job;
    vi.stubGlobal('fetch', (async () => { requests += 1; return created(); }) as unknown as typeof fetch);
    await collectMetricsHandler(metricsJob, ctx);
    expect(requests).toBe(0);
    expect(ctx.logs.join('\n')).toContain('recorded as deleted');
  });
});
