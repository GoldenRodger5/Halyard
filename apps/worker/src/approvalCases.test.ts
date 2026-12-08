/**
 * D2: the owner-approval cases, driven end to end through the REAL path.
 *
 *   critique ledger  ->  `buildOwnerAttestation` (hashes COMPUTED from the asset folder)
 *   exact approval   ->  `createOwnerPublicationApproval` (what the gallery's approval action calls)
 *   worker           ->  the real `publishHandler` against a real Postgres
 *
 * The one thing replaced is the provider: Instagram's `publish` is a spy that resolves, and the
 * network is a counted stub. A refused case must leave BOTH at zero calls and write no claim.
 *
 * Cases that were already covered elsewhere are listed in the PR body, not copied here.
 */
import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type pg from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAdapter } from '@halyard/core';
import { sealToken } from '../../../packages/core/src/crypto/tokenCrypto.js';
import { buildPublicationItem } from '../../../packages/core/src/publicationPayload.js';
import { createGeneratedProductionReview, generatedProductionBinding } from '../../../packages/core/src/generatedProductionReview.js';
import { productionReviewFixture } from '../../../test/productionReviewFixture.js';
import { createOwnerPublicationApproval, publicationDigest, signPublicationIdentityReadback, type PublicationSnapshot } from '../../../packages/core/src/publicationApproval.js';
import { addReview, recordCheckRun } from '../../../packages/marketing/src/critique/ops.js';
import { buildOwnerAttestation, AttestationRefused } from '../../../packages/marketing/src/critique/ownerAttestation.js';
import { folderVersion } from '../../../packages/marketing/src/critique/folder.js';
import { loadView } from '../../../packages/marketing/src/critique/store.js';
import { createIsolatedPool, databaseAvailable } from '../../../packages/db/src/__tests__/testDb.js';
import { publicationAssets } from '../../../packages/db/src/publicationAssets.js';
import { publishHandler } from './handlers/publish.js';
import type { HandlerContext, Job } from './poller.js';
import { PUBLICATION_FIXTURE_KEY } from './publishApproval.testHelpers.js';
import { testContext } from './testContext.js';

const available = await databaseAvailable();
const d = available ? describe : describe.skip;
let pool: pg.Pool;
let igAccountId: string;
let otherBrandAccountId: string;
const KEY = randomBytes(32).toString('base64');
const sha = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex');
const scratch = mkdtempSync(path.join(tmpdir(), 'approval-cases-'));
let requests = 0;
let seq = 0;

const PNG = (tag: string) => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.from(tag)]);
const JPEG = (tag: string) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from(tag)]);
const COPY = 'Halve a recipe without guessing the pan size.';

