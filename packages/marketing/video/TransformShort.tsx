/**
 * TransformShort: "Recipe Fixed #N", a real RecipeFix result shown as a
 * marked-up recipe. Built for P3 (PLAYBOOK.md §8): the bridge between food
 * content and the product, because the interesting part (the STEP that
 * changes) can only exist because of RecipeFix.
 *
 * Same family as QuizShort (bold warm grounds, Lilita One outlined display
 * type, white cards with ink borders and hard shadows, the RecipeFix mark in
 * the corner), its own grammar: a copy editor's red pen.
 *   hook    the dish + the constraint on frame 1, over the Original's photo
 *   swaps   the original line struck through in red, the new line typed in,
 *           the result's own reason under it; one swap per card, pushed in
 *   step    the step as written vs as fixed: removed words struck, added
 *           words swept with a highlighter, the unchanged number ringed green
 *   result  the photo, the result's name, servings 4 → 6
 *   close   a save-worthy cheat sheet, then RecipeFix as one small line
 *
 * Every word sits in SAFE (TikTok ∩ Reels). Browser-bundled: nothing Node-only.
 */
import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { FONTS, clamp } from './kit.js';

type SegKind = 'same' | 'del' | 'ins' | 'keep' | 'gap';
interface Seg {
  text: string;
  kind: SegKind;
}

export interface TransformShortProps {
  series: string;
  hook: { title: string; question: string; options: string[]; answer: number; servings: { from: number; to: number } | null; photo: string; end: number };
  swaps: { rows: Array<{ from: string; to: string; why: string }>; rowAt: number[]; start: number; end: number };
  step: { title: string; before: Seg[]; after: Seg[]; why: string; takeaway: string; beforeHead: string; answer: string | null; start: number; end: number; beforeIn: number; strike: number; afterIn: number; sweep: number; keepAt: number; whyAt: number };
  result: { name: string; servings: { from: number; to: number } | null; photo: string; photoLabel: string; start: number; end: number };
  close: { start: number; save: string; swaps: Array<[string, string]>; tips: string[]; tie: string; note: string };
  sfx: { whoosh: string; reveal: string; scribble: string; swipe: string } | null;
  audio: { hook: string; swaps: string; step: string; result: string; close: string } | null;
  [key: string]: unknown;
}


