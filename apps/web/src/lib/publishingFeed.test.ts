import { createHash } from 'node:crypto';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createIsolatedPool, databaseAvailable } from '../../../../packages/db/src/__tests__/testDb.js';
import { buildFeed, feedKeyAllowed, linkLabel, parseFeedQuery } from './publishingFeed.js';

const available = await databaseAvailable();
const d = available ? describe : describe.skip;
let pool: pg.Pool;
beforeAll(async () => {
  if (!available) return;
  pool = await createIsolatedPool('publishingfeed', 4);
  await pool.query(`insert into publishing_accounts (id, provider, provider_account_id, platform, brand, handle) values ('blotato:1','blotato','1','tiktok','acme','acme')`);
  const add = async (key: string, status: string, extra: Record<string, unknown> = {}): Promise<string> => {
    const row: Record<string, unknown> = { placement_key: key, brand: 'acme', account_id: 'blotato:1', platform: 'tiktok', provider: 'blotato', caption: key, caption_sha256: key, planned_at: new Date(), status, campaign_id: 'c1', updated_at: new Date(Date.now() - 3_600_000), ...extra };
    const cols = Object.keys(row);
    return (await pool.query(`insert into publishing_placements (${cols.join(',')}) values (${cols.map((_, i) => `$${i + 1}`).join(',')}) returning id`, Object.values(row))).rows[0].id;
  };
  const up = await add('up', 'published', { provider_post_id: 'p1', published_at: new Date(Date.now() - 7_200_000) });
  await add('broke', 'failed', { failure_category: 'auth_expired', failure_message: 'secret detail', resolution: 'already_published', resolution_placement_id: up });
  await add('open', 'failed', { failure_category: 'temporary' });
  for (let i = 0; i < 5; i += 1) await add(`later${i}`, 'scheduled', { provider_schedule_id: `s${i}` });
  await add('fresh', 'scheduled', { provider_schedule_id: 'fresh', updated_at: new Date() });
  await pool.query(`insert into publishing_metrics (placement_id, measured_at, views, likes) values ($1, now(), 0, null)`, [up]);
  await pool.query(`insert into publishing_feed_keys (name, key_sha256) values ('reader', $1), ('old', $2)`, [sha('k'.repeat(40)), sha('o'.repeat(40))]);
  await pool.query(`update publishing_feed_keys set revoked_at = now() where name = 'old'`);
}, 180_000);
afterAll(async () => { if (available) await pool.end(); });
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const feed = async (o = {}): Promise<any> => buildFeed(pool, { cursor: null, updatedSince: null, limit: 200, ...o });

d('publishing feed', () => {
  it('opens only for a live key', async () => {
    expect(await feedKeyAllowed(pool, `Bearer ${'k'.repeat(40)}`)).toBe(true);
    for (const h of [null, '', 'Bearer x', `Bearer ${'o'.repeat(40)}`, `Bearer ${'z'.repeat(40)}`, `Bearer ${sha('k'.repeat(40))}`]) expect(await feedKeyAllowed(pool, h)).toBe(false);
  });
  it('counts a failure that was made good once', async () => {
    const f = await feed();
    expect(f.success_by_brand).toEqual([{ brand: 'acme', published: 0, recovered: 1, failed: 1, rate: 0.5 }]);
    expect(f.campaigns).toEqual([{ id: 'c1', planned: 8, finished: 1, failed: 1 }]);
    const up = f.posts.find((p: { caption: string }) => p.caption === 'up');
    expect(f.posts.find((p: { caption: string }) => p.caption === 'broke')).toMatchObject({ state: 'recovered', replaced_by: up.id, error: 'The account needs to be connected again.' });
    expect(up).toMatchObject({ state: 'recovered', blotato_id: 'p1', performance: { views: 0, likes: null } });
    expect(f.limits).toContainEqual(expect.objectContaining({ name: 'TikTok accounts in 24 hours', used: 1, allowed: 3 }));
    expect(f.stale).toBe(true);
    expect(JSON.stringify(f)).not.toContain('secret detail');
  });
  it('pages through everything once, holding back what is still settling', async () => {
    const seen: string[] = [];
    let cursor: string | null = null;
    for (;;) {
      const f = await feed({ cursor, limit: 3 });
      seen.push(...f.posts.map((p: { id: string }) => p.id));
      cursor = f.next_cursor;
      if (!f.has_more) { expect(f.accounts).toHaveLength(1); break; }
      expect(f.accounts).toBeUndefined();
    }
    expect(seen).toHaveLength(8);
    expect(new Set(seen).size).toBe(8);
    expect((await feed({ cursor })).posts).toEqual([]);
  });
});

it('reads its query and link labels strictly', () => {
  expect(parseFeedQuery(new URLSearchParams('limit=9999'))).toHaveProperty('error');
  expect(parseFeedQuery(new URLSearchParams('updated_since=yesterday'))).toHaveProperty('error');
  expect(parseFeedQuery(new URLSearchParams('cursor=abc'))).toHaveProperty('error');
  expect(linkLabel('Try https://acme.test/?utm_source=x&utm_campaign=posts&utm_content=0101-hello now')).toEqual({ source: 'x', campaign: 'posts', content: '0101-hello' });
  expect(linkLabel('acme.test')).toBeNull();
});
