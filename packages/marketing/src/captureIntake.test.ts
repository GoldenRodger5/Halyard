import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { importCaptureSet } from './importCampaign.js';

const roots: string[] = [];
function fixture() {
  const root = mkdtempSync(path.join(os.tmpdir(), 'halyard-captures-')); roots.push(root);
  const source = path.join(root, 'source'); mkdirSync(source);
  const image = Buffer.from('fixture image bytes; not real product evidence');
  writeFileSync(path.join(source, 'capture.png'), image);
  const manifest = path.join(source, 'captures.json');
  writeFileSync(manifest, JSON.stringify({ kind: 'isolated-web-fixture', native: false, fixture: 'recorded-example', recipe: 'Fixture recipe', entitlement: 'fixture Plus', sourceHead: 'fixture-source', captures: [{ id: 1, file: 'capture.png', sha256: createHash('sha256').update(image).digest('hex') }], limitations: ['Not native or production qualification.'] }));
  return { source, manifest, out: path.join(root, 'imported') };
}
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

describe('product-owned capture intake', () => {
  it('preserves fixture/native limitations and cannot become a publishable post', async () => {
    const { manifest, out } = fixture(); const receipt = await importCaptureSet(manifest, { brand: 'recipefix', outDir: out });
    expect(receipt.native).toBe(false); expect(receipt.approved).toBe(0); expect(receipt.images).toHaveLength(1);
    expect(readFileSync(receipt.images[0]!.frozen)).toEqual(readFileSync(path.join(path.dirname(manifest), 'capture.png')));
    const record = JSON.parse(readFileSync(path.join(out, 'record/record.json'), 'utf8'));
    expect(record.posts).toEqual({}); expect(record.qa.passed).toBe(false);
    expect(record.disclosures.evidenceScope).toContain('Not native or production qualification.');
    expect(readFileSync(receipt.gallery, 'utf8')).toContain('Not native or production qualification.');
    expect(readFileSync(path.join(out, 'source-captures.json'))).toEqual(readFileSync(manifest));
  });
  it('refuses a changed source image before producing an intake receipt', async () => {
    const { manifest, source, out } = fixture(); writeFileSync(path.join(source, 'capture.png'), 'changed');
    await expect(importCaptureSet(manifest, { brand: 'recipefix', outDir: out })).rejects.toThrow(/integrity mismatch/);
    expect(existsSync(out)).toBe(false);
  });
});
