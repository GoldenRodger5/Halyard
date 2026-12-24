/**
 * The MomentCircuit and Whop internal routes honour the global kill switches
 * and the internal secret.
 *
 * Before this, nine routes called OpenAI directly, two routes submitted to or
 * joined a paid Whop campaign, and two bootstrap routes wrote a bypass secret or
 * a session vault with no authentication at all. None consulted
 * `settings.publishing_enabled` / `generation_enabled`. A refused request must
 * have made no outbound call and no database write.
 */
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {NextRequest} from 'next/server';

const db=vi.hoisted(()=>({one:vi.fn()}));
vi.mock('@/lib/db',()=>({one:db.one}));
const supabase=vi.hoisted(()=>({createClient:vi.fn(),rpc:vi.fn()}));
vi.mock('@supabase/supabase-js',()=>({
  createClient:(...args:unknown[])=>{
    supabase.createClient(...args);
    return {rpc:supabase.rpc,from:()=>{throw new Error('database touched');}};
  }
}));

import {POST as bootstrap} from './bootstrap/route';
import {POST as bootstrapOnce} from './content-rewards/bootstrap-once/route';
import {POST as crSubmit} from './content-rewards/submit/route';
import {POST as v2Bridge} from '../momentcircuit-v2/content-rewards/route';
import {POST as prepare} from './prepare/route';
import {POST as qc} from './qc/route';
import {POST as mineMoments} from './v4/mine-moments/route';
import {POST as deepRead} from './v4/deep-read-campaign/route';
import {POST as verifyCandidate} from './v4/verify-candidate-visual/route';
import {POST as planEditorial} from './v4/plan-editorial/route';
import {POST as verifyVisual} from './v4/verify-visual/route';
import {POST as researchTrend} from './v4/research-trend/route';
import {POST as v4Qc} from './v4/qc/route';

const SECRET='fixture-render-secret';
const V2_SECRET='fixture-v2-secret';
const fetchSpy=vi.fn();

const post=(path:string,body:unknown,headers:Record<string,string>={})=>
  new NextRequest(`http://localhost/api/internal/${path}`,{
    method:'POST',
    headers:{'content-type':'application/json',...headers},
    body:JSON.stringify(body)
  });
const withSecret={'x-momentcircuit-render-secret':SECRET};

