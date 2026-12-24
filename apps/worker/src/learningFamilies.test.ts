/**
 * What learning is allowed to conclude, against a real Postgres.
 *
 * Three rules, each with a test that fails when its fix is reverted:
 * a belief belongs to ONE brand; a belief belongs to ONE family and families are
 * never blended; and a metric nobody measured is neither a zero nor a silent
 * member of the sample.
 */
import type pg from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createIsolatedPool, databaseAvailable } from '../../../packages/db/src/__tests__/testDb.js';
import { learnFromPerformanceHandler } from './handlers/learn.js';

const available = await databaseAvailable();
const d = available ? describe : describe.skip;

const DAY = 86_400_000;
const start = new Date('2026-05-01T12:00:00Z');

let pool: pg.Pool;
const accounts = new Map<string, string>();

const ctx = () => ({ pool, log: () => undefined, enqueue: async () => undefined }) as never;
const run = (payload: Record<string, unknown> = {}) =>
  learnFromPerformanceHandler({ payload } as never, ctx());

async function product(id: string): Promise<void> {
  await pool.query(
    `insert into products (id, name, connector_type) values ($1,$1,'none') on conflict (id) do nothing`,
    [id],
  );
  if (accounts.has(id)) return;
  const a = await pool.query<{ id: string }>(
    `insert into social_accounts (product_id, platform, persona, handle, capability_state)
     values ($1,'instagram','brand',$2,'live') returning id`,
    [id, `@${id}`],
  );
  accounts.set(id, a.rows[0]!.id);
}

interface Post {
  productId: string;
  creativeType: string;
  day: number;
  /** family -> score; a family left out has no score row for this post. */
  scores: Partial<Record<'attention' | 'loyalty' | 'acquisition', number>>;
  measured?: Partial<Record<'attention' | 'loyalty' | 'acquisition', string[]>>;
}

async function post(p: Post): Promise<string> {
  await product(p.productId);
  const when = new Date(start.getTime() + p.day * DAY);
  const item = await pool.query<{ id: string }>(
    `insert into content_items
       (product_id, account_id, platform, persona, format, category, body, status, published_at, generation_meta)
     values ($1,$2,'instagram','brand','video','education','body','published',$3,$4::jsonb) returning id`,
    [p.productId, accounts.get(p.productId), when, JSON.stringify({ creative: { type: p.creativeType } })],
  );
  const id = item.rows[0]!.id;
  for (const [family, score] of Object.entries(p.scores)) {
    await pool.query(
      `insert into performance_family_scores
         (content_item_id, family, window_hours, product_id, score, metrics_measured, low_confidence)
       values ($1,$2,72,$3,$4,$5,false)`,
      [id, family, p.productId, score, p.measured?.[family as 'attention'] ?? ['impressions']],
    );
  }
  return id;
}

async function cohort(productId: string, a: [string, number], b: [string, number], n: number) {
  for (let i = 0; i < n; i += 1) {
    await post({ productId, creativeType: a[0], day: i, scores: { attention: a[1] } });
    await post({ productId, creativeType: b[0], day: i, scores: { attention: b[1] } });
  }
}

beforeAll(async () => {
  if (!available) return;
  pool = await createIsolatedPool('learning_families', 4);
}, 120_000);

afterAll(async () => {
  if (available) await pool.end();
});

beforeEach(async () => {
  if (!available) return;
  await pool.query('delete from learned_insights');
  await pool.query('delete from performance_family_scores');
  await pool.query('delete from performance_scores');
  await pool.query('delete from content_items');
});

