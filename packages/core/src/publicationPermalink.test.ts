/**
 * Permalink validation, table-driven across the five platforms. Every row names its literal URL and
 * the literal answer; nothing is read out of the module under test.
 */
import { describe, expect, it } from 'vitest';
import { PermalinkRefused, PERMALINK_PLATFORMS, validatePermalink, type PermalinkCode } from './publicationPermalink.js';

const refusal = (fn: () => unknown): PermalinkCode | 'NONE' => {
  try { fn(); return 'NONE'; } catch (e) { return e instanceof PermalinkRefused ? e.code : (() => { throw e; })(); }
};
const ACCOUNT = { handle: '@recipefix', platformUserId: '1850000000000000099' };

describe('a permalink that is this account\'s post is accepted, with the id parsed from it', () => {
  const cases: Array<[string, string, string, string, boolean]> = [
    // platform, url, expected post id, expected host, account named in the path
    ['x', 'https://x.com/recipefix/status/1850000000000000001', '1850000000000000001', 'x.com', true],
    ['x', 'https://twitter.com/RecipeFix/status/1850000000000000001?s=20', '1850000000000000001', 'twitter.com', true],
    ['x', 'https://x.com/1850000000000000099/status/1850000000000000001', '1850000000000000001', 'x.com', true],
    ['x', 'https://x.com/i/web/status/1850000000000000001', '1850000000000000001', 'x.com', false],
    ['instagram', 'https://www.instagram.com/recipefix/p/DEcAfBaD12/', 'DEcAfBaD12', 'www.instagram.com', true],
    ['instagram', 'https://www.instagram.com/reel/DEcAfBaD12/', 'DEcAfBaD12', 'www.instagram.com', false],
    ['tiktok', 'https://www.tiktok.com/@recipefix/video/7400000000000000001', '7400000000000000001', 'www.tiktok.com', true],
    ['youtube', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ', 'www.youtube.com', false],
    ['youtube', 'https://www.youtube.com/shorts/dQw4w9WgXcQ', 'dQw4w9WgXcQ', 'www.youtube.com', false],
    ['youtube', 'https://youtu.be/dQw4w9WgXcQ', 'dQw4w9WgXcQ', 'youtu.be', false],
    ['threads', 'https://www.threads.net/@recipefix/post/CuXyZabc123', 'CuXyZabc123', 'www.threads.net', true],
  ];
  it.each(cases)('%s %s', (platform, permalink, postId, host, accountVerified) => {
    expect(validatePermalink({ platform, permalink, ...ACCOUNT })).toEqual({ host, postId, accountVerified });
  });
  it('covers all five platforms this task names', () => {
    expect([...PERMALINK_PLATFORMS].sort()).toEqual(['instagram', 'threads', 'tiktok', 'x', 'youtube']);
    expect(new Set(cases.map((c) => c[0])).size).toBe(5);
  });
});

describe('a permalink that is not this account\'s post on this platform is refused with a named code', () => {
  const cases: Array<[string, string, string, PermalinkCode]> = [
    ['x', 'https://instagram.com/recipefix/p/DEcAfBaD12/', 'a different platform host', 'permalink_host_mismatch'],
    ['x', 'https://x.com.evil.example/recipefix/status/1850000000000000001', 'a look-alike host', 'permalink_host_mismatch'],
    ['x', 'https://x.com/someoneelse/status/1850000000000000001', 'another account', 'permalink_account_mismatch'],
    ['x', 'https://x.com/recipefix', 'a profile, not a post', 'permalink_shape_unrecognized'],
    ['x', 'http://x.com/recipefix/status/1850000000000000001', 'plain http', 'permalink_not_https'],
    ['instagram', 'https://www.instagram.com/someoneelse/p/DEcAfBaD12/', 'another account', 'permalink_account_mismatch'],
    ['instagram', 'https://www.instagram.com/recipefix/', 'a profile, not a post', 'permalink_shape_unrecognized'],
    ['tiktok', 'https://www.tiktok.com/@someoneelse/video/7400000000000000001', 'another account', 'permalink_account_mismatch'],
    ['tiktok', 'https://vm.tiktok.com/ZMabcdef/', 'a short link that names neither account nor id', 'permalink_host_mismatch'],
    ['tiktok', 'https://www.tiktok.com/@recipefix/video/not-a-number', 'a non-numeric id', 'permalink_shape_unrecognized'],
    ['youtube', 'https://www.youtube.com/watch?v=short', 'a malformed video id', 'permalink_shape_unrecognized'],
    ['youtube', 'https://www.youtube.com/@recipefix', 'a channel page', 'permalink_shape_unrecognized'],
    ['threads', 'https://www.threads.net/@someoneelse/post/CuXyZabc123', 'another account', 'permalink_account_mismatch'],
    ['threads', 'https://www.instagram.com/@recipefix/post/CuXyZabc123', 'the wrong platform host', 'permalink_host_mismatch'],
    ['pinterest', 'https://www.pinterest.com/pin/123/', 'a platform with no rules', 'permalink_platform_unsupported'],
  ];
  it.each(cases)('%s %s (%s)', (platform, permalink, _why, code) => {
    expect(refusal(() => validatePermalink({ platform, permalink, ...ACCOUNT }))).toBe(code);
  });
  it('is not a tautology: a refusal case exists for every one of the five platforms', () => {
    expect(new Set(cases.filter((c) => c[3] !== 'permalink_platform_unsupported').map((c) => c[0]))).toEqual(new Set(['x', 'instagram', 'tiktok', 'youtube', 'threads']));
  });
});

describe('the post id supplied beside a link must be the link\'s own', () => {
  const link = 'https://x.com/recipefix/status/1850000000000000001';
  it('accepts the same id', () => {
    expect(validatePermalink({ platform: 'x', permalink: link, ...ACCOUNT, suppliedPostId: '1850000000000000001' }).postId).toBe('1850000000000000001');
  });
  it('refuses a different id', () => {
    expect(refusal(() => validatePermalink({ platform: 'x', permalink: link, ...ACCOUNT, suppliedPostId: '1850000000000000002' }))).toBe('permalink_post_id_mismatch');
  });
  it('refuses an Instagram numeric media id beside a shortcode link (the two are different values; no conversion is guessed)', () => {
    expect(refusal(() => validatePermalink({ platform: 'instagram', permalink: 'https://www.instagram.com/recipefix/p/DEcAfBaD12/', ...ACCOUNT, suppliedPostId: '17900000000000001' }))).toBe('permalink_post_id_mismatch');
  });
});