beforeAll(async () => {
  if (!available) return;
  process.env.TOKEN_ENCRYPTION_KEY = KEY;
  pool = await createIsolatedPool('approvalcases', 6);
  await pool.query(`insert into products (id, name, connector_type) values ('recipefix','RecipeFix','none'), ('otherbrand','Other Brand','none') on conflict (id) do nothing`);
  const token = sealToken('a-real-looking-token', Buffer.from(KEY, 'base64'));
  const ig = await pool.query<{ id: string }>(`insert into social_accounts (product_id, platform, persona, handle, capability_state, access_token_enc, identity_confirmed_at, platform_user_id)
    values ('recipefix','instagram','brand','@recipefix','live',$1, now(), 'ig-user-1') returning id`, [token]);
  igAccountId = ig.rows[0]!.id;
  const other = await pool.query<{ id: string }>(`insert into social_accounts (product_id, platform, persona, handle, capability_state, access_token_enc, identity_confirmed_at, platform_user_id)
    values ('otherbrand','instagram','brand','@otherbrand','live',$1, now(), 'ig-user-2') returning id`, [token]);
  otherBrandAccountId = other.rows[0]!.id;
}, 180_000);
afterAll(async () => { if (available) await pool.end(); rmSync(scratch, { recursive: true, force: true }); });
beforeEach(async () => {
  vi.stubEnv('HALYARD_PUBLICATION_APPROVAL_KEY', PUBLICATION_FIXTURE_KEY);
  vi.stubEnv('HALYARD_LOCAL_ASSET_DIR', path.join(scratch, 'assets'));
  if (!available) return;
  requests = 0;
  for (const t of ['publications', 'audit_log', 'content_items', 'jobs', 'assets']) await pool.query(`delete from ${t}`);
  await pool.query('update settings set publishing_enabled = true');
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

const context = (): HandlerContext => testContext({ workerId: 'cases', pool, enqueue: async () => undefined });
function job(contentItemId: string): Job {
  // The worker's pre-submission identity read for Instagram is `fetchIdentity`; answer it as the account row says.
  vi.spyOn(getAdapter('instagram'), 'fetchIdentity').mockResolvedValue({ platformUserId: 'ig-user-1', handle: '@recipefix' } as never);
  vi.stubGlobal('fetch', (async () => { requests += 1; return new Response('{}', { status: 200 }); }) as unknown as typeof fetch);
  return { id: randomBytes(16).toString('hex'), kind: 'publish', payload: { contentItemId }, attempts: 1, max_attempts: 3, dedupe_key: null, created_at: new Date().toISOString() } as unknown as Job;
}

interface Placement { itemId: string; assetId: string; assetFile: string; folder: string; assetName: string }

/**
 * One owner-approved Instagram image placement: asset folder, owner-reviewed ledger, ledger attestation
 * COMPUTED from the folder, exact owner approval, DB rows and the media file the worker will re-read.
 * `placed` is which reviewed file is the post's media: the JPEG derivative, or the PNG itself.
 */
async function placement(opts: { reviewer?: 'owner' | 'independent'; placed?: 'jpeg' | 'png' } = {}): Promise<Placement & { attestationError?: unknown }> {
  const n = ++seq;
  const name = `recipefix-ig-fixture-${n}`;
  const folder = path.join(scratch, 'folders', name);
  mkdirSync(path.join(folder, 'ig-jpeg'), { recursive: true });
  const png = PNG(`slide-${n}`); const jpeg = JPEG(`slide-${n}`);
  writeFileSync(path.join(folder, 'slide-01.png'), png);
  writeFileSync(path.join(folder, 'ig-jpeg', 'slide-01.jpg'), jpeg);
  writeFileSync(path.join(folder, 'ig-jpeg', 'derivation.json'), JSON.stringify({ schema: 1, asset: name, files: [{ post: 'instagram_image', source: 'slide-01.png', sourceSha256: sha(png), jpeg: 'ig-jpeg/slide-01.jpg', jpegSha256: sha(jpeg), format: 'JPEG' }] }));

  const ledger = path.join(scratch, `ledger-${n}.jsonl`);
  const version = folderVersion(folder, 'images');
  addReview(ledger, { assetId: name, reviewId: 'r1', reviewerKind: opts.reviewer ?? 'owner', scores: { hook: 2, story: 2, craft: 2, truth: 2, brand: 2 }, findings: [] }, { version });
  recordCheckRun(ledger, name, version, [{ check: 'finalHold', passed: true }]);

  const placedPng = opts.placed === 'png';
  const bytes = placedPng ? png : jpeg;
  const assetFile = `fixture-${n}${placedPng ? '.png' : '.jpg'}`;
  mkdirSync(path.join(scratch, 'assets'), { recursive: true });
  writeFileSync(path.join(scratch, 'assets', assetFile), bytes);
  const asset = await pool.query<{ id: string }>(
    `insert into assets (product_id, kind, storage_path, public_url, mime_type, width, height) values ('recipefix','generated',$1,$2,$3,1080,1350) returning id`,
    [`fixture/${assetFile}`, `/dev-assets/${assetFile}`, placedPng ? 'image/png' : 'image/jpeg']);
  const assetId = asset.rows[0]!.id;
  const item = await pool.query<{ id: string }>(
    `insert into content_items (product_id, account_id, platform, persona, format, category, body, status, scheduled_at, attached_asset_ids)
     values ('recipefix', $1, 'instagram', 'brand', 'image', 'education', $2, 'approved', now() - interval '1 minute', array[$3::uuid]) returning id`, [igAccountId, COPY, assetId]);
  const itemId = item.rows[0]!.id;

  // The exact owner approval, built the way the worker will rebuild it.
  const row = (await pool.query(`select ci.*, sa.handle, sa.platform_user_id from content_items ci join social_accounts sa on sa.id = ci.account_id where ci.id = $1`, [itemId])).rows[0];
  const identity = { provider: 'direct:instagram', workspaceId: 'fixture-workspace:recipefix', accountId: igAccountId, providerAccountId: 'ig-user-1', platform: 'instagram', handle: row.handle as string, platformUserId: 'ig-user-1' };
  const readback = signPublicationIdentityReadback({ ...identity, source: 'provider_readback', observedAt: new Date().toISOString(), responseSha256: publicationDigest({ fixture: identity }) }, PUBLICATION_FIXTURE_KEY);
  await pool.query(`update social_accounts set rate_limit_config = coalesce(rate_limit_config, '{}'::jsonb) || jsonb_build_object('publication_identity', $2::jsonb) where id = $1`, [igAccountId, JSON.stringify(readback)]);
  const { assets } = await publicationAssets(pool, [], [assetId]);
  const scheduledAt = new Date(row.scheduled_at).toISOString();
  const snapshot: PublicationSnapshot = {
    schema: 1, contentItemId: itemId, brand: 'recipefix', platform: 'instagram', scheduledAt, identity,
    media: [{ id: assetId, sha256: sha(bytes), bytes: bytes.length }],
    payload: {
      item: buildPublicationItem(row, { finalLink: null, chapters: null }), assets, accountMeta: { providerAccountId: null },
      disclosures: { aiComponents: row.ai_components, disclosureText: row.disclosure_text, requiresAiLabel: row.requires_ai_label, tiktokOptions: row.tiktok_options, tiktokCreatorInfo: row.tiktok_creator_info },
    },
  };
  // Media is generated work: it also needs the independent four-stage production review (the same fixture the text helper uses).
  const binding = generatedProductionBinding(row, snapshot);
  const review = productionReviewFixture(binding.media, binding.moving);
  review.artifacts = { concept: binding.concept, storyboard: binding.storyboard, rendered_scene: binding.rendered_scene, final_media: binding.final_media };
  for (const r of review.reviews) for (const stage of Object.keys(r.inputs)) r.inputs[stage as keyof typeof r.inputs] = review.artifacts[stage as keyof typeof review.artifacts];
  const evidence = createGeneratedProductionReview(row, snapshot, review, 'fixture-owner@example.test', PUBLICATION_FIXTURE_KEY);
  await pool.query(`insert into audit_log (actor, action, entity_type, entity_id, detail) values ('human','generated_production_reviewed','content_item',$1,$2)`, [itemId, { review: evidence }]);
  const approval = createOwnerPublicationApproval(snapshot, 'owner@example.test', readback, PUBLICATION_FIXTURE_KEY);
  await pool.query(`insert into audit_log (actor, action, entity_type, entity_id, detail) values ('human','publication_owner_approved','content_item',$1,$2)`, [itemId, { approval }]);

  let attestationError: unknown;
  try {
    const attestation = buildOwnerAttestation(loadView(ledger), name, { folder, copy: COPY }, PUBLICATION_FIXTURE_KEY);
    await pool.query(`insert into audit_log (actor, action, entity_type, entity_id, detail) values ('human','critique_ledger_owner_attested','content_item',$1,$2)`, [itemId, { attestation }]);
  } catch (error) { attestationError = error; }
  return { itemId, assetId, assetFile, folder, assetName: name, attestationError };
}

/** Run the real handler; resolve to the error message (or RESOLVED). Counts must stay at zero for a refusal. */
const run = async (itemId: string): Promise<string> => publishHandler(job(itemId), context()).then(() => 'RESOLVED', (e: Error) => `${e.constructor.name}: ${e.message}`);
const claims = async (itemId: string) => (await pool.query('select id from publications where content_item_id = $1', [itemId])).rows.length;
function spyInstagram(result?: 'ok') {
  const spy = vi.spyOn(getAdapter('instagram'), 'publish');
  if (result) spy.mockResolvedValue({ mode: 'direct', platformPostId: 'ig-media-1', permalink: 'https://www.instagram.com/p/fixture/' });
  return spy;
}

d('D2: owner approval, driven through the real path', () => {
  it('ALLOWS the full valid path: owner-reviewed ledger, exact approval, JPEG derivative, same account; the adapter is called once', async () => {
    const p = await placement();
    expect(p.attestationError).toBeUndefined();
    const spy = spyInstagram('ok');
    expect(await run(p.itemId)).toBe('RESOLVED');
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0]![1]).toHaveLength(1);
    expect(spy.mock.calls[0]![1][0]).toMatchObject({ mimeType: 'image/jpeg', id: p.assetId });
    expect(await claims(p.itemId)).toBe(1);
  });

  it('REFUSES a reviewer-only review: no attestation can be made, and the worker refuses without one', async () => {
    const p = await placement({ reviewer: 'independent' });
    expect(p.attestationError).toBeInstanceOf(AttestationRefused);
    expect((p.attestationError as Error).message).toMatch(/not the owner's/);
    const spy = spyInstagram('ok');
    expect(await run(p.itemId)).toMatch(/PermanentJobFailure: .*no owner-approved attestation/);
    expect(spy).not.toHaveBeenCalled();
    expect(requests).toBe(0);
    expect(await claims(p.itemId)).toBe(0);
  });

  it('REFUSES a stale approval after an edit (the reviewed time moved): owner reapproval required', async () => {
    const p = await placement();
    await pool.query(`update content_items set scheduled_at = scheduled_at - interval '5 minutes' where id = $1`, [p.itemId]);
    const spy = spyInstagram('ok');
    expect(await run(p.itemId)).toMatch(/PermanentJobFailure: .*owner reapproval is required/);
    expect(spy).not.toHaveBeenCalled();
    expect(requests).toBe(0);
    expect(await claims(p.itemId)).toBe(0);
  });

  it('REFUSES copy changed by ONE character', async () => {
    const p = await placement();
    await pool.query(`update content_items set body = $2 where id = $1`, [p.itemId, COPY.replace('pan size.', 'pan size!')]);
    expect(COPY).not.toBe(COPY.replace('pan size.', 'pan size!'));
    const spy = spyInstagram('ok');
    expect(await run(p.itemId)).toMatch(/PermanentJobFailure: .*(owner reapproval is required|digest does not match)/);
    expect(spy).not.toHaveBeenCalled();
    expect(requests).toBe(0);
    expect(await claims(p.itemId)).toBe(0);
  });

  it('REFUSES one media byte changed on disk after approval', async () => {
    const p = await placement();
    const file = path.join(scratch, 'assets', p.assetFile);
    const bytes = JPEG('slide-flipped');
    writeFileSync(file, bytes);
    const spy = spyInstagram('ok');
    expect(await run(p.itemId)).toMatch(/PermanentJobFailure: .*owner reapproval is required/);
    expect(spy).not.toHaveBeenCalled();
    expect(requests).toBe(0);
    expect(await claims(p.itemId)).toBe(0);
  });

  it('REFUSES another brand\'s account: the database refuses to re-point the item, and moving the whole item to that brand is refused by the worker', async () => {
    const p = await placement();
    // Structural defence first: a RecipeFix item cannot even be pointed at another product's account.
    await expect(pool.query(`update content_items set account_id = $2 where id = $1`, [p.itemId, otherBrandAccountId])).rejects.toThrow(/content_items_account_routing_fk/);
    // Then the worker's own: the item AND its product move together, but the owner approved RecipeFix's account.
    await pool.query(`update content_items set product_id = 'otherbrand', account_id = $2 where id = $1`, [p.itemId, otherBrandAccountId]);
    const spy = spyInstagram('ok');
    const outcome = await run(p.itemId);
    expect(outcome).toMatch(/PermanentJobFailure: /);
    expect(outcome).not.toBe('RESOLVED');
    expect(spy).not.toHaveBeenCalled();
    expect(requests).toBe(0);
    expect(await claims(p.itemId)).toBe(0);
  });

  it('REFUSES the wrong account: the account the owner approved now answers to a different handle than its signed identity', async () => {
    const p = await placement();
    await pool.query(`update social_accounts set handle = '@someone_else' where id = $1`, [igAccountId]);
    const spy = spyInstagram('ok');
    try {
      expect(await run(p.itemId)).toMatch(/PermanentJobFailure: .*actual account and signed provider identity differ/);
      expect(spy).not.toHaveBeenCalled();
      expect(requests).toBe(0);
      expect(await claims(p.itemId)).toBe(0);
    } finally {
      await pool.query(`update social_accounts set handle = '@recipefix' where id = $1`, [igAccountId]);
    }
  });

  it('REFUSES an unsupported format (a PNG for Instagram) BEFORE any provider call, even though it was owner-approved', async () => {
    const p = await placement({ placed: 'png' });
    expect(p.attestationError).toBeUndefined(); // the PNG is a reviewed file, so the approval itself is valid
    const spy = spyInstagram(); // call through: the REAL adapter preflight decides
    const outcome = await run(p.itemId);
    expect(outcome).toMatch(/PreflightRejection: instagram_image_format_unsupported: .*image\/png.*JPEG only/);
    expect(spy).toHaveBeenCalledTimes(1); // the adapter was entered, the preflight refused inside it
    expect(requests).toBe(0); // and nothing reached the network
    expect(await claims(p.itemId)).toBe(0); // the claim was released: nothing was posted
  });
});
