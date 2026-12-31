/** Owner-only authority, read from the existing private audit ledger; never from an intake request. */
import { createHash } from 'node:crypto';
import { DAY, ms, type PublishingAccount } from './types.js';
export const FOUNDER_CONTROL_ACTION = 'founder_execution_control';
export const FOUNDER_CONTROL_READ_SQL = `select c.mode,c.timezone, s.publishing_enabled,
 (select jsonb_agg(r) from (select actor,detail,created_at from audit_log
   where action='founder_execution_control' and entity_type='publishing_control'
   order by created_at desc,id desc limit 2) r) as authority_records
 from publishing_control c left join settings s on s.id where c.id`;
const formats: Record<string, readonly string[]> = { x:['text','image','video'], instagram:['image','video','carousel'], tiktok:['image','video','carousel'], youtube:['video'] };
const brands: Record<string,string> = { recipefix:'recipefix',wordcrag:'wordcrag',pantry:'pantrylark',plantrant:'plantrant' };
export interface FounderAuthority {
 schema:1; state:'enabled'; authorityId:string; ownerApprovalRef:string; authorizedAt:string; expiresAt:string; maxPer24h:number;
 accounts:Array<{brand:string;platform:string;providerAccountId:string;formats:string[]}>;
}
export interface FounderControlRow {mode?:string;timezone?:string;publishing_enabled?:boolean;authority_records?:Array<{actor:string;detail:unknown;created_at:string}>|null}
export interface FounderControl {authority:FounderAuthority|null;hold:string|null;state:string;configured:boolean}
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const instant=(v:unknown):v is string=>typeof v==='string'&&/(?:Z|[+-]\d\d:\d\d)$/.test(v)&&Number.isFinite(ms(v));
const identity=(v:unknown):v is string=>typeof v==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9:._/-]{7,240}$/.test(v)&&!/(pending|placeholder|unapproved)/i.test(v);
export function founderControl(row:FounderControlRow|undefined,now=new Date().toISOString()):FounderControl {
 const records=row?.authority_records??[], newest=records[0];
 const held=(hold:string,state='disabled'):FounderControl=>({authority:null,hold,state,configured:!!newest});
 if(!row?.publishing_enabled)return held('founder_global_publishing_stop');
 if(!['observe','manage'].includes(row.mode??''))return held('founder_emergency_mode');
 if(!newest)return held('founder_lane_unconfigured');
 if(newest.actor!=='human'||!instant(newest.created_at)||ms(newest.created_at)>ms(now)||records[1]?.created_at===newest.created_at)return held('founder_authority_record_invalid');
 const p=newest.detail;
 if(!record(p)||p.schema!==1)return held('founder_authority_invalid');
 if(['disabled','blocked','stopped','recover'].includes(String(p.state)))return held('founder_authority_'+p.state,String(p.state));
 const keys=['schema','state','authorityId','ownerApprovalRef','authorizedAt','expiresAt','maxPer24h','accounts'];
 if(p.state!=='enabled'||Object.keys(p).some(k=>!keys.includes(k))||!identity(p.authorityId)||!identity(p.ownerApprovalRef)
  ||!instant(p.authorizedAt)||!instant(p.expiresAt)||ms(p.authorizedAt)>ms(now)||ms(p.expiresAt)<=ms(p.authorizedAt)||ms(p.expiresAt)-ms(p.authorizedAt)>31*DAY
  ||!Number.isInteger(p.maxPer24h)||Number(p.maxPer24h)<1||Number(p.maxPer24h)>5||!Array.isArray(p.accounts)||!p.accounts.length||p.accounts.length>32)return held('founder_authority_invalid');
 if(ms(p.expiresAt)<=ms(now))return held('founder_authority_expired');
 const seen=new Set<string>();
 for(const a of p.accounts){
  if(!record(a)||Object.keys(a).some(k=>!['brand','platform','providerAccountId','formats'].includes(k))||typeof a.brand!=='string'||!Object.hasOwn(brands,a.brand)
   ||typeof a.platform!=='string'||!Object.hasOwn(formats,a.platform)||typeof a.providerAccountId!=='string'||!/^[a-zA-Z0-9:_-]{1,100}$/.test(a.providerAccountId)
   ||seen.has(a.providerAccountId)||!Array.isArray(a.formats)||!a.formats.length||new Set(a.formats).size!==a.formats.length||a.formats.some(f=>!formats[a.platform as string]!.includes(String(f))))return held('founder_authority_scope_invalid');
  seen.add(a.providerAccountId);
 }
 return {authority:p as unknown as FounderAuthority,hold:null,state:'enabled',configured:true};
}
export function founderAuthorityAllows(a:FounderAuthority,account:PublishingAccount,format?:string):boolean {
 return account.provider==='blotato'&&account.active&&account.health==='healthy'&&a.accounts.some(s=>s.providerAccountId===account.providerAccountId&&s.platform===account.platform&&brands[s.brand]===account.brand&&(!format||s.formats.includes(format)));
}
export const founderAuthorityDigest=(a:FounderAuthority):string=>createHash('sha256').update(JSON.stringify(a)).digest('hex');
export function founderControlSummary(c:FounderControl){return{enabled:!c.hold,state:c.state,hold:c.hold,configured:c.configured,authorityId:c.authority?.authorityId??null,expiresAt:c.authority?.expiresAt??null,maxPer24h:c.authority?.maxPer24h??null,accountScopeCount:c.authority?.accounts.length??0};}
