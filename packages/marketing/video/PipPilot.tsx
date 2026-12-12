import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { eggHand, Whisk } from './characters/EggCharacter.js';
import { KineticCaptions, type KineticCue } from './KineticCaptions.js';
import { FONTS } from './kit.js';
import { directKitchenShot, PILOT_STORYBOARD, segmentAt, type Storyboard } from './sets/pipDirection.js';
import { PipStage, kf, pick, pipBase, pipLocal, wob, type PipAct } from './PipStage.js';
import { Bulb, Burst } from './PipEgg.js';
import { CREAM, INK, KitchenTimer, HangingSign, Sparkle, SweatDrop, Steam } from './props/KitchenProps.js';
import { Cookie, Dough, FlourPuff, Fridge, GiantCookie, MixBowl, Oven, Pencil, PlainEgg, RecipeCard, Staple, Tray } from './props/PipProps.js';
import { EASE } from './premium/motion.js';
import type { NarrationBeat } from '../src/localNarration.js';

/** Pilot: Pip reads the whole recipe. One arc: confidence, the step-six reversal, the low point (one giant cookie),
 * the reset (next day, daylight, pencil), the calm second attempt, the payoff and a single chocolate-chip surprise.
 * Nonpromotional: no product, no call to action.
 */
export const PILOT_BEATS = ['hook', 'skip', 'go', 'mess', 'turn', 'clock', 'shortcut', 'result', 'reset', 'plan', 'prep', 'calm', 'payoff', 'close'] as const;
type PilotBeat = (typeof PILOT_BEATS)[number];
export const PILOT_VISIBLE_COPY = ['COOKIES', 'Whisk eggs', 'Add flour', 'Add sugar', 'Melt butter', 'Fold in chips', 'CHILL DOUGH 2 HRS', 'Bake 11 min', 'GRRR', 'GUESTS IN', '20 MIN', 'CHILL 2 HRS', 'GUESTS 20 MIN', '120', '20', '?', 'COOKIE*', '*technically', 'NEXT DAY', 'FIRST!', 'FLOUR', 'SUGAR', 'BUTTER', 'CHIPS', 'DING DONG', 'READ THE WHOLE', 'RECIPE FIRST', 'SURPRISE!', 'zzz', '2 HRS'];
export interface PilotProps { beats: NarrationBeat[]; frames: number; audio: string | null; captions: KineticCue[]; direction?: Storyboard }

interface Out { act: PipAct; behind?: React.ReactNode; front?: React.ReactNode; held?: React.ReactNode }
const CARD_X = 800, CARD_Y = 660, CARD_S = 0.56, BOWL_X = 740, OVEN_X = 930, FRIDGE_X = 905;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const arc = (f: number, t0: number, t1: number, x0: number, x1: number, y0: number, y1: number, peak: number) => { const p = clamp01((f - t0) / (t1 - t0)); return { x: x0 + (x1 - x0) * p, y: y0 + (y1 - y0) * p - Math.sin(p * Math.PI) * peak, p, rot: p * 540 }; };
const pad = (n: number) => String(Math.max(0, Math.floor(n))).padStart(2, '0');

/** A staple that sits on the counter, then tumbles to the bowl along an arc, then is gone. */
const Fly: React.FC<{ kind: 'flour' | 'sugar' | 'butter' | 'chips'; f: number; t0: number; t1: number; x0: number; y0?: number; x1?: number; y1?: number; peak?: number; rest?: boolean }> = ({ kind, f, t0, t1, x0, y0 = 1040, x1 = BOWL_X, y1 = 900, peak = 470, rest = true }) => {
  const a = arc(f, t0, t1, x0, x1, y0, y1, peak);
  if (f >= t1) return null;
  if (f < t0) return rest ? <Staple x={x0} y={y0} kind={kind}/> : null;
  return <g transform={`rotate(${a.rot} ${a.x} ${a.y - 60})`}><Staple x={a.x} y={a.y} kind={kind} scale={0.9}/></g>;
};
const Dust: React.FC<{ d: number }> = ({ d }) => <g opacity={d}>{[[-62, -96, 30, 17], [52, -126, 36, 20], [-22, 8, 42, 22], [72, 58, 28, 15], [-84, 82, 26, 13], [18, -44, 24, 12]].map(([x, y, rx, ry], i) => <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill="#F6F0E2" stroke="#E4D9C0" strokeWidth="3" opacity=".92"/>)}</g>;
const CardWall: React.FC<{ x?: number; y?: number; s?: number } & Partial<React.ComponentProps<typeof RecipeCard>>> = ({ x = CARD_X, y = CARD_Y, s = CARD_S, ...rest }) => <RecipeCard x={x} y={y} scale={s} {...rest}/>;

