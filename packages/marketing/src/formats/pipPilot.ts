import { PILOT_VISIBLE_COPY, type PilotProps } from '../../video/PipPilot.js';
import { PILOT_STORYBOARD } from '../../video/sets/pipDirection.js';
import type { FoleyCue } from '../foley.js';
import { FPS, type StudioRecord } from '../studio.js';
import { makeNarratedFilm, type NarratedFilmSpec } from '../narratedFilm.js';

/** Nonpromotional pilot. One cooking idea (read the whole recipe before you start) told as one story with Pip. */
export const PILOT_SCRIPT = [
  { id: 'hook', text: 'Pip had a recipe, and no patience.', minSeconds: 4.5 },
  { id: 'skip', text: 'He did not read it. Reading is for people who are not hungry.', minSeconds: 5.0 },
  { id: 'go', text: 'Step one, whisk. Step two, flour. Step three, sugar. Pip was flying.', minSeconds: 6.0 },
  { id: 'mess', text: 'Flour on the ceiling. Egg on the floor. But the dough was coming together.', minSeconds: 5.6 },
  { id: 'turn', text: 'Then step six. Chill the dough for two hours.', minSeconds: 5.0 },
  { id: 'clock', text: 'Guests were arriving in twenty minutes. Pip did the math. The math did not help.', minSeconds: 6.2 },
  { id: 'shortcut', text: 'So he baked the warm dough, and hoped.', minSeconds: 4.5 },
  { id: 'result', text: 'The cookies spread into one giant cookie. Technically, a cookie.', minSeconds: 6.0 },
  { id: 'reset', text: 'The next day, Pip read the whole recipe first, with a pencil.', minSeconds: 5.0 },
  { id: 'plan', text: 'He circled the two hour chill, and started that part early.', minSeconds: 5.0 },
  { id: 'prep', text: 'Then he set out every ingredient, in order, before he began.', minSeconds: 5.0 },
  { id: 'calm', text: 'Whisk, flour, sugar. No surprises. Even the timer looked bored.', minSeconds: 6.0 },
  { id: 'payoff', text: 'The guests arrived to round, golden cookies.', minSeconds: 5.0 },
  { id: 'close', text: 'Read the whole recipe first. The only surprise should be chocolate chips.', minSeconds: 6.5 },
] as const;

