/**
 * The pre-submission identity refresh, through the REAL `publishHandler` against a real Postgres.
 *
 * The provider is a counted stub: the identity read (`GET /2/users/me`) and the submit
 * (`POST /2/tweets`) are counted separately, so every case can say how many of each left the worker.
 */
import { randomBytes } from 'node:crypto';
import type pg from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PublishError, type PlatformAdapter, type PublishAccount } from '@halyard/core';
import { sealToken } from '../../../packages/core/src/crypto/tokenCrypto.js';
import { IdentityRefreshRefused, IdentityRefreshUnavailable } from '../../../packages/core/src/publicationIdentityRefresh.js';
import { createIsolatedPool, databaseAvailable } from '../../../packages/db/src/__tests__/testDb.js';
import { publishHandler } from './handlers/publish.js';
import { PermanentJobFailure, type HandlerContext, type Job } from './poller.js';
import { refreshPublicationIdentity } from './publicationIdentity.js';
import { approveTextFixture, identityReads, PUBLICATION_FIXTURE_KEY, xIdentityAnswer } from './publishApproval.testHelpers.js';
import { testContext } from './testContext.js';

const available = await databaseAvailable();
const d = available ? describe : describe.skip;
let pool: pg.Pool;
let accountId: string;
const KEY = randomBytes(32).toString('base64');
let submits = 0;
let identity: { handle?: string; id?: string } | 'fail' | 'timeout' = {};
const posted = () => new Response(JSON.stringify({ data: { id: '1850000000000000001', text: 't' } }), { status: 201, headers: { 'content-type': 'application/json' } });

