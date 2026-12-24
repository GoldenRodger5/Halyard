/** "Name the tool from its shadow" (shadow-play): rounds, the light, the camera and the captions. Pure, bundled by Remotion.
 *
 * Geometry. A tool stands upright on the counter, drawn flat in (u, z): u across, z up. A key light of elevation e and
 * ground direction phi (the way the shadow points, 90 = straight away from the camera) throws every point (u, z) to
 *   sx = x0 + u + z*cot(e)*cos(phi)        sy = y0 - z*cot(e)*sin(phi)*DEPTH
 * so the whole shadow is one affine map of the silhouette: it stretches as the light drops and rotates as it sweeps.
 * At e -> 90 the shadow collapses into the footprint, which is the reveal.
 */
import { type Key, track } from '../choreo/posePath.js';
import type { Rect } from '../choreo/clearZone.js';
import type { Cap } from './pilotText.js';

export const B_FPS = 30;
export const B_SECONDS = 33;
export const B_FRAMES = B_FPS * B_SECONDS;
export const B_PAL = { char: '#17120F', counter: '#2B221B', amber: '#FFB347', amberDeep: '#E8851C', cream: '#F6EBD9', mute: '#B9A890' } as const;
export const DEPTH = 0.62;
/** World baseline of every tool and the screen centre row at scale 1. */
export const BASE_Y = 1040;
export const CY = 820;
/** The wide shot: world scale, and the world row shown at the screen centre so the baseline lands near y 1130. */
export const VIEW = 1.35;
export const NORMAL_FY = BASE_Y - (1130 - CY) / VIEW;

const rad = (d: number) => (d * Math.PI) / 180;
export const cot = (eDeg: number): number => 1 / Math.tan(rad(Math.min(89.5, Math.max(8, eDeg))));

/** SVG matrix(a b c d e f) mapping object coordinates (u, v = -z) to the shadow on the counter. */
export function shadowMatrix(phiDeg: number, eDeg: number, x0: number, y0 = BASE_Y): [number, number, number, number, number, number] {
  const c = cot(eDeg);
  return [1, 0, -c * Math.cos(rad(phiDeg)), c * Math.sin(rad(phiDeg)) * DEPTH, x0, y0];
}
/** Where object point (u, z) lands in the world. */
export function shadowPoint(u: number, z: number, phiDeg: number, eDeg: number, x0: number, y0 = BASE_Y): { x: number; y: number } {
  const c = cot(eDeg);
  return { x: x0 + u + z * c * Math.cos(rad(phiDeg)), y: y0 - z * c * Math.sin(rad(phiDeg)) * DEPTH };
}

export interface Round {
  id: 'whisk' | 'spoon' | 'grater';
  name: string;
  x0: number; // world x of the tool
  start: number; // light starts moving
  macro: [number, number] | null; // macro window; the pull back follows it
  sweepEnd: number; // end of the guess beat: the reveal begins here
  revealEnd: number;
  /** The texture clue's centre in object coordinates, for the macro. */
  clue: { u: number; z: number } | null;
  keys: Array<[number, number, number]>; // [t, phi, e] while the light sweeps
}
export const PULLBACK = 0.9;
const k = (t: number, v: number, ease?: Key['ease']): Key => ({ t, v, ease });

export const ROUNDS: Round[] = [
  { id: 'whisk', name: 'Balloon whisk', x0: 540, start: 0, macro: null, sweepEnd: 6.0, revealEnd: 7.4, clue: null,
    keys: [[0, 70, 30], [2.4, 88, 33], [4.8, 110, 36], [6.0, 120, 37]] },
  { id: 'spoon', name: 'Slotted spoon', x0: 1620, start: 10.0, macro: [10.0, 11.0], sweepEnd: 16.4, revealEnd: 17.8, clue: { u: 0, z: 330 },
    keys: [[10.0, 122, 31], [11.9, 106, 32], [13.4, 90, 33], [15.0, 70, 35], [16.4, 62, 37]] },
  { id: 'grater', name: 'Box grater', x0: 2700, start: 20.0, macro: [20.0, 21.0], sweepEnd: 26.2, revealEnd: 27.8, clue: { u: 0, z: 190 },
    keys: [[20.0, 70, 31], [21.9, 80, 31], [23.5, 98, 33], [25.0, 112, 34], [26.2, 118, 35]] },
];
export const PAN_WINDOWS: Array<[number, number]> = [[9.3, 10.0], [19.3, 20.0]];

/** Round whose reveal has started or passed, else the active round at time t. */
export function roundAt(t: number): number {
  if (t >= PAN_WINDOWS[1]![0] + 0.35) return 2;
  if (t >= PAN_WINDOWS[0]![0] + 0.35) return 1;
  return 0;
}

/** Light direction and elevation for round i at t: drifting through its keys, then swinging overhead on the reveal. */
export function lightAt(i: number, t: number): { phi: number; e: number } {
  const r = ROUNDS[i]!;
  const ph = r.keys.map(([kt, p]) => k(kt, p, 'linear')), el = r.keys.map(([kt, , e]) => k(kt, e, 'linear'));
  // The light keeps drifting through the guess beat (keys end at sweepEnd), then lifts to the zenith.
  ph.push(k(r.revealEnd, 90, 'inOut')); el.push(k(r.revealEnd, 88, 'inOut'));
  return { phi: track(ph, t), e: track(el, t) };
}
/** 1 once the key light is overhead enough that the object is lit and the shadow is gone. */
export const litAmount = (i: number, t: number): number => {
  const r = ROUNDS[i]!;
  return track([k(r.sweepEnd, 0), k(r.sweepEnd + 0.5, 0, 'linear'), k(r.revealEnd, 1, 'inOut')], t);
};

