/** Real Halyard handlers/database, fixture-only Founder/provider. No production claims or posts. */
import type pg from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { publishing as P } from '@halyard/core';
import { createIsolatedPool, databaseAvailable } from '../../../packages/db/src/__tests__/testDb.js';
import { testContext } from './testContext.js';
import type { Job } from './poller.js';
import { syncPublishingHandler } from './handlers/publishingSync.js';
import { submitPublishingHandler } from './handlers/publishingSubmit.js';
import { buildFeed } from '../../web/src/lib/publishingFeed.js';

const available=await databaseAvailable();
class FixtureProvider implements P.PublishingProvider {
 readonly id='blotato'; sends=0; ambiguous=false; posts:P.ProviderPost[]=[];
 async read():Promise<P.ProviderSnapshot>{return{takenAt:new Date().toISOString(),complete:true,accounts:[{providerAccountId:'fixture-owned',platform:'x',handle:'fictional',connected:true,note:null}],posts:this.posts,subscription:{active:true,plan:'fixture'}};}
 async schedule(input:P.SubmitInput):Promise<P.SubmitResult>{this.sends++;this.posts.push({kind:'schedule',id:'fixture-schedule',providerAccountId:input.providerAccountId,platform:input.platform,caption:input.caption,mediaUrls:input.mediaUrls,settings:input.settings,at:input.at,url:null,error:null,external:false,metrics:null,title:null});return this.ambiguous?{outcome:'ambiguous',error:'fixture lost answer'}:{outcome:'accepted',submissionId:'fixture-submission'};}
}
class FixtureFounder implements P.FounderSource {
 claims=0; finishes:Array<Parameters<P.FounderSource['finish']>[0]>=[]; lost=false;
 constructor(public taken:P.FounderClaim){}
 async list(){return[{id:this.taken.packet.id,brand:'recipefix',route:'halyard',state:'queued',receipt:null}];}
 async claim(){this.claims++;if(this.lost)throw new Error('fixture response lost');return this.taken;}
 async finish(input:Parameters<P.FounderSource['finish']>[0]){this.finishes.push(input);}
}
let policy:Record<string,unknown>;
let pool:pg.Pool,world:FixtureProvider,source:FixtureFounder,request:P.FounderRequest,job:Job;
const deps=()=>({provider:world,founderSource:source,publicCheck:async()=>({result:'inconclusive' as const,postId:null}),publicList:async()=>null,counts:async()=>null,
 media:async(url:string)=>({url,reachable:true,error:null,bytes:1024,mediaType:'video/mp4',width:1080,height:1920,durationS:20,videoCodec:'h264',hasAudio:true,fingerprint:'sha256:fixture',probed:true})});
