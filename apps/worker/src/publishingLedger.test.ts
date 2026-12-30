/**
 * The publishing ledger end to end: real handlers, real Postgres, and a provider that behaves like
 * Blotato, including the ways it goes wrong. Every account, caption and address here is invented.
 */
import type pg from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { publishing as P } from '@halyard/core';
import { createIsolatedPool, databaseAvailable } from '../../../packages/db/src/__tests__/testDb.js';
import { readMedia, type MediaReading } from './handlers/publishingMedia.js';
import { submitPublishingHandler } from './handlers/publishingSubmit.js';
import { syncPublishingHandler } from './handlers/publishingSync.js';
import type { Job } from './poller.js';
import { testContext, type TestContext } from './testContext.js';

const available = await databaseAvailable();
const d = available ? describe : describe.skip;
const { MINUTE, HOUR, DAY, iso, ms } = P;
const LIMIT_ERROR = 'You can publish to 3 different TikTok accounts per 24 hours on your plan';

class FakeProvider implements P.PublishingProvider {
  readonly id = 'blotato';
  accounts: P.ProviderAccount[] = [];
  posts: P.ProviderPost[] = [];
  complete = true;
  sends = 0;
  /** What the next send does. `lost_answer` makes the post and then loses the reply; `no_answer` makes nothing. */
  next: 'ok' | 'lost_answer' | 'no_answer' | 'refuse' | 'crash' = 'ok';
  private n = 0;
  account(id: string, platform: string): void { this.accounts.push({ providerAccountId: id, platform, handle: `acme${id}`, connected: true, note: null }); }
  add(o: Partial<P.ProviderPost> & Pick<P.ProviderPost, 'providerAccountId' | 'at'>): P.ProviderPost {
    this.n += 1;
    const x: P.ProviderPost = { kind: 'schedule', id: `r${this.n}`, platform: this.accounts.find((a) => a.providerAccountId === o.providerAccountId)!.platform, caption: `An invented caption about thing ${this.n}`, title: null,
      mediaUrls: [`https://media.test/${this.n}.mp4`], settings: SETTINGS, url: null, error: null, external: false, metrics: null, ...o };
    this.posts.push(x);
    return x;
  }
  /** The slot comes up: the schedule disappears and an outcome with another id takes its place. */
  goesOut(s: P.ProviderPost, error: string | null = null): P.ProviderPost {
    this.posts = this.posts.filter((x) => x.id !== s.id);
    return this.add({ ...s, id: `o${this.n}`, kind: error ? 'failed' : 'published', at: s.at, error, url: error ? null : `https://www.tiktok.com/@acme${s.providerAccountId}/video/70000000000000000${10 + this.n}`, settings: null });
  }
  async read(): Promise<P.ProviderSnapshot> { return { takenAt: new Date().toISOString(), complete: this.complete, accounts: [...this.accounts], posts: [...this.posts], subscription: { active: true, plan: 'starter' } }; }
  async schedule(i: P.SubmitInput): Promise<P.SubmitResult> {
    this.sends += 1;
    if (this.next === 'refuse') return { outcome: 'refused', error: 'Internal server error' };
    if (this.next !== 'no_answer') this.add({ providerAccountId: i.providerAccountId, at: i.at, caption: i.caption, mediaUrls: i.mediaUrls, settings: i.settings });
    if (this.next === 'crash') throw new Error('worker killed');
    return this.next === 'ok' ? { outcome: 'accepted', submissionId: `q${this.sends}` } : { outcome: 'ambiguous', error: 'timeout' };
  }
}
const SETTINGS = { privacyLevel: 'PUBLIC_TO_EVERYONE', disabledComments: false, disabledDuet: false, disabledStitch: false, isBrandedContent: false, isYourBrand: false, isAiGenerated: true };
const media = async (url: string, probe: boolean): Promise<MediaReading> => ({ url, reachable: true, error: null, bytes: 1e6, mediaType: 'video/mp4', width: 1080, height: 1920, durationS: 20, videoCodec: 'h264', hasAudio: true, fingerprint: `md5:${url}`, probed: probe });

