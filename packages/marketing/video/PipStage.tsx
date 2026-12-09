import React from 'react';
import { AbsoluteFill } from 'remotion';
import { EggCharacter, type EggPose } from './characters/EggCharacter.js';
import { KitchenSet, kitchenCamera, type KitchenShot } from './sets/KitchenSet.js';
import { directKitchenShot, type KitchenDirection } from './sets/pipDirection.js';
import { ease, EASE } from './premium/motion.js';

/** Shared stage for Pip episodes: one kitchen, one camera, one acting record.
 * PipRest authored this inline; new episodes use the stage so a pose, a hand target or a camera cut is data, not markup.
 * World coordinates match the existing rig: counter contact plane y~1040, Pip origin y=860 at scale 1.05.
 */
export const PIP_S = 1.05, PIP_FOOT = 860, PIP_X = 330;
/** World point to Pip-local hand target (the rig scales its local space by PIP_S about its origin). */
export const pipLocal = (wx: number, wy: number, ax: number) => ({ x: (wx - ax) / PIP_S, y: (wy - PIP_FOOT) / PIP_S });

export interface PipAct {
  x: number; pose: EggPose; lean: number; squash: number; lift: number; look: number; lookY: number; stride: number; eyesClosed: boolean; pupil: number; braced: boolean;
  L?: { x: number; y: number }; R?: { x: number; y: number }; leftArm?: number; rightArm?: number;
}
export const pipBase = (x = PIP_X): PipAct => ({ x, pose: 'determined', lean: 0, squash: 0, lift: 0, look: 1, lookY: 0, stride: 0, eyesClosed: false, pupil: 1, braced: false });

export const PipStage: React.FC<{
  id: string; shot: KitchenDirection | KitchenShot; palette?: 'sage' | 'midnight'; frame: number; act: PipAct;
  behind?: React.ReactNode; front?: React.ReactNode; held?: React.ReactNode; hidePip?: boolean; lowerDecor?: boolean;
}> = ({ id, shot, palette = 'sage', frame, act, behind, front, held, hidePip, lowerDecor }) => {
  const s: KitchenShot = 'zoom' in shot ? shot : directKitchenShot(shot);
  return <AbsoluteFill><svg width="1080" height="1920" viewBox="0 0 1080 1920">
    <KitchenSet id={id} shot={s} palette={palette} lowerDecor={lowerDecor}/>
    <g transform={kitchenCamera(s)}>
      {behind}
      {!hidePip && <>
        <ellipse cx={act.x} cy="1060" rx="114" ry="21" fill="#183E38" opacity=".28"/>
        <g transform={`translate(${act.x} ${PIP_FOOT - act.lift}) scale(${PIP_S})`}>
          <EggCharacter id={`${id}-pip`} pose={act.pose} frame={frame} look={act.look} lookY={act.lookY} stride={act.stride} bodyLean={act.lean} braced={act.braced} squash={act.squash} pupil={act.pupil} eyesClosed={act.eyesClosed} leftArm={act.leftArm} rightArm={act.rightArm} leftHandTarget={act.L} rightHandTarget={act.R}>{held}</EggCharacter>
        </g>
      </>}
      {front}
    </g>
  </svg></AbsoluteFill>;
};

export const wob = (f: number, hz: number, amp: number) => Math.sin(f * hz) * amp;
export const tremble = (f: number, amp: number) => ({ x: Math.sin(f * 2.9) * amp, y: Math.cos(f * 3.7) * amp * 0.7 });
/** Pose index helper: choose a value by frame ranges, e.g. pick(f, [[0, 'a'], [20, 'b']]). */
export function pick<T>(f: number, steps: ReadonlyArray<readonly [number, T]>): T {
  let chosen = steps[0]![1];
  for (const [from, value] of steps) if (f >= from) chosen = value;
  return chosen;
}

/** Piecewise keyframes: kf(f, [[0, 0], [10, 30], [24, 12]]) eases between neighbouring keys and holds the ends. */
export function kf(f: number, keys: ReadonlyArray<readonly [number, number]>, curve: (t: number) => number = EASE.inOut): number {
  if (f <= keys[0]![0]) return keys[0]![1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i]!, [t0, v0] = keys[i - 1]!;
    if (f <= t1) return ease(f, [t0, t1], [v0, v1], curve);
  }
  return keys[keys.length - 1]![1];
}
