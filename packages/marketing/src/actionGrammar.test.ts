import { expect,it } from 'vitest';
import {actionPhase} from '../video/characters/actionGrammar.js';
it('retains contact before authored release and deterministically settles independently of render order',()=>{
 const timing={anticipation:8,contact:20,release:63,settle:82};
 expect(actionPhase(20,timing).contact).toBe(true);expect(actionPhase(62,timing).contact).toBe(true);expect(actionPhase(63,timing).contact).toBe(false);
 expect(actionPhase(82,timing).release).toBe(1);expect(actionPhase(-1,timing).reach).toBe(0);
 const frames=[0,20,50,82];const forward=frames.map(f=>actionPhase(f,timing));expect([...frames].reverse().map(f=>actionPhase(f,timing)).reverse()).toEqual(forward);
 expect(()=>actionPhase(2,{...timing,release:19})).toThrow(/ordered/);
});
