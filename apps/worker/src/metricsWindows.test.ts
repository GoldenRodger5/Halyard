import { getSocialObservationReport } from '../../web/src/lib/socialObservations.js';
/**
 * Post-publication measurement, against a real Postgres and a scripted provider.
 *
 * Nothing here reaches a network: `fetch` is replaced with a recorder that
 * answers from a table, which is also how the assertions see exactly which URL
 * was asked. The expected values are literals, and every fixture is built by a
 * factory so no test depends on what an earlier one left behind.
 */
import type pg from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { unverified } from '@halyard/core';
import { createIsolatedPool, databaseAvailable } from '../../../packages/db/src/__tests__/testDb.js';
import { HANDLERS } from './handlers/index.js';
import { enqueueMetricWindows } from './handlers/metricsSchedule.js';
import { reconcileDeliveryHandler } from './handlers/reconcileDelivery.js';
import { testContext } from './testContext.js';
import type { Job } from './poller.js';

process.env.TOKEN_ENCRYPTION_KEY ??= Buffer.alloc(32, 7).toString('base64');

const available = await databaseAvailable();
const d = available ? describe : describe.skip;

let pool: pg.Pool;
vi.mock('../../web/src/lib/db', () => ({ query: async (text: string, values: unknown[]) => (await pool.query(text, values)).rows }));
let unifiedAccountId: string;
let directAccountId: string;
const FIXTURE_PUBLISHED = new Date('2026-12-01T00:00:00Z');

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

interface FetchLog {
  urls: string[];
}

/** Replace global fetch with a scripted provider and return what it was asked. */
function scriptProvider(respond: (url: string) => Response): FetchLog {
  const log: FetchLog = { urls: [] };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      log.urls.push(url);
      const response = respond(url);
      const body = await response.json() as Record<string, unknown>;
      if (body.metrics && !body.history) body.history = [1, 6, 24, 72, 168].map((h) => ({ fetchedAt: new Date(FIXTURE_PUBLISHED.getTime() + h * 3600000).toISOString(), metrics: body.metrics }));
      return json(body, response.status);
    }),
  );
  return log;
}

function jobFor(publicationId: string, windowHours?: number): Job {
  return {
    id: 'j',
    kind: 'collect_metrics',
    payload: windowHours === undefined ? { publicationId } : { publicationId, windowHours },
    attempts: 0,
    max_attempts: 3,
    dedupe_key: null,
    created_at: new Date().toISOString(),
  } as Job;
}

async function seedProviderCapabilities(): Promise<void> {
  const capabilities = unverified('blotato', ['instagram']);
  capabilities.verifiedAt = '2026-08-10T00:00:00.000Z';
  capabilities.platforms.instagram = {
    ...capabilities.platforms.instagram!,
    publish: 'yes',
    publishesPublicly: 'yes',
  };
  await pool.query(
    `insert into provider_capabilities (provider, capabilities) values ('blotato', $1)
     on conflict (provider) do update set capabilities = excluded.capabilities`,
    [JSON.stringify(capabilities)],
  );
}

async function publicationOn(
  accountId: string,
  platform: 'instagram' | 'x',
  postId: string,
  publishedAt = FIXTURE_PUBLISHED,
): Promise<string> {
  const item = await pool.query<{ id: string }>(
    `insert into content_items (product_id, account_id, platform, persona, format, category, body, status, published_at)
     values ('recipefix', $1, $2, 'brand', 'text', 'announcement', 'body', 'published', $3) returning id`,
    [accountId, platform, publishedAt],
  );
  const pub = await pool.query<{ id: string }>(
    `insert into publications (content_item_id, account_id, platform, publish_mode, platform_post_id, published_at)
     values ($1, $2, $3, 'direct', $4, $5) returning id`,
    [item.rows[0]!.id, accountId, platform, postId, publishedAt],
  );
  await pool.query(`update publications set outcome = 'published', raw_response = $2, permalink = $3 where id = $1`, [pub.rows[0]!.id, { halyardPublishedPost: { id: `published-${postId}`, publishedAt: publishedAt.toISOString(), providerAccountId: 'prov-1', platform } }, 'https://instagram.com/p/actual123']);
  return pub.rows[0]!.id;
}

