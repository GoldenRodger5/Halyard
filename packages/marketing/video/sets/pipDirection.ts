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

/** A beat may cut between setups. `from` is a frame offset inside the beat; a negative value counts back from its end.
 * `world` uses the shared KitchenSet lens; `overhead` uses OverheadWorkbench; `insert` is a screen-space close-up.
 */
export type SegmentKind = 'world' | 'overhead' | 'insert';
export interface StoryboardSegment { id: string; from: number; kind: SegmentKind; purpose: string; shot?: KitchenDirection }
export type Storyboard = Record<string, readonly StoryboardSegment[]>;
export function segmentAt(board: Storyboard, beat: string, frame: number, beatFrames: number): StoryboardSegment {
  const segments = board[beat];
  if (!segments?.length) throw new Error(`Storyboard has no shot for beat ${beat}.`);
  const start = (s: StoryboardSegment) => (s.from < 0 ? beatFrames + s.from : s.from);
  let chosen = segments[0]!;
  for (const s of segments) if (frame >= start(s)) chosen = s;
  return chosen;
}
export function segmentStart(board: Storyboard, beat: string, id: string, beatFrames: number): number {
  const s = board[beat]?.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown segment ${beat}.${id}`);
  return s.from < 0 ? beatFrames + s.from : s.from;
}

/** "Three minutes": temptation versus patience. Six distinct setups; none repeats the front-on counter twice in a row. */
export const REST_STORYBOARD: Storyboard = {
  hook: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Close two-shot: Pip\'s dilated eyes against the steaming steak (the craving).', shot: { shot: 'workbench', focus: [585, 905], screenY: 770 } },
    { id: 'b', from: 46, kind: 'world', purpose: 'Establishing: kitchen, board, timer, Pip armed with knife and fork.', shot: { shot: 'establishing', focus: [560, 810], screenY: 790 } },
  ],
  rule: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Lunge: anticipation, forward commit, then the timer slides in and blocks the knife (contact).', shot: { shot: 'action', focus: [600, 850], screenY: 780 } },
    { id: 'b', from: 54, kind: 'world', purpose: 'Reaction close-up: alarm collapses into dread.', shot: { shot: 'reaction', focus: [420, 800], screenY: 780 } },
    { id: 'c', from: -40, kind: 'insert', purpose: 'Insert: the timer reads 3:00 (the rule, shown not told).' },
  ],
  calm: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Reaction: serene breathing, hands in prayer.', shot: { shot: 'reaction', focus: [420, 800], screenY: 780 } },
    { id: 'b', from: 44, kind: 'world', purpose: 'Action: the scent trail tows Pip toward the steak until the tick snaps him back.', shot: { shot: 'action', focus: [570, 850], screenY: 780 } },
  ],
  fight: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Reaction: gritted teeth, one hand seizes the other wrist.', shot: { shot: 'reaction', focus: [470, 860], screenY: 780 } },
    { id: 'b', from: 40, kind: 'overhead', purpose: 'Overhead: the two hands wrestle over the board (new perspective, readable contact).' },
  ],
  hands: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Medium: Pip sits on his hands, sweating, belly growling.', shot: { shot: 'action', focus: [500, 840], screenY: 790 } },
    { id: 'b', from: -46, kind: 'insert', purpose: 'Insert: the last seconds tick down.' },
  ],
  ding: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Wide: the timer rings, Pip detonates with relief.', shot: { shot: 'establishing', focus: [560, 810], screenY: 790 } },
    { id: 'b', from: 22, kind: 'world', purpose: 'Action: knife anticipation, contact, clean slice, release.', shot: { shot: 'action', focus: [600, 880], screenY: 780 } },
    { id: 'c', from: -34, kind: 'world', purpose: 'Reaction: bliss.', shot: { shot: 'reaction', focus: [420, 800], screenY: 780 } },
  ],
  takeaway: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Establishing payoff with the sourced rule on a sign.', shot: { shot: 'establishing', focus: [560, 810], screenY: 790 } },
  ],
};
