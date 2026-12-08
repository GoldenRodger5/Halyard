import { describe, expect, it } from 'vitest';
import {
  IdentityRefreshRefused, REFRESH_COMPARED_FIELDS, diffApprovedIdentity, freshReadbackFromObservation, observationDigest,
  type LiveIdentityObservation,
} from './publicationIdentityRefresh.js';
import { verifiedPublicationIdentity, type PublicationIdentity } from './publicationApproval.js';

const KEY = 'a-test-approval-key-that-is-at-least-32-bytes-long';
const NOW = Date.UTC(2026, 11, 8, 18, 0, 0);
const approved = (): PublicationIdentity => ({
  provider: 'direct:x', workspaceId: 'fixture-workspace:recipefix', accountId: 'acct-1', providerAccountId: '1850000000000000099',
  platform: 'x', handle: '@recipefix', platformUserId: '1850000000000000099',
});
const live = (over: Partial<LiveIdentityObservation> = {}): LiveIdentityObservation => ({
  accountId: 'acct-1', platform: 'x', handle: 'recipefix', providerAccountId: '1850000000000000099',
  platformUserId: '1850000000000000099', provider: 'direct:x', ...over,
});

describe('the live read is compared with the approved identity field by field', () => {
  it('agrees when every field matches (a handle compares without its "@" and case)', () => {
    expect(diffApprovedIdentity(approved(), live())).toEqual([]);
    expect(diffApprovedIdentity(approved(), live({ handle: '@RecipeFix' }))).toEqual([]);
  });
  it.each([
    ['accountId', { accountId: 'acct-2' }],
    ['platform', { platform: 'instagram' }],
    ['handle', { handle: 'someoneelse' }],
    ['providerAccountId', { providerAccountId: '1850000000000000100' }],
    ['platformUserId', { platformUserId: '1850000000000000100' }],
    ['provider', { provider: 'blotato' }],
  ] as const)('names %s when only that field differs', (field, over) => {
    expect(diffApprovedIdentity(approved(), live(over))).toEqual([field]);
  });
  it('compares exactly the six fields the owner named, plus the provider user only when one was observed', () => {
    expect([...REFRESH_COMPARED_FIELDS]).toEqual(['accountId', 'platform', 'handle', 'providerAccountId', 'platformUserId', 'provider']);
    expect(diffApprovedIdentity(approved(), live({ workspaceId: 'someone-else' }))).toEqual(['workspaceId']);
  });
});

describe('a fresh readback is signed only for an agreeing observation', () => {
  it('signs one the five-minute gate accepts, observed now', () => {
    const readback = freshReadbackFromObservation(approved(), live(), observationDigest(live()), KEY, NOW);
    expect(verifiedPublicationIdentity(readback, KEY, NOW + 1_000)).toMatchObject({ accountId: 'acct-1', handle: '@recipefix' });
    // The five-minute rule is unchanged: the same readback is stale six minutes later.
    expect(() => verifiedPublicationIdentity(readback, KEY, NOW + 6 * 60_000)).toThrow(/fresh readback/);
  });
  it('refuses with every differing field named, and signs nothing', () => {
    try {
      freshReadbackFromObservation(approved(), live({ handle: 'someoneelse', platformUserId: '9' }), 'a'.repeat(64), KEY, NOW);
      throw new Error('should have refused');
    } catch (e) {
      expect(e).toBeInstanceOf(IdentityRefreshRefused);
      expect((e as IdentityRefreshRefused).fields).toEqual(['handle', 'platformUserId']);
    }
  });
});