async function metricRows(publicationId: string) {
  return (
    await pool.query(
      `select window_hours, source, impressions, saves, likes, metric_reasons
         from post_metrics where publication_id = $1 order by window_hours`,
      [publicationId],
    )
  ).rows;
}

async function gapRows(publicationId: string) {
  return (
    await pool.query(
      `select window_hours, reason_code, detail, source
         from post_metric_unavailable where publication_id = $1 order by window_hours`,
      [publicationId],
    )
  ).rows;
}

beforeAll(async () => {
  if (!available) return;
  pool = await createIsolatedPool('metrics_windows', 4);
  await pool.query(
    `insert into products (id, name, connector_type) values ('recipefix','RecipeFix','none')
     on conflict (id) do nothing`,
  );
  const unified = await pool.query<{ id: string }>(
    `insert into social_accounts (product_id, platform, persona, handle, capability_state, transport, provider_account_id)
     values ('recipefix','instagram','brand','@unifiedtest','live','unified','prov-1') returning id`,
  );
  unifiedAccountId = unified.rows[0]!.id;
  const direct = await pool.query<{ id: string }>(
    `insert into social_accounts (product_id, platform, persona, handle, capability_state)
     values ('recipefix','x','brand','@directtest','live') returning id`,
  );
  directAccountId = direct.rows[0]!.id;
}, 180_000);

afterAll(async () => {
  if (available) await pool.end();
});

beforeEach(async () => {
  if (!available) return;
  process.env.BLOTATO_API_KEY = 'test-key';
  await pool.query('delete from post_metric_unavailable');
  await pool.query('delete from post_metrics');
  await pool.query('delete from publications');
  await pool.query(`delete from content_items where product_id = 'recipefix'`);
  await pool.query(`delete from provider_capabilities`);
  await seedProviderCapabilities();
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.BLOTATO_API_KEY;
});

d('a unified publication is read through the unified adapter', () => {
  it('asks the provider for the published-post ID and stores the source-window snapshot, with no platform token on the account', async () => {
    const pub = await publicationOn(unifiedAccountId, 'instagram', 'sub-123');
    const log = scriptProvider(() =>
      json({ metrics: { impressionsCount: 1200, likesCount: 44, savesCount: 17 } }),
    );

    await HANDLERS.collect_metrics!(jobFor(pub, 24), testContext({ pool }));

    // The old handler returned here, silently, because the account has no token.
    expect(log.urls).toEqual(['https://backend.blotato.com/v2/posts/published-sub-123/analytics']);
    const rows = await metricRows(pub);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ window_hours: 24, source: 'unified', impressions: 1200, likes: 44, saves: 17 });
    expect(await gapRows(pub)).toEqual([]);
  });

  it('records the window as unavailable, with the reason, when the provider cannot be asked for analytics', async () => {
    delete process.env.BLOTATO_API_KEY;
    const pub = await publicationOn(unifiedAccountId, 'instagram', 'sub-124');
    const log = scriptProvider(() => json({}));
    const ctx = testContext({ pool });

    await HANDLERS.collect_metrics!(jobFor(pub, 72), ctx);

    expect(log.urls).toEqual([]);
    expect(await metricRows(pub)).toEqual([]);
    const gaps = await gapRows(pub);
    expect(gaps).toHaveLength(1);
    expect(gaps[0]).toMatchObject({ window_hours: 72, reason_code: 'provider_no_analytics', source: 'unified' });
    expect(gaps[0].detail).toContain('BLOTATO_API_KEY');
    expect(ctx.logs).toContain('metrics window recorded as unavailable');
  });

  it('records provider_not_verified when no capability record exists', async () => {
    await pool.query('delete from provider_capabilities');
    const pub = await publicationOn(unifiedAccountId, 'instagram', 'sub-125');
    const log = scriptProvider(() => json({}));

    await HANDLERS.collect_metrics!(jobFor(pub, 24), testContext({ pool }));

    expect(log.urls).toEqual([]);
    const gaps = await gapRows(pub);
    expect(gaps).toHaveLength(1);
    expect(gaps[0]).toMatchObject({ window_hours: 24, reason_code: 'provider_not_verified' });
  });

  it('records provider_refused when the provider says it cannot collect, and does not retry', async () => {
    const pub = await publicationOn(unifiedAccountId, 'instagram', 'sub-126');
    scriptProvider(() => json({ metrics: null, lastError: 'The account revoked access to insights.' }));

    await HANDLERS.collect_metrics!(jobFor(pub, 24), testContext({ pool }));

    const gaps = await gapRows(pub);
    expect(gaps).toHaveLength(1);
    expect(gaps[0]).toMatchObject({ reason_code: 'provider_refused' });
    expect(gaps[0].detail).toContain('revoked access to insights');
  });

  it('lets a transient absence retry instead of recording it as unavailable', async () => {
    const pub = await publicationOn(unifiedAccountId, 'instagram', 'sub-127');
    scriptProvider(() => json({}));

    await expect(HANDLERS.collect_metrics!(jobFor(pub, 1), testContext({ pool }))).rejects.toMatchObject({
      kind: 'transient',
    });
    expect(await gapRows(pub)).toEqual([]);
    expect(await metricRows(pub)).toEqual([]);
  });
});

