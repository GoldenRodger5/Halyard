/** Genuine PostgreSQL marker alignment; mutation fixtures always roll back. */
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import type pg from 'pg';
import {afterAll,beforeAll,describe,expect,it} from 'vitest';
import {createIsolatedPool,databaseAvailable} from './testDb.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../..');
const alignment=readFileSync(path.join(root,'supabase/migrations/20261208003309_halyard_align_recorded_schema_marker_20261207.sql'),'utf8');
const available=await databaseAvailable(),d=available?describe:describe.skip;
let pool:pg.Pool;
d('recorded forward marker alignment',()=>{
 beforeAll(async()=>{pool=await createIsolatedPool('marker_alignment');},120_000);
 afterAll(async()=>{await pool?.end();});
 async function transaction(run:(client:pg.PoolClient)=>Promise<void>){const client=await pool.connect();try{await client.query('begin');await run(client);}finally{await client.query('rollback');client.release();}}
 it.each(['20261208001211','20261208003309'])('aligns only the known predecessor or own marker %s',async marker=>{
  await transaction(async client=>{await client.query('update schema_version set version=$1',[marker]);await client.query(alignment);
   expect((await client.query('select version from schema_version')).rows[0].version).toBe('20261208003309');});
 });
 it.each([
  ['higher marker',"update schema_version set version='20990101000000'",/unknown or higher marker/],
  ['non-bypassing service','alter role service_role nobypassrls',/API role boundary drift/],
  ['missing force','alter table public.halyard_spend_reservations no force row level security',/private table receipt drift/],
  ['public private-RPC grant','grant execute on function public.set_momentcircuit_vercel_bypass(text) to public',/private RPC receipt drift/],
  ['changed body',"create or replace function public.product_content_share(p_product_id text,p_persona text,p_days integer default 14)returns numeric language sql stable as $$select 0::numeric$$",/canonical product_content_share body drift/],
 ] as const)('rejects %s before advancing the marker',async(_name,setup,reason)=>{
  await transaction(async client=>{await client.query("update schema_version set version='20261208001211'");await client.query(setup);await expect(client.query(alignment)).rejects.toThrow(reason);});
 });
});
