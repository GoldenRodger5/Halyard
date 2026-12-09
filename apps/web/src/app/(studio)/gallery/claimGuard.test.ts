/**
 * The two operator actions around a publication claim:
 *  - approve and publish-now refuse an item that already has a `publications` claim, and
 *  - the reconcile action is operator-only, refuses a development bypass, and binds the decision.
 * No database: the db helpers and the approval writer are mocks that record whether they were reached.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  operator: vi.fn(), one: vi.fn(), query: vi.fn(), pool: vi.fn(),
  approve: vi.fn(), reconcile: vi.fn(),
}));
vi.mock('@/lib/auth', () => ({ requireOperator: m.operator }));
vi.mock('@/lib/db', () => ({ one: m.one, query: m.query, pool: m.pool }));
vi.mock('@/lib/publicationApproval', () => ({ recordExactPublicationApproval: m.approve }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@halyard/db', () => ({ acceptProductionCalibration: vi.fn(), rejectProductionCalibration: vi.fn() }));
vi.mock('@halyard/core/publicationControl', async (importActual) => ({ ...(await importActual<typeof import('@halyard/core/publicationControl')>()), reconcilePublication: m.reconcile }));

import { approveItem, publishNow } from './actions';
import { reconcileUnknownOutcome } from './reconcileActions';

const form = (fields: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(fields)) f.set(k, v); return f; };
const CLAIM = { id: 'claim-1' };
beforeEach(() => { vi.clearAllMocks(); m.operator.mockResolvedValue({ email: 'owner@example.test', isDevBypass: false }); });
afterEach(() => vi.clearAllMocks());

describe('an item that already has a publication claim cannot be approved or published again', () => {
  it('approveItem stops at the claim: no exact approval is written and nothing is updated', async () => {
    m.one.mockImplementation(async (sql: string) => (/from publications/.test(sql) ? CLAIM : { status: 'failed', body: 'x', hashtags: [], gates: [], platform: 'x', format: 'text', scheduled_at: null, attached_asset_ids: [], generation_meta: null }));
    await approveItem(form({ id: 'item-1' }));
    expect(m.approve).not.toHaveBeenCalled();
    const writes = m.query.mock.calls.map(([sql]) => String(sql));
    expect(writes.some((s) => /update content_items/.test(s))).toBe(false);
    expect(writes.some((s) => /insert into audit_log/.test(s))).toBe(true);
    expect(m.query.mock.calls.some(([, params]) => Array.isArray(params) && params.includes('approve_refused_existing_claim'))).toBe(true);
  });

  it('publishNow stops at the claim: no approval, no job', async () => {
    m.one.mockImplementation(async (sql: string) => (/from publications/.test(sql) ? CLAIM : { status: 'approved' }));
    await publishNow(form({ id: 'item-1' }));
    expect(m.approve).not.toHaveBeenCalled();
    expect(m.query.mock.calls.some(([sql]) => /insert into jobs/.test(String(sql)))).toBe(false);
    expect(m.query.mock.calls.some(([, params]) => Array.isArray(params) && params.includes('publish_now_refused_existing_claim'))).toBe(true);
  });

  it('publishNow with NO claim still proceeds to the approval writer (the guard is not a blanket refusal)', async () => {
    m.one.mockImplementation(async (sql: string) => (/from publications/.test(sql) ? null : { status: 'approved' }));
    await publishNow(form({ id: 'item-1' }));
    expect(m.approve).toHaveBeenCalledTimes(1);
  });
});

describe('reconcileUnknownOutcome', () => {
  const fields = { publicationId: 'pub-1', permalink: 'https://x.com/a/status/1', platformPostId: '', note: '', publishedAt: '' };
  it('passes the BOUND decision and the operator email, with blank fields dropped', async () => {
    m.reconcile.mockResolvedValue({ contentItemId: 'item-1' });
    m.pool.mockReturnValue('POOL');
    await reconcileUnknownOutcome('published', form(fields));
    expect(m.reconcile).toHaveBeenCalledWith('POOL', {
      publicationId: 'pub-1', decision: 'published',
      authority: expect.objectContaining({ actor: 'owner@example.test', channel: 'web_operator', keyFingerprint: null }),
      evidence: { permalink: 'https://x.com/a/status/1', platformPostId: undefined, note: undefined, publishedAt: undefined, accountConfirmed: undefined },
    });
    expect(m.reconcile.mock.calls[0]![1]).not.toHaveProperty('actor');
  });
  it('refuses a development bypass and an anonymous operator before touching anything', async () => {
    m.operator.mockResolvedValue({ email: 'dev@localhost', isDevBypass: true });
    await expect(reconcileUnknownOutcome('published', form(fields))).rejects.toThrow(/authenticated operator identity/);
    m.operator.mockResolvedValue({ email: null, isDevBypass: false });
    await expect(reconcileUnknownOutcome('published', form(fields))).rejects.toThrow(/authenticated operator identity/);
    expect(m.reconcile).not.toHaveBeenCalled();
  });
  it('passes the account-confirmed checkbox and the verified publication time through', async () => {
    m.reconcile.mockResolvedValue({ contentItemId: 'item-1' });
    m.pool.mockReturnValue('POOL');
    await reconcileUnknownOutcome('published', form({ ...fields, publishedAt: '2026-12-08T15:00:00Z', accountConfirmed: 'on' }));
    expect(m.reconcile.mock.calls[0]![1].evidence).toMatchObject({ publishedAt: '2026-12-08T15:00:00Z', accountConfirmed: true });
  });
  it('accepts the delete decision "deleted" as well, with the same authority', async () => {
    m.reconcile.mockResolvedValue({ contentItemId: 'item-1' });
    m.pool.mockReturnValue('POOL');
    await reconcileUnknownOutcome('deleted', form(fields));
    expect(m.reconcile.mock.calls[0]![1]).toMatchObject({ decision: 'deleted', authority: { actor: 'owner@example.test' } });
  });
  it('refuses an operator whose email is a placeholder, so a role name is never recorded as the actor', async () => {
    m.operator.mockResolvedValue({ email: 'admin', isDevBypass: false });
    await expect(reconcileUnknownOutcome('published', form(fields))).rejects.toThrow(/not a named operator/);
    expect(m.reconcile).not.toHaveBeenCalled();
  });
  it('refuses a decision that is not one of the three, so a button cannot invent one', async () => {
    await expect(reconcileUnknownOutcome('release_claim', form(fields))).rejects.toThrow(/Choose published/);
    expect(m.reconcile).not.toHaveBeenCalled();
  });
});