function hook(f: number): Out {
  const a = pipBase(430);
  if (f < 66) {
    a.x = kf(f, [[0, 90], [34, 440], [48, 430]], EASE.camera); a.stride = f < 36 ? f * 1.05 : 0; a.pose = 'determined'; a.pupil = 1.1;
    a.squash = f >= 34 && f < 48 ? 0.14 * Math.sin((f - 34) / 14 * Math.PI) : 0; a.lean = f < 34 ? 14 : kf(f, [[34, 14], [48, 0]]);
    a.rightArm = -100 + wob(f, 0.5, 5);
  } else {
    const u = f - 66; a.x = 500; a.pose = 'skeptical'; a.stride = u * 0.5; a.look = wob(u, 0.12, 1); a.lookY = 0.3;
    a.R = pipLocal(620, 1022 + 9 * Math.abs(Math.sin(u * 0.75)), a.x); a.L = { x: -66, y: 84 }; a.lean = wob(u, 0.2, 2);
  }
  const hand = eggHand(1, a.rightArm ?? 0);
  return {
    act: a, behind: <><CardWall/><Staple x={170} y={1040} kind="flour"/><Staple x={250} y={1040} kind="sugar"/><MixBowl x={BOWL_X} y={1040} scale={0.8} level={0.25} mix={0.6} uid="h-bowl"/></>,
    held: f < 66 ? <Whisk x={hand.x} y={hand.y} angle={12} scale={0.55}/> : null,
    front: f < 66 && f > 30 && f < 44 ? <g opacity=".7" stroke="#FFF" strokeWidth="8" strokeLinecap="round">{[0, 1, 2].map((i) => <path key={i} d={`M${a.x - 230 - i * 24} ${930 + i * 50}h${100 + i * 30}`}/>)}</g> : null,
  };
}

function skip(f: number): Out {
  const a = pipBase(430);
  if (f < 78) {
    a.x = kf(f, [[0, 430], [20, 600], [62, 600], [78, 520]], EASE.inOut); a.stride = f < 20 || f > 62 ? f * 0.9 : 0;
    a.pose = pick(f, [[0, 'determined'], [20, 'curious'], [46, 'skeptical'], [64, 'proud']]); a.look = 1; a.lookY = f > 20 && f < 46 ? -0.7 : 0;
    if (f >= 46 && f < 64) { a.rightArm = -60 + wob(f, 0.9, 25); a.lean = -5; }
  } else {
    const u = f - 78; a.x = 480; a.pose = 'tempted'; a.L = { x: -52, y: 112 }; a.R = { x: 52, y: 112 }; a.pupil = 1.25;
    a.squash = [12, 42].some((t) => u >= t && u < t + 8) ? 0.1 : 0; a.lean = wob(u, 0.4, 2);
  }
  const growl = f >= 78 && [12, 42].some((t) => f - 78 >= t && f - 78 < t + 26);
  return { act: a, behind: <><CardWall read={f > 20 && f < 46 ? 0 : -1}/><MixBowl x={BOWL_X} y={1040} scale={0.8} level={0.25} mix={0.6} uid="s-bowl"/></>,
    front: growl ? <g transform={`translate(${a.x} 975) rotate(-6) scale(${1 + 0.1 * Math.sin(f * 1.2)})`}><text textAnchor="middle" fontFamily="Lilita One" fontSize="66" fill={CREAM} stroke={INK} strokeWidth="10" paintOrder="stroke" letterSpacing="3">GRRR</text></g> : null };
}

function go(f: number): Out {
  const a = pipBase(430);
  a.pose = 'whisking'; a.leftArm = 16; a.rightArm = -30 + Math.sin(f * 0.55) * 13; a.lean = wob(f, 0.55, 3.5) + (f > 90 ? 5 : 0); a.squash = 0.04 * Math.sin(f * 1.1); a.pose = f > 150 ? 'gleeful' : 'whisking'; a.stride = 0;
  const hand = eggHand(1, a.rightArm);
  const batter = f >= 34 ? 1 : 0;
  const puff = (t1: number) => f >= t1 && f < t1 + 18 ? <FlourPuff x={BOWL_X} y={900} t={(f - t1) / 18} scale={1.1}/> : null;
  const checked = f < 10 ? 0 : f < 36 ? 1 : f < 76 ? 2 : f < 116 ? 3 : 4;
  return {
    act: a, held: <Whisk x={hand.x} y={hand.y} angle={-225 + Math.sin(f * 0.55) * 9} scale={0.6}/>,
    behind: <><CardWall checked={checked}/><MixBowl x={BOWL_X} y={1040} scale={0.8} level={kf(f, [[0, 0.26], [34, 0.34], [74, 0.42], [114, 0.5]])} mix={0.6} batter={batter} uid="g-bowl" frame={f}/></>,
    front: <>
      <Fly kind="flour" f={f} t0={14} t1={34} x0={200}/><Fly kind="sugar" f={f} t0={54} t1={74} x0={260}/><Fly kind="butter" f={f} t0={94} t1={114} x0={320}/>
      {puff(34)}{puff(74)}{puff(114)}
      {f >= 74 && f < 90 && <Sparkle x={BOWL_X - 40} y={850} s={1.1} t={(f - 74) / 16}/>}
      {f > 40 && <g opacity=".55" stroke="#FFF" strokeWidth="7" strokeLinecap="round">{[0, 1, 2].map((i) => <path key={i} d={`M${240 + ((f * 9 + i * 70) % 160)} ${770 + i * 80}h${70 + i * 18}`}/>)}</g>}
    </>,
  };
}

