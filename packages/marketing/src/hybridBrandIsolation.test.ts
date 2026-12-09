import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { assertCompositionBrand, BrandError } from './brandKit.js';
import { hybridBrand, RECIPEFIX_ICON_SHA256 as EXPORTED } from './formats/hybridProofs.js';
import { hybridShotBinding, RECIPEFIX_ICON_SHA256, shaOfFile, type HybridShotInputs } from './hybridShotAcceptance.js';

const dirs: string[] = [];
/** The fixture's one take is declared pinned history; this file tests the brand guard, not generation evidence. */
const TRUST = { historicalBytes: new Set([createHash('sha256').update('bytes').digest('hex')]), legacy: [] };
afterAll(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });
const inputs = (brand: HybridShotInputs['brand'], mark: string): HybridShotInputs => {
  const d = mkdtempSync(path.join(os.tmpdir(), 'hybrid-brand-')); dirs.push(d);
  const f = path.join(d, 'f'); writeFileSync(f, 'bytes'); writeFileSync(path.join(d, 'mark.svg'), mark);
  return { proof: 'b1', brand, preproduction: { concept: 'a', storyboard: 'b', animatic: 'c' }, takes: [{ id: 't', file: f, capability: 'video_generation' }], trims: [], narration: [], derived: [], plan: {}, rendererFile: f, markFile: path.join(d, 'mark.svg') };
};

describe('hybrid proofs are product-parametric and a KinoLog proof cannot silently get RecipeFix', () => {
  it('both existing proofs are RecipeFix proofs by declaration, not by a literal in the entrypoint', () => {
    expect([hybridBrand('a1'), hybridBrand('b1')]).toEqual(['recipefix', 'recipefix']);
    expect(EXPORTED).toBe(RECIPEFIX_ICON_SHA256);
  });
  it('the shot binding carries the proof\'s own brand and refuses to run without one', () => {
    expect(hybridShotBinding(inputs('kinolog', 'a kinolog mark'), RECIPEFIX_ICON_SHA256, TRUST).product.brand).toBe('kinolog');
    expect(hybridShotBinding(inputs('recipefix', 'x'), RECIPEFIX_ICON_SHA256, TRUST).product.brand).toBe('recipefix');
    expect(() => hybridShotBinding(inputs(undefined as never, 'x'))).toThrow(/refusing to default to any/);
  });
  it('a KinoLog binding that carries the RecipeFix mark is refused, and RecipeFix may carry it', () => {
    const i = inputs('kinolog', 'the RecipeFix mark bytes');
    const markHash = shaOfFile(i.markFile!);
    expect(() => hybridShotBinding(i, markHash)).toThrow(/kinolog binding carries the RecipeFix mark/); // the guard matches the mark by bytes
    expect(() => hybridShotBinding(i, 'f'.repeat(64), TRUST)).not.toThrow(); // a different mark is a different product's own
    expect(() => hybridShotBinding({ ...i, brand: 'recipefix' }, markHash, TRUST)).not.toThrow();
  });
  it('HybridFilm is RecipeFix art: the studio refuses it for another brand rather than rendering the RecipeFix look', () => {
    expect(() => assertCompositionBrand('kinolog', 'HybridFilm')).toThrow(BrandError);
    expect(() => assertCompositionBrand('recipefix', 'HybridFilm')).not.toThrow();
  });
});
