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

/** "Half an egg", second edition: cuts are motivated by the gag. Every beat changes setup at least once. */
export const HALF_EGG_STORYBOARD: Storyboard = {
  hook: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Slap: the recipe note lands and a cleaver thunks into the board beside Pip (motion on frame 0).', shot: { shot: 'action', focus: [630, 850], screenY: 770 } },
    { id: 'b', from: 46, kind: 'world', purpose: 'Reaction: Pip points at himself. "Pip is an egg."', shot: { shot: 'reaction', focus: [500, 800], screenY: 770 } },
  ],
  panic: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Two candidate cuts, top then bottom, with the cleaver stalking.', shot: { shot: 'action', focus: [520, 850], screenY: 770 } },
    { id: 'b', from: 62, kind: 'world', purpose: 'Reaction: arms crossed, NEITHER, the cleaver sulks away.', shot: { shot: 'reaction', focus: [450, 810], screenY: 770 } },
  ],
  idea: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Idea: a plain egg drops onto the board; Pip points.', shot: { shot: 'action', focus: [600, 860], screenY: 770 } },
    { id: 'b', from: 52, kind: 'world', purpose: 'Workbench: tap, tap, crack over the bowl.', shot: { shot: 'workbench', focus: [640, 910], screenY: 790 } },
  ],
  mix: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Whisking at speed.', shot: { shot: 'action', focus: [610, 900], screenY: 780 } },
    { id: 'b', from: 62, kind: 'world', purpose: 'Macro of the bowl: yolk and white become one colour.', shot: { shot: 'detail', focus: [720, 960], screenY: 780 } },
  ],
  weigh: [
    { id: 'a', from: 0, kind: 'world', purpose: 'The bowl goes on the scale.', shot: { shot: 'workbench', focus: [640, 910], screenY: 790 } },
    { id: 'b', from: 62, kind: 'insert', purpose: 'Insert: the display reads 50 g.' },
  ],
  divide: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Pour into a cup on the scale until it reads half.', shot: { shot: 'workbench', focus: [660, 900], screenY: 790 } },
    { id: 'b', from: 84, kind: 'insert', purpose: 'Insert: the display reads 25 g.' },
  ],
  relief: [
    { id: 'a', from: 0, kind: 'world', purpose: 'The half goes into the dough; the note gets its tick.', shot: { shot: 'establishing', focus: [590, 820], screenY: 800 } },
    { id: 'b', from: 58, kind: 'world', purpose: 'Relief close-up; the cleaver apologises with a white flag.', shot: { shot: 'reaction', focus: [520, 810], screenY: 770 } },
  ],
};

/** Pilot: "Pip reads the whole recipe". Act one (midnight palette): confidence, the step-six reversal, the low point.
 * Act two (sage palette): the same recipe, read first. Every beat changes setup at least once.
 */
