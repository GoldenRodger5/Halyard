/** Real PostgreSQL forward compatibility boundary; no credentials/provider calls. */
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import type pg from 'pg';
import {afterAll,beforeAll,describe,expect,it} from 'vitest';
import {createIsolatedPool,databaseAvailable} from './testDb.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../..');
const forward=readFileSync(path.join(root,'supabase/migrations/20261208002821_halyard_forward_compatibility_20261207.sql'),'utf8');
const available=await databaseAvailable(),d=available?describe:describe.skip;
let pool:pg.Pool;
d('guarded hosted forward compatibility',()=>{
 beforeAll(async()=>{// The guard pins the canonical schema as it stood at marker 20261208003309, the
 // state it was qualified against on the hosted database. Later migrations add
 // columns legitimately, so the replay is built through that marker only.
 pool=await createIsolatedPool('forward_compatibility',12,{through:'20261208003309'});},120_000);
 afterAll(async()=>{await pool?.end();});
 async function transaction(run:(client:pg.PoolClient)=>Promise<void>){const client=await pool.connect();try{await client.query('begin');
  // Exercise the already-applied predecessor phase before marker alignment.
  await client.query("update schema_version set version='20261208001211'");await run(client);}finally{await client.query('rollback');client.release();}}
 it('is repeatable on the genuine fresh schema, preserving private RPC and live-hook boundaries',async()=>{
  await transaction(async client=>{await client.query(forward);
   expect((await client.query('select version from schema_version')).rows[0].version).toBe('20261208001211');
   expect((await client.query("select count(*)::int as n from pg_trigger where tgrelid='public.momentcircuit_render_jobs'::regclass and tgname in('momentcircuit_render_job_insert','momentcircuit_render_job_retry')")).rows[0].n).toBe(0);
   await client.query('set local role service_role');await client.query('select 1 from public.momentcircuit_source_manifests limit 0');
   await expect(client.query("select public.set_momentcircuit_vercel_bypass('')")).rejects.toMatchObject({code:'22023'});
  });
 });
 it.each([
  ['unknown marker',"update schema_version set version='20990101000000'",/unknown schema marker/],
  ['non-bypassing service','alter role service_role nobypassrls',/service_role BYPASSRLS/],
  ['unexpected disabled RLS','alter table public.halyard_spend_reservations disable row level security',/unrecognized disabled private RLS/],
  ['unknown column','alter table public.products add column unreviewed_forward_probe text',/canonical columns drift/],
  ['unknown RPC body',"create or replace function public.product_content_share(p_product_id text,p_persona text,p_days integer default 14)returns numeric language sql stable as $$select 0::numeric$$",/RPC metadata|unrecognized/],
  ['public private-RPC grant','grant execute on function public.set_momentcircuit_vercel_bypass(text) to public',/unexpected private RPC access/],
  ['unknown legacy hook',"create trigger momentcircuit_render_job_insert after update on public.momentcircuit_render_jobs for each row execute function public.invoke_momentcircuit_render_job()",/unrecognized legacy render trigger/],
 ] as const)('rejects %s without advancing the marker',async(_name,setup,reason)=>{
  await transaction(async client=>{await client.query(setup);await expect(client.query(forward)).rejects.toThrow(reason);});
 });
});
