/** "Who builds the onion's tears?" re-cut (onion-missing-step v2): 36 s, no voice. Timeline, captions and the pure geometry the picture uses.
 * The reveal (the second enzyme) is on screen before 12 s; every body line is 56 px or more; a real onion is the cover.
 */
import { type Cap, wrapLines } from './pilotText.js';
import type { Rect } from '../choreo/clearZone.js';

export const OC_FPS = 30;
export const OC_SECONDS = 36;
export const OC_FRAMES = OC_FPS * OC_SECONDS;
export const OC_PAL = { ink: '#0C1829', navy: '#14284A', saffron: '#F2B134', terracotta: '#E27C57', cream: '#F4EAD8', mute: '#9FB0C8', skin: '#D9923F' } as const;

export const OC_SCENES = [
  { id: 'hook', from: 0, to: 3.4 },
  { id: 'book', from: 3.2, to: 7.5 },
  { id: 'reveal', from: 7.3, to: 12.6 },
  { id: 'dial', from: 12.4, to: 19.6 },
  { id: 'smell', from: 19.4, to: 23.4 },
  { id: 'moved', from: 23.2, to: 31.2 },
  { id: 'end', from: 31.0, to: OC_SECONDS },
] as const;
export type OcSceneId = (typeof OC_SCENES)[number]['id'];

/** The graphic stage: no caption enters it. Headlines sit above, one support line below. */
export const OC_STAGE: Rect = { x0: 60, y0: 750, x1: 1020, y1: 1405 };
/** The second enzyme is named on screen at this second; the brief wants it inside 12 s. */
export const REVEAL_AT = 7.8;

/** Where the needle of a log gauge sits for a fold-change: 0 at 1-fold, 1 at the full 1,544-fold. A linear needle would sit near zero for any
 * ratio under a few hundred (the 2026-12-08 review: the dial stopped a third down while the text said 1,544). */
export const FULL_FOLD = 1544;
export function gaugeFraction(fold: number): number {
  const f = Math.log(Math.max(1, fold)) / Math.log(FULL_FOLD);
  return Math.min(1, Math.max(0, f));
}

/** The outline of a yellow onion bulb in local units (about 500 wide, 520 tall, origin at the middle), as an SVG path. A pointed top, a round belly, a flat root end. */
export const ONION_BULB =
  'M0 -262 C26 -210 34 -184 96 -158 C214 -112 252 40 196 128 C166 178 118 216 70 232 C30 244 -30 244 -70 232 C-118 216 -166 178 -196 128 C-252 40 -214 -112 -96 -158 C-34 -184 -26 -210 0 -262 Z';
/** Scale factors of the concentric rings drawn on the cut face, outermost first. */
export const ONION_RINGS = [0.9, 0.78, 0.66, 0.54, 0.42, 0.3, 0.19] as const;

const TX = 120, W = 840;
const top = (id: string, from: number, to: number, text: string, color: string, size = 100, extra: Partial<Cap> = {}): Cap => ({ id, from, to, text, x: TX, y: 270, w: W, size, family: 'serif', color, ...extra });
const bottom = (id: string, from: number, to: number, text: string, color: string = OC_PAL.cream, size = 56): Cap => {
  const lines = wrapLines(text, size, 'sans', W).length;
  return { id, from, to, text, x: TX, y: Math.round(1590 - lines * size * 1.2), w: W, size, family: 'sans', weight: 600, color, lh: 1.2 };
};
const { cream, saffron, terracotta } = OC_PAL;

export const OC_CAPS: Cap[] = [
  top('h1', 0, 3.2, 'Who builds the onion’s tears?', cream, 108, { pre: true, stagger: 0, lh: 1.02 }),
  bottom('h2', 0.4, 3.2, 'Cut one, and your eyes sting.'),
  top('b1', 3.4, 7.2, 'The textbook gave it one enzyme.', cream),
  bottom('b2', 3.8, 7.2, 'One step in the middle was never shown.'),
  top('r1', REVEAL_AT, 12.3, 'A second enzyme: LFS.', saffron, 112),
  bottom('r2', 8.2, 12.3, 'It finishes the job. Without it, the middle clumps.'),
  top('d1', 12.6, 15.8, '2008: switch the LFS gene off.', cream),
  bottom('d2', 13.0, 15.8, 'Researchers used RNA interference.'),
  top('d3', 16.0, 19.4, 'Up to 1,544-fold less enzyme.', saffron, 96),
  bottom('d4', 16.4, 19.4, 'Eady et al., Plant Physiology, 2008.'),
  top('s1', 19.6, 23.2, 'The pungent aroma was absent.', cream),
  bottom('s2', 20.0, 23.2, 'The authors’ first smell test of the crushed onions.'),
  top('m1', 23.4, 27.0, 'But the sulfur did not vanish.', cream),
  bottom('m2', 23.8, 27.0, 'More thiosulfinate, and more sulfur compounds downstream.'),
  top('m3', 27.2, 31.0, 'It moved.', terracotta, 150, { stagger: 0 }),
  bottom('m4', 27.6, 31.0, 'In 2008, taste tests were still awaiting approval.'),
  { id: 'src1', from: 31.4, to: OC_SECONDS, text: 'Sources', x: TX, y: 330, w: W, size: 60, family: 'serif', color: saffron, card: true },
  { id: 'src2', from: 31.6, to: OC_SECONDS, text: 'Eady et al., Plant Physiology 2008 (PMC2492635)', x: TX, y: 430, w: W, size: 46, family: 'sans', weight: 600, color: cream, card: true, lh: 1.2 },
  { id: 'src3', from: 31.8, to: OC_SECONDS, text: 'Imai et al., Nature 2002 (PMID 12384686)', x: TX, y: 580, w: W, size: 46, family: 'sans', weight: 600, color: cream, card: true, lh: 1.2 },
  { id: 'card', from: 32.4, to: OC_SECONDS, text: 'Animation with synthetic sound effects. No voice.', x: TX, y: 1060, w: W, size: 44, family: 'sans', weight: 400, color: OC_PAL.mute, card: true, lh: 1.2 },
];
