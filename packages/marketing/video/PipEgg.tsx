import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { eggHand, Whisk } from './characters/EggCharacter.js';
import { KineticCaptions, type KineticCue } from './KineticCaptions.js';
import { FONTS } from './kit.js';
import { directKitchenShot, HALF_EGG_STORYBOARD, segmentAt, type Storyboard } from './sets/pipDirection.js';
import { PipStage, kf, pick, pipBase, pipLocal, wob, type PipAct } from './PipStage.js';
import { CREAM, CuttingBoard, INK, Sparkle, SweatDrop } from './props/KitchenProps.js';
import { Cleaver, Cup, KScale, MixBowl, Note, PlainEgg, Shell } from './props/PipProps.js';
import { EASE } from './premium/motion.js';
import type { NarrationBeat } from '../src/localNarration.js';
import { SynthVoiceNote } from './SynthVoiceNote.js';

/** "Half an egg", second edition. One gag (Pip IS an egg) carries the opening, the middle is the real technique
 * (whisk, weigh, pour half by weight: King Arthur Baking), and the ending pays the gag off with a tick and a white flag.
 */
export const HALF_EGG_BEATS = ['hook', 'panic', 'idea', 'mix', 'weigh', 'divide', 'relief'] as const;
export const HALF_EGG_VISIBLE_COPY = ['RECIPE SAYS', '½ an egg', 'TOP?', 'BOTTOM?', 'NEITHER!', '0 g', '25 g', '50 g', 'LARGE EGG, ABOUT 50 g', 'WITHOUT THE SHELL', 'HALF OF 50 g', 'King Arthur Baking', 'sorry', 'Voiceover is synthetic.'];
export interface HalfEggProps { beats: NarrationBeat[]; frames: number; audio: string | null; captions: KineticCue[]; direction?: Storyboard }

interface Out { act: PipAct; behind?: React.ReactNode; front?: React.ReactNode; held?: React.ReactNode }
const BOARD_X = 700, BOARD_Y = 1018, BOWL_X = 720;
const round = (n: number) => Math.round(n);

export const Burst: React.FC<{ x: number; y: number; t: number; r?: number }> = ({ x, y, t, r = 70 }) => t <= 0 || t >= 1 ? null : <g transform={`translate(${x} ${y})`} opacity={1 - t} stroke="#FFD76A" strokeWidth="9" strokeLinecap="round">
  {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i * Math.PI / 4 - Math.PI / 2, r0 = r * (0.5 + t), r1 = r * (1 + 1.4 * t); return <path key={i} d={`M${Math.cos(a) * r0} ${Math.sin(a) * r0 * 0.8}L${Math.cos(a) * r1} ${Math.sin(a) * r1 * 0.8}`}/>; })}
</g>;
export const Bulb: React.FC<{ x: number; y: number; s: number; f: number }> = ({ x, y, s, f }) => <g transform={`translate(${x} ${y}) scale(${s})`}>
  {[-60, -30, 0, 30, 60].map((a) => <path key={a} d="M0-76L0-104" stroke="#FFD76A" strokeWidth="8" strokeLinecap="round" transform={`rotate(${a + wob(f, 0.4, 4)})`} opacity=".9"/>)}
  <circle r="46" cy="-8" fill="#FFE27A" stroke={INK} strokeWidth="7"/><rect x="-20" y="30" width="40" height="26" rx="6" fill="#B9C3C9" stroke={INK} strokeWidth="6"/>
  <path d="M-14-6Q0 20 14-6" fill="none" stroke="#E29A2F" strokeWidth="5"/>
</g>;
export const Stream: React.FC<{ x0: number; y0: number; x1: number; y1: number; w?: number; o?: number }> = ({ x0, y0, x1, y1, w = 12, o = 1 }) => <path d={`M${x0} ${y0}Q${(x0 + x1) / 2 + 14} ${(y0 + y1) / 2 - 10} ${x1} ${y1}`} fill="none" stroke="#F4C84F" strokeWidth={w} strokeLinecap="round" opacity={o}/>;

