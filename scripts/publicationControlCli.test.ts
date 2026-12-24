/**
 * The operator CLI must refuse an untrusted caller BEFORE it touches the database, and must work
 * with a named actor plus the server approval key. No Postgres: the pool is a fake that records
 * every query, so "refused before the database" is an assertion, not a hope.
 */
import { describe, expect, it } from 'vitest';
import type pg from 'pg';
import { OperatorAuthorityRefused } from '@halyard/core/operatorAuthority';
import { requireOwnerDeletionAuthorization } from '@halyard/core/publicationDeletionAuth';
import { runPublicationControl } from './publicationControlCli.js';

const KEY = 'k'.repeat(40);
const ROW = { id: 'pub-1', account_id: 'acct-1', platform: 'x', platform_post_id: '1900000000000000001' };

function fakePool(): { pool: pg.Pool; queries: string[] } {
  const queries: string[] = [];
  const pool = { query: async (sql: string) => { queries.push(sql); return { rows: [ROW] }; } } as unknown as pg.Pool;
  return { pool, queries };
}
const run = async (argv: string[], env: NodeJS.ProcessEnv) => {
  const f = fakePool(); const logs: string[] = [];
  const outcome = await runPublicationControl(argv, env, f.pool, { log: (m) => logs.push(m) }).then(() => null, (e: unknown) => e);
  return { ...f, logs, error: outcome as (Error & { code?: string }) | null };
};

describe('operator CLI authority', () => {
  it.each([
    ['no --by at all', ['reconcile', 'pub-1', '--decision', 'still_unknown'], 'actor_required'],
    ['an empty --by=', ['reconcile', 'pub-1', '--by=', '--decision', 'still_unknown'], 'actor_required'],
    ['--by admin', ['reconcile', 'pub-1', '--by', 'admin', '--decision', 'still_unknown'], 'actor_required'],
    ['--by human', ['reconcile', 'pub-1', '--by', 'human', '--decision', 'still_unknown'], 'actor_required'],
    ['--by system@example.test', ['reconcile', 'pub-1', '--by', 'system@example.test', '--decision', 'still_unknown'], 'actor_required'],
    ['a name that is not an email', ['authorize-delete', 'pub-1', '--by', 'Isaac'], 'actor_required'],
  ])('refuses %s before the database is touched', async (_label, argv, code) => {
    const r = await run(argv, { HALYARD_PUBLICATION_APPROVAL_KEY: KEY });
    expect(r.error).toBeInstanceOf(OperatorAuthorityRefused);
    expect(r.error?.code).toBe(code);
    expect(r.queries).toEqual([]);
  });

  it.each([
    ['no key', undefined],
    ['an empty key', ''],
    ['a key shorter than 32 bytes', 'short-key'],
  ])('refuses a named actor with %s, before the database is touched', async (_label, key) => {
    const r = await run(['replace', 'pub-1', '--by', 'owner@example.test', '--replacement', 'item-2', '--apply'], { HALYARD_PUBLICATION_APPROVAL_KEY: key });
    expect(r.error).toBeInstanceOf(OperatorAuthorityRefused);
    expect(r.error?.code).toBe('approval_key_required');
    expect(r.queries).toEqual([]);
  });

  it('with the key and a named actor, authorize-delete prints a signed authorization naming this exact post', async () => {
    const r = await run(['authorize-delete', 'pub-1', '--by', 'owner@example.test'], { HALYARD_PUBLICATION_APPROVAL_KEY: KEY });
    expect(r.error).toBeNull();
    expect(r.queries).toHaveLength(1);
    expect(r.logs).toHaveLength(1);
    const auth = JSON.parse(r.logs[0]!);
    expect(auth).toMatchObject({ publicationId: 'pub-1', accountId: 'acct-1', platform: 'x', platformPostId: '1900000000000000001', authorizedBy: 'owner@example.test' });
    // The printed authorization verifies against the same key, and against no other post.
    expect(() => requireOwnerDeletionAuthorization(auth, { publicationId: 'pub-1', accountId: 'acct-1', platform: 'x', platformPostId: '1900000000000000001' }, KEY)).not.toThrow();
    expect(() => requireOwnerDeletionAuthorization(auth, { publicationId: 'pub-1', accountId: 'acct-1', platform: 'x', platformPostId: '1900000000000000002' }, KEY)).toThrow(/different platformPostId/);
  });

  it('a dry run (no --apply) with a trusted authority writes nothing', async () => {
    const r = await run(['replace', 'pub-1', '--by', 'owner@example.test', '--replacement', 'item-2'], { HALYARD_PUBLICATION_APPROVAL_KEY: KEY });
    expect(r.error).toBeNull();
    expect(r.queries).toEqual([]);
    expect(r.logs[0]).toMatch(/^dry run: would record that item-2 replaces pub-1 by owner@example\.test/);
  });
});
