import React from 'react';
import { AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame } from 'remotion';
import { KineticCaptions, type KineticCue } from './KineticCaptions.js';
import { FONTS } from './kit.js';
import { FruitArt } from './trivia/FruitArt.js';
import { KineticType, POP, PuzzleBackground, PuzzleTable, RevealStamp } from './trivia/kinetic.js';
import { Sparkle } from './props/KitchenProps.js';
import { ease, EASE } from './premium/motion.js';
import type { NarrationBeat } from '../src/localNarration.js';
import { SynthVoiceNote } from './SynthVoiceNote.js';

/** "The tomato that went to court": Nix v. Hedden, 149 U.S. 304 (1893). Kinetic type plus simple vector illustration.
 * Facts are taken from the opinion's own text (Cornell LII transcription; Library of Congress U.S. Reports scan).
 */
export const COURT_BEATS = ['hook', 'tax', 'sue', 'botany', 'twist', 'verdict', 'close'] as const;
export const COURT_VISIBLE_COPY = ['SOURCES', 'Library of Congress, Cornell LII', 'FOOD HISTORY', '1893', 'WHAT IS A TOMATO?', 'TARIFF ACT OF 1883', 'VEGETABLES', '10% TAX', 'FRUIT', 'FREE', 'WEST INDIES', 'NEW YORK', '1886', 'DUTY PAID', 'SUED 1887', 'FRUIT?', 'FRUIT OF A VINE', 'BOTANICALLY SPEAKING', 'EVERYDAY WORDS', 'DINNER', 'DESSERT', 'VEGETABLE', 'MAY 10, 1893', 'NIX v. HEDDEN', '149 U.S. 304', 'BOTANY', 'TARIFF LAW', 'Sources: Nix v. Hedden, 149 U.S. 304 (1893), Library of Congress and Cornell LII', 'Voiceover is synthetic.'];
export interface TomatoCourtProps { beats: NarrationBeat[]; frames: number; audio: string | null; captions: KineticCue[] }

const CREAM = '#FFF5DA', GOLD = '#FFD76A', RED = '#E5483B', GREEN = '#8FE388', INK = '#2A2433', PAPER = '#F3EBD7';

const Tag: React.FC<{ text?: string }> = ({ text = 'FOOD HISTORY' }) => <g><rect x="360" y="246" width="360" height="58" rx="29" fill={GOLD}/><text x="540" y="288" textAnchor="middle" fontFamily="Lilita One" fontSize="38" fill="#12141C" letterSpacing="4">{text}</text></g>;
/** The bench under the story: law books, the tomato on a plate and the gavel block on the courthouse table, so the lower frame is picture. Decor only. */
const Bench: React.FC = () => <PuzzleTable>
  <g stroke={INK} strokeWidth="6" strokeLinejoin="round">
    {[['#7A2E2E', 0], ['#2F4F7A', -40], ['#3F6B3A', -80]].map(([c, dy], i) => <g key={i}><rect x={110 + (i % 2) * 14} y={1672 + (dy as number)} width="270" height="40" rx="6" fill={c as string}/><path d={`M${130 + (i % 2) * 14} ${1680 + (dy as number)}V${1704 + (dy as number)}M${360 + (i % 2) * 14} ${1680 + (dy as number)}V${1704 + (dy as number)}`} stroke={GOLD} strokeWidth="5"/></g>)}
    <ellipse cx="540" cy="1716" rx="150" ry="34" fill="#EDE6D6"/><ellipse cx="540" cy="1712" rx="108" ry="22" fill="#FAF6EC" stroke="#CFC5AE" strokeWidth="4"/>
    <g transform="translate(540 1650) scale(.62)"><FruitArt id="tomato"/></g>
    <rect x="740" y="1700" width="230" height="40" rx="10" fill="#7A4B2A"/><rect x="780" y="1682" width="150" height="26" rx="8" fill="#9A6A3F"/>
    <g transform="translate(870 1640) rotate(-28)"><rect x="-8" y="0" width="16" height="96" rx="7" fill="#9A6A3F"/><rect x="-46" y="-30" width="92" height="42" rx="10" fill="#7A4B2A"/></g>
  </g>
</PuzzleTable>;
const Frame: React.FC<{ children: React.ReactNode; glow?: string; tag?: string }> = ({ children, glow = '#4A2A22', tag }) => <AbsoluteFill><svg width="1080" height="1920" viewBox="0 0 1080 1920"><PuzzleBackground glow={glow}/><Bench/><Tag text={tag}/>{children}</svg></AbsoluteFill>;
const pop = (f: number, at: number) => spring({ frame: f - at, fps: 30, config: POP });