function hook(f: number): Out {
  const a = pipBase(470);
  const hit = f >= 7, t = f - 7;
  const edge = kf(f, [[0, 120], [7, 1022]], EASE.exit);
  const jig = hit ? 10 * Math.exp(-t / 7) * Math.sin(t * 1.5) : 0;
  const jump = hit ? Math.max(0, Math.sin(Math.min(1, Math.max(0, (t - 1) / 22)) * Math.PI)) : 0;
  a.lift = jump * 84;
  a.pose = pick(f, [[0, 'curious'], [7, 'alarmed'], [46, 'skeptical'], [92, 'alarmed']]);
  a.lookY = f < 7 ? -0.9 : 0; a.pupil = hit && f < 46 ? 1.3 : 1;
  a.squash = f < 7 ? 0 : t < 1 ? -0.1 : t >= 24 && t < 32 ? 0.13 * Math.sin((t - 24) / 8 * Math.PI) : 0;
  if (f >= 46) {
    const u = f - 46;
    a.R = { x: kf(u, [[0, 120], [9, 74]], EASE.settle), y: kf(u, [[0, 10], [9, 104]], EASE.settle) };
    a.look = f < 66 ? 1 : f < 88 ? -0.2 : 1; a.lean = kf(u, [[0, 0], [10, -7], [60, -7]]); a.squash = 0.04 * Math.sin(u * 0.6);
  }
  const noteS = kf(f, [[0, 0.8], [5, 0.98], [9, 0.9], [15, 0.8]], EASE.settle);
  return {
    act: a,
    behind: <>
      <g><Note x={f >= 46 ? 700 : 790} y={640} scale={f >= 46 ? noteS * 0.875 : noteS} angle={kf(f, [[0, 8], [8, -3]], EASE.settle)}/></g>
      <CuttingBoard x={BOARD_X - 30} y={BOARD_Y} w={440}/>
    </>,
    front: <><Cleaver x={BOARD_X - 30} y={edge} angle={jig}/><Burst x={BOARD_X - 30} y={1018} t={t / 12}/></>,
    held: f > 62 ? <><SweatDrop x={-92} y={-120} t={(f % 40) / 40} size={0.9}/><SweatDrop x={98} y={-90} t={((f + 18) % 46) / 46} size={0.7}/></> : null,
  };
}

function panic(f: number): Out {
  const a = pipBase(480);
  let front: React.ReactNode = null;
  const top = f < 34;
  if (f < 62) {
    a.pose = 'alarmed'; a.x = kf(f, [[0, 500], [18, 420], [44, 520], [62, 470]]); a.stride = f * 0.9; a.lean = wob(f, 0.9, 4);
    a.L = top ? { x: -42, y: -120 } : { x: -46, y: 118 }; a.R = top ? { x: 42, y: -120 } : { x: 46, y: 118 };
    const pulse = 0.28 + 0.14 * Math.sin(f * 0.7), cx = a.x, id = top ? 'p-top' : 'p-bot';
    front = <>
      <g transform={`translate(${cx} ${860 - a.lift}) scale(1.05)`}>
        <defs><clipPath id={id}><rect x="-130" y={top ? -200 : -14} width="260" height={top ? 186 : 190}/></clipPath></defs>
        <path clipPath={`url(#${id})`} d="M0-189 C-61-189-118-55-119 32 C-122 124-73 157 0 159 C73 157 122 124 119 32 C118-55 61-189 0-189Z" fill="#E2573F" opacity={pulse + 0.2}/>
      </g>
      <path d={`M${cx - 190} 846H${cx + 190}`} stroke="#E2573F" strokeWidth="8" strokeDasharray="22 14" strokeLinecap="round"/>
      <g transform={`translate(${cx + 10} ${top ? 610 : 1110})`}><text textAnchor="middle" fontFamily="Lilita One" fontSize="104" fill={CREAM} stroke={INK} strokeWidth="14" paintOrder="stroke" transform={`rotate(${top ? -4 : 4}) scale(${kf(f % 34, [[0, 0.7], [6, 1.08], [10, 1]], EASE.settle)})`}>{top ? 'TOP?' : 'BOTTOM?'}</text></g>
    </>;
  } else {
    const u = f - 62;
    a.pose = u < 22 ? 'alarmed' : 'determined'; a.x = 450; a.lean = u < 44 ? wob(u, 1.25, 7) : 0;
    a.L = { x: 30, y: 140 }; a.R = { x: -30, y: 140 }; a.squash = u === 22 ? 0.08 : 0;
    const s = kf(u, [[22, 2.2], [28, 0.95], [34, 1.06], [40, 1]], EASE.settle);
    front = u >= 22 ? <g transform={`translate(470 600) rotate(-5) scale(${s})`}><text textAnchor="middle" fontFamily="Lilita One" fontSize="108" fill="#FFD76A" stroke={INK} strokeWidth="15" paintOrder="stroke">NEITHER!</text></g> : null;
  }
  const cx = f < 62 ? a.x + 250 - 40 * Math.max(0, Math.sin(f * 0.22)) : kf(f - 62, [[0, 700], [16, 690], [44, 1000]]);
  return { act: a, behind: <CuttingBoard x={BOARD_X - 30} y={BOARD_Y} w={440}/>, front: <>{front}<Cleaver x={cx} y={f < 62 ? 940 + wob(f, 0.3, 8) : 1020} angle={f < 62 ? 90 : kf(f - 62, [[0, 8], [16, 14]])}/></> };
}

