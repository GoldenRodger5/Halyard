import React from 'react';
import { AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame } from 'remotion';
import { KineticCaptions, type KineticCue } from './KineticCaptions.js';
import { FONTS } from './kit.js';
import { NUT_LABEL, NutArt, type NutId } from './trivia/NutArt.js';
import { CountdownRing, KineticType, POP, PuzzleBackground, PuzzleTable, RevealStamp } from './trivia/kinetic.js';
import { Sparkle } from './props/KitchenProps.js';
import { ease, EASE } from './premium/motion.js';
import type { NarrationBeat } from '../src/localNarration.js';

/** "Which of these is a true nut?" An ELIMINATION puzzle: the clues knock cards out one by one until one is left.
 * (The berry puzzle is a spot-the-odd-one-out; this one is the reverse, three wrong and one right.)
 */
export const NUT_BEATS = ['hook', 'clue1', 'clue2', 'clue3', 'pause', 'reveal', 'explain', 'close'] as const;
export const NUT_VISIBLE_COPY = ['FOOD PUZZLE', 'ONLY ONE IS A TRUE NUT', 'STRICT BOTANY', 'CLUE 1', 'HARD SHELL', 'DOES NOT OPEN BY ITSELF', 'CLUE 2', 'A PEANUT IS A LEGUME', 'PODS GROW UNDERGROUND', 'LEGUME', 'CLUE 3', 'ALMONDS AND CASHEWS ARE DRUPES', 'DRUPE', 'PICK ONE.', 'HAZELNUT', 'TRUE NUT', 'SHELL = OVARY WALL', 'DRUPE', 'Sources: Washington State, Oregon State, Illinois, NC State Extension', 'Voiceover is synthetic.'];
export const NUT_IDS: readonly NutId[] = ['peanut', 'almond', 'cashew', 'hazelnut'];
export interface NutPuzzleProps { beats: NarrationBeat[]; frames: number; audio: string | null; captions: KineticCue[] }

const CREAM = '#FFF5DA', LIME = '#C6F24E', AMBER = '#FFD76A', PINK = '#FF5A6E', INK = '#12141C', TAN = '#E7B97C';
const GRID = [[300, 786], [780, 786], [300, 1118], [780, 1118]] as const;
const Tag: React.FC = () => <g><rect x="380" y="246" width="320" height="58" rx="29" fill={LIME}/><text x="540" y="288" textAnchor="middle" fontFamily="Lilita One" fontSize="38" fill={INK} letterSpacing="4">FOOD PUZZLE</text></g>;
const Badge: React.FC<{ text: string; at: number }> = ({ text, at }) => { const f = useCurrentFrame(); const s = spring({ frame: f - at, fps: 30, config: POP }); return <g transform={`translate(${540 + (1 - s) * -420} 392) rotate(${-3 * s})`} opacity={Math.min(1, s * 3)}><rect x="-130" y="-46" width="260" height="84" rx="42" fill={AMBER}/><text y="22" textAnchor="middle" fontFamily="Lilita One" fontSize="62" fill={INK} letterSpacing="3">{text}</text></g>; };
const Card: React.FC<{ id: NutId; x: number; y: number; w?: number; h?: number; at?: number; out?: number; tag?: string; border?: string; bob?: number; mode?: 'whole' | 'cut'; label?: boolean }> = ({ id, x, y, w = 440, h = 312, at = 0, out = 0, tag, border = '#3A4157', bob = 0, mode = 'whole', label = true }) => {
  const f = useCurrentFrame();
  const s = spring({ frame: f - at, fps: 30, config: POP });
  const art = Math.min(w, h) / 330 * 1.1;
  return <g transform={`translate(${x} ${y + Math.sin(f * 0.1 + x) * bob}) scale(${0.7 + 0.3 * s})`} opacity={Math.min(1, (f - at + 3) / 4)}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="34" fill="#1E2331" stroke={border} strokeWidth="6"/>
    <g opacity={1 - 0.62 * out} transform={`translate(0 ${label ? -26 : 0}) scale(${art})`}><NutArt id={id} mode={mode}/></g>
    {label && <text y={h / 2 - 26} textAnchor="middle" fontFamily="Lilita One" fontSize={Math.min(46, w / 8.6)} fill={CREAM} letterSpacing="2" opacity={1 - 0.5 * out}>{NUT_LABEL[id]}</text>}
    {out > 0 && <g opacity={out}><path d={`M${-w / 2 + 40} ${-h / 2 + 36}L${w / 2 - 40} ${h / 2 - 70}M${w / 2 - 40} ${-h / 2 + 36}L${-w / 2 + 40} ${h / 2 - 70}`} stroke={PINK} strokeWidth="16" strokeLinecap="round"/>
      {tag && <g transform={`translate(0 ${h / 2 + 6})`}><rect x="-110" y="-24" width="220" height="46" rx="12" fill={INK} stroke={PINK} strokeWidth="5"/><text y="9" textAnchor="middle" fontFamily="Lilita One" fontSize="30" fill={PINK} letterSpacing="2">{tag}</text></g>}</g>}
  </g>;
};
const TableNuts: React.FC = () => <PuzzleTable>
  {NUT_IDS.map((id, i) => <g key={id} transform={`translate(${[170, 420, 680, 920][i]} ${[1700, 1692, 1700, 1696][i]}) scale(0.8) rotate(${[-8, 6, -4, 9][i]})`}><ellipse cy="86" rx="100" ry="18" fill="#3B2615" opacity=".35"/><NutArt id={id}/></g>)}
