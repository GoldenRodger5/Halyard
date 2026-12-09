/**
 * Brand isolation across the pipeline's entry points: the studio, the CLI policy, the formats, the
 * hashtag helper, the publication contract and the worker's render guard. Each test names a leak that
 * existed (a silent RecipeFix default) and fails if it comes back.
 */
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { ANY_BRAND_COMMANDS, BRAND_FREE_COMMANDS, RECIPEFIX_ONLY_COMMANDS, classify, commandBrand } from './cliBrand.js';
import { hashtags } from './keywords.js';
import { checkQueueReadiness, validateVariant, type PlatformVariant } from './socialStudioContract.js';
import { openStudio, originalPhoto, renderVideo, voice } from './studio.js';
import { planWeek } from './schedule.js';
import { loadIdeas } from './runContext.js';

const roots: string[] = [];
const tmp = (): string => { const d = mkdtempSync(path.join(os.tmpdir(), 'mk-brand-iso-')); roots.push(d); return d; };
afterAll(() => { for (const d of roots) rmSync(d, { recursive: true, force: true }); });

describe('the studio is one product\'s', () => {
  it('refuses to open without a product id (it used to stage the RecipeFix mark)', () => {
    expect(() => openStudio('original', 'x', '2026-12-08', tmp(), undefined as never)).toThrow(/a product id is required/);
    expect(() => openStudio('original', 'x', '2026-12-08', tmp(), {} as never)).toThrow(/a product id is required.*refusing to default to any brand/);
  });

  it('a KinoLog studio stages no RecipeFix mark and carries no asset', () => {
    const s = openStudio('original', 'x', '2026-12-08', tmp(), { brand: 'kinolog' });
    expect(s.brand).toBe('kinolog');
    expect(existsSync(path.join(s.pub, 'brand', 'recipefix-mark-512.png'))).toBe(false);
    expect(s.assets).toEqual([]);
  });

  it('a KinoLog studio is refused a voice before any provider is touched', async () => {
    const s = openStudio('original', 'x', '2026-12-08', tmp(), { brand: 'kinolog' });
    await expect(voice(s, 'hello', 'v')).rejects.toThrow('kinolog has no voice');
  });

  it('a KinoLog studio is refused RecipeFix Originals and every existing composition', async () => {
    const s = openStudio('original', 'x', '2026-12-08', tmp(), { brand: 'kinolog' });
    await expect(originalPhoto(s, 'crispy-chicken-parmesan')).rejects.toThrow('cannot be rendered for kinolog');
    await expect(renderVideo(s, 'LeadFilm', {}, 30, 'out')).rejects.toThrow('composition LeadFilm is RecipeFix art and cannot render for kinolog');
  });

  it('there is no ideas file to default to: KinoLog has none, and a missing brand is refused', () => {
    expect(() => loadIdeas('kinolog')).toThrow('kinolog has no ideas file');
    expect(() => loadIdeas(undefined as never)).toThrow(/a product id is required/);
    expect(loadIdeas('recipefix').product).toBe('recipefix');
  });
});

describe('the CLI names a product for every command that renders or writes copy', () => {
  const commandsInCli = (): string[] => {
    const src = readFileSync(path.join(__dirname, 'cli.ts'), 'utf8');
    return [...new Set([...src.matchAll(/cmd === '([a-z0-9-]+)'/g)].map((m) => m[1]!))];
  };

  it('classifies every command literally named in cli.ts, and the sweep found them', () => {
    const found = commandsInCli();
    expect(found.length).toBeGreaterThanOrEqual(45);
    expect(found.filter((c) => classify(c) === 'unknown')).toEqual([]);
  });

  it('keeps the three sets disjoint and the counts pinned', () => {
    const all = [...RECIPEFIX_ONLY_COMMANDS, ...ANY_BRAND_COMMANDS, ...BRAND_FREE_COMMANDS];
    expect(new Set(all).size).toBe(all.length);
    expect(RECIPEFIX_ONLY_COMMANDS.length).toBe(30);
    expect(ANY_BRAND_COMMANDS.length).toBe(10);
    expect(BRAND_FREE_COMMANDS.length).toBe(11);
    // named literally: the four hybrid proof commands are brand-free because the PROOF declares its brand
    for (const c of ['hybrid-note', 'hybrid-onion', 'hybrid-shot-binding', 'hybrid-review-manifest']) expect(classify(c)).toBe('free');
  });

  it.each([['quiz'], ['egg'], ['cheese'], ['rf-film'], ['plan-week']])('%s with no --brand is an error, not RecipeFix', (cmd) => {
    expect(() => commandBrand(cmd, undefined)).toThrow(/a product id is required/);
  });

  it.each([['quiz'], ['egg'], ['cheese'], ['garlic'], ['product-intro']])('%s refuses --brand kinolog because it makes RecipeFix content', (cmd) => {
    expect(() => commandBrand(cmd, 'kinolog')).toThrow(`format mk ${cmd} makes recipefix content and cannot be rendered for kinolog`);
  });

  it('RecipeFix commands behave as before when recipefix is passed', () => {
    expect(commandBrand('quiz', 'recipefix')).toBe('recipefix');
    expect(commandBrand('cheese', 'recipefix')).toBe('recipefix');
  });

  it('brand-parameterised commands take either product and still require one', () => {
    expect(commandBrand('deck', 'kinolog')).toBe('kinolog');
    expect(commandBrand('audit-brand', 'recipefix')).toBe('recipefix');
    expect(() => commandBrand('deck', undefined)).toThrow(/a product id is required/);
    expect(() => commandBrand('make', '')).toThrow(/a product id is required/);
  });

  it('brand-free commands (the ledger, critique, publish) need none', () => {
    expect(commandBrand('ledger', undefined)).toBeNull();
    expect(commandBrand('critique', undefined)).toBeNull();
  });

  it('the week planner refuses a brand that does not own the fact pools and a missing one', () => {
    expect(() => planWeek({ brand: 'kinolog', start: '2026-12-09' })).toThrow('format plan-week makes recipefix content');
    expect(() => planWeek({ brand: undefined as never, start: '2026-12-09' })).toThrow(/a product id is required/);
  });
});

