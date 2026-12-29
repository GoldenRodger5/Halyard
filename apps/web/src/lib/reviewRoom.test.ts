import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type pg from 'pg';
import { createIsolatedPool, databaseAvailable } from '../../../../packages/db/src/__tests__/testDb.js';
import { writeForecasts } from '../../../worker/src/handlers/publishingForecast';
import type { RoomData } from '@/app/posts/types';

let db: pg.Pool;
const signedIn = vi.hoisted(() => ({ is: true }));
vi.mock('@/lib/reviewKey', () => ({ requireReviewer: async () => { if (!signedIn.is) throw new Error('UNAUTHENTICATED'); } }));
vi.mock('@/lib/db', () => ({ query: async (sql: string, params: unknown[] = []) => (await db.query(sql, params)).rows }));
vi.mock('./db', () => ({ query: async (sql: string, params: unknown[] = []) => (await db.query(sql, params)).rows }));

import { readRoom } from './reviewRoom';
import { savePinned, saveVerdict } from '@/app/posts/actions';

const ACCOUNT = 'blotato:1';
async function post(key: string, hoursFromNow: number, o: { status?: string; category?: string; views?: [hoursAfter: number, views: number][]; resolution?: string; caption?: string } = {}): Promise<string> {
  const status = o.status ?? (hoursFromNow < 0 ? 'published' : 'waiting'), live = status === 'published';
  const { rows } = await db.query<{ id: string }>(
    `insert into publishing_placements (placement_key, brand, account_id, platform, caption, caption_sha256, category, planned_at, provider, provider_post_id, published_at, status, resolution, pin_comment)
     values ($1, 'one', $2, 'tiktok', $3, 'x', $4, now() + make_interval(hours => $5), 'blotato', case when $6 then $1 end, case when $6 then now() + make_interval(hours => $5) end, $7, $8, 'Try it') returning id`,
    [key, ACCOUNT, o.caption ?? key, o.category ?? 'tip', hoursFromNow, live, status, o.resolution ?? null]);
  const id = rows[0]!.id;
  for (const [after, views] of o.views ?? []) await db.query(`insert into publishing_metrics (placement_id, measured_at, views) select id, published_at + make_interval(hours => $2), $3 from publishing_placements where id = $1`, [id, after, views]);
  return id;
}
const room = async () => (await readRoom()) as RoomData;
const find = async (id: string) => (await room()).posts.find((p) => p.id === id)!;

