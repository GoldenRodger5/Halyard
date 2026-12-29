/**
 * Family scoring through the real handler, against a real Postgres.
 *
 * Expected percentiles are worked out by hand and written as literals.
 */
import type pg from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createIsolatedPool, databaseAvailable } from '../../../packages/db/src/__tests__/testDb.js';
import { HANDLERS } from './handlers/index.js';
import { testContext } from './testContext.js';
import type { Job } from './poller.js';

process.env.TOKEN_ENCRYPTION_KEY ??= Buffer.alloc(32, 7).toString('base64');

const available = await databaseAvailable();
const d = available ? describe : describe.skip;

let pool: pg.Pool;
const accounts = new Map<string, string>();
const HOUR = 3_600_000;
const job = { id: 'j', kind: 'score_performance', payload: {} } as unknown as Job;

async function account(productId: string): Promise<string> {
  await pool.query(
    `insert into products (id, name, connector_type) values ($1,$1,'none') on conflict (id) do nothing`,
    [productId],
  );
  if (!accounts.has(productId)) {
    const a = await pool.query<{ id: string }>(
      `insert into social_accounts (product_id, platform, persona, handle, capability_state)
       values ($1,'instagram','brand',$2,'live') returning id`,
      [productId, `@${productId}`],
    );
    accounts.set(productId, a.rows[0]!.id);
  }
  return accounts.get(productId)!;
}

interface Snapshot {
  window: number;
  impressions?: number | null;
  saves?: number | null;
  linkClicks?: number | null;
}

/** A published post with the given snapshots. Returns its content item id. */
async function post(productId: string, snapshots: Snapshot[], publishedAt = new Date('2026-11-01T00:00:00Z')) {
  const accountId = await account(productId);
  const item = await pool.query<{ id: string }>(
    `insert into content_items (product_id, account_id, platform, persona, format, category, body, status, published_at)
     values ($1,$2,'instagram','brand','video','education','body','published',$3) returning id`,
    [productId, accountId, publishedAt],
  );
  const pub = await pool.query<{ id: string }>(
    `insert into publications (content_item_id, account_id, platform, platform_post_id, publish_mode, published_at)
     values ($1,$2,'instagram',$3,'direct',$4) returning id`,
    [item.rows[0]!.id, accountId, `p-${item.rows[0]!.id}`, publishedAt],
  );
  await pool.query(`update publications set outcome = 'published' where id = $1`, [pub.rows[0]!.id]);
  for (const s of snapshots) {
    await pool.query(
      `insert into post_metrics (publication_id, window_hours, impressions, saves, link_clicks, collected_at, metric_reasons)
       values ($1,$2,$3,$4,$5,$6,'{"_observation":"measured"}')`,
      [pub.rows[0]!.id, s.window, s.impressions ?? null, s.saves ?? null, s.linkClicks ?? null, new Date(publishedAt.getTime() + s.window * HOUR)],
    );
  }
  return { itemId: item.rows[0]!.id, publicationId: pub.rows[0]!.id };
}

async function scores(itemId: string, family: string, window: number) {
  return (
    await pool.query(
      `select score::float8 as score, metrics_measured, metrics_missing, low_confidence
         from performance_family_scores where content_item_id = $1 and family = $2 and window_hours = $3`,
      [itemId, family, window],
    )
  ).rows[0];
}

beforeAll(async () => {
  if (!available) return;
  pool = await createIsolatedPool('score_families', 4);
}, 120_000);

afterAll(async () => {
  if (available) await pool.end();
});

beforeEach(async () => {
  if (!available) return;
  await pool.query('delete from performance_family_scores');
  await pool.query('delete from post_metric_unavailable');
  await pool.query('delete from attribution');
  await pool.query('delete from post_metrics');
  await pool.query('delete from publications');
  await pool.query('delete from content_items');
});

