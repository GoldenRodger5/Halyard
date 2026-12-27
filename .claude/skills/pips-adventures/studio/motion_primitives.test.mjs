import test from 'node:test';import assert from 'node:assert/strict';
import {action,settle,keys,contactStep,validateShotPlan} from './motion_primitives.mjs';
test('seek safe tracks and exact endpoints',()=>{let p=[[0,3],[2,7],[3,1]];assert.equal(keys(0,p),3);assert.equal(keys(3,p),1);assert.equal(keys(1,p),5);assert.throws(()=>keys(0,[[1,2],[0,3]]));});
test('anticipation and grounded arrival',()=>{assert.equal(action(0,0,1),0);assert.ok(action(.19,0,1)<0);assert.equal(action(1,0,1),1);assert.equal(settle(1),1);assert.equal(contactStep(2,0,2).lift,0);assert.ok(contactStep(.7,0,2).lift>0);});
test('shot validation detects gap and absent intent',()=>{assert.deepEqual(validateShotPlan([{start:0,end:2,reason:'hook',action:'hold',listener:'react'}]),[]);assert.deepEqual(validateShotPlan([{start:1,end:2}]),['timing:0','intent:0']);});