function idea(f: number): Out {
  const a = pipBase(f < 52 ? 420 : 470);
  let held: React.ReactNode = null, front: React.ReactNode = null;
    if (f < 52) {
    a.pose = pick(f, [[0, 'thinking'], [26, 'presenting']]); a.lean = wob(f, 0.4, 3); a.look = 1;
    const fall = kf(f, [[14, 260], [23, 1020]], EASE.exit), bounce = f > 23 ? Math.max(0, 14 * Math.exp(-(f - 23) / 5) * Math.sin((f - 23) * 1.3)) : 0;
    const bulbS = kf(f, [[8, 0], [14, 1.25], [20, 1]], EASE.settle) * (f > 40 ? kf(f, [[40, 1], [48, 0]]) : 1);
    return { act: a, behind: <><CuttingBoard x={BOARD_X} y={BOARD_Y} w={440}/></>, front: <>
      {f >= 14 && <PlainEgg x={BOARD_X} y={fall - bounce} scale={1.1} angle={f > 30 ? wob(f, 0.5, 4) : 0}/>}
      <Bulb x={a.x + 10} y={560} s={bulbS} f={f}/><Burst x={BOARD_X} y={1018} t={(f - 23) / 10}/>
    </> };
  }
  const u = f - 52;
  const ex = kf(u, [[0, 700], [14, 650], [30, 695], [40, 712]]);
  const ey = kf(u, [[0, 1020], [14, 965], [30, 915], [34, 930], [38, 915], [42, 930], [46, 915]]);
  const cracked = u >= 48;
  a.pose = u < 48 ? 'determined' : 'gleeful'; a.eyesClosed = false; a.squash = cracked && u < 60 ? 0.1 * Math.sin((u - 48) / 12 * Math.PI) : 0; a.lean = cracked ? 0 : kf(u, [[0, 0], [14, 6]]);
  if (!cracked) a.R = pipLocal(ex - 6, ey - 55, a.x);
  const yolk = kf(u, [[48, 0], [56, 1]], EASE.settle);
  front = <>
    {!cracked && <PlainEgg x={ex} y={ey} scale={1.1} angle={u > 30 ? -14 : 0}/>}
    {cracked && <>
      <Shell x={kf(u, [[48, 700], [66, 640]], EASE.settle)} y={kf(u, [[48, 880], [54, 800], [66, 960]], EASE.settle)} angle={kf(u, [[48, 0], [66, -70]])} scale={1.1}/>
      <Shell x={kf(u, [[48, 716], [66, 790]], EASE.settle)} y={kf(u, [[48, 880], [54, 810], [66, 975]], EASE.settle)} angle={kf(u, [[48, 0], [66, 80]])} scale={1.1} flip/>
      <Stream x0={BOWL_X} y0={880} x1={BOWL_X} y1={945} w={14} o={u < 58 ? 1 : 0}/>
    </>}
    <Burst x={BOWL_X} y={880} t={(u - 48) / 10} r={50}/>
  </>;
  void held;
  return { act: a, behind: <><CuttingBoard x={BOARD_X + 20} y={BOARD_Y} w={300}/><MixBowl x={BOWL_X} y={1040} scale={0.8} level={0.33} yolk={yolk} uid="i-bowl"/></>, front };
}

