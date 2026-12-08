import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { publicationAssets } from '../publicationAssets.js';
import { createIsolatedPool, databaseAvailable } from './testDb.js';
const available = await databaseAvailable(); const d = available ? describe : describe.skip;
let pool: pg.Pool; let ids: string[] = [];
d('exact ordered publication media', () => {
  beforeAll(async () => {
    pool = await createIsolatedPool('publication_assets', 2);
    const result = await pool.query<{ id: string }>(`insert into assets(kind,storage_path,mime_type,caption,alt_text) values('photo','one.png','image/png','caption one','alternative one'),('photo','two.png','image/png','caption two','alternative two') returning id`);
    ids = result.rows.map(r=>r.id);
  }, 120_000);
  afterAll(async () => { await pool?.end(); });
  it('preserves owner-selected ordering and alt text without requiring public hosting', async () => {
    const selection = await publicationAssets(pool, [], [ids[1]!, ids[0]!]);
    expect(selection.assets.map(a=>a.id)).toEqual([ids[1], ids[0]]);
    expect(selection.assets[0]?.altText).toBe('alternative two');
    expect(selection.stored[0]?.public_url).toBeNull();
  });
  it('refuses a missing or archived slot instead of silently approving fewer media', async () => {
    await expect(publicationAssets(pool, [], ['00000000-0000-4000-8000-000000000001'])).rejects.toThrow(/missing or archived/);
    await pool.query('update assets set archived_at=now() where id=$1', [ids[0]]);
    await expect(publicationAssets(pool, [], [ids[0]!])).rejects.toThrow(/missing or archived/);
  });
});
