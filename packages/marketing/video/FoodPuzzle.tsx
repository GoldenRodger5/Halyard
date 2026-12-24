import React from 'react';
import { AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame } from 'remotion';
import { KineticCaptions, type KineticCue } from './KineticCaptions.js';
import { FONTS } from './kit.js';
import { FRUIT_LABEL, FruitArt, type FruitId } from './trivia/FruitArt.js';
import { CountdownRing, KineticType, POP, PuzzleBackground, PuzzleTable, RevealStamp } from './trivia/kinetic.js';
import { Sparkle } from './props/KitchenProps.js';
import { ease, EASE } from './premium/motion.js';
import type { NarrationBeat } from '../src/localNarration.js';
import { SynthVoiceNote } from './SynthVoiceNote.js';

export const PUZZLE_BEATS = ['hook', 'clue1', 'clue2', 'pause', 'reveal', 'explain', 'close'] as const;
export const PUZZLE_VISIBLE_COPY = ['FOOD PUZZLE', 'WHICH ONE ISN\'T A BERRY?', 'CLUE 1', 'THE FLESH GROWS FROM THE OVARY.', 'CLUE 2', 'SEEDS INSIDE THE FLESH', 'PICK ONE.', 'NOT A BERRY', 'SEEDS OUTSIDE', 'EACH SPECK = A TINY FRUIT', 'RED FLESH = FLOWER BASE', 'BERRIES, BOTANICALLY', 'FLESH FROM THE OVARY. SEEDS INSIDE.', 'Sources: UC ANR; Leeward Community College', 'Botany in Hawaii; Science Notes', 'Voiceover is synthetic.'];
export const PUZZLE_FRUITS: readonly FruitId[] = ['banana', 'tomato', 'watermelon', 'strawberry'];
export interface FoodPuzzleProps { beats: NarrationBeat[]; frames: number; audio: string | null; captions: KineticCue[] }

const CREAM = '#FFF5DA', LIME = '#C6F24E', AMBER = '#FFD76A', PINK = '#FF5A6E', INK = '#12141C';
const GRID = [[300, 806], [780, 806], [300, 1138], [780, 1138]] as const;

const Tag: React.FC = () => <g><rect x="380" y="246" width="320" height="58" rx="29" fill={LIME}/><text x="540" y="288" textAnchor="middle" fontFamily="Lilita One" fontSize="38" fill={INK} letterSpacing="4">FOOD PUZZLE</text></g>;
const Badge: React.FC<{ text: string; at: number }> = ({ text, at }) => { const f = useCurrentFrame(); const s = spring({ frame: f - at, fps: 30, config: POP }); return <g transform={`translate(${540 + (1 - s) * -420} 392) rotate(${-3 * s})`} opacity={Math.min(1, s * 3)}><rect x="-150" y="-50" width="300" height="86" rx="43" fill={AMBER}/><text y="14" textAnchor="middle" fontFamily="Lilita One" fontSize="62" fill={INK} letterSpacing="3">{text}</text></g>; };
const Card: React.FC<{ id: FruitId; x: number; y: number; w?: number; h?: number; mode?: 'whole' | 'cut'; ring?: number; at?: number; label?: boolean; scale?: number; dim?: number; border?: string; bob?: number; wig?: number }> = ({ id, x, y, w = 400, h = 310, mode = 'whole', ring = 0, at = 0, label = true, scale = 1, dim = 1, border = '#3A4157', bob = 0, wig = 0 }) => {
  const f = useCurrentFrame();
  const s = spring({ frame: f - at, fps: 30, config: POP });
  const art = Math.min(w, h) / 330 * 1.12;
  return <g transform={`translate(${x} ${y + Math.sin(f * 0.1 + x) * bob}) scale(${(0.7 + 0.3 * s) * scale}) rotate(${Math.sin(f * 0.14 + x) * wig})`} opacity={dim * Math.min(1, (f - at + 3) / 4)}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="34" fill="#1E2331" stroke={border} strokeWidth="6"/>
    <g transform={`translate(0 ${label ? -26 : 0}) scale(${art})`}><FruitArt id={id} mode={mode} ring={ring}/></g>
    {label && <text y={h / 2 - 26} textAnchor="middle" fontFamily="Lilita One" fontSize={Math.min(46, w / 8.6)} fill={CREAM} letterSpacing="2">{FRUIT_LABEL[id]}</text>}
  </g>;
};
const TableFruit: React.FC = () => <PuzzleTable>
  {PUZZLE_FRUITS.map((id, i) => <g key={id} transform={`translate(${[170, 420, 680, 920][i]} ${[1700, 1690, 1700, 1696][i]}) scale(0.78) rotate(${[-8, 6, -4, 9][i]})`}><ellipse cy="96" rx="104" ry="20" fill="#3B2615" opacity=".35"/><FruitArt id={id}/></g>)}
