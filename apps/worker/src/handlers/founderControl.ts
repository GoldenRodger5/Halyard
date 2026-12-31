import { publishing as P } from '@halyard/core';
import type { Db } from './publishingStore.js';
export async function loadFounderControl(db:Db){await db.query('select id from publishing_control where id for update');await db.query('select id from settings where id for share');const{rows}=await db.query<P.FounderControlRow>(P.FOUNDER_CONTROL_READ_SQL);return P.founderControl(rows[0]);}
export async function founderPlacement(db:Db,id:string):Promise<boolean>{const{rows:[r]}=await db.query<{placement_key:string}>('select placement_key from publishing_placements where id=$1',[id]);return r?.placement_key.startsWith('founder:')??false;}
/** Additional portfolio cap; upstream immutable approval limits and platform rolling limits still apply. */
export async function founderCapHold(db:Db,id:string|null,max:number):Promise<boolean>{
 const{rows:[r]}=await db.query<{n:number}>(`select count(distinct p.id)::int as n from publishing_attempts t join publishing_placements p on p.id=t.placement_id
  where p.placement_key like 'founder:%' and t.created_at>$1::timestamptz-interval '24 hours' and ($2::uuid is null or p.id<>$2::uuid)`,[new Date().toISOString(),id]);
 return !r||r.n>=max;
}
export async function requireFounderAuthority(db:Db){const control=await loadFounderControl(db);if(control.hold||!control.authority)throw new Error(control.hold??'founder_lane_unconfigured');return control.authority;}
