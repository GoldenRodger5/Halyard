import { kitchenShot, type KitchenShot } from './KitchenSet.js';

/** Content selects a shot and its subject. The renderer owns lens/framing rules. */
export type KitchenShotKind = 'establishing' | 'action' | 'reaction' | 'workbench' | 'detail';
export interface KitchenDirection {
  shot: KitchenShotKind;
  focus: readonly [number, number];
  /** Screen-space placement is explicit to protect captions and prop contacts. */
  screenY?: number;
}
export const KITCHEN_LENSES: Record<KitchenShotKind, number> = {
  establishing: 1.18, action: 1.65, reaction: 1.7, workbench: 1.8, detail: 2.2,
};
export function directKitchenShot(direction: KitchenDirection, followY = 0): KitchenShot {
  if (!direction || !Object.hasOwn(KITCHEN_LENSES, direction.shot)) throw new Error('A known motivated kitchen shot is required.');
  return kitchenShot(KITCHEN_LENSES[direction.shot], direction.focus[0], direction.focus[1] + followY, direction.screenY ?? 760);
}

/** Storyboard data, not an episode-specific camera renderer. Eye lines stay left→right. */
export const EGG_DIRECTION: Record<string, KitchenDirection> = {
  notice: { shot: 'action', focus: [530, 800] },
  panic: { shot: 'reaction', focus: [520, 800] },
  dodge: { shot: 'action', focus: [505, 800], screenY: 750 },
  idea: { shot: 'reaction', focus: [600, 760], screenY: 700 },
  mix: { shot: 'action', focus: [550, 780] },
  divide: { shot: 'workbench', focus: [600, 770], screenY: 740 },
  relief: { shot: 'reaction', focus: [510, 800], screenY: 740 },
};
export const GARLIC_DIRECTION: Record<string, KitchenDirection> = {
  delivery: { shot: 'establishing', focus: [510, 810], screenY: 790 },
  confidence: { shot: 'reaction', focus: [440, 815], screenY: 780 },
  struggle: { shot: 'establishing', focus: [510, 810], screenY: 790 },
  reveal: { shot: 'workbench', focus: [620, 890], screenY: 780 },
  peel: { shot: 'detail', focus: [640, 950], screenY: 800 },
  payoff: { shot: 'establishing', focus: [510, 810], screenY: 790 },
};
