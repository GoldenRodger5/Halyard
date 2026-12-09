/**
 * Test helper: temp folders that are removed when the test file finishes.
 *
 * These suites used bare `mkdtempSync` and never removed anything, so every run
 * left folders behind in $TMPDIR (hundreds after a day of runs). Same remedy as
 * `qa/image.ts`: whoever makes the folder removes it.
 */
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll } from 'vitest';

const made: string[] = [];

afterAll(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

export function tmpDir(prefix: string): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), prefix));
  made.push(dir);
  return dir;
}
