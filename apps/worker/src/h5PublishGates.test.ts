/**
 * H5 publish-path gates, driven through the real `publishHandler` against a real
 * Postgres (skipped when none is reachable, like the rest of the approval-boundary
 * suites). Provider responses are recorded fixtures; the network is a counted stub.
 *
 *  - the critique-ledger owner attestation is a required condition,
 *  - an ambiguous response keeps the claim and records `unknown`,
 *  - a retry after an ambiguous response cannot post twice.
 */
import { randomBytes } from 'node:crypto';
import type pg from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { sealToken } from '../../../packages/core/src/crypto/tokenCrypto.js';
import { copySha256, signLedgerOwnerAttestation } from '../../../packages/core/src/publicationApproval.js';
import { createIsolatedPool, databaseAvailable } from '../../../packages/db/src/__tests__/testDb.js';
import { DuplicatePublishAbort, publishHandler } from './handlers/publish.js';
import { testContext } from './testContext.js';
import { approveTextFixture, identityAwareFetch, PUBLICATION_FIXTURE_KEY } from './publishApproval.testHelpers.js';
import { PermanentJobFailure, type HandlerContext, type Job } from './poller.js';

const available = await databaseAvailable();
const d = available ? describe : describe.skip;
let pool: pg.Pool;
let accountId: string;
const KEY = randomBytes(32).toString('base64');
let requests = 0;

/** https://docs.x.com/x-api/posts/creation-of-a-post : 201 {"data":{"id":"…","text":"…"}} */
const created = () => new Response(JSON.stringify({ data: { id: '1850000000000000001', text: 't' } }), { status: 201, headers: { 'content-type': 'application/json' } });
const unavailable = () => new Response(JSON.stringify({ title: 'Service Unavailable', status: 503 }), { status: 503, headers: { 'content-type': 'application/json' } });
let respond: () => Response = created;

beforeAll(async () => {
  if (!available) return;
  process.env.TOKEN_ENCRYPTION_KEY = KEY;
  pool = await createIsolatedPool('h5publishgates', 6);
  await pool.query(`insert into products (id, name, connector_type) values ('recipefix','RecipeFix','none') on conflict (id) do nothing`);
  const sealed = sealToken('a-real-looking-token', Buffer.from(KEY, 'base64'));
  const brand = await pool.query<{ id: string }>(
    `insert into social_accounts (product_id, platform, persona, handle, capability_state, access_token_enc, identity_confirmed_at)
     values ('recipefix','x','brand','@brand','live',$1, now()) returning id`, [sealed]);
  accountId = brand.rows[0]!.id;
}, 180_000);
afterAll(async () => { if (available) await pool.end(); });
beforeEach(async () => {
  vi.stubEnv('HALYARD_PUBLICATION_APPROVAL_KEY', PUBLICATION_FIXTURE_KEY);
  if (!available) return;
  requests = 0; respond = created;
  await pool.query('delete from publications'); await pool.query('delete from content_items'); await pool.query('delete from jobs');
  await pool.query('update settings set publishing_enabled = true');
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

const context = (): HandlerContext => testContext({ workerId: 'h5', pool, enqueue: async () => undefined });
function job(contentItemId: string): Job {
  vi.stubGlobal('fetch', identityAwareFetch(pool, (async () => { requests += 1; return respond(); }) as unknown as typeof fetch));
  return { id: randomBytes(16).toString('hex'), kind: 'publish', payload: { contentItemId }, attempts: 1, max_attempts: 3, dedupe_key: null } as unknown as Job;
}
async function approvedItem(): Promise<string> {
  const { rows } = await pool.query<{ id: string }>(
    `insert into content_items (product_id, account_id, platform, persona, format, category, body, status)
     values ('recipefix', $1, 'x', 'brand', 'text', 'education', 'A body that passed every gate.', 'approved') returning id`, [accountId]);
  await approveTextFixture(pool, rows[0]!.id);
  return rows[0]!.id;
}
const rowsFor = async (id: string) => (await pool.query('select id, needs_reconciliation, raw_response from publications where content_item_id = $1', [id])).rows;

d('H5: the critique ledger owner attestation is required', () => {
  it('refuses when no owner attestation exists (a reviewer pass is not owner approval); nothing is sent', async () => {
    const id = await approvedItem();
    await pool.query(`delete from audit_log where entity_id = $1 and action = 'critique_ledger_owner_attested'`, [id]);
    await expect(publishHandler(job(id), context())).rejects.toBeInstanceOf(PermanentJobFailure);
    expect(requests).toBe(0);
    expect(await rowsFor(id)).toHaveLength(0);
  });

  it('refuses an owner attestation for a different sha256 than the copy being published', async () => {
    const id = await approvedItem();
    const other = copySha256('some other post');
    const attestation = signLedgerOwnerAttestation({ schema: 1, assetId: 'a', versionSha256: other, approvedSha256: [other], readiness: 'approved', clearedBy: 'owner', ownerReviewId: 'r', attestedAt: new Date().toISOString() }, PUBLICATION_FIXTURE_KEY);
    await pool.query(`delete from audit_log where entity_id = $1 and action = 'critique_ledger_owner_attested'`, [id]);
    await pool.query(`insert into audit_log (actor, action, entity_type, entity_id, detail) values ('human','critique_ledger_owner_attested','content_item',$1,$2)`, [id, { attestation }]);
    await expect(publishHandler(job(id), context())).rejects.toThrow(/does not cover/);
    expect(requests).toBe(0);
  });

  it('allows: owner-approved attestation for the current copy plus the signed approval (publishing_enabled true only here)', async () => {
    const id = await approvedItem();
    await publishHandler(job(id), context());
    expect(requests).toBeGreaterThan(0);
    expect(await rowsFor(id)).toHaveLength(1);
  });
});

d('H5: ambiguous responses are unknown and a retry cannot double-post', () => {
  it('records unknown, keeps the claim, flags reconciliation, and never retries', async () => {
    const id = await approvedItem();
    respond = unavailable;
    await expect(publishHandler(job(id), context())).rejects.toBeInstanceOf(PermanentJobFailure);
    const rows = await rowsFor(id);
    expect(rows).toHaveLength(1);
    expect(rows[0].needs_reconciliation).toBe(true);
    expect((rows[0].raw_response as { outcome: string }).outcome).toBe('unknown');
    expect((rows[0].raw_response as { idempotencyKey: string }).idempotencyKey).toMatch(/^halyard:publish:/);
    const status = (await pool.query('select status from content_items where id = $1', [id])).rows[0].status;
    expect(status).toBe('publishing');
    const audit = await pool.query(`select 1 from audit_log where entity_id = $1 and action = 'publish_outcome_unknown'`, [id]);
    expect(audit.rows).toHaveLength(1);
  });

  it('a retry after the ambiguous response is aborted by the claim: no second request', async () => {
    const id = await approvedItem();
    respond = unavailable;
    await publishHandler(job(id), context()).catch(() => undefined);
    const before = requests;
    respond = created; // even if the provider is healthy now, the retry must not post
    await expect(publishHandler(job(id), context())).rejects.toBeInstanceOf(DuplicatePublishAbort);
    expect(requests).toBe(before);
    expect(await rowsFor(id)).toHaveLength(1);
  });
});