</PuzzleTable>;
const Frame: React.FC<{ children: React.ReactNode; glow?: string }> = ({ children, glow }) => <AbsoluteFill><svg width="1080" height="1920" viewBox="0 0 1080 1920"><PuzzleBackground glow={glow}/><TableFruit/><Tag/>{children}</svg></AbsoluteFill>;

const Hook: React.FC = () => {
  return <Frame>
    <KineticType y={452} size={126} lines={[[{ t: 'WHICH', at: -40 }, { t: 'ONE', at: -40 }], [{ t: "ISN'T", at: -40 }, { t: 'A', at: -40 }, { t: 'BERRY?', at: -40, color: PINK }]]}/>
    {PUZZLE_FRUITS.map((id, i) => <Card key={id} id={id} x={GRID[i]![0]} y={GRID[i]![1] - 20} w={440} h={312} at={-40} bob={12} wig={2.2}/>)}
  </Frame>;
};

const Clue1: React.FC = () => {
  const f = useCurrentFrame();
  const arrow = ease(f, [48, 66], [0, 1], EASE.pen), grow = ease(f, [62, 90], [0, 1], EASE.settle), pulse = 0.5 + 0.5 * Math.sin(f * 0.28), ovaryIn = spring({ frame: f - 26, fps: 30, config: POP });
  return <Frame>
    <Badge text="CLUE 1" at={0}/>
    <KineticType y={540} size={92} lines={[[{ t: 'THE', at: 6 }, { t: 'FLESH', at: 9, color: LIME }], [{ t: 'GROWS FROM', at: 14 }], [{ t: 'THE', at: 20 }, { t: 'OVARY.', at: 24, color: LIME }]]}/>
    <g transform="translate(300 930) scale(1.08)">
      {Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx="0" cy="-92" rx="40" ry="74" transform={`rotate(${i * 45})`} fill="#FF9CC0" stroke="#2A2433" strokeWidth="5"/>)}
      <circle r="62" fill="#FFD76A" stroke="#2A2433" strokeWidth="6"/>
      <circle r={30 + pulse * 5} fill={LIME} stroke="#2A2433" strokeWidth="5" transform={`scale(${ovaryIn})`}/>
      <circle r={44 + pulse * 10} fill="none" stroke={LIME} strokeWidth="5" opacity={0.7 * ovaryIn}/>
      <text y="196" textAnchor="middle" fontFamily="Lilita One" fontSize="46" fill={LIME} opacity={ovaryIn}>OVARY</text>
    </g>
    <path d="M440 930H640" stroke={CREAM} strokeWidth="12" strokeLinecap="round" strokeDasharray="200" strokeDashoffset={200 * (1 - arrow)} fill="none"/>
    <path d="M610 895L650 930L610 965" stroke={CREAM} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={arrow > 0.9 ? 1 : 0}/>
    <g transform={`translate(800 930) scale(${0.35 + 0.65 * grow})`}><circle r="112" fill="#B2386A" stroke="#2A2433" strokeWidth="7"/><circle r="92" fill="#D95A8A"/>{[[-30, -28], [28, -22], [0, 22], [-38, 30], [36, 34]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="9" ry="13" fill="#FFF1C2" stroke="#2A2433" strokeWidth="3"/>)}</g>
    <text x="800" y="1100" textAnchor="middle" fontFamily="Lilita One" fontSize="56" fill={CREAM} opacity={grow}>BERRY</text>
  </Frame>;
};