</PuzzleTable>;
const Frame: React.FC<{ children: React.ReactNode; glow?: string }> = ({ children, glow }) => <AbsoluteFill><svg width="1080" height="1920" viewBox="0 0 1080 1920"><PuzzleBackground glow={glow}/><TableNuts/><Tag/>{children}</svg></AbsoluteFill>;

const Hook: React.FC = () => <Frame>
  <KineticType y={440} size={92} lines={[[{ t: 'ONLY', at: -40 }, { t: 'ONE', at: -40 }, { t: 'IS', at: -40 }], [{ t: 'A', at: -40 }, { t: 'TRUE', at: -40, color: LIME }, { t: 'NUT', at: -40, color: LIME }]]}/>
  <text x="540" y="598" textAnchor="middle" fontFamily="Lilita One" fontSize="40" fill={TAN} letterSpacing="4">BY STRICT BOTANY</text>
  {NUT_IDS.map((id, i) => <Card key={id} id={id} x={GRID[i]![0]} y={GRID[i]![1] + 20} h={300} at={-40} bob={10}/>)}
</Frame>;

const Clue1: React.FC = () => {
  const f = useCurrentFrame();
  const lock = spring({ frame: f - 40, fps: 30, config: POP }), crack = ease(f, [20, 60], [0, 1], EASE.settle);
  return <Frame glow="#4A3A22">
    <Badge text="CLUE 1" at={0}/>
    <KineticType y={560} size={96} lines={[[{ t: 'HARD', at: 6, color: LIME }, { t: 'SHELL', at: 10, color: LIME }], [{ t: 'THAT', at: 16 }, { t: 'STAYS', at: 20 }], [{ t: 'CLOSED', at: 26, color: AMBER }]]}/>
    <g transform={`translate(540 1060) scale(${1.5 + 0.1 * Math.sin(f * 0.1)})`}><NutArt id="hazelnut" mode="whole"/></g>
    <g transform={`translate(760 ${1000 - 24 * (1 - lock)}) scale(${lock})`} opacity={lock}><rect x="-70" y="-10" width="140" height="110" rx="22" fill={AMBER} stroke={INK} strokeWidth="8"/><path d="M-40-10V-50Q-40-96 0-96Q40-96 40-50V-10" fill="none" stroke={INK} strokeWidth="16"/><circle cy="44" r="14" fill={INK}/></g>
    <g opacity={crack}><path d="M380 1130Q300 1130 270 1090M700 1130Q780 1130 810 1090" stroke={PINK} strokeWidth="9" strokeLinecap="round" strokeDasharray="4 18"/></g>
  </Frame>;
};