export function pilotFoley(beats: ReadonlyArray<{ id: string; from: number; frames: number }>): FoleyCue[] {
  const at = (id: string, f: number) => (beats.find((b) => b.id === id)!.from + f) / FPS;
  const bf = (id: string) => beats.find((b) => b.id === id)!.frames;
  const c: FoleyCue[] = [];
  const every = (id: string, from: number, to: number, step: number, mk: (f: number, n: number) => FoleyCue) => { let n = 0; for (let f = from; f < to; f += step, n++) c.push(mk(f, n)); };
  const cue = (id: string, f: number, kind: FoleyCue['kind'], gain: number, seconds?: number) => c.push({ kind, at: at(id, f), gain, seconds });
  // act one
  cue('hook', 0, 'whoosh', 0.28); cue('hook', 34, 'clack', 0.3); cue('hook', 35, 'boing', 0.22); every('hook', 70, bf('hook') - 8, 9, (f, n) => ({ kind: n % 2 ? 'tock' : 'tick', at: at('hook', f), gain: 0.22 }));
  cue('skip', 18, 'boing', 0.15); cue('skip', 46, 'whoosh', 0.22); cue('skip', 66, 'plink', 0.2); cue('skip', 90, 'growl', 0.5); cue('skip', 120, 'growl', 0.5);
  [14, 54, 94].forEach((f) => cue('go', f, 'whoosh', 0.26, 0.4)); [34, 74, 114].forEach((f) => cue('go', f, 'thump', 0.32)); cue('go', 76, 'plink', 0.2); every('go', 2, 170, 11, (f) => ({ kind: 'whoosh', at: at('go', f), gain: 0.09, seconds: 0.15 })); cue('go', 150, 'boing', 0.2);
  cue('mess', 6, 'whoosh', 0.26, 0.4); cue('mess', 26, 'thump', 0.3); every('mess', 2, 86, 14, (f) => ({ kind: 'pop', at: at('mess', f), gain: 0.13 })); every('mess', 0, 86, 8, (f) => ({ kind: 'whoosh', at: at('mess', f), gain: 0.08, seconds: 0.12 })); cue('mess', 40, 'pop', 0.4); cue('mess', 41, 'thump', 0.3); cue('mess', 102, 'boing', 0.3); [108, 122, 138].forEach((f) => cue('mess', f, 'plink', 0.22));
  cue('turn', 8, 'riser', 0.12, 0.6); cue('turn', 14, 'stamp', 0.5); cue('turn', 26, 'whoosh', 0.2); cue('turn', 46, 'stamp', 0.42); cue('turn', 50, 'growl', 0.22);
  every('clock', 0, 78, 15, (f, n) => ({ kind: n % 2 ? 'tock' : 'tick', at: at('clock', f), gain: 0.3 })); cue('clock', 34, 'whoosh', 0.2); cue('clock', 58, 'stamp', 0.35); cue('clock', 88, 'gulp', 0.35); every('clock', 90, 166, 10, (f, n) => ({ kind: n % 2 ? 'tock' : 'tick', at: at('clock', f), gain: 0.14 })); cue('clock', 166, 'growl', 0.28); cue('clock', 176, 'gulp', 0.3);
  cue('shortcut', 0, 'whoosh', 0.2); cue('shortcut', 20, 'clack', 0.4); cue('shortcut', 44, 'whoosh', 0.2); cue('shortcut', 56, 'thump', 0.45); cue('shortcut', 62, 'riser', 0.12, 1.2); cue('shortcut', 78, 'plink', 0.2); cue('shortcut', 100, 'plink', 0.18);
  cue('result', 0, 'sizzle', 0.12, 2.6); cue('result', 20, 'riser', 0.1, 2.6); cue('result', 70, 'ding', 0.5); cue('result', 74, 'clack', 0.35); cue('result', 78, 'whoosh', 0.2); cue('result', 86, 'thump', 0.35); cue('result', 102, 'stamp', 0.32); cue('result', 120, 'plink', 0.2); cue('result', 146, 'gulp', 0.3);
  // act two
  cue('reset', 0, 'whoosh', 0.18); cue('reset', 2, 'plink', 0.18); every('reset', 8, 74, 9, (f) => ({ kind: 'tick', at: at('reset', f), gain: 0.16 })); cue('reset', 108, 'ding', 0.42); cue('reset', 112, 'plink', 0.2);
  every('plan', 8, 36, 3, (f) => ({ kind: 'tick', at: at('plan', f), gain: 0.14 })); cue('plan', 36, 'pop', 0.3); cue('plan', 62 + 26, 'whoosh', 0.14); cue('plan', 62 + 28, 'clack', 0.35); cue('plan', 62 + 44, 'thump', 0.3); cue('plan', 62 + 58, 'clack', 0.4); cue('plan', 62 + 70, 'stamp', 0.35); cue('plan', 62 + 72, 'ding', 0.25); cue('plan', 62 + 80, 'plink', 0.2);
  [0, 1, 2, 3].forEach((i) => { const t0 = 8 + i * 14; cue('prep', t0 + 9, 'thump', 0.35); cue('prep', t0 + 10, 'pop', 0.25); cue('prep', 96 + i * 14 + 4, 'ding', 0.28); });
  [6, 36, 66].forEach((f) => cue('calm', f, 'whoosh', 0.14, 0.3)); [32, 62, 92].forEach((f) => cue('calm', f, 'plink', 0.16)); every('calm', 10, 92, 31, (f) => ({ kind: 'whoosh', at: at('calm', f), gain: 0.05, seconds: 0.3 })); every('calm', 0, bf('calm'), 30, (f, n) => ({ kind: n % 2 ? 'tock' : 'tick', at: at('calm', f), gain: 0.08 })); cue('calm', 100, 'swell', 0.1, 1.6); cue('calm', 120, 'gulp', 0.22);
  cue('payoff', 6, 'ding', 0.5); cue('payoff', 8, 'clack', 0.35); cue('payoff', 16, 'whoosh', 0.2); cue('payoff', 16, 'sizzle', 0.1, 1.4); cue('payoff', 74 + 6, 'ding', 0.5); cue('payoff', 74 + 14, 'ding', 0.45); [84, 92, 100].forEach((f) => cue('payoff', f, 'plink', 0.2));
  cue('close', 8, 'whoosh', 0.2); cue('close', 26, 'stamp', 0.4); cue('close', 40, 'plink', 0.2); cue('close', 96, 'riser', 0.1, 0.9); cue('close', 96 + 34, 'clack', 0.45); cue('close', 96 + 36, 'pop', 0.5); [40, 48, 56].forEach((f) => cue('close', 96 + f, 'plink', 0.25)); cue('close', 96 + 44, 'stamp', 0.35); cue('close', 96 + 60, 'swell', 0.12, 1.6);
  return c;
}

