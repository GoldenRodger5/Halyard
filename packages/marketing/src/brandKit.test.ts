/**
 * The boundary that assembles a brand kit: what each product owns, what it lacks, and what counts as
 * another brand's identity showing up in its output. Values are typed out literally on purpose: an
 * expectation read from the registry would lose a member on both sides at once.
 */
import { describe, expect, it } from 'vitest';
import {
  BRAND_IDS, BrandError, assertCompositionBrand, assertNoBrandLeak, brandKit, brandLeaks, identityMarkers,
  needIdeasFile, needLogo, needVoice, requireBrand, requireFormatOwner, themeColor,
} from './brandKit.js';

describe('a product id is explicit', () => {
  it('lists exactly the two registered products', () => {
    expect([...BRAND_IDS]).toEqual(['recipefix', 'kinolog']);
  });

  it.each([[undefined], [null], [''], ['   '], [42], [{}]])('refuses %j instead of defaulting to RecipeFix', (value) => {
    expect(() => requireBrand(value, 'test')).toThrow(/a product id is required.*refusing to default to any brand/);
  });

  it('refuses an unknown product and names the known ones', () => {
    expect(() => requireBrand('moment-circuit', 'test')).toThrow('unknown product id "moment-circuit" (known: recipefix, kinolog)');
  });

  it('accepts either product, trimmed and case-folded', () => {
    expect(requireBrand(' KinoLog ', 'test')).toBe('kinolog');
    expect(requireBrand('recipefix', 'test')).toBe('recipefix');
  });

  it('brandKit has no zero-argument form', () => {
    expect(() => brandKit(undefined)).toThrow(BrandError);
  });

  it('a format owned by one brand refuses the other and a missing id', () => {
    expect(requireFormatOwner('quiz', 'recipefix', 'recipefix')).toBe('recipefix');
    expect(() => requireFormatOwner('quiz', 'recipefix', 'kinolog')).toThrow('format quiz makes recipefix content and cannot be rendered for kinolog');
    expect(() => requireFormatOwner('quiz', 'recipefix', undefined)).toThrow(/a product id is required/);
  });
});

describe('the kits hold what their own sources hold', () => {
  it('RecipeFix keeps every value it had before the kit existed', () => {
    const k = brandKit('recipefix');
    expect(k.displayName).toBe('RecipeFix');
    expect(k.wordmark).toBe('RecipeFix');
    expect(k.domains).toEqual(['recipefix.app']);
    expect(k.hashtag).toBe('recipefix');
    expect(k.palette).toEqual({
      cream: '#F5EDE4', terracotta: '#C1714F', terracottaDeep: '#A65336', inkWarm: '#27221E', ink: '#1F1A17',
      secondary: '#60554D', rule: '#D9CBBE', peach: '#F2C9B4', correct: '#22764A',
    });
    expect(k.character?.name).toBe('Pip');
    expect(k.ctas).toEqual(['Adapt a recipe', 'Free, no account to start']);
    expect(needVoice(k)).toEqual({ provider: 'elevenlabs', voiceIdEnv: 'ELEVENLABS_VOICE_ID' });
    expect(needLogo(k).file).toBe('brand/recipefix-mark-512.png');
    expect(needIdeasFile(k)).toBe('ideas/recipefix.yaml');
  });

  it('KinoLog holds its six source colours and nothing else', () => {
    const k = brandKit('kinolog');
    expect(k.displayName).toBe('KinoLog');
    expect(k.hashtag).toBe('kinolog');
    expect(k.palette).toEqual({ background: '#0F0D0B', surface: '#171411', raised: '#201C18', ink: '#F2ECE2', amber: '#E7B24A', sage: '#8FBF9A' });
    expect(k.packDir).toBe('docs/marketing/second-brand-candidates/kinolog-4bedfa57');
  });

  it('KinoLog has no voice, logo, character, call to action, domain, music or ideas file, and says why', () => {
    const k = brandKit('kinolog');
    expect(k.voice).toBeNull();
    expect(k.logo).toBeNull();
    expect(k.character).toBeNull();
    expect(k.ctas).toEqual([]);
    expect(k.domains).toEqual([]);
    expect(k.music).toBeNull();
    expect(k.ideasFile).toBeNull();
    expect(() => needVoice(k)).toThrow('kinolog has no voice: brand.md: no current approved voice or account is asserted');
    expect(() => needLogo(k)).toThrow(/kinolog has no logo file: brand\.md: no logo, film still, poster or trailer was transferred/);
    expect(() => needIdeasFile(k)).toThrow(/kinolog has no ideas file/);
  });

  it('every theme role resolves to a real palette colour for both kits', () => {
    expect(themeColor(brandKit('kinolog'), 'ground')).toBe('#0F0D0B');
    expect(themeColor(brandKit('kinolog'), 'panel')).toBe('#201C18');
    expect(themeColor(brandKit('kinolog'), 'ink')).toBe('#F2ECE2');
    expect(themeColor(brandKit('kinolog'), 'accent')).toBe('#E7B24A');
    expect(themeColor(brandKit('kinolog'), 'secondary')).toBe('#8FBF9A');
    expect(themeColor(brandKit('recipefix'), 'ground')).toBe('#F5EDE4');
    expect(themeColor(brandKit('recipefix'), 'accent')).toBe('#A65336');
  });

  it('no KinoLog colour equals any RecipeFix colour, so a leaked token is never also a legitimate one', () => {
    const rf = Object.values(brandKit('recipefix').palette);
    for (const hex of ['#0F0D0B', '#171411', '#201C18', '#F2ECE2', '#E7B24A', '#8FBF9A']) expect(rf).not.toContain(hex);
  });
});

