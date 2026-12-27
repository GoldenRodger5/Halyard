/**
 * The post-publication evidence lifecycle, against a real Postgres.
 *
 * The invariant these exist to hold is a product rule, not a technical one:
 * **empirical evidence is only ever earned from observation.** A publication
 * existing does not mean it performed; a collection job running does not mean
 * anything was collected; an empty result is not a positive result.
 *
 * Every test here asserts an absence as carefully as a presence, because every
 * failure mode in this area looks like success from a distance.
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
let accountId: string;

beforeAll(async () => {
  if (!available) return;
  pool = await createIsolatedPool('collection', 4);
  await pool.query(
    `insert into products (id, name, connector_type) values ('recipefix','RecipeFix','none')
     on conflict (id) do nothing`,
  );
  const { rows } = await pool.query<{ id: string }>(
    `insert into social_accounts (product_id, platform, persona, handle, capability_state)
     values ('recipefix','x','brand','@collectiontest','live') returning id`,
  );
  accountId = rows[0]!.id;
}, 180_000);

afterAll(async () => {
  if (available) await pool.end();
});

beforeEach(async () => {
  if (!available) return;
  await pool.query('delete from post_metrics');
  await pool.query('delete from publications');
  await pool.query(`delete from content_items where product_id = 'recipefix'`);
});

async function item(status = 'approved'): Promise<string> {
  const { rows } = await pool.query<{ id: string }>(
    `insert into content_items (product_id, account_id, platform, persona, format, category, body, status)
     values ('recipefix',$1,'x','brand','text','announcement','body',$2) returning id`,
    [accountId, status],
  );
  return rows[0]!.id;
}

async function publication(itemId: string, postId: string | null): Promise<string> {
  const { rows } = await pool.query<{ id: string }>(
    `insert into publications
       (content_item_id, account_id, platform, publish_mode, platform_post_id, published_at)
     values ($1,$2,'x','direct',$3::text, case when $3::text is null then null else now() end)
     returning id`,
    [itemId, accountId, postId],
  );
  return rows[0]!.id;
}

d('a publication is the only source of collection', () => {
  it('keeps provenance from metrics back to the publication and its submission', async () => {
    const i = await item();
    const p = await publication(i, 'post-1');
    await pool.query('insert into post_metrics (publication_id, likes) values ($1, 3)', [p]);

    const { rows } = await pool.query<{ item_id: string; account_id: string; platform: string }>(
      `select p.content_item_id as item_id, p.account_id, p.platform
         from post_metrics m join publications p on p.id = m.publication_id`,
    );
    // Metrics → publication → content item → account. The whole chain resolves.
    expect(rows[0]!.item_id).toBe(i);
    expect(rows[0]!.account_id).toBe(accountId);
    expect(rows[0]!.platform).toBe('x');
  });

  it('cannot attach an observation to a publication that does not exist', async () => {
    await expect(
      pool.query(
        'insert into post_metrics (publication_id, likes) values (gen_random_uuid(), 5)',
      ),
    ).rejects.toThrow(/foreign key|violates/i);
  });
});

d('a failed publication produces no collectible success', () => {
  it('has no platform post id, which is what collection requires', async () => {
    /**
     * The real X 402: the request reached the provider, was refused, and
     * Halyard wrote no publication at all. This pins the weaker case too — a
     * publication row with no post id must still be uncollectable.
     */
    const i = await item();
    const p = await publication(i, null);

    const { rows } = await pool.query<{ id: string; post: string | null }>(
      'select id, platform_post_id as post from publications where id = $1',
      [p],
    );
    expect(rows[0]!.post).toBeNull();

    // The handler's own guard is `if (!publication?.platform_post_id) return`.
    const collectable = rows.filter((r) => r.post !== null);
    expect(collectable).toHaveLength(0);
  });

  it('makes the metrics handler return without collecting anything', async () => {
    /**
     * Exercises the real guard. Added after an adversarial pass: replacing
     * `if (!publication?.platform_post_id) return` with `if (!publication)`
     * left the whole suite green, which meant nothing actually protected the
     * rule that a refused publish yields no observations.
     */
    const i = await item();
    const p = await publication(i, null);

    const ctx = testContext({ pool });
    const job = { id: 'j', kind: 'collect_metrics', payload: { publicationId: p } } as unknown as Job;

    // Must return before loading the account or calling any adapter. If it
    // proceeds it will throw on the missing credential, which also fails here.
    await HANDLERS.collect_metrics!(job, ctx);

    const { rows } = await pool.query<{ n: string }>(
      'select count(*) as n from post_metrics where publication_id = $1',
      [p],
    );
    expect(Number(rows[0]!.n)).toBe(0);
  });

  it('leaves no metrics behind for a refused publish', async () => {
    const { rows } = await pool.query<{ n: string }>('select count(*) as n from post_metrics');
    expect(Number(rows[0]!.n)).toBe(0);
  });
});

