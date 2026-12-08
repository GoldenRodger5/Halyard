/**
 * The mid-publish token refresh honours HALYARD_TOKEN_REFRESH=off.
 *
 * `refreshDueTokens` (the scheduled refresh) has always stopped on it; the
 * retry inside `publishHandler` did not, so a machine that does not own the
 * tokens could still rotate one the moment a publish saw a 401. No database
 * here: the refresh decision happens before the pool is touched, and a pool that
 * throws proves it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const core = vi.hoisted(() => ({
  refresh: vi.fn(),
}));

vi.mock('@halyard/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@halyard/core')>();
  return {
    ...actual,
    getAdapter: () => ({ refresh: core.refresh }),
    resolvePlatformClient: () => ({ clientId: 'id', clientSecret: 'secret', tried: ['X'] }),
    openToken: () => 'refresh-token',
    sealToken: (value: string) => `sealed:${value}`,
  };
});

import { refreshAccountToken } from './handlers/publish.js';

const previous = process.env.HALYARD_TOKEN_REFRESH;

function fixtures() {
  const query = vi.fn(async () => ({ rows: [], rowCount: 1 }));
  const log = vi.fn();
  const ctx = { pool: { query }, log } as never;
  const accountRow = { id: 'acct-1', platform: 'x', refresh_token_enc: 'enc' } as never;
  const account = { tokens: { accessToken: 'old-access', refreshToken: 'refresh-token' } } as never;
  return { query, log, ctx, accountRow, account };
}

beforeEach(() => {
  core.refresh.mockReset();
  core.refresh.mockResolvedValue({ accessToken: 'new-access', refreshToken: 'new-refresh', expiresAt: null });
});

afterEach(() => {
  if (previous === undefined) delete process.env.HALYARD_TOKEN_REFRESH;
  else process.env.HALYARD_TOKEN_REFRESH = previous;
});

describe('mid-publish token refresh', () => {
  it.each(['off', 'OFF', ' off '])('does not refresh, read or write anything when HALYARD_TOKEN_REFRESH=%j', async (value) => {
    process.env.HALYARD_TOKEN_REFRESH = value;
    const f = fixtures();
    const result = await refreshAccountToken(f.ctx, f.accountRow, f.account);
    expect(result).toBeNull();
    expect(core.refresh).not.toHaveBeenCalled();
    expect(f.query).not.toHaveBeenCalled();
    expect(f.log).toHaveBeenCalledWith(expect.stringMatching(/token refresh is off/), expect.anything());
  });

  it('refreshes and stores the new token when refresh is on (unchanged behaviour)', async () => {
    delete process.env.HALYARD_TOKEN_REFRESH;
    const f = fixtures();
    const result = await refreshAccountToken(f.ctx, f.accountRow, f.account);
    expect(core.refresh).toHaveBeenCalledTimes(1);
    expect(f.query).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ tokens: { accessToken: 'new-access' } });
  });

  it('treats any value other than off as on', async () => {
    process.env.HALYARD_TOKEN_REFRESH = 'on';
    const f = fixtures();
    await refreshAccountToken(f.ctx, f.accountRow, f.account);
    expect(core.refresh).toHaveBeenCalledTimes(1);
  });
});