const Courthouse: React.FC<{ x: number; y: number; s?: number; f: number }> = ({ x, y, s = 1, f }) => {
  const rise = ease(f, [-30, -8], [0, 1], EASE.settle);
  return <g transform={`translate(${x} ${y + (1 - rise) * 80}) scale(${s})`} opacity={rise} stroke={INK} strokeWidth="6" strokeLinejoin="round">
    <path d="M-310-230L0-340L310-230Z" fill={PAPER}/><rect x="-320" y="-232" width="640" height="40" fill="#E4D8BB"/>
    {[-240, -80, 80, 240].map((cx) => <g key={cx}><rect x={cx - 30} y="-192" width="60" height="192" fill="#F7F0DE"/><path d={`M${cx - 10} -180V-10M${cx + 10} -180V-10`} stroke="#D8CBA8" strokeWidth="4"/></g>)}
    <rect x="-350" y="0" width="700" height="26" fill="#E4D8BB"/><rect x="-380" y="26" width="760" height="26" fill="#D8CBA8"/>
    <circle cx="0" cy="-268" r="24" fill="#D8CBA8"/>
  </g>;
};
const Crate: React.FC<{ x: number; y: number; w?: number; label: string; color: string; children?: React.ReactNode }> = ({ x, y, w = 360, label, color, children }) => <g transform={`translate(${x} ${y})`} stroke={INK} strokeWidth="6" strokeLinejoin="round">
  <rect x={-w / 2} y="0" width={w} height="190" rx="12" fill="#C79A63"/>
  {[40, 95, 150].map((yy) => <path key={yy} d={`M${-w / 2} ${yy}H${w / 2}`} stroke="#9A6F3F" strokeWidth="5"/>)}
  <rect x={-w / 2 + 30} y="64" width={w - 60} height="62" rx="8" fill={color}/>
  <text y="108" textAnchor="middle" fontFamily="Lilita One" fontSize="42" fill="#12141C" stroke="none" letterSpacing="2">{label}</text>
  {children}
</g>;
const Carrot: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => <g transform={`translate(${x} ${y}) rotate(-24) scale(${s})`} stroke={INK} strokeWidth="5" strokeLinejoin="round"><path d="M-22-60Q0-72 22-60L4 80Q0 90-4 80Z" fill="#F08A2C"/><path d="M-12-60L-24-100M0-62L0-110M12-60L26-98" stroke="#4FA85A" strokeWidth="9" strokeLinecap="round"/></g>;
const Apple: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => <g transform={`translate(${x} ${y}) scale(${s})`} stroke={INK} strokeWidth="5"><path d="M0-44C30-66 64-34 54 8C46 42 20 56 0 46C-20 56-46 42-54 8C-64-34-30-66 0-44Z" fill="#E8344F"/><path d="M0-44Q4-66 16-76" stroke="#7A4B2A" strokeWidth="6" fill="none" strokeLinecap="round"/><path d="M8-62Q34-84 48-60Q26-50 8-62Z" fill="#4FA85A"/></g>;

const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const hop = 70 * Math.abs(Math.sin(f * 0.13)), squash = 1 - 0.07 * Math.max(0, Math.cos(f * 0.26));
  const q = pop(f, 30);
  return <Frame>
    <KineticType y={470} size={170} lines={[[{ t: '1893', at: -40, color: GOLD }]]}/>
    <KineticType y={640} size={82} lines={[[{ t: 'WHAT', at: -40 }, { t: 'IS', at: -40 }, { t: 'A', at: -40 }, { t: 'TOMATO?', at: -40, color: RED }]]}/>
    <Courthouse x={540} y={1120} s={1.15} f={f}/>
    <g transform={`translate(540 ${1010 - hop}) scale(${1.9 * (2 - squash)} ${1.9 * squash})`}><FruitArt id="tomato"/></g>
    {f > 30 && <g transform={`translate(850 ${860}) scale(${q})`}><text textAnchor="middle" fontFamily="Lilita One" fontSize="150" fill={GOLD} stroke={INK} strokeWidth="14" paintOrder="stroke">?</text></g>}
    {[0, 1, 2].map((i) => <Sparkle key={i} x={[360, 760, 560][i]!} y={[880, 900, 760][i]!} s={1.3} t={(f - 34 - i * 4) / 22}/>)}
  </Frame>;
};

