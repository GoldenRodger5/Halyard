import { afterEach, describe, expect, it, vi } from 'vitest';
import { publicationDigest, signPublicationIdentityReadback, type PublicationSnapshot } from '@halyard/core/publicationApproval';
import { recordExactPublicationApproval } from './publicationApproval';

const mocks = vi.hoisted(() => ({ operator: vi.fn(), one: vi.fn(), query: vi.fn() }));
vi.mock('./auth', () => ({ requireOperator: mocks.operator }));
vi.mock('./db', () => ({ one: mocks.one, query: mocks.query }));
vi.mock('./publicationPreview',()=>({preparePublicationPreview:vi.fn()}));
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

describe('authenticated exact-approval writer', () => {
  it('does not authorize real publication through development bypass', async () => {
    mocks.operator.mockResolvedValue({ email: 'dev@localhost', isDevBypass: true });
    await expect(recordExactPublicationApproval('item-a', new FormData())).rejects.toThrow(/owner identity/);
    expect(mocks.one).not.toHaveBeenCalled();
    expect(mocks.query).not.toHaveBeenCalled();
  });
  it('blocks a missing authenticated owner identity before writing an approval', async () => {
    mocks.operator.mockResolvedValue({ email: null });
    await expect(recordExactPublicationApproval('item-a', new FormData())).rejects.toThrow(/owner identity/);
    expect(mocks.query).not.toHaveBeenCalled();
  });
  it('does not convert a normal approve click into an owner-bound seal', async () => {
    mocks.operator.mockResolvedValue({ id:'synthetic-owner',email: 'owner@example.test' }); mocks.one.mockResolvedValue({ snapshot: null });
    await expect(recordExactPublicationApproval('item-a', new FormData())).rejects.toThrow(/explicitly confirm/);
    expect(mocks.query).not.toHaveBeenCalled();
  });
  it('stores a signed human approval only after exact digest confirmation and signed readback', async () => {
    const key = 'fixture-only-approval-key-at-least-32-bytes'; vi.stubEnv('HALYARD_PUBLICATION_APPROVAL_KEY', key);
    const identity = { provider: 'blotato', workspaceId: 'workspace-a', accountId: 'account-a', providerAccountId: 'provider-a', platform: 'x', handle: '@recipefix', platformUserId: 'native-a' };
    const snapshot: PublicationSnapshot = { schema: 1, contentItemId: 'item-a', brand: 'recipefix', platform: 'x', scheduledAt: '2026-12-03T12:00:00.000Z', identity, media: [], payload: { item: { id: 'item-a', platform: 'x', format: 'text', body: 'Exact copy', scheduledAt: '2026-12-03T12:00:00.000Z' }, assets: [], disclosures: {} } };
    const readback = signPublicationIdentityReadback({ ...identity, source: 'provider_readback', observedAt: new Date().toISOString(), responseSha256: 'a'.repeat(64) }, key);
    mocks.operator.mockResolvedValue({ id:'synthetic-owner',email: 'owner@example.test' });
    mocks.one.mockResolvedValue({ snapshot, readback, product_id: 'recipefix', platform: 'x', account_id: 'account-a', scheduled_at: snapshot.scheduledAt, body: 'Exact copy' });
    mocks.query.mockResolvedValue([]);
    const form = new FormData(); form.set('confirmExactPublication', 'yes'); form.set('publicationSnapshotSha256', publicationDigest(snapshot));
    await expect(recordExactPublicationApproval('item-a', form)).resolves.toEqual(snapshot);
    const [sql, args] = mocks.query.mock.calls[0]!;
    expect(sql).toContain("'human', 'publication_owner_approved'");
    expect(args[1].approval.approvedBy).toBe('owner@example.test');
    expect(args[1].approval.snapshotSha256).toBe(publicationDigest(snapshot));
    expect(args[1].approval.signature).toMatch(/^[a-f0-9]{64}$/);
  });
  it('does not persist a future approval when the owner asked to publish now', async () => {
    mocks.operator.mockResolvedValue({ id:'synthetic-owner',email: 'owner@example.test' });
    const scheduledAt = new Date(Date.now() + 60 * 60_000).toISOString();
    const snapshot = { schema: 1, contentItemId: 'item-a', brand: 'recipefix', platform: 'x', scheduledAt, identity: { accountId: 'account-a' }, media: [], payload: { item: { body: 'Exact copy' } } };
    mocks.one.mockResolvedValue({ snapshot, product_id: 'recipefix', platform: 'x', account_id: 'account-a', scheduled_at: scheduledAt, body: 'Exact copy' });
    const form = new FormData(); form.set('confirmExactPublication', 'yes'); form.set('publicationSnapshotSha256', publicationDigest(snapshot));
    await expect(recordExactPublicationApproval('item-a', form, { dueNow: true })).rejects.toThrow(/Posting now/);
    expect(mocks.query).not.toHaveBeenCalled();
  });
});
