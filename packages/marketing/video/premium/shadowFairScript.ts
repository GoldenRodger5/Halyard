/** "Name the tool from its shadow", the harder re-cut (shadow-play v2). Pure data: rounds, the distortion of each shadow, the choices and the captions.
 *
 * The tools hang on a rail and throw a shadow on a lit wall. A shadow is the tool under ONE affine map x' = sx*x + shear*y (+ dx), y' = sy*y, so a round
 * is hard exactly as far as that map is from the identity. Round 1 is nearly the tool; rounds 2 and 3 are squashed and sheared far enough that the
 * outline alone reads as something else, with the true clue (slots, rows of holes) still in the shadow. The reveal eases the map back to the identity
 * so the shadow collapses into the lit tool: the viewer sees exactly why.
 */
import type { Rect } from '../choreo/clearZone.js';
import type { Cap } from './pilotText.js';

export const SF_FPS = 30;
export const SF_SECONDS = 38;
export const SF_FRAMES = SF_FPS * SF_SECONDS;
export const SF_PAL = { wall: '#241B15', amber: '#FFB347', amberDeep: '#E8851C', cream: '#F6EBD9', mute: '#C2B096', ink: '#0A0705' } as const;

export interface Map6 { sx: number; shear: number; dx: number; sy: number; blur: number }
export const IDENTITY: Map6 = { sx: 1, shear: 0, dx: 0, sy: 1, blur: 3 };

export interface FairRound {
  id: 'whisk' | 'spoon' | 'grater';
  level: 'Easy' | 'Medium' | 'Hard';
  from: number; to: number;
  /** Choices appear at `choices`; none on the easy round. The viewer has from `choices` (or `from`) to `revealAt` to guess. */
  choices: number | null;
  options: string[]; answer: number;
  revealAt: number; revealEnd: number;
  name: string; clue: string;
  /** The map while the viewer guesses, with a slow sway added on top. */
  guess: Map6;
}
export const FAIR_ROUNDS: FairRound[] = [
  { id: 'whisk', level: 'Easy', from: 0, to: 8.6, choices: null, options: [], answer: -1, revealAt: 5.0, revealEnd: 6.4, name: 'Balloon whisk', clue: '', guess: { sx: 0.92, shear: 0.14, dx: 190, sy: 1.0, blur: 5 } },
  { id: 'spoon', level: 'Medium', from: 8.6, to: 21.0, choices: 9.6, options: ['Ladle', 'Slotted spoon', 'Spatula'], answer: 1, revealAt: 14.8, revealEnd: 16.4, name: 'Slotted spoon', clue: 'The clue: slots in the bowl.', guess: { sx: 0.5, shear: 0.5, dx: 210, sy: 0.82, blur: 4 } },
  { id: 'grater', level: 'Hard', from: 21.0, to: 33.4, choices: 22.0, options: ['Box grater', 'Kettle', 'Pitcher'], answer: 0, revealAt: 28.6, revealEnd: 30.2, name: 'Box grater', clue: 'The clue: rows of holes.', guess: { sx: 0.45, shear: -0.46, dx: -210, sy: 0.78, blur: 4 } },
];
export const roundIndexAt = (t: number): number => (t >= FAIR_ROUNDS[2]!.from ? 2 : t >= FAIR_ROUNDS[1]!.from ? 1 : 0);

const smooth = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x); };
/** How far the reveal has run (0 = shadow, 1 = collapsed into the lit tool). */
export const revealAmount = (i: number, t: number): number => { const r = FAIR_ROUNDS[i]!; return smooth((t - r.revealAt) / (r.revealEnd - r.revealAt)); };
/** The shadow's map for round i at t: the guess map with a slow sway, then eased to the identity. */
export function mapAt(i: number, t: number): Map6 {
  const r = FAIR_ROUNDS[i]!, g = r.guess, u = revealAmount(i, t), sway = Math.sin((t - r.from) * 0.9) * (1 - u);
  const m = { sx: g.sx + 0.04 * sway, shear: g.shear + 0.05 * sway, dx: g.dx + 16 * sway, sy: g.sy, blur: g.blur };
  return { sx: m.sx + (IDENTITY.sx - m.sx) * u, shear: m.shear + (IDENTITY.shear - m.shear) * u, dx: m.dx + (IDENTITY.dx - m.dx) * u, sy: m.sy + (IDENTITY.sy - m.sy) * u, blur: m.blur + (IDENTITY.blur - m.blur) * u };
}
/** How far a map is from the identity: the difficulty of a round. */
export const distortion = (m: Map6): number => Math.abs(m.sx - 1) + Math.abs(m.shear) + Math.abs(m.sy - 1);
/** Seconds the viewer has to guess before the light lifts. */
export const guessSeconds = (r: FairRound): number => r.revealAt - (r.choices ?? r.from + 0.6);

export const SF_STAGE: Rect = { x0: 60, y0: 780, x1: 1020, y1: 1380 };
const TX = 120, W = 840;
const { cream, amber, mute } = SF_PAL;
const tally = (id: string, from: number, to: number, text: string): Cap => ({ id, from, to, text, x: TX, y: 292, w: W, size: 54, family: 'sans', weight: 600, color: amber, card: true });
export const SF_CAPS: Cap[] = [
  { id: 'title', from: 0, to: 3.2, text: 'Name the tool from its shadow.', x: TX, y: 350, w: W, size: 92, family: 'serif', color: cream, pre: true, stagger: 0, lh: 1.02 },
  tally('t1', 0, 8.6, 'Round 1 of 3 · Easy'), tally('t2', 8.6, 21.0, 'Round 2 of 3 · Medium'), tally('t3', 21.0, 33.4, 'Round 3 of 3 · Hard'),
  { id: 'n1', from: 6.6, to: 8.5, text: 'Balloon whisk', x: TX, y: 380, w: W, size: 112, family: 'serif', color: cream },
  { id: 'n2', from: 16.6, to: 20.9, text: 'Slotted spoon', x: TX, y: 380, w: W, size: 112, family: 'serif', color: cream },
  { id: 'c2', from: 17.0, to: 20.9, text: 'The clue: slots in the bowl.', x: TX, y: 1400, w: W, size: 56, family: 'sans', weight: 600, color: amber },
  { id: 'n3', from: 30.5, to: 33.3, text: 'Box grater', x: TX, y: 380, w: W, size: 112, family: 'serif', color: cream },
  { id: 'c3', from: 30.9, to: 33.3, text: 'The clue: rows of holes.', x: TX, y: 1400, w: W, size: 56, family: 'sans', weight: 600, color: amber },
  { id: 'end1', from: 33.8, to: 37.0, text: 'Which round fooled you?', x: TX, y: 360, w: W, size: 112, family: 'serif', color: cream, lh: 1.02 },
  { id: 'end2', from: 34.2, to: 37.0, text: 'Say how you knew.', x: TX, y: 660, w: W, size: 72, family: 'sans', weight: 600, color: amber },
  { id: 'disc', from: 34.6, to: SF_SECONDS, text: 'Animated, with synthetic sound. No voice.', x: TX, y: 1230, w: W, size: 44, family: 'sans', weight: 400, color: mute, card: true },
];