function mess(f: number): Out {
  const a = pipBase(430);
  const dust = kf(f, [[0, 0.25], [86, 0.95]]);
  const shake = wob(f, 2.4, f < 88 ? 3 : 0);
  if (f < 88) {
    a.pose = 'whisking'; a.leftArm = 16; a.rightArm = -30 + Math.sin(f * 0.8) * 15; a.lean = wob(f, 0.8, 5); a.squash = 0.05 * Math.sin(f * 1.5);
  } else {
    const u = f - 88; a.x = 560; a.pose = u < 20 ? 'proud' : 'gleeful'; a.lean = wob(u, 0.2, 3); a.L = { x: -72, y: 66 };
    a.R = { x: kf(u, [[0, 70], [14, 84]], EASE.settle), y: kf(u, [[0, 40], [14, -200]], EASE.settle) }; a.squash = u > 14 ? 0.04 * Math.sin(u * 0.5) : 0;
  }
  const hand = eggHand(1, a.rightArm ?? 0);
  const blobs = [0, 1, 2, 3, 4].map((i) => { const p = ((f * 0.8 + i * 11) % 36) / 36; return <ellipse key={i} cx={BOWL_X + (i - 2) * 64 * p} cy={900 - Math.sin(p * Math.PI) * (200 + i * 28)} rx="16" ry="12" fill="#E3C28F" stroke={INK} strokeWidth="3" opacity={f < 88 ? 1 : 0}/>; });
  const puffs = [[700, 900], [800, 860], [660, 820], [560, 900], [760, 780], [480, 860]].map(([x, y], i) => <FlourPuff key={i} x={x!} y={y!} t={((f * 0.7 + i * 9) % 30) / 30} scale={1.2}/>);
  return {
    act: a, held: <><Dust d={dust}/>{f < 88 && <Whisk x={hand.x} y={hand.y} angle={-225 + Math.sin(f * 0.8) * 9} scale={0.6}/>}</>,
    behind: <><CardWall checked={f < 20 ? 4 : 5}/><ellipse cx="540" cy="560" rx={kf(f, [[30, 0], [40, 44]], EASE.settle)} ry={kf(f, [[30, 0], [40, 32]], EASE.settle)} fill="#E3C28F" stroke={INK} strokeWidth="5"/><MixBowl x={BOWL_X + shake} y={1040} scale={0.8} level={f < 88 ? 0.5 : 0.3} batter={1} chips={f > 26} uid="m-bowl"/></>,
    front: <>
      <Fly kind="chips" f={f} t0={6} t1={26} x0={300} rest={false}/>
      {puffs}{blobs}
      {f >= 88 && <Dough x={a.x + (a.R?.x ?? 0) * 1.05} y={860 + (a.R?.y ?? 0) * 1.05 + 34} r={50}/>}
      {f >= 104 && [0, 1, 2].map((i) => <Sparkle key={i} x={[430, 690, 560][i]!} y={[640, 700, 590][i]!} s={1.3} t={((f - 104 + i * 8) % 30) / 30}/>)}
    </>,
  };
}

function turn(f: number): Out {
  const a = pipBase(560);
  a.pose = pick(f, [[0, 'proud'], [12, 'curious'], [18, 'alarmed']]); a.lean = f < 12 ? wob(f, 0.3, 3) : kf(f, [[12, 0], [22, -8]]); a.look = 1; a.lookY = f >= 12 ? -0.8 : 0; a.pupil = f > 18 ? 0.7 : 1;
  a.L = f > 18 ? { x: -60, y: -20 } : { x: -70, y: 60 };
  const flash = kf(f, [[10, 0], [16, 1]]);
  return { act: a, behind: <><CardWall checked={5} flash={flash > 0.01 ? 0.6 + 0.4 * Math.sin(f * 0.8) : 0}/><MixBowl x={BOWL_X} y={1040} scale={0.8} level={0.3} batter={1} chips uid="t-bowl"/></>,
    front: f > 14 ? <g transform={`translate(${a.x + 30} 620) scale(${kf(f, [[14, 0], [20, 1.3], [24, 1]], EASE.settle)})`}><text textAnchor="middle" fontFamily="Lilita One" fontSize="130" fill="#FF5A6E" stroke={INK} strokeWidth="14" paintOrder="stroke">!</text></g> : null };
}

function clock(f: number): Out {
  const a = pipBase(450); const u = f - 80;
  a.pose = u < 78 ? 'strained' : 'exhausted'; a.look = wob(u, 0.35, 1); a.lookY = wob(u, 0.5, 0.6);
  const tap = Math.floor(u / 10) % 2;
  a.L = { x: -112, y: tap ? -52 : -78 }; a.R = { x: 112, y: tap ? -78 : -52 };
  a.lean = u < 78 ? wob(u, 0.3, 3) : kf(u, [[78, 0], [100, -9]]); a.squash = u > 80 ? kf(u, [[80, 0], [100, 0.1]]) : 0;
  const ang = u * 0.09;
  const nums = ['120', '20', '?'];
  return { act: a, behind: <><CardWall checked={5} flash={0.8}/></>, held: u > 20 ? <><SweatDrop x={-92} y={-120} t={(u % 40) / 40} size={0.9}/><SweatDrop x={98} y={-90} t={((u + 18) % 46) / 46} size={0.8}/></> : null,
    front: <>{nums.map((n, i) => { const th = ang + i * 2.09, fall = u > 80 ? kf(u, [[80, 0], [104, 220]], EASE.exit) : 0; return <text key={n} x={a.x + Math.cos(th) * 170} y={640 + Math.sin(th) * 64 + fall} textAnchor="middle" fontFamily="Lilita One" fontSize={n === '?' ? 84 : 66} fill={n === '?' ? '#FFD76A' : CREAM} stroke={INK} strokeWidth="10" paintOrder="stroke" opacity={u > 6 ? 1 : 0}>{n}</text>; })}</> };
}