const Tax: React.FC = () => {
  const f = useCurrentFrame();
  const a = pop(f, 6), b = pop(f, 58);
  return <Frame>
    <KineticType y={450} size={64} lines={[[{ t: 'TARIFF', at: 0, color: GOLD }, { t: 'ACT', at: 3, color: GOLD }, { t: 'OF', at: 6, color: GOLD }, { t: '1883', at: 9, color: GOLD }]]}/>
    <g transform={`translate(0 ${(1 - a) * 60})`} opacity={a}>
      <Crate x={310} y={640} w={400} label="VEGETABLES" color="#BDE59A"><Carrot x={250} y={-10} s={1.3}/></Crate>
    </g>
    <RevealStamp x={330} y={960} at={26} text="10% TAX" color="#FF5A6E" size={78} angle={-6}/>
    <g transform={`translate(0 ${(1 - b) * 60})`} opacity={b}>
      <Crate x={770} y={640} w={400} label="FRUIT" color="#FFC2D0"><Apple x={380} y={-4} s={1.2}/></Crate>
    </g>
    <RevealStamp x={770} y={960} at={84} text="FREE" color={GREEN} size={96} angle={5}/>
    <path d="M540 700V840" stroke={CREAM} strokeWidth="6" strokeDasharray="8 14" opacity=".45"/>
  </Frame>;
};

const Ship: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => <g transform={`translate(${x} ${y + Math.sin(f * 0.18) * 7}) rotate(${Math.sin(f * 0.18) * 2})`} stroke={INK} strokeWidth="6" strokeLinejoin="round">
  <path d="M-150 0H150L110 70H-110Z" fill="#7A4B2A"/><rect x="-70" y="-60" width="120" height="60" fill={PAPER}/><rect x="-30" y="-110" width="40" height="50" fill="#E5483B"/>
  <circle cx="-30" cy="-30" r="10" fill="#6EAAA3"/><circle cx="10" cy="-30" r="10" fill="#6EAAA3"/>
  <g transform="translate(90 -40)"><rect x="-26" y="-34" width="52" height="40" rx="4" fill="#C79A63"/><circle cx="-8" cy="-16" r="9" fill={RED}/><circle cx="10" cy="-16" r="9" fill={RED}/></g>
</g>;

const Sue: React.FC = () => {
  const f = useCurrentFrame();
  const sail = ease(f, [8, 78], [0, 1], EASE.camera), x = 180 + sail * 720;
  const rec = pop(f, 84), q = pop(f, 118);
  return <Frame>
    <KineticType y={450} size={92} lines={[[{ t: 'TOMATOES', at: 0, color: RED }], [{ t: '1886', at: 6, color: GOLD }]]}/>
    <text x="180" y="640" textAnchor="middle" fontFamily="Lilita One" fontSize="40" fill={CREAM} opacity={ease(f, [4, 14], [0, 1])}>WEST INDIES</text>
    <text x="900" y="640" textAnchor="middle" fontFamily="Lilita One" fontSize="40" fill={CREAM} opacity={ease(f, [4, 14], [0, 1])}>NEW YORK</text>
    <path d="M180 680Q540 620 900 680" fill="none" stroke={CREAM} strokeWidth="5" strokeDasharray="6 16" opacity=".6"/>
    <g opacity={ease(f, [4, 14], [0, 1])}><path d="M0 880Q135 850 270 880T540 880T810 880T1080 880V1100H0Z" fill="#2C5A73" opacity=".85"/><path d="M0 930Q135 900 270 930T540 930T810 930T1080 930V1100H0Z" fill="#3A7592" opacity=".7"/></g>
    <Ship x={x} y={850} f={f}/>
    <g transform={`translate(540 1020) scale(${rec})`} opacity={rec}>
      <rect x="-250" y="-70" width="500" height="150" rx="14" fill={PAPER} stroke={INK} strokeWidth="6" transform="rotate(-2)"/>
      <text x="0" y="-12" textAnchor="middle" fontFamily="Lilita One" fontSize="52" fill={RED}>DUTY PAID</text>
      <text x="0" y="46" textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize="34" fill={INK}>then SUED 1887</text>
    </g>
    {f > 118 && <g transform={`translate(760 ${1040}) scale(${q})`}><circle r="62" fill={GOLD} stroke={INK} strokeWidth="6"/><text y="24" textAnchor="middle" fontFamily="Lilita One" fontSize="78" fill={INK}>FRUIT?</text></g>}
  </Frame>;
};

