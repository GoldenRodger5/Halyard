import { afterEach, describe, expect, it, vi } from 'vitest';
import { publishHandler } from './handlers/publish.js';
import type { Job } from './poller.js';
import type {Pool} from 'pg';
import {testContext} from './testContext.js';

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
describe('durable publication owner boundary', () => {
  it('cannot submit an unsigned status-approved item or reserve a publication', async () => {
    vi.stubEnv('HALYARD_PUBLICATION_APPROVAL_KEY', 'fixture-only-approval-key-at-least-32-bytes');
    const network = vi.fn(); vi.stubGlobal('fetch', network);
    const query = vi.fn().mockResolvedValueOnce({ rows: [{ publishing_enabled: true }] }).mockResolvedValueOnce({ rows: [{ id: 'item-a', status: 'approved' }] }).mockResolvedValueOnce({ rows: [] });
    const ctx = testContext({pool:{query} as unknown as Pool});
    await expect(publishHandler({ payload: { contentItemId: 'item-a' } } as unknown as Job, ctx)).rejects.toThrow(/owner approval snapshot/);
    expect(query).toHaveBeenCalledTimes(3);
    expect(query.mock.calls.some(([sql]) => String(sql).includes('insert into publications'))).toBe(false);
    expect(network).not.toHaveBeenCalled();
  });
});