function mix(f: number): Out {
  const a = pipBase(420);
  const m = kf(f, [[0, 0.04], [62, 0.55], [100, 1]], EASE.camera);
  a.pose = 'whisking'; a.leftArm = 16; a.rightArm = -30 + Math.sin(f * 0.5) * 13;
  a.lean = wob(f, 0.5, 3.5); a.squash = 0.035 * Math.sin(f * 1.0); a.look = 1; a.lookY = 0.3;
  const hand = eggHand(1, a.rightArm);
  const flecks = [0, 1, 2, 3, 4, 5].map((i) => { const p = ((f * 0.9 + i * 7) % 20) / 20, side = i % 2 ? 1 : -1; return <circle key={i} cx={BOWL_X + side * (30 + p * 90 + i * 5)} cy={880 - Math.sin(p * Math.PI) * 120 + 0 * i} r={7 - p * 3} fill={m > 0.5 ? '#F4C84F' : '#FFF3CF'} stroke={INK} strokeWidth="2" opacity={1 - p * 0.5}/>; });
  const settled = f > 100;
  return {
    act: a,
    held: <Whisk x={hand.x} y={hand.y} angle={-225 + Math.sin(f * 0.5) * 9} scale={0.6}/>,
    behind: <><CuttingBoard x={BOARD_X + 20} y={BOARD_Y} w={300}/><MixBowl x={BOWL_X} y={1040} scale={0.8} level={0.36} yolk={1} mix={m} uid="m-bowl" frame={f}/></>,
    front: <>{!settled && flecks}{f > 108 && [0, 1, 2].map((i) => <Sparkle key={i} x={[640, 790, 715][i]!} y={[860, 880, 820][i]!} s={1.1} t={(f - 108 - i * 3) / 14}/>)}</>,
  };
}

const SCALE_X = 775;
function weigh(f: number): Out {
  const a = pipBase(490);
  const drop = kf(f, [[6, 760], [16, 939]], EASE.exit), settle = f > 16 ? Math.max(0, 10 * Math.exp(-(f - 16) / 4) * Math.sin((f - 16) * 1.4)) : 0;
  const grams = round(kf(f, [[16, 0], [50, 50]], EASE.camera));
  a.pose = f < 52 ? 'curious' : 'proud'; a.look = 1; a.lookY = 0.3;
  a.lift = f > 52 ? Math.max(0, Math.sin(Math.min(1, (f - 52) / 14) * Math.PI)) * 40 : 0; a.lean = f < 52 ? kf(f, [[0, 0], [20, 5]]) : 0;
  return {
    act: a,
    behind: <><CuttingBoard x={BOARD_X - 240} y={BOARD_Y} w={300}/><KScale x={SCALE_X} y={1040} scale={0.9} text={`${f < 16 ? 0 : grams} g`} glow={f > 50 ? 1 : 0}/></>,
    front: <><MixBowl x={SCALE_X} y={drop + settle} scale={0.62} level={0.36} yolk={0} mix={1} uid="w-bowl" frame={f}/><Burst x={SCALE_X} y={930} t={(f - 16) / 10} r={46}/></>,
  };
}

