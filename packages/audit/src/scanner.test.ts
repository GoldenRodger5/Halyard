import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { collectSourceFiles } from './scanner.js';

it('excludes direct and nested isolated Next output without dropping real similarly named source', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'halyard-scanner-build-'));
  const put = (file: string) => {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), 'export function visible() {}');
  };
  try {
    for (const dir of ['.next', '.next-codex-isolated', 'dist', 'node_modules']) {
      put(`app/${dir}/compiled.ts`);
      put(`app/${dir}/types/nested.ts`);
    }
    put('app/src/real.ts');
    put('app/src/.next-named-source.ts');
    put('app/.nextish/real.ts');
    expect(collectSourceFiles(root, ['app']).sort()).toEqual([
      'app/.nextish/real.ts', 'app/src/.next-named-source.ts', 'app/src/real.ts',
    ]);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