export const PILOT_STORYBOARD: Storyboard = {
  hook: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Pip skids in with a whisk, past the recipe card on the wall.', shot: { shot: 'establishing', focus: [560, 810], screenY: 790 } },
    { id: 'b', from: 66, kind: 'world', purpose: 'Impatience close-up: foot tap, drumming fingers.', shot: { shot: 'reaction', focus: [500, 820], screenY: 770 } },
  ],
  skip: [
    { id: 'a', from: 0, kind: 'world', purpose: 'He reads the first line, then waves the card away.', shot: { shot: 'action', focus: [660, 820], screenY: 770 } },
    { id: 'b', from: 78, kind: 'world', purpose: 'His stomach answers for him.', shot: { shot: 'reaction', focus: [500, 820], screenY: 770 } },
  ],
  go: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Ingredients fly into the bowl; the card ticks over.', shot: { shot: 'action', focus: [610, 880], screenY: 780 } },
    { id: 'b', from: 90, kind: 'world', purpose: 'Workbench: whisking at full speed.', shot: { shot: 'workbench', focus: [640, 910], screenY: 790 } },
  ],
  mess: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Flour, dough and chips everywhere; Pip does not notice.', shot: { shot: 'action', focus: [610, 880], screenY: 780 } },
    { id: 'b', from: 88, kind: 'world', purpose: 'Ta-da: the dough ball held high. Pip feels like a professional.', shot: { shot: 'reaction', focus: [560, 800], screenY: 770 } },
  ],
  turn: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Pip glances at the card; his face drops.', shot: { shot: 'reaction', focus: [600, 800], screenY: 770 } },
    { id: 'b', from: 26, kind: 'insert', purpose: 'Insert: step six, CHILL DOUGH 2 HRS, flashes red.' },
  ],
  clock: [
    { id: 'a', from: 0, kind: 'insert', purpose: 'Insert: guests in 20 minutes versus a 2 hour chill (bar comparison).' },
    { id: 'b', from: 80, kind: 'world', purpose: 'Pip does the math with his fingers; the numbers orbit his head.', shot: { shot: 'reaction', focus: [450, 810], screenY: 770 } },
  ],
  shortcut: [
    { id: 'a', from: 0, kind: 'world', purpose: 'He slides the warm dough into the oven.', shot: { shot: 'establishing', focus: [640, 840], screenY: 800 } },
    { id: 'b', from: 70, kind: 'world', purpose: 'Hoping: eyes closed, hands clasped at the oven window.', shot: { shot: 'workbench', focus: [770, 910], screenY: 790 } },
  ],
  result: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Through the oven window the dough spreads into one giant cookie.', shot: { shot: 'workbench', focus: [880, 900], screenY: 790 } },
    { id: 'b', from: 86, kind: 'world', purpose: 'Deadpan: Pip and the giant cookie. Technically, a cookie.', shot: { shot: 'reaction', focus: [610, 810], screenY: 770 } },
  ],
  reset: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Next day, daylight: Pip reads the card line by line with a pencil.', shot: { shot: 'action', focus: [680, 760], screenY: 770 } },
    { id: 'b', from: 80, kind: 'world', purpose: 'Reaction: he understands.', shot: { shot: 'reaction', focus: [540, 800], screenY: 770 } },
  ],
  plan: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Detail: the pencil circles step six and notes START FIRST.', shot: { shot: 'detail', focus: [800, 660], screenY: 800 } },
    { id: 'b', from: 62, kind: 'world', purpose: 'The dough goes in the fridge first; the clock starts.', shot: { shot: 'establishing', focus: [620, 820], screenY: 800 } },
  ],
  prep: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Ingredients hop into a numbered row.', shot: { shot: 'action', focus: [560, 900], screenY: 780 } },
    { id: 'b', from: 86, kind: 'world', purpose: 'Pip taps each with the pencil; hands on hips.', shot: { shot: 'establishing', focus: [560, 830], screenY: 800 } },
  ],
  calm: [
    { id: 'a', from: 0, kind: 'world', purpose: 'The same steps, calm and tidy.', shot: { shot: 'action', focus: [640, 890], screenY: 780 } },
    { id: 'b', from: 92, kind: 'world', purpose: 'Macro: the timer is bored.', shot: { shot: 'detail', focus: [560, 940], screenY: 790 } },
  ],
  payoff: [
    { id: 'a', from: 0, kind: 'world', purpose: 'The oven opens on round, golden cookies.', shot: { shot: 'workbench', focus: [820, 920], screenY: 790 } },
    { id: 'b', from: 74, kind: 'world', purpose: 'Doorbell: Pip lifts the tray to the guests.', shot: { shot: 'reaction', focus: [580, 800], screenY: 770 } },
  ],
  close: [
    { id: 'a', from: 0, kind: 'world', purpose: 'Establishing: the card fully checked, the lesson on a sign.', shot: { shot: 'establishing', focus: [590, 820], screenY: 800 } },
    { id: 'b', from: 96, kind: 'world', purpose: 'Macro bite: a chocolate chip is the only surprise.', shot: { shot: 'detail', focus: [570, 860], screenY: 790 } },
  ],
};
