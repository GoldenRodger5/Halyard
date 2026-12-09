import { BOARD_STORYBOARD, BOARD_VISIBLE_COPY, type PipBoardProps } from '../../video/PipBoard.js';
import { segmentStart } from '../../video/sets/pipDirection.js';
import type { FoleyCue } from '../foley.js';
import { FPS, type StudioRecord } from '../studio.js';
import type { BrandId } from '../brandKit.js';
import { makeNarratedFilm, type NarratedFilmSpec } from '../narratedFilm.js';

export const BOARD_SOURCE = { id: 'nswKnife', name: 'NSW Health, Illawarra Shoalhaven Local Health District, Cooking terms and knife safety', url: 'https://www.islhd.health.nsw.gov.au/sites/default/files/Health_Promotion/Cookbooks/Cooking_terms_and_knife_safety.pdf', quote: 'Secure cutting boards. With a damp cloth or damp paper towel so the board does not move when cutting.' };
export const BOARD_SCRIPT = [
  { id: 'hook', text: 'Pip is chopping. The cutting board has other plans.', minSeconds: 4.6 },
  { id: 'slide', text: 'It slides left. It slides right. Pip chases it.', minSeconds: 5.0 },
  { id: 'idea', text: 'Here is the fix. A damp cloth.', minSeconds: 4.4 },
  { id: 'tip', text: 'A damp cloth or damp paper towel, so the board does not move when cutting.', minSeconds: 6.4 },
  { id: 'chop', text: 'Now the board stays put. Pip chops in peace.', minSeconds: 5.0 },
  { id: 'relief', text: 'The board stays put. The carrot slice does not.', minSeconds: 5.4 },
] as const;

export function boardFoley(beats: ReadonlyArray<{ id: string; from: number; frames: number }>): FoleyCue[] {
  const at = (id: string, frame: number) => (beats.find((b) => b.id === id)!.from + frame) / FPS;
  const bf = (id: string) => beats.find((b) => b.id === id)!.frames;
  const c: FoleyCue[] = [];
  c.push({ kind: 'thump', at: at('hook', 4), gain: 0.4 }, { kind: 'whoosh', at: at('hook', 10), gain: 0.3 }, { kind: 'boing', at: at('hook', 26), gain: 0.25 }, { kind: 'plink', at: at('hook', 70), gain: 0.2 });
  for (let f = 6; f < 130; f += 17) c.push({ kind: f % 2 ? 'whoosh' : 'clack', at: at('slide', f), gain: 0.16 });
  c.push({ kind: 'boing', at: at('slide', 60), gain: 0.22 }, { kind: 'gulp', at: at('slide', bf('slide') - 24), gain: 0.28 });
  c.push({ kind: 'ding', at: at('idea', 14), gain: 0.4 }, { kind: 'whoosh', at: at('idea', 18), gain: 0.2 }, { kind: 'plink', at: at('idea', 54 + 26), gain: 0.2 }, { kind: 'plink', at: at('idea', 54 + 35), gain: 0.2 }, { kind: 'plink', at: at('idea', 54 + 44), gain: 0.2 });
  const ins = segmentStart(BOARD_STORYBOARD, 'tip', 'b', bf('tip'));
  c.push({ kind: 'whoosh', at: at('tip', 8), gain: 0.2 }, { kind: 'thump', at: at('tip', 38), gain: 0.4 }, { kind: 'plink', at: at('tip', 40), gain: 0.25 }, { kind: 'pop', at: at('tip', ins + 4), gain: 0.35 }, { kind: 'ding', at: at('tip', ins + 34), gain: 0.35 });
  for (let f = 4; f < bf('chop') - 20; f += 11) c.push({ kind: 'clack', at: at('chop', f + 8), gain: 0.2 });
  c.push({ kind: 'whoosh', at: at('relief', 34), gain: 0.15 }, { kind: 'plink', at: at('relief', 70), gain: 0.2 }, { kind: 'boing', at: at('relief', 92), gain: 0.25 }, { kind: 'ding', at: at('relief', 98), gain: 0.35 });
  return c;
}
export const BOARD_PRODUCTION_SOURCES = ['video/PipBoard.tsx', 'video/PipStage.tsx', 'video/PipEgg.tsx', 'video/props/PipProps.tsx', 'video/props/KitchenProps.tsx', 'video/KineticCaptions.tsx', 'video/characters/EggCharacter.tsx', 'video/sets/KitchenSet.tsx', 'video/sets/pipDirection.ts', 'src/formats/pipBoard.ts', 'src/narratedFilm.ts', 'src/motionQa.ts', 'src/foley.ts', 'src/localNarration.ts', 'src/studio.ts', 'video/kit.tsx'];
const SOURCED = ['tip'];
export const BOARD_SPEC: NarratedFilmSpec = {
  studioId: 'pip-board', compositionId: 'PipBoard', outName: 'pip-the-board-that-would-not-stay', format: 'original-character-comedy',
  script: BOARD_SCRIPT, band: { minSeconds: 24, maxSeconds: 40 }, foley: boardFoley,
  props: (n) => ({ ...n, direction: BOARD_STORYBOARD } satisfies PipBoardProps),
  keyFrames: (beats) => beats.flatMap((b) => (BOARD_STORYBOARD[b.id] ?? []).map((s, i, all) => { const a = s.from < 0 ? b.frames + s.from : s.from; const nx = all[i + 1]; const e = nx ? (nx.from < 0 ? b.frames + nx.from : nx.from) : b.frames; return b.from + Math.min(b.frames - 1, Math.round(a + (e - a) * 0.6)); })),
  summary: 'Pip versus a sliding cutting board: a runaway-board gag on frame 0, then one real technique (a damp cloth or damp paper towel under the board so it does not move) and a payoff where the board stays and the carrot slice does not.',
  postText: 'Pip is chopping. The cutting board has other plans. A damp cloth or damp paper towel under the board keeps it from moving while you cut (NSW Health knife safety). Original kitchen comedy. Synthetic narration. #AIvoiceover',
  sources: [BOARD_SOURCE],
  claims: ['A damp cloth or damp paper towel under a cutting board is listed as the way to secure it so the board does not move when cutting (NSW Health, Illawarra Shoalhaven Local Health District, Cooking terms and knife safety).'],
  productionSources: BOARD_PRODUCTION_SOURCES, visibleCopy: BOARD_VISIBLE_COPY,
  factMap: (id) => ({ kind: SOURCED.includes(id) ? 'sourced_fact' : 'original_fiction', sourceIds: SOURCED.includes(id) ? ['nswKnife'] : [] }),
  imagery: 'Original Pip rig, props, kitchen set and synthesized foley; no footage, stock or product UI.',
  syntheticMedia: 'Synthetic narration (Kokoro, af_heart voice). Animated illustration. Not a real kitchen.',
  uncertainty: 'NSW Health PDF fetched 2026-12-08 (HTTP 200, text confirmed). It is a short safety handout; the film states only what it states (a damp cloth or damp paper towel so the board does not move) and makes no injury-prevention claim. A Michigan State University Extension page says the same, but its page did not render to the fetch client, so it is not cited. No health claim.',
};
export const makePipBoard = (opts: { brand: BrandId; outDir: string; date?: string; stillsOnly?: boolean; scale?: number; narrationManifest?: string }): Promise<StudioRecord> => makeNarratedFilm(BOARD_SPEC, opts);
