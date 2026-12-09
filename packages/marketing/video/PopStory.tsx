import React from 'react';
import { AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame } from 'remotion';
import { KineticCaptions, type KineticCue } from './KineticCaptions.js';
import { FONTS } from './kit.js';
import { KineticType, POP, PuzzleBackground, PuzzleTable, RevealStamp } from './trivia/kinetic.js';
import { Sparkle } from './props/KitchenProps.js';
import { ease, EASE } from './premium/motion.js';
import type { NarrationBeat } from '../src/localNarration.js';

/** "The popsicle story": the popular 1905 account (History.com) against what Frank Epperson's own patent says (US 1,505,592, granted Aug. 19, 1924). */
export const POP_BEATS = ['hook', 'night', 'morning', 'name', 'wait', 'twist', 'close'] as const;
export const POP_VISIBLE_COPY = ['FOOD HISTORY', 'THE STORY GOES', 'AGE 11', 'POPSICLE?', '1905', 'SODA POWDER', 'WATER', 'STICK', 'OUTSIDE OVERNIGHT', 'FROZEN SOLID', 'HOT WATER', 'EPPSICLES', "POP'S 'SICLES", 'PATENT FILED 1923', '18 YEARS', 'US 1,505,592', 'FROZEN CONFECTIONERY', 'AUG. 19, 1924', 'TEST TUBES', 'HANDLE STICK', 'THE OVERNIGHT STORY', 'FILED 1923', 'THE PAPER TRAIL STARTS IN 1923', 'Sources: History.com; US Patent 1,505,592', 'Voiceover is synthetic.'];
export interface PopStoryProps { beats: NarrationBeat[]; frames: number; audio: string | null; captions: KineticCue[] }

const CREAM = '#FFF5DA', GOLD = '#FFD76A', ICE = '#9FE3FF', PINK = '#FF7AA2', INK = '#2A2433', PAPER = '#F3EBD7', LIME = '#C6F24E';
const Tag: React.FC = () => <g><rect x="360" y="246" width="360" height="58" rx="29" fill={GOLD}/><text x="540" y="288" textAnchor="middle" fontFamily="Lilita One" fontSize="38" fill="#12141C" letterSpacing="4">FOOD HISTORY</text></g>;
const pop = (f: number, at: number) => spring({ frame: f - at, fps: 30, config: POP });