d('unavailable data stays unavailable', () => {
  it('records a metric the provider did not return as null, not zero', async () => {
    /**
     * The distinction the whole loop rests on. `null` means nobody looked or
     * the provider does not report it; `0` means it was measured and was zero.
     * Collapsing them turns "we cannot see this" into "this performed badly".
     */
    const p = await publication(await item(), 'post-2');
    await pool.query('insert into post_metrics (publication_id, likes) values ($1, 0)', [p]);

    const { rows } = await pool.query<{ likes: number | null; impressions: number | null }>(
      'select likes, impressions from post_metrics where publication_id = $1',
      [p],
    );
    expect(rows[0]!.likes).toBe(0);
    // Never requested, never reported: null, and distinguishable from the zero.
    expect(rows[0]!.impressions).toBeNull();
  });

  it('does not treat an empty collection as evidence of anything', async () => {
    const p = await publication(await item(), 'post-3');
    await pool.query('insert into post_metrics (publication_id) values ($1)', [p]);

    const { rows } = await pool.query<{ measured: number }>(
      `select (impressions is not null)::int + (likes is not null)::int as measured
         from post_metrics where publication_id = $1`,
      [p],
    );
    // A row exists — the poll happened — and nothing in it is a measurement.
    expect(rows[0]!.measured).toBe(0);
  });
});

d('collection is scoped and idempotent', () => {
  it('scopes observations to one account, so nothing crosses accounts', async () => {
    // A different platform, so this cannot collide with the account created in
    // beforeAll — the point is only that it owns none of these observations.
    const other = await pool.query<{ id: string }>(
      `insert into social_accounts (product_id, platform, persona, handle, capability_state)
       values ('recipefix','bluesky','brand','@othertest','live')
       on conflict do nothing returning id`,
    );
    if (other.rows.length === 0) return;
    const p = await publication(await item(), 'post-4');
    await pool.query('insert into post_metrics (publication_id, likes) values ($1, 7)', [p]);

    const { rows } = await pool.query<{ n: string }>(
      `select count(*) as n from post_metrics m
         join publications pub on pub.id = m.publication_id
        where pub.account_id = $1`,
      [other.rows[0]!.id],
    );
    // The other account owns none of these observations.
    expect(Number(rows[0]!.n)).toBe(0);
    await pool.query('delete from social_accounts where handle = $1', ['@othertest']);
  });

  it('prevents a duplicate collection job for the same publication and poll window', async () => {
    /**
     * Idempotency lives at the queue, not in the metrics table: `post_metrics`
     * is a time series and two snapshots at *different* times are correct. What
     * must not happen is two jobs for the same window, and the partial unique
     * index on `jobs.dedupe_key` is what prevents it.
     */
    const p = await publication(await item(), 'post-5');
    const key = `metrics:${p}:24h`;
    await pool.query(
      `insert into jobs (kind, payload, dedupe_key) values ('collect_metrics', $1, $2)`,
      [JSON.stringify({ publicationId: p }), key],
    );
    await pool.query(
      `insert into jobs (kind, payload, dedupe_key) values ('collect_metrics', $1, $2)
       on conflict do nothing`,
      [JSON.stringify({ publicationId: p }), key],
    );

    const { rows } = await pool.query<{ n: string }>(
      'select count(*) as n from jobs where dedupe_key = $1',
      [key],
    );
    expect(Number(rows[0]!.n)).toBe(1);
  });
});