d('a direct publication with no credential is recorded, not skipped', () => {
  it('records no_stored_credential for the window', async () => {
    const pub = await publicationOn(directAccountId, 'x', 'tweet-1');
    const log = scriptProvider(() => json({}));

    await HANDLERS.collect_metrics!(jobFor(pub, 24), testContext({ pool }));

    expect(log.urls).toEqual([]);
    const gaps = await gapRows(pub);
    expect(gaps).toHaveLength(1);
    expect(gaps[0]).toMatchObject({ window_hours: 24, reason_code: 'no_stored_credential', source: 'direct' });
  });

  it('still leaves no row at all for a publication that never had a post id', async () => {
    const item = await pool.query<{ id: string }>(
      `insert into content_items (product_id, account_id, platform, persona, format, category, body, status)
       values ('recipefix', $1, 'x', 'brand', 'text', 'announcement', 'body', 'approved') returning id`,
      [directAccountId],
    );
    const pub = await pool.query<{ id: string }>(
      `insert into publications (content_item_id, account_id, platform, publish_mode)
       values ($1, $2, 'x', 'direct') returning id`,
      [item.rows[0]!.id, directAccountId],
    );
    const ctx = testContext({ pool });

    await HANDLERS.collect_metrics!(jobFor(pub.rows[0]!.id, 24), ctx);

    expect(await metricRows(pub.rows[0]!.id)).toEqual([]);
    expect(await gapRows(pub.rows[0]!.id)).toEqual([]);
    expect(ctx.logs).toContain('metrics skipped: the publication has no platform post id');
  });
});