const Clue2: React.FC = () => {
  const f = useCurrentFrame();
  const x = spring({ frame: f - 44, fps: 30, config: POP }), pod = ease(f, [20, 56], [0, 1], EASE.settle);
  return <Frame glow="#2F3A2A">
    <Badge text="CLUE 2" at={0}/>
    <KineticType y={560} size={84} lines={[[{ t: 'A', at: 6 }, { t: 'PEANUT', at: 9, color: LIME }, { t: 'IS', at: 13 }], [{ t: 'A', at: 18 }, { t: 'LEGUME.', at: 22, color: AMBER }]]}/>
    <rect x="80" y="880" width="920" height="40" rx="14" fill="#4FA85A" stroke={INK} strokeWidth="6"/>
    <rect x="80" y="920" width="920" height="320" rx="10" fill="#6B4A2B" stroke={INK} strokeWidth="6"/>
    <path d="M540 880V700" stroke="#4FA85A" strokeWidth="14" strokeLinecap="round"/><path d="M540 760Q470 720 450 770Q500 800 540 760ZM540 740Q610 690 640 740Q590 780 540 740Z" fill="#6FD066" stroke={INK} strokeWidth="5"/>
    <g transform={`translate(540 ${1080 + (1 - pod) * -90}) scale(${1.25 * pod})`}><NutArt id="peanut"/></g>
    <text x="540" y="1214" textAnchor="middle" fontFamily="Lilita One" fontSize="46" fill={CREAM} opacity={pod}>PODS GROW UNDERGROUND</text>
    <g transform={`translate(890 ${700}) scale(${x})`}><circle r="92" fill="#1E2331" stroke={PINK} strokeWidth="8"/><text y="12" textAnchor="middle" fontFamily="Lilita One" fontSize="32" fill={PINK}>NOT A</text><text y="48" textAnchor="middle" fontFamily="Lilita One" fontSize="32" fill={PINK}>TRUE NUT</text></g>
  </Frame>;
};

const Clue3: React.FC = () => {
  const f = useCurrentFrame();
  return <Frame glow="#3A3220">
    <Badge text="CLUE 3" at={0}/>
    <KineticType y={560} size={84} lines={[[{ t: 'ALMONDS', at: 6, color: LIME }], [{ t: 'AND', at: 12 }, { t: 'CASHEWS', at: 16, color: LIME }], [{ t: 'ARE', at: 22 }, { t: 'DRUPES.', at: 26, color: AMBER }]]}/>
    <Card id="almond" x={290} y={1060} w={400} h={240} out={ease(f, [40, 52], [0, 1], EASE.settle)} tag="DRUPE" at={0}/><Card id="cashew" x={790} y={1060} w={400} h={240} out={ease(f, [52, 64], [0, 1], EASE.settle)} tag="DRUPE" at={0}/>
  </Frame>;
};

const Pause: React.FC<{ bf: number }> = ({ bf }) => {
  const f = useCurrentFrame();
  const start = Math.max(40, bf - 110);
  return <Frame glow="#2A3555">
    <KineticType y={440} size={104} lines={[[{ t: 'PICK', at: 0 }, { t: 'ONE.', at: 6, color: AMBER }]]}/>
    <CountdownRing x={540} y={640} r={96} start={start} seconds={3}/>
    {f > start + 92 && <text x="540" y="672" textAnchor="middle" fontFamily="Lilita One" fontSize="92" fill={LIME}>TIME!</text>}
    {NUT_IDS.map((id, i) => <Card key={id} id={id} x={[300, 780, 300, 780][i]!} y={[840, 840, 1150, 1150][i]!} h={270} at={2 + i * 3} out={id === 'peanut' ? ease(f, [14, 26], [0, 1], EASE.settle) : 0} tag={id === 'peanut' ? 'LEGUME' : undefined} bob={f > start ? 3 : 0}/>)}
  </Frame>;
};

const Reveal: React.FC = () => {
  const f = useCurrentFrame();
  const s = spring({ frame: f - 4, fps: 30, config: POP });
  return <Frame glow="#4A3A22">
    <KineticType y={470} size={124} lines={[[{ t: 'HAZELNUT', at: 2, color: LIME }]]}/>
    <g transform={`translate(540 880) scale(${0.4 + 1.55 * s})`}><NutArt id="hazelnut"/></g>
    <RevealStamp x={540} y={1180} at={14} text="TRUE NUT" color={LIME}/>
    {[0, 1, 2, 3, 4, 5].map((i) => <Sparkle key={i} x={[260, 830, 200, 880, 420, 700][i]!} y={[640, 700, 960, 940, 1040, 600][i]!} s={1.5} t={(f - 16 - i * 3) / 22}/>)}
  </Frame>;
};

