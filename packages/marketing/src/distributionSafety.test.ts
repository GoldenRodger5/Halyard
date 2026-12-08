import { describe, expect, it } from 'vitest';
import { assertDistributionApproval, scheduleInstant, type DistributionApproval } from './distributionSafety.js';
const approval = (): DistributionApproval => ({brand:'recipefix',approved:true,approvedBy:'Owner',approvedAt:'2026-10-28T12:00:00Z',creativeDigest:'exact',posts:['tiktok'],scheduledTime:null,accounts:{tiktok:{id:'recipefix-123',username:'recipefix',ownershipConfirmed:true}}});
describe('distribution approval',()=>{
 it('rejects a missing approval before provider work',()=>expect(()=>assertDistributionApproval(null,'exact',['tiktok'])).toThrow(/owner approval/));
 it('accepts only the exact approved batch',()=>{expect(()=>assertDistributionApproval(approval(),'exact',['tiktok'])).not.toThrow(); for(const [digest,posts,at] of [['changed',['tiktok'],undefined],['exact',['youtube'],undefined],['exact',['tiktok'],'2026-11-02T17:00:00Z']] as const) expect(()=>assertDistributionApproval(approval(),digest,[...posts],at)).toThrow(/does not match/);});
 it('rejects MomentCircuit and unconfirmed ownership even if manually approved',()=>{const a=approval();a.accounts.tiktok!.id='54896';expect(()=>assertDistributionApproval(a,'exact',['tiktok'])).toThrow(/MomentCircuit/);a.accounts.tiktok!.id='new';a.accounts.tiktok!.ownershipConfirmed=false;expect(()=>assertDistributionApproval(a,'exact',['tiktok'])).toThrow();});
});
describe('IANA schedule time',()=>{
 it('uses the correct offset on both sides of DST',()=>{expect(scheduleInstant('2026-10-28','12:00')).toBe('2026-10-28T16:00:00.000Z');expect(scheduleInstant('2026-11-02','12:00')).toBe('2026-11-02T17:00:00.000Z');});
 it('rejects nonexistent and ambiguous clock slots',()=>{expect(()=>scheduleInstant('2026-03-08','02:30')).toThrow();expect(()=>scheduleInstant('2026-11-01','01:30')).toThrow();expect(()=>scheduleInstant('2026-11-02','12:00','-04:00')).toThrow();});
});