const Clue2: React.FC = () => {
  const f = useCurrentFrame();
  const ring = ease(f, [40, 56], [0, 1], EASE.settle) * (0.65 + 0.35 * Math.sin(f * 0.25));
  return <Frame>
    <Badge text="CLUE 2" at={0}/>
    <KineticType y={560} size={92} lines={[[{ t: 'SEEDS', at: 8, color: LIME }, { t: 'INSIDE', at: 12, color: LIME }], [{ t: 'THE', at: 18 }, { t: 'FLESH', at: 22 }]]}/>
    {PUZZLE_FRUITS.map((id, i) => <Card key={id} id={id} x={[300, 780, 300, 780][i]!} y={[830, 830, 1130, 1130][i]!} w={440} h={280} mode="cut" ring={ring} at={8 + i * 5} label={false}/>)}
    {PUZZLE_FRUITS.map((id, i) => <text key={id} x={[300, 780, 300, 780][i]!} y={[830, 830, 1130, 1130][i]! + 112} textAnchor="middle" fontFamily="Lilita One" fontSize="34" fill={CREAM} opacity={Math.min(1, (f - 14 - i * 5) / 6)}>{FRUIT_LABEL[id]}</text>)}
  </Frame>;
};

const Pause: React.FC<{ bf: number }> = ({ bf }) => {
  const f = useCurrentFrame();
  const start = Math.max(40, bf - 110);
  return <Frame glow="#2A3555">
    <KineticType y={440} size={104} lines={[[{ t: 'PICK', at: 0 }, { t: 'ONE.', at: 6, color: AMBER }]]}/>
    <CountdownRing x={540} y={640} r={96} start={start} seconds={3}/>
    {f > start + 92 && <text x="540" y="672" textAnchor="middle" fontFamily="Lilita One" fontSize="92" fill={LIME}>TIME!</text>}
    {PUZZLE_FRUITS.map((id, i) => <Card key={id} id={id} x={[300, 780, 300, 780][i]!} y={[840, 840, 1130, 1130][i]!} w={440} h={270} at={2 + i * 3} bob={f > start ? 3 : 0}/>)}
  </Frame>;
};

const Reveal: React.FC = () => {
  const f = useCurrentFrame();
  const s = spring({ frame: f - 4, fps: 30, config: POP });
  return <Frame glow="#5A2236">
    <KineticType y={470} size={124} lines={[[{ t: 'STRAWBERRY', at: 2, color: PINK }]]}/>
    <g transform={`translate(540 860) scale(${0.4 + 1.5 * s})`}><FruitArt id="strawberry"/></g>
    <RevealStamp x={560} y={1150} at={14} text="NOT A BERRY"/>
    {[0, 1, 2, 3, 4, 5].map((i) => <Sparkle key={i} x={[260, 830, 200, 880, 420, 700][i]!} y={[640, 700, 960, 940, 1040, 600][i]!} s={1.5} t={(f - 16 - i * 3) / 22}/>)}
  </Frame>;
};

const Explain: React.FC = () => {
  const f = useCurrentFrame();
  const c1 = spring({ frame: f - 12, fps: 30, config: POP }), c2 = spring({ frame: f - 66, fps: 30, config: POP });
  return <Frame glow="#4A2536">
    <KineticType y={450} size={104} lines={[[{ t: 'SEEDS', at: 0, color: LIME }, { t: 'OUTSIDE', at: 4, color: LIME }]]}/>
    <g transform="translate(470 900) scale(1.65)"><FruitArt id="strawberry"/></g>
    <g opacity={c1}>
      <path d="M522 842L690 760" stroke={LIME} strokeWidth="6" strokeLinecap="round"/>
      <g transform="translate(790 720)"><circle r="120" fill="#1E2331" stroke={LIME} strokeWidth="8"/><ellipse rx="48" ry="68" fill="#FFE27A" stroke="#B88A1A" strokeWidth="5" transform="rotate(14)"/><path d="M-6-34Q10-6-6 30" stroke="#B88A1A" strokeWidth="6" fill="none"/></g>
      <text x="790" y="888" textAnchor="middle" fontFamily="Lilita One" fontSize="44" fill={CREAM}>EACH SPECK =</text>
      <text x="790" y="940" textAnchor="middle" fontFamily="Lilita One" fontSize="44" fill={LIME}>A TINY FRUIT</text>
    </g>
    <g opacity={c2} transform={`translate(0 ${(1 - c2) * 20})`}>
      <path d="M300 1112L408 1034" stroke={PINK} strokeWidth="6" strokeLinecap="round"/>
      <text x="270" y="1160" textAnchor="middle" fontFamily="Lilita One" fontSize="44" fill={CREAM}>RED FLESH =</text>
      <text x="270" y="1212" textAnchor="middle" fontFamily="Lilita One" fontSize="44" fill={PINK}>FLOWER BASE</text>
    </g>
  </Frame>;
};

