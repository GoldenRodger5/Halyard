import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { makeRecipeNugget } from './recipeNugget.js';

function fixture(tamper: boolean) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'recipe-nugget-source-'));
  const bytes = Buffer.from('isolated fixture image bytes');
  const sha = createHash('sha256').update(bytes).digest('hex');
  const captures = [3, 4].map((id) => { const file = `web-${id}.png`; writeFileSync(path.join(root, file), bytes); return { id, file, sha256: tamper ? '0'.repeat(64) : sha }; });
  const manifest = path.join(root, 'captures.json');
  writeFileSync(manifest, JSON.stringify({ native: false, kind: 'isolated fixture', recipe: 'Crispy Gluten-Free Chicken Parmesan', sourceHead: 'fixture-only', limitations: ['No actual render or live qualification.'], captures }));
  const native = path.join(root, 'native.png'); writeFileSync(native, bytes);
  return { brand: 'recipefix' as const, capturesManifest: manifest, ingredientCapture: native, outDir: path.join(root, 'output') };
}

describe('source-bound recipe nugget', () => {
  it('refuses changed web image bytes before creating output', async () => {
    const opts = fixture(true);
    await expect(makeRecipeNugget(opts)).rejects.toThrow('Source capture changed');
    expect(existsSync(opts.outDir)).toBe(false);
  });
  it('refuses an unreviewed native image even when the web hashes match', async () => {
    const opts = fixture(false);
    await expect(makeRecipeNugget(opts)).rejects.toThrow('pinned reviewed example');
    expect(existsSync(opts.outDir)).toBe(false);
  });
});