function divide(f: number): Out {
  const a = pipBase(505);
  const tilt = kf(f, [[6, 0], [30, 52], [66, 52], [80, 0]], EASE.inOut);
  const pourT = f >= 22 && f < 70;
  const grams = round(kf(f, [[22, 0], [64, 25]], EASE.camera));
  const level = kf(f, [[22, 0], [64, 0.5]], EASE.camera);
  const bx = kf(f, [[0, 620], [10, 672], [78, 672], [88, 640]]), by = kf(f, [[0, 930], [12, 770], [78, 770], [90, 930]]);
  a.pose = 'determined'; a.look = 1; a.lookY = 0.5; a.lean = 4 + wob(f, 0.2, 1.5);
  a.R = pipLocal(bx - 10, by + 30, a.x);
  if (f > 62 && f < 92) a.leftArm = 122;
  else a.leftArm = 20;
  if (f >= 64) a.pose = 'proud';
  const SX = 800;
  return {
    act: a,
    behind: <><CuttingBoard x={BOARD_X - 270} y={BOARD_Y} w={260}/><KScale x={SX} y={1040} scale={0.9} text={`${f < 22 ? 0 : grams} g`} glow={f > 62 ? 1 : 0}/><Cup x={SX} y={939} scale={1.25} level={level} mark/></>,
    front: <>
      {pourT && <Stream x0={bx + 66} y0={by + 18} x1={SX + 4} y1={939 - 118 * level * 1.25 - 4} w={11} o={f > 64 ? kf(f, [[64, 1], [70, 0]]) : 1}/>}
      <MixBowl x={bx} y={by + 83} scale={0.5} angle={tilt} level={kf(f, [[0, 0.36], [64, 0.2]])} mix={1} uid="d-bowl"/>
      {f > 64 && <g transform={`translate(${SX + 30} 640) rotate(6) scale(${kf(f, [[64, 0.1], [72, 1.1], [78, 1]], EASE.settle)})`}><text textAnchor="middle" fontFamily="Lilita One" fontSize="76" fill="#FFD76A" stroke={INK} strokeWidth="12" paintOrder="stroke">HALF!</text></g>}
    </>,
  };
}

function relief(f: number): Out {
  const a = pipBase(f < 58 ? 490 : 440);
  const noteTick = kf(f, [[34, 0], [52, 1]], EASE.pen);
  const doughBowl = <MixBowl x={BOWL_X} y={1040} scale={0.8} level={0.55} batter={1} chips uid="r-bowl"/>;
  if (f < 58) {
    a.pose = 'determined'; a.look = 1; a.lean = 4;
    const tilt = kf(f, [[8, 0], [24, 62], [42, 62], [54, 0]], EASE.inOut);
    const cx = kf(f, [[0, 610], [10, 670], [48, 670], [58, 640]]), cy = kf(f, [[0, 900], [10, 790], [48, 790], [58, 860]]);
    a.R = pipLocal(cx - 30, cy + 50, a.x); a.pose = f < 42 ? 'determined' : 'proud';
    return { act: a, behind: <><Note x={845} y={540} scale={0.62} angle={-3} tick={noteTick}/><CuttingBoard x={BOARD_X} y={BOARD_Y} w={420}/>{doughBowl}</>, front: <>
      {f > 14 && f < 44 && <Stream x0={cx + 66} y0={cy + 4} x1={BOWL_X + 10} y1={905} w={10} o={f > 38 ? kf(f, [[38, 1], [44, 0]]) : 1}/>}
      <Cup x={cx} y={cy + 100} scale={0.8} level={kf(f, [[8, 0.5], [34, 0]])} angle={tilt} mark={false}/>
      {f > 50 && [0, 1].map((i) => <Sparkle key={i} x={[790, 880][i]!} y={[500, 470][i]!} s={1.3} t={(f - 50 - i * 4) / 16}/>)}
    </> };
  }
  const u = f - 58;
  a.pose = u < 30 ? 'relieved' : 'gleeful'; a.eyesClosed = u > 8; a.L = { x: 30, y: 140 }; a.R = { x: -30, y: 140 };
  a.squash = 0.05 * Math.sin(u * 0.32) + (u > 30 ? 0.05 * Math.abs(Math.sin(u * 0.5)) : 0); a.lean = wob(u, 0.22, 3);
  const flagX = kf(u, [[12, 900], [30, 700]], EASE.settle);
  return { act: a, behind: <><Note x={690} y={470} scale={0.55} angle={-3} tick={1}/></>, front: <>
    <g transform={`translate(${flagX} 1024)`}>
      <Cleaver x={0} y={0} angle={0}/>
      <g transform="translate(0 -290) scale(1.7)"><path d="M0 0V-96" stroke={INK} strokeWidth="6" strokeLinecap="round"/><path d={`M0-96Q${28 + wob(u, 0.4, 6)} -110 ${58} -92Q${30 + wob(u, 0.5, 5)} -70 ${0} -78Z`} fill="#FFFFFF" stroke={INK} strokeWidth="4"/><text x="28" y="-86" textAnchor="middle" fontFamily="Lilita One" fontSize="19" fill={INK}>sorry</text></g>
    </g>
    {[0, 1, 2].map((i) => <Sparkle key={i} x={[350, 560, 440][i]!} y={[640, 700, 590][i]!} s={1.3} t={((u + i * 9) % 32) / 32}/>)}
  </> };
}

