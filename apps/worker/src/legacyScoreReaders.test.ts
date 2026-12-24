/**
 * Owner decision 2026-12-08 (item 8): nothing may READ the legacy blended `performance_scores`
 * table. It is still written (by the scoring handler) and still exists, so this is a scan of the
 * shipped source: every code line that names the table must be the one INSERT, and the scan must
 * have looked at real files. Comments are stripped first, so a comment cannot satisfy or trip it.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const SKIP = new Set(['node_modules', '.next', 'dist', '.turbo']);

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) { sourceFiles(full, out); continue; }
    if (/\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) && !/testHelpers|types\.gen/.test(name)) out.push(full);
  }
  return out;
}
const stripComments = (s: string): string => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

describe('legacy performance_scores readers', () => {
  const files = [...sourceFiles(path.join(ROOT, 'apps')), ...sourceFiles(path.join(ROOT, 'packages')), ...sourceFiles(path.join(ROOT, 'scripts'))];
  const hits = files.flatMap((file) => stripComments(readFileSync(file, 'utf8')).split('\n')
    .filter((line) => /performance_scores/.test(line)).map((line) => ({ file: path.relative(ROOT, file), line: line.trim() })));

  it('scanned real source (a sweep that matched nothing proves nothing)', () => {
    expect(files.length).toBeGreaterThan(100);
    expect(files.some((f) => f.endsWith(path.join('handlers', 'newsletter.ts')))).toBe(true);
  });

  it('the only code that names the table is the scoring handler\'s one INSERT', () => {
    expect(hits).toEqual([{ file: path.join('apps', 'worker', 'src', 'handlers', 'index.ts'), line: expect.stringMatching(/^`insert into performance_scores/) }]);
  });

  it('each switched reader names the family table it now reads', () => {
    const read = (rel: string) => stripComments(readFileSync(path.join(ROOT, rel), 'utf8'));
    expect(read('apps/worker/src/handlers/concepts.ts')).toMatch(/from performance_family_scores where low_confidence is not true/);
    expect(read('apps/worker/src/handlers/newsletter.ts')).toMatch(/pf\.family = 'attention' and pf\.window_hours = \$4/);
    expect(read('apps/worker/src/historicalConversion.ts')).toMatch(/performance_family_scores/);
    expect(read('apps/web/src/lib/queries.ts')).toMatch(/performance_family_scores/);
  });

  it('the scan can fail: a reader line is flagged by the same pattern', () => {
    const reader = stripComments('const q = `select score from performance_scores`;');
    expect(/performance_scores/.test(reader)).toBe(true);
    expect(/^`insert into performance_scores/.test(reader.trim())).toBe(false);
  });
});
