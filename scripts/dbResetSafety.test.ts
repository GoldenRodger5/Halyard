import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import path from 'node:path';

describe('local-only migration reset command', () => {
  it.each([{ flags: [] }, { flags: ['--fresh'] }])('rejects a remote target with localhost in its password before connecting, flags $flags', ({ flags }) => {
    const run = () => execFileSync(process.execPath, [path.resolve('node_modules/tsx/dist/cli.mjs'), 'scripts/db-reset.ts', ...flags], { encoding: 'utf8', env: { ...process.env, DATABASE_URL: 'postgres://fixture:localhost@must-not-resolve.invalid/fixture' }, timeout: 5000, stdio: 'pipe' });
    try { run(); throw new Error('Unsafe remote reset unexpectedly ran.'); }
    catch (error) { expect(String((error as { stderr?: unknown }).stderr)).toContain('explicit local PostgreSQL URL without query overrides'); }
  });
});