describe('a kit that lacks a field refuses a borrowed one', () => {
  it('a brand with no voice cannot be given the other brand\'s voice variable', () => {
    expect(() => needVoice(brandKit('kinolog'))).toThrow(BrandError);
    expect(needVoice(brandKit('recipefix')).voiceIdEnv).toBe('ELEVENLABS_VOICE_ID');
  });

  it('no Remotion composition is brand-neutral, so a KinoLog studio is refused every composition', () => {
    expect(() => assertCompositionBrand('kinolog', 'LeadFilm')).toThrow('composition LeadFilm is RecipeFix art and cannot render for kinolog');
    expect(() => assertCompositionBrand('recipefix', 'LeadFilm')).not.toThrow();
  });
});

/** One literal case per marker kind, in each direction. */
const makeCases = () => [
  // [text, brand the output is FOR, the leak kind that must be named]
  ['Made with RecipeFix', 'kinolog', 'recipefix:name'],
  ['Recipe Fix tips', 'kinolog', 'recipefix:name'],
  ['see recipefix.app for more', 'kinolog', 'recipefix:url'],
  ['#recipefix', 'kinolog', 'recipefix:hashtag'],
  ['Pip waves hello', 'kinolog', 'recipefix:character:Pip'],
  ['Adapt a recipe today', 'kinolog', 'recipefix:cta:Adapt a recipe'],
  ['Free, no account to start', 'kinolog', 'recipefix:cta:Free, no account to start'],
  ['background: #F5EDE4', 'kinolog', 'recipefix:palette:cream'],
  ['color: #c1714f', 'kinolog', 'recipefix:palette:terracotta'],
  ['color: #A65336', 'kinolog', 'recipefix:palette:terracottaDeep'],
  ['voice id from ELEVENLABS_VOICE_ID', 'kinolog', 'recipefix:voice:ELEVENLABS_VOICE_ID'],
  ['brand/recipefix-mark-512.png', 'kinolog', 'recipefix:logo'],
  ['Kept in KinoLog', 'recipefix', 'kinolog:name'],
  ['Kino Log diary', 'recipefix', 'kinolog:name'],
  ['#kinolog', 'recipefix', 'kinolog:hashtag'],
  ['accent #E7B24A', 'recipefix', 'kinolog:palette:amber'],
  ['ground #0f0d0b', 'recipefix', 'kinolog:palette:background'],
] as const;

describe('another brand\'s identity is found in either direction', () => {
  it.each(makeCases())('%s (for %s) names %s', (text, brand, kind) => {
    expect(brandLeaks(text, brand)).toContain(kind);
  });

  it('a clean KinoLog line and a clean RecipeFix line are clean', () => {
    expect(brandLeaks('Four questions to ask about every film. #kinolog #filmdiary', 'kinolog')).toEqual([]);
    expect(brandLeaks('Adapt a recipe. RecipeFix, recipefix.app #recipefix', 'recipefix')).toEqual([]);
  });

  it('a brand\'s own identity is never a leak against itself', () => {
    expect(brandLeaks('KinoLog #kinolog #E7B24A', 'kinolog')).toEqual([]);
    expect(brandLeaks('RecipeFix #F5EDE4 Pip', 'recipefix')).toEqual([]);
  });

  it('assertNoBrandLeak throws with every leak named', () => {
    expect(() => assertNoBrandLeak('RecipeFix and Pip', 'kinolog', 'caption')).toThrow(/caption: kinolog output carries another brand's identity \(recipefix:name, recipefix:character:Pip\)/);
  });

  it('the sweep matched something: every marker kind the cases name exists', () => {
    const kinds = new Set(makeCases().map((c) => c[2]));
    expect(makeCases().length).toBe(17);
    expect(kinds.size).toBe(15);
    expect(identityMarkers(brandKit('recipefix')).length).toBe(17);
    expect(identityMarkers(brandKit('kinolog')).length).toBe(8);
  });
});