describe('formats that make one brand\'s content refuse the other, and a missing id', () => {
  it('makeQuiz, makeEggComedy and makeCheeseMystery', async () => {
    const { makeQuiz } = await import('./formats/quiz.js');
    const { makeEggComedy } = await import('./formats/egg.js');
    const { makeCheeseMystery } = await import('./formats/cheese.js');
    await expect(makeQuiz([], { brand: 'kinolog', voice: false })).rejects.toThrow('format quiz makes recipefix content and cannot be rendered for kinolog');
    await expect(makeEggComedy({ brand: 'kinolog', outDir: path.join(tmp(), 'o') })).rejects.toThrow('cannot be rendered for kinolog');
    await expect(makeCheeseMystery({ brand: 'kinolog', outDir: path.join(tmp(), 'o') })).rejects.toThrow('cannot be rendered for kinolog');
    await expect(makeCheeseMystery({ brand: undefined as never, outDir: path.join(tmp(), 'o') })).rejects.toThrow(/a product id is required/);
  });
});

describe('hashtags end in the brand\'s own tag', () => {
  it('KinoLog posts end #kinolog and never #recipefix', () => {
    const tags = hashtags('kinolog', 'foodfacts');
    expect(tags[tags.length - 1]).toBe('kinolog');
    expect(tags).not.toContain('recipefix');
  });

  it('RecipeFix keeps its tag, last', () => {
    const tags = hashtags('recipefix', 'foodfacts');
    expect(tags[tags.length - 1]).toBe('recipefix');
    expect(tags).not.toContain('kinolog');
  });

  it('a missing brand is an error', () => {
    expect(() => hashtags(undefined as never, 'foodfacts')).toThrow(/a product id is required/);
  });
});

describe('the publication contract checks the account against the variant\'s own brand', () => {
  const makeVariant = (brand: 'recipefix' | 'kinolog', owner: 'recipefix' | 'kinolog'): PlatformVariant => ({
    id: 'v1', ideaId: 'i1', brand, platform: 'instagram', format: 'carousel', caption: 'A caption.',
    media: [{ path: 'a.jpg', kind: 'image', sha256: 'a'.repeat(64), origin: 'original', rights: 'owned', altText: 'alt' } as never],
    account: { id: 'acct-1', ownerBrand: owner, verified: true }, sourceUrls: [],
  } as PlatformVariant);

  it('a KinoLog variant on a RecipeFix-owned account is refused, and the reverse', () => {
    expect(validateVariant(makeVariant('kinolog', 'recipefix'))).toContain('account brand must be KinoLog');
    expect(validateVariant(makeVariant('recipefix', 'kinolog'))).toContain('account brand must be RecipeFix');
  });

  it('a KinoLog variant on its own account passes the brand check', () => {
    expect(validateVariant(makeVariant('kinolog', 'kinolog'))).not.toContain('account brand must be KinoLog');
    expect(validateVariant(makeVariant('recipefix', 'recipefix'))).not.toContain('account brand must be RecipeFix');
  });

  it('readiness names the brand that lacks a verified account', () => {
    const v = { ...makeVariant('kinolog', 'recipefix'), scheduledAt: '2026-12-10T17:00:00-05:00' };
    expect(checkQueueReadiness(v, null, null, null).reasons).toContain('KinoLog-owned account unverified');
  });
});
