import { createHash } from 'node:crypto';
import { mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createIsolatedPool, databaseAvailable } from '../../../packages/db/src/__tests__/testDb.js';
import { contentItemIdFor, joinAttributionToCampaign } from '../../../packages/core/src/campaignImport.js';
import type { CampaignManifest } from '../../../packages/core/src/campaignManifest.js';
import { importCampaign, type CampaignImportOptions } from './importCampaign.js';

const available = await databaseAvailable();
const d = available ? describe : describe.skip;
const REAL = new URL('../../../docs/campaigns/recipefix-v1/CAMPAIGN_MANIFEST_20261209.json', import.meta.url);
const sha = (v: Buffer | string) => createHash('sha256').update(v).digest('hex');
const STARTER = ['rfv1-w2-x11:x:text', 'rfv1-optional-carousel-pan-areas:instagram:carousel_jpeg_1080x1350', 'rfv1-w2-before-after:instagram:reel_9x16',
  'rfv1-w2-before-after:youtube:short_9x16', 'rfv1-w4-pilot:instagram:reel_9x16', 'rfv1-w4-pilot:youtube:short_9x16'];

let pool: pg.Pool;
let root: string;
let accounts: Record<string, string>;
let otherAccount: string;
let manifestFile: string;
let manifest: CampaignManifest;

/** A fresh manifest copy whose starter media point at small fixture files (the real media lives on an external drive). Built by a factory. */
async function writeManifest(name: string, mutate?: (m: CampaignManifest) => void): Promise<string> {
  const m = JSON.parse(await readFile(REAL, 'utf8')) as CampaignManifest;
  for (const p of m.placements.filter((x) => STARTER.includes(x.placementId))) {
    for (const f of [...p.assetFiles, ...(p.derivativeFiles ?? [])]) {
      const file = path.join(root, 'media', `${sha(f.path)}${path.extname(f.path)}`);
      await writeFile(file, `fixture bytes for ${f.path}`);
      f.path = file; f.sha256 = sha(`fixture bytes for ${f.path === file ? file : file}`);
      f.sha256 = sha(await readFile(file));
    }
  }
  mutate?.(m);
  const out = path.join(root, name);
  await writeFile(out, JSON.stringify(m));
  return out;
}
const opts = (over: Partial<CampaignImportOptions> = {}): CampaignImportOptions => ({ manifestFile, productId: 'recipefix', accounts, mediaRoot: path.join(root, 'media'), assetDir: path.join(root, 'assets'), dryRun: false, ...over });
const count = async (t: string) => Number((await pool.query(`select count(*)::int n from ${t}`)).rows[0].n);

beforeAll(async () => {
  if (!available) return;
  pool = await createIsolatedPool('campaign_import', 4);
  root = await mkdtemp(path.join(process.env.TMPDIR ?? os.tmpdir(), 'halyard-campaign-'));
  await (await import('node:fs/promises')).mkdir(path.join(root, 'media'));
  await pool.query(`insert into products(id,name,connector_type) values('recipefix','RecipeFix','none'),('other','Other','none')`);
  const r = await pool.query(`insert into social_accounts(product_id,platform,persona,handle,capability_state) values
    ('recipefix','x','brand','@Recipe_Fix','draft_only'),('recipefix','instagram','brand','@recipe.fix','draft_only'),('recipefix','youtube','brand','@recipefix','draft_only'),
    ('other','instagram','brand','@other','draft_only') returning id,product_id,platform`);
  accounts = Object.fromEntries(r.rows.filter((x) => x.product_id === 'recipefix').map((x) => [x.platform, x.id]));
  otherAccount = r.rows.find((x) => x.product_id === 'other')!.id;
  manifestFile = await writeManifest('manifest.json');
  manifest = JSON.parse(await readFile(manifestFile, 'utf8'));
}, 120_000);
afterAll(async () => { if (available) await pool.end(); });

