import React from 'react';
import { SocialCaptions, type SocialCaptionCue } from './SocialCaptions.js';
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame } from 'remotion';
import { FONTS } from './kit.js';
import type { NarrationBeat } from '../src/localNarration.js';

export const CHEESE_VISIBLE_COPY=['HOW DO HOLES START?','FOLLOW THE GAS.','TEST THE MILK.','THE TINY SUSPECT.','LOOK INSIDE.','A STARTING POINT.','TEST THE IDEA.','WHAT CHANGED?','THE MISSING PIECE.','CO₂ during ripening','COULD IT HOLD AIR?','Schematic · not to scale','Possible starting point · illustration','Agroscope · 2015','microfiltered milk','+ hay microparticles','2026 · experimental capillaries','Illustrated model · not an edible ingredient','microparticles','filtered milk','Most likely: trapped air','A place for a bubble to begin.','ILLUSTRATED EXPLANATION','Agroscope · research published 2015 / 2026','Experimental PEEK tubes · real X-rays','Arrows: tube sites · squares: enlarged regions','Red circle: cracks, not eyes.','Guggisberg, Bisig & Fröhlich-Wyder · 2026','Figure 2a · CC BY 4.0 · cropped'];
export const CHEESE_SCENES = ['mystery', 'gas', 'lab', 'dose', 'scan', 'nucleus', 'test', 'filter', 'reveal'] as const;
type Scene = (typeof CHEESE_SCENES)[number];
export interface CheeseMysteryProps { beats: NarrationBeat[]; frames: number; audio: string | null; captions?: SocialCaptionCue[]; researchPanels?: string[] }
const BG = '#111C2A', WHITE = '#FAF3E2', GOLD = '#F6C759', BLUE = '#8EE5E5';
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const points = [[-157,-104,32],[-65,-171,25],[70,-143,39],[171,-63,22],[-115,17,46],[19,-14,32],[125,60,48],[-105,137,29],[6,155,41],[176,160,18]];

/** Original schematic, never a simulated experimental measurement or CT image. */
export const CheeseSection: React.FC<{ x: number; y: number; growth?: number; scale?: number }> = ({ x, y, growth = 1, scale = 1 }) => <g transform={`translate(${x} ${y}) scale(${scale})`}>
  <defs><radialGradient id="cheese-gold"><stop offset="0" stopColor="#FFE59A"/><stop offset="0.74" stopColor={GOLD}/><stop offset="1" stopColor="#CF8F2B"/></radialGradient></defs>
  <circle cx="9" cy="20" r="271" fill="#000" opacity="0.26"/><circle r="270" fill="url(#cheese-gold)"/>
  <circle r="254" fill="none" stroke="#FCE7A0" strokeWidth="3" opacity="0.6"/>
  {points.map(([cx, cy, radius], i) => { const r = radius! * clamp(growth * 1.3 - i * 0.035); return <g key={i}><ellipse cx={cx} cy={cy! + 3} rx={r} ry={r * 0.81} fill="#6A421C"/><ellipse cx={cx! - 2} cy={cy! - 3} rx={r * 0.9} ry={r * 0.71} fill="#3B2C22"/><path d={`M${cx! - r * 0.6} ${cy! + r * 0.5}q${r * 0.6} ${r * 0.35} ${r * 1.2} 0`} stroke="#FFE39A" strokeWidth="4" fill="none" opacity={r > 0 ? 0.6 : 0}/></g>; })}
</g>;

export const Capillary: React.FC<{ x: number; y: number; air?: number; scale?: number; angle?: number }> = ({ x, y, air = 0.5, scale = 1, angle = 0 }) => <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
  <path d="M-180-51 L161-51 Q195-46 195 0 Q195 46 161 51H-180Z" fill="#AF885E" stroke="#E5C38C" strokeWidth="5"/>
  <path d="M-180-24H160Q179-19 179 0Q179 19 160 24H-180Z" fill="#352A25"/>
  <ellipse cx="-180" rx="24" ry="50" fill="#C6A174" stroke="#F5D396" strokeWidth="5"/><ellipse cx="-180" rx="12" ry="24" fill="#302B29"/>
  <ellipse cx={-145 + air * 160} rx={20 + air * 32} ry="21" fill={BLUE} opacity="0.88"/>
  {[-26,-8,10,28].map((dy) => <path key={dy} d={`M-130 ${dy}H135`} stroke="#6C513B" strokeWidth="2" opacity="0.5"/>)}