d('a snapshot is keyed by publication and window', () => {
  it('writes one row per window and ignores a repeat of the same window', async () => {
    const pub = await publicationOn(unifiedAccountId, 'instagram', 'sub-200');
    scriptProvider(() => json({ metrics: { impressionsCount: 500 } }));

    await HANDLERS.collect_metrics!(jobFor(pub, 24), testContext({ pool }));
    await HANDLERS.collect_metrics!(jobFor(pub, 24), testContext({ pool }));
    expect(await metricRows(pub)).toHaveLength(1);

    scriptProvider(() => json({ metrics: { impressionsCount: 900 } }));
    await HANDLERS.collect_metrics!(jobFor(pub, 72), testContext({ pool }));
    await HANDLERS.collect_metrics!(jobFor(pub, 168), testContext({ pool }));

    const rows = await metricRows(pub);
    expect(rows.map((r) => [r.window_hours, r.impressions])).toEqual([
      [24, 500],
      [72, 900],
      [168, 900],
    ]);
  });

  it('does not let a replayed job overwrite a snapshot that was already taken', async () => {
    const pub = await publicationOn(unifiedAccountId, 'instagram', 'sub-201');
    scriptProvider(() => json({ metrics: { impressionsCount: 500 } }));
    await HANDLERS.collect_metrics!(jobFor(pub, 24), testContext({ pool }));

    scriptProvider(() => json({ metrics: { impressionsCount: 99999 } }));
    await HANDLERS.collect_metrics!(jobFor(pub, 24), testContext({ pool }));

    expect((await metricRows(pub))[0]!.impressions).toBe(500);
  });

  it('removes the unavailable record once the window is later read', async () => {
    const pub = await publicationOn(unifiedAccountId, 'instagram', 'sub-202');
    delete process.env.BLOTATO_API_KEY;
    scriptProvider(() => json({}));
    await HANDLERS.collect_metrics!(jobFor(pub, 24), testContext({ pool }));
    expect(await gapRows(pub)).toHaveLength(1);

    process.env.BLOTATO_API_KEY = 'test-key';
    scriptProvider(() => json({ metrics: { impressionsCount: 700 } }));
    await HANDLERS.collect_metrics!(jobFor(pub, 24), testContext({ pool }));

    expect(await gapRows(pub)).toEqual([]);
    expect((await metricRows(pub))[0]!.impressions).toBe(700);
  });

  it('never records a window as unavailable when it has already been read', async () => {
    const pub = await publicationOn(unifiedAccountId, 'instagram', 'sub-203');
    scriptProvider(() => json({ metrics: { impressionsCount: 700 } }));
    await HANDLERS.collect_metrics!(jobFor(pub, 24), testContext({ pool }));

    delete process.env.BLOTATO_API_KEY;
    await HANDLERS.collect_metrics!(jobFor(pub, 24), testContext({ pool }));

    expect(await gapRows(pub)).toEqual([]);
  });

  it('refuses a second row for the same publication and window at the database', async () => {
    const pub = await publicationOn(unifiedAccountId, 'instagram', 'sub-204');
    await pool.query('insert into post_metrics (publication_id, window_hours) values ($1, 24)', [pub]);
    await expect(
      pool.query('insert into post_metrics (publication_id, window_hours) values ($1, 24)', [pub]),
    ).rejects.toThrow(/post_metrics_window_uniq/);
  });
});

d('a metric the provider did not return is null with a reason, never 0', () => {
  it('stores null and the reason for the absent ones, and keeps a returned zero', async () => {
    const pub = await publicationOn(unifiedAccountId, 'instagram', 'sub-300');
    scriptProvider(() => json({ metrics: { impressionsCount: 1200, likesCount: 0 } }));

    await HANDLERS.collect_metrics!(jobFor(pub, 24), testContext({ pool }));

    const row = (await metricRows(pub))[0]!;
    expect(row.impressions).toBe(1200);
    expect(row.likes).toBe(0);
    expect(row.saves).toBeNull();
    expect(row.metric_reasons.saves).toBe('not_returned_by_provider');
    expect(row.metric_reasons.likes).toBeUndefined();
  });
});

