import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { accountFor, buildTarget, needsAiLabel, tiktokPrivacy, youtubePrivacy } from './publish.js';

const post = (platform: 'tiktok' | 'youtube', ai_voice = false) => ({ platform, kind: 'video' as const, media: [], text: 'Hidden dairy', title: 'Hidden dairy', ai_voice });

describe('AI labels (TikTok AIGC, YouTube synthetic media)', () => {
  it('labels a silent video whose stills were generated', () => {
    const record = { assets: [{ id: 'a.jpg', provenance: 'OpenAI gpt-image, prompt: hot dog', licence: 'generated', sha256: 'x' }], posts: { tiktok: post('tiktok') } };
    expect(needsAiLabel(record)).toBe(true);
    expect(buildTarget(post('tiktok'), needsAiLabel(record)).isAiGenerated).toBe(true);
    expect(buildTarget(post('youtube'), needsAiLabel(record)).containsSyntheticMedia).toBe(true);
  });
  it('labels a synthetic voice even with licensed photos', () => {
    expect(needsAiLabel({ assets: [{ id: 'p.webp', provenance: 'recipe-fix abc:public/images/originals/x.webp', licence: 'stock', sha256: 'x' }], posts: { tiktok: post('tiktok', true) } })).toBe(true);
  });
  it('does not label licensed photos with no synthetic voice', () => {
    const record = { assets: [{ id: 'p.webp', provenance: 'recipe-fix abc:public/images/originals/x.webp', licence: 'stock', sha256: 'x' }], posts: { tiktok: post('tiktok') } };
    expect(needsAiLabel(record)).toBe(false);
    expect(buildTarget(post('tiktok'), needsAiLabel(record)).isAiGenerated).toBe(false);
  });
});

describe('privacy defaults to the most private level', () => {
  const saved = { t: process.env.MK_TIKTOK_PRIVACY, y: process.env.MK_YOUTUBE_PRIVACY };
  afterEach(() => {
    for (const [k, v] of [['MK_TIKTOK_PRIVACY', saved.t], ['MK_YOUTUBE_PRIVACY', saved.y]] as const) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });
  it('TikTok is SELF_ONLY with no env, and public only when named', () => {
    delete process.env.MK_TIKTOK_PRIVACY;
    expect(buildTarget(post('tiktok')).privacyLevel).toBe('SELF_ONLY');
    process.env.MK_TIKTOK_PRIVACY = '';
    expect(buildTarget(post('tiktok')).privacyLevel).toBe('SELF_ONLY');
    process.env.MK_TIKTOK_PRIVACY = 'PUBLIC_TO_EVERYONE';
    expect(buildTarget(post('tiktok')).privacyLevel).toBe('PUBLIC_TO_EVERYONE');
  });
  it('an unknown privacy value is refused, not guessed', () => {
    expect(() => tiktokPrivacy({ MK_TIKTOK_PRIVACY: 'public' })).toThrow(/not one of/);
    expect(() => youtubePrivacy({ MK_YOUTUBE_PRIVACY: 'PUBLIC' })).toThrow(/not one of/);
  });
  it('YouTube is private with no env', () => {
    delete process.env.MK_YOUTUBE_PRIVACY;
    expect(buildTarget(post('youtube')).privacyStatus).toBe('private');
    process.env.MK_YOUTUBE_PRIVACY = 'public';
    expect(buildTarget(post('youtube')).privacyStatus).toBe('public');
  });
});

describe('account selection fails closed', () => {
  it('refuses with no brand, even when a platform-only variable exists', () => {
    expect(() => accountFor('tiktok', undefined, { BLOTATO_ACCOUNT_TIKTOK: '111' })).toThrow(/needs a brand/);
    expect(() => accountFor('tiktok', '  ', {})).toThrow(/needs a brand/);
  });
  it('refuses a brand with no mapping and never falls back to another brand or the platform alone', () => {
    const env = { BLOTATO_ACCOUNT_TIKTOK: '111', BLOTATO_ACCOUNT_MOMENTCIRCUIT_TIKTOK: '222' };
    expect(() => accountFor('tiktok', 'recipefix', env)).toThrow(/BLOTATO_ACCOUNT_RECIPEFIX_TIKTOK/);
    expect(() => accountFor('instagram', 'recipefix', { BLOTATO_ACCOUNT_RECIPEFIX_TIKTOK: '1' })).toThrow(/no account mapping/);
  });
  it('returns exactly the mapped id for the brand and platform', () => {
    const env = { BLOTATO_ACCOUNT_RECIPEFIX_TIKTOK: '111', BLOTATO_ACCOUNT_MOMENTCIRCUIT_TIKTOK: '222' };
    expect(accountFor('tiktok', 'recipefix', env)).toBe('111');
    expect(accountFor('tiktok', 'MomentCircuit', env)).toBe('222');
  });
  it('refuses one account id mapped under two brands', () => {
    const env = { BLOTATO_ACCOUNT_RECIPEFIX_TIKTOK: '111', BLOTATO_ACCOUNT_MOMENTCIRCUIT_TIKTOK: '111' };
    expect(() => accountFor('tiktok', 'recipefix', env)).toThrow(/more than one brand/);
    expect(() => accountFor('tiktok', 'momentcircuit', env)).toThrow(/more than one brand/);
  });
  it('carries no built-in account ids in the source', () => {
    const src = readFileSync(new URL('./publish.ts', import.meta.url), 'utf8');
    expect(src).not.toMatch(/DEFAULT_ACCOUNTS/);
    expect(src).not.toMatch(/'(64295|54896|23940|8692|9034|46296)'/);
  });
});
