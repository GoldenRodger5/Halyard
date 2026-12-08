import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { KineticCaptions, type KineticCue } from './KineticCaptions.js';
import { FONTS } from './kit.js';
import { directKitchenShot, segmentAt, type Storyboard } from './sets/pipDirection.js';
import { PipStage, kf, pick, pipBase, pipLocal, wob, type PipAct } from './PipStage.js';
import { CREAM, CuttingBoard, INK, Knife, Sparkle, SweatDrop } from './props/KitchenProps.js';
import { Bulb } from './PipEgg.js';
import { EASE } from './premium/motion.js';
import type { NarrationBeat } from '../src/localNarration.js';

/** "The board that would not stay": a cutting board slides while Pip chops, and a damp cloth or paper towel under it stops that
 * (NSW Health knife-safety sheet: "Secure cutting boards. With a damp cloth or damp paper towel so the board does not move when cutting.").
 * One gag (the runaway board), one technique, one payoff (the board stays, the carrot slice does not).
 */
export const BOARD_BEATS = ['hook', 'slide', 'idea', 'tip', 'chop', 'relief'] as const;
export const BOARD_VISIBLE_COPY = ['Voiceover is synthetic.', 'DAMP CLOTH', 'OR DAMP PAPER TOWEL', 'UNDER THE BOARD', 'SO IT DOES NOT MOVE', 'NSW Health, knife safety'];
export interface PipBoardProps { beats: NarrationBeat[]; frames: number; audio: string | null; captions: KineticCue[]; direction?: Storyboard }

export const BOARD_STORYBOARD: Storyboard = {
  hook: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Pip mid-chop; the board is already skidding away with the carrot on it (motion on frame 0).', shot: { shot: 'establishing', focus: [620, 860], screenY: 790 } },
    { id: 'b', from: 70, kind: 'world', purpose: 'Reaction: Pip stares at the empty spot where the board was.', shot: { shot: 'reaction', focus: [470, 830], screenY: 770 } },
  ],
  slide: [{ id: 'a', from: 0, kind: 'world', purpose: 'The board slides left and right; Pip chases it down the counter.', shot: { shot: 'establishing', focus: [600, 860], screenY: 790 } }],
  idea: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Idea bulb; Pip fetches a cloth.', shot: { shot: 'establishing', focus: [620, 860], screenY: 790 } },
    { id: 'b', from: 54, kind: 'world', purpose: 'Workbench: water drops darken the cloth.', shot: { shot: 'workbench', focus: [600, 940], screenY: 790 } },
  ],
  tip: [
    { id: 'a', from: 0, kind: 'world', purpose: 'The damp cloth is laid flat and the board set on top.', shot: { shot: 'establishing', focus: [600, 880], screenY: 790 } },
    { id: 'b', from: 80, kind: 'insert', purpose: 'Insert: the technique and its source.' },
  ],
  chop: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Pip chops, board locked in place.', shot: { shot: 'establishing', focus: [600, 880], screenY: 790 } },
    { id: 'b', from: 70, kind: 'world', purpose: 'Detail: knife, board, towel, a pile of slices.', shot: { shot: 'action', focus: [600, 930], screenY: 790 } },
  ],
  relief: [{ id: 'a', from: 0, kind: 'world', purpose: 'Pip proud beside the still board; one slice rolls away.', shot: { shot: 'reaction', focus: [620, 850], screenY: 770 } }],
};

interface Out { act: PipAct; behind?: React.ReactNode; front?: React.ReactNode; held?: React.ReactNode }
const BOARD_Y = 1018, REST_X = 640;
const W = 420;

