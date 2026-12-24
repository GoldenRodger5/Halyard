/** "Who builds the tears?" (onion-missing-step): timeline, captions and the stage rectangle. Pure data, bundled by Remotion. */
import { type Cap, wrapLines } from './pilotText.js';
import type { Rect } from '../choreo/clearZone.js';

export const A_FPS = 30;
export const A_SECONDS = 66;
export const A_FRAMES = A_FPS * A_SECONDS;
export const A_PAL = { ink: '#0C1829', navy: '#14284A', saffron: '#F2B134', terracotta: '#E27C57', cream: '#F4EAD8', mute: '#9FB0C8' } as const;

/** Scene windows (seconds). Neighbours overlap by half a second for the dissolve. */
export const A_SCENES = [
  { id: 'rings', from: 0, to: 7.7 },
  { id: 'chain', from: 7.3, to: 19.7 },
  { id: 'tube', from: 19.3, to: 29.5 },
  { id: 'paper', from: 29.1, to: 39.4 },
  { id: 'dial', from: 39.0, to: 50.3 },
  { id: 'twist', from: 49.9, to: 60.3 },
  { id: 'close', from: 59.9, to: A_SECONDS },
] as const;
export type SceneId = (typeof A_SCENES)[number]['id'];

/** The graphic stage: no caption may enter it. */
export const A_STAGE: Rect = { x0: 100, y0: 560, x1: 980, y1: 1060 };

const TX = 126, W = 768;
const top = (id: string, from: number, to: number, text: string, color: string, size = 76, extra: Partial<Cap> = {}): Cap => ({ id, from, to, text, x: TX, y: 292, w: W, size, family: 'serif', color, ...extra });
const bottom = (id: string, from: number, to: number, text: string, color: string = A_PAL.cream, size = 46): Cap => {
  const lines = wrapLines(text, size, 'sans', W).length;
  return { id, from, to, text, x: TX, y: Math.round(1246 - lines * size * 1.2), w: W, size, family: 'sans', weight: 600, color, lh: 1.2 };
};
const { cream, saffron, terracotta } = A_PAL;

export const A_CAPS: Cap[] = [
  top('a1', 0, 4.4, 'Who builds the tears?', cream, 124, { pre: true, stagger: 0, lh: 1.04 }),
  bottom('a2', 1.0, 4.4, 'Slice an onion and your eyes sting.'),
  top('a3', 4.6, 7.5, 'The chemistry looked settled.', saffron),
  bottom('a4', 4.9, 7.5, 'One enzyme, one reaction. That was the picture.'),
  top('b1', 7.7, 11.3, 'The textbook: one enzyme does the whole job.', cream),
  bottom('b2', 11.5, 15.3, 'Alliinase meets a precursor, and tear factor comes out.'),
  top('b3', 15.5, 19.4, 'Tidy. Maybe too tidy.', saffron),
  top('c1', 19.9, 22.9, 'Hidden in the middle: an unstable acid.', cream),
  bottom('c2', 23.2, 26.2, 'Left alone, it just clumps together.'),
  top('c3', 26.4, 29.3, 'So who finishes the job?', saffron),
  top('d1', 29.7, 33.0, '2002. A House Foods team reports another enzyme.', cream),
  bottom('d2', 33.2, 36.4, 'Nature, 2002: an onion enzyme that makes the eyes water.'),
  top('d3', 36.7, 39.2, 'It is called LFS.', saffron, 96),
  bottom('d4', 36.9, 39.2, 'lachrymatory-factor synthase'),
  top('e1', 39.6, 43.2, '2008. Researchers switch the LFS gene off.', cream),
  bottom('e2', 43.4, 47.0, 'RNA interference cut LFS activity by up to 1,544-fold (Eady et al., 2008).'),
  top('e3', 47.2, 50.1, 'The pungent aroma was absent.', saffron),
  bottom('e4', 47.4, 50.1, 'The authors’ first smell test of the crushed onions.'),
  top('f1', 50.4, 53.6, 'But the sulfur did not disappear.', cream),
  bottom('f2', 53.8, 57.2, 'The paper found more thiosulfinate, and more sulfur compounds downstream.'),
  top('f3', 57.4, 60.2, 'In 2008, taste tests were still awaiting approval.', terracotta),
  top('g1', 60.5, 64.6, 'Remove one enzyme and the chemistry did not stop. It moved.', cream),
  { id: 'card', from: 62.4, to: A_SECONDS, text: 'Animated, with synthetic sound.', x: TX, y: 1128, w: W, size: 36, family: 'sans', weight: 400, color: A_PAL.mute, card: true, lh: 1.15 },
];
