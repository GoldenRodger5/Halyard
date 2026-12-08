/**
 * End to end, on FINISHED KinoLog files: render the real KinoLog deck, then read the written record, the post
 * text, the slide pixels and the words OCR can read, and fail if any carries RecipeFix. The negative controls
 * prove the audit can fail, in both directions; without them a clean audit would prove nothing.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { renderElement } from '@halyard/render';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { auditBrandOutput, foreignPixelShares, foreignPixelTokens } from '../brandAudit.js';
import { brandKit } from '../brandKit.js';
import { claimById, isQuotable, loadKnowledgePack, productPostsPaused } from '../knowledge.js';
import { REPO_ROOT } from '../runContext.js';
import { H, W } from './carousel.js';
import { deckSlideElement, makeBrandDeck, validateDeckSpec, type DeckSpec } from './brandDeck.js';

const SPEC_FILE = path.join(REPO_ROOT, 'packages/marketing/brands/kinolog/film-diary-questions.deck.json');
const roots: string[] = [];
const tmp = (): string => { const d = mkdtempSync(path.join(os.tmpdir(), 'mk-brand-deck-')); roots.push(d); return d; };
afterAll(() => { for (const d of roots) rmSync(d, { recursive: true, force: true }); });

const loadSpec = (): DeckSpec => JSON.parse(readFileSync(SPEC_FILE, 'utf8')) as DeckSpec;

let made: Awaited<ReturnType<typeof makeBrandDeck>>;
beforeAll(async () => { made = await makeBrandDeck({ brand: 'kinolog', specFile: SPEC_FILE, outDir: path.join(tmp(), 'deck') }); }, 240_000);

describe('the finished KinoLog deck', () => {
  it('is six 1080x1350 slides in PNG and JPEG and passes its own QA', async () => {
    expect(made.passed, JSON.stringify((made.record.qa as { checks: Array<{ passed: boolean; id: string }> }).checks.filter((c) => !c.passed))).toBe(true);
    const names = readdirSync(made.outDir);
    expect(names.filter((n) => /^slide-\d\.png$/.test(n))).toEqual(['slide-1.png', 'slide-2.png', 'slide-3.png', 'slide-4.png', 'slide-5.png', 'slide-6.png']);
    const jpgs = readdirSync(path.join(made.outDir, 'instagram'));
    expect(jpgs).toEqual(['slide-1.jpg', 'slide-2.jpg', 'slide-3.jpg', 'slide-4.jpg', 'slide-5.jpg', 'slide-6.jpg']);
    for (const j of jpgs) {
      const m = await sharp(path.join(made.outDir, 'instagram', j)).metadata();
      expect([m.format, m.width, m.height]).toEqual(['jpeg', 1080, 1350]);
    }
  });

  it('is signed KinoLog in the record, with no RecipeFix default anywhere', () => {
    const rec = JSON.parse(readFileSync(path.join(made.outDir, 'record.json'), 'utf8')) as Record<string, unknown> & { brand: string; brandKit: Record<string, unknown> };
    expect(rec.brand).toBe('kinolog');
    expect(rec.brandKit.wordmark).toBe('KinoLog');
    expect(rec.brandKit).toMatchObject({ logo: null, character: null, voice: null, music: null, cta: null, domain: null });
    expect(readFileSync(path.join(made.outDir, 'post.txt'), 'utf8')).toMatch(/#kinolog #filmdiary #moviediary\n$/);
  });

  it('carries no RecipeFix name, wordmark, URL, palette token, Pip, call to action or voice id in its files, words or pixels', async () => {
    const audit = await auditBrandOutput(made.outDir, 'kinolog');
    expect(audit.checks.filter((c) => !c.passed)).toEqual([]);
    expect(audit.passed).toBe(true);
    expect(audit.slides).toBe(6);
    expect(audit.checks.length).toBe(4 + 1 + 6 * 2 + 6);
    // the audit really read the slides: the KinoLog words are in what OCR saw
    expect(audit.ocrText).toMatch(/KinoLog/i);
    expect(audit.ocrText).toMatch(/Four questions/i);
    expect(audit.ocrText).not.toMatch(/recipe\s?fix|recipefix|\bpip\b/i);
  }, 120_000);

  it('its one product line rests on a KinoLog source that is NOT quotable, and the pack pauses product posts', () => {
    const rec = made.record as { claimMap: Array<{ claimId: string; status: string; source: string }>; disclosures: { review: string } };
    const pack = loadKnowledgePack({ kind: 'dir', dir: path.join(REPO_ROOT, brandKit('kinolog').packDir!) });
    expect(rec.claimMap.map((c) => c.claimId)).toEqual(['core.diary_watchlist']);
    for (const c of rec.claimMap) {
      expect(existsSync(path.join(REPO_ROOT, c.source.split('#')[0]!))).toBe(true);
      expect(c.status).toBe('needs_review');
      expect(isQuotable(claimById(pack, c.claimId))).toBe(false);
    }
    expect(productPostsPaused(pack)).toMatch(/unreceipted_deploy is set \(seen 2026-12-03\)/);
    expect(rec.disclosures.review).toMatch(/^PENDING/);
  });

  it('every source file in the record is the file in the repo, byte for byte', () => {
    const rec = made.record as { sources: Array<{ name: string; quote: string }> };
    expect(rec.sources.map((s) => path.basename(s.name))).toEqual(['brand.md', 'product.md', 'claims.yaml', 'state.json']);
    for (const s of rec.sources) {
      const actual = readFileSync(path.join(REPO_ROOT, s.name));
      expect(s.quote).toBe(`sha256 ${createHash('sha256').update(actual).digest('hex')}`);
    }
  });
});

describe('the deck builder refuses the wrong brand', () => {
  it('a spec for KinoLog cannot be rendered as RecipeFix, and a missing id is an error', async () => {
    await expect(makeBrandDeck({ brand: 'recipefix', specFile: SPEC_FILE, outDir: path.join(tmp(), 'x') })).rejects.toThrow('spec is for kinolog, not recipefix');
    await expect(makeBrandDeck({ brand: undefined as never, specFile: SPEC_FILE, outDir: path.join(tmp(), 'x') })).rejects.toThrow(/a product id is required/);
  });

  it('a spec whose caption names RecipeFix is refused before any slide is drawn', async () => {
    const dir = tmp();
    const spec = { ...loadSpec(), caption: 'Four questions. Adapt a recipe at recipefix.app.' };
    writeFileSync(path.join(dir, 'spec.json'), JSON.stringify(spec));
    await expect(makeBrandDeck({ brand: 'kinolog', specFile: path.join(dir, 'spec.json'), outDir: path.join(dir, 'out') })).rejects.toThrow(/kinolog output carries another brand's identity \(recipefix:name, recipefix:url, recipefix:cta:Adapt a recipe\)/);
    expect(existsSync(path.join(dir, 'out'))).toBe(false);
  });

  it('spec rules: five to seven slides, no dashes, the brand\'s own tag, every claim sourced', () => {
    const s = loadSpec();
    expect(validateDeckSpec(s, 'kinolog')).toEqual([]);
    expect(validateDeckSpec({ ...s, slides: s.slides.slice(0, 3) }, 'kinolog')).toContain('a carousel is 5 to 7 slides, this has 3');
    expect(validateDeckSpec({ ...s, caption: `${s.caption} \u2014 more` }, 'kinolog')).toContain('copy contains an em or en dash');
    expect(validateDeckSpec({ ...s, hashtags: ['#filmdiary'] }, 'kinolog')).toContain("hashtags must include the brand's own #kinolog");
    expect(validateDeckSpec({ ...s, claims: [{ ...s.claims[0]!, source: '' }] }, 'kinolog')).toContain(`claim "KinoLog is a personal movie diary." cites no source`);
  });
});

describe('negative controls: the audit fails when a file leaks', () => {
  const slideDir = async (kitBrand: 'recipefix' | 'kinolog', text?: string): Promise<string> => {
    const dir = tmp();
    const spec = loadSpec();
    if (text) spec.slides[1] = { ...spec.slides[1]!, headline: text };
    const { element } = deckSlideElement(brandKit(kitBrand), spec, 1);
    const r = await renderElement(element, { aspectRatio: '4:5', size: { width: W, height: H } });
    writeFileSync(path.join(dir, 'slide-1.png'), r.png);
    return dir;
  };

  it('a record that names RecipeFix, its URL and its voice variable', async () => {
    const dir = tmp();
    writeFileSync(path.join(dir, 'record.json'), JSON.stringify({ brand: 'kinolog', note: 'see recipefix.app, voice ELEVENLABS_VOICE_ID' }));
    const a = await auditBrandOutput(dir, 'kinolog');
    expect(a.passed).toBe(false);
    expect(a.checks.find((c) => c.id === 'text:record.json')!.problems).toEqual(['recipefix:name', 'recipefix:url', 'recipefix:voice:ELEVENLABS_VOICE_ID']);
  });

  it('a record signed RecipeFix inside a KinoLog folder', async () => {
    const dir = tmp();
    writeFileSync(path.join(dir, 'record.json'), JSON.stringify({ brand: 'recipefix' }));
    const a = await auditBrandOutput(dir, 'kinolog');
    expect(a.checks.find((c) => c.id === 'record.brand')!.problems).toEqual(['record.brand is recipefix, expected kinolog']);
  });

  it('a slide that PRINTS the RecipeFix name is read by OCR', async () => {
    const dir = await slideDir('kinolog', 'RecipeFix tips');
    const a = await auditBrandOutput(dir, 'kinolog');
    expect(a.checks.find((c) => c.id === 'ocr:slide-1.png')!.passed).toBe(false);
    expect(a.checks.find((c) => c.id === 'ocr:slide-1.png')!.problems).toContain('recipefix:name');
  }, 60_000);

  it('a slide drawn in RecipeFix colours is caught from its pixels even with no RecipeFix word on it', async () => {
    const dir = await slideDir('recipefix');
    const a = await auditBrandOutput(dir, 'kinolog');
    const px = a.checks.find((c) => c.id === 'pixels:slide-1.png')!;
    expect(px.passed).toBe(false);
    expect(px.problems.join(' ')).toMatch(/recipefix:palette:rule #D9CBBE/);
    expect(px.problems.join(' ')).toMatch(/recipefix:palette:terracottaDeep #A65336/);
  }, 60_000);

  it('the reverse: a KinoLog-coloured slide is a leak in a RecipeFix folder, and RecipeFix colours are fine there', async () => {
    const kino = await slideDir('kinolog');
    const rf = await slideDir('recipefix');
    const asRecipefix = await auditBrandOutput(kino, 'recipefix');
    expect(asRecipefix.checks.find((c) => c.id === 'pixels:slide-1.png')!.problems.join(' ')).toMatch(/kinolog:palette:background #0F0D0B/);
    const own = await auditBrandOutput(rf, 'recipefix');
    expect(own.checks.find((c) => c.id === 'pixels:slide-1.png')!.passed).toBe(true);
  }, 90_000);

  it('the pixel scan can see a token at all: a flat cream-free canvas of one RecipeFix colour is 100%', async () => {
    const png = await sharp({ create: { width: 40, height: 40, channels: 3, background: '#A65336' } }).png().toBuffer();
    const shares = await foreignPixelShares(png, 'kinolog');
    expect(shares.find((t) => t.token === 'terracottaDeep')!.share).toBe(1);
    expect(shares.find((t) => t.token === 'cream')).toBeUndefined();
  });

  it('colours within 12 levels of the brand\'s own palette are left to the text scan (cream sits 3 levels from KinoLog ink)', () => {
    const k = foreignPixelTokens('kinolog').map((t) => t.token);
    expect(k).toEqual(['terracotta', 'terracottaDeep', 'secondary', 'rule', 'peach', 'correct']);
    for (const skipped of ['cream', 'inkWarm', 'ink']) expect(k).not.toContain(skipped);
    expect(foreignPixelTokens('recipefix').map((t) => t.token)).toEqual(['background', 'amber', 'sage']);
  });
});
