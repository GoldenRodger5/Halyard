import React from 'react';
import { SocialCaptions, type SocialCaptionCue } from './SocialCaptions.js';
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame } from 'remotion';
import { FONTS } from './kit.js';
import type { NarrationBeat } from '../src/localNarration.js';

export const PRODUCT_INTRO_SCENES = ['hook', 'source', 'method', 'payoff'] as const;
export interface ProductIntroProps { beats: NarrationBeat[]; frames: number; audio: string | null; captions?: SocialCaptionCue[]; foodPhoto?: string; ingredient: string; originalMethod: string; rewrittenMethod: string; ingredientQuote?: { original: string; adapted: string } }
const INK = '#2C211B', PAPER = '#F7F3EA';

/** Original cooking illustration, never presented as captured preparation footage. */
export const CutletRack: React.FC<{ x: number; y: number; split?: number; crowded?: boolean; frame: number }> = ({ x, y, split = 0, crowded = false, frame }) => <g transform={`translate(${x} ${y})`}>
  {[0,1].map((tray) => <g key={tray} transform={`translate(${tray ? split * 255 : -split * 255} ${tray ? split * 70 : 0})`} opacity={tray ? split : 1}>
    <rect x={-250 + split * 95} y="-190" width={500 - split * 190} height="380" rx="25" fill="#9CA7A8" stroke={INK} strokeWidth="8"/>
    <rect x={-225 + split * 90} y="-165" width={450 - split * 180} height="330" rx="15" fill="#D2D5CF" stroke="#6D797B" strokeWidth="4"/>
    {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${-185 + i * (60 - split * 24)}-151V151`} stroke="#768486" strokeWidth="5"/>)}
  </g>)}
  {Array.from({ length: 6 }, (_, i) => {
    const column = i % 2, row = Math.floor(i / 2); const side = column ? 1 : -1;
    const px = side * (crowded ? 68 : 105) + side * split * 150;
    const py = (row - 1) * (crowded ? 87 : 112) + (column ? split * 70 : 0);
    const entry = i > 3 ? Math.max(0, 1 - frame / 26) * side * 400 : 0;
    return <g key={i} transform={`translate(${px + entry} ${py}) rotate(${i % 2 ? 12 : -9})`}>
      <path d="M-70-41Q-61-78-10-66Q53-75 73-25Q101 26 48 51Q3 83-49 41Q-86 17-70-41Z" fill="#CF923E" stroke="#7D4D25" strokeWidth="5"/>
      <path d="M-53-30Q-33-51-3-44Q42-51 52-21Q73 12 35 32Q-3 53-34 26" fill="#E9B45C"/>
      {Array.from({ length: 13 }, (_, j) => <circle key={j} cx={Math.sin(j * 8.1 + i) * 46} cy={Math.cos(j * 4.7 + i) * 30} r={2 + j % 3} fill={j % 2 ? '#F6D894' : '#A1662D'}/>)}
    </g>;
  })}
</g>;


export const ProductIntro: React.FC<ProductIntroProps> = ({ beats, audio, captions, foodPhoto, rewrittenMethod }) => {
  const frame=useCurrentFrame(),beat=beats.find(b=>frame>=b.from&&frame<b.from+b.frames)??beats.at(-1);
  const id=beat?.id??'hook',f=frame-(beat?.from??0);
  const split=id==='hook'?Math.max(0,Math.min(1,(f-14)/30)):1;
  const photo=id==='source'||id==='payoff'||(id==='hook'&&f<10);
  return <AbsoluteFill style={{background:PAPER}}><style>{FONTS}</style>{audio&&<Audio src={staticFile(audio)}/>}
    {photo&&foodPhoto&&<><Img src={staticFile(foodPhoto)} style={{position:'absolute',inset:0,width:1080,height:1920,objectFit:'cover',filter:'blur(12px)',transform:'scale(1.04)'}}/><AbsoluteFill style={{background:id==='source'?'#20160EC9':'#F7F3EAB8'}}/><Img src={staticFile(foodPhoto)} style={{position:'absolute',left:0,top:380,width:1080,height:810,objectFit:'contain'}}/></>}
    {id==='hook'&&<svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{position:'absolute',inset:0}}><rect x="120" y="280" width="780" height="78" rx="10" fill={PAPER} fillOpacity=".94"/><text x="510" y="330" textAnchor="middle" fontFamily="Inter" fontSize="43" fontWeight="600" fill={INK}>{f<60 ? "FOUR SERVINGS. SIX PEOPLE." : "MORE ROOM FOR SIX."}</text>{f>=10&&<g transform={`translate(510 790) scale(${1.5-split*.3}) translate(-510 -790)`}><CutletRack x={510} y={790} crowded={split<.15} split={split} frame={f}/></g>}<text x="510" y="1180" textAnchor="middle" fontFamily="Inter" fontSize="30" fill={INK}>{f>=10?'Cooking illustration · recorded recipe example':''}</text></svg>}
    {id==='source'&&<><AbsoluteFill style={{background:'#21180EB8'}}/><div style={{position:'absolute',left:120,top:360,width:780,color:'#FFF8EC',fontFamily:'Inter',textAlign:'center'}}><div style={{fontSize:38}}>RECORDED RECIPE</div><div style={{display:'flex',alignItems:'center',justifyContent:'space-around',fontSize:164,fontWeight:600,marginTop:70}}><span>4</span><span style={{fontSize:88,color:'#F0B59A'}}>→</span><span style={{transform:`scale(${1+Math.sin(Math.min(1,f/18)*Math.PI)*.08})`}}>6</span></div><div style={{fontSize:48,marginTop:20}}>servings</div><div style={{fontSize:45,marginTop:90}}>The method changes, too.</div></div></>}
    {id==='method'&&<><div style={{position:'absolute',left:120,top:325,width:780,font:'600 39px Inter',color:INK}}>ACTUAL REWRITTEN STEP · EXCERPT</div><div style={{position:'absolute',left:120,top:460,width:780,borderRadius:10,overflow:'hidden',boxShadow:'0 16px 35px #24170B26'}}><Img src={staticFile(rewrittenMethod)} style={{width:'100%',display:'block'}}/></div><svg width="1080" height="1920" style={{position:'absolute',inset:0}}><g transform="translate(510 955) scale(.75) translate(-510 -790)"><CutletRack x={510} y={790} split={1} frame={f}/></g></svg><div style={{position:'absolute',left:120,top:1190,width:780,font:'30px Inter',color:INK,textAlign:'center'}}>Same recorded recipe · genuine web demo</div></>}
    {photo&&foodPhoto&&<div style={{position:'absolute',left:120,top:1150,width:780,color:id==='source'?'#FFF8EC':INK,font:'29px Inter',textAlign:'center'}}>Original recipe photo · recorded example</div>}
    {id==='payoff'&&<div style={{position:'absolute',left:120,top:1220,width:780,display:'flex',justifyContent:'center',alignItems:'center',gap:20,color:INK,font:'48px Inter',opacity:Math.min(1,f/16)}}><Img src={staticFile('brand/recipefix-mark-512.png')} style={{width:60,height:60}}/><span>recipefix.app</span></div>}
    {id==='hook'&&<div style={{position:'absolute',left:120,top:1220,width:780,textAlign:'center',font:'600 42px Inter',color:INK}}>RecipeFix · recorded example</div>}
    <SocialCaptions cues={captions??[]} accent="#F0B59A" emphasis={['six','room','method']}/>
  </AbsoluteFill>;
};