const Close: React.FC = () => {
  const f = useCurrentFrame();
  const ids: FruitId[] = ['banana', 'tomato', 'watermelon', 'strawberry'];
  const at = [26, 40, 54];
  return <Frame glow="#2F3A2A">
    <KineticType y={450} size={96} lines={[[{ t: 'BERRIES,', at: 0, color: LIME }], [{ t: 'BOTANICALLY', at: 6 }]]}/>
    {ids.map((id, i) => <g key={id}><Card id={id} x={[183, 421, 659, 897][i]!} y={880} w={222} h={330} at={8 + i * 4} border={id === 'strawberry' ? PINK : '#3A4157'} dim={id === 'strawberry' ? 0.85 : 1}/>
      {i < 3 ? (() => { const s = spring({ frame: f - at[i]!, fps: 30, config: POP }); return <g transform={`translate(${[183, 421, 659][i]! + 62} ${735}) scale(${s})`}><circle r="40" fill={LIME} stroke={INK} strokeWidth="6"/><path d="M-18 2L-6 16L20-14" stroke={INK} strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round"/></g>; })() : (() => { const s = spring({ frame: f - 72, fps: 30, config: POP }); return <g transform={`translate(${897 + 62} 735) scale(${s})`}><circle r="40" fill={PINK} stroke={INK} strokeWidth="6"/><path d="M-16-16L16 16M16-16L-16 16" stroke={INK} strokeWidth="9" strokeLinecap="round"/></g>; })()}</g>)}
    <text x="540" y="1110" textAnchor="middle" fontFamily="Lilita One" fontSize="46" fill={CREAM} opacity={ease(f, [78, 90], [0, 1], EASE.settle)}>FLESH FROM THE OVARY. SEEDS INSIDE.</text>
    <g opacity={ease(f, [86, 98], [0, 1], EASE.settle)}><rect x="60" y="1496" width="960" height="100" rx="22" fill="#1E2331" stroke="#3A4157" strokeWidth="4"/>
      <text x="540" y="1538" textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize="34" fill="#C9CFE2">Sources: UC ANR; Leeward Community College</text>
      <text x="540" y="1580" textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize="34" fill="#C9CFE2">Botany in Hawaii; Science Notes</text></g>
  </Frame>;
};

/** A slow push-in on every beat so a held card is never a still (the frame-difference motion QA needs real change in each 3 s window). */
const Drift: React.FC<{ frames: number; children: React.ReactNode }> = ({ frames, children }) => {
  const f = useCurrentFrame();
  const k = f / Math.max(1, frames);
  return <AbsoluteFill style={{ transform: `scale(${1 + 0.09 * k}) translateY(${-22 * k}px)`, transformOrigin: '50% 45%' }}>{children}</AbsoluteFill>;
};
const SCENES: Record<string, React.FC<{ bf: number }>> = { hook: () => <Hook/>, clue1: () => <Clue1/>, clue2: () => <Clue2/>, pause: ({ bf }) => <Pause bf={bf}/>, reveal: () => <Reveal/>, explain: () => <Explain/>, close: () => <Close/> };
export const FoodPuzzle: React.FC<FoodPuzzleProps> = ({ beats, audio, captions }) => <AbsoluteFill><style>{FONTS}</style>{audio && <Audio src={staticFile(audio)}/>}
  {beats.map((b) => { const Scene = SCENES[b.id]!; return <Sequence key={b.id} from={b.from} durationInFrames={b.frames}><Drift frames={b.frames}><Scene bf={b.frames}/></Drift></Sequence>; })}
  <SynthVoiceNote beats={beats} y={1372}/>
  <KineticCaptions cues={captions} accent={AMBER} pop={false} wordGap={0.3}/>
</AbsoluteFill>;