beforeAll(async () => {
  if (!available) return;
  process.env.TOKEN_ENCRYPTION_KEY = KEY;
  pool = await createIsolatedPool('identityrefresh', 6);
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
  submits = 0; identityReads.count = 0; identity = {};
  for (const t of ['publications', 'audit_log', 'content_items', 'jobs']) await pool.query(`delete from ${t}`);
  await pool.query('update settings set publishing_enabled = true');
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

const context = (): HandlerContext => testContext({ workerId: 'refresh', pool, enqueue: async () => undefined });
function job(contentItemId: string): Job {
  vi.stubGlobal('fetch', (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    if (/\/2\/users\/me/.test(url)) {
      if (identity === 'fail') { identityReads.count += 1; return new Response('{}', { status: 503 }); }
      if (identity === 'timeout') { identityReads.count += 1; throw new Error('The operation was aborted due to timeout'); }
      return (await xIdentityAnswer(pool, accountId, url, identity))!;
    }
    expect(init?.method).toBe('POST');
    submits += 1; return posted();
  }) as unknown as typeof fetch);
  return { id: randomBytes(16).toString('hex'), kind: 'publish', payload: { contentItemId }, attempts: 1, max_attempts: 3, dedupe_key: null, created_at: new Date().toISOString() } as unknown as Job;
}
async function approvedItem(): Promise<string> {
  const { rows } = await pool.query<{ id: string }>(
    `insert into content_items (product_id, account_id, platform, persona, format, category, body, status)
     values ('recipefix', $1, 'x', 'brand', 'text', 'education', 'A body that passed every gate.', 'approved') returning id`, [accountId]);
  await approveTextFixture(pool, rows[0]!.id);
  return rows[0]!.id;
}
const claims = async (itemId: string) => (await pool.query('select id from publications where content_item_id = $1', [itemId])).rows.length;
const audits = async (itemId: string, action: string) => (await pool.query(`select detail from audit_log where entity_id = $1 and action = $2`, [itemId, action])).rows.map((r) => r.detail);
const failure = (p: Promise<unknown>) => p.then(() => null, (e: Error) => e);

d('identity refresh immediately before submission', () => {
  it('a post scheduled long after approval publishes on a live read: the stored readback is not needed and the five-minute rule is not widened', async () => {
    const itemId = await approvedItem();
    // The readback stored when the owner approved is gone (hours old in life). The old gate needed it.
    await pool.query(`update social_accounts set rate_limit_config = '{}'::jsonb where id = $1`, [accountId]);
    await publishHandler(job(itemId), context());
    expect(identityReads.count).toBe(1);
    expect(submits).toBe(1);
    expect((await pool.query('select outcome, platform_post_id from publications where content_item_id = $1', [itemId])).rows[0]).toEqual({ outcome: 'published', platform_post_id: '1850000000000000001' });
    const [audit] = await audits(itemId, 'publication_identity_refreshed');
    expect(audit).toMatchObject({ platform: 'x', accountId, providerReads: 1, comparedFields: ['accountId', 'platform', 'handle', 'providerAccountId', 'platformUserId', 'provider'] });
    expect(audit.observationSha256).toMatch(/^[a-f0-9]{64}$/);
  });

  it.each([
    ['handle', { handle: 'someoneelse' }],
    ['platform user id', { id: 'a-different-platform-user' }],
  ] as const)('a live read that disagrees on the %s is a PERMANENT refusal: nothing is submitted and no claim is written', async (_name, live) => {
    const itemId = await approvedItem();
    identity = live;
    const error = await failure(publishHandler(job(itemId), context()));
    expect(error).toBeInstanceOf(PermanentJobFailure);
    expect((error as Error).message).toMatch(/live provider identity differs from the owner-approved identity/);
    expect(identityReads.count).toBe(1);
    expect(submits).toBe(0);
    expect(await claims(itemId)).toBe(0);
    expect((await audits(itemId, 'publication_identity_refresh_refused'))[0]).toMatchObject({ submitted: false });
  });

  it.each([['an HTTP 503', 'fail'], ['a timeout', 'timeout']] as const)('a read that fails with %s is RETRIABLE: it is not a permanent failure, nothing is submitted, no claim exists, and the next attempt publishes once', async (_name, mode) => {
    const itemId = await approvedItem();
    identity = mode;
    const error = await failure(publishHandler(job(itemId), context()));
    expect(error).toBeInstanceOf(IdentityRefreshUnavailable);
    expect(error).not.toBeInstanceOf(PermanentJobFailure);
    expect(submits).toBe(0);
    expect(await claims(itemId)).toBe(0);
    expect((await audits(itemId, 'publication_identity_refresh_unavailable'))[0]).toMatchObject({ submitted: false, attempt: 1 });
    // The poller would retry; the provider is healthy now.
    identity = {}; identityReads.count = 0;
    await publishHandler(job(itemId), context());
    expect(submits).toBe(1);
    expect(identityReads.count).toBe(1);
  });

  it('runs only after every local gate has passed: a copy edit after approval is refused with ZERO provider reads', async () => {
    const itemId = await approvedItem();
    await pool.query(`update content_items set body = body || '!' where id = $1`, [itemId]);
    const error = await failure(publishHandler(job(itemId), context()));
    expect(error).toBeInstanceOf(PermanentJobFailure);
    expect((error as Error).message).toMatch(/owner reapproval is required/);
    expect(identityReads.count).toBe(0);
    expect(submits).toBe(0);
  });
  it('runs after the account-row gate too: an account whose handle changed locally is refused with zero provider reads', async () => {
    const itemId = await approvedItem();
    await pool.query(`update social_accounts set handle = '@renamed' where id = $1`, [accountId]);
    try {
      const error = await failure(publishHandler(job(itemId), context()));
      expect((error as Error).message).toMatch(/actual account and signed provider identity differ/);
      expect(identityReads.count).toBe(0);
    } finally { await pool.query(`update social_accounts set handle = '@brand' where id = $1`, [accountId]); }
  });

  it('reads at most once per job attempt, even when the submit then fails ambiguously', async () => {
    const itemId = await approvedItem();
    vi.stubGlobal('fetch', (async (input: string | URL | Request) => {
      const url = String(input);
      if (/\/2\/users\/me/.test(url)) return (await xIdentityAnswer(pool, accountId, url))!;
      submits += 1; return new Response('{}', { status: 503 });
    }) as unknown as typeof fetch);
    await expect(publishHandler({ id: 'j', kind: 'publish', payload: { contentItemId: itemId }, attempts: 1, max_attempts: 3, dedupe_key: null, created_at: new Date().toISOString() } as unknown as Job, context())).rejects.toBeInstanceOf(PermanentJobFailure);
    expect(identityReads.count).toBe(1);
    expect(submits).toBe(1);
  });

  it('a repeat attempt after a claim exists stops at the claim BEFORE any identity read', async () => {
    const itemId = await approvedItem();
    await publishHandler(job(itemId), context());
    identityReads.count = 0; submits = 0;
    // The already-published item is stopped by the pre-flight duplicate check; either way no read, no submit.
    await publishHandler(job(itemId), context()).catch(() => undefined);
    expect(identityReads.count).toBe(0);
    expect(submits).toBe(0);
  });

  it('refuses when the server approval key is absent, before reading the provider', async () => {
    const itemId = await approvedItem();
    vi.stubEnv('HALYARD_PUBLICATION_APPROVAL_KEY', '');
    const error = await failure(publishHandler(job(itemId), context()));
    expect(error).toBeInstanceOf(PermanentJobFailure);
    expect(identityReads.count).toBe(0);
  });
});

describe('refreshPublicationIdentity (unified and bounds), with the adapter faked', () => {
  const approved = { provider: 'blotato', workspaceId: 'provider-user-a', accountId: 'acct-1', providerAccountId: 'prov-1', platform: 'instagram', handle: 'recipefix', platformUserId: 'prov-1', scopeKind: 'provider_user' as const, platformIdentityKind: 'provider_account' as const };
  const account = { id: 'acct-1', platform: 'instagram', handle: 'recipefix', capabilityState: 'live', tokens: { accessToken: 'managed', scopes: [] } } as unknown as PublishAccount;
  const readback = { providerUserId: 'provider-user-a', providerAccountId: 'prov-1', handle: 'recipefix', platform: 'instagram' };
  const args = (adapter: unknown, over: Record<string, unknown> = {}) => ({ adapter: adapter as PlatformAdapter, account, approved, accountRow: { id: 'acct-1' }, platform: 'instagram', usingUnified: true, key: PUBLICATION_FIXTURE_KEY, ...over });

  it('reuses a unified readback already made in this attempt: ZERO further provider reads', async () => {
    const fetchPublicationReadback = vi.fn();
    const out = await refreshPublicationIdentity(args({ fetchPublicationReadback }, { prefetched: readback }));
    expect(fetchPublicationReadback).not.toHaveBeenCalled();
    expect(out.providerReads).toBe(0);
  });
  it('makes exactly ONE unified read when none was made', async () => {
    const fetchPublicationReadback = vi.fn(async () => readback);
    const out = await refreshPublicationIdentity(args({ fetchPublicationReadback }));
    expect(fetchPublicationReadback).toHaveBeenCalledTimes(1);
    expect(fetchPublicationReadback).toHaveBeenCalledWith(account, 'provider-user-a');
    expect(out.providerReads).toBe(1);
  });
  it('a different provider user is a refusal naming workspaceId, whether returned or thrown', async () => {
    await expect(refreshPublicationIdentity(args({ fetchPublicationReadback: async () => ({ ...readback, providerUserId: 'someone-else' }) }))).rejects.toBeInstanceOf(IdentityRefreshRefused);
    const thrown = new PublishError('Provider user scope differs from the configured owner context.', 'permanent');
    await expect(refreshPublicationIdentity(args({ fetchPublicationReadback: async () => { throw thrown; } }))).rejects.toMatchObject({ fields: ['workspaceId'] });
  });
  it('any other thrown error, and a read that exceeds the bound, is unavailable (retriable)', async () => {
    await expect(refreshPublicationIdentity(args({ fetchPublicationReadback: async () => { throw new PublishError('HTTP 500', 'transient', 500); } }))).rejects.toBeInstanceOf(IdentityRefreshUnavailable);
    const slow = { fetchPublicationReadback: () => new Promise(() => undefined) };
    await expect(refreshPublicationIdentity(args(slow, { timeoutMs: 20 }))).rejects.toThrow(/timed out after 20 ms/);
  });
  it('a direct adapter without readLiveIdentity is read through fetchIdentity (also a read), once', async () => {
    const fetchIdentity = vi.fn(async () => ({ platformUserId: 'ig-user-1', handle: '@recipefix' }));
    const directApproved = { ...approved, provider: 'direct:instagram', providerAccountId: 'ig-user-1', platformUserId: 'ig-user-1', scopeKind: undefined, platformIdentityKind: undefined };
    const out = await refreshPublicationIdentity({ ...args({ fetchIdentity }), approved: directApproved, usingUnified: false });
    expect(fetchIdentity).toHaveBeenCalledTimes(1);
    expect(out.providerReads).toBe(1);
  });
});
