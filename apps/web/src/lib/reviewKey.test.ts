import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type pg from 'pg';
import { createIsolatedPool, databaseAvailable } from '../../../../packages/db/src/__tests__/testDb.js';

let db: pg.Pool;
const visitor = vi.hoisted(() => ({ operator: false, jar: new Map<string, string>(), options: {} as Record<string, unknown> }));
vi.mock('./auth', () => ({ getOperator: async () => (visitor.operator ? { id: 'x' } : null), requireOperator: async () => { if (!visitor.operator) throw new Error('Not authenticated.'); } }));
vi.mock('./db', () => ({ query: async (sql: string, params: unknown[] = []) => (await db.query(sql, params)).rows }));
vi.mock('next/navigation', () => ({ redirect: (to: string) => { throw new Error(`to ${to}`); } }));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: (n: string) => (visitor.jar.has(n) ? { value: visitor.jar.get(n) } : undefined), set: (n: string, v: string, o: Record<string, unknown>) => { visitor.jar.set(n, v); visitor.options = o; } }) }));

import { saveKey, turnKeyOff } from '@/app/posts/keyActions';
import { getReviewer, keyProblem, keySetAt, MAX_WRONG_TRIES, requireReviewer, setKey, tryKey } from './reviewKey';

const form = (key: string, link = '') => { const f = new FormData(); f.set('key', key); f.set('link', link); return f; };
const makeLink = (code: string, days = 1) => db.query(`insert into review_key_setup values (encode(sha256($1::bytea), 'hex'), now() + make_interval(days => $2))`, [code, days]);

describe('choosing a key', () => {
  it('refuses short and obvious keys', () => {
    for (const bad of ['', 'abcde', 'aaaaaaaa', '123456', '987654', 'Password1', 'x'.repeat(201)]) expect(keyProblem(bad), bad).not.toBeNull();
    for (const good of ['tomato', 'green pan 7', '482913']) expect(keyProblem(good), good).toBeNull();
  });
});

describe.skipIf(!(await databaseAvailable()))('the access key of the review room', () => {
  beforeAll(async () => { db = await createIsolatedPool('review_key', 4); });
  afterAll(async () => { await db?.end(); });
  beforeEach(async () => { visitor.operator = false; visitor.jar.clear(); await db.query('delete from review_key_sessions; delete from review_key; delete from review_key_setup'); });

  it('opens nothing until a key is set, and only the operator can set or remove one', async () => {
    expect(await keySetAt()).toBeNull();
    expect(await tryKey('')).not.toBe('open');
    await expect(saveKey({}, form('green pan 7'))).rejects.toThrow('Not authenticated');
    await expect(turnKeyOff()).rejects.toThrow('Not authenticated');
    expect(await keySetAt()).toBeNull();
    visitor.operator = true;
    expect(await saveKey({}, form('short'))).toEqual({ problem: 'Use at least 6 characters.' });
    await expect(saveKey({}, form('green pan 7'))).rejects.toThrow('to /posts');
    expect(await keySetAt()).toBeInstanceOf(Date);
  });

  it('signs a device in with the right key, and someone with the key still cannot change it', async () => {
    await setKey('green pan 7');
    await expect(requireReviewer()).rejects.toThrow('Not signed in');
    expect(await tryKey('green pan 8')).toBe('wrong');
    expect(await getReviewer()).toBeNull();
    expect(await tryKey('green pan 7')).toBe('open');
    expect(await getReviewer()).toBe('key');
    expect(visitor.options).toMatchObject({ httpOnly: true, sameSite: 'lax' });
    await expect(saveKey({}, form('another key'))).rejects.toThrow('Not authenticated');
  });

  it('lets a setup link choose the key once, with no account, and signs that device in', async () => {
    await makeLink('code-1');
    expect((await saveKey({}, form('green pan 7', 'guess'))).problem).toMatch('already used');
    expect(await saveKey({}, form('short', 'code-1'))).toEqual({ problem: 'Use at least 6 characters.' });
    expect(await keySetAt()).toBeNull();
    await expect(saveKey({}, form('green pan 7', 'code-1'))).rejects.toThrow('to /posts');
    expect(await getReviewer()).toBe('key');
    expect((await saveKey({}, form('stolen key', 'code-1'))).problem).toMatch('already used');
    expect(await getReviewer()).toBe('key');
    expect(await tryKey('stolen key')).toBe('wrong');
  });

  it('refuses a link that has run out, and lets only one of two uses at once win', async () => {
    await makeLink('late', -1);
    expect((await saveKey({}, form('green pan 7', 'late'))).problem).toMatch('run out');
    await makeLink('twice');
    expect((await Promise.all([setKey('green pan 7', 'twice'), setKey('blue pan 9', 'twice')])).filter(Boolean)).toHaveLength(1);
  });

  it('stores neither the key nor the sign-in itself', async () => {
    await setKey('green pan 7');
    await tryKey('green pan 7');
    const { rows } = await db.query('select row_to_json(k)::text || (select json_agg(s)::text from review_key_sessions s) as all from review_key k');
    expect(rows[0].all).not.toContain('green pan');
    expect(rows[0].all).not.toContain([...visitor.jar.values()][0]);
  });

  it('signs every device out when the key changes, expires or is turned off', async () => {
    await setKey('green pan 7');
    await tryKey('green pan 7');
    await setKey('blue pan 9');
    expect(await getReviewer()).toBeNull();
    expect(await tryKey('green pan 7')).toBe('wrong');
    await tryKey('blue pan 9');
    expect(await getReviewer()).toBe('key');
    await db.query(`update review_key_sessions set expires_at = now() - interval '1 minute'`);
    expect(await getReviewer()).toBeNull();
  });

  it('pauses after too many wrong tries, even at once, and opens again the next day or with a new key', async () => {
    await setKey('green pan 7');
    const tries = await Promise.all(Array.from({ length: MAX_WRONG_TRIES + 10 }, () => tryKey('nope nope')));
    expect(tries.filter((t) => t === 'wrong')).toHaveLength(MAX_WRONG_TRIES);
    expect(await tryKey('green pan 7')).toBe('paused');
    await db.query(`update review_key set tries_on = tries_on - 1`);
    expect(await tryKey('green pan 7')).toBe('open');
    await db.query(`update review_key set wrong_tries = $1`, [MAX_WRONG_TRIES]);
    expect(await tryKey('green pan 7')).toBe('paused');
    await setKey('blue pan 9');
    expect(await tryKey('blue pan 9')).toBe('open');
  });

  it('does not count right keys against the limit', async () => {
    await setKey('green pan 7');
    for (let i = 0; i < 3; i++) await tryKey('green pan 7');
    expect((await db.query('select wrong_tries from review_key')).rows[0].wrong_tries).toBe(0);
  });
});
