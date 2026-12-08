import { describe, expect, it } from 'vitest';
import { createOwnerPublicationApproval, requireOwnerPublicationApproval, requireUnchangedPublication, signPublicationIdentityReadback, verifiedPublicationIdentity, type PublicationIdentityReadback, type PublicationSnapshot } from './publicationApproval.js';

const key = 'fixture-only-approval-key-at-least-32-bytes';
const now = Date.parse('2026-12-02T20:00:00.000Z');
const identity = { provider: 'blotato', workspaceId: 'workspace-a', accountId: 'account-a', providerAccountId: 'provider-account-a', platform: 'tiktok', handle: '@recipefix', platformUserId: 'native-account-a' };
const readback = (overrides: Partial<PublicationIdentityReadback> = {}) => signPublicationIdentityReadback({ ...identity, source: 'provider_readback', observedAt: new Date(now).toISOString(), responseSha256: 'a'.repeat(64), ...overrides }, key);
const snapshot = (): PublicationSnapshot => ({
  schema: 1, contentItemId: 'item-a', brand: 'recipefix', platform: 'tiktok', scheduledAt: '2026-12-03T12:00:00.000Z', identity: { ...identity },
  media: [{ id: 'asset-a', sha256: 'b'.repeat(64), bytes: 42 }],
  payload: { item: { id: 'item-a', platform: 'tiktok', format: 'video', body: 'Exact owner-reviewed copy', scheduledAt: '2026-12-03T12:00:00.000Z' }, assets: [{ id: 'asset-a', publicUrl: 'https://example.test/immutable.mp4' }], accountMeta: { providerAccountId: 'provider-account-a' }, disclosures: { ai: true, yourBrand: true } },
});

describe('owner-bound publication approval', () => {
  it('accepts exact owner-approved bytes/copy/target and refreshed same-identity readback', () => {
    const current = snapshot(); const approval = createOwnerPublicationApproval(current, 'owner@example.test', readback(), key, now);
    expect(requireOwnerPublicationApproval(approval, current.contentItemId, key)).toEqual(approval);
    expect(() => requireUnchangedPublication(approval, current, readback(), key, now)).not.toThrow();
    const fresh = readback({ observedAt: new Date(now + 60_000).toISOString(), responseSha256: 'c'.repeat(64) });
    expect(() => requireUnchangedPublication(approval, current, fresh, key, now + 60_000)).not.toThrow();
  });

  it('refuses status/QA/model approval, absent signing keys and forged owner signatures', () => {
    expect(() => requireOwnerPublicationApproval({ status: 'approved', qa: { passed: true }, verdict: 'post' }, 'item-a', key)).toThrow();
    const approval = createOwnerPublicationApproval(snapshot(), 'owner@example.test', readback(), key, now);
    expect(() => requireOwnerPublicationApproval(approval, 'item-a', undefined)).toThrow(/key/);
    expect(() => requireOwnerPublicationApproval({ ...approval, approvedBy: 'model' }, 'item-a', key)).toThrow(/signature/);
    expect(() => requireOwnerPublicationApproval(approval, 'different-item', key)).toThrow(/different content/);
  });

  it.each(['copy', 'bytes', 'brand', 'workspace', 'account', 'handle', 'time', 'disclosure'] as const)('invalidates owner approval after %s changes', (field) => {
    const original = snapshot(); const approval = createOwnerPublicationApproval(original, 'owner@example.test', readback(), key, now);
    const changed = structuredClone(original);
    if (field === 'copy') (changed.payload.item as Record<string, unknown>).body = 'Changed caption';
    if (field === 'bytes') changed.media[0]!.sha256 = 'd'.repeat(64);
    if (field === 'brand') changed.brand = 'momentcircuit';
    if (field === 'workspace') changed.identity.workspaceId = 'workspace-b';
    if (field === 'account') changed.identity.providerAccountId = 'provider-account-b';
    if (field === 'handle') changed.identity.handle = '@different';
    if (field === 'time') { changed.scheduledAt = '2026-12-03T13:00:00.000Z'; (changed.payload.item as Record<string, unknown>).scheduledAt = changed.scheduledAt; }
    if (field === 'disclosure') changed.payload.disclosures = { ai: false };
    expect(() => requireUnchangedPublication(approval, changed, readback(), key, now)).toThrow();
  });

  it('requires actual signed fresh identity evidence rather than configured handles', () => {
    expect(() => verifiedPublicationIdentity({ ...identity, verified: true }, key, now)).toThrow(/verification/);
    expect(() => verifiedPublicationIdentity(readback({ observedAt: new Date(now - 6 * 60_000).toISOString() }), key, now)).toThrow(/fresh readback/);
    expect(() => verifiedPublicationIdentity({ ...readback(), handle: '@other' }, key, now)).toThrow(/signature/);
  });

  it('blocks missing media hashes, unknown time, credential-bearing payloads and target mismatch', () => {
    const missingHash = snapshot(); missingHash.media[0]!.sha256 = '';
    expect(() => createOwnerPublicationApproval(missingHash, 'owner@example.test', readback(), key, now)).toThrow(/byte hash/);
    const unknownTime = snapshot(); unknownTime.scheduledAt = '';
    expect(() => createOwnerPublicationApproval(unknownTime, 'owner@example.test', readback(), key, now)).toThrow(/publication time/);
    const credential = snapshot(); credential.payload.accountMeta = { accessToken: 'fixture-only' };
    expect(() => createOwnerPublicationApproval(credential, 'owner@example.test', readback(), key, now)).toThrow(/credentials/);
    expect(() => createOwnerPublicationApproval(snapshot(), 'owner@example.test', readback({ workspaceId: 'other' }), key, now)).toThrow(/verified identity differ/);
  });
});