const Carrot: React.FC<{ x: number; y: number; angle?: number; s?: number }> = ({ x, y, angle = 0, s = 1 }) => <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${s})`} stroke={INK} strokeWidth="5" strokeLinejoin="round">
  <path d="M-96-12Q-96-30-74-30H70Q104-26 100 0Q104 26 70 30H-74Q-96 30-96-12Z" fill="#F08A2C"/><path d="M-70-14H40M-40 12H70" stroke="#C86A14" strokeWidth="4" fill="none" strokeLinecap="round"/>
  <path d="M-96-12L-124-34M-96-12L-130-8M-96-12L-124 16" stroke="#4FA85A" strokeWidth="9" strokeLinecap="round"/>
</g>;
const Slice: React.FC<{ x: number; y: number; r?: number }> = ({ x, y, r = 15 }) => <g transform={`translate(${x} ${y})`} stroke={INK} strokeWidth="4"><ellipse rx={r} ry={r * 0.78} fill="#F08A2C"/><ellipse rx={r * 0.45} ry={r * 0.32} fill="#FFC27A" stroke="none"/></g>;
const Lines: React.FC<{ x: number; y: number; dir: number; o: number }> = ({ x, y, dir, o }) => <g opacity={o} stroke={CREAM} strokeWidth="8" strokeLinecap="round">{[0, 1, 2].map((i) => <path key={i} d={`M${x - dir * (60 + i * 8)} ${y - 40 + i * 28}h${-dir * 60}`}/>)}</g>;
/** A folded cloth lying flat, darkened by `damp` (0..1) and spotted with water. */
const Cloth: React.FC<{ x: number; y: number; w: number; damp: number; open?: number }> = ({ x, y, w, damp, open = 1 }) => <g transform={`translate(${x} ${y}) scale(${open} 1)`} stroke={INK} strokeWidth="5" strokeLinejoin="round">
  <rect x={-w / 2} y="-14" width={w} height="26" rx="8" fill={damp > 0.5 ? '#7FB4C9' : '#CFE3EC'}/>
  {[-0.3, 0, 0.3].map((k) => <path key={k} d={`M${k * w} -12V10`} stroke={damp > 0.5 ? '#4F86A0' : '#9FBFCC'} strokeWidth="5"/>)}
  {damp > 0.2 && [-0.35, -0.1, 0.18, 0.4].map((k, i) => <ellipse key={i} cx={k * w} cy="-2" rx="9" ry="4" fill="#BFE6F2" stroke="none" opacity={damp}/>)}
</g>;

const KNIFE_S = 0.95;
/** The knife in Pip's right hand: blade down; `lift` raises the blade, `hit` is a chop frame. */
function hold(a: PipAct, wx: number, wy: number, angle = 0) {
  a.R = pipLocal(wx, wy, a.x);
  return <Knife x={wx} y={wy} angle={angle} scale={KNIFE_S}/>;
}
const slicesAt = (n: number, bx: number, y: number) => Array.from({ length: n }, (_, i) => <Slice key={i} x={bx + 130 + (i % 4) * 20} y={y - 12 - Math.floor(i / 4) * 12}/>);

function hook(f: number): Out {
  const a = pipBase(330);
  // the board skids right from frame 0; the knife is mid-chop; Pip lunges after it from frame 24
  const bx = kf(f, [[0, 680], [26, 800], [48, 1000], [70, 1400]], EASE.exit);
  const px = f < 24 ? 330 : kf(f, [[24, 330], [56, 400]], EASE.settle);
  a.x = px; a.pose = f < 18 ? 'determined' : f < 70 ? 'alarmed' : 'skeptical'; a.look = 1; a.lean = f < 24 ? 0 : kf(f, [[24, 0], [40, 14]]); a.stride = f >= 24 && f < 56 ? f * 0.9 : 0;
  a.squash = f >= 8 && f < 18 ? 0.1 * Math.sin((f - 8) / 10 * Math.PI) : 0;
  const knife = hold(a, px + 150, f < 8 ? 850 : kf(f, [[8, 850], [20, 880], [60, 820]]), f < 8 ? 0 : kf(f, [[8, 0], [60, -30]]));
  return { act: a,
    behind: <><g transform={`rotate(${f < 60 ? -5 : 0} ${bx} ${BOARD_Y})`}><CuttingBoard x={bx} y={BOARD_Y} w={W}/><Carrot x={bx - 10} y={BOARD_Y - 26} angle={f < 60 ? -4 : 0}/></g><Lines x={bx - W / 2} y={BOARD_Y - 10} dir={1} o={f < 56 ? 0.9 : 0}/></>,
    front: <>{knife}</>,
    held: f > 40 ? <><SweatDrop x={-92} y={-120} t={(f % 40) / 40} size={0.9}/><SweatDrop x={98} y={-90} t={((f + 18) % 46) / 46} size={0.7}/></> : null };
}

function slide(f: number): Out {
  const bx = 620 + 210 * Math.sin(f * 0.075) + 25 * Math.sin(f * 0.19);
  const dir = Math.cos(f * 0.075) >= 0 ? 1 : -1;
  const a = pipBase(bx - 280); a.x = Math.max(300, Math.min(700, bx - 280 * dir)); a.pose = 'strained'; a.look = dir; a.stride = f * 1.1; a.lean = 12 * dir;
  const knife = hold(a, a.x + 150 * dir, 880 + wob(f, 0.6, 12), 0);
  return { act: a,
    behind: <><g transform={`rotate(${Math.sin(f * 0.075) * 4} ${bx} ${BOARD_Y})`}><CuttingBoard x={bx} y={BOARD_Y} w={W}/><Carrot x={bx - 10 + wob(f, 0.4, 6)} y={BOARD_Y - 26}/></g><Lines x={bx - dir * W / 2} y={BOARD_Y - 10} dir={dir} o={0.85}/></>,
    front: <>{knife}</>,
    held: <SweatDrop x={-92} y={-120} t={(f % 36) / 36} size={0.9}/> };
}

function idea(f: number): Out {
  const a = pipBase(f < 54 ? 360 : 330); a.look = 1;
  if (f < 54) { a.pose = f < 14 ? 'thinking' : 'presenting'; a.lean = wob(f, 0.15, 2); a.R = pipLocal(a.x + 120, 880, a.x);
    const slide = kf(f, [[16, 1000], [44, 700]], EASE.settle);
    return { act: a, behind: <><CuttingBoard x={REST_X + 160} y={BOARD_Y} w={W}/><Carrot x={REST_X + 150} y={BOARD_Y - 26}/></>, front: <><Cloth x={slide} y={1034} w={300} damp={0} open={f > 16 ? 1 : 0}/>{f >= 14 && <Bulb x={a.x + 8} y={560} s={kf(f, [[14, 0], [22, 1.2], [30, 1]], EASE.settle)} f={f}/>}</> };
  }
  const u = f - 54; a.pose = 'presenting'; a.x = 480;
  const damp = kf(u, [[22, 0], [46, 1]]);
  return { act: a, behind: <><CuttingBoard x={REST_X + 60} y={BOARD_Y} w={W}/></>,
    front: <><Cloth x={700} y={1034} w={300} damp={damp}/>{[0, 1, 2].map((i) => { const t = ((u - 4 - i * 9) % 30) / 30; return u > 4 + i * 9 && damp < 1 ? <g key={i} transform={`translate(${650 + i * 50} ${860 + t * 160})`} opacity={1 - Math.max(0, t - 0.7) * 3}><path d="M0-18Q16 4 0 14Q-16 4 0-18Z" fill="#9CDCD9" stroke={INK} strokeWidth="4"/></g> : null; })}</> };
}

function tip(f: number): Out {
  const a = pipBase(400); a.look = 1; a.pose = f < 60 ? 'presenting' : 'proud'; a.lean = wob(f, 0.14, 2);
  const drop = kf(f, [[8, -340], [38, 0]], EASE.settle);
  const sq = f >= 38 && f < 48 ? 0.06 * Math.sin((f - 38) / 10 * Math.PI) : 0;
  return { act: a, behind: <><Cloth x={700} y={1034} w={300} damp={1} open={kf(f, [[0, 0.2], [10, 1]], EASE.settle)}/><g transform={`translate(0 ${drop - sq * 80})`}><CuttingBoard x={700} y={BOARD_Y - 8} w={W}/><Carrot x={690} y={BOARD_Y - 34}/></g></>,
    front: <>{f >= 38 && f < 56 && [0, 1].map((i) => <Sparkle key={i} x={[520, 880][i]!} y={[960, 940][i]!} s={1.1} t={(f - 38 + i * 4) / 18}/>)}</> };
}

const TipInsert: React.FC<{ f: number }> = ({ f }) => {
  const pop = kf(f, [[0, 0.85], [8, 1.05], [14, 1]], EASE.settle), tick = kf(f, [[16, 0], [34, 1]], EASE.pen);
  const lines = ['DAMP CLOTH', 'OR DAMP PAPER TOWEL', 'UNDER THE BOARD'];
  return <AbsoluteFill><svg width="1080" height="1920" viewBox="0 0 1080 1920">
    <rect width="1080" height="1920" fill="#1B2A31"/><circle cx="540" cy="860" r="520" fill="#2B4650" opacity=".7"/>
    <g transform={`translate(540 ${700 + wob(f, 0.3, 2)}) scale(${pop})`}>
      <g transform="scale(2.4)"><rect x="-190" y="26" width="380" height="26" rx="8" fill="#D6B28A" stroke={INK} strokeWidth="5"/><rect x="-170" y="52" width="340" height="22" rx="8" fill="#7FB4C9" stroke={INK} strokeWidth="5"/><path d="M-160 63H160" stroke="#4F86A0" strokeWidth="4"/>
        <rect x="-230" y="74" width="460" height="16" fill="#A67C54" stroke={INK} strokeWidth="5"/><g transform="translate(0 6) scale(.7)"><Carrot x={0} y={10}/></g></g>
      <path d="M160 -300L230 -230L360 -390" fill="none" stroke="#9BF2C3" strokeWidth="30" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="500" strokeDashoffset={500 * (1 - tick)}/>
    </g>
    {lines.map((l, i) => <text key={l} x="540" y={1100 + i * 70} textAnchor="middle" fontFamily="Lilita One" fontSize={i === 1 ? 52 : 62} fill={i === 2 ? '#FFD76A' : CREAM} letterSpacing="2" opacity={Math.min(1, Math.max(0, (f - 4 - i * 4) / 8))}>{l}</text>)}
    <text x="540" y="1332" textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize="34" fill="#A7C4C1" opacity={Math.min(1, Math.max(0, (f - 20) / 10))}>NSW Health, knife safety</text>
    <g data-decor="counter">{[[1500, '#C99A66'], [1630, '#B58656'], [1760, '#9E7048']].map(([y, c]) => <rect key={y as number} x="0" y={y as number} width="1080" height="130" fill={c as string} stroke="#5E4129" strokeWidth="6"/>)}
      <rect x="0" y="1490" width="1080" height="24" fill="#EBD1A5"/>
      <g transform="translate(540 1690)" stroke={INK} strokeWidth="6"><rect x="-300" y="-20" width="600" height="40" rx="12" fill="#D6B28A"/><rect x="-250" y="20" width="500" height="30" rx="10" fill="#7FB4C9"/>{slicesAt(5, -340, 6)}</g></g>
  </svg></AbsoluteFill>;
};

function chop(f: number): Out {
  const a = pipBase(450); a.look = 1; a.pose = 'determined';
  const beat = 11, phase = (f % beat) / beat, down = phase < 0.45 ? phase / 0.45 : 0;
  const n = Math.min(14, Math.floor(f / beat));
  const wy = 830 + 62 * Math.sin(Math.min(1, down) * Math.PI / 2) * (phase < 0.45 ? 1 : 0) + (phase >= 0.45 ? 40 * (1 - (phase - 0.45) / 0.55) : 0);
  a.lean = 6 + 3 * down; a.squash = phase < 0.1 ? 0.05 : 0; a.stride = 0;
  const knife = hold(a, 450 + 160 + Math.min(n, 14) * 4, wy, 0);
  return { act: a, behind: <><Cloth x={REST_X + 60} y={1034} w={300} damp={1}/><CuttingBoard x={REST_X + 60} y={BOARD_Y - 8} w={W}/>{slicesAt(n, REST_X - 120, BOARD_Y - 12)}<Carrot x={REST_X - 30 + n * 5} y={BOARD_Y - 34} s={Math.max(0.35, 1 - n * 0.048)}/></>, front: <>{knife}</> };
}

function relief(f: number): Out {
  const a = pipBase(480); a.look = 1; a.pose = f < 40 ? 'proud' : f < 96 ? 'skeptical' : 'gleeful'; a.lean = wob(f, 0.12, 2);
  a.R = pipLocal(a.x + 150, 870, a.x);
  const roll = kf(f, [[34, 0], [120, 1]], EASE.camera), rx = REST_X + 160 + roll * 380, ry = BOARD_Y - 22 + (roll > 0.55 ? (roll - 0.55) * 520 : 0);
  return { act: a, behind: <><Cloth x={REST_X + 60} y={1034} w={300} damp={1}/><CuttingBoard x={REST_X + 60} y={BOARD_Y - 8} w={W}/>{slicesAt(13, REST_X - 120, BOARD_Y - 12)}</>,
    front: <><Knife x={a.x + 150} y={870} angle={-18} scale={KNIFE_S}/>{f >= 34 && <g transform={`rotate(${roll * 720} ${rx} ${ry})`}><Slice x={rx} y={ry} r={17}/></g>}{f >= 96 && [0, 1].map((i) => <Sparkle key={i} x={[330, 520][i]!} y={[640, 600][i]!} s={1.2} t={((f - 96 + i * 8) % 30) / 30}/>)}</> };
}

const SCENES: Record<(typeof BOARD_BEATS)[number], (f: number) => Out> = { hook, slide, idea, tip, chop, relief };
const BoardScene: React.FC<{ beat: NarrationBeat; board: Storyboard }> = ({ beat, board }) => {
  const f = useCurrentFrame();
  const seg = segmentAt(board, beat.id, f, beat.frames);
  if (seg.kind === 'insert') return <TipInsert f={f - seg.from}/>;
  const out = SCENES[beat.id as (typeof BOARD_BEATS)[number]](f);
  return <PipStage id={`board-${beat.id}`} shot={directKitchenShot(seg.shot!)} frame={f} act={out.act} behind={out.behind} front={out.front} held={out.held} lowerDecor/>;
};
export const PipBoard: React.FC<PipBoardProps> = ({ beats, audio, captions, direction = BOARD_STORYBOARD }) => <AbsoluteFill><style>{FONTS}</style>{audio && <Audio src={staticFile(audio)}/>}
  {beats.map((b) => <Sequence key={b.id} from={b.from} durationInFrames={b.frames}><BoardScene beat={b} board={direction}/></Sequence>)}
  {beats.length > 0 && (() => { const last = beats[beats.length - 1]!; return <Sequence from={last.from} durationInFrames={last.frames}><AbsoluteFill><svg width="1080" height="1920" viewBox="0 0 1080 1920"><rect x="250" y="1508" width="580" height="68" rx="20" fill="#10161A" opacity=".88"/><text x="540" y="1556" textAnchor="middle" fontFamily="Inter" fontWeight={700} fontSize="40" fill="#FFE9A8">Voiceover is synthetic.</text></svg></AbsoluteFill></Sequence>; })()}
  <KineticCaptions cues={captions} emphasis={['damp', 'towel', 'board', 'slides', 'fix', 'chops']}/>
</AbsoluteFill>;
void pick;