// Food leads; the exact stored instruction is the proof. No quiz delay, paper cards,
// animated strike-through reading task, or synthetic cooking/taste demonstration.
const TYPE: React.CSSProperties={fontFamily:'Inter',fontWeight:600,color:'#fff',lineHeight:1.12,letterSpacing:-.5};
const Source: React.FC<{text:string}>=({text})=><div style={{position:'absolute',left:150,top:1135,width:700,...TYPE,fontSize:29,lineHeight:1.25,color:'#e4e7e4'}}>{text}</div>;
export const TransformShort: React.FC<TransformShortProps> = p => {
 const f=useCurrentFrame();
 const photo=f<p.hook.end || (f>=p.result.start && f<p.result.end) || f>=p.close.start;
 const before=f<p.step.afterIn;
 const segs=before?p.step.before:p.step.after;
 const main:React.CSSProperties={position:'absolute',left:150,top:350,width:700,display:'flex',flexDirection:'column',gap:32};
 return <AbsoluteFill style={{background:'#102019'}}>
  <style>{FONTS}</style>
  {photo ? <><Img src={staticFile(p.result.photo)} style={{width:'100%',height:'100%',objectFit:'cover',transform:`scale(${interpolate(f,[0,1000],[1.02,1.12],clamp)})`}}/><AbsoluteFill style={{background:'linear-gradient(transparent 15%,rgba(0,0,0,.65) 35%,rgba(0,0,0,.92) 75%)'}}/></>:null}
  <div style={{position:'absolute',left:150,top:285,...TYPE,fontSize:28,letterSpacing:2}}>{p.series.toUpperCase()}</div>
  {f<p.hook.end ? <>
   <div style={{...main,top:620}}><div style={{...TYPE,fontSize:46}}>{p.hook.title}</div><div style={{...TYPE,fontSize:88}}>4 → 6 servings.</div><div style={{...TYPE,fontSize:60,color:'#c4f4d4'}}>More broiler space.<br/>Same time per batch.</div></div>
   <Source text="Stored RecipeFix rewrite. Original recipe photo: licensed stock, not the adapted dish."/>
  </>: f>=p.step.start && f<p.step.end ? <>
   <div style={{...main,top:390}}><div style={{...TYPE,fontSize:42,color:'#bdd8c5'}}>{p.step.title}</div><div style={{...TYPE,fontSize:64}}>{before?'Original instruction':'RecipeFix changed the step'}</div>
    <div style={{...TYPE,fontWeight:400,fontSize:52,lineHeight:1.32}}>{segs.map((s,i)=><React.Fragment key={i}><span style={{color:s.kind==='ins'?'#c4f4d4':s.kind==='keep'?'#f8de9b':s.kind==='gap'?'#9aafa1':'white',textDecoration:s.kind==='ins'?'underline':undefined,textDecorationThickness:2,textUnderlineOffset:8}}>{s.text}</span>{' '}</React.Fragment>)}</div>
   </div><Source text="Exact excerpts from a stored production result. Recipe rewrite shown; cooking outcome has not been tested."/>
  </>: f>=p.swaps.start && f<p.swaps.end ? <>
   <div style={{...main,top:405}}><div style={{...TYPE,fontSize:64}}>And the dairy swaps.</div>{p.close.swaps.map(([a,b],i)=><div key={a} style={{...TYPE,fontSize:45,lineHeight:1.3,opacity:interpolate(f,[p.swaps.start+i*8,p.swaps.start+i*8+10],[0,1],clamp)}}><span style={{color:'#b6c4bb'}}>{a}</span><br/><span style={{color:'#c4f4d4'}}>→ {b}</span></div>)}</div><Source text="These swaps belong to this stored recipe result. They are not universal substitution ratios."/>
  </>: f>=p.result.start && f<p.result.end ? <>
   <div style={{...main,top:670}}><div style={{...TYPE,fontSize:70}}>{p.result.name}</div><div style={{...TYPE,fontSize:45}}>The ingredient list and the method change together.</div></div><Source text={p.result.photoLabel}/>
  </>: f>=p.close.start ? <>
   <div style={{...main,top:350,gap:24}}><div style={{...TYPE,fontSize:38}}>For this tikka masala, scaled to 6</div><div style={{...TYPE,fontSize:90}}>Two sheets.<br/>One at a time.</div><div style={{...TYPE,fontSize:64,color:'#c4f4d4'}}>8 to 10 minutes<br/>per batch.</div><div style={{...TYPE,fontSize:42}}>Save the step, not just the swaps.</div><div style={{...TYPE,fontSize:32,color:'#e2e9e4'}}>RecipeFix · {p.close.tie}</div></div><Source text={p.close.note}/>
  </>:null}
  {p.audio ? (Object.keys(p.audio) as Array<keyof NonNullable<TransformShortProps['audio']>>).map(k=><Sequence key={k} from={k==='hook'?0:p[k].start} layout="none"><Audio src={staticFile(p.audio![k])}/></Sequence>):null}
 </AbsoluteFill>;
};

/** A native X comparison, composed at feed size from the same verbatim excerpts. */
export const TransformFeed: React.FC<TransformShortProps> = p => <AbsoluteFill style={{background:'#102019',color:'white',fontFamily:'Inter',padding:64}}>
 <style>{FONTS}</style>
 <div style={{fontSize:24,letterSpacing:2,color:'#c5dacc'}}>RECIPEFIX · STORED RECIPE REWRITE</div>
 <div style={{fontSize:52,fontWeight:600,marginTop:20,lineHeight:1.1}}>Dairy-free tikka masala, 4 → 6 servings.</div>
 <div style={{display:'flex',gap:60,marginTop:60}}>{(['before','after'] as const).map((side,i)=><div key={side} style={{width:500}}><div style={{fontSize:28,color:'#c5dacc',marginBottom:24}}>{i?'RecipeFix changed the step':'Original instruction'}</div><div style={{fontSize:38,lineHeight:1.4}}>{p.step[side].map((s,j)=><span key={j} style={{color:s.kind==='ins'?'#c4f4d4':s.kind==='keep'?'#f8de9b':'white'}}>{s.text}{' '}</span>)}</div></div>)}</div>
 <div style={{position:'absolute',bottom:50,left:64,right:64,fontSize:24,lineHeight:1.4,color:'#c5dacc'}}>Source: stored production RecipeFix result, captured 2026-10-21. Exact excerpts. RecipeFix Original; cooking outcome not tested.</div>
</AbsoluteFill>;
