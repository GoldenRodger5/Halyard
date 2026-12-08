import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {NextRequest} from 'next/server';
import {POST} from './route';
import {
  buildSponsoredTikTokPost,
  chooseTikTokAccount,
  parseBlotatoAccounts,
  parseBlotatoSchedules,
  resolveBlotatoSchedule
} from './logic';

// The kill switch is read through the web tier's own pool; no database here.
const db=vi.hoisted(()=>({one:vi.fn()}));
vi.mock('@/lib/db',()=>({one:db.one}));
// The stage receipt store: an empty table that accepts writes.
vi.mock('@supabase/supabase-js',()=>({
  createClient:()=>({
    from:()=>({
      select:()=>({eq:()=>({maybeSingle:async()=>({data:null,error:null})})}),
      upsert:async()=>({error:null})
    })
  })
}));

const endpoint='http://localhost/api/internal/momentcircuit/v4/blotato-tiktok';
const previous=process.env.MOMENTCIRCUIT_RENDER_SECRET;

beforeEach(()=>{
  db.one.mockReset();
  db.one.mockResolvedValue({publishing_enabled:true});
});

afterEach(()=>{
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  delete process.env.BLOTATO_API_KEY;
  if(previous===undefined) delete process.env.MOMENTCIRCUIT_RENDER_SECRET;
  else process.env.MOMENTCIRCUIT_RENDER_SECRET=previous;
});