const Explain: React.FC = () => {
  const f = useCurrentFrame();
  const a = spring({ frame: f - 14, fps: 30, config: POP }), b = spring({ frame: f - 62, fps: 30, config: POP });
  return <Frame glow="#3A3220">
    <KineticType y={450} size={92} lines={[[{ t: 'SHELL', at: 0, color: LIME }, { t: '=', at: 4 }, { t: 'OVARY', at: 8, color: LIME }, { t: 'WALL', at: 12, color: LIME }]]}/>
    <g transform="translate(540 790) scale(1.5)"><NutArt id="hazelnut" mode="cut"/></g>
    <g opacity={a}><path d="M640 740L760 650" stroke={LIME} strokeWidth="6" strokeLinecap="round"/><text x="830" y="640" textAnchor="middle" fontFamily="Lilita One" fontSize="40" fill={CREAM}>STAYS CLOSED</text></g>
    <g opacity={b} transform={`translate(0 ${(1 - b) * 20})`}>
      <Card id="almond" x={290} y={1120} w={400} h={240} out={1} tag="DRUPE" at={0}/><Card id="cashew" x={790} y={1120} w={400} h={240} out={1} tag="DRUPE" at={0}/>
    </g>
  </Frame>;
};

const Close: React.FC = () => {
  const f = useCurrentFrame();
  const ids = NUT_IDS, tags = ['LEGUME', 'DRUPE', 'DRUPE', ''];
  return <Frame glow="#2F3A2A">
    <KineticType y={450} size={92} lines={[[{ t: 'STRICT', at: 0, color: LIME }, { t: 'BOTANY:', at: 6 }], [{ t: 'HAZELNUT', at: 12, color: AMBER }]]}/>
    {ids.map((id, i) => <Card key={id} id={id} x={[300, 780, 300, 780][i]!} y={[690, 690, 940, 940][i]!} h={220} at={8 + i * 4} out={i < 3 ? ease(f, [20 + i * 8, 30 + i * 8], [0, 1], EASE.settle) : 0} tag={tags[i] || undefined} border={id === 'hazelnut' ? LIME : '#3A4157'}/>)}
    <g opacity={ease(f, [60, 74], [0, 1], EASE.settle)}><rect x="60" y="1104" width="960" height="180" rx="22" fill="#1E2331" stroke="#3A4157" strokeWidth="4"/>
      <text x="540" y="1146" textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize="34" fill="#C9CFE2">Sources: Washington State, Oregon State,</text>
      <text x="540" y="1188" textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize="34" fill="#C9CFE2">Illinois, NC State Extension</text>
      <text x="540" y="1252" textAnchor="middle" fontFamily="Inter" fontWeight={700} fontSize="38" fill={AMBER}>Voiceover is synthetic.</text></g>
  </Frame>;
};

const Drift: React.FC<{ frames: number; children: React.ReactNode }> = ({ frames, children }) => {
  const f = useCurrentFrame();
  const k = f / Math.max(1, frames);
  return <AbsoluteFill style={{ transform: `scale(${1 + 0.09 * k}) translateY(${-22 * k}px)`, transformOrigin: '50% 45%' }}>{children}</AbsoluteFill>;
};
const SCENES: Record<string, React.FC<{ bf: number }>> = { hook: () => <Hook/>, clue1: () => <Clue1/>, clue2: () => <Clue2/>, clue3: () => <Clue3/>, pause: ({ bf }) => <Pause bf={bf}/>, reveal: () => <Reveal/>, explain: () => <Explain/>, close: () => <Close/> };
export const NutPuzzle: React.FC<NutPuzzleProps> = ({ beats, audio, captions }) => <AbsoluteFill><style>{FONTS}</style>{audio && <Audio src={staticFile(audio)}/>}
  {beats.map((b) => { const Scene = SCENES[b.id]!; return <Sequence key={b.id} from={b.from} durationInFrames={b.frames}><Drift frames={b.frames}><Scene bf={b.frames}/></Drift></Sequence>; })}
  <KineticCaptions cues={captions} accent={AMBER} pop={false} wordGap={0.3}/>
</AbsoluteFill>;