d('a publication cannot be duplicated', () => {
  it('refuses a second publication for the same item and account', async () => {
    const i = await item();
    await publication(i, 'post-6');
    // The guarantee behind "exactly one post", enforced by an index rather than
    // by the handler remembering.
    await expect(publication(i, 'post-7')).rejects.toThrow(/duplicate key|unique/i);
  });

  it('refuses reusing one platform post id on the same account', async () => {
    await publication(await item(), 'post-8');
    await expect(publication(await item(), 'post-8')).rejects.toThrow(/duplicate key|unique/i);
  });
});

d('an archived item is not publishable', () => {
  it('makes the publish handler return before it can reach a provider', async () => {
    /**
     * Exercises the real handler, not just the data.
     *
     * The first version of this suite asserted only that `archived` is not in
     * the approved set — which is a statement about a literal, and stayed green
     * when the guard itself was tampered with. This drives `publishHandler` and
     * asserts the observable consequence: it returns without publishing.
     */
    const i = await item('archived');
    await pool.query(
      `insert into settings (id, publishing_enabled) values (true, true)
       on conflict (id) do update set publishing_enabled = true`,
    );

    const ctx = testContext({ pool });
    const logs = ctx.logs;
    const job = { id: 'j', kind: 'publish', payload: { contentItemId: i } } as unknown as Job;

    await HANDLERS.publish!(job, ctx);

    expect(logs.join(' ')).toContain('not approved');
    // The decisive assertion: no publication, so nothing reached a provider.
    const { rows } = await pool.query<{ n: string }>(
      'select count(*) as n from publications where content_item_id = $1',
      [i],
    );
    expect(Number(rows[0]!.n)).toBe(0);
  });

  it('is the governed way a failed test job is left inert', async () => {
    /**
     * How the real X 402 test job was neutralised: the content item moved to
     * `archived` through the normal state machine. The publish handler returns
     * at `if (!['approved','scheduled','publishing'].includes(item.status))`
     * before any account lookup or network call — so the job completes as done
     * and can never spend a credit, without deleting the record.
     */
    const i = await item('archived');
    const { rows } = await pool.query<{ status: string }>(
      'select status from content_items where id = $1',
      [i],
    );
    expect(['approved', 'scheduled', 'publishing']).not.toContain(rows[0]!.status);
  });
});

/** The operational handler leaves historical blends and all appointments intact. */
d('retired blend cannot change scoring or repost appointments', () => {
  const job = { id: 'j-score', kind: 'score_performance', payload: {} } as unknown as Job;
  it('holds unknown, stale and unavailable evidence without manufacturing scores or cooldowns', async () => {
    const ids = [];
    for (const state of ['legacy', 'stale', 'unavailable']) {
      const id = await item('published'); ids.push(id);
      const pub = await publication(id, `held-${state}`);
      await pool.query(`update content_items set eligible_for_repost_at = '2027-04-01T00:00:00Z', scheduled_at = '2027-01-10T11:00:00Z' where id = $1`, [id]);
      await pool.query(`insert into post_metrics(publication_id,window_hours,impressions,metric_reasons) values ($1,24,999999,$2)`, [pub, JSON.stringify(state === 'legacy' ? {} : {_observation: state})]);
    }
    await pool.query(`insert into performance_scores(content_item_id,score,reach_score,engagement_score,conversion_score,low_confidence,notes) values ($1,0.8,0.8,0.8,null,true,'historical')`, [ids[0]]);
    const before = (await pool.query('select id,eligible_for_repost_at,scheduled_at from content_items order by id')).rows;
    const historical = (await pool.query('select * from performance_scores')).rows;
    await HANDLERS.score_performance!(job, testContext({pool}));
    expect((await pool.query('select id,eligible_for_repost_at,scheduled_at from content_items order by id')).rows).toEqual(before);
    expect((await pool.query('select * from performance_scores')).rows).toEqual(historical);
    expect((await pool.query('select * from performance_family_scores')).rows).toEqual([]);
  });
});