export interface Camera { fx: number; fy: number; scale: number }
const MACRO_SCALE = 4.2;
const smooth = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x); };
/** The camera of round i alone: rounds with a macro open on the clue, hold, then pull back to the wide counter. */
function roundCamera(i: number, t: number): Camera {
  const r = ROUNDS[i]!;
  // After the reveal the camera keeps creeping in, so a held name is never a still frame.
  const creep = 1 + 0.07 * smooth((t - (r.revealEnd - 0.4)) / 5.4);
  if (!r.macro || !r.clue) return { fx: r.x0, fy: NORMAL_FY, scale: VIEW * creep };
  const { phi, e } = lightAt(i, Math.max(t, r.start));
  const target = shadowPoint(r.clue.u, r.clue.z, phi, e, r.x0);
  const s = smooth((t - r.macro[1]) / PULLBACK);
  return { fx: target.x + (r.x0 - target.x) * s, fy: target.y + (NORMAL_FY - target.y) * s, scale: MACRO_SCALE ** (1 - s) * VIEW ** s * creep };
}
/** World camera: a push-in pan between rounds (the scale blends in log space, so the zoom is even). */
export const END_PULL = 28.7;
export function cameraAt(t: number): Camera {
  const c = baseCamera(t);
  if (t <= END_PULL) return c;
  // The ask: the camera draws back and the lit tool rises, so the closing line has the lower third to itself.
  const u = smooth((t - END_PULL) / 0.9), settled = 1 + 0.035 * smooth((t - END_PULL - 0.9) / 3.2);
  const wide = { fy: BASE_Y - 140 / 1.1, scale: 1.1 * settled };
  return { fx: c.fx, fy: c.fy + (wide.fy - c.fy) * u, scale: Math.exp(Math.log(c.scale) * (1 - u) + Math.log(wide.scale) * u) };
}
function baseCamera(t: number): Camera {
  for (let j = 0; j < PAN_WINDOWS.length; j++) {
    const [a, b] = PAN_WINDOWS[j]!;
    if (t >= a && t < b) {
      const p = smooth((t - a) / (b - a)), from = roundCamera(j, a), to = roundCamera(j + 1, t);
      return { fx: from.fx + (to.fx - from.fx) * p, fy: from.fy + (to.fy - from.fy) * p, scale: Math.exp(Math.log(from.scale) * (1 - p) + Math.log(to.scale) * p) };
    }
  }
  let i = 0;
  for (let j = 0; j < PAN_WINDOWS.length; j++) if (t >= PAN_WINDOWS[j]![1]) i = j + 1;
  return roundCamera(i, t);
}

/** Obstacles for caption sweeps: the shadow stage on screen. */
export const B_STAGE: Rect = { x0: 100, y0: 540, x1: 980, y1: 1140 };
/** What the caption sweep must keep clear at time t: the closing pull-back lifts the tool, so the stage ends higher. */
export const stageAt = (t: number): Rect => (t >= END_PULL ? { x0: 100, y0: 500, x1: 980, y1: 1000 } : B_STAGE);

const TX = 126, W = 768;
const { cream, amber } = B_PAL;
export const B_CAPS: Cap[] = [
  { id: 'title', from: 0, to: 2.7, text: 'Name the tool from its shadow.', x: TX, y: 292, w: W, size: 96, family: 'serif', color: cream, pre: true, stagger: 0 },
  { id: 't1', from: 2.9, to: 9.5, text: '1 of 3', x: TX, y: 292, w: 300, size: 46, family: 'sans', weight: 600, color: amber, card: true },
  { id: 't2', from: 9.5, to: 19.5, text: '2 of 3', x: TX, y: 292, w: 300, size: 46, family: 'sans', weight: 600, color: amber, card: true },
  { id: 't3', from: 19.5, to: 33, text: '3 of 3', x: TX, y: 292, w: 300, size: 46, family: 'sans', weight: 600, color: amber, card: true },
  { id: 'n1', from: 7.0, to: 9.6, text: 'Balloon whisk', x: TX, y: 364, w: W, size: 112, family: 'serif', color: cream },
  { id: 'n2', from: 17.3, to: 19.6, text: 'Slotted spoon', x: TX, y: 364, w: W, size: 112, family: 'serif', color: cream },
  { id: 'n3', from: 27.3, to: 31.8, text: 'Box grater', x: TX, y: 364, w: W, size: 112, family: 'serif', color: cream },
  { id: 'end', from: 28.9, to: 31.8, text: 'Name the tool, then say how you knew.', x: TX, y: 1040, w: W, size: 64, family: 'serif', color: cream },
  { id: 'disc', from: 29.4, to: B_SECONDS, text: 'Animated, with synthetic sound.', x: TX, y: 1196, w: W, size: 40, family: 'sans', weight: 400, color: B_PAL.mute, card: true },
];
