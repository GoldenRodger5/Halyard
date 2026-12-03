import { createHash, randomUUID } from 'node:crypto';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createIsolatedPool, databaseAvailable } from '../../../packages/db/src/__tests__/testDb.js';
import { importStudioRecord, exportStudioDraft } from './importStudio.js';
import { publishHandler } from './handlers/publish.js';
import { testContext } from './testContext.js';

const available = await databaseAvailable();
const d = available ? describe : describe.skip;
let pool: pg.Pool;
let root: string;
let accountId: string;
let otherAccount: string;
const hash = (value: Buffer) => createHash('sha256').update(value).digest('hex');
beforeAll(async () => {
  if (!available) return;
  pool = await createIsolatedPool('studio_import', 4);
  root = await mkdtemp(path.join(process.env.TMPDIR ?? os.tmpdir(), 'halyard-studio-'));
  await pool.query(`insert into products(id,name,connector_type) values('studio','Studio','none'),('other','Other','none')`);
  const result = await pool.query(`insert into social_accounts(product_id,platform,persona,handle,capability_state)
    values('studio','instagram','brand','@studio','draft_only'),('other','instagram','brand','@other','draft_only') returning id,product_id`);
  accountId = result.rows.find((r) => r.product_id === 'studio')!.id;
  otherAccount = result.rows.find((r) => r.product_id === 'other')!.id;
}, 120_000);
afterAll(async () => { vi.unstubAllGlobals(); if (available) await pool.end(); });

async function fixture(id: string) {
  const file = path.join(root, `${id}.png`);
  const bytes = Buffer.from('verified fixture media');
  await writeFile(file, bytes);
  const record = { schema: 1, id, brand: 'studio', format: 'image', summary: 'Keep the original hold',
    posts: { instagram: { platform: 'instagram', text: 'Exact original caption', kind: 'image', media: [file] } },
    assets: [{ id: file, sha256: hash(bytes), licence: 'Fixture only', provenance: 'fixture' }],
    sources: [{ name: 'source', url: 'https://example.org', quote: 'Conditional claim' }], claims: ['Conditional claim'],
    qa: { passed: false }, disclosures: { approval: 'owner_approval_required', commercialRights: 'hold' },
    intake: { sourceStatus: 'conditional', sourceApproval: 'unapproved' } };
  const recordFile = path.join(root, `${id}.json`);
  await writeFile(recordFile, JSON.stringify(record));
  return { record, options: { recordFile, postId: 'instagram', productId: 'studio', accountId,
    mediaRoot: root, assetDir: path.join(root, 'assets') } };
}

d('durable Studio intake', () => {
  it('keeps source disclosure and rights holds closed even after a manual status change', async () => {
    const f = await fixture('publication-hold');
    const ids = await importStudioRecord(pool, f.options);
    await pool.query('update settings set publishing_enabled=true where id=true');
    await pool.query("update content_items set status='approved' where id=$1", [ids.contentItemId]);
    await expect(publishHandler({ id: randomUUID(), kind: 'publish', payload: { contentItemId: ids.contentItemId },
      attempts: 1, max_attempts: 1, dedupe_key: null, created_at: new Date().toISOString() }, testContext({ pool })))
      .rejects.toThrow('source rights and disclosures still require reconciliation');
    expect((await pool.query('select count(*)::int as n from publications')).rows[0].n).toBe(0);
    await pool.query('update settings set publishing_enabled=false where id=true');
  });

  it('serializes concurrent/replayed intake and preserves exact holds through a fresh read/export', async () => {
    vi.stubGlobal('fetch', vi.fn(() => { throw new Error('No provider transport allowed'); }));
    const f = await fixture('concurrent');
    const ids = await Promise.all([importStudioRecord(pool, f.options), importStudioRecord(pool, f.options)]);
    expect(ids[0]).toEqual(ids[1]);
    expect(await importStudioRecord(pool, f.options)).toEqual(ids[0]);
    const count = await pool.query(`select count(*)::int as n from content_items where product_id='studio' and generation_meta->'studio_import'->>'identity'=$1`, [JSON.stringify(['concurrent', 'instagram'])]);
    expect(count.rows[0].n).toBe(1);
    const out = path.join(root, 'export');
    const exported = await exportStudioDraft(pool, ids[0]!.contentItemId, f.options.assetDir, out);
    expect(exported.content.status).toBe('draft');
    expect(exported.content.body).toBe(f.record.posts.instagram.text);
    expect(exported.sourceRecord).toEqual(f.record);
    expect(JSON.parse(await readFile(path.join(out, 'draft.json'), 'utf8')).approval).toBe('owner_approval_required');
    expect((await pool.query('select count(*)::int as n from jobs')).rows[0].n).toBe(0);
    expect(fetch).not.toHaveBeenCalled();
  });
  it('refuses changed copy under the same durable identity without altering the prior draft', async () => {
    const f = await fixture('changed');
    const ids = await importStudioRecord(pool, f.options);
    f.record.posts.instagram.text = 'Changed';
    await writeFile(f.options.recordFile, JSON.stringify(f.record));
    await expect(importStudioRecord(pool, f.options)).rejects.toThrow('conflicts');
    expect((await pool.query('select body from content_items where id=$1', [ids.contentItemId])).rows[0].body).toBe('Exact original caption');
  });
  it('refuses cross-brand input and a mismatched real account before any lineage survives', async () => {
    const f = await fixture('brand');
    await expect(importStudioRecord(pool, { ...f.options, productId: 'other' })).rejects.toThrow('brand mismatch');
    await expect(importStudioRecord(pool, { ...f.options, accountId: otherAccount })).rejects.toThrow('target');
    expect((await pool.query(`select count(*)::int as n from concepts where origin_ref='studio:brand'`)).rows[0].n).toBe(0);
  });
  it('rejects altered bytes and missing rights, then resumes cleanly from content-addressed files', async () => {
    const f = await fixture('resume');
    await writeFile(f.record.assets[0]!.id, 'tampered');
    await expect(importStudioRecord(pool, f.options)).rejects.toThrow('hash mismatch');
    await writeFile(f.record.assets[0]!.id, 'verified fixture media');
    const rights = f.record.assets[0]!.licence;
    f.record.assets[0]!.licence = '';
    await writeFile(f.options.recordFile, JSON.stringify(f.record));
    await expect(importStudioRecord(pool, f.options)).rejects.toThrow('rights');
    f.record.assets[0]!.licence = rights;
    await writeFile(f.options.recordFile, JSON.stringify(f.record));
    const ids = await importStudioRecord(pool, f.options);
    expect(ids.contentItemId).toBeTruthy();
  });
  it('rejects escaping media and detects storage tampering on export', async () => {
    const f = await fixture('escape');
    await expect(importStudioRecord(pool, { ...f.options, mediaRoot: path.join(root, 'assets') })).rejects.toThrow('escapes');
    const ids = await importStudioRecord(pool, f.options);
    const asset = (await pool.query('select storage_path from assets where id in (select unnest(attached_asset_ids) from content_items where id=$1)', [ids.contentItemId])).rows[0];
    await writeFile(path.join(f.options.assetDir, asset.storage_path.replaceAll('/', '-')), 'tampered');
    await expect(exportStudioDraft(pool, ids.contentItemId, f.options.assetDir, path.join(root, 'tampered-export'))).rejects.toThrow('integrity');
  });
});