d('family scores are computed per product, per window, per family', () => {
  it('ranks a brand only against its own posts', async () => {
    const a1 = await post('brand_a', [{ window: 72, impressions: 1000 }]);
    const a2 = await post('brand_a', [{ window: 72, impressions: 3000 }]);
    const b1 = await post('brand_b', [{ window: 72, impressions: 10000 }]);

    const appointments = (await pool.query('select id,eligible_for_repost_at,scheduled_at from content_items order by id')).rows;
    await HANDLERS.score_performance!(job, testContext({ pool }));
    expect((await pool.query('select id,eligible_for_repost_at,scheduled_at from content_items order by id')).rows).toEqual(appointments);
    expect((await pool.query('select * from performance_scores')).rows).toEqual([]);

    // Two posts: 1,000 ranks 0.25, 3,000 ranks 0.75. Brand B has one post, so 0.5.
    // Pooled, the three would score 0.1667 / 0.5 / 0.8333.
    expect((await scores(a1.itemId, 'attention', 72)).score).toBe(0.25);
    expect((await scores(a2.itemId, 'attention', 72)).score).toBe(0.75);
    expect((await scores(b1.itemId, 'attention', 72)).score).toBe(0.5);
  });

  it('keeps each window its own cohort, so a 24h snapshot never scores beside a 72h one', async () => {
    const early = await post('brand_a', [{ window: 24, impressions: 500 }]);
    const late = await post('brand_a', [{ window: 72, impressions: 9000 }]);

    await HANDLERS.score_performance!(job, testContext({ pool }));

    // Each is alone in its window, so each is 0.5. In one cohort they would be 0.25 and 0.75.
    expect((await scores(early.itemId, 'attention', 24)).score).toBe(0.5);
    expect(await scores(early.itemId, 'attention', 72)).toBeUndefined();
    expect((await scores(late.itemId, 'attention', 72)).score).toBe(0.5);
  });

  it('does not use the 1h or 6h snapshots, which are early signal only', async () => {
    const p = await post('brand_a', [{ window: 1, impressions: 50 }, { window: 6, impressions: 80 }]);
    await HANDLERS.score_performance!(job, testContext({ pool }));
    const { rows } = await pool.query(
      'select 1 from performance_family_scores where content_item_id = $1',
      [p.itemId],
    );
    expect(rows).toEqual([]);
  });

  it('scores a post in no family it has no metrics for, and records which metrics were missing', async () => {
    const withSaves = await post('brand_a', [{ window: 72, impressions: 2000, saves: 20 }]);
    const withoutSaves = await post('brand_a', [{ window: 72, impressions: 2000 }]);

    await HANDLERS.score_performance!(job, testContext({ pool }));

    const measured = await scores(withSaves.itemId, 'loyalty', 72);
    expect(measured.metrics_measured).toEqual(['saves']);
    expect(measured.metrics_missing).toEqual({
      shares: 'not_reported',
      follows: 'not_reported',
      comments: 'not_reported',
    });
    // The post that reported no loyalty metric has no loyalty score; it is not a low one.
    expect(await scores(withoutSaves.itemId, 'loyalty', 72)).toBeUndefined();
    // And the other post's loyalty score is not computed against a zero for it.
    expect(measured.score).toBe(0.5);
  });

  it('does not score a window that was recorded as unavailable', async () => {
    const p = await post('brand_a', []);
    await pool.query(
      `insert into post_metric_unavailable (publication_id, window_hours, reason_code, detail)
       values ($1, 72, 'provider_no_analytics', 'no key')`,
      [p.publicationId],
    );
    await HANDLERS.score_performance!(job, testContext({ pool }));
    const { rows } = await pool.query(
      'select 1 from performance_family_scores where content_item_id = $1',
      [p.itemId],
    );
    expect(rows).toEqual([]);
  });

  it('is idempotent', async () => {
    await post('brand_a', [{ window: 72, impressions: 1000 }]);
    await HANDLERS.score_performance!(job, testContext({ pool }));
    await HANDLERS.score_performance!(job, testContext({ pool }));
    const { rows } = await pool.query('select count(*)::int as n from performance_family_scores');
    expect(rows[0].n).toBe(1);
  });
});

d('acquisition reads sessions attributed to the post, as of the window', () => {
  it('holds legacy attribution even when its local collection time falls near the window', async () => {
    const publishedAt = new Date('2026-11-01T00:00:00Z');
    const inside = await post('brand_a', [{ window: 72, impressions: 2000, linkClicks: 4 }], publishedAt);
    const outside = await post('brand_a', [{ window: 72, impressions: 2000, linkClicks: 4 }], publishedAt);
    await pool.query(
      `insert into attribution (content_item_id, collected_at, sessions) values ($1,$2,40)`,
      [inside.itemId, new Date(publishedAt.getTime() + 80 * HOUR)],
    );
    // Collected at day 10: describes a different age than the 72h snapshot.
    await pool.query(
      `insert into attribution (content_item_id, collected_at, sessions) values ($1,$2,999)`,
      [outside.itemId, new Date(publishedAt.getTime() + 240 * HOUR)],
    );

    await HANDLERS.score_performance!(job, testContext({ pool }));

    expect((await scores(inside.itemId, 'acquisition', 72)).metrics_measured).toEqual(['linkClicks']);
    const without = await scores(outside.itemId, 'acquisition', 72);
    expect(without.metrics_measured).toEqual(['linkClicks']);
    expect(without.metrics_missing.sessions).toBe('not_reported');
  });
});


