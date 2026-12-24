import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { EggCharacter, eggHand, type EggPose } from './characters/EggCharacter.js';
import { KineticCaptions, type KineticCue } from './KineticCaptions.js';
import { FONTS } from './kit.js';
import { KitchenSet, kitchenCamera } from './sets/KitchenSet.js';
import { OverheadHand, OverheadWorkbench } from './sets/OverheadWorkbench.js';
import { directKitchenShot, REST_STORYBOARD, segmentAt, type Storyboard } from './sets/pipDirection.js';
import { CREAM, CuttingBoard, Fork, INK, Knife, KitchenTimer, Sparkle, Steak, Steam, SweatDrop, HangingSign } from './props/KitchenProps.js';
import { ease, EASE } from './premium/motion.js';
import type { NarrationBeat } from '../src/localNarration.js';
import { SynthVoiceNote } from './SynthVoiceNote.js';

export const REST_BEATS = ['hook', 'rule', 'calm', 'fight', 'hands', 'ding', 'takeaway'] as const;
export const REST_VISIBLE_COPY = ['3:00', 'REST 3 MIN', '145°F', 'then REST 3 MIN', 'GRRR', 'USDA FSIS safe temperature chart', 'measured with a food thermometer', 'Voiceover is synthetic.'];
export interface PipRestProps { beats: NarrationBeat[]; frames: number; audio: string | null; captions: KineticCue[]; direction?: Storyboard }

