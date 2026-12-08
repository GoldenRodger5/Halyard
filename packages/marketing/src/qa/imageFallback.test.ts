import { describe, expect, it, vi } from 'vitest';
vi.mock('node:child_process',async(original)=>{const real=await original<typeof import('node:child_process')>();return {...real,execFileSync:(file: string,...args: unknown[])=>{if(String(file).endsWith('/vision-ocr'))throw Error('simulated Vision ML service crash');return (real.execFileSync as Function)(file,...args);}};});
import {box,renderElement,text} from '@halyard/render';
import {qaStill} from './image.js';
describe('independent OCR fallback',()=>{it('still requires actual text read-back when Vision crashes',async()=>{
 const png=(await renderElement(box({width:1080,height:1350,backgroundColor:'#ffffff',position:'relative'},box({position:'absolute',left:120,top:400},text('Check the label',{fontFamily:'Inter',fontWeight:600,fontSize:64,color:'#111111'}))),{aspectRatio:'4:5',size:{width:1080,height:1350}})).png;
 const opts={png,safeBox:{x0:60,y0:60,x1:1000,y1:1250},canvas:{width:1080,height:1350},minWordHeight:24,label:'fallback'};
 const good=await qaStill({...opts,intended:['Check the label']});expect(good.checks.find(c=>c.id==='still.text_readback')?.passed).toBe(true);
 const bad=await qaStill({...opts,intended:['Entirely different words']});expect(bad.checks.find(c=>c.id==='still.text_readback')?.passed).toBe(false);
});});