</g>;

const Vessel: React.FC<{ x: number; y: number; particles?: number }> = ({ x, y, particles = 0 }) => <g transform={`translate(${x} ${y})`}>
  <path d="M-44-155V-71L-125 122Q-138 159-96 159H96Q138 159 125 122L44-71V-155Z" fill="#DCECE3" fillOpacity="0.18" stroke="#DCECE3" strokeWidth="7"/>
  <path d="M-81 30L-119 124Q-125 151-96 151H96Q125 151 119 124L81 30Z" fill="#FAF3E2"/>
  {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${-65 + (i % 4) * 40} ${60 + Math.floor(i / 4) * 32}l18-7`} stroke="#BA8A42" strokeWidth="6" strokeLinecap="round" opacity={clamp(particles * 2 - i * 0.11)}/>)}
</g>;

const SceneArt: React.FC<{ scene: Scene; p: number; frame: number }> = ({ scene, p, frame }) => {
  if (scene === 'reveal') return <g>
    <g opacity={1-clamp((p-.2)*2.5)}><Capillary x={510} y={870} air={1} scale={1.55} angle={-12}/><text x="510" y="1060" textAnchor="middle" fill={BLUE} fontSize="46" fontFamily="Inter">A place for a bubble to begin.</text></g>
    <g opacity={clamp((p-.16)*2)}><CheeseSection x={510} y={905} growth={.55+p*.45} scale={1.48}/><text x="510" y="455" textAnchor="middle" fill={WHITE} fontSize="42" fontFamily="Inter">Most likely: trapped air</text></g>
  </g>;
  if (scene==='mystery') return <g><Vessel x={510} y={780}/><path d="M230 1060H790" stroke="#778B91" strokeWidth="13"/><text x="510" y="1120" textAnchor="middle" fill={WHITE} fontSize="44" fontFamily="Inter">Cleaner milk. Fewer starting points?</text></g>;
  if (scene==='nucleus') return <g>
    <path d="M105 530H915V1170H105Z" fill="#AA793B" opacity=".22"/>
    <Capillary x={510} y={900} air={p} scale={1.9} angle={-15}/>
    <path d="M590 620Q630 720 520 870" fill="none" stroke={BLUE} strokeWidth="7"/><path d="M508 851l11 30 28-14" fill="none" stroke={BLUE} strokeWidth="7"/>
    <text x="560" y="580" textAnchor="middle" fill={BLUE} fontSize="45" fontFamily="Inter">COULD IT HOLD AIR?</text>
    <text x="510" y="1120" textAnchor="middle" fill={WHITE} fontSize="42" fontFamily="Inter">Schematic · not to scale</text>
  </g>;
  if (scene==='dose') return <g>
    <CheeseSection x={510} y={810} scale={1.35} growth={.18+p*.8}/>
    <g transform={`translate(${290+p*75} ${650+p*85}) rotate(-28)`}><Capillary x={0} y={0} scale={.72} air={.65}/></g>
    <text x="510" y="1130" textAnchor="middle" fill={WHITE} fontSize="40" fontFamily="Inter">Possible starting point · illustration</text>
  </g>;
  if (scene === 'gas') return <g>
    <circle cx="510" cy="795" r="350" fill="#A46E32" opacity="0.42"/>
    <circle cx="510" cy="795" r={44+p*55} fill={BG} stroke={GOLD} strokeWidth="6"/>
    {Array.from({ length: 18 }, (_, i) => {
      const a = i * 2.399; const travel = (frame / 85 + i / 18) % 1; const r = 290 - travel * 175;
      return <g key={i} transform={`translate(${510 + Math.cos(a) * r} ${795 + Math.sin(a) * r})`}><circle r="13" fill={BLUE}/><circle cx="-12" r="5" fill={WHITE}/><circle cx="12" r="5" fill={WHITE}/></g>;
    })}
    {<g fill={BLUE} opacity="0.6"><rect x="181" y="565" width="73" height="29" rx="15" transform="rotate(26 181 565)"/><rect x="730" y="947" width="83" height="29" rx="15" transform="rotate(-22 730 947)"/></g>}
    <text x="510" y="1120" textAnchor="middle" fill={WHITE} fontSize="42" fontFamily="Inter">CO₂ during ripening</text>
  </g>;
  if (scene === 'lab') return <g>
    <Vessel x={310} y={830} particles={0}/><Vessel x={710} y={830} particles={clamp((p-.62)*3)}/>
    <path d="M130 1020H890" stroke="#778B91" strokeWidth="11"/>
    {Array.from({ length: 8 }, (_, i) => { const fall = clamp((p-.62)*3-i*.09); return <g key={i} transform={`translate(${675 + (i % 3) * 28} ${500 + fall * 350}) rotate(${i * 20})`} opacity={p>.62&&fall<1?1:0}><path d="M-16-3L16 3" stroke={GOLD} strokeWidth="7" strokeLinecap="round"/></g>; })}
    <text x="310" y="1100" textAnchor="middle" fill={WHITE} fontSize="34" fontFamily="Inter">microfiltered milk</text><text x="710" y="1100" textAnchor="middle" fill={GOLD} fontSize="34" fontFamily="Inter">+ hay microparticles</text>
    <text x="510" y="560" textAnchor="middle" fill={BLUE} fontFamily="Inter" fontSize="48">Agroscope · 2015</text>
  </g>;
  if (scene === 'scan') return <g>
    <CheeseSection x={510} y={800} growth={p} scale={1.04}/>
    <rect x={190 + p * 620} y="475" width="22" height="655" fill={BLUE} opacity="0.5"/>
    <path d="M151 548V480H219 M801 480H868V548 M151 1050V1118H219 M801 1118H868V1050" fill="none" stroke={BLUE} strokeWidth="7"/>
    <text x="510" y="1140" textAnchor="middle" fill={WHITE} fontSize="41" fontFamily="Inter">X-ray and CT imaging</text>
  </g>;
  if (scene === 'test') return <g>
    <CheeseSection x={515} y={800} growth={.7} scale={1.15}/>
    <g transform="rotate(-24 510 800)"><Capillary x={510} y={800} air={p} scale={1.45}/></g>
    <text x="510" y="520" textAnchor="middle" fill={BLUE} fontFamily="Inter" fontSize="47">2026 · experimental capillaries</text>
    <text x="510" y="1130" textAnchor="middle" fill={WHITE} fontSize="37" fontFamily="Inter">Illustrated model · not an edible ingredient</text>
  </g>;
  return <g>
    <path d="M520 500V1100M555 500V1100" stroke={BLUE} strokeWidth="10"/>
    {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M499 ${510 + i * 47}H578`} stroke={BLUE} strokeWidth="3"/>)}
    {Array.from({ length: 15 }, (_, i) => {
      const travel = (frame / 100 + i * 0.061) % 1; const x = 175 + travel * 690; const y = 575 + (i % 5) * 95;
      return i % 3 ? <circle key={i} cx={x} cy={y} r="9" fill={WHITE}/> : <path key={i} d={`M${Math.min(x, 505)} ${y}l23-9`} stroke={GOLD} strokeWidth="8" strokeLinecap="round"/>;
    })}
    <text x="296" y="1130" textAnchor="middle" fill={GOLD} fontSize="39" fontFamily="Inter">microparticles</text><text x="747" y="1130" textAnchor="middle" fill={WHITE} fontSize="39" fontFamily="Inter">filtered milk</text>
  </g>;
};

