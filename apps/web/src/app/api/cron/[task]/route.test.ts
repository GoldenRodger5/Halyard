/**
 * The Vercel token-refresh cron honours HALYARD_TOKEN_REFRESH=off.
 *
 * `vercel.json` calls `/api/cron/refresh_tokens` every day with the WEB
 * process's environment, which is not the Railway worker's. The route delegates
 * to `refreshDueTokens`, which stops on the switch before it reads an account;
 * this pins that the route still goes through it. The ON case is the other half:
 * without it, "no account query happened" would also be true of a route that
 * had simply stopped working.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from './route';

const db = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock('@/lib/db', () => ({ query: db.query }));

const call = (task: string, secret = 'cron-secret') =>
  GET(
    new NextRequest(`http://localhost/api/cron/${task}`, {
      headers: secret ? { authorization: `Bearer ${secret}` } : {},
    }),
    { params: Promise.resolve({ task }) },
  );

const sqlSeen = (): string[] => db.query.mock.calls.map((c) => String(c[0]));

beforeEach(() => {
  db.query.mockReset();
  db.query.mockResolvedValue([]);
  vi.stubEnv('CRON_SECRET', 'cron-secret');
  vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('no provider call expected'); }));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('/api/cron/refresh_tokens', () => {
  it('refuses a caller without the cron secret and touches nothing', async () => {
    const res = await call('refresh_tokens', '');
    expect(res.status).toBe(401);
    expect(db.query).not.toHaveBeenCalled();
  });

  it.each(['off', 'OFF', ' off '])(
    'HALYARD_TOKEN_REFRESH=%j: reads no account and makes no provider call',
    async (value) => {
      vi.stubEnv('HALYARD_TOKEN_REFRESH', value);
      const res = await call('refresh_tokens');
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ refreshed: 0, failed: 0 });
      expect(sqlSeen().filter((sql) => /social_accounts/.test(sql))).toEqual([]);
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it('unset (the default): does read the accounts, so the OFF case above is not vacuous', async () => {
    vi.stubEnv('HALYARD_TOKEN_REFRESH', '');
    const res = await call('refresh_tokens');
    expect(res.status).toBe(200);
    expect(sqlSeen().filter((sql) => /from social_accounts/.test(sql))).toHaveLength(1);
  });
});