function shortcut(f: number): Out {
  const a = pipBase(430);
  const open = f < 20 ? 0 : f < 28 ? (f - 20) / 8 : f < 56 ? 1 : f < 64 ? 1 - (f - 56) / 8 : 0;
  const glow = f >= 62 ? clamp01((f - 62) / 8) : 0;
  const balls = <>{[-60, 0, 60].map((bx) => <Dough key={bx} x={bx} y={-52} r={26}/>)}</>;
  if (f < 70) {
    a.x = kf(f, [[0, 430], [26, 700], [60, 700], [70, 660]], EASE.inOut); a.stride = f < 26 ? f * 0.9 : 0; a.pose = f < 56 ? 'determined' : 'zen'; a.look = 1; a.lean = f < 26 ? 8 : 0;
    const tx = kf(f, [[0, a.x + 118], [26, 790], [44, 880], [54, 912]], EASE.inOut);
    if (f < 56) a.R = pipLocal(tx - 70, 950, a.x);
    return { act: a, behind: <><CardWall checked={5} flash={0.5}/><Oven x={OVEN_X} y={1040} open={open} glow={glow}>{f >= 56 && balls}</Oven></>,
      front: f < 56 ? <Tray x={tx} y={966} w={230}><Dough x={-60} y={-12} r={24}/><Dough x={0} y={-12} r={24}/><Dough x={60} y={-12} r={24}/></Tray> : null };
  }
  const u = f - 70; a.x = 640; a.pose = 'zen'; a.eyesClosed = true; a.L = { x: 26, y: 122 }; a.R = { x: -26, y: 122 }; a.lean = wob(u, 0.15, 2.5); a.squash = 0.03 * Math.sin(u * 0.3);
  return { act: a, behind: <><Oven x={OVEN_X} y={1040} open={0} glow={1}>{balls}</Oven></>, held: <SweatDrop x={92} y={-110} t={(u % 36) / 36} size={0.9}/>,
    front: <>{[0, 1, 2].map((i) => <Sparkle key={i} x={[820, 930, 1020][i]!} y={[760, 700, 770][i]!} s={1.1} t={((u + i * 14) % 44) / 44}/>)}</> };
}

function result(f: number): Out {
  const a = pipBase(f < 86 ? 640 : 560);
  if (f < 86) {
    const t = clamp01(f / 66), open = f < 74 ? 0 : clamp01((f - 74) / 8);
    a.pose = f < 40 ? 'curious' : f < 70 ? 'alarmed' : 'exhausted'; a.look = 1; a.lean = 4; a.pupil = f > 40 ? 0.8 : 1;
    const r = 28 + t * 74;
    return { act: a, behind: <Oven x={OVEN_X} y={1040} open={open} glow={1}>{[-62, 0, 62].map((bx) => <ellipse key={bx} cx={bx} cy={-60} rx={r} ry={r * 0.52} fill="#D89A4F" stroke={INK} strokeWidth="4"/>)}</Oven>,
      front: f >= 68 && f < 80 ? <Burst x={OVEN_X} y={800} t={(f - 68) / 12} r={90}/> : null };
  }
  const u = f - 86;
  a.pose = 'exhausted'; a.look = 0; a.lean = wob(u, 0.1, 1.5); a.squash = 0.03 * Math.sin(u * 0.2);
  const sign = kf(u, [[16, -420], [34, 0]], EASE.settle);
  return { act: a, front: <><g transform="translate(700 1040) scale(.66)"><Tray x={0} y={0} w={800}/><GiantCookie x={0} y={0} t={1}/></g>
    <g transform={`translate(0 ${sign})`}><HangingSign x={760} y={540} w={340} h={180} angle={Math.sin(u * 0.2) * 3 * (1 - clamp01((u - 34) / 40))}><text x="0" y="14" textAnchor="middle" fontFamily="Lilita One" fontSize="76" fill={INK}>COOKIE*</text><text x="0" y="58" textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize="28" fill="#5A4A60">*technically</text></HangingSign></g></> };
}