describe('MomentCircuit Blotato TikTok provider',()=>{
  it('maps paid partnership fields exactly',()=>{
    const body=buildSponsoredTikTokPost({
      accountId:'acct-1',
      caption:'#ad A real clip',
      mediaUrl:'https://example.com/clip.mp4',
      scheduledAt:new Date(Date.now()+60_000).toISOString()
    });
    expect(Date.parse(body.scheduledTime)).toBeGreaterThan(Date.now());
    expect(body.post.target).toMatchObject({
      targetType:'tiktok',
      privacyLevel:'PUBLIC_TO_EVERYONE',
      isBrandedContent:true,
      isYourBrand:false,
      isAiGenerated:false
    });
  });

  it('chooses exactly one TikTok account and refuses ambiguity',()=>{
    const accounts=parseBlotatoAccounts({items:[
      {id:'tt1',platform:'tiktok',username:'momentcircuit0'},
      {id:'yt1',platform:'youtube',username:'Moment Circuit'}
    ]});
    expect(chooseTikTokAccount(accounts).id).toBe('tt1');
    expect(chooseTikTokAccount([
      {id:'tt1',platform:'tiktok',username:'momentcircuit0'},
      {id:'tt2',platform:'tiktok',username:'other'}
    ],'tt1').username).toBe('momentcircuit0');
    expect(()=>chooseTikTokAccount([
      {id:'tt1',platform:'tiktok'},
      {id:'tt2',platform:'tiktok'}
    ])).toThrow('BLOTATO_TIKTOK_ACCOUNT_AMBIGUOUS');
  });

  it('resolves a Blotato schedule by exact submission identity',()=>{
    const schedules=parseBlotatoSchedules({items:[
      {id:'sched-a',accountId:'61612',scheduledTime:'2026-10-01T23:00:00Z',
        postSubmissionId:'submission-a'},
      {id:'sched-b',accountId:'61612',scheduledTime:'2026-10-02T00:00:00Z',
        postSubmissionId:'submission-b'}
    ]});
    expect(resolveBlotatoSchedule({schedules,
      submissionId:'submission-b',accountId:'61612',
      scheduledAt:'2026-10-02T00:00:00Z'})?.id).toBe('sched-b');
  });

  it('falls back to unique account plus scheduled time',()=>{
    const schedules=parseBlotatoSchedules({items:[
      {id:'sched-a',post:{accountId:'61612'},scheduledAt:'2026-10-01T23:00:30Z'},
      {id:'sched-b',post:{accountId:'99999'},scheduledAt:'2026-10-01T23:00:00Z'}
    ]});
    expect(resolveBlotatoSchedule({schedules,
      submissionId:'unknown',accountId:'61612',
      scheduledAt:'2026-10-01T23:00:00Z'})?.id).toBe('sched-a');
  });

  it('fails closed when schedule matching is ambiguous',()=>{
    const schedules=parseBlotatoSchedules({items:[
      {id:'sched-a',accountId:'61612',scheduledTime:'2026-10-01T23:00:00Z'},
      {id:'sched-b',accountId:'61612',scheduledTime:'2026-10-01T23:00:20Z'}
    ]});
    expect(()=>resolveBlotatoSchedule({schedules,
      accountId:'61612',scheduledAt:'2026-10-01T23:00:00Z'}))
      .toThrow('BLOTATO_SCHEDULE_MATCH_AMBIGUOUS');
  });

  it('rejects unauthenticated requests before provider access',async()=>{
    process.env.MOMENTCIRCUIT_RENDER_SECRET='test-secret';
    const response=await POST(new NextRequest(endpoint,{
      method:'POST',
      body:JSON.stringify({action:'health'})
    }));
    expect(response.status).toBe(401);
  });

  it('rejects unsponsored publish payloads before provider access',async()=>{
    process.env.MOMENTCIRCUIT_RENDER_SECRET='test-secret';
    const response=await POST(new NextRequest(endpoint,{
      method:'POST',
      headers:{'x-momentcircuit-render-secret':'test-secret'},
      body:JSON.stringify({
        action:'publish',
        action_id:'11111111-1111-4111-8111-111111111111',
        v4_ready_asset_id:'22222222-2222-4222-8222-222222222222',
        media_sha256:'a'.repeat(64),
        media_url:'https://example.com/video.mp4',
        caption:'#ad test',
        is_branded_content:false,
        is_your_brand:false
      })
    }));
    expect(response.status).toBe(400);
  });
  describe('the global publishing kill switch',()=>{
    const validPublish={
      action:'publish',
      action_id:'11111111-1111-4111-8111-111111111111',
      v4_ready_asset_id:'22222222-2222-4222-8222-222222222222',
      media_sha256:'a'.repeat(64),
      media_url:'https://example.com/video.mp4',
      caption:'#ad test',
      is_branded_content:true,
      is_your_brand:false
    };
    const call=(body:Record<string,unknown>)=>POST(new NextRequest(endpoint,{
      method:'POST',
      headers:{'x-momentcircuit-render-secret':'test-secret'},
      body:JSON.stringify({
        ...body,
        scheduled_at:new Date(Date.now()+60*60_000).toISOString()
      })
    }));
    const blotatoFetch=()=>vi.fn(async(url:string|URL|Request)=>{
      const path=String(url);
      if(path.endsWith('/users/me/accounts')){
        return new Response(JSON.stringify({items:[
          {id:'tt1',platform:'tiktok',username:'momentcircuit0'}
        ]}),{status:200});
      }
      return new Response(JSON.stringify({postSubmissionId:'sub-1'}),{status:200});
    });
    beforeEach(()=>{
      process.env.MOMENTCIRCUIT_RENDER_SECRET='test-secret';
      process.env.BLOTATO_API_KEY='test-key';
      // Synthetic: the Supabase client above is mocked, nothing is contacted.
      vi.stubEnv('SUPABASE_URL','http://localhost:54321');
      vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','test-service-key');
    });

    it('refuses publish with no outbound call when publishing is off',async()=>{
      db.one.mockResolvedValue({publishing_enabled:false});
      const fetchSpy=blotatoFetch();
      vi.stubGlobal('fetch',fetchSpy);
      const response=await call(validPublish);
      expect(response.status).toBe(409);
      expect(await response.json()).toMatchObject({
        error:'PUBLISHING_DISABLED',provider_mutation_occurred:false
      });
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('fails closed when the switch row is missing',async()=>{
      db.one.mockResolvedValue(null);
      const fetchSpy=blotatoFetch();
      vi.stubGlobal('fetch',fetchSpy);
      const response=await call(validPublish);
      expect(response.status).toBe(409);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('fails closed when the switch cannot be read',async()=>{
      db.one.mockRejectedValue(new Error('connection refused'));
      const fetchSpy=blotatoFetch();
      vi.stubGlobal('fetch',fetchSpy);
      const response=await call(validPublish);
      expect(response.status).toBe(503);
      expect(await response.json()).toMatchObject({
        error:'PUBLISHING_STATE_UNAVAILABLE',provider_mutation_occurred:false
      });
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('still posts exactly as before when publishing is on',async()=>{
      const fetchSpy=blotatoFetch();
      vi.stubGlobal('fetch',fetchSpy);
      const response=await call(validPublish);
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        ok:true,post_submission_id:'sub-1',provider_mutation_occurred:true
      });
      const posted=fetchSpy.mock.calls.filter(([url])=>String(url).endsWith('/posts'));
      expect(posted).toHaveLength(1);
    });

    it('keeps read-only actions working while publishing is off',async()=>{
      db.one.mockResolvedValue({publishing_enabled:false});
      const fetchSpy=blotatoFetch();
      vi.stubGlobal('fetch',fetchSpy);
      const response=await call({action:'accounts'});
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        ok:true,accounts:[{id:'tt1'}]
      });
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(db.one).not.toHaveBeenCalled();
    });
  });
});