const Popsicle: React.FC<{ x: number; y: number; angle?: number; color: string; s?: number }> = ({ x, y, angle = 0, color, s = 1 }) => <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${s})`} stroke={INK} strokeWidth="6" strokeLinejoin="round">
  <rect x="-18" y="40" width="36" height="110" rx="14" fill="#E3C28F"/><path d="M-50 40V-60Q-50-110 0-110Q50-110 50-60V40Z" fill={color}/><path d="M-26-70Q-26-92 0-92" fill="none" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" opacity=".6"/>
</g>;
const Glass: React.FC<{ x: number; y: number; fill: number; frozen: number; s?: number; stick?: boolean }> = ({ x, y, fill, frozen, s = 1, stick = true }) => <g transform={`translate(${x} ${y}) scale(${s})`} stroke={INK} strokeWidth="6" strokeLinejoin="round">
  <path d="M-80-110L-64 100Q-62 120-40 120H40Q62 120 64 100L80-110Z" fill="#DDF3FA" opacity=".9"/>
  <path d={`M${-74 + (1 - fill) * 6} ${-110 + (1 - fill) * 120}L-61 98Q-59 112-40 112H40Q59 112 61 98L${74 - (1 - fill) * 6} ${-110 + (1 - fill) * 120}Z`} fill={frozen > 0.5 ? '#FFB3C8' : '#FF7AA2'} stroke="none"/>
  {frozen > 0.5 && [[-30, -40], [20, -10], [-10, 40], [40, 50]].map(([cx0, cy0], i) => { const cx = cx0!, cy = cy0!; return <path key={i} d={`M${cx - 10} ${cy}L${cx + 10} ${cy}M${cx} ${cy - 10}L${cx} ${cy + 10}`} stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round"/>; })}
  {stick && <rect x="-9" y="-190" width="18" height="250" rx="8" fill="#E3C28F"/>}
</g>;
const Bench: React.FC = () => <PuzzleTable>
  {[[170, PINK, -14], [380, '#FFB347', 8], [620, '#7ED6A0', -8], [830, '#7AB8FF', 12], [960, '#C98BFF', -6]].map(([x, c, a], i) => <Popsicle key={i} x={x as number} y={1650} angle={a as number} color={c as string} s={0.85}/>)}
</PuzzleTable>;
const Frame: React.FC<{ children: React.ReactNode; glow?: string }> = ({ children, glow = '#2A3A4A' }) => <AbsoluteFill><svg width="1080" height="1920" viewBox="0 0 1080 1920"><PuzzleBackground glow={glow}/><Bench/><Tag/>{children}</svg></AbsoluteFill>;

const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const q = pop(f, 30);
  return <Frame glow="#3A2A55">
    <KineticType y={440} size={96} lines={[[{ t: 'THE', at: -40 }, { t: 'STORY', at: -40, color: GOLD }, { t: 'GOES', at: -40, color: GOLD }]]}/>
    <KineticType y={600} size={110} lines={[[{ t: 'AGE', at: -40 }, { t: '11', at: -40, color: PINK }]]}/>
    <Popsicle x={540} y={950 + Math.sin(f * 0.12) * 12} color={PINK} s={2.0}/>
    {f > 30 && <g transform={`translate(840 880) scale(${q})`}><text textAnchor="middle" fontFamily="Lilita One" fontSize="150" fill={GOLD} stroke={INK} strokeWidth="14" paintOrder="stroke">?</text></g>}
    {[0, 1, 2].map((i) => <Sparkle key={i} x={[300, 780, 540][i]!} y={[860, 900, 700][i]!} s={1.3} t={(f - 34 - i * 4) / 22}/>)}
  </Frame>;
};

const Night: React.FC = () => {
  const f = useCurrentFrame();
  const a = pop(f, 6), b = pop(f, 30), c = pop(f, 54), moon = ease(f, [80, 110], [0, 1], EASE.settle);
  return <Frame glow="#1B2450">
    <KineticType y={450} size={110} lines={[[{ t: '1905', at: 0, color: GOLD }]]}/>
    <g transform={`translate(270 790) scale(${a})`}><rect x="-120" y="-70" width="240" height="120" rx="26" fill="#1E2331" stroke={GOLD} strokeWidth="6"/><text y="-8" textAnchor="middle" fontFamily="Lilita One" fontSize="40" fill={CREAM}>SODA</text><text y="34" textAnchor="middle" fontFamily="Lilita One" fontSize="40" fill={CREAM}>POWDER</text></g>
    <g transform={`translate(540 790) scale(${b})`}><rect x="-120" y="-70" width="240" height="120" rx="26" fill="#1E2331" stroke={ICE} strokeWidth="6"/><text y="-8" textAnchor="middle" fontFamily="Lilita One" fontSize="40" fill={CREAM}>WATER</text><path d="M0 8Q16 28 0 40Q-16 28 0 8Z" fill={ICE}/></g>
    <g transform={`translate(810 790) scale(${c})`}><rect x="-120" y="-70" width="240" height="120" rx="26" fill="#1E2331" stroke="#E3C28F" strokeWidth="6"/><text y="-8" textAnchor="middle" fontFamily="Lilita One" fontSize="40" fill={CREAM}>STIRRING</text><text y="34" textAnchor="middle" fontFamily="Lilita One" fontSize="40" fill={CREAM}>STICK</text></g>
    <Glass x={540} y={1130} fill={0.8} frozen={0} s={1.3}/>
    <g opacity={moon} transform="translate(860 1080)"><circle r="70" fill={GOLD}/><circle cx="26" cy="-14" r="62" fill="#1B2450"/></g>
    <text x="860" y="1215" textAnchor="middle" fontFamily="Lilita One" fontSize="40" fill={CREAM} opacity={moon}>OUTSIDE</text><text x="860" y="1262" textAnchor="middle" fontFamily="Lilita One" fontSize="40" fill={CREAM} opacity={moon}>OVERNIGHT</text>
  </Frame>;
};

const Morning: React.FC = () => {
  const f = useCurrentFrame();
  const frozen = ease(f, [8, 22], [0, 1], EASE.settle), hot = ease(f, [60, 90], [0, 1], EASE.camera), s = pop(f, 6);
  return <Frame glow="#4A5A2A">
    <KineticType y={450} size={100} lines={[[{ t: 'FROZEN', at: 0, color: ICE }, { t: 'SOLID', at: 4, color: ICE }]]}/>
    <g transform={`translate(0 ${-hot * 60})`}><Glass x={540} y={1060} fill={0.8} frozen={frozen} s={1.5 * (0.8 + 0.2 * s)}/></g>
    <g opacity={ease(f, [56, 70], [0, 1])} transform="translate(780 900)"><path d="M0 0Q-30-50 0-100Q30-50 0 0Z" fill="#FF8A3D" stroke={INK} strokeWidth="5"/><text y="60" textAnchor="middle" fontFamily="Lilita One" fontSize="44" fill={GOLD}>HOT WATER</text></g>
    <g opacity={ease(f, [96, 112], [0, 1])}><Popsicle x={310} y={930} color={PINK} s={1.7} angle={-8}/><text x="310" y="1240" textAnchor="middle" fontFamily="Lilita One" fontSize="44" fill={CREAM}>THE STICK IS THE HANDLE</text></g>
    {[0, 1, 2].map((i) => <Sparkle key={i} x={[260, 820, 520][i]!} y={[700, 740, 640][i]!} s={1.4} t={(f - 14 - i * 4) / 22}/>)}
  </Frame>;
};

const Name: React.FC = () => {
  const f = useCurrentFrame();
  const a = pop(f, 6), b = pop(f, 80), cross = ease(f, [76, 88], [0, 1], EASE.settle);
  return <Frame glow="#4A2A3A">
    <KineticType y={450} size={96} lines={[[{ t: 'WHAT', at: 0 }, { t: 'TO', at: 3 }, { t: 'CALL', at: 6 }, { t: 'IT?', at: 9, color: GOLD }]]}/>
    <g transform={`translate(540 760) scale(${a})`}><rect x="-390" y="-70" width="780" height="140" rx="30" fill="#1E2331" stroke={ICE} strokeWidth="7"/><text y="26" textAnchor="middle" fontFamily="Lilita One" fontSize="92" fill={CREAM} letterSpacing="3">EPPSICLES</text><g opacity={cross}><path d="M-340 0H340" stroke={PINK} strokeWidth="14" strokeLinecap="round"/></g></g>
    <g transform={`translate(540 1010) scale(${b})`}><rect x="-390" y="-76" width="780" height="152" rx="30" fill="#1E2331" stroke={GOLD} strokeWidth="7"/><text y="30" textAnchor="middle" fontFamily="Lilita One" fontSize="92" fill={GOLD} letterSpacing="3">POP'S 'SICLES</text></g>
    <text x="540" y="1170" textAnchor="middle" fontFamily="Lilita One" fontSize="42" fill={CREAM} opacity={ease(f, [96, 108], [0, 1])}>his children's idea</text>
  </Frame>;
};

const Wait: React.FC = () => {
  const f = useCurrentFrame();
  const bar = ease(f, [14, 90], [0, 1], EASE.camera), s = pop(f, 100);
  return <Frame glow="#2A3A55">
    <KineticType y={450} size={92} lines={[[{ t: 'PATENT', at: 0, color: GOLD }, { t: 'FILED', at: 4 }, { t: '1923', at: 8, color: GOLD }]]}/>
    <rect x="120" y="800" width="840" height="30" rx="15" fill="#1E2331" stroke="#3A4157" strokeWidth="5"/>
    <rect x="120" y="800" width={840 * bar} height="30" rx="15" fill={GOLD}/>
    <g transform="translate(120 760)"><circle r="34" fill={PINK} stroke={INK} strokeWidth="6"/></g><text x="120" y="900" textAnchor="middle" fontFamily="Lilita One" fontSize="60" fill={CREAM}>1905</text>
    <g transform={`translate(${120 + 840 * bar} 760)`}><circle r="34" fill={GOLD} stroke={INK} strokeWidth="6"/></g><text x="960" y="900" textAnchor="middle" fontFamily="Lilita One" fontSize="60" fill={CREAM} opacity={bar > 0.95 ? 1 : 0.2}>1923</text>
    <g transform={`translate(540 1090) scale(${s})`} opacity={s}><rect x="-300" y="-70" width="600" height="140" rx="30" fill="#1E2331" stroke={GOLD} strokeWidth="7"/><text y="28" textAnchor="middle" fontFamily="Lilita One" fontSize="80" fill={GOLD}>18 YEARS</text></g>
  </Frame>;
};

const TestTube: React.FC<{ x: number; y: number; a?: number }> = ({ x, y, a = 0 }) => <g transform={`translate(${x} ${y}) rotate(${a})`} stroke={INK} strokeWidth="5" strokeLinejoin="round"><path d="M-26-80V50Q-26 84 0 84Q26 84 26 50V-80Z" fill="#DDF3FA"/><path d="M-22-10V50Q-22 78 0 78Q22 78 22 50V-10Z" fill={PINK}/><rect x="-8" y="-150" width="16" height="130" rx="6" fill="#E3C28F"/></g>;
const Twist: React.FC = () => {
  const f = useCurrentFrame();
  const paper = pop(f, 6), l = ease(f, [40, 60], [0, 1], EASE.settle);
  return <Frame glow="#3A3A22">
    <KineticType y={450} size={84} lines={[[{ t: 'THE', at: 0 }, { t: 'PATENT', at: 4, color: GOLD }, { t: 'SAYS', at: 8 }]]}/>
    <g transform={`translate(540 ${870 + Math.sin(f * 0.08) * 8}) rotate(-2) scale(${paper})`} stroke={INK} strokeWidth="6"><rect x="-370" y="-250" width="740" height="500" rx="14" fill={PAPER}/>
      <text y="-170" textAnchor="middle" fontFamily="Lilita One" fontSize="46" fill="#7A2E2E" stroke="none">US 1,505,592</text>
      <text y="-110" textAnchor="middle" fontFamily="Lilita One" fontSize="64" fill={INK} stroke="none">FROZEN CONFECTIONERY</text>
      <text y="-52" textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize="36" fill="#5A4A60" stroke="none">granted AUG. 19, 1924</text>
      <g opacity={l}><TestTube x={-190} y={110} a={-6}/><TestTube x={-60} y={110} a={4}/><TestTube x={70} y={110} a={-3}/><text x="240" y="76" textAnchor="middle" fontFamily="Lilita One" fontSize="30" fill={INK} stroke="none">TEST TUBES</text><text x="240" y="118" textAnchor="middle" fontFamily="Lilita One" fontSize="30" fill={INK} stroke="none">+ HANDLE STICK</text></g></g>
  </Frame>;
};

const Close: React.FC = () => {
  const f = useCurrentFrame();
  const l = pop(f, 4), r = pop(f, 40), line = ease(f, [76, 92], [0, 1], EASE.settle);
  return <Frame glow="#2A3A4A">
    <KineticType y={450} size={80} lines={[[{ t: 'TWO', at: 0 }, { t: 'RECORDS', at: 4 }]]}/>
    <g transform={`translate(300 ${735 + 9 * Math.sin(f / 9)}) scale(${l})`}><rect x="-210" y="-230" width="420" height="460" rx="30" fill="#1E2331" stroke={PINK} strokeWidth="7"/><g transform="translate(0 -20) scale(1.0)"><Glass x={0} y={0} fill={0.8} frozen={1} s={1.0}/></g><text y="190" textAnchor="middle" fontFamily="Lilita One" fontSize="38" fill={CREAM}>THE OVERNIGHT STORY</text></g>
    <g transform={`translate(780 ${735 + 9 * Math.sin(f / 9 + 2)}) scale(${r})`}><rect x="-210" y="-230" width="420" height="460" rx="30" fill="#1E2331" stroke={GOLD} strokeWidth="7"/><g transform="translate(0 -26)"><rect x="-120" y="-130" width="240" height="250" rx="10" fill={PAPER} stroke={INK} strokeWidth="5"/><text y="-92" textAnchor="middle" fontFamily="Lilita One" fontSize="30" fill="#7A2E2E">FILED</text><text y="-42" textAnchor="middle" fontFamily="Lilita One" fontSize="52" fill={INK}>1923</text><g transform="translate(0 74) scale(.5)"><TestTube x={-80} y={0} a={-6}/><TestTube x={80} y={0} a={5}/></g></g><text y="190" textAnchor="middle" fontFamily="Lilita One" fontSize="44" fill={CREAM}>THE PAPER TRAIL</text></g>
    <g opacity={line}><rect x="70" y="1024" width="940" height="214" rx="26" fill="#1E2331" stroke="#3A4157" strokeWidth="5"/>
      <text x="540" y="1066" textAnchor="middle" fontFamily="Lilita One" fontSize="36" fill={GOLD} letterSpacing="3">SOURCES</text>
      <text x="540" y="1110" textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize="36" fill="#E4E8F4">History.com, Frozen History</text>
      <text x="540" y="1152" textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize="36" fill="#E4E8F4">US Patent 1,505,592 (1924)</text>
      <text x="540" y="1210" textAnchor="middle" fontFamily="Inter" fontWeight={700} fontSize="38" fill={GOLD}>Voiceover is synthetic.</text></g>
  </Frame>;
};

const Drift: React.FC<{ frames: number; children: React.ReactNode }> = ({ frames, children }) => {
  const f = useCurrentFrame();
  const k = f / Math.max(1, frames);
  return <AbsoluteFill style={{ transform: `scale(${1 + 0.07 * k}) translateY(${-18 * k}px)`, transformOrigin: '50% 45%' }}>{children}</AbsoluteFill>;
};
const SCENES: Record<(typeof POP_BEATS)[number], React.FC> = { hook: Hook, night: Night, morning: Morning, name: Name, wait: Wait, twist: Twist, close: Close };
export const PopStory: React.FC<PopStoryProps> = ({ beats, audio, captions }) => <AbsoluteFill><style>{FONTS}</style>{audio && <Audio src={staticFile(audio)}/>}
  {beats.map((b) => { const Scene = SCENES[b.id as (typeof POP_BEATS)[number]]; return <Sequence key={b.id} from={b.from} durationInFrames={b.frames}><Drift frames={b.frames}><Scene/></Drift></Sequence>; })}
  <KineticCaptions cues={captions} accent={GOLD} pop={false} wordGap={0.3}/>
</AbsoluteFill>;