d('a belief belongs to one brand', () => {
  it('keeps two brands that behave oppositely apart, and each belief cites only its own posts', async () => {
    await cohort('brand_a', ['feature_demo', 0.9], ['before_after', 0.2], 25);
    await cohort('brand_b', ['feature_demo', 0.2], ['before_after', 0.9], 25);

    await run(); // no productId: one pass per brand, never one pass over both

    const rows = (
      await pool.query(
        `select product_id, feature_value, lift, sample_size, supporting_content_ids
           from learned_insights where scope = 'global' and family = 'attention'`,
      )
    ).rows;
    const demoA = rows.find((r) => r.product_id === 'brand_a' && r.feature_value === 'feature_demo')!;
    const demoB = rows.find((r) => r.product_id === 'brand_b' && r.feature_value === 'feature_demo')!;

    expect(Number(demoA.lift)).toBeGreaterThan(0);
    expect(Number(demoB.lift)).toBeLessThan(0);
    // 25 posts of this treatment per brand. A pooled pass would say 50.
    expect(demoA.sample_size).toBe(25);
    expect(demoB.sample_size).toBe(25);

    const owner = new Map(
      (await pool.query(`select id, product_id from content_items`)).rows.map((r) => [r.id, r.product_id]),
    );
    for (const row of rows) {
      for (const id of row.supporting_content_ids as string[]) {
        expect(owner.get(id)).toBe(row.product_id);
      }
    }
  });

  it('writes every belief under a product, never under none', async () => {
    await cohort('brand_a', ['feature_demo', 0.9], ['before_after', 0.2], 22);
    await run();
    const { rows } = await pool.query(`select count(*)::int as n from learned_insights where product_id is null`);
    expect(rows[0].n).toBe(0);
  });

  it('stores the same feature for two brands as two rows, not one that is overwritten', async () => {
    await cohort('brand_a', ['feature_demo', 0.9], ['before_after', 0.2], 22);
    await cohort('brand_b', ['feature_demo', 0.9], ['before_after', 0.2], 22);
    await run({ productId: 'brand_a' });
    await run({ productId: 'brand_b' });

    const { rows } = await pool.query(
      `select product_id from learned_insights
        where scope = 'global' and family = 'attention' and feature_value = 'feature_demo'
        order by product_id`,
    );
    expect(rows.map((r) => r.product_id)).toEqual(['brand_a', 'brand_b']);
  });

  it('does not learn from another brand when asked for one', async () => {
    await cohort('brand_a', ['feature_demo', 0.9], ['before_after', 0.2], 22);
    await cohort('brand_b', ['feature_demo', 0.9], ['before_after', 0.2], 22);
    await run({ productId: 'brand_a' });
    const { rows } = await pool.query(`select distinct product_id from learned_insights`);
    expect(rows.map((r) => r.product_id)).toEqual(['brand_a']);
  });
});

d('a score row cannot smuggle a post into another brand', () => {
  async function relabel(itemId: string, scoreProductId: string) {
    await pool.query('update performance_family_scores set product_id = $2 where content_item_id = $1', [
      itemId,
      scoreProductId,
    ]);
  }

  it('ignores a brand_b post whose score row claims brand_a', async () => {
    await cohort('brand_a', ['feature_demo', 0.9], ['before_after', 0.2], 22);
    await product('brand_b');
    const stray = await post({ productId: 'brand_b', creativeType: 'feature_demo', day: 90, scores: { attention: 0.9 } });
    await relabel(stray, 'brand_a');
    await run({ productId: 'brand_a' });
    const { rows } = await pool.query(
      `select sample_size from learned_insights
        where product_id='brand_a' and scope='global' and family='attention' and feature_value='feature_demo'`,
    );
    expect(rows[0].sample_size).toBe(22);
  });

  it('ignores a brand_a post whose score row claims brand_b', async () => {
    await cohort('brand_a', ['feature_demo', 0.9], ['before_after', 0.2], 22);
    await product('brand_b');
    const stray = await post({ productId: 'brand_a', creativeType: 'feature_demo', day: 90, scores: { attention: 0.9 } });
    await relabel(stray, 'brand_b');
    await run({ productId: 'brand_a' });
    const { rows } = await pool.query(
      `select sample_size from learned_insights
        where product_id='brand_a' and scope='global' and family='attention' and feature_value='feature_demo'`,
    );
    expect(rows[0].sample_size).toBe(22);
  });
});

