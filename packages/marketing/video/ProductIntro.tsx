import React from 'react';
import { SocialCaptions, type SocialCaptionCue } from './SocialCaptions.js';
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame } from 'remotion';
import { FONTS } from './kit.js';
import type { NarrationBeat } from '../src/localNarration.js';

export const PRODUCT_INTRO_SCENES = ['hook', 'method', 'source', 'ingredients', 'payoff'] as const;
export interface ProductIntroProps { beats: NarrationBeat[]; frames: number; audio: string | null; captions?: SocialCaptionCue[]; foodPhoto?: string; ingredient: string; originalMethod: string; rewrittenMethod: string; ingredientQuote?: { original: string; adapted: string } }
const INK = '#2C211B', PAPER = '#F7F3EA', RED = '#A74C2A';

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

const IngredientWords: React.FC<{ text: string }> = ({ text }) => <>{text.split(' ').map((word, i) => <React.Fragment key={i}><span style={{ whiteSpace: 'nowrap' }}>{word}</span>{i < text.split(' ').length - 1 ? ' ' : ''}</React.Fragment>)}</>;

export const ProductIntro: React.FC<ProductIntroProps> = ({ beats, audio, captions, foodPhoto, ingredient, originalMethod, rewrittenMethod, ingredientQuote }) => {
  const frame = useCurrentFrame();
  const beat = beats.find((value) => frame >= value.from && frame < value.from + value.frames) ?? beats.at(-1);
  const id = (beat?.id ?? 'hook') as (typeof PRODUCT_INTRO_SCENES)[number], f = frame - (beat?.from ?? 0), p = Math.min(1, f / Math.max(1, (beat?.frames ?? 1) - 1));
  const proof = id === 'ingredients' ? ingredient : id === 'source' ? originalMethod : rewrittenMethod;
  const title = { hook: 'RECORDED RECIPE · SIX SERVINGS', ingredients: '03 · THE INGREDIENT CHANGE', source: '02 · THE ORIGINAL METHOD', method: '01 · THE REWRITTEN METHOD', payoff: 'ROOM FOR THE FULL BATCH' }[id];
  const quotedIngredient = id === 'ingredients' && ingredientQuote;
  const ending = id === 'payoff' && p > 0.6;
  const hookSplit = Math.max(0, Math.min(1, (f - 18) / 32));
  const photoPhase = Boolean(foodPhoto) && (id === 'hook' ? f < 12 : id === 'payoff' && p > 0.55);
  return <AbsoluteFill style={{ background: PAPER }}>
    <style>{FONTS}</style>{audio && <Audio src={staticFile(audio)}/>}
    {foodPhoto && <><Img src={staticFile(foodPhoto)} style={{ position: 'absolute', inset: 0, width: 1080, height: 1920, objectFit: 'cover', filter: 'blur(22px)', transform: 'scale(1.08)' }}/><AbsoluteFill style={{ background: '#F7F3EAA8' }}/></>}
    {quotedIngredient && <AbsoluteFill style={{ background: PAPER }}/> }
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'relative' }}>
      <rect width="1080" height="1920" fill={PAPER} opacity={foodPhoto ? 0 : 1}/>
      <text x="510" y="300" textAnchor="middle" fontFamily="Inter" fontWeight="600" fontSize="36" fill={INK}>{quotedIngredient ? 'QUOTED INGREDIENT CHANGE' : title}</text>
      {id === 'hook' || id === 'payoff' ? <g>
        <g opacity={photoPhase ? 0 : 1} transform={id === 'hook' ? `translate(510 790) scale(${1.5 - hookSplit * 0.5}) translate(-510 -790)` : 'translate(510 790) scale(1.15) translate(-510 -790)'}><CutletRack x={510} y={790} crowded={id === 'hook' && hookSplit < 0.1} split={id === 'payoff' ? Math.min(1, p * 2.2) : hookSplit} frame={f}/></g>
        <text x="510" y="1120" textAnchor="middle" fontFamily="Inter" fontSize="39" fill={RED}>{id === 'hook' ? 'Cooking illustration' : 'A second rack and sheet, if needed'}</text>
      </g> : <g>
        
      </g>}
    </svg>
    {photoPhase && <><Img src={staticFile(foodPhoto!)} style={{ position: 'absolute', left: 0, top: 320, width: 1080, height: 810, objectFit: 'contain' }}/><div style={{ position: 'absolute', left: 120, top: 1146, width: 780, color: INK, textAlign: 'center', fontFamily: 'Inter', fontSize: 32 }}>Recipe example photo</div></>}
    {id !== 'hook' && id !== 'payoff' && !quotedIngredient && <div style={{ position: 'absolute', left: id === 'ingredients' ? 60 : 120, top: id === 'ingredients' ? 440 : 350, width: id === 'ingredients' ? 900 : 780, padding: 0, borderRadius: 12, overflow: 'hidden', boxShadow: '0 14px 38px #2c211b30', background: '#FCFAF4', transform: `translateY(${(1 - Math.min(1, f / 15)) * 28}px)` }}>
      <Img src={staticFile(proof)} style={{ width: '100%', height: 'auto', display: 'block' }}/>
    </div>}
    {quotedIngredient && <div style={{ position: 'absolute', left: 120, top: 420, width: 780, color: INK, fontFamily: 'Inter' }}><div style={{ fontSize: 34 }}>Original</div><p style={{ fontSize: 70, fontWeight: 600, lineHeight: 1.14, margin: '16px 0 40px', textWrap: 'balance' }}><IngredientWords text={ingredientQuote!.original}/></p><div style={{ fontSize: 34 }}>Adapted for six</div><p style={{ fontSize: 70, fontWeight: 600, lineHeight: 1.14, margin: '16px 0', textWrap: 'balance' }}><IngredientWords text={ingredientQuote!.adapted}/></p></div>}
    {id !== 'hook' && id !== 'payoff' && <div style={{ position: 'absolute', left: 120, top: id === 'ingredients' ? 1010 : id === 'source' ? 1090 : 1195, width: 780, color: INK, textAlign: 'center', fontFamily: 'Inter', fontSize: 32 }}>{id === 'ingredients' ? (quotedIngredient ? 'Quoted recorded example · same recipe' : 'Recorded example · same recipe') : 'Web demo · same recipe'}</div>}
    {!photoPhase && !quotedIngredient && <div style={{ position: 'absolute', left: 120, top: 1518, width: 780, color: INK, textAlign: 'center', fontFamily: 'Inter', fontSize: 26 }}>Recipe example photo backdrop</div>}
    {ending && <div style={{ position: 'absolute', left: 120, top: 1245, width: 780, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 18, color: INK, fontFamily: 'Inter', fontSize: 42, opacity: Math.min(1, (p - 0.6) * 6) }}><Img src={staticFile('brand/recipefix-mark-512.png')} style={{ width: 58, height: 58 }}/><span>recipefix.app</span></div>}
    <SocialCaptions cues={captions ?? []} accent="#F0B59A" emphasis={['flour', 'method', 'room']}/>
  </AbsoluteFill>;
};
