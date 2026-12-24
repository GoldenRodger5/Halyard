import { describe, expect, it } from 'vitest';
import {
  DeletionAuthorizationRefused, MAX_DELETION_AUTH_TTL_MS, confirmationMatches, createOwnerDeletionAuthorization,
  requireOwnerDeletionAuthorization, type DeletionTarget,
} from './publicationDeletionAuth.js';

const KEY = 'a-test-approval-key-that-is-at-least-32-bytes-long';
const NOW = Date.UTC(2026, 11, 8, 18, 0, 0);
const target = (): DeletionTarget => ({ publicationId: 'pub-1', accountId: 'acct-1', platform: 'x', platformPostId: '1850000000000000001' });
const code = (fn: () => unknown): string => { try { fn(); return 'NONE'; } catch (e) { return e instanceof DeletionAuthorizationRefused ? e.code : 'OTHER'; } };

describe('an owner deletion authorization', () => {
  it('verifies for the exact publication, account, platform and post, inside its lifetime', () => {
    const auth = createOwnerDeletionAuthorization(target(), 'owner@example.test', KEY, NOW);
    expect(requireOwnerDeletionAuthorization(auth, target(), KEY, NOW + 60_000)).toMatchObject({ authorizedBy: 'owner@example.test', platformPostId: '1850000000000000001' });
    expect(auth.expiresAt).toBe(new Date(NOW + 10 * 60_000).toISOString());
  });
  it.each([
    ['publicationId', 'pub-2'], ['accountId', 'acct-2'], ['platform', 'instagram'], ['platformPostId', '1850000000000000002'],
  ] as const)('is refused for a different %s', (field, other) => {
    const auth = createOwnerDeletionAuthorization(target(), 'owner@example.test', KEY, NOW);
    expect(code(() => requireOwnerDeletionAuthorization(auth, { ...target(), [field]: other }, KEY, NOW))).toBe('authorization_mismatch');
  });
  it('is refused after it expires, and for a window longer than 15 minutes', () => {
    const auth = createOwnerDeletionAuthorization(target(), 'owner@example.test', KEY, NOW);
    expect(code(() => requireOwnerDeletionAuthorization(auth, target(), KEY, NOW + 10 * 60_000))).toBe('authorization_expired');
    expect(MAX_DELETION_AUTH_TTL_MS).toBe(15 * 60_000);
    expect(code(() => createOwnerDeletionAuthorization(target(), 'owner@example.test', KEY, NOW, 16 * 60_000))).toBe('authorization_invalid');
  });
  it('is refused when any signed field is edited (here: a lifetime stretched past the cap, and a swapped nonce)', () => {
    const auth = createOwnerDeletionAuthorization(target(), 'owner@example.test', KEY, NOW);
    expect(code(() => requireOwnerDeletionAuthorization({ ...auth, expiresAt: new Date(NOW + 3_600_000).toISOString() }, target(), KEY, NOW))).toBe('authorization_invalid');
    expect(code(() => requireOwnerDeletionAuthorization({ ...auth, nonce: 'f'.repeat(32) }, target(), KEY, NOW))).toBe('authorization_invalid');
  });
  it('is refused under a different key, with no authorization, and with no key', () => {
    const auth = createOwnerDeletionAuthorization(target(), 'owner@example.test', KEY, NOW);
    expect(code(() => requireOwnerDeletionAuthorization(auth, target(), `${KEY}-other`, NOW))).toBe('authorization_invalid');
    expect(code(() => requireOwnerDeletionAuthorization(undefined, target(), KEY, NOW))).toBe('authorization_required');
    expect(code(() => requireOwnerDeletionAuthorization(auth, target(), undefined, NOW))).toBe('authorization_invalid');
  });
  it('carries a fresh nonce each time, so two are never the same single-use token', () => {
    const a = createOwnerDeletionAuthorization(target(), 'owner@example.test', KEY, NOW);
    const b = createOwnerDeletionAuthorization(target(), 'owner@example.test', KEY, NOW);
    expect(a.nonce).not.toBe(b.nonce);
    expect(a.nonce).toMatch(/^[a-f0-9]{32}$/);
  });
  it('is not issued to a placeholder owner', () => {
    expect(() => createOwnerDeletionAuthorization(target(), 'admin', KEY, NOW)).toThrow(/named operator/);
  });
});

describe('the retyped confirmation', () => {
  const t = { platformPostId: '1850000000000000001', handle: '@RecipeFix' };
  it.each(['1850000000000000001', ' 1850000000000000001 ', 'recipefix', '@recipefix', '@RECIPEFIX'])('accepts "%s"', (typed) => {
    expect(confirmationMatches(typed, t)).toBe(true);
  });
  it.each(['', '   ', '1850000000000000002', 'recipe', '@someoneelse', undefined, 12])('refuses "%s"', (typed) => {
    expect(confirmationMatches(typed, t)).toBe(false);
  });
});