d('untrusted observations and comparable cohorts', () => {
 it('keeps a verified measured zero and excludes expired retained evidence without changing appointments', async () => {
   const zero = await post('brand_a', [{window:24,impressions:0}]);
   const expired = await post('brand_a', [{window:24,impressions:900000}]);
   await pool.query(`update post_metrics set purge_after=now()-interval '1 minute' where publication_id=$1`,[expired.publicationId]);
   const appointments = (await pool.query('select id,eligible_for_repost_at,scheduled_at from content_items order by id')).rows;
   await HANDLERS.score_performance!(job,testContext({pool}));
   expect((await scores(zero.itemId,'attention',24)).metrics_measured).toContain('impressions');
   expect((await scores(zero.itemId,'attention',24)).score).toBe(0.5);
   expect(await scores(expired.itemId,'attention',24)).toBeUndefined();
   expect((await pool.query('select * from post_metrics where publication_id=$1',[expired.publicationId])).rows).toEqual([]);
   expect((await pool.query('select * from performance_scores')).rows).toEqual([]);
   expect((await pool.query('select id,eligible_for_repost_at,scheduled_at from content_items order by id')).rows).toEqual(appointments);
 });
 it('does not score stale or legacy snapshots', async () => {
   const stale = await post('brand_a', [{ window:72, impressions:9000 }]);
   const legacy = await post('brand_a', [{ window:72, impressions:100 }]);
   await pool.query(`update post_metrics set collected_at=collected_at + interval '24 hours' where publication_id=$1`,[stale.publicationId]);
   await pool.query(`update post_metrics set metric_reasons='{}' where publication_id=$1`,[legacy.publicationId]);
   await HANDLERS.score_performance!(job,testContext({pool}));
   expect(await scores(stale.itemId,'attention',72)).toBeUndefined(); expect(await scores(legacy.itemId,'attention',72)).toBeUndefined();
 });
 it('separates carousel and video cohorts within one brand', async () => {
   const video = await post('brand_a', [{window:72,impressions:100}]);
   const carousel = await post('brand_a', [{window:72,impressions:9000}]);
   await pool.query(`update content_items set format='carousel' where id=$1`,[carousel.itemId]);
   await HANDLERS.score_performance!(job,testContext({pool}));
   expect((await scores(video.itemId,'attention',72)).score).toBe(0.5); expect((await scores(carousel.itemId,'attention',72)).score).toBe(0.5);
 });
});


d('derived scores cannot outlive trusted observations', () => {
 it('removes a formerly computed score when its source is no longer verified',async()=>{
   const p=await post('brand_a',[{window:72,impressions:100}]);
   await HANDLERS.score_performance!(job,testContext({pool}));expect(await scores(p.itemId,'attention',72)).toBeDefined();
   await pool.query(`update post_metrics set metric_reasons='{}' where publication_id=$1`,[p.publicationId]);
   await HANDLERS.score_performance!(job,testContext({pool}));expect(await scores(p.itemId,'attention',72)).toBeUndefined();
 });
});


d('unified family scores require the same account, platform and source publication time', () => {
 it.each([
   ['foreign account', { providerAccountId: 'foreign-provider' }],
   ['foreign platform', { platform: 'tiktok' }],
   ['wrong publication instant', { publishedAt: '2026-11-02T00:00:00Z' }],
   ['timezone-less source time', { publishedAt: '2026-11-01T00:00:00' }],
 ])('excludes %s proof and removes an obsolete derived score', async (_label, mismatch) => {
   const p=await post('brand_a',[{window:72,impressions:100}]);
   await pool.query(`update social_accounts set transport='unified',provider_account_id='own-provider' where id=(select account_id from publications where id=$1)`,[p.publicationId]);
   const proof={id:'provider-published',providerAccountId:'own-provider',platform:'instagram',publishedAt:'2026-11-01T00:00:00Z'};
   await pool.query('update publications set raw_response=$2 where id=$1',[p.publicationId,{halyardPublishedPost:proof}]);
   await HANDLERS.score_performance!(job,testContext({pool}));
   expect(await scores(p.itemId,'attention',72)).toBeDefined();
   await pool.query('update publications set raw_response=$2 where id=$1',[p.publicationId,{halyardPublishedPost:{...proof,...mismatch}}]);
   await HANDLERS.score_performance!(job,testContext({pool}));
   expect(await scores(p.itemId,'attention',72)).toBeUndefined();
 });
});
