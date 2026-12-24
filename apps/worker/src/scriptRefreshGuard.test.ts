/**
 * Manual diagnostic scripts must honour HALYARD_TOKEN_REFRESH=off.
 *
 * `refreshDueTokens` and the mid-publish retry both stop on the switch; two
 * scripts under `apps/worker/scripts` called `adapter.refresh` directly and did
 * not, so a development machine that had said "I do not own these tokens"
 * could still mint (and, for a rotating provider, invalidate) one by running
 * a diagnostic. Source is read rather than the scripts run: they need a live
 * database and a real token, and what is asserted is a property of every
 * script, including ones that do not exist yet.
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../scripts');

const withoutComments = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('manual scripts that call adapter.refresh', () => {
  const files = readdirSync(SCRIPTS).filter((f) => /\.mts$/.test(f));
  const refreshing = files.filter((f) =>
    /\.refresh\(/.test(withoutComments(readFileSync(path.join(SCRIPTS, f), 'utf8'))),
  );

  it('finds the scripts it is meant to guard (a sweep that matches nothing proves nothing)', () => {
    expect(refreshing.sort()).toEqual(['youtube-locate.mts', 'youtube-variant-test.mts']);
  });

  it.each(['youtube-locate.mts', 'youtube-variant-test.mts'])(
    '%s consults tokenRefreshDisabled before refreshing',
    (file) => {
      const src = withoutComments(readFileSync(path.join(SCRIPTS, file), 'utf8'));
      const check = src.indexOf('tokenRefreshDisabled(process.env)');
      const refresh = src.indexOf('.refresh(');
      expect(check).toBeGreaterThan(-1);
      expect(check).toBeLessThan(refresh);
    },
  );
});