beforeAll(async()=>{if(available)pool=await createIsolatedPool('founderflow',4);},180000);
afterAll(async()=>{if(available)await pool.end();});
afterEach(()=>{vi.unstubAllEnvs();vi.useRealTimers();});
beforeEach(async()=>{
 if(!available)return;
 const now=new Date().toISOString();
 vi.stubEnv('TOKEN_ENCRYPTION_KEY',Buffer.alloc(32,7).toString('base64'));
 const stop=P.iso(Date.now()+7*P.DAY);vi.stubEnv('FOUNDER_PUBLISH_STOP_AT',stop);
 await pool.query('truncate publishing_placements,publishing_accounts,publishing_media,publishing_sync_runs,publishing_issues,publishing_metrics,publishing_attempts,publishing_events,jobs cascade');
 await pool.query("update publishing_control set mode='observe'");
 await pool.query("update settings set publishing_enabled=true where id");
 await pool.query("delete from audit_log where action='founder_execution_control'");
 policy={schema:1,state:'enabled',authorityId:'fixture-authority-1',ownerApprovalRef:'fixture:isaac-owner-approval',authorizedAt:now,expiresAt:P.iso(Date.now()+30*P.DAY),maxPer24h:5,accounts:[{brand:'recipefix',platform:'x',providerAccountId:'fixture-owned',formats:['text','video']}]};
 await pool.query("insert into audit_log(actor,action,entity_type,detail) values ('human','founder_execution_control','publishing_control',$1)",[JSON.stringify(policy)]);
 world=new FixtureProvider();
 await syncPublishingHandler({payload:{}} as Job,testContext({pool}),deps());
 await pool.query("update publishing_accounts set brand='recipefix',health='healthy',active=true");
  // A recent fixture publication proves account health to the real sync handler.
  await pool.query(`insert into publishing_placements(placement_key,brand,account_id,platform,provider,caption,caption_sha256,planned_at,published_at,provider_post_id,status,origin)
    select 'fixture-history','recipefix',id,'x','blotato','Fixture previous publication',encode(sha256(convert_to('Fixture previous publication','UTF8')),'hex'),now()-interval '1 day',now()-interval '1 day','fixture-history-receipt','published','observed' from publishing_accounts`);
 const at=P.nextValidWindow({id:'fixture',accountId:'blotato:fixture-owned',platform:'x'},[],{queuedPosts:200,rolling:[]},now,{timezone:'America/New_York',preferred:[12*60],minLeadMs:30*P.MINUTE,horizonDays:2})!;
 request={id:'fixture-execution-1',accountId:'fixture-owned',at,calendar:{complete:true,reviewedAt:now,sourceRef:'fixture:complete-protected-calendar',stopAt:stop,reservations:[]}};
 source=new FixtureFounder({claim:'fixture-claim-capability',execution:{id:request.id,brand:'recipefix',route:'halyard',state:'claimed',approvedAt:now},packet:{id:request.id,brand:'recipefix',route:'halyard',owner:'halyard',experiment:{campaign:'growth-'+'a'.repeat(24),trackedUrl:'https://recipefix.app/recipe-converter?utm_source=x&utm_campaign=growth-'+ 'a'.repeat(24)+'&utm_content=a',plan:{channel:'x',format:'text',copy:'A fictional whole-recipe conversion challenge.'}}}});
 const q=await pool.query('insert into jobs(kind,payload,dedupe_key) values ($1,$2,$3) returning *',['sync_publishing',JSON.stringify({founderIntake:request}),`founder-execution:${request.id}`]);job=q.rows[0] as Job;
});
async function intake(){await syncPublishingHandler(job,testContext({pool}),deps());return(await pool.query("select * from publishing_placements where placement_key=$1",[P.founderPlacementKey(request.id)])).rows[0];}
async function dispatches(){const ctx=testContext({pool});await syncPublishingHandler({payload:{}} as Job,ctx,deps());return ctx.enqueued.filter(e=>e.kind==='submit_publishing');}
describe.skipIf(!available)('Founder accepted packet to existing Halyard publisher and outcome',()=>{
 it('hands off and dispatches once in explicitly scoped observe without opening ordinary queues',async()=>{
  const row=await intake();expect(row.status).toBe('waiting');expect(world.sends).toBe(0);expect(source.finishes[0]!.receipt).toBe(`halyard:${row.id}`);
  await intake();expect(source.claims).toBe(1);expect((await pool.query("select count(*)::int n from publishing_placements where placement_key like 'founder:%'")).rows[0].n).toBe(1);
  expect((await pool.query('select mode from publishing_control')).rows[0].mode).toBe('observe');
  const jobs=await dispatches();expect(jobs).toHaveLength(1);
  await submitPublishingHandler({...job,kind:'submit_publishing',payload:jobs[0]!.payload} as Job,testContext({pool}),deps());
  await submitPublishingHandler({...job,kind:'submit_publishing',payload:jobs[0]!.payload} as Job,testContext({pool}),deps());expect(world.sends).toBe(1);
 });
 it('keeps ambiguous provider delivery claimed until exact reconciliation',async()=>{
  await intake();await pool.query("update publishing_control set mode='manage'");const jobs=await dispatches();world.ambiguous=true;
  await submitPublishingHandler({...job,kind:'submit_publishing',payload:jobs[0]!.payload} as Job,testContext({pool}),deps());
  await submitPublishingHandler({...job,kind:'submit_publishing',payload:jobs[0]!.payload} as Job,testContext({pool}),deps());expect(world.sends).toBe(1);
  expect((await pool.query("select state from publishing_attempts")).rows[0].state).toBe('ambiguous');
 });
 it('does not retry an uncertain upstream claim or publish anything',async()=>{source.lost=true;await expect(intake()).rejects.toThrow(/lost/);await expect(intake()).rejects.toThrow(/uncertain/);expect(source.claims).toBe(1);expect(world.sends).toBe(0);});
 it('holds visual intake pending the separate exact final/native-Grok review',async()=>{source.taken.packet.experiment!.plan.format='video';const row=await intake();expect(row.approval).toBe('pending');await pool.query("update publishing_control set mode='manage'");expect(await dispatches()).toEqual([]);expect(world.sends).toBe(0);});
 it('dispatches an approved visual only after its exact independent native-Grok/byte review',async()=>{
  source.taken.packet.experiment!.plan.format='video';const row=await intake();
  await pool.query(`update publishing_placements set approval='approved',media_urls='["https://media.test/fixture.mp4"]'::jsonb where id=$1`,[row.id]);
  await pool.query("update publishing_control set mode='manage'");let jobs=await dispatches();
  expect(jobs).toHaveLength(0);
  await submitPublishingHandler({...job,kind:'submit_publishing',payload:{placementId:row.id,reason:'queue',at:request.at}} as Job,testContext({pool}),deps());expect(world.sends).toBe(0);
  const p=(await pool.query('select media_fingerprint from publishing_placements where id=$1',[row.id])).rows[0];
  await pool.query(`insert into publishing_events(placement_id,kind,detail) values ($1,'founder_final_media_review',$2)`,[row.id,JSON.stringify({packetSha256:P.founderPacketDigest(source.taken.packet),mediaFingerprint:p.media_fingerprint,nativeGrokEvidenceVerified:true,nativeGrokReceipt:'fixture:actual-approved-packet',exactOwnerApproval:true,fullPlaybackReviewed:true,rightsAndCaptionsCleared:true,mediaSha256:['a'.repeat(64)]})]);
  jobs=await dispatches();await submitPublishingHandler({...job,kind:'submit_publishing',payload:jobs[0]!.payload} as Job,testContext({pool}),deps());expect(world.sends).toBe(1);
 });
 it('blocks a protected unbooked reservation before consuming a claim or sending',async()=>{request.calendar.reservations.push({id:'protected-story',accountId:'fixture-owned',platform:'x',at:request.at});job.payload={founderIntake:request};await pool.query('update jobs set payload=$2 where id=$1',[job.id,JSON.stringify(job.payload)]);await expect(intake()).rejects.toThrow(/protected_slot/);expect(source.claims).toBe(0);expect(world.sends).toBe(0);});
 it('refuses changed exact copy even if another path leaves approval on',async()=>{const row=await intake();await pool.query("update publishing_control set mode='manage'");await pool.query("update publishing_placements set caption='changed after approval'");expect(await dispatches()).toEqual([]);await submitPublishingHandler({...job,kind:'submit_publishing',payload:{placementId:row.id,reason:'queue',at:request.at}} as Job,testContext({pool}),deps());expect(world.sends).toBe(0);});

 it('uses the owner authority lease after the legacy batch cutoff expires',async()=>{vi.stubEnv('FOUNDER_PUBLISH_STOP_AT','2026-01-06T02:00:00Z');await intake();const jobs=await dispatches();expect(jobs).toHaveLength(1);await submitPublishingHandler({...job,kind:'submit_publishing',payload:jobs[0]!.payload} as Job,testContext({pool}),deps());expect(world.sends).toBe(1);});
 it('does not claim when authority is absent, disabled, malformed or globally stopped',async()=>{
  await pool.query("delete from audit_log where action='founder_execution_control'");await expect(intake()).rejects.toThrow(/unconfigured/);expect(source.claims).toBe(0);
  await pool.query("insert into audit_log(actor,action,entity_type,detail) values('human','founder_execution_control','publishing_control',$1)",[JSON.stringify(policy)]);
  await pool.query('update settings set publishing_enabled=false where id');await expect(intake()).rejects.toThrow(/global_publishing_stop/);expect(source.claims).toBe(0);
 });
 it('does not bypass emergency recover or a revocation after intake',async()=>{
  await intake();await pool.query("update publishing_control set mode='recover'");expect(await dispatches()).toEqual([]);
  await pool.query("update publishing_control set mode='observe'");const jobs=await dispatches();expect(jobs).toHaveLength(1);
  await pool.query("insert into audit_log(actor,action,entity_type,detail,created_at) values('human','founder_execution_control','publishing_control',$1,clock_timestamp())",[JSON.stringify({schema:1,state:'stopped'})]);
  await submitPublishingHandler({...job,kind:'submit_publishing',payload:jobs[0]!.payload} as Job,testContext({pool}),deps());expect(world.sends).toBe(0);
 });
 it('leaves ordinary waiting and recovery placements held in observe',async()=>{
  const row=await intake();await pool.query(`insert into publishing_placements(placement_key,brand,account_id,platform,provider,caption,caption_sha256,planned_at,status,origin,approval)
   select 'fixture-ordinary','recipefix',account_id,'x','blotato','An ordinary waiting post',encode(sha256(convert_to('An ordinary waiting post','UTF8')),'hex'),planned_at+interval '3 hours','waiting','planned','approved' from publishing_placements where id=$1`,[row.id]);
  const jobs=await dispatches();expect(jobs.every(j=>j.payload.placementId===row.id)).toBe(true);expect(jobs).toHaveLength(1);
  const other=(await pool.query("select id from publishing_placements where placement_key='fixture-ordinary'")).rows[0];
  await submitPublishingHandler({...job,kind:'submit_publishing',payload:{placementId:other.id,reason:'queue',at:P.iso(P.ms(request.at)+3*P.HOUR)}} as Job,testContext({pool}),deps());expect(world.sends).toBe(0);
  await submitPublishingHandler({...job,kind:'submit_publishing',payload:{placementId:row.id,reason:'recovery',at:request.at}} as Job,testContext({pool}),deps());expect(world.sends).toBe(0);
 });
 it('holds expiry, changed authority scope and the global kill switch at final send',async()=>{
  await intake();const jobs=await dispatches();expect(jobs).toHaveLength(1);
  for(const detail of [{...policy,expiresAt:P.iso(Date.now()-1)},{...policy,accounts:[{brand:'wordcrag',platform:'x',providerAccountId:'fixture-owned',formats:['text']}]}]){
   await pool.query("insert into audit_log(actor,action,entity_type,detail,created_at) values('human','founder_execution_control','publishing_control',$1,clock_timestamp())",[JSON.stringify(detail)]);
   await submitPublishingHandler({...job,kind:'submit_publishing',payload:jobs[0]!.payload} as Job,testContext({pool}),deps());expect(world.sends).toBe(0);
  }
  await pool.query("insert into audit_log(actor,action,entity_type,detail,created_at) values('human','founder_execution_control','publishing_control',$1,clock_timestamp())",[JSON.stringify(policy)]);
  await pool.query('update settings set publishing_enabled=false where id');await submitPublishingHandler({...job,kind:'submit_publishing',payload:jobs[0]!.payload} as Job,testContext({pool}),deps());expect(world.sends).toBe(0);
 });
 it('applies a stricter portfolio rolling cap under the existing claim lock',async()=>{
  policy.maxPer24h=1;await pool.query("update audit_log set detail=$1 where action='founder_execution_control'",[JSON.stringify(policy)]);
  const row=await intake();const jobs=await dispatches();
  await pool.query(`with p as (insert into publishing_placements(placement_key,brand,account_id,platform,provider,caption,caption_sha256,planned_at,status,origin,resolution)
   select 'founder:fixture-prior','recipefix',account_id,'x','blotato','Fixture prior approval',encode(sha256(convert_to('Fixture prior approval','UTF8')),'hex'),now()-interval '1 hour','failed','planned','dropped' from publishing_placements where id=$1 returning id)
   insert into publishing_attempts(placement_id,attempt_no,reason,scheduled_for,state) select id,1,'queue',now()-interval '1 hour','found' from p`,[row.id]);
  await submitPublishingHandler({...job,kind:'submit_publishing',payload:jobs[0]!.payload} as Job,testContext({pool}),deps());expect(world.sends).toBe(0);
 });
 it('defers before claiming when the dedicated portfolio cap is already consumed',async()=>{
  policy.maxPer24h=1;await pool.query("update audit_log set detail=$1 where action='founder_execution_control'",[JSON.stringify(policy)]);
  await pool.query(`with p as (insert into publishing_placements(placement_key,brand,account_id,platform,provider,caption,caption_sha256,planned_at,status,origin,resolution)
   select 'founder:fixture-prior','recipefix',account_id,'x','blotato','Fixture prior approval',encode(sha256(convert_to('Fixture prior approval','UTF8')),'hex'),now()-interval '1 hour','failed','planned','dropped' from publishing_placements where placement_key='fixture-history' returning id)
   insert into publishing_attempts(placement_id,attempt_no,reason,scheduled_for,state) select id,1,'queue',now()-interval '1 hour','found' from p`);
  await expect(intake()).rejects.toThrow(/rolling_approval_cap/);expect(source.claims).toBe(0);expect(world.sends).toBe(0);
 });
 it('cannot spoof the lane with an approved placement key but no sealed source proof',async()=>{
  const row=await intake();const jobs=await dispatches();await pool.query("delete from publishing_events where kind='founder_intake'");
  await submitPublishingHandler({...job,kind:'submit_publishing',payload:jobs[0]!.payload} as Job,testContext({pool}),deps());expect(world.sends).toBe(0);expect(row).toBeTruthy();
 });
 it('reconciles scheduled versus public and reports source-timestamped zero without purchases',async()=>{
  const row=await intake();await pool.query("update publishing_control set mode='manage'");const jobs=await dispatches();await submitPublishingHandler({...job,kind:'submit_publishing',payload:jobs[0]!.payload} as Job,testContext({pool}),deps());
  const scheduled=world.posts[0]!;vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(new Date(request.at));
  world.posts=[{...scheduled,kind:'published',id:'fixture-publication',at:request.at,url:'https://x.com/fictional/status/1234567890123456789',metrics:{measuredAt:request.at,views:null,likes:0,comments:null,shares:null,saves:null,reach:null,impressions:0,watchSeconds:null}}];
  await syncPublishingHandler({payload:{}} as Job,testContext({pool}),deps());
  const updated=(await pool.query('select * from publishing_placements where id=$1',[row.id])).rows[0];expect(updated.status).toBe('published');expect(updated.provider_post_id).toBe('fixture-publication');
  await pool.query("update publishing_placements set updated_at=now()-interval '2 minutes'");
  const feed=await buildFeed(pool,{cursor:null,updatedSince:null,limit:200});const post=(feed.posts as Array<Record<string,unknown>>).find(p=>p.id===row.id)!;
  expect(post.state).toBe('published');expect(post.verified).toBe(false);expect(post.performance).toMatchObject({impressions:0,likes:0});expect(post.metric_evidence).toEqual(expect.arrayContaining([expect.objectContaining({source:'provider',state:'measured',observedAt:request.at})]));expect(post).not.toHaveProperty('purchases');
 });
});
