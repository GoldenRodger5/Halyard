/**
 * The typed-outcome migration (20261208170000), its rollback, and the rule that no migration after
 * 20261208003309 may call the global RLS helper.
 *
 * Why that rule: `public.apply_admin_rls()` enables and FORCES RLS and adds an `admin_all` policy on
 * EVERY public table that lacks it. On the hosted database that is 28 `momentcircuit_*` tables no
 * Halyard migration owns. The staged test below proves it with a stray table: a migration run after the
 * helper was removed must leave it alone, and must still protect the tables it owns.
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TEST_DATABASE_URL, databaseAvailable } from './testDb.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const MIGRATIONS = path.join(ROOT, 'supabase/migrations');
const ROLLBACK = path.join(ROOT, 'docs/production/HALYARD_TYPED_OUTCOME_ROLLBACK_20261208.sql');
const FLOOR = '20261208003309';
const WINDOWS = '20261208150000_halyard_metric_windows_and_families.sql';
const TYPED = '20261208170000_halyard_typed_publication_outcome.sql';

const files = readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql')).sort();
const sql = (file: string) => readFileSync(path.join(MIGRATIONS, file), 'utf8');
/** SQL with line and block comments removed, so prose that names the helper is not a call. */
export const withoutComments = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/--[^\n]*/g, '');
export const callsGlobalRls = (text: string): boolean => /\bapply_admin_rls\s*\(/i.test(withoutComments(text));
const version = (f: string) => /^(\d{14})_/.exec(f)?.[1] ?? null;

describe('no migration after 20261208003309 calls apply_admin_rls()', () => {
  const later = files.filter((f) => (version(f) ?? '0') > FLOOR);
  it('scans the migrations that follow the floor, including the two this work owns', () => {
    expect(later).toContain(WINDOWS);
    expect(later).toContain(TYPED);
    expect(later.length).toBeGreaterThanOrEqual(2);
  });
  it.each(later)('%s does not call it', (file) => {
    expect(callsGlobalRls(sql(file))).toBe(false);
  });
  it('the detector itself sees a real call, ignores a comment that names it, and ignores a string-free mention', () => {
    expect(callsGlobalRls('select public.apply_admin_rls();')).toBe(true);
    expect(callsGlobalRls('SELECT   public.APPLY_ADMIN_RLS ( );')).toBe(true);
    expect(callsGlobalRls('-- select public.apply_admin_rls();\nselect 1;')).toBe(false);
    expect(callsGlobalRls('/* public.apply_admin_rls() */ select 1;')).toBe(false);
  });
  it('earlier migrations still do (the rule starts at the floor, it does not rewrite history)', () => {
    expect(files.filter((f) => (version(f) ?? '0') <= FLOOR || version(f) === null).some((f) => callsGlobalRls(sql(f)))).toBe(true);
  });
});

const available = await databaseAvailable();
const d = available ? describe : describe.skip;
const DB = 'halyard_t_control2_staged';
let admin: pg.Client;
let client: pg.Client;

async function applyUpTo(predicate: (f: string) => boolean): Promise<void> {
  for (const f of files.filter(predicate)) await client.query(sql(f));
}

d('the typed-outcome migration on a staged database', () => {
  beforeAll(async () => {
    admin = new pg.Client({ connectionString: TEST_DATABASE_URL });
    await admin.connect();
    await admin.query(`drop database if exists ${DB} with (force)`);
    await admin.query(`create database ${DB}`);
    const url = new URL(TEST_DATABASE_URL); url.pathname = `/${DB}`;
    client = new pg.Client({ connectionString: url.toString() });
    await client.connect();
    // Everything up to the floor, then a table nobody here owns, as the hosted database has 28 of.
    await applyUpTo((f) => (version(f) ?? '0') <= FLOOR);
    await client.query(`create table public.momentcircuit_probe (id int primary key, note text)`);
    await client.query(`insert into public.momentcircuit_probe values (1, 'not ours')`);
  }, 240_000);
  afterAll(async () => {
    await client?.end();
    await admin?.query(`drop database if exists ${DB} with (force)`);
    await admin?.end();
  });

  const rls = async (table: string) => (await client.query<{ relrowsecurity: boolean; relforcerowsecurity: boolean }>(
    `select relrowsecurity, relforcerowsecurity from pg_class where oid = $1::regclass`, [`public.${table}`])).rows[0]!;
  const policies = async (table: string) => (await client.query<{ policyname: string }>(`select policyname from pg_policies where schemaname = 'public' and tablename = $1`, [table])).rows.map((r) => r.policyname);

  let legacy: { raw: Record<string, unknown>; ids: Record<string, string> };

  it('the windows migration protects ONLY its own two tables and leaves a table it does not own alone', async () => {
    const before = await rls('momentcircuit_probe');
    await client.query(sql(WINDOWS));
    expect(await rls('momentcircuit_probe')).toEqual(before);
    expect(before).toEqual({ relrowsecurity: false, relforcerowsecurity: false });
    expect(await policies('momentcircuit_probe')).toEqual([]);
    for (const t of ['post_metric_unavailable', 'performance_family_scores']) {
      expect(await rls(t)).toEqual({ relrowsecurity: true, relforcerowsecurity: true });
      expect(await policies(t)).toEqual(['admin_all']);
      for (const role of ['anon', 'authenticated']) {
        expect((await client.query(`select has_table_privilege($1, $2, 'select') as ok`, [role, `public.${t}`])).rows[0].ok).toBe(false);
      }
    }
  });

  it('seeds publications as they were BEFORE typed outcomes, with an audit row to prove nothing rewrites it', async () => {
    await client.query(`insert into products (id, name, connector_type) values ('recipefix','RecipeFix','none') on conflict do nothing`);
    const acct = (await client.query(`insert into social_accounts (product_id, platform, persona, handle) values ('recipefix','x','brand','@brand') returning id`)).rows[0].id as string;
    const ids: Record<string, string> = {};
    const mk = async (name: string, status: string, pub: { mode?: string; postId?: string | null; publishedAt?: string | null; needs?: boolean; raw?: unknown }) => {
      const item = (await client.query(`insert into content_items (product_id, account_id, platform, persona, format, category, body, status) values ('recipefix', $1, 'x','brand','text','education', $2, $3) returning id`, [acct, `body ${name}`, status])).rows[0].id as string;
      ids[name] = (await client.query(
        `insert into publications (content_item_id, account_id, platform, publish_mode, platform_post_id, published_at, needs_reconciliation, raw_response)
         values ($1, $2, 'x', $3, $4, $5::timestamptz, $6, $7::jsonb) returning id`,
        [item, acct, pub.mode ?? 'direct', pub.postId ?? null, pub.publishedAt ?? null, pub.needs ?? false, pub.raw === undefined ? null : JSON.stringify(pub.raw)])).rows[0].id as string;
    };
    await mk('unknown', 'publishing', { needs: true, raw: { outcome: 'unknown', idempotencyKey: 'k1', reason: 'timeout' } });
    await mk('notpub', 'failed', { raw: { outcome: 'not_published', reconciliation: { by: 'o@example.test' } } });
    await mk('deleted', 'published', { postId: 'p-del', publishedAt: '2026-12-01T10:00:00Z', raw: { outcome: 'deleted', deletion: { by: 'o@example.test', at: '2026-12-03T09:30:00.000Z', via: 'provider_api' } } });
    await mk('deletednoat', 'published', { postId: 'p-del2', publishedAt: '2026-12-01T10:00:00Z', raw: { outcome: 'deleted' } });
    await mk('published', 'published', { postId: 'p-live', publishedAt: '2026-12-02T10:00:00Z', raw: { id: 'provider-body' } });
    await mk('pending', 'publishing', { postId: 'sub-123', publishedAt: null, raw: { postSubmissionId: 'sub-123' } });
    await mk('receipt', 'awaiting_manual_publish', { mode: 'direct', raw: { receipt: 'rcpt-9', delivery: 'draft' } });
    await mk('bare', 'failed', { raw: null });
    await mk('malformed', 'publishing', { needs: true, raw: { data: {} } });
    await client.query(`insert into audit_log (actor, action, entity_type, entity_id, detail) values ('worker','publish_outcome_unknown','content_item', (select content_item_id from publications where id = $1), '{"k":1}'::jsonb)`, [ids.unknown]);
    const raw = Object.fromEntries((await client.query(`select id, raw_response from publications`)).rows.map((r) => [r.id, r.raw_response]));
    legacy = { raw, ids };
    expect(Object.keys(ids)).toHaveLength(9);
  });

  it('applies the typed-outcome migration, and a second time (idempotent)', async () => {
    await client.query(sql(TYPED));
    await client.query(sql(TYPED));
    expect((await client.query('select version from schema_version')).rows[0].version).toBe('20261208170000');
  });

  it('backfilled the typed state from raw_response and the row\'s own columns, and rewrote none of raw_response or audit_log', async () => {
    const rows = Object.fromEntries((await client.query(`select id, outcome, submission_id, deleted_at, deleted_by, raw_response from publications`)).rows.map((r) => [r.id, r]));
    const at = (name: string) => rows[legacy.ids[name]!];
    expect(at('unknown')).toMatchObject({ outcome: 'unknown', submission_id: null, deleted_at: null });
    expect(at('notpub').outcome).toBe('not_published');
    expect(at('deleted')).toMatchObject({ outcome: 'deleted', deleted_by: 'o@example.test' });
    expect(new Date(at('deleted').deleted_at).toISOString()).toBe('2026-12-03T09:30:00.000Z');
    expect(at('deletednoat')).toMatchObject({ outcome: 'deleted', deleted_by: 'unrecorded' });
    expect(at('deletednoat').deleted_at).not.toBeNull();
    expect(at('published')).toMatchObject({ outcome: 'published', submission_id: null });
    expect(at('pending')).toMatchObject({ outcome: 'pending', submission_id: 'sub-123' });
    expect(at('receipt')).toMatchObject({ outcome: null, submission_id: 'rcpt-9' });
    expect(at('bare').outcome).toBeNull();
    expect(at('malformed').outcome).toBe('unknown');
    for (const [id, raw] of Object.entries(legacy.raw)) expect(rows[id].raw_response).toEqual(raw);
    expect((await client.query(`select count(*)::int as n, bool_and(detail = '{"k":1}'::jsonb) as same from audit_log where action = 'publish_outcome_unknown'`)).rows[0]).toEqual({ n: 1, same: true });
  });

  it('protects the one table it creates, and still leaves the stray table alone', async () => {
    expect(await rls('publication_delete_attempts')).toEqual({ relrowsecurity: true, relforcerowsecurity: true });
    expect(await policies('publication_delete_attempts')).toEqual(['admin_all']);
    for (const role of ['anon', 'authenticated']) {
      expect((await client.query(`select has_table_privilege($1, 'public.publication_delete_attempts', 'select') as ok`, [role])).rows[0].ok).toBe(false);
    }
    expect(await rls('momentcircuit_probe')).toEqual({ relrowsecurity: false, relforcerowsecurity: false });
    expect(await policies('momentcircuit_probe')).toEqual([]);
  });

  it('enforces one delete in flight per publication and a nonce that can be spent once', async () => {
    const pub = legacy.ids.published!;
    const acct = (await client.query('select account_id from publications where id = $1', [pub])).rows[0].account_id;
    const insert = (nonce: string, state: string) => client.query(
      `insert into publication_delete_attempts (publication_id, nonce, account_id, platform, platform_post_id, state, authorized_by, requested_by, authorization_expires_at)
       values ($1, $2, $3, 'x', 'p-live', $4, 'o@example.test', 'o@example.test', now())`, [pub, nonce, acct, state]);
    await insert('n1', 'requested');
    await expect(insert('n2', 'requested')).rejects.toThrow(/publication_delete_one_in_flight/);
    await client.query(`update publication_delete_attempts set state = 'failed' where nonce = 'n1'`);
    await expect(insert('n1', 'requested')).rejects.toThrow(/publication_delete_attempts_nonce_key/);
    await insert('n3', 'requested');
    await client.query(`delete from publication_delete_attempts`);
  });

  it('the rollback file removes only what the migration added, keeps raw_response and audit_log, and restores the marker', async () => {
    await client.query('begin');
    try {
      await client.query(readFileSync(ROLLBACK, 'utf8').replace(/^\s*begin;\s*$/im, '').replace(/^\s*commit;\s*$/im, ''));
      const cols = (await client.query(`select column_name from information_schema.columns where table_schema = 'public' and table_name = 'publications' and column_name in ('outcome','submission_id','deleted_at','deleted_by')`)).rows;
      expect(cols).toEqual([]);
      expect((await client.query(`select column_name from information_schema.columns where table_name = 'content_items' and column_name = 'replaces_publication_id'`)).rows).toEqual([]);
      expect((await client.query(`select to_regclass('public.publication_delete_attempts') as t`)).rows[0].t).toBeNull();
      expect((await client.query('select version from schema_version')).rows[0].version).toBe('20261208150000');
      const rows = Object.fromEntries((await client.query(`select id, raw_response from publications`)).rows.map((r) => [r.id, r.raw_response]));
      expect(rows).toEqual(legacy.raw);
      expect((await client.query(`select count(*)::int as n from audit_log where action = 'publish_outcome_unknown'`)).rows[0].n).toBe(1);
      expect(await rls('post_metric_unavailable')).toEqual({ relrowsecurity: true, relforcerowsecurity: true });
      expect(await rls('momentcircuit_probe')).toEqual({ relrowsecurity: false, relforcerowsecurity: false });
    } finally { await client.query('rollback'); }
  });

  it('is a complete rollback: applying the migration again after it works', async () => {
    await client.query('begin');
    try {
      await client.query(readFileSync(ROLLBACK, 'utf8').replace(/^\s*begin;\s*$/im, '').replace(/^\s*commit;\s*$/im, ''));
      await client.query(sql(TYPED));
      expect((await client.query(`select outcome from publications where id = $1`, [legacy.ids.unknown])).rows[0].outcome).toBe('unknown');
    } finally { await client.query('rollback'); }
  });
});