export const CheeseMystery: React.FC<CheeseMysteryProps> = ({ beats, audio, captions, researchPanels }) => {
  const frame = useCurrentFrame();
  const active = beats.find((beat) => frame >= beat.from && frame < beat.from + beat.frames) ?? beats.at(-1);
  const scene = (active?.id.split('-')[0] ?? 'mystery') as Scene;
  const same = beats.filter((beat) => beat.id.startsWith(`${scene}-`));
  const start = same[0]?.from ?? 0, end = (same.at(-1)?.from ?? 0) + (same.at(-1)?.frames ?? 1);
  const p = clamp((frame - start) / Math.max(1, end - start));
  const actualResearch = researchPanels?.length === 6 && (scene === 'scan' || active?.id === 'mystery-1');
  const panelIndex = scene === 'mystery' ? 5 : p < 0.18 ? 0 : p < 0.30 ? 1 : p < 0.42 ? 2 : p < 0.54 ? 3 : p < 0.66 ? 4 : 5;
  const title = { mystery: 'HOW DO HOLES START?', gas: 'FOLLOW THE GAS.', lab: 'TEST THE MILK.', dose: 'THE TINY SUSPECT.', scan: 'LOOK INSIDE.', nucleus: 'A STARTING POINT.', test: 'TEST THE IDEA.', filter: 'WHAT CHANGED?', reveal: 'THE MISSING PIECE.' }[scene];
  return <AbsoluteFill style={{ background: BG }}>
    <style>{FONTS}</style>{audio && <Audio src={staticFile(audio)}/>}
    <svg width="1080" height="1920" viewBox="0 0 1080 1920">
      <defs><radialGradient id="lab-light"><stop offset="0" stopColor="#315053" stopOpacity="0.55"/><stop offset="1" stopColor={BG} stopOpacity="0"/></radialGradient></defs>
      <rect width="1080" height="1920" fill={scene==='lab'?'#172C30':scene==='dose'||scene==='reveal'?'#30281E':BG}/><ellipse cx="510" cy="825" rx="550" ry="650" fill="url(#lab-light)"/>
      <path d="M120 410H900" stroke="#4B626A" strokeWidth="2"/>
      <text x="510" y="350" textAnchor="middle" fontFamily="Inter" fontWeight="600" fontSize={scene === 'mystery' || scene === 'reveal' ? 53 : 65} fill={WHITE}>{title}</text>
      <g transform={scene==='lab'?"translate(510 785) scale(1.05) translate(-510 -800)":scene==='nucleus'?"translate(510 800) scale(1.05) translate(-510 -800)":"translate(510 790) scale(1.05) translate(-510 -800)"}>{!actualResearch && <SceneArt scene={scene} p={p} frame={frame - start}/>}</g>
      {!actualResearch&&<rect x="100" y="1148" width="850" height="110" rx="8" fill={BG} opacity=".94"/>}
      <text x="120" y="1195" opacity={actualResearch ? 0 : 1} fill="#A7BDC0" fontFamily="Inter" fontSize="36">ILLUSTRATED EXPLANATION</text>
      <text x="120" y="1237" opacity={actualResearch ? 0 : 1} fill="#A7BDC0" fontFamily="Inter" fontSize="31">Agroscope · research published 2015 / 2026</text>
    </svg>
    {actualResearch && <>
      <div style={{ position: 'absolute', left: 120, top: 420, width: 780, color: BLUE, fontFamily: 'Inter', fontSize: 38 }}>Experimental PEEK tubes · real X-rays</div>
      <Img src={staticFile(researchPanels![panelIndex]!)} style={{ position: 'absolute', left: 120, top: 452, width: 780, height: 710, objectFit: 'contain' }}/>
      <div style={{ position: 'absolute', left: 120, top: 1162, width: 800, color: WHITE, fontFamily: 'Inter', fontSize: 26, lineHeight: '30px' }}>Arrows: tube sites · squares: enlarged regions{panelIndex === 5 && <><br/>Red circle: cracks, not eyes.</>}</div>
      <div style={{ position: 'absolute', left: 120, top: 1228, width: 800, color: WHITE, fontFamily: 'Inter', fontSize: 26, lineHeight: '30px' }}>Guggisberg, Bisig &amp; Fröhlich-Wyder · 2026<br/>Figure 2a · CC BY 4.0 · cropped</div>
    </>}
    <SocialCaptions cues={captions ?? []} accent={BLUE} emphasis={['gas', 'air', 'nuclei']}/>
  </AbsoluteFill>;
};