const Botany: React.FC = () => {
  const f = useCurrentFrame();
  const t = pop(f, 6), card = pop(f, 40), tick = ease(f, [90, 108], [0, 1], EASE.pen);
  return <Frame glow="#2F4A2A">
    <KineticType y={450} size={92} lines={[[{ t: 'BOTANICALLY', at: 0, color: GREEN }], [{ t: 'SPEAKING', at: 6, color: GREEN }]]}/>
    <g transform={`translate(540 880) scale(${(0.5 + 0.5 * t) * 1.9})`}><FruitArt id="tomato" mode="cut" ring={0.4 + 0.6 * Math.abs(Math.sin(f * 0.1))}/></g>
    <g transform={`translate(540 1130) scale(${card})`} opacity={card}>
      <rect x="-400" y="-70" width="800" height="150" rx="18" fill="#1E2331" stroke={GREEN} strokeWidth="6"/>
      <text y="-10" textAnchor="middle" fontFamily="Lilita One" fontSize="56" fill={CREAM}>FRUIT OF A VINE</text>
      <text y="42" textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize="30" fill="#A7C4A2">the opinion's own words</text>
    </g>
    <path d="M820 770L870 820L960 700" fill="none" stroke={GREEN} strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="300" strokeDashoffset={300 * (1 - tick)}/>
  </Frame>;
};

const Plate: React.FC<{ x: number; y: number; label: string; ring: string; children: React.ReactNode; s: number; dim?: number }> = ({ x, y, label, ring, children, s, dim = 1 }) => <g transform={`translate(${x} ${y}) scale(${s})`} opacity={dim}>
  <ellipse rx="190" ry="190" fill="#EDE6D6" stroke={INK} strokeWidth="7"/><circle r="150" fill="#FAF6EC" stroke="#CFC5AE" strokeWidth="5"/>
  {children}
  <text y="250" textAnchor="middle" fontFamily="Lilita One" fontSize="56" fill={ring} letterSpacing="3">{label}</text>
</g>;
const Twist: React.FC = () => {
  const f = useCurrentFrame();
  const p1 = pop(f, 22), p2 = pop(f, 70), cross = ease(f, [100, 112], [0, 1], EASE.settle);
  return <Frame glow="#4A3A22">
    <KineticType y={450} size={84} lines={[[{ t: 'EVERYDAY', at: 0, color: GOLD }, { t: 'WORDS', at: 4, color: GOLD }]]}/>
    <Plate x={300} y={850} label="DINNER" ring={GREEN} s={1.08 * (0.7 + 0.3 * p1)}>
      <path d="M-90-30Q-40-90 30-60Q80-30 60 40Q10 80-60 50Z" fill="#B5553F" stroke={INK} strokeWidth="5"/>
      <g transform="translate(40 40) scale(.62)"><FruitArt id="tomato" mode="cut"/></g>
      {[-60, -40, -20].map((dx, i) => <path key={i} d={`M${dx - 20} 90Q${dx} 70 ${dx + 30} 100`} stroke="#4FA85A" strokeWidth="9" strokeLinecap="round" fill="none"/>)}
    </Plate>
    <Plate x={780} y={850} label="DESSERT" ring="#FF9CC0" s={1.08 * (0.7 + 0.3 * p2)} dim={0.95}>
      <path d="M-80 50L0-70L80 50Z" fill="#FFE3A8" stroke={INK} strokeWidth="5" strokeLinejoin="round"/><path d="M-60 20H60" stroke="#E8344F" strokeWidth="12"/><circle cx="0" cy="-76" r="14" fill="#E8344F" stroke={INK} strokeWidth="4"/>
      <g transform={`translate(0 -4) scale(${1 - 0.0 * cross})`} opacity={cross}><g transform="translate(70 -70) scale(.42)"><FruitArt id="tomato"/></g></g>
    </Plate>
    <g opacity={cross}><path d="M690 700L870 880M870 700L690 880" stroke="#FF5A6E" strokeWidth="22" strokeLinecap="round"/></g>
    <text x="540" y="1200" textAnchor="middle" fontFamily="Lilita One" fontSize="46" fill={CREAM} opacity={ease(f, [118, 130], [0, 1], EASE.settle)}>served at dinner, not as dessert</text>
  </Frame>;
};