let pool: pg.Pool;
let world: FakeProvider;
let ctx: TestContext;
let seen: P.PublicCheck;
let page: P.PublicList | null;
const publicList = async () => page;
let asked: string[] = [];
const counts = async (x: { postId: string }): Promise<P.PublicCounts | null> => { asked.push(x.postId); return { views: 41, likes: null, comments: null, shares: null }; };
beforeAll(async () => { if (available) pool = await createIsolatedPool('publishingledger', 8); }, 180_000);
afterAll(async () => { if (available) await pool.end(); });
beforeEach(async () => {
  if (!available) return;
  await pool.query('truncate publishing_placements, publishing_accounts, publishing_media, publishing_sync_runs, publishing_issues, publishing_metrics, publishing_attempts, publishing_events cascade');
  world = new FakeProvider();
  for (const a of ['1', '2', '3', '4']) world.account(a, 'tiktok');
  seen = 'inconclusive';
  page = { posts: [], from: null };
  await mode('observe');
});

const mode = (m: P.PublishingMode) => pool.query('update publishing_control set mode = $1', [m]);
/** One pass; returns the sends it asked for. */
async function sync(): Promise<Array<Record<string, unknown>>> {
  ctx = testContext({ pool });
  await syncPublishingHandler({} as Job, ctx, { provider: world, media, publicCheck: async () => ({ result: seen, postId: '7' }), publicList, counts });
  return ctx.enqueued.map((e) => e.payload);
}
const submit = (payload: Record<string, unknown>) => submitPublishingHandler({ payload } as unknown as Job, testContext({ pool }), { provider: world, publicList });
const rows = async () => (await pool.query('select * from publishing_placements order by planned_at, created_at')).rows;
const issues = async (kind?: string) => (await pool.query('select kind, placement_id from publishing_open_issues where $1::text is null or kind = $1', [kind ?? null])).rows;
/** Let time pass by moving everything that has happened, or is planned, into the past. */
async function wait(minutes: number): Promise<void> {
  const by = `interval '${minutes} minutes'`;
  await pool.query(`update publishing_placements set planned_at = planned_at - ${by}, scheduled_at = scheduled_at - ${by}, published_at = published_at - ${by}, missing_since = missing_since - ${by}`);
  await pool.query(`update publishing_attempts set created_at = created_at - ${by}, scheduled_for = scheduled_for - ${by}`);
  await pool.query(`update publishing_sync_runs set started_at = started_at - ${by}, finished_at = finished_at - ${by}`);
  await pool.query(`update publishing_media set checked_at = checked_at - ${by}`);
  world.posts = world.posts.map((p) => ({ ...p, at: iso(ms(p.at) - minutes * MINUTE) }));
}
const owned = () => pool.query(`update publishing_accounts set brand = 'acme', expect_every_days = 0`);
const from = (t: number) => iso(Date.now() + t);

/** One failed post on account 1, known to the ledger, everything branded. */
async function oneFailure(error = 'Internal server error'): Promise<string> {
  world.posts = [];
  const s = world.add({ providerAccountId: '1', at: from(-5 * MINUTE) });
  await sync(); await owned();
  world.goesOut(s, error);
  await sync();
  const [p] = await rows();
  expect(p).toMatchObject({ status: 'failed', brand: 'acme', provider_schedule_id: s.id });
  return p.id;
}