export const PILOT_PRODUCTION_SOURCES = ['video/PipPilot.tsx', 'video/PipStage.tsx', 'video/PipEgg.tsx', 'video/props/PipProps.tsx', 'video/props/KitchenProps.tsx', 'video/KineticCaptions.tsx', 'video/characters/EggCharacter.tsx', 'video/sets/KitchenSet.tsx', 'video/sets/pipDirection.ts', 'src/formats/pipPilot.ts', 'src/narratedFilm.ts', 'src/motionQa.ts', 'src/foley.ts', 'src/localNarration.ts', 'src/studio.ts', 'video/kit.tsx', 'video/premium/motion.ts'] as const;

export const PILOT_SPEC: NarratedFilmSpec = {
  studioId: 'pip-reads-the-recipe', compositionId: 'PipPilot', outName: 'pip-reads-the-whole-recipe', format: 'original-character-pilot',
  script: PILOT_SCRIPT, band: { minSeconds: 65, maxSeconds: 90 }, foley: pilotFoley,
  props: (n) => ({ ...n, direction: PILOT_STORYBOARD } satisfies PilotProps),
  keyFrames: (beats) => beats.flatMap((b) => (PILOT_STORYBOARD[b.id] ?? []).map((s, i, all) => { const a = s.from < 0 ? b.frames + s.from : s.from; const nx = all[i + 1]; const e = nx ? (nx.from < 0 ? b.frames + nx.from : nx.from) : b.frames; return b.from + Math.min(b.frames - 1, Math.round(a + (e - a) * 0.6)); })),
  summary: 'Pilot: Pip skips the recipe, hits an unread step six (chill two hours) twenty minutes before guests, bakes one giant cookie, then reads the whole recipe first the next day. One arc, a reversal at step six, a low point and a payoff. No product, no call to action.',
  postText: 'Pip skips the recipe, finds step six too late, and bakes one giant cookie. The next day he reads the whole recipe first. Original kitchen story. Synthetic narration. #AIvoiceover',
  sources: [], claims: [],
  productionSources: PILOT_PRODUCTION_SOURCES, visibleCopy: PILOT_VISIBLE_COPY,
  factMap: (id) => ({ kind: 'original_fiction', sourceIds: [] }),
  imagery: 'Original Pip rig, props, kitchen set and synthesized foley; no footage, stock, product UI or brand marks.',
  syntheticMedia: 'Synthetic narration (Kokoro, af_heart voice). Animated illustration; fictional character and events.',
  uncertainty: 'Fiction with one general cooking idea (read a recipe all the way through, and start any long chill early). No statistics, health, safety or sourced factual claim is made, so no source is cited. The comedic outcome (warm dough spreads into one giant cookie) is a cartoon exaggeration of a familiar baking behaviour, not a tested result.',
  motionFloor: 0.5,
};
export const makePipPilot = (opts: { outDir: string; date?: string; stillsOnly?: boolean; scale?: number; narrationManifest?: string }): Promise<StudioRecord> => makeNarratedFilm(PILOT_SPEC, opts);
