/**
 * Manual scripts that send a real post must honour the publishing switch.
 *
 * The worker's publish handler stops on `settings.publishing_enabled`; the
 * operator scripts called `adapter.publish` (or the provider's `/posts`)
 * directly and did not, so a script was a way around the kill switch. Source is
 * read rather than the scripts run: they need a live database and a real token.
 * What is asserted is a property of every script in the directory, including
 * ones that do not exist yet.
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCRIPTS = path.resolve(HERE, '../scripts');
const ROOT_SCRIPTS = path.resolve(HERE, '../../../scripts');

const withoutComments = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const read = (dir: string, file: string): string =>
  withoutComments(readFileSync(path.join(dir, file), 'utf8'));

describe('apps/worker/scripts that call adapter.publish', () => {
  const files = readdirSync(SCRIPTS).filter((f) => /\.mts$/.test(f));
  const publishing = files.filter((f) => /\.publish\(/.test(read(SCRIPTS, f)));

  it('finds the scripts it is meant to guard (a sweep that matches nothing proves nothing)', () => {
    expect([...publishing].sort()).toEqual([
      'tiktok-selfonly-test.mts',
      'youtube-private-test.mts',
      'youtube-variant-test.mts',
    ]);
  });

  it.each(['tiktok-selfonly-test.mts', 'youtube-private-test.mts', 'youtube-variant-test.mts'])(
    '%s calls assertPublishingOn before it opens a token or publishes',
    (file) => {
      const src = read(SCRIPTS, file);
      const gate = src.indexOf('await assertPublishingOn(pool)');
      expect(gate).toBeGreaterThan(-1);
      expect(gate).toBeLessThan(src.indexOf('openToken('));
      expect(gate).toBeLessThan(src.indexOf('.publish('));
    },
  );
});

describe('scripts/verify-provider.ts', () => {
  it('refuses --publish and --verify-platform unless publishing is on, before the first provider call', () => {
    const src = read(ROOT_SCRIPTS, 'verify-provider.ts');
    const gate = src.indexOf('await assertPublishingOn(pool)');
    expect(gate).toBeGreaterThan(-1);
    // Inside main(), and only on the two flags that send real posts.
    const guardLine = src.slice(Math.max(0, gate - 200), gate);
    expect(guardLine).toContain('allowPublish || verifyPlatformArg');
    // The first live call in main() is the connection check.
    expect(gate).toBeLessThan(src.indexOf("api('/users/me/accounts')"));
  });
});