d('publishing ledger', () => {
  it('follows a post from the queue to its public page, once', async () => {
    const s = world.add({ providerAccountId: '1', at: from(2 * MINUTE) });
    await sync(); await owned(); await sync();
    expect((await rows())[0]).toMatchObject({ status: 'scheduled', validation: 'warning', brand: 'acme', media_fingerprint: `md5:${s.mediaUrls[0]}` });
    await wait(6);
    await sync();
    expect((await rows())[0].status).toBe('scheduled'); // still listed: late, not gone
    world.goesOut(world.posts[0]!);
    seen = 'visible';
    await sync(); await sync();
    const all = await rows();
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ status: 'verified', verification: 'public_confirmed', platform_post_id: '7' });
    expect((await pool.query(`select count(*)::int n from publishing_events where kind = 'published'`)).rows[0].n).toBe(1);
  });

  it('the database itself refuses "published" without a receipt', async () => {
    world.add({ providerAccountId: '1', at: from(HOUR) });
    await sync();
    await expect(pool.query(`update publishing_placements set status = 'published'`)).rejects.toThrow(/publishing_published_needs_receipt/);
  });

  it('observing: reports and suggests, sends nothing, even if a job is made by hand', async () => {
    const id = await oneFailure();
    expect((await sync())).toEqual([]);
    expect((await rows())[0].next_action).toMatch(/^Suggested repost/);
    expect(await issues('post_failed')).toHaveLength(1);
    await submit({ placementId: id, reason: 'recovery', at: from(HOUR) });
    expect(world.sends).toBe(0);
  });

  it('recovers a temporary failure exactly once, and closes the issue by itself', async () => {
    const id = await oneFailure();
    await mode('recover');
    const [send] = await sync();
    expect(send).toMatchObject({ placementId: id, reason: 'recovery' });
    await Promise.all([submit(send!), submit(send!), submit(send!)]);
    expect(world.sends).toBe(1);
    expect(await sync()).toEqual([]);
    expect((await rows())).toHaveLength(1);
    expect((await rows())[0]).toMatchObject({ status: 'scheduled', retry_count: 1 });
    world.goesOut(world.posts.find((x) => x.kind === 'schedule')!);
    await sync();
    expect((await rows())[0]).toMatchObject({ id, status: 'published', resolution: 'recovered' });
    expect(await issues('post_failed')).toEqual([]);
  });

  it.each(['lost_answer', 'crash'] as const)('%s: the post is found, never sent twice', async (how) => {
    await oneFailure();
    await mode('recover');
    const [send] = await sync();
    world.next = how;
    await submit(send!).catch(() => undefined);
    world.next = 'ok';
    await submit(send!);
    for (const s of await sync()) await submit(s);
    await wait(30);
    for (const s of await sync()) await submit(s);
    expect(world.sends).toBe(1);
    expect((await rows())).toHaveLength(1);
    expect((await pool.query('select state from publishing_attempts')).rows).toEqual([{ state: 'found' }]);
  });

  it('no answer and nothing made: tries again only after two clean looks, and not for ever', async () => {
    await oneFailure();
    await mode('recover');
    world.next = 'no_answer';
    let [send] = await sync();
    await submit(send!);
    expect(await sync()).toEqual([]);
    for (let i = 0; i < 12; i += 1) {
      await wait(20);
      [send] = await sync();
      if (send) await submit(send);
    }
    expect(world.sends).toBe(3);
    expect((await rows())[0]).toMatchObject({ status: 'failed', retry_count: 3 });
    expect((await rows())[0].next_action).toMatch(/without success/);
  });

  it('a partial reading never rules a send out', async () => {
    await oneFailure();
    await mode('recover');
    const [send] = await sync();
    world.next = 'no_answer';
    await submit(send!);
    await wait(30);
    world.complete = false;
    expect(await sync()).toEqual([]);
    expect((await pool.query('select state from publishing_attempts')).rows).toEqual([{ state: 'ambiguous' }]);
  });

  it('a post already put up by hand is recognised, not repeated', async () => {
    const id = await oneFailure();
    const words = (await rows())[0].caption;
    world.add({ kind: 'published', providerAccountId: '1', at: from(-MINUTE), caption: words, external: true, url: 'https://e.test/1' });
    await mode('recover');
    expect(await sync()).toEqual([]);
    expect((await rows()).find((r) => r.id === id)).toMatchObject({ resolution: 'already_published' });
    expect(await issues('post_failed')).toEqual([]);
  });

  it('a "failed" post found on the public page is not sent, even if it appears at the last second', async () => {
    const id = await oneFailure();
    const up: P.PublicList = { posts: [{ postId: 'ABC', url: 'https://www.instagram.com/reel/ABC/', caption: (await rows())[0].caption, at: from(-MINUTE) }], from: null };
    await mode('recover');
    const [send] = await sync();
    page = up;
    await submit(send!);
    expect(world.sends).toBe(0);
    expect(await sync()).toEqual([]);
    expect((await rows()).find((r) => r.id === id).resolution).toBe('already_published');
    // The provider imports it later under its own id: still one post.
    world.add({ kind: 'published', id: 'imported', providerAccountId: '1', at: from(-MINUTE), caption: up.posts[0]!.caption, url: 'https://www.instagram.com/p/ABC/', external: true });
    await sync();
    expect(await rows()).toHaveLength(2);
    expect((await rows()).some((r) => r.provider_post_id === 'imported')).toBe(true);
  });

  it('asks a person when the account cannot be looked at', async () => {
    await oneFailure();
    page = null;
    await mode('recover');
    expect(await sync()).toEqual([]);
    expect((await rows())[0].next_action).toMatch(/^Look at the account first/);
  });

  it('a TikTok limit failure waits for a window that really fits', async () => {
    await oneFailure(LIMIT_ERROR);
    for (const a of ['2', '3', '4']) world.add({ providerAccountId: a, at: from(-30 * MINUTE), kind: 'published', url: 'https://e.test/x' });
    await sync(); await owned();
    await mode('recover');
    const [send] = await sync();
    expect(ms(String(send!.at)) - Date.now()).toBeGreaterThan(23 * HOUR);
    await submit(send!);
    await sync();
    expect(await issues('limit_ahead')).toEqual([]);
  });

  it('an expired login keeps the post until the account works again', async () => {
    await oneFailure('Your Instagram connection has expired. Please reconnect your account');
    await mode('recover');
    expect(await sync()).toEqual([]);
    expect(await issues('account_connection')).toHaveLength(1);
    world.add({ kind: 'published', providerAccountId: '1', at: from(-MINUTE), url: 'https://e.test/2' });
    expect(await sync()).toHaveLength(1);
    expect(await issues('account_connection')).toEqual([]);
  });

  it('adds waiting posts only in manage mode, and never the same one twice', async () => {
    world.add({ providerAccountId: '1', at: from(DAY) });
    await sync(); await owned();
    const item = { key: 'plan:1', accountId: '2', caption: 'A waiting caption about something', mediaUrls: ['https://media.test/w.mp4'], settings: SETTINGS, plannedAt: from(3 * HOUR) };
    for (let i = 0; i < 2; i += 1) await pool.query('select publishing_enqueue($1)', [JSON.stringify([item])]);
    await mode('recover');
    await sync(); expect(await sync()).toEqual([]);
    await mode('manage');
    const [send] = await sync();
    await submit(send!); await submit(send!);
    expect(await sync()).toEqual([]);
    expect(world.sends).toBe(1);
    expect((await rows()).map((r) => [r.placement_key === 'plan:1', r.status])).toEqual([[true, 'scheduled'], [false, 'scheduled']]);
  });

  it('will not act on an old picture of the queue', async () => {
    await oneFailure();
    await mode('recover');
    const [send] = await sync();
    await wait(60);
    await submit({ ...send!, at: from(HOUR) });
    expect(world.sends).toBe(0);
  });

  it('two passes at once agree, and an unreadable queue changes nothing', async () => {
    for (let i = 1; i < 6; i += 1) world.add({ providerAccountId: '1', at: from(i * HOUR) });
    await Promise.all([sync(), sync(), sync()]);
    expect(await rows()).toHaveLength(5);
    world.posts = []; world.complete = false;
    await sync(); await wait(30); await sync();
    expect((await rows()).every((r) => r.status === 'scheduled')).toBe(true);
    world.complete = true;
    await sync(); await wait(15); await sync();
    expect((await rows()).filter((r) => r.status === 'cancelled').length).toBeGreaterThan(0);
  });

  it('takes notes from the review page, and new words undo a "needs changes"', async () => {
    const s = world.add({ providerAccountId: '1', at: from(DAY) });
    await sync(); await owned();
    await pool.query('select publishing_annotate($1)', [JSON.stringify([{ providerId: s.id, category: 'episode', pinComment: 'Pin me', approval: 'needs_changes', approvalNote: 'Too long' }])]);
    await sync();
    expect((await pool.query('select * from publishing_review')).rows[0]).toMatchObject({ category: 'episode', pin_comment: 'Pin me', approval: 'needs_changes', validation: 'failed', status: 'scheduled' });
    s.caption = 'Better words about the same thing';
    await sync();
    expect((await rows())[0].approval).toBe('pending');
  });

  it('keeps numbers it was given and marks what it was not', async () => {
    const metrics = { measuredAt: from(0), views: 12, likes: 0, comments: null, shares: null, saves: null, reach: null, impressions: null, watchSeconds: null };
    world.add({ kind: 'published', providerAccountId: '1', at: from(-HOUR), url: 'https://e.test/3', metrics });
    world.add({ kind: 'published', providerAccountId: '2', at: from(-HOUR), url: 'https://e.test/4', metrics: 'empty' });
    await sync(); await sync();
    expect((await pool.query('select views::int, likes::int, comments from publishing_metrics')).rows).toEqual([{ views: 12, likes: 0, comments: null }]);
    expect((await rows()).map((r) => r.analytics).sort()).toEqual(['collected', 'unavailable']);
  });
  it('reads a YouTube count from the page, once the video is seen there, and not again right away', async () => {
    world.account('9', 'youtube');
    world.add({ providerAccountId: '9', kind: 'published', at: iso(Date.now() - HOUR), url: 'https://www.youtube.com/watch?v=abcdefghijk', metrics: null });
    asked = [];
    await sync();
    expect(asked).toEqual([]);
    seen = 'visible';
    await sync();
    await sync();
    expect(asked).toEqual(['7']);
    expect((await pool.query('select views::int, likes from publishing_metrics')).rows).toEqual([{ views: 41, likes: null }]);
  });
  it('preserves both differently defined Instagram observations with explicit source evidence', async () => {
    world.account('9', 'instagram');
    const x = world.add({ providerAccountId: '9', kind: 'published', at: iso(Date.now() - HOUR), url: 'https://www.instagram.com/reel/AbCdEf/', metrics: null });
    seen = 'visible';
    await sync();
    const read = async () => (await pool.query('select views::int, reach::int from publishing_metrics')).rows;
    expect(await read()).toEqual([{ views: 41, reach: null }]);
    x.metrics = { measuredAt: iso(Date.now()), views: 132, likes: 0, comments: 0, shares: 0, saves: 0, reach: 106, impressions: null, watchSeconds: 5 };
    await sync();
    asked = [];
    await sync();
    expect(await read()).toEqual(expect.arrayContaining([{ views: 41, reach: null }, { views: 132, reach: 106 }]));
    expect(await read()).toHaveLength(2);
    const evidence = (await pool.query(`select detail->>'source' as source from publishing_events where kind='metric_snapshot' and detail->>'state'='measured'`)).rows;
    expect(evidence).toEqual(expect.arrayContaining([{ source: 'public_page' }, { source: 'provider' }]));
    expect(asked).toEqual([]);
  });
});

