import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { openStudio } from './studio.js';

it('stages usable fonts for original work without copying another brand mark', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'halyard-neutral-test-'));
  try {
    const studio = openStudio('original', 'neutral-test', '2026-12-04', root, { brand: 'recipefix', brandMark: false });
    expect(existsSync(path.join(studio.pub, 'fonts', 'Inter-Regular.woff'))).toBe(true);
    expect(existsSync(path.join(studio.pub, 'brand', 'recipefix-mark-512.png'))).toBe(false);
    expect(studio.assets).toEqual([]);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