const S = 1.05, FOOT = 860, PIP_X = 330, STEAK_X = 770, BOARD_Y = 1018, TIMER_X = 570, TIMER_Y = 1040, TIMER_S = 0.9;
const loc = (wx: number, wy: number, ax: number) => ({ x: (wx - ax) / S, y: (wy - FOOT) / S });
const fmt = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.max(0, Math.floor(sec % 60))).padStart(2, '0')}`;
const wob = (f: number, hz: number, amp: number) => Math.sin(f * hz) * amp;
const tremble = (f: number, amp: number) => ({ x: Math.sin(f * 2.9) * amp, y: Math.cos(f * 3.7) * amp * 0.7 });

/** Remaining kitchen-timer seconds. Time is compressed: minute one/two/three each pass inside their narrated beat. */
function remaining(beat: string, f: number, bf: number): number {
  const p = Math.min(1, Math.max(0, f / Math.max(1, bf)));
  if (beat === 'calm') return 180 - 60 * p;
  if (beat === 'fight') return 120 - 60 * p;
  if (beat === 'hands') return 60 - 60 * p;
  if (beat === 'ding' || beat === 'takeaway') return 0;
  return 180;
}

interface Act {
  x: number; pose: EggPose; lean: number; squash: number; lift: number; look: number; lookY: number; stride: number; eyesClosed: boolean; pupil: number; braced: boolean;
  L?: { x: number; y: number }; R?: { x: number; y: number }; leftArm?: number; rightArm?: number;
  knife?: { x: number; y: number; a: number }; fork?: { x: number; y: number; a: number };
  timerShake: number; cut: number; extra?: React.ReactNode; sweat: number; slice: boolean;
}
const base = (): Act => ({ x: PIP_X, pose: 'determined', lean: 0, squash: 0, lift: 0, look: 1, lookY: 0, stride: 0, eyesClosed: false, pupil: 1, braced: false, timerShake: 0, cut: 0, sweat: 0, slice: false });

function act(beat: string, seg: string, f: number, bf: number): Act {
  const a = base();
  const end = bf - f;
  if (beat === 'hook') {
    a.pose = 'tempted'; a.pupil = 1.35;
    if (seg === 'a') { a.x = 485; a.lean = ease(f, [0, 46], [0, 9], EASE.inOut); a.squash = -0.02 * Math.sin(f * 0.5); a.extra = <path d={`M10 108Q14 ${122 + f * 0.7} 10 ${130 + f * 0.9}`} stroke="#9CDCD9" strokeWidth="9" strokeLinecap="round" fill="none"/>; }
    else {
      const t = f - 46; const up = ease(t, [0, 14], [0, 1], EASE.settle);
      a.pose = t < 30 ? 'tempted' : 'determined';
      a.squash = t < 8 ? ease(t, [0, 8], [0, 0.12], EASE.inOut) : ease(t, [8, 16], [0.12, -0.08], EASE.settle) * (t < 40 ? 1 : ease(t, [40, 52], [1, 0], EASE.inOut));
      a.lift = t > 8 && t < 22 ? Math.sin((t - 8) / 14 * Math.PI) * 26 : 0;
      a.L = { x: -105 - 12 * up, y: 20 - 78 * up }; a.R = { x: 105 + 12 * up, y: 20 - 78 * up };
      a.fork = { x: a.L.x, y: a.L.y, a: 165 + wob(t, 0.5, 8) }; a.knife = { x: a.R.x, y: a.R.y, a: 195 + wob(t, 0.5, -8) };
      a.lean = t > 24 ? wob(t, 0.45, 5) : 0;
    }
  } else if (beat === 'rule') {
    if (seg === 'a') {
      a.pose = f < 30 ? 'determined' : 'alarmed';
      a.x = f < 10 ? PIP_X : f < 26 ? ease(f, [10, 26], [PIP_X, PIP_X + 50], EASE.settle) : ease(f, [30, 52], [PIP_X + 50, PIP_X + 34], EASE.settle);
      a.lean = f < 10 ? ease(f, [0, 10], [0, -11], EASE.inOut) : f < 30 ? ease(f, [10, 26], [-11, 15], EASE.settle) : ease(f, [30, 54], [15, -3], EASE.settle);
      a.squash = f < 10 ? 0.1 : f < 26 ? -0.06 : ease(f, [30, 42], [0.08, 0], EASE.settle);
      const hx = f < 10 ? ease(f, [0, 10], [470, 440], EASE.inOut) : f < 26 ? ease(f, [10, 26], [440, 560], EASE.settle) : ease(f, [30, 46], [560, 520], EASE.settle);
      const hy = f < 10 ? ease(f, [0, 10], [850, 770], EASE.inOut) : f < 26 ? ease(f, [10, 26], [770, 795], EASE.settle) : ease(f, [30, 46], [795, 770], EASE.settle);
      a.R = loc(hx, hy, a.x); a.knife = { ...a.R, a: -38 };
      a.L = loc(a.x - 125, 850, a.x); a.fork = { ...a.L, a: 170 };
      a.timerShake = f > 26 && f < 44 ? 1 : 0;
    } else if (seg === 'b') {
      const t = f - 54; a.x = PIP_X; a.pose = t < 14 ? 'alarmed' : 'exhausted'; a.pupil = t < 14 ? 0.7 : 0.8;
      a.squash = ease(t, [14, 28], [0, 0.09], EASE.settle); a.lean = ease(t, [14, 30], [0, -7], EASE.settle);
      a.R = { x: 116, y: ease(t, [10, 30], [8, 44], EASE.settle) }; a.knife = { ...a.R, a: ease(t, [10, 30], [-20, 28], EASE.settle) };
      a.sweat = t > 8 ? Math.min(1, (t - 8) / 26) : 0;
    } else { a.pose = 'exhausted'; }
  } else if (beat === 'calm') {
    if (seg === 'a') {
      a.pose = 'zen'; a.eyesClosed = true; a.squash = 0.045 * Math.sin(f * 0.16); a.L = { x: -17, y: 52 }; a.R = { x: 17, y: 52 };
      const r = ((f * 0.9) % 40) / 40;
      a.extra = <g fill="none" stroke={CREAM} strokeWidth="6" opacity={0.7 * (1 - r)}><ellipse cx="0" cy="-20" rx={150 + r * 70} ry={190 + r * 70}/></g>;
    } else {
      const t = f - 44; const snap = bf - 20;
      a.pose = f < snap ? 'tempted' : 'zen'; a.pupil = 1.35; a.eyesClosed = f >= snap + 2;
      const tow = ease(f, [52, snap - 4], [0, 1], EASE.inOut);
      a.x = PIP_X + 70 * tow * (f < snap ? 1 : 0) + (f >= snap ? 70 * ease(f, [snap, snap + 10], [1, 0], EASE.settle) : 0);
      a.lean = f < snap ? 20 * tow : ease(f, [snap, snap + 12], [20, 0], EASE.settle);
      a.stride = f < snap ? f * 0.7 : 0; a.squash = f >= snap && f < snap + 14 ? 0.14 * Math.sin((f - snap) / 14 * Math.PI) : 0;
      a.timerShake = f >= snap && f < snap + 4 ? 1 : 0;
      if (f < snap) { a.L = undefined; } else { a.L = { x: -17, y: 52 }; a.R = { x: 17, y: 52 }; }
      void t;
    }
  } else if (beat === 'fight') {
    if (seg === 'a') {
      a.pose = 'strained'; a.lookY = 0.4; a.eyesClosed = false;
      const tr = tremble(f, 5);
      a.leftArm = 28; a.rightArm = -28; a.lean = wob(f, 1.7, 3.5) + tr.x * 0.6; a.sweat = Math.min(1, f / 20);
      a.squash = 0.04 * Math.sin(f * 1.1);
    } else a.pose = 'strained';
  } else if (beat === 'hands') {
    a.pose = f < 60 ? 'strained' : 'exhausted'; a.leftArm = -90; a.rightArm = 90; a.pupil = 0.9;
    a.lean = wob(f, 1.4, 3.2); a.stride = f * 1.2; a.lookY = f % 36 < 18 ? -0.8 : 0.7;
    a.squash = (f % 36 < 6 ? 0.07 : 0) + 0.02 * Math.sin(f * 0.7); a.sweat = Math.min(1, f / 18);
  } else if (beat === 'ding') {
    if (seg === 'a') {
      a.pose = 'alarmed'; a.timerShake = 1; a.pupil = 0.8;
      a.lift = ease(f, [0, 8], [0, 54], EASE.settle) - ease(f, [8, 20], [0, 54], EASE.exit);
      a.squash = f < 8 ? -0.12 : 0.1 * Math.sin(Math.min(1, Math.max(0, (f - 18) / 4)) * Math.PI);
      a.pose = f < 12 ? 'alarmed' : 'gleeful';
    } else if (seg === 'b') {
      const t = f - 22; a.pose = t < 30 ? 'determined' : 'gleeful'; a.pupil = 1.1;
      a.x = ease(t, [0, 16], [PIP_X, PIP_X + 150], EASE.settle);
      const hx = t < 14 ? ease(t, [0, 14], [520, 600], EASE.settle) : t < 24 ? ease(t, [14, 24], [600, 800], EASE.inOut) : 800;
      const hy = t < 14 ? ease(t, [0, 14], [800, 700], EASE.settle) : t < 24 ? ease(t, [14, 24], [700, 770], EASE.inOut) : t < 32 ? ease(t, [24, 32], [770, 885], EASE.exit) : ease(t, [34, 56], [885, 770], EASE.settle);
      a.R = loc(hx, hy, a.x); a.knife = { ...a.R, a: 0 };
      a.lean = t < 14 ? ease(t, [0, 14], [0, -9], EASE.settle) : t < 26 ? ease(t, [14, 26], [-9, 14], EASE.exit) : ease(t, [26, 60], [14, 2], EASE.settle);
      a.squash = t < 14 ? ease(t, [0, 14], [0, 0.07], EASE.settle) : t < 28 ? -0.05 : 0;
      a.L = loc(a.x - 125, 880, a.x); a.fork = { ...a.L, a: 175 };
      a.cut = ease(t, [30, 52], [0, 1], EASE.settle);
      a.slice = t >= 30;
    } else { a.pose = 'gleeful'; a.eyesClosed = true; a.cut = 1; a.squash = 0.05 * Math.sin(f * 0.3); a.lean = wob(f, 0.28, 3.2); }
  } else if (beat === 'takeaway') {
    a.pose = 'proud'; a.cut = 1; a.x = PIP_X + 60;
    a.squash = 0.05 * Math.max(0, Math.sin(f * 0.17)); a.lean = wob(f, 0.17, 2.5);
    const eat = ease(f, [bf - 62, bf - 40], [0, 1], EASE.inOut), bitten = f >= bf - 30;
    a.R = { x: (a.x + 160 - a.x) / S * (1 - eat) + 30 * eat, y: loc(0, 800, a.x).y * (1 - eat) + 168 * eat }; a.fork = { ...a.R, a: 180 + wob(f, 0.17, 6) * (1 - eat) }; a.L = undefined; a.leftArm = -55;
    a.slice = !bitten; if (bitten) { a.pose = 'gleeful'; a.eyesClosed = true; a.squash = 0.07 * Math.abs(Math.sin((f - bf + 30) * 0.8)); a.lean = 0; }
  }
  void end; return a;
}

const TimerInsert: React.FC<{ text: string; f: number; label?: string; shake: number; stamp?: number }> = ({ text, f, label, shake, stamp = 1 }) => {
  const sc = 3.5 * (0.88 + 0.12 * stamp);
  return <g>
    <rect width="1080" height="1920" fill="#1B2A31"/>
    <circle cx="540" cy="760" r="520" fill="#2B4650" opacity=".7"/>
    <g transform={`translate(${wob(f, 2.3, shake * 7)} ${wob(f, 3.1, shake * 5)})`}><KitchenTimer x={540} y={1010} scale={sc} text={text} frame={f} ringing={0} fill={1}/></g>
    {label && <text x="540" y="1130" textAnchor="middle" fontFamily="Lilita One" fontSize="88" fill={CREAM} letterSpacing="2">{label}</text>}
    {/* The counter under the timer: planks, a plate and the steak, so the lower frame is picture, not background. Decor only, no text. */}
    <g data-decor="counter">
      {[[1500, '#C99A66'], [1630, '#B58656'], [1760, '#9E7048']].map(([y, c]) => <rect key={y as number} x="0" y={y as number} width="1080" height="130" fill={c as string} stroke="#5E4129" strokeWidth="6"/>)}
      <rect x="0" y="1490" width="1080" height="24" fill="#EBD1A5"/>
      <ellipse cx="540" cy="1690" rx="400" ry="96" fill="#F4E9D2" stroke="#302238" strokeWidth="8"/><ellipse cx="540" cy="1690" rx="320" ry="66" fill="#E3D6B8"/>
      <g transform={`translate(540 1684) rotate(-6) translate(0 ${wob(f, 1.1, 3)})`}><ellipse rx="230" ry="52" fill="#8A4126" stroke="#302238" strokeWidth="7"/><ellipse rx="200" ry="38" fill="#A8552F"/>{[-120, -60, 0, 60, 120].map((m) => <path key={m} d={`M${m} -30L${m + 24} 30`} stroke="#3C1D18" strokeWidth="9" strokeLinecap="round" opacity=".5"/>)}</g>
    </g>
  </g>;
};

const PipRestScene: React.FC<{ beat: NarrationBeat; board: Storyboard }> = ({ beat, board }) => {
  const f = useCurrentFrame(), id = beat.id, bf = beat.frames;
  const segm = segmentAt(board, id, f, bf);
  const seg = segm.id;
  const A = act(id, seg, f, bf);
  const secs = remaining(id, f, bf);
  const timerText = id === 'hook' || id === 'rule' ? '3:00' : fmt(secs);
  const fillBar = secs / 180;

  if (segm.kind === 'insert') {
    if (id === 'rule') { const t = f - (bf - 40); return <AbsoluteFill><svg width="1080" height="1920" viewBox="0 0 1080 1920"><TimerInsert text="3:00" f={f} shake={0} label="REST 3 MIN" stamp={Math.min(1, Math.max(0, t / 8))}/></svg></AbsoluteFill>; }
    const t = f - (bf - 46); const s = Math.max(0, 3 - Math.floor(t / 15));
    return <AbsoluteFill><svg width="1080" height="1920" viewBox="0 0 1080 1920"><TimerInsert text={`0:0${s}`} f={f} shake={t / 46} label={s > 0 ? undefined : undefined} stamp={1}/></svg></AbsoluteFill>;
  }

  if (segm.kind === 'overhead') {
    const t = f - segm.from * 1;
    const rr = t < 14 ? ease(t, [0, 14], [0, 0.25], EASE.inOut) : t < 30 ? ease(t, [14, 30], [0.25, 1], EASE.settle) : 1;
    const grab = t < 30 ? 0 : 1;
    const tr = grab ? tremble(t, 4) : { x: 0, y: 0 };
    const tug = grab ? Math.sin(Math.min(1, (t - 30) / 44) * Math.PI * 4) * 12 : 0;
    const retreat = t > 70 ? ease(t, [70, 92], [0, 1], EASE.settle) : 0;
    const rx = 905 - rr * 235 + tr.x + tug * 0.5 + retreat * 90, ry = 1040 - rr * 210 + tr.y + retreat * 70;
    const lx = t < 14 ? 220 : t < 34 ? ease(t, [14, 34], [220, rx - 112], EASE.settle) : rx - 112 + tug * 0.3;
    const ly = t < 14 ? 1050 : t < 34 ? ease(t, [14, 34], [1050, ry + 92], EASE.settle) : ry + 92 + retreat * 20;
    return <AbsoluteFill><svg width="1080" height="1920" viewBox="0 0 1080 1920">
      <OverheadWorkbench>
        <ellipse cx="480" cy="760" rx="205" ry="128" fill="#183D39" opacity=".25" transform="translate(12 18)"/>
        <g transform="translate(480 752) rotate(-8)">
          <ellipse rx="196" ry="122" fill="#8A4126" stroke={INK} strokeWidth="8"/>
          <ellipse rx="170" ry="98" fill="#A8552F"/>
          {[-110, -62, -14, 34, 82, 126].map((m) => <path key={m} d={`M${m} -86L${m + 38} 84`} stroke="#3C1D18" strokeWidth="11" strokeLinecap="round" opacity=".5"/>)}
          <path d="M-120-72Q-30-108 90-88" stroke="#E3A06A" strokeWidth="9" fill="none" opacity=".55" strokeLinecap="round"/>
        </g>
        <g transform="translate(790 470) scale(1.05)"><KitchenTimer x={0} y={0} text={fmt(secs)} frame={f} fill={fillBar}/></g>
        <g transform={`translate(${lx} ${ly})`}><OverheadHand x={0} y={0} angle={58 + wob(t, 1.3, grab ? 3 : 0)}/></g>
        <g transform={`translate(${rx} ${ry})`}>
          <g transform="translate(-26 -170) rotate(-24)"><Knife x={0} y={0} angle={180} scale={1.5}/></g>
          <OverheadHand x={0} y={0} angle={-14}/>
        </g>
        {t > 20 && <SweatDrop x={rx - 120} y={ry - 140} t={((t - 20) % 36) / 36} size={0.9}/>}
        {t > 34 && <SweatDrop x={rx + 70} y={ry - 210} t={((t - 8) % 40) / 40} size={0.7}/>}
      </OverheadWorkbench>
    </svg></AbsoluteFill>;
  }

  const shot = directKitchenShot(segm.shot!);
  const steamBurst = id === 'ding' && seg === 'b' && f - 22 > 36 ? Math.max(0, 1 - (f - 22 - 36) / 40) : 0;
  const sizzle = id === 'hook' && seg === 'a' ? wob(f, 2.3, 1.3) : 0;
  const ringing = (id === 'ding' && seg === 'a') || (id === 'ding' && seg === 'b' && f < 40) ? 1 : 0;
  const timerFlash = A.timerShake ? 1 : 0;
  const hand = (side: -1 | 1, angle: number) => eggHand(side, angle);
  const signIn = id === 'takeaway' ? ease(f, [4, 20], [0, 1], EASE.settle) : 0;
  const children = <>
    {A.extra}
    {A.knife && <Knife x={A.knife.x} y={A.knife.y} angle={A.knife.a} scale={1}/>}
    {A.fork && <Fork x={A.fork.x} y={A.fork.y} angle={A.fork.a} scale={1}/>}
    {A.slice && A.fork === undefined && null}
    {A.sweat > 0 && <><SweatDrop x={-92} y={-120} t={(f % 40) / 40} size={A.sweat}/><SweatDrop x={98} y={-90} t={((f + 18) % 46) / 46} size={A.sweat * 0.8}/></>}
    {id === 'takeaway' && A.fork && A.slice && <g transform={`translate(${A.fork.x} ${A.fork.y}) rotate(${A.fork.a})`}><path d="M-30 78Q-6 40 30 78Q0 96-30 78Z" fill="#A8552F" stroke={INK} strokeWidth="5" transform="translate(0 6)"/><path d="M-20 76Q0 60 20 76" fill="#C6685D"/></g>}
    {id === 'takeaway' && f >= bf - 28 && [0, 1].map((i) => <Sparkle key={i} x={[-130, 140][i]!} y={[-100, -150][i]!} s={1.2} t={(f - bf + 28 - i * 6) / 24}/>)}
    {id === 'ding' && seg === 'c' && [0, 1, 2].map((i) => <Sparkle key={i} x={[-140, 150, 20][i]!} y={[-120, -90, -230][i]!} s={1.4} t={((f + i * 9) % 30) / 30}/>)}
  </>;
  void hand;
  return <AbsoluteFill><svg width="1080" height="1920" viewBox="0 0 1080 1920">
    <KitchenSet id="rest" shot={shot} palette="midnight" lowerDecor/>
    <g transform={kitchenCamera(shot)}>
      <CuttingBoard x={STEAK_X - 50} y={BOARD_Y} w={450}/>
      <g transform={`translate(0 ${sizzle})`}><Steak x={STEAK_X} y={BOARD_Y} cut={A.cut} cutAt={40}/></g>
      {(id === 'hook' || id === 'rule') && <g transform={`translate(${STEAK_X - 60} ${BOARD_Y - 70})`} stroke={INK} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"><path d="M0 0L-62 -150" stroke="#B9C3C9" strokeWidth="11"/><path d="M0 0L-62 -150" stroke="#E8EEF1" strokeWidth="5"/><rect x="-128" y="-218" width="124" height="68" rx="14" fill="#1B2A31"/><text x="-66" y="-168" textAnchor="middle" fontFamily="Lilita One" fontSize="38" fill="#9BF2C3" stroke="none">145°F</text></g>}
      <Steam x={STEAK_X - 10} y={BOARD_Y - 118} frame={f} count={id === 'hands' ? 3 : 4} opacity={0.5 + 0.4 * (id === 'hook' ? 1 : 0.7) + steamBurst}/>
      {steamBurst > 0 && <Steam x={STEAK_X + 40} y={BOARD_Y - 80} frame={f * 2} count={5} opacity={steamBurst} rise={230}/>}
      {id === 'calm' && seg === 'b' && f > 44 && <path d="M770 900C700 830 600 900 520 840S420 812 392 800" fill="none" stroke={CREAM} strokeWidth="9" strokeLinecap="round" strokeDasharray="1200" strokeDashoffset={1200 * (1 - ease(f, [46, 66], [0, 1], EASE.settle)) + (f > bf - 24 ? 1200 * ease(f, [bf - 24, bf - 16], [0, 1], EASE.exit) : 0)} opacity=".55"/>}
      <ellipse cx={A.x} cy="1060" rx="114" ry="21" fill="#183E38" opacity=".28"/>
      <g transform={`translate(${A.x} ${FOOT - A.lift}) scale(${S})`}>
        <EggCharacter pose={A.pose} frame={f} look={A.look} lookY={A.lookY} stride={A.stride} bodyLean={A.lean} braced={A.braced} squash={A.squash} pupil={A.pupil} eyesClosed={A.eyesClosed} leftArm={A.leftArm} rightArm={A.rightArm} leftHandTarget={A.L} rightHandTarget={A.R}>{children}</EggCharacter>
      </g>
      <g transform={`translate(${TIMER_X + (timerFlash ? wob(f, 3, 3) : 0)} ${TIMER_Y})`}><KitchenTimer x={0} y={0} scale={TIMER_S} text={timerText} frame={f} ringing={ringing} fill={fillBar}/></g>
      {id === 'hands' && seg === 'a' && (f % 52 < 26) && f > 10 && <g transform={`translate(${PIP_X + wob(f, 2.1, 3)} 955) rotate(-8) scale(${1 + 0.08 * Math.sin(f * 1.4)})`}><text textAnchor="middle" fontFamily="Lilita One" fontSize="64" fill={CREAM} stroke={INK} strokeWidth="9" paintOrder="stroke" letterSpacing="3">GRRR</text></g>}
      {id === 'takeaway' && <g transform={`translate(0 ${(1 - signIn) * -420})`}><HangingSign x={700} y={520} w={580} h={310} angle={Math.sin(f * 0.1) * 1.3 * (1 - Math.min(1, (f - 20) / 40))}>
        <text x="0" y="-34" textAnchor="middle" fontFamily="Lilita One" fontSize="108" fill="#C1432E">145°F</text>
        <text x="0" y="14" textAnchor="middle" fontFamily="Lilita One" fontSize="34" fill="#2F6FD0">measured with a food thermometer</text>
        <text x="0" y="70" textAnchor="middle" fontFamily="Lilita One" fontSize="50" fill={INK}>then REST 3 MIN</text>
        <text x="0" y="116" textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize="26" fill="#5A4A60">USDA FSIS safe temperature chart</text>
      </HangingSign></g>}
    </g>
  </svg></AbsoluteFill>;
};

export const PipRest: React.FC<PipRestProps> = ({ beats, audio, captions, direction = REST_STORYBOARD }) => <AbsoluteFill><style>{FONTS}</style>{audio && <Audio src={staticFile(audio)}/>}
  {beats.map((b) => <Sequence key={b.id} from={b.from} durationInFrames={b.frames}><PipRestScene beat={b} board={direction}/></Sequence>)}
  <SynthVoiceNote beats={beats}/>
  <KineticCaptions cues={captions} emphasis={['usda', 'three', 'calm', 'fights', 'hands', 'ding', 'rest', 'forty-five']}/>
</AbsoluteFill>;