describe('reading a file', () => {
  const bytes = Buffer.alloc(300_000, 7);
  const store = (over: { status?: number; ranges?: boolean } = {}) => (async (_u: string, i?: RequestInit) => {
    if (over.status) return new Response(null, { status: over.status });
    if (i?.method === 'HEAD') return new Response(null, { headers: { 'content-length': String(bytes.length), etag: `"${Math.random()}-2"` } });
    const m = /bytes=(\d+)-(\d+)/.exec(new Headers(i?.headers).get('range') ?? '')!;
    return over.ranges === false ? new Response(bytes) : new Response(bytes.subarray(Number(m[1]), Number(m[2]) + 1), { status: 206 });
  }) as unknown as typeof fetch;
  it('gives copies of one film one fingerprint, and none when it cannot tell', async () => {
    const a = await readMedia('https://a.test/1.mp4', { probe: false, fetchImpl: store() });
    const b = await readMedia('https://b.test/2.mp4', { probe: false, fetchImpl: store() });
    expect(a.fingerprint).toMatch(/^edge:/);
    expect(a.fingerprint).toBe(b.fingerprint);
    expect((await readMedia('https://a.test/1.mp4', { probe: false, fetchImpl: store({ ranges: false }) })).fingerprint).toBeNull();
  });
  it('calls a file gone only on a 4xx', async () => {
    expect((await readMedia('https://a.test/1', { probe: true, fetchImpl: store({ status: 404 }) })).reachable).toBe(false);
    expect((await readMedia('https://a.test/1', { probe: true, fetchImpl: store({ status: 503 }) })).reachable).toBeNull();
  });
});