d('every window is scheduled up front', () => {
  it('enqueues 1h, 6h, 24h, 72h and 7d with one dedupe key each', async () => {
    const ctx = testContext({ pool });
    const publishedAt = new Date('2026-12-01T00:00:00.000Z');

    await enqueueMetricWindows(ctx, 'pub-1', publishedAt);

    expect(
      ctx.enqueued.map((e) => [e.kind, e.payload.windowHours, e.options?.dedupeKey, e.options?.runAfter?.toISOString()]),
    ).toEqual([
      ['collect_metrics', 1, 'metrics:pub-1:1h', '2026-12-01T01:00:00.000Z'],
      ['collect_metrics', 6, 'metrics:pub-1:6h', '2026-12-01T06:00:00.000Z'],
      ['collect_metrics', 24, 'metrics:pub-1:24h', '2026-12-02T00:00:00.000Z'],
      ['collect_metrics', 72, 'metrics:pub-1:72h', '2026-12-04T00:00:00.000Z'],
      ['collect_metrics', 168, 'metrics:pub-1:168h', '2026-12-08T00:00:00.000Z'],
    ]);
  });

  it('does not chain the next poll from inside the handler, so one failed read cannot cancel the rest', async () => {
    const pub = await publicationOn(unifiedAccountId, 'instagram', 'sub-399');
    scriptProvider(() => json({ metrics: { impressionsCount: 10 } }));
    const ctx = testContext({ pool });

    await HANDLERS.collect_metrics!(jobFor(pub, 1), ctx);

    expect(ctx.enqueued).toEqual([]);
  });

  it('is what reconcile uses when a unified submission settles as published', async () => {
    const item = await pool.query<{ id: string }>(
      `insert into content_items (product_id, account_id, platform, persona, format, category, body, status)
       values ('recipefix', $1, 'instagram', 'brand', 'text', 'announcement', 'body', 'approved') returning id`,
      [unifiedAccountId],
    );
    const pub = await pool.query<{ id: string }>(
      `insert into publications (content_item_id, account_id, platform, publish_mode, platform_post_id, raw_response)
       values ($1, $2, 'instagram', 'direct', 'sub-400', $3) returning id`,
      [item.rows[0]!.id, unifiedAccountId, JSON.stringify({ halyardDelivery: { mode: 'public' } })],
    );
    const publicationId = pub.rows[0]!.id;
    scriptProvider((url) => url.includes('/posts?') ? json({ items: [{ id: 'provider-published-400', platform: 'instagram', postTime: FIXTURE_PUBLISHED.toISOString(), account: { id: 'prov-1' }, state: { type: 'published', postUrl: 'https://instagram.com/p/actual400' } }] }) : json({ status: 'published', publicUrl: 'https://instagram.com/p/actual400' }));
    const ctx = testContext({ pool });

    await reconcileDeliveryHandler(
      { ...jobFor(publicationId), kind: 'reconcile_delivery', payload: { publicationId, pollNumber: 1 } } as Job,
      ctx,
    );

    const windows = ctx.enqueued
      .filter((e) => e.kind === 'collect_metrics')
      .map((e) => [e.payload.windowHours, e.options?.dedupeKey]);
    expect(windows).toEqual([
      [1, `metrics:${publicationId}:1h`],
      [6, `metrics:${publicationId}:6h`],
      [24, `metrics:${publicationId}:24h`],
      [72, `metrics:${publicationId}:72h`],
      [168, `metrics:${publicationId}:168h`],
    ]);

    // The capability write must satisfy the real check constraint (it used to
    // say 'real_publication', which the database refuses, and the catch hid it).
    const cap = await pool.query<{ method: string | null; publish: string | null }>(
      `select method, capabilities->'platforms'->'instagram'->>'publish' as publish
         from provider_capabilities where provider = 'blotato'`,
    );
    expect(cap.rows).toEqual([{ method: 'live_api', publish: 'yes' }]);
  });
});


d('source provenance repair and stale collection', () => {
  it('repairs an unknown legacy all-null row only from a measured source snapshot and preserves prior evidence', async () => {
    const pub = await publicationOn(unifiedAccountId, 'instagram', 'legacy-1');
    await pool.query(`insert into post_metrics(publication_id, window_hours, raw) values ($1,24,'{"legacy":"evidence"}')`, [pub]);
    scriptProvider(() => json({ metrics: { impressionsCount: '0', likesCount: '2' } }));
    await HANDLERS.collect_metrics!(jobFor(pub,24), testContext({ pool }));
    const { rows } = await pool.query('select impressions, metric_reasons, raw from post_metrics where publication_id=$1',[pub]);
    expect(rows[0].impressions).toBe(0); expect(rows[0].metric_reasons._observation).toBe('measured');
    expect(rows[0].raw._halyardPreviousObservation.raw).toEqual({ legacy: 'evidence' });
  });
  it('holds an unknown legacy row when the provider returns no source timestamp', async () => {
    const pub = await publicationOn(unifiedAccountId, 'instagram', 'legacy-2');
    await pool.query(`insert into post_metrics(publication_id, window_hours, impressions) values ($1,24,11)`, [pub]);
    scriptProvider(() => json({ metrics: { impressionsCount: '99' }, history: [] }));
    await HANDLERS.collect_metrics!(jobFor(pub,24), testContext({ pool }));
    expect((await metricRows(pub))[0]!.impressions).toBe(11);
  });
  it('keeps a stale snapshot explicitly outside comparable scoring', async () => {
    const pub = await publicationOn(unifiedAccountId, 'instagram', 'stale-1');
    scriptProvider(() => json({ metrics: { impressionsCount: '99' }, lastFetchedAt: '2026-12-04T00:00:00Z', history: [] }));
    await HANDLERS.collect_metrics!(jobFor(pub,24), testContext({ pool }));
    expect((await metricRows(pub))[0]!.metric_reasons._observation).toBe('stale');
  });
  it('preserves a source-verified publication time when delivery is reconciled again', async () => {
    const pub = await publicationOn(unifiedAccountId, 'instagram', 'duplicate-delivery');
    const log = scriptProvider(() => json({ status: 'published' }));
    const ctx = testContext({ pool });
    await reconcileDeliveryHandler(jobFor(pub),ctx);
    expect(log.urls).toEqual([]); expect(ctx.enqueued).toEqual([]);
    const { rows } = await pool.query('select published_at from publications where id=$1',[pub]);
    expect(rows[0].published_at.toISOString()).toBe(FIXTURE_PUBLISHED.toISOString());
  });
});