const Gavel: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => {
  const a = ease(t, [0, 10], [-48, 8], EASE.exit);
  return <g transform={`translate(${x} ${y}) rotate(${a})`} stroke={INK} strokeWidth="6" strokeLinejoin="round"><rect x="-12" y="0" width="24" height="170" rx="10" fill="#9A6A3F"/><rect x="-70" y="-44" width="140" height="64" rx="14" fill="#7A4B2A"/><rect x="-82" y="-40" width="18" height="56" rx="6" fill="#C79A63"/><rect x="64" y="-40" width="18" height="56" rx="6" fill="#C79A63"/></g>;
};
const Verdict: React.FC = () => {
  const f = useCurrentFrame();
  const s = pop(f, 4);
  return <Frame glow="#5A2A22">
    <KineticType y={450} size={96} lines={[[{ t: 'FOR', at: 0 }, { t: 'THE', at: 3 }, { t: 'TAX:', at: 6 }]]}/>
    <g transform={`translate(540 790) scale(${0.5 + 1.5 * s})`}><FruitArt id="tomato"/></g>
    <Gavel x={830} y={600} t={f - 14}/>
    <RevealStamp x={540} y={1050} at={20} text="VEGETABLE" color={GREEN} size={100} angle={-6}/>
    <text x="540" y="1190" textAnchor="middle" fontFamily="Lilita One" fontSize="50" fill={GOLD} opacity={ease(f, [40, 52], [0, 1], EASE.settle)}>MAY 10, 1893</text>
    <text x="540" y="1250" textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize="34" fill="#C9B8A8" opacity={ease(f, [60, 72], [0, 1], EASE.settle)}>NIX v. HEDDEN, 149 U.S. 304</text>
    {[0, 1, 2, 3].map((i) => <Sparkle key={i} x={[260, 830, 220, 880][i]!} y={[640, 700, 960, 940][i]!} s={1.5} t={(f - 24 - i * 3) / 22}/>)}
  </Frame>;
};

const Close: React.FC = () => {
  const f = useCurrentFrame();
  const l = pop(f, 4), r = pop(f, 40), line = ease(f, [76, 92], [0, 1], EASE.settle);
  return <Frame glow="#2A3A4A">
    <KineticType y={450} size={84} lines={[[{ t: 'TWO', at: 0 }, { t: 'ANSWERS', at: 4 }]]}/>
    <g transform={`translate(300 ${735 + 9 * Math.sin(f / 9)}) scale(${l})`}><rect x="-210" y="-250" width="420" height="500" rx="30" fill="#1E2331" stroke={GREEN} strokeWidth="7"/><g transform="translate(0 -30) scale(1.2)"><FruitArt id="tomato" mode="cut"/></g><text y="200" textAnchor="middle" fontFamily="Lilita One" fontSize="50" fill={GREEN}>BOTANY: FRUIT</text></g>
    <g transform={`translate(780 ${735 + 9 * Math.sin(f / 9 + 2)}) scale(${r})`}><rect x="-210" y="-250" width="420" height="500" rx="30" fill="#1E2331" stroke={GOLD} strokeWidth="7"/><g transform="translate(0 -30) scale(1.2)"><FruitArt id="tomato"/></g><text y="200" textAnchor="middle" fontFamily="Lilita One" fontSize="50" fill={GOLD}>LAW: VEGETABLE</text></g>
    <g opacity={line}><rect x="70" y="1032" width="940" height="170" rx="26" fill="#1E2331" stroke="#3A4157" strokeWidth="5"/>
      <text x="540" y="1082" textAnchor="middle" fontFamily="Lilita One" fontSize="40" fill={GOLD} letterSpacing="3">SOURCES</text>
      <text x="540" y="1132" textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize="40" fill="#E4E8F4">Nix v. Hedden, 149 U.S. 304 (1893)</text>
      <text x="540" y="1180" textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize="40" fill="#E4E8F4">Library of Congress, Cornell LII</text></g>
  </Frame>;
};

/** A slow push-in on every beat so a held illustration is never a still: the frame-difference motion QA needs real change in every 3 s window, and a locked-off hold reads as frozen. */
const Drift: React.FC<{ frames: number; children: React.ReactNode }> = ({ frames, children }) => {
  const f = useCurrentFrame();
  const k = f / Math.max(1, frames);
  return <AbsoluteFill style={{ transform: `scale(${1 + 0.07 * k}) translateY(${-18 * k}px)`, transformOrigin: '50% 45%' }}>{children}</AbsoluteFill>;
};

const SCENES: Record<(typeof COURT_BEATS)[number], React.FC> = { hook: Hook, tax: Tax, sue: Sue, botany: Botany, twist: Twist, verdict: Verdict, close: Close };
export const TomatoCourt: React.FC<TomatoCourtProps> = ({ beats, audio, captions }) => <AbsoluteFill><style>{FONTS}</style>{audio && <Audio src={staticFile(audio)}/>}
  {beats.map((b) => { const Scene = SCENES[b.id as (typeof COURT_BEATS)[number]]; return <Sequence key={b.id} from={b.from} durationInFrames={b.frames}><Drift frames={b.frames}><Scene/></Drift></Sequence>; })}
  <SynthVoiceNote beats={beats}/>
  <KineticCaptions cues={captions} accent={GOLD} pop={false} wordGap={0.3}/>
</AbsoluteFill>;
