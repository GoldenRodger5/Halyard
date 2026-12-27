import { describe, expect, it } from 'vitest';
import { matchUnifiedPublishedPost, type UnifiedPostReadback } from './publishedReadback.js';
const row: UnifiedPostReadback = { id: 'published-id', platform: 'twitter', postTime: '2026-12-26T00:00:00Z', account: { id: 'own' }, state: { type: 'published', postUrl: 'https://x.com/brand/status/12' } };
const expected = { providerAccountId: 'own', platform: 'twitter', permalink: 'https://www.twitter.com/brand/status/12?tracking=ignored' };
describe('provider publication identity, never submission identity', () => {
 it('matches exact account/platform/permalink despite tracking URL decoration', () => expect(matchUnifiedPublishedPost([row], expected)?.id).toBe('published-id'));
 it('does not guess from a similar account or copy', () => expect(matchUnifiedPublishedPost([{ ...row, account: { id: 'foreign' } }], expected)).toBeNull());
 it('does not match an unpublished submission', () => expect(matchUnifiedPublishedPost([{ ...row, state: { ...row.state, type: 'scheduled' } }], expected)).toBeNull());
 it('rejects ambiguous provider publication IDs', () => expect(() => matchUnifiedPublishedPost([row, { ...row, id: 'another' }], expected)).toThrow(/More than one/));
 it('deduplicates identical provider readbacks', () => expect(matchUnifiedPublishedPost([row, row], expected)?.id).toBe(row.id));
 it('requires explicit source time', () => expect(matchUnifiedPublishedPost([{ ...row, postTime: '2026-12-26T00:00:00' }], expected)).toBeNull());
});