beforeEach(()=>{
  db.one.mockReset();
  supabase.createClient.mockReset();
  supabase.rpc.mockReset();
  fetchSpy.mockReset();
  fetchSpy.mockRejectedValue(new Error('outbound call made'));
  vi.stubGlobal('fetch',fetchSpy);
  vi.stubEnv('MOMENTCIRCUIT_RENDER_SECRET',SECRET);
  vi.stubEnv('MOMENTCIRCUIT_V2_CR_BRIDGE_SECRET',V2_SECRET);
  vi.stubEnv('SUPABASE_URL','http://localhost:54321');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','fixture-service-key');
  vi.stubEnv('OPENAI_API_KEY','fixture-openai-key');
  vi.stubEnv('VERCEL_AUTOMATION_BYPASS_SECRET','fixture-bypass');
});
afterEach(()=>{
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('unauthenticated bootstrap routes',()=>{
  it('the Vercel bypass bootstrap refuses without the internal secret and touches nothing',async()=>{
    const none=await bootstrap(post('momentcircuit/bootstrap',{}));
    const wrong=await bootstrap(post('momentcircuit/bootstrap',{},{'x-momentcircuit-render-secret':'wrong'}));
    expect(none.status).toBe(401);
    expect(wrong.status).toBe(401);
    expect(await none.json()).toEqual({error:'UNAUTHORIZED'});
    expect(supabase.createClient).not.toHaveBeenCalled();
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it('the Vercel bypass bootstrap still works with the secret',async()=>{
    supabase.rpc.mockResolvedValue({error:null});
    const res=await bootstrap(post('momentcircuit/bootstrap',{},withSecret));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ok:true,stored:true});
    expect(supabase.rpc).toHaveBeenCalledWith('set_momentcircuit_vercel_bypass',{secret_value:'fixture-bypass'});
  });

  it('the one-time session-vault seed refuses without the secret before the vault is even read',async()=>{
    const cookies={'__Host-cr-session':'a'};
    const none=await bootstrapOnce(post('momentcircuit/content-rewards/bootstrap-once',{cookies}));
    const wrong=await bootstrapOnce(post('momentcircuit/content-rewards/bootstrap-once',{cookies},{'x-momentcircuit-render-secret':'wrong'}));
    expect(none.status).toBe(401);
    expect(wrong.status).toBe(401);
    expect(supabase.createClient).not.toHaveBeenCalled();
    expect(supabase.rpc).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('refuses when the secret is not configured at all, even for an empty header',async()=>{
    vi.stubEnv('MOMENTCIRCUIT_RENDER_SECRET','');
    const res=await bootstrap(post('momentcircuit/bootstrap',{},{'x-momentcircuit-render-secret':''}));
    expect(res.status).toBe(401);
    expect(supabase.rpc).not.toHaveBeenCalled();
  });
});

describe('generation switch',()=>{
  const generationRoutes:Array<[string,(r:NextRequest)=>Promise<Response>,string,unknown]>=[
    ['prepare',prepare,'momentcircuit/prepare',{id:'job-1'}],
    ['qc',qc,'momentcircuit/qc',{id:'job-1'}],
    ['v4/mine-moments',mineMoments,'momentcircuit/v4/mine-moments',{claim_one:true}],
    ['v4/deep-read-campaign',deepRead,'momentcircuit/v4/deep-read-campaign',{action_id:'11111111-1111-4111-8111-111111111111'}],
    ['v4/verify-candidate-visual',verifyCandidate,'momentcircuit/v4/verify-candidate-visual',{action_id:'11111111-1111-4111-8111-111111111111'}],
    ['v4/plan-editorial',planEditorial,'momentcircuit/v4/plan-editorial',{claim_one:true}],
    ['v4/verify-visual',verifyVisual,'momentcircuit/v4/verify-visual',{claim_one:true}],
    ['v4/research-trend',researchTrend,'momentcircuit/v4/research-trend',{action_id:'11111111-1111-4111-8111-111111111111'}],
    ['v4/qc',v4Qc,'momentcircuit/v4/qc',{claim_one:true}]
  ];

  it('covers exactly the nine routes that call a paid model',()=>{
    expect(generationRoutes.map(r=>r[0])).toEqual([
      'prepare','qc','v4/mine-moments','v4/deep-read-campaign','v4/verify-candidate-visual',
      'v4/plan-editorial','v4/verify-visual','v4/research-trend','v4/qc'
    ]);
  });

  it.each(generationRoutes)('%s refuses with 409 when generation is off, with no job claimed and no call out',async(_name,handler,path,body)=>{
    db.one.mockResolvedValue({generation_enabled:false});
    const res=await handler(post(path,body,withSecret));
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({error:'GENERATION_DISABLED',provider_mutation_occurred:false});
    expect(supabase.createClient).not.toHaveBeenCalled();
    expect(supabase.rpc).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it.each(generationRoutes)('%s refuses with 503 when the switch cannot be read (fails closed)',async(_name,handler,path,body)=>{
    db.one.mockRejectedValue(new Error('connection refused'));
    const res=await handler(post(path,body,withSecret));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({error:'GENERATION_STATE_UNAVAILABLE',provider_mutation_occurred:false});
    expect(supabase.rpc).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it.each(generationRoutes)('%s asks the generation column and is not refused by the switch when it is on',async(_name,handler,path,body)=>{
    db.one.mockResolvedValue({generation_enabled:true});
    supabase.rpc.mockResolvedValue({data:null,error:{message:'stub'}});
    // Past the gate the route reaches the (stubbed) database and may throw; all
    // that matters here is that the switch itself did not refuse it.
    const res=await handler(post(path,body,withSecret)).catch(()=>null);
    expect(db.one).toHaveBeenCalledWith('select generation_enabled from settings where id = true');
    if(res) expect(await res.text()).not.toContain('GENERATION_DISABLED');
  });

  it.each(generationRoutes)('%s still answers 401 before reading the switch when unauthenticated',async(_name,handler,path,body)=>{
    const res=await handler(post(path,body));
    expect(res.status).toBe(401);
    expect(db.one).not.toHaveBeenCalled();
  });
});

describe('publishing switch',()=>{
  it('Content Rewards cloud submit refuses with 409 when publishing is off, before the vault or Whop',async()=>{
    db.one.mockResolvedValue({publishing_enabled:false});
    const res=await crSubmit(post('momentcircuit/content-rewards/submit',{id:'job-1'},withSecret));
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({error:'PUBLISHING_DISABLED',provider_mutation_occurred:false});
    expect(supabase.createClient).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it.each(['submit','join'])('the v2 bridge refuses action %s with 409 when publishing is off, before the cookie vault',async(action)=>{
    db.one.mockResolvedValue({publishing_enabled:false});
    vi.stubEnv('MOMENTCIRCUIT_V2_CR_MUTATIONS_ENABLED','true');
    const res=await v2Bridge(post('momentcircuit-v2/content-rewards',{
      action,
      campaign_id:'11111111-1111-4111-8111-111111111111',
      public_url:'https://www.tiktok.com/@a/video/1',
      account_key:'acct',platform:'tiktok',
      attempt_id:'22222222-2222-4222-8222-222222222222'
    },{'x-momentcircuit-v2-secret':V2_SECRET}));
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({error:'PUBLISHING_DISABLED',provider_mutation_occurred:false});
    expect(supabase.rpc).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('the v2 bridge reads are not gated: lookup reaches the vault with publishing off',async()=>{
    db.one.mockResolvedValue({publishing_enabled:false});
    supabase.rpc.mockResolvedValue({data:null,error:null});
    await v2Bridge(post('momentcircuit-v2/content-rewards',{
      action:'lookup',
      campaign_id:'11111111-1111-4111-8111-111111111111',
      public_url:'https://www.tiktok.com/@a/video/1'
    },{'x-momentcircuit-v2-secret':V2_SECRET}));
    expect(supabase.rpc).toHaveBeenCalled();
    expect(db.one).not.toHaveBeenCalled();
  });
});