const CARD2 = { x: 800, y: 680, s: 0.7 };
const lineY = (r: number) => CARD2.y + (-148 + r * 74 - 12) * CARD2.s;
function reset(f: number): Out {
  const a = pipBase(500);
  if (f < 80) {
    const rp = kf(f, [[8, 0], [70, 6.95]], EASE.camera);
    const tip = { x: CARD2.x - 120 * CARD2.s + 40, y: lineY(rp) };
    a.pose = 'thinking'; a.look = 1; a.lookY = -0.3; a.lean = 3; a.R = pipLocal(tip.x + 34, tip.y - 49, a.x); a.L = { x: -64, y: 84 };
    return { act: a, behind: <CardWall x={CARD2.x} y={CARD2.y} s={CARD2.s} read={f < 8 ? -1 : rp} checked={0}/>, front: <Pencil x={tip.x} y={tip.y} angle={35} scale={0.9}/> };
  }
  const u = f - 80; a.x = 500; a.pose = u < 20 ? 'curious' : 'determined'; a.lean = wob(u, 0.18, 3); a.look = 1; a.R = { x: 74, y: 60 }; a.squash = u === 24 ? 0.08 : 0;
  return { act: a, behind: <CardWall x={CARD2.x} y={CARD2.y} s={CARD2.s} checked={0}/>, front: <>{<Pencil x={a.x + 74 * 1.05} y={860 + 60 * 1.05} angle={-10} scale={0.9}/>}<Bulb x={a.x + 10} y={600} s={kf(u, [[20, 0], [28, 1.2], [36, 1]], EASE.settle) * (u > 60 ? kf(u, [[60, 1], [70, 0]]) : 1)} f={f}/></> };
}

function plan(f: number): Out {
  if (f < 62) {
    const a = pipBase(-400); // off stage; the detail shot shows only the card and pencil
    const c = kf(f, [[8, 0], [34, 1]], EASE.pen), th = -Math.PI / 2 + c * Math.PI * 2;
    const cx = CARD2.x - 4 * CARD2.s, cy = lineY(5) + 0, rx = 212 * CARD2.s, ry = 40 * CARD2.s;
    const tip = c > 0 && c < 1 ? { x: cx + rx * Math.cos(th), y: cy + ry * Math.sin(th) } : { x: cx + rx + 20, y: cy + 70 };
    return { act: a, behind: <CardWall x={CARD2.x} y={CARD2.y} s={CARD2.s} circled={c} flash={0} checked={0}/>, front: <><Pencil x={tip.x} y={tip.y} angle={30} scale={0.9}/>
      <g transform={`translate(${CARD2.x + 200 * CARD2.s + 60} ${lineY(5) - 50}) rotate(-12) scale(${kf(f, [[36, 0], [46, 1.1], [52, 1]], EASE.settle)})`}><text textAnchor="middle" fontFamily="Lilita One" fontSize="46" fill="#2F6FD0" stroke="#FFF5DA" strokeWidth="8" paintOrder="stroke">FIRST!</text></g></> };
  }
  const u = f - 62, a = pipBase(500);
  const walk = kf(u, [[0, 500], [26, 780]], EASE.inOut), open = u < 28 ? 0 : u < 40 ? (u - 28) / 12 : u < 56 ? 1 : u < 68 ? 1 - (u - 56) / 12 : 0;
  a.x = walk; a.stride = u < 26 ? u * 0.9 : 0; a.pose = u < 56 ? 'determined' : 'proud'; a.look = 1; a.lean = u < 26 ? 8 : 0;
  const inFridge = u >= 44;
  if (!inFridge) a.R = pipLocal(a.x + 110, 900, a.x); else a.R = undefined;
  if (inFridge && u > 60) { a.leftArm = -100; a.rightArm = 100; a.pose = 'gleeful'; a.squash = 0.06 * Math.sin((u - 60) * 0.5); }
  return { act: a, behind: <><CardWall x={CARD2.x - 300} y={CARD2.y - 90} s={0.5} checked={0} circled={1}/><Fridge x={FRIDGE_X} y={1040} open={open}>{inFridge && <MixBowl x={0} y={-150} scale={0.34} level={0.45} batter={1} chips uid="p-bowl2"/>}</Fridge></>,
    front: <>{!inFridge && <MixBowl x={a.x + 110} y={a.R ? 860 + a.R.y * 1.05 + 55 : 960} scale={0.48} level={0.45} batter={1} chips uid="p-bowl"/>}
      {u >= 70 && <g transform={`translate(${FRIDGE_X} 640) scale(${kf(u, [[70, 0], [78, 1.1], [84, 1]], EASE.settle)})`}><rect x="-80" y="-40" width="160" height="64" rx="14" fill={CREAM} stroke={INK} strokeWidth="6"/><text y="10" textAnchor="middle" fontFamily="Lilita One" fontSize="42" fill="#2F6FD0">2 HRS</text></g>}
      {u >= 70 && [0, 1].map((i) => <Sparkle key={i} x={[840, 970][i]!} y={[600, 580][i]!} s={1.2} t={((u - 70 + i * 9) % 30) / 30}/>)}</> };
}