describe.skipIf(!(await databaseAvailable()))('the post review room', () => {
  beforeAll(async () => {
    db = await createIsolatedPool('review_room', 3);
    await db.query(`insert into publishing_accounts (id, provider, provider_account_id, brand, platform, handle) values ($1, 'blotato', '1', 'one', 'tiktok', 'one')`, [ACCOUNT]);
  });
  afterAll(async () => { await db?.end(); });

  it('guesses from earlier posts, and leaves the guess alone once the post is out', async () => {
    for (const [i, v] of [100, 110, 120, 130].entries()) await post(`old${i}`, -200 + i * 24, { views: [[5, 9], [24, v], [90, v * 3]] });
    const id = await post('next', 24);
    expect(await writeForecasts(db)).toBe(1);
    const guess = (await find(id)).forecast!;
    expect(guess).toMatchObject({ reason: null, basis: { by: 'like', like: [100, 110, 120, 130], jump: null }, after: false });
    expect(guess.likely).toBeGreaterThanOrEqual(105);
    expect(guess.likely).toBeLessThanOrEqual(130);
    expect(await writeForecasts(db)).toBe(0);

    await db.query(`update publishing_placements set status = 'published', provider_post_id = 'n', published_at = now() - interval '30 hours' where id = $1`, [id]);
    await db.query(`insert into publishing_metrics (placement_id, measured_at, views) values ($1, now() - interval '2 hours', 5000)`, [id]);
    await writeForecasts(db);
    expect(await find(id)).toMatchObject({ views: 5000, firstDay: 5000, forecast: { low: guess.low, high: guess.high, after: false } });
  });

  it('never writes over a considered guess, and shows its reason', async () => {
    const id = await post('considered', 26);
    await db.query(`insert into publishing_forecasts (placement_id, likely, low, high, method, reason) values ($1, 300, 200, 420, 'judged', 'A question everyone has asked.')`, [id]);
    await writeForecasts(db);
    expect((await find(id)).forecast).toMatchObject({ likely: 300, low: 200, high: 420, reason: 'A question everyone has asked.' });
    await db.query('delete from publishing_placements where id = $1', [id]);
  });

  it('judges a post by its first day, and shows its latest count', async () => {
    const p = (await room()).posts.find((x) => x.caption === 'old0')!;
    expect(p).toMatchObject({ firstDay: 100, views: 300, forecast: null });
  });

  it('shows a public Instagram count as at least, and never as a first day', async () => {
    const id = await post('ig', -30, { views: [[24, 44]] });
    await db.query(`update publishing_placements set platform = 'instagram' where id = $1`, [id]);
    expect(await find(id)).toMatchObject({ views: 44, atLeast: true, firstDay: null });
    await db.query(`insert into publishing_metrics (placement_id, measured_at, views, reach) values ($1, now(), 132, 90)`, [id]);
    expect(await find(id)).toMatchObject({ views: 132, atLeast: false, firstDay: 132 });
    await db.query('delete from publishing_placements where id = $1', [id]);
  });

  it('marks a guess worked out afterwards, and uses only what came before', async () => {
    const id = await post('unguessed', -48, { views: [[24, 1]] });
    const f = (await find(id)).forecast!;
    expect(f.after).toBe(true);
    expect(f.basis.like).not.toContain(5000);
    expect(f.high).toBeLessThan(5000);
  });

  it('leaves out cancelled posts and failures that were dealt with', async () => {
    const gone = [await post('c', 5, { status: 'cancelled' }), await post('f', -5, { status: 'failed', resolution: 'recovered' })];
    const open = await post('f2', -5, { status: 'failed' });
    const ids = (await room()).posts.map((p) => p.id);
    for (const id of gone) expect(ids).not.toContain(id);
    expect(ids).toContain(open);
  });

  it('shows no verdict until a person gives one, then keeps it with its note', async () => {
    const id = await post('judge', 30);
    expect((await find(id)).verdict).toBe('');
    await saveVerdict([id], 'change', ' Shorter hook ');
    expect(await find(id)).toMatchObject({ verdict: 'change', note: 'Shorter hook' });
    await saveVerdict([id], 'good', 'ignored');
    expect(await find(id)).toMatchObject({ verdict: 'good', note: '' });
  });

  it('pins and unpins', async () => {
    const id = await post('pin', -60);
    await savePinned(id, true);
    expect((await find(id)).pinned).toBe(true);
    await savePinned(id, false);
    expect((await find(id)).pinned).toBe(false);
  });

  it('refuses strangers, odd ids and posts it does not know', async () => {
    const id = await post('guard', 40);
    signedIn.is = false;
    await expect(saveVerdict([id], 'change', '')).rejects.toThrow('UNAUTHENTICATED');
    await expect(savePinned(id, true)).rejects.toThrow('UNAUTHENTICATED');
    signedIn.is = true;
    expect((await find(id)).verdict).toBe('');
    await expect(saveVerdict(["x' or true"], 'good', '')).rejects.toThrow('Unknown post');
    await expect(saveVerdict(['00000000-0000-0000-0000-000000000000'], 'good', '')).rejects.toThrow('no longer');
    await expect(saveVerdict([id], 'toString' as 'good', '')).rejects.toThrow('Unknown verdict');
  });

  it('says which coming posts a search phrase could fit, and keeps the pattern on the server', async () => {
    const yes = await post('fit', 50, { caption: 'How much is half of a cup' }), has = await post('has', 51, { caption: 'half of 3/4 cup, answered' });
    await db.query(`insert into publishing_hints (id, brand, kind, body, found_on) values ('w1', 'one', 'word', $1, current_date), ('old', 'one', 'trend', '{"use":"x"}', current_date)`, [{ phrase: 'half of 3/4 cup', fits: 'half of' }]);
    await db.query(`update publishing_hints set until = current_date - 1 where id = 'old'`);
    const { hints } = await room();
    expect(hints).toHaveLength(1);
    expect(hints[0]).toMatchObject({ used: 1, fitIds: [yes] });
    expect(hints[0]!.fitIds).not.toContain(has);
    expect(hints[0]!.body.fits).toBeUndefined();
  });

  it('says so when the tables are not there yet', async () => {
    await db.query('alter table publishing_hints rename to hidden_hints');
    expect(await readRoom()).toEqual({ missing: true });
    await db.query('alter table hidden_hints rename to publishing_hints');
  });
});