d('Numbers reads the real existing schema and source-bound snapshots', () => {
 it('shows measured-zero reach and an unavailable destination cohort from real SQL rows', async () => {
   const pub=await publicationOn(unifiedAccountId,'instagram','numbers-zero');
   scriptProvider(()=>json({metrics:{impressionsCount:'0',likesCount:'0'}}));
   await HANDLERS.collect_metrics!(jobFor(pub,24),testContext({pool}));
   const report=await getSocialObservationReport('recipefix',24);
   expect(report.cohorts[0]!.families.reach!.impressions!.value).toBe(0);
   expect(report.cohorts[0]!.families.activation!.activatedUsers!.coverage.unavailable).toBe(1);
   expect(report.publications[0]!.provenance.providerPublishedPostId).toBe('published-numbers-zero');
 });
 it('does not expose another brand’s rows',async()=>{
   await publicationOn(unifiedAccountId,'instagram','only-recipefix');
   const report=await getSocialObservationReport('foreign-brand',24);
   expect(report.publications).toEqual([]);expect(report.cohorts).toEqual([]);
 });
});


d('a legacy guessed unified publication age cannot become measured', () => {
 it.each([
   ['missing proof', null],
   ['foreign account', { providerAccountId: 'foreign-provider' }],
   ['foreign platform', { platform: 'tiktok' }],
   ['mismatched source time', { publishedAt: '2026-12-02T00:00:00Z' }],
 ])('retains the raw readback but holds %s age as unavailable',async (_label, mismatch) => {
   const actualPublication = new Date(Date.now() - 24 * 3_600_000);
   const pub=await publicationOn(unifiedAccountId,'instagram','unverified-age',actualPublication);
   const proof={id:'published-unverified-age',providerAccountId:'prov-1',platform:'instagram',publishedAt:actualPublication.toISOString()};
   await pool.query('update publications set raw_response=$2 where id=$1',[pub,mismatch===null?{}:{halyardPublishedPost:{...proof,...mismatch}}]);
   scriptProvider(url=>url.includes('/posts?')?json({items:[{id:'resolved-own-publication',platform:'instagram',postTime:actualPublication.toISOString(),account:{id:'prov-1'},state:{type:'published',postUrl:'https://instagram.com/p/actual123'}}]}):json({metrics:{impressionsCount:'11'},lastFetchedAt:new Date(actualPublication.getTime()+24*3_600_000).toISOString(),history:[]}));
   await HANDLERS.collect_metrics!(jobFor(pub,24),testContext({pool}));
   const {rows}=await pool.query('select impressions,metric_reasons,raw from post_metrics where publication_id=$1',[pub]);
   expect(rows[0].impressions).toBe(11);expect(rows[0].raw.metrics.impressionsCount).toBe('11');
   expect(rows[0].metric_reasons._observation).toBe('unavailable');
   expect(rows[0].metric_reasons._observation_reason).toBe('publication_time_not_source_verified');
   expect(rows[0].metric_reasons._publication_time_provenance).toBe('unverified');
 });
});