const SCENES: Record<(typeof HALF_EGG_BEATS)[number], (f: number) => Out> = { hook, panic, idea, mix, weigh, divide, relief };

const Insert: React.FC<{ beat: string; f: number; bf: number }> = ({ beat, f, bf }) => {
  const grams = beat === 'weigh' ? 50 : 25;
  const pop = kf(f, [[0, 0.85], [8, 1.06], [14, 1]], EASE.settle);
  const label = beat === 'weigh' ? 'LARGE EGG, ABOUT 50 g' : 'HALF OF 50 g';
  const shell = beat === 'weigh' ? 'WITHOUT THE SHELL' : '';
  void bf;
  return <AbsoluteFill><svg width="1080" height="1920" viewBox="0 0 1080 1920">
    <rect width="1080" height="1920" fill="#1B2A31"/><circle cx="540" cy="760" r="520" fill="#2B4650" opacity=".7"/>
    <g transform={`translate(540 ${1000 + wob(f, 0.3, 2)}) scale(${pop})`}><g transform="scale(3.1)"><KScale x={0} y={0} scale={1} text={`${grams} g`} glow={1}/></g></g>
    <text x="540" y="1120" textAnchor="middle" fontFamily="Lilita One" fontSize="62" fill={CREAM} letterSpacing="2" opacity={Math.min(1, f / 8)}>{label}</text>
    {shell && <text x="540" y="1190" textAnchor="middle" fontFamily="Lilita One" fontSize="52" fill="#FFD76A" letterSpacing="2" opacity={Math.min(1, Math.max(0, (f - 3) / 8))}>{shell}</text>}
    <text x="540" y={shell ? 1252 : 1180} textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize="30" fill="#A7C4C1" opacity={Math.min(1, Math.max(0, (f - 6) / 8))}>King Arthur Baking</text>
    {beat === 'divide' && <path d="M410 700L470 760L600 620" stroke="#9BF2C3" strokeWidth="26" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="400" strokeDashoffset={400 * (1 - Math.min(1, Math.max(0, (f - 10) / 12)))} transform="translate(0 -240)"/>}
  </svg></AbsoluteFill>;
};

const HalfEggScene: React.FC<{ beat: NarrationBeat; board: Storyboard }> = ({ beat, board }) => {
  const f = useCurrentFrame();
  const seg = segmentAt(board, beat.id, f, beat.frames);
  if (seg.kind === 'insert') return <Insert beat={beat.id} f={f - seg.from} bf={beat.frames}/>;
  const out = SCENES[beat.id as (typeof HALF_EGG_BEATS)[number]](f);
  return <PipStage id={`egg-${beat.id}`} shot={directKitchenShot(seg.shot!)} frame={f} act={out.act} behind={out.behind} front={out.front} held={out.held}/>;
};

export const PipEgg: React.FC<HalfEggProps> = ({ beats, audio, captions, direction = HALF_EGG_STORYBOARD }) => <AbsoluteFill><style>{FONTS}</style>{audio && <Audio src={staticFile(audio)}/>}
  {beats.map((b) => <Sequence key={b.id} from={b.from} durationInFrames={b.frames}><HalfEggScene beat={b} board={direction}/></Sequence>)}
  <SynthVoiceNote beats={beats}/>
  <KineticCaptions cues={captions} emphasis={['egg', 'half', 'whole', 'fifty', 'twenty']}/>
</AbsoluteFill>;