const ROW = [{ kind: 'flour', x: 400 }, { kind: 'sugar', x: 520 }, { kind: 'butter', x: 640 }, { kind: 'chips', x: 760 }] as const;
function prep(f: number): Out {
  const a = pipBase(f < 86 ? 270 : 300);
  a.pose = f < 86 ? 'presenting' : 'proud'; a.look = 1; a.lean = f < 86 ? wob(f, 0.25, 3) : wob(f, 0.4, 4); a.squash = 0.03 * Math.sin(f * 0.4);
  if (f >= 86) { a.L = { x: -76, y: 66 }; a.R = { x: 76, y: 66 }; }
  const items = ROW.map((it, i) => {
    const t0 = 8 + i * 14, y = f < t0 ? -300 : kf(f, [[t0, 420], [t0 + 9, 1040], [t0 + 13, 1026], [t0 + 17, 1040]], EASE.exit);
    const badge = clamp01((f - t0 - 12) / 6), tick = clamp01((f - (96 + i * 14)) / 8);
    return <g key={it.kind}><Staple x={it.x} y={y} kind={it.kind}/>
      {badge > 0 && <g transform={`translate(${it.x} 836) scale(${badge})`}><circle r="26" fill="#FFD76A" stroke={INK} strokeWidth="5"/><text y="12" textAnchor="middle" fontFamily="Lilita One" fontSize="34" fill={INK}>{i + 1}</text></g>}
      {tick > 0 && <g transform={`translate(${it.x + 50} 1000)`}><circle r="22" fill="#9BF2C3" stroke={INK} strokeWidth="4" transform={`scale(${tick})`}/><path d="M-10 0L-3 8L11-8" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round" opacity={tick}/></g>}</g>;
  });
  return { act: a, front: <>{items}{f >= 20 && f < 86 && [0, 1].map((i) => <Sparkle key={i} x={[820, 480][i]!} y={[700, 680][i]!} s={1.1} t={((f + i * 15) % 44) / 44}/>)}</>, behind: <CardWall checked={0} circled={1}/> };
}

function calm(f: number): Out {
  const a = pipBase(400), BX = 700;
  if (f >= 92) return { act: a, behind: <BoredTimer f={f - 92}/> };
  const sp = 0.2;
  a.pose = 'zen'; a.leftArm = 12; a.rightArm = -30 + Math.sin(f * sp) * 8; a.lean = wob(f, sp, 1.5); a.look = 1; a.squash = 0.015 * Math.sin(f * 0.3);
  const hand = eggHand(1, a.rightArm);
  const checked = f < 10 ? 4 : f < 34 ? 5 : f < 64 ? 6 : 7;
  const arcs = [['flour', 6, 32, 200], ['sugar', 36, 62, 260], ['butter', 66, 92, 320]] as const;
  return { act: a, held: <Whisk x={hand.x} y={hand.y} angle={-225 + Math.sin(f * sp) * 6} scale={0.6}/>,
    behind: <><CardWall checked={checked} circled={1}/><MixBowl x={BX} y={1040} scale={0.8} level={kf(f, [[0, 0.3], [90, 0.5]])} batter={1} chips={f > 60} uid="c-bowl"/>
      <g transform="translate(905 1040) scale(.75)"><KitchenTimer x={0} y={0} text="1:58" frame={f} fill={0.7}/></g></>,
    front: <>{arcs.map(([k, t0, t1, x0]) => <Fly key={k} kind={k} f={f} t0={t0} t1={t1} x0={x0} x1={BX} y1={910} peak={150} rest={false}/>)}
      <g opacity=".6">{[0, 1, 2].map((i) => { const p = ((f * 0.5 + i * 20) % 60) / 60; return <text key={i} x={930 + i * 22 + p * 10} y={780 - p * 120} fontFamily="Lilita One" fontSize={34 + i * 6} fill={CREAM} stroke={INK} strokeWidth="5" paintOrder="stroke" opacity={1 - p}>z</text>; })}</g></> };
}

const BoredTimer: React.FC<{ f: number }> = ({ f }) => {
  const yawn = clamp01(kf(f, [[8, 0], [30, 1], [60, 1], [80, 0]]));
  const lid = 0.45 + 0.3 * Math.sin(f * 0.1);
  return <g transform="translate(560 1040) scale(2.4)">
    <KitchenTimer x={0} y={0} text="" frame={f} fill={0.7}/>
    {[-30, 30].map((ex) => <g key={ex}><ellipse cx={ex} cy={-92} rx="19" ry="21" fill="#FFFDF6" stroke={INK} strokeWidth="3"/><ellipse cx={ex + 3} cy={-86} rx="7" ry="8" fill={INK}/><rect x={ex - 21} y={-114} width="42" height={42 * lid} rx="4" fill="#27363A"/><path d={`M${ex - 21} ${-114 + 42 * lid}h42`} stroke={INK} strokeWidth="3"/></g>)}
    <ellipse cx="0" cy="-38" rx={9 + 8 * yawn} ry={3 + 10 * yawn} fill="#27363A" stroke={INK} strokeWidth="3"/>
    {[0, 1, 2].map((i) => { const p = ((f * 0.6 + i * 24) % 72) / 72; return <text key={i} x={70 + i * 14 + p * 16} y={-135 - p * 40} fontFamily="Lilita One" fontSize={22 + i * 6} fill={CREAM} stroke={INK} strokeWidth="3" paintOrder="stroke" opacity={1 - p}>z</text>; })}
  </g>;
};

function payoff(f: number): Out {
  const a = pipBase(620);
  const open = f < 8 ? 0 : clamp01((f - 8) / 8);
  const row = (y: number, w = 40) => [-120, -40, 40, 120].map((cx) => <Cookie key={`${y}${cx}`} x={cx} y={y} r={w} gold={1}/>);
  const trayCookies = <>{row(-6)}</>;
  if (f < 74) {
    a.pose = 'proud'; a.look = 1; a.squash = f > 16 && f < 24 ? 0.07 : 0; a.lean = wob(f, 0.3, 3);
    const tx = kf(f, [[16, 930], [40, 770]], EASE.settle);
    return { act: a, behind: <Oven x={OVEN_X} y={1040} open={open} glow={f < 20 ? 1 : 0.6}>{f < 20 && [-60, 0, 60].map((bx) => <ellipse key={bx} cx={bx} cy={-60} rx="34" ry="18" fill="#D89A4F" stroke={INK} strokeWidth="4"/>)}</Oven>,
      front: <>{f >= 16 && <Tray x={tx} y={1020} w={370}>{trayCookies}</Tray>}{f >= 16 && <Steam x={tx} y={900} frame={f} count={3} opacity={0.8}/>}{f >= 8 && f < 20 && <Burst x={OVEN_X} y={800} t={(f - 8) / 12} r={80}/>}</> };
  }
  const u = f - 74; a.x = 500; a.pose = u < 24 ? 'proud' : 'gleeful'; a.look = 0; a.L = { x: -118, y: 98 }; a.R = { x: 118, y: 98 }; a.squash = 0.04 * Math.sin(u * 0.3);
  const bell = kf(u, [[6, 0], [14, 1.15], [20, 1]], EASE.settle);
  return { act: a, front: <><Tray x={a.x} y={988} w={400}><g>{row(-6)}</g></Tray><Steam x={a.x} y={880} frame={f} count={3} opacity={0.7}/>
    <g transform={`translate(560 600) rotate(${wob(u, 0.5, 3)}) scale(${bell})`}><text textAnchor="middle" fontFamily="Lilita One" fontSize="72" fill="#FFD76A" stroke={INK} strokeWidth="12" paintOrder="stroke">DING DONG</text></g>
    {[0, 1, 2].map((i) => <Sparkle key={i} x={[360, 650, 520][i]!} y={[640, 700, 590][i]!} s={1.3} t={((u + i * 9) % 32) / 32}/>)}</> };
}

function close(f: number): Out {
  const a = pipBase(f < 96 ? 640 : 500);
  if (f < 96) {
    a.pose = 'proud'; a.look = 1; a.lean = wob(f, 0.15, 2.5); a.squash = 0.04 * Math.max(0, Math.sin(f * 0.17)); a.R = { x: 140, y: 30 };
    const drop = kf(f, [[8, -420], [26, 0]], EASE.settle);
    return { act: a, behind: <><CardWall checked={7} circled={1}/></>,
      front: <><Cookie x={a.x + 140 * 1.05} y={860 + 30 * 1.05 + 70} r={42}/><g transform={`translate(0 ${drop})`}><HangingSign x={460} y={520} w={520} h={230} angle={Math.sin(f * 0.1) * 2 * (1 - clamp01((f - 26) / 50))}>
        <text x="0" y="-12" textAnchor="middle" fontFamily="Lilita One" fontSize="64" fill="#C1432E">READ THE WHOLE</text><text x="0" y="58" textAnchor="middle" fontFamily="Lilita One" fontSize="80" fill={INK}>RECIPE FIRST</text></HangingSign></g></> };
  }
  const u = f - 96, lift = kf(u, [[0, 0], [26, 1]], EASE.inOut), bite = u >= 34;
  a.pose = u < 30 ? 'tempted' : bite ? 'gleeful' : 'tempted'; a.eyesClosed = u > 28 && u < 40; a.look = 1;
  a.R = { x: 86 - 40 * lift, y: 43 + 26 * lift }; a.squash = u >= 34 && u < 44 ? 0.1 * Math.sin((u - 34) / 10 * Math.PI) : 0; a.lean = u > 44 ? wob(u, 0.3, 3) : 0;
  const cx = a.x + a.R.x * 1.05, cy = 860 + a.R.y * 1.05;
  const chips = [0, 1, 2, 3, 4, 5].map((i) => { const p = clamp01((u - 36) / 26), ang = -2.7 + i * 0.52; return p > 0 ? <ellipse key={i} cx={cx + Math.cos(ang) * 150 * p} cy={cy - 20 + Math.sin(ang) * 120 * p + 150 * p * p} rx="13" ry="8" fill="#4A2A1E" stroke="#2E1812" strokeWidth="2" transform={`rotate(${p * 400} ${cx} ${cy})`} opacity={1 - p * 0.25}/> : null; });
  return { act: a, behind: <CardWall checked={7} circled={1}/>, front: <><Cookie x={cx} y={cy + 60} r={64}/>{chips}
    {u >= 40 && <g transform={`translate(${cx - 10} ${cy - 215}) rotate(-6) scale(${kf(u, [[40, 0], [48, 1.15], [56, 1]], EASE.settle)})`}><text textAnchor="middle" fontFamily="Lilita One" fontSize="62" fill="#FFD76A" stroke={INK} strokeWidth="10" paintOrder="stroke">SURPRISE!</text></g>}
    {u >= 38 && [0, 1, 2, 3].map((i) => <Sparkle key={i} x={[cx - 90, cx + 120, cx + 30, cx - 20][i]!} y={[cy - 80, cy - 60, cy - 150, cy + 20][i]!} s={1.2} t={((u - 38 + i * 6) % 30) / 30}/>)}</> };
}

const SCENES: Record<PilotBeat, (f: number) => Out> = { hook, skip, go, mess, turn, clock, shortcut, result, reset, plan, prep, calm, payoff, close };
const DAY2: PilotBeat[] = ['reset', 'plan', 'prep', 'calm', 'payoff', 'close'];

const InsertDark: React.FC<{ children: React.ReactNode }> = ({ children }) => <AbsoluteFill><svg width="1080" height="1920" viewBox="0 0 1080 1920"><rect width="1080" height="1920" fill="#1B2A31"/><circle cx="540" cy="760" r="520" fill="#2B4650" opacity=".7"/>{children}</svg></AbsoluteFill>;
const Insert: React.FC<{ beat: PilotBeat; f: number }> = ({ beat, f }) => {
  if (beat === 'turn') {
    const t = f - 26, rev = kf(t, [[6, 0], [20, 1]], EASE.settle), trem = t > 24 ? wob(t, 2.1, 4) : 0;
    return <InsertDark>
      <g transform={`translate(${540 + trem} 740)`}><RecipeCard x={0} y={0} scale={1.8} checked={5} reveal6={rev} flash={t > 8 ? 0.5 + 0.5 * Math.sin(t * 0.5) : 0}/></g>
      {t > 22 && <g transform={`translate(190 1138) scale(${kf(t, [[22, 0], [30, 1.3], [36, 1]], EASE.settle)})`}><circle r="42" fill="#E2573F" stroke={INK} strokeWidth="6"/><text y="24" textAnchor="middle" fontFamily="Lilita One" fontSize="76" fill={CREAM}>!</text></g>}
    </InsertDark>;
  }
  const t = f, mins = 19 - Math.floor(t / 20), secs = 59 - Math.floor((t * 3) % 60);
  const red = kf(t, [[34, 0], [58, 640]], EASE.settle), grn = kf(t, [[44, 0], [58, 107]], EASE.settle);
  return <InsertDark>
    <text x="540" y="400" textAnchor="middle" fontFamily="Lilita One" fontSize="84" fill={CREAM} letterSpacing="3">GUESTS IN</text>
    <g transform={`translate(${wob(t, 2.3, t > 56 ? 5 : 0)} 0)`}><KitchenTimer x={540} y={900} scale={3.2} text={`${mins}:${pad(secs)}`} frame={t} fill={0.4}/></g>
    <g opacity={clamp01((t - 30) / 6)}><rect x="220" y="1030" width={red} height="64" rx="14" fill="#E2573F" stroke={INK} strokeWidth="5"/><text x="240" y="1076" fontFamily="Lilita One" fontSize="42" fill={CREAM} opacity={red > 300 ? 1 : 0}>CHILL 2 HRS</text>
      <rect x="220" y="1124" width={grn} height="64" rx="14" fill="#9BF2C3" stroke={INK} strokeWidth="5"/><text x={220 + grn + 18} y="1170" fontFamily="Lilita One" fontSize="42" fill={CREAM} opacity={grn > 90 ? 1 : 0}>GUESTS 20 MIN</text></g>
  </InsertDark>;
};

const PilotScene: React.FC<{ beat: NarrationBeat; board: Storyboard }> = ({ beat, board }) => {
  const f = useCurrentFrame();
  const seg = segmentAt(board, beat.id, f, beat.frames);
  const id = beat.id as PilotBeat;
  if (seg.kind === 'insert') return <Insert beat={id} f={f}/>;
  const out = SCENES[id](f);
  const day2 = DAY2.includes(id);
  return <>
    <PipStage id={`pilot-${id}`} shot={directKitchenShot(seg.shot!)} palette={day2 ? 'sage' : 'midnight'} frame={f} act={out.act} behind={out.behind} front={out.front} held={out.held} hidePip={(id === 'plan' && f < 62) || (id === 'calm' && f >= 92)}/>
    {id === 'reset' && f < 60 && <AbsoluteFill><div style={{ position: 'absolute', top: 250, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: kf(f, [[0, 0], [8, 1], [46, 1], [60, 0]]) }}><div style={{ padding: '8px 30px 12px', background: '#FFD76A', color: '#12141C', fontFamily: 'Lilita One', fontSize: 44, letterSpacing: 4, borderRadius: 30 }}>NEXT DAY</div></div></AbsoluteFill>}
  </>;
};

export const PipPilot: React.FC<PilotProps> = ({ beats, audio, captions, direction = PILOT_STORYBOARD }) => <AbsoluteFill><style>{FONTS}</style>{audio && <Audio src={staticFile(audio)}/>}
  {beats.map((b) => <Sequence key={b.id} from={b.from} durationInFrames={b.frames}><PilotScene beat={b} board={direction}/></Sequence>)}
  <KineticCaptions cues={captions} emphasis={['recipe', 'whole', 'first', 'step', 'six', 'chocolate', 'surprise']}/>
</AbsoluteFill>;
void PlainEgg;