d('a belief belongs to one family', () => {
  it('learns attention and loyalty separately and never averages them', async () => {
    // The same 44 posts: feature_demo is SEEN more, before_after is SAVED more.
    for (let i = 0; i < 22; i += 1) {
      await post({
        productId: 'brand_a', creativeType: 'feature_demo', day: i,
        scores: { attention: 0.9, loyalty: 0.2 }, measured: { attention: ['impressions'], loyalty: ['saves'] },
      });
      await post({
        productId: 'brand_a', creativeType: 'before_after', day: i,
        scores: { attention: 0.2, loyalty: 0.9 }, measured: { attention: ['impressions'], loyalty: ['saves'] },
      });
    }
    await run({ productId: 'brand_a' });

    const rows = (
      await pool.query(
        `select family, feature_value, lift from learned_insights
          where scope = 'global' and feature = 'creative_type'`,
      )
    ).rows;
    const lift = (family: string, value: string) =>
      Number(rows.find((r) => r.family === family && r.feature_value === value)!.lift);

    expect(lift('attention', 'feature_demo')).toBeGreaterThan(0);
    expect(lift('loyalty', 'feature_demo')).toBeLessThan(0);
    expect(lift('attention', 'before_after')).toBeLessThan(0);
    expect(lift('loyalty', 'before_after')).toBeGreaterThan(0);
    // A blend of the two would be near zero for both treatments.
    expect(rows.map((r) => r.family).sort()).toEqual(
      ['attention', 'attention', 'loyalty', 'loyalty'],
    );
  });

  it('does not learn anything from the old blended score', async () => {
    const id = await post({ productId: 'brand_a', creativeType: 'feature_demo', day: 1, scores: {} });
    for (let i = 0; i < 30; i += 1) {
      const other = await post({ productId: 'brand_a', creativeType: 'feature_demo', day: 2 + i, scores: {} });
      await pool.query(
        `insert into performance_scores (content_item_id, score, low_confidence) values ($1, 0.9, false)`,
        [other],
      );
    }
    await pool.query(
      `insert into performance_scores (content_item_id, score, low_confidence) values ($1, 0.9, false)`,
      [id],
    );
    await run({ productId: 'brand_a' });
    const { rows } = await pool.query(`select count(*)::int as n from learned_insights`);
    expect(rows[0].n).toBe(0);
  });

  it('reads every post at the same age, ignoring snapshots from other windows', async () => {
    for (let i = 0; i < 25; i += 1) {
      const a = await post({ productId: 'brand_a', creativeType: 'feature_demo', day: i, scores: { attention: 0.9 } });
      await post({ productId: 'brand_a', creativeType: 'before_after', day: i, scores: { attention: 0.2 } });
      // A 24h score for the same post that points the other way must not count.
      await pool.query(
        `insert into performance_family_scores
           (content_item_id, family, window_hours, product_id, score, metrics_measured, low_confidence)
         values ($1,'attention',24,'brand_a',0.01,'{impressions}',false)`,
        [a],
      );
    }
    await run({ productId: 'brand_a' });
    const { rows } = await pool.query(
      `select lift from learned_insights
        where scope='global' and family='attention' and feature_value='feature_demo'`,
    );
    expect(Number(rows[0].lift)).toBeGreaterThan(0);
  });
});

d('missing is not zero, and the belief says how many posts had the metric', () => {
  it('counts only scored posts in the sample, and stores per-metric coverage', async () => {
    // 22 posts per treatment have a loyalty score; 8 more of feature_demo have none
    // at all (nobody reported saves, shares, follows or comments for them).
    for (let i = 0; i < 22; i += 1) {
      await post({
        productId: 'brand_a', creativeType: 'feature_demo', day: i, scores: { loyalty: 0.8 },
        measured: { loyalty: i < 12 ? ['saves', 'shares'] : ['saves'] },
      });
      await post({
        productId: 'brand_a', creativeType: 'before_after', day: i, scores: { loyalty: 0.3 },
        measured: { loyalty: ['saves'] },
      });
    }
    for (let i = 0; i < 8; i += 1) {
      await post({ productId: 'brand_a', creativeType: 'feature_demo', day: 40 + i, scores: {} });
    }
    await run({ productId: 'brand_a' });

    const row = (
      await pool.query(
        `select sample_size, metric_coverage from learned_insights
          where scope='global' and family='loyalty' and feature_value='feature_demo'`,
      )
    ).rows[0];
    expect(row.sample_size).toBe(22); // not 30: the 8 unmeasured posts are absent, not zero
    expect(row.metric_coverage).toEqual({
      saves: { measured: 44, of: 44 },
      shares: { measured: 12, of: 44 },
      follows: { measured: 0, of: 44 },
      comments: { measured: 0, of: 44 },
    });
  });
});