d('campaign import through the real content pathway', () => {
  it('a dry run verifies everything and writes nothing: no row, no audit entry, no asset copy', async () => {
    const before = [await count('content_items'), await count('assets'), await count('audit_log')];
    const report = await importCampaign(pool, opts({ dryRun: true }));
    expect(report.mode).toBe('dry_run');
    expect(report.counts).toEqual({ create: 6, unchanged: 0, update_invalidates_approval: 0, refused: 0 });
    expect([await count('content_items'), await count('assets'), await count('audit_log')]).toEqual(before);
    expect(existsSync(path.join(root, 'assets'))).toBe(false);
    // the plan alone (no database) still verifies bytes, caption and link
    expect((await importCampaign(null, opts({ dryRun: true }))).items.every((i) => i.action === 'create' && i.digest && i.media.length === (i.platform === 'x' ? 0 : i.media.length))).toBe(true);
  });

  it('a write import needs an explicit dryRun:false, and refuses a database-less write', async () => {
    await expect(importCampaign(null, opts({ dryRun: false }))).rejects.toThrow('needs a database');
    expect((await importCampaign(pool, { ...opts(), dryRun: undefined })).mode).toBe('dry_run');
  });

  it('imports the reviewed starter week as drafts with the minted identity, final link, caption hash and disclosures', async () => {
    const report = await importCampaign(pool, opts());
    expect(report.mode).toBe('applied');
    expect(report.approval).toBe('owner_approval_required');
    expect(report.counts.create).toBe(6);
    for (const id of STARTER) {
      const p = manifest.placements.find((x) => x.placementId === id)!;
      const uuid = contentItemIdFor('recipefix', manifest.campaignId, id);
      expect(uuid).toBe(p.attributionJoin.contentItemId); // the Python tool and the TypeScript importer mint the same id
      const row = (await pool.query('select * from content_items where id=$1', [uuid])).rows[0];
      expect(row.product_id).toBe('recipefix');
      expect(row.status).toBe('draft');
      expect(row.scheduled_at).toBeNull();
      expect(row.approved_at).toBeNull();
      expect(row.final_link_url).toBe(p.attributionJoin.finalLinkUrl);
      expect(new URL(row.final_link_url).searchParams.get('utm_medium')).toBe('social');
      expect(new URL(row.final_link_url).searchParams.get('utm_content')).toBe(uuid);
      expect(sha(row.body)).toBe(p.attributionJoin.finalCopySha256 ?? sha(p.copy!));
      expect(row.title).toBe(p.title ?? null);
      expect(row.generation_meta.approval).toBe('owner_approval_required');
      expect(row.generation_meta.campaign_import.digest).toMatch(/^[a-f0-9]{64}$/);
      expect(row.account_id).toBe(accounts[p.platform]);
      if (p.disclosure.aiVoice) { expect(row.ai_components).toEqual(['voiceover']); expect(row.requires_ai_label).toBe(true); expect(row.disclosure_text).toBeTruthy(); }
      else expect(row.ai_components).toEqual([]);
      const files = (p.derivativeFiles?.length ? p.derivativeFiles : p.assetFiles).map((f) => f.sha256);
      const assets = (await pool.query('select checksum from assets where id = any($1::uuid[]) order by array_position($1::uuid[], id)', [row.attached_asset_ids])).rows.map((r) => r.checksum);
      expect(assets).toEqual(files);
    }
    expect(await count('content_items')).toBe(6);
    expect((await readdir(path.join(root, 'assets'))).filter((f) => f.startsWith('campaign_import-')).length).toBeGreaterThan(0);
  });

  it('keeps a missing metric missing: nothing is written, and the attribution join says no_data rather than zero', async () => {
    expect(await count('post_metrics')).toBe(0);
    expect(await count('attribution')).toBe(0);
    const report = await importCampaign(pool, opts({ dryRun: true }));
    expect(report.items.every((i) => i.metrics === 'not_collected')).toBe(true);
    const imported = report.items.map((i) => ({ contentItemId: i.contentItemId!, join: { brand: 'recipefix', campaignId: manifest.campaignId, contentId: i.placementId.split(':')[0]!, placementId: i.placementId, manifestUtmContent: '', manifestUtmCampaign: '' }, baseUrl: '', linkUrl: i.linkUrl!, finalLinkUrl: i.finalLinkUrl!, finalCopy: i.body, finalCopySha256: i.finalCopySha256 }));
    const joined = joinAttributionToCampaign([], imported);
    expect(joined.joined).toHaveLength(6);
    for (const j of joined.joined) { expect(j.status).toBe('no_data'); expect(j.row).toBeNull(); }
  });

  it('is idempotent: importing again changes nothing and logs nothing, even concurrently', async () => {
    const before = [await count('content_items'), await count('assets'), await count('audit_log'), await count('concepts'), await count('production_recipes')];
    const again = await Promise.all([importCampaign(pool, opts()), importCampaign(pool, opts())]);
    for (const r of again) expect(r.counts).toEqual({ create: 0, unchanged: 6, update_invalidates_approval: 0, refused: 0 });
    expect([await count('content_items'), await count('assets'), await count('audit_log'), await count('concepts'), await count('production_recipes')]).toEqual(before);
  });

  it('invalidates an approval when any approved field changes: back to draft, unscheduled, audited, the same identity and link', async () => {
    const id = contentItemIdFor('recipefix', manifest.campaignId, STARTER[1]!);
    await pool.query(`update content_items set status='approved', approved_at=now() where id=$1`, [id]);
    await pool.query(`insert into audit_log(actor,action,entity_type,entity_id,detail) values('human','publication_owner_approved','content_item',$1,'{}'::jsonb)`, [id]);
    const before = (await pool.query('select final_link_url, generation_meta->\'campaign_import\'->>\'digest\' as digest from content_items where id=$1', [id])).rows[0];
    const changed = await writeManifest('changed.json', (m) => {
      const p = m.placements.find((x) => x.placementId === STARTER[1])!;
      p.copy = `${p.copy} (edited)`; p.copySha256 = sha(p.copy);
    });
    const dry = await importCampaign(pool, opts({ manifestFile: changed, dryRun: true }));
    expect(dry.items.find((i) => i.placementId === STARTER[1])!.action).toBe('update_invalidates_approval');
    expect((await pool.query('select status from content_items where id=$1', [id])).rows[0].status).toBe('approved'); // a dry run changed nothing
    const done = await importCampaign(pool, opts({ manifestFile: changed }));
    expect(done.counts).toEqual({ create: 0, unchanged: 5, update_invalidates_approval: 1, refused: 0 });
    const row = (await pool.query('select status, approved_at, scheduled_at, body, final_link_url, generation_meta->\'campaign_import\'->>\'digest\' as digest from content_items where id=$1', [id])).rows[0];
    expect(row.status).toBe('draft');
    expect(row.approved_at).toBeNull();
    expect(row.body.endsWith('(edited)')).toBe(true);
    expect(row.final_link_url).toBe(before.final_link_url);
    expect(row.digest).not.toBe(before.digest);
    const audit = (await pool.query(`select detail from audit_log where entity_id=$1 and action='campaign_import_invalidated_approval'`, [id])).rows;
    expect(audit).toHaveLength(1);
    expect(audit[0].detail).toMatchObject({ previousDigest: before.digest, newDigest: row.digest, previousStatus: 'approved', hadOwnerApproval: true });
    // restore so later tests start from the manifest as reviewed
    await importCampaign(pool, opts());
  });

  it('refuses to rewrite an item that is already scheduled, and leaves it untouched', async () => {
    const id = contentItemIdFor('recipefix', manifest.campaignId, STARTER[2]!);
    await pool.query(`update content_items set status='scheduled', scheduled_at=now() + interval '1 day' where id=$1`, [id]);
    const changed = await writeManifest('changed2.json', (m) => { const p = m.placements.find((x) => x.placementId === STARTER[2])!; p.copy = `${p.copy} x`; p.copySha256 = sha(p.copy); });
    const r = await importCampaign(pool, opts({ manifestFile: changed }));
    const item = r.items.find((i) => i.placementId === STARTER[2])!;
    expect(item.action).toBe('refused');
    expect(item.reasons[0]).toMatch(/scheduled/);
    const row = (await pool.query('select status, body from content_items where id=$1', [id])).rows[0];
    expect(row.status).toBe('scheduled');
    expect(row.body).not.toMatch(/ x$/);
    await pool.query(`update content_items set status='draft', scheduled_at=null where id=$1`, [id]);
  });

  it('writes only what is qualified: a held placement named explicitly is refused and never imported', async () => {
    const held = manifest.placements.find((p) => p.qualificationStatus === 'held' && p.platform === 'instagram')!;
    const before = await count('content_items');
    const r = await importCampaign(pool, opts({ placementIds: [held.placementId, 'rfv1-not-in-this-manifest:x:text'] }));
    expect(r.counts.refused).toBe(2);
    expect(r.items[0]!.reasons[0]).toMatch(/not importable/);
    expect(r.items[1]!.reasons[0]).toMatch(/not in this manifest/);
    expect(await count('content_items')).toBe(before);
  });

  it('isolates brands: another product imports nothing, a foreign account is refused, and an id held by another product is never reassigned', async () => {
    const before = await count('content_items');
    const foreign = await importCampaign(pool, opts({ productId: 'other', accounts: { x: otherAccount, instagram: otherAccount, youtube: otherAccount } }));
    expect(foreign.counts.refused).toBe(6);
    expect(foreign.items.every((i) => /brand recipefix is not other/.test(i.reasons[0]!))).toBe(true);
    const wrongAcct = await importCampaign(pool, opts({ accounts: { ...accounts, x: otherAccount } }));
    expect(wrongAcct.items.find((i) => i.placementId === STARTER[0])!.reasons[0]).toMatch(/different account/);
    expect(wrongAcct.counts.refused).toBe(1);
    // a row that already carries the minted id under another product
    const stolen = contentItemIdFor('recipefix', manifest.campaignId, STARTER[3]!);
    await pool.query('delete from content_items where id=$1', [stolen]);
    await pool.query(`insert into content_items(id,product_id,account_id,platform,persona,format,category,body,status) values($1,'other',$2,'instagram','brand','video','x','theirs','draft')`, [stolen, otherAccount]);
    const r = await importCampaign(pool, opts({ dryRun: true }));
    expect(r.items.find((i) => i.placementId === STARTER[3])!.action).toBe('refused');
    const real = await importCampaign(pool, opts());
    expect(real.items.find((i) => i.placementId === STARTER[3])!.reasons[0]).toMatch(/another product/);
    expect((await pool.query('select product_id, body from content_items where id=$1', [stolen])).rows[0]).toEqual({ product_id: 'other', body: 'theirs' });
    expect(await count('content_items')).toBe(before); // theirs replaced ours; nothing else appeared
    await pool.query('delete from content_items where id=$1', [stolen]);
    await importCampaign(pool, opts());
  });

  it('refuses media whose bytes changed after review, and a missing account, writing nothing for them', async () => {
    const tampered = await writeManifest('tampered.json', (m) => { const p = m.placements.find((x) => x.placementId === STARTER[4])!; p.assetFiles[0]!.sha256 = '0'.repeat(64); });
    const r = await importCampaign(pool, opts({ manifestFile: tampered, dryRun: true }));
    expect(r.items.find((i) => i.placementId === STARTER[4])!.reasons[0]).toMatch(/hash mismatch/);
    const noAcct = await importCampaign(pool, opts({ accounts: { instagram: accounts.instagram! }, dryRun: true }));
    expect(noAcct.items.find((i) => i.placementId === STARTER[0])!.reasons[0]).toMatch(/no explicit account target for x/);
  });

  it('is atomic per placement: a failure after the row is written leaves no row and no lineage', async () => {
    const id = contentItemIdFor('recipefix', manifest.campaignId, STARTER[5]!);
    await pool.query('delete from content_items where id=$1', [id]);
    const before = [await count('content_items'), await count('assets'), await count('creative_briefs'), await count('production_recipes')];
    await pool.query(`create or replace function public.campaign_boom() returns trigger language plpgsql as $$ begin raise exception 'boom after insert'; end $$`);
    await pool.query(`create trigger campaign_boom before insert on production_recipes for each row execute function public.campaign_boom()`);
    try {
      await expect(importCampaign(pool, opts({ placementIds: [STARTER[5]!] }))).rejects.toThrow(/boom after insert/);
    } finally { await pool.query('drop trigger campaign_boom on production_recipes'); }
    expect((await pool.query('select 1 from content_items where id=$1', [id])).rowCount).toBe(0);
    expect([await count('content_items'), await count('assets'), await count('creative_briefs'), await count('production_recipes')]).toEqual(before);
    expect((await importCampaign(pool, opts({ placementIds: [STARTER[5]!] }))).counts.create).toBe(1); // and it can simply be retried
  });
});
