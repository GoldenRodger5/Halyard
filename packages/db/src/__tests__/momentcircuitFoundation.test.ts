import { readFileSync } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createIsolatedPool, databaseAvailable } from './testDb.js';

const available = await databaseAvailable();
const d = available ? describe : describe.skip;
let pool: pg.Pool;
const foundation = path.resolve(__dirname, '../../../../supabase/migrations/20261003000000_momentcircuit_foundation_recovered.sql');
const marker = path.resolve(__dirname, '../../../../supabase/migrations/20261202220319_h0_schema_marker_and_spend_rls.sql');
const spend = path.resolve(__dirname, '../../../../supabase/migrations/20261002222100_halyard_global_daily_spend_cap.sql');

async function rollbackFixture(run: (client: pg.PoolClient) => Promise<void>) {
  const client = await pool.connect();
  try { await client.query('begin'); await run(client); }
  finally { await client.query('rollback'); client.release(); }
}

d('recovered real MomentCircuit foundation', () => {
  beforeAll(async () => { pool = await createIsolatedPool('mc_foundation', 2); }, 180_000);
  afterAll(async () => { await pool?.end(); });

  it('qualifies with real function-body validation enabled', async () => {
    expect((await pool.query('show check_function_bodies')).rows[0]?.check_function_bodies).toBe('on');
  });

  it.each(['campaign_contract_id', 'ready_inventory_id', 'v4_ready_asset_id'])(
    'keeps the genuine %s foreign key instead of accepting a placeholder reference', async column => {
      await expect(pool.query(`insert into public.momentcircuit_horizon_actions
        (action_key, generation, platform, action_type, ${column}) values ($1, 1, 'tiktok', 'QUALIFICATION_ONLY', $2)`,
      [randomUUID(), randomUUID()])).rejects.toMatchObject({ code: '23503' });
    },
  );

  it('the real trend guard refuses a completion transition without a current signal', async () => {
    const key = randomUUID();
    await pool.query(`insert into public.momentcircuit_horizon_actions
      (action_key, generation, platform, action_type) values ($1, 1, 'tiktok', 'REFRESH_TREND_SIGNAL')`, [key]);
    const result = await pool.query(`update public.momentcircuit_horizon_actions set state='DONE'
      where action_key=$1 returning state, last_error`, [key]);
    expect(result.rows).toEqual([{ state: 'PENDING', last_error: 'TREND_DONE_WITHOUT_CURRENT_SIGNAL' }]);
  });

  it('the original idempotency trigger retains a completed action on replay', async () => {
    const key = randomUUID();
    await pool.query(`insert into public.momentcircuit_horizon_actions
      (action_key, generation, platform, action_type, state) values ($1, 1, 'tiktok', 'QUALIFICATION_ONLY', 'DONE')`, [key]);
    await pool.query(`insert into public.momentcircuit_horizon_actions
      (action_key, generation, platform, action_type, state) values ($1, 2, 'tiktok', 'QUALIFICATION_ONLY', 'PENDING')`, [key]);
    expect((await pool.query('select state, generation::text as generation from public.momentcircuit_horizon_actions where action_key=$1', [key])).rows)
      .toEqual([{ state: 'DONE', generation: '2' }]);
  });

  it('a role without application grants cannot read rows or execute service-only helpers', async () => {
    const client = await pool.connect();
    try {
      await client.query('set role pg_read_all_stats');
      await expect(client.query('select id from public.momentcircuit_horizon_actions')).rejects.toMatchObject({ code: '42501' });
      await expect(client.query('select public.momentcircuit_renderer_base_url()')).rejects.toMatchObject({ code: '42501' });
    } finally { await client.query('reset role'); client.release(); }
  });

  it('replaying the same recovery preserves rows and definitions', async () => {
    const before = (await pool.query('select pg_get_functiondef(\'public.momentcircuit_renderer_base_url()\'::regprocedure) as definition')).rows[0]?.definition;
    const count = (await pool.query('select count(*)::text as n from public.momentcircuit_horizon_actions')).rows[0]?.n;
    await pool.query(readFileSync(foundation, 'utf8'));
    expect((await pool.query('select pg_get_functiondef(\'public.momentcircuit_renderer_base_url()\'::regprocedure) as definition')).rows[0]?.definition).toBe(before);
    expect((await pool.query('select count(*)::text as n from public.momentcircuit_horizon_actions')).rows[0]?.n).toBe(count);
  });

  it('unknown newer function definitions stop recovery without being overwritten', async () => {
    const original = (await pool.query('select pg_get_functiondef(\'public.momentcircuit_renderer_base_url()\'::regprocedure) as definition')).rows[0]?.definition;
    const count = (await pool.query('select count(*)::text as n from public.momentcircuit_horizon_actions')).rows[0]?.n;
    try {
      await pool.query("create or replace function public.momentcircuit_renderer_base_url() returns text language sql as $$select 'local-newer-definition'::text$$");
      await expect(pool.query(readFileSync(foundation, 'utf8'))).rejects.toThrow('Unrecognized recovered MC function; preserved for review: public.momentcircuit_renderer_base_url()');
      expect((await pool.query('select public.momentcircuit_renderer_base_url() as value')).rows[0]?.value).toBe('local-newer-definition');
      expect((await pool.query('select count(*)::text as n from public.momentcircuit_horizon_actions')).rows[0]?.n).toBe(count);
    } finally { await pool.query(original); }
  });

  it('rejects a same-name constraint with a different guarantee', async () => rollbackFixture(async client => {
    await client.query('alter table public.momentcircuit_horizon_actions drop constraint momentcircuit_horizon_actions_campaign_contract_id_fkey');
    await client.query('alter table public.momentcircuit_horizon_actions add constraint momentcircuit_horizon_actions_campaign_contract_id_fkey check (campaign_contract_id is null)');
    await expect(client.query(readFileSync(foundation, 'utf8'))).rejects.toThrow('Recovered MC constraint differs: momentcircuit_horizon_actions_campaign_contract_id_fkey');
  }));

  it.each(['wrong-definition', 'disabled'])('rejects a %s same-name completion trigger', async mode => rollbackFixture(async client => {
    if (mode === 'disabled') await client.query('alter table public.momentcircuit_horizon_actions disable trigger trg_momentcircuit_trend_action_completion');
    else {
      await client.query('drop trigger trg_momentcircuit_trend_action_completion on public.momentcircuit_horizon_actions');
      await client.query('create trigger trg_momentcircuit_trend_action_completion before update of state on public.momentcircuit_horizon_actions for each row execute function public.momentcircuit_guard_trend_action_completion()');
    }
    await expect(client.query(readFileSync(foundation, 'utf8'))).rejects.toThrow('Recovered MC trigger differs or is disabled: trg_momentcircuit_trend_action_completion');
  }));

  it('rejects a same-name index that no longer indexes the intended fields', async () => rollbackFixture(async client => {
    await client.query('drop index public.momentcircuit_render_jobs_status_created_idx');
    await client.query('create index momentcircuit_render_jobs_status_created_idx on public.momentcircuit_render_jobs(created_at)');
    await expect(client.query(readFileSync(foundation, 'utf8'))).rejects.toThrow('Recovered MC index differs or is invalid: momentcircuit_render_jobs_status_created_idx');
  }));

  it('rejects an overbroad same-name policy', async () => rollbackFixture(async client => {
    await client.query('alter policy admin_all on public.momentcircuit_render_jobs using(true) with check(true)');
    await expect(client.query(readFileSync(foundation, 'utf8'))).rejects.toThrow('Recovered MC policy differs: momentcircuit_render_jobs.admin_all');
  }));

  it('does not advance the schema marker when a foundation target is missing', async () => rollbackFixture(async client => {
    await client.query('alter table public.momentcircuit_horizon_actions rename to qualification_missing_target');
    await expect(client.query(readFileSync(marker, 'utf8'))).rejects.toThrow('Recovered MC foundation incomplete: 49 of 50 tables');
  }));

  it('refuses FORCE with an unreviewed non-BYPASS owner rather than adding a true owner policy', async () => rollbackFixture(async client => {
    await client.query('alter table public.momentcircuit_horizon_actions owner to pg_read_all_stats');
    await expect(client.query(readFileSync(marker, 'utf8'))).rejects.toThrow('lacks BYPASSRLS; review runtime privileges before FORCE');
  }));

  it('FORCE denies a non-BYPASS table owner even when ownership grants table access', async () => rollbackFixture(async client => {
    await client.query(`insert into public.momentcircuit_horizon_actions
      (action_key,generation,platform,action_type) values($1,1,'tiktok','QUALIFICATION_ONLY')`, [randomUUID()]);
    expect(Number((await client.query('select count(*) as n from pg_policies where policyname=\'halyard_mc_owner_access\'')).rows[0]?.n)).toBe(0);
    await client.query('alter table public.momentcircuit_horizon_actions owner to pg_read_all_stats');
    await client.query('set role pg_read_all_stats');
    try {
      expect((await client.query("select has_table_privilege(current_user,'public.momentcircuit_horizon_actions','SELECT') as allowed")).rows[0]?.allowed).toBe(true);
      expect(Number((await client.query('select count(*) as n from public.momentcircuit_horizon_actions')).rows[0]?.n)).toBe(0);
    } finally { await client.query('reset role'); }
  }));

  it.each([0, 5])('replaying the spend migration never raises an existing $%s cap', async cap => rollbackFixture(async client => {
    await client.query('update public.settings set daily_budget_usd=$1 where id=true', [cap]);
    await client.query(readFileSync(spend, 'utf8'));
    expect(Number((await client.query('select daily_budget_usd from public.settings where id=true')).rows[0]?.daily_budget_usd)).toBe(cap);
    expect((await client.query('select public.halyard_spend_status() as status')).rows[0]?.status?.effective_limit_usd).toBe(cap);
  }));

  it('the forward migration repairs the known legacy definer check without accessing Vault', async () => rollbackFixture(async client => {
    await client.query(readFileSync(path.join(__dirname, 'fixtures/legacy-mc-bypass.sql'), 'utf8'));
    await client.query(readFileSync(marker, 'utf8'));
    await expect(client.query('select public.set_momentcircuit_vercel_bypass(null)')).rejects.toMatchObject({ code: '22023', message: 'bypass_value_required' });
  }));

  it.each([
    'alter table public.momentcircuit_ai_qc_reports alter column created_at drop not null',
    'alter table public.momentcircuit_ai_qc_reports alter column created_at set default now() + interval \'1 day\'',
    'alter table public.momentcircuit_ai_qc_reports alter column created_at type timestamp using created_at::timestamp',
  ])('refuses pre-existing column drift: %s', async sql => rollbackFixture(async client => {
    await client.query(sql);
    await expect(client.query(readFileSync(foundation, 'utf8'))).rejects.toThrow('Recovered column definition drift');
  }));

  it.each([
    ['SECURITY INVOKER', 'security-invoker'],
    ["SET search_path = 'public'", 'altered-search-path'],
    ['OWNER TO pg_read_all_stats', 'unprivileged-owner'],
  ])('the forward repair preserves a known body with %s metadata (%s)', async (alteration) => rollbackFixture(async client => {
    await client.query(`alter function public.set_momentcircuit_vercel_bypass(text) ${alteration}`);
    const before = (await client.query(`select pg_get_functiondef(p.oid) as definition, p.proowner
      from pg_proc p where p.oid='public.set_momentcircuit_vercel_bypass(text)'::regprocedure`)).rows[0];
    await client.query('savepoint refused_marker');
    await expect(client.query(readFileSync(marker, 'utf8'))).rejects.toThrow('Unrecognized credential operator metadata or owner; preserved for review');
    await client.query('rollback to savepoint refused_marker');
    const after = (await client.query(`select pg_get_functiondef(p.oid) as definition, p.proowner
      from pg_proc p where p.oid='public.set_momentcircuit_vercel_bypass(text)'::regprocedure`)).rows[0];
    expect(after).toEqual(before);
  }));

  it('the forward repair preserves an unrecognized newer credential operator', async () => rollbackFixture(async client => {
    await client.query('create or replace function public.set_momentcircuit_vercel_bypass(secret_value text) returns void language plpgsql as $$begin return; end$$');
    await expect(client.query(readFileSync(marker, 'utf8'))).rejects.toThrow('Unrecognized credential operator implementation; preserved for review');
  }));
});
