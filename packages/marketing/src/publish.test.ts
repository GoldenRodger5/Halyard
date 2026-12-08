import { describe, expect, it } from 'vitest';
import { buildTarget, needsAiLabel } from './publish.js';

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

describe('live provider boundary', () => {
  it('performs zero provider calls without exact owner approval', async () => {
    const { mkdtempSync, writeFileSync, rmSync } = await import('node:fs');
    const { tmpdir } = await import('node:os'); const { join } = await import('node:path');
    const { publishRun, accountFor } = await import('./publish.js');
    const dir=mkdtempSync(join(tmpdir(),'mk-no-post-'));
    writeFileSync(join(dir,'record.json'),JSON.stringify({id:'qa-boundary',qa:{passed:true},assets:[],outputs:{},posts:{tiktok:post('tiktok')}}));
    const original=globalThis.fetch;let calls=0;globalThis.fetch=async()=>{calls++;throw Error('Unexpected provider call');};
    try {
      await expect(publishRun(dir,{live:true})).rejects.toThrow(/owner approval/);
      expect(calls).toBe(0);
      if(!process.env.BLOTATO_ACCOUNT_TIKTOK) expect(accountFor('tiktok')).toBeUndefined();
    } finally {globalThis.fetch=original;rmSync(dir,{recursive:true,force:true});}
  });
});
