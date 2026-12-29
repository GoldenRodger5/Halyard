import { describe, expect, it } from 'vitest';
import { elsewhere, POSTS_HOST } from './postsAddress';

describe('the social media address', () => {
  it('serves its own pages and pictures, and sends everything of the studio home', () => {
    expect(POSTS_HOST.test('socialmedia.example.com')).toBe(true);
    expect(POSTS_HOST.test('halyard.example.com')).toBe(false);
    for (const own of ['/', '/posts', '/posts/key', '/branding/social.svg', '/branding/apps/a.png', '/icon.svg']) expect(elsewhere(own), own).toBeNull();
    for (const studio of ['/signin', '/floor', '/master/system', '/api/export', '/api/auth/callback', '/posts/other', '/api/a.png']) expect(elsewhere(studio), studio).toBe('/');
  });
});
