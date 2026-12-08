import {beforeEach,describe,expect,it,vi} from 'vitest';
import {FLOWS} from '@halyard/core';
import type pg from 'pg';
import type {Job} from './poller.js';
import {testContext} from './testContext.js';
const mocks=vi.hoisted(()=>({launch:vi.fn(),run:vi.fn()}));
vi.mock('playwright',()=>({chromium:{launch:mocks.launch}}));
vi.mock('./capture/runFlow.js',()=>({runFlowChain:mocks.run}));
vi.mock('./storage.js',()=>({uploadAsset:vi.fn()}));
vi.mock('./capture/cutFootage.js',()=>({cutFootage:vi.fn()}));
vi.mock('./video.js',()=>({invalidateBundle:vi.fn(),PUBLIC_DIR:'/unused-test'}));
import {captureHandler} from './handlers/capture.js';
function context(){return testContext({pool:{query:vi.fn().mockResolvedValue({rows:[]})} as unknown as pg.Pool,log:vi.fn(),enqueue:vi.fn()});}
function job(flowId:string,verifyOnly:boolean):Job{return {id:'test-capture',kind:'capture',attempts:1,max_attempts:2,dedupe_key:null,created_at:'2026-12-07T00:00:00Z',payload:{flowId,productId:'recipefix',verifyOnly}};}
describe('capture verification cannot authorize product credits',()=>{
 beforeEach(()=>{vi.clearAllMocks();});
 it('skips the actual queued verify-only adaptation before credentials/browser/flow calls',async()=>{
  const ctx=context();expect(FLOWS.adapt_and_reveal.consumesCredit).toBe(true);
  await captureHandler(job('adapt_and_reveal',true),ctx);
  expect(ctx.pool.query).not.toHaveBeenCalled();expect(mocks.launch).not.toHaveBeenCalled();expect(mocks.run).not.toHaveBeenCalled();
  expect(ctx.log).toHaveBeenCalledWith('capture verification skipped',expect.objectContaining({because:expect.stringContaining('consumes a product credit')}));
 });
 it('also checks the actual prerequisite stage before launching a non-credit root',async()=>{
  const prior=FLOWS.sign_in.consumesCredit;
  const requires=FLOWS.swap_toggle.requires;
  try{FLOWS.sign_in.consumesCredit=true;FLOWS.swap_toggle.requires='sign_in';
   await captureHandler(job('swap_toggle',true),context());expect(mocks.launch).not.toHaveBeenCalled();expect(mocks.run).not.toHaveBeenCalled();
  }finally{FLOWS.sign_in.consumesCredit=prior;FLOWS.swap_toggle.requires=requires;}
 });
 it('checks credit-consuming dependent stages in the same execution chain',async()=>{
  const flow=FLOWS.cook_mode_timer,priorCredit=flow.consumesCredit,priorParent=flow.dependsOn;
  try{flow.dependsOn='sign_in';flow.consumesCredit=true;
   await captureHandler(job('sign_in',true),context());expect(mocks.launch).not.toHaveBeenCalled();expect(mocks.run).not.toHaveBeenCalled();
  }finally{flow.dependsOn=priorParent;flow.consumesCredit=priorCredit;}
 });
 it.each([['adapt_and_reveal',false],['sign_in',true]] as const)('retains the ordinary browser boundary for %s verifyOnly=%s',async(flow,verifyOnly)=>{
  mocks.launch.mockRejectedValueOnce(new Error('test browser boundary'));
  await expect(captureHandler(job(flow,verifyOnly),context())).rejects.toThrow('test browser boundary');
  expect(mocks.launch).toHaveBeenCalledOnce();expect(mocks.run).not.toHaveBeenCalled();
 });
});
