import { beforeEach, describe, expect, it, vi } from 'vitest';
const mock=vi.hoisted(()=>({allowed:vi.fn(),enqueue:vi.fn(),query:vi.fn(),list:vi.fn()}));
vi.mock('@/lib/db',()=>({pool:()=>({query:mock.query})}));
vi.mock('@/lib/founderExecution',()=>({founderExecutorAllowed:mock.allowed,enqueueFounderExecution:mock.enqueue}));
vi.mock('@halyard/core',()=>({publishing:{founderSource:()=>({list:mock.list})}}));
import { GET, POST } from './route.js';
beforeEach(()=>{vi.clearAllMocks();mock.allowed.mockReturnValue(false);});
describe('Founder execution route is not owner approval or a public publisher',()=>{
 it('refuses anonymous/Grok transport before database or source access',async()=>{expect((await GET(new Request('https://fixture.test/api/founder-execution'))).status).toBe(401);expect((await POST(new Request('https://fixture.test/api/founder-execution',{method:'POST',body:'{}'}))).status).toBe(401);expect(mock.query).not.toHaveBeenCalled();expect(mock.enqueue).not.toHaveBeenCalled();});
 it('returns a durable queued handoff, never a fabricated published receipt',async()=>{mock.allowed.mockReturnValue(true);mock.enqueue.mockResolvedValue({jobId:'fixture-job',state:'queued',result:null,recreated:true});const r=await POST(new Request('https://fixture.test/api/founder-execution',{method:'POST',headers:{'content-type':'application/json'},body:'{}'}));expect(r.status).toBe(202);expect(await r.json()).toMatchObject({state:'queued',result:null});});
 it('does not translate an upstream ambiguity into success or retry',async()=>{mock.allowed.mockReturnValue(true);mock.enqueue.mockRejectedValue(new Error('fixture lost reply'));const r=await POST(new Request('https://fixture.test/api/founder-execution',{method:'POST',headers:{'content-type':'application/json'},body:'{}'}));expect(r.status).toBe(503);expect(mock.enqueue).toHaveBeenCalledTimes(1);});
});
