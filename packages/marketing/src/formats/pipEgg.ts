import { HALF_EGG_BEATS, HALF_EGG_VISIBLE_COPY, type HalfEggProps } from '../../video/PipEgg.js';
import { HALF_EGG_STORYBOARD, segmentStart } from '../../video/sets/pipDirection.js';
import type { FoleyCue } from '../foley.js';
import { FPS, type StudioRecord } from '../studio.js';
import type { BrandId } from '../brandKit.js';
import { makeNarratedFilm, type NarratedFilmSpec } from '../narratedFilm.js';
import { EGG_SOURCE } from './culinarySources.js';

export const HALF_EGG_SCRIPT = [
  { id: 'hook', text: 'The recipe says half an egg. Pip is an egg.', minSeconds: 4.0 },
  { id: 'panic', text: 'Top half? Bottom half? Pip votes neither.', minSeconds: 4.2 },
  { id: 'idea', text: 'Here is the trick. Beat one whole egg instead.', minSeconds: 4.2 },
  { id: 'mix', text: 'Whisk the yolk and white together.', minSeconds: 4.0 },
  { id: 'weigh', text: 'A large egg weighs about fifty grams, without the shell.', minSeconds: 4.6 },
  { id: 'divide', text: 'Pour out half the weight. Twenty five grams.', minSeconds: 4.6 },
  { id: 'relief', text: 'Half an egg. Pip is still in one piece.', minSeconds: 5.0 },
] as const;
const SOURCE = { id: 'kingArthurReduce', name: 'King Arthur Baking, How to reduce a recipe', url: EGG_SOURCE, quote: 'The most accurate way to divide an egg (or egg yolk or egg white) is to use weight. A standard large egg outside of its shell weighs about 50g. ... Lightly whisk the egg, then weigh out as much whisked egg as you need for your recipe.' };

export function halfEggFoley(beats: ReadonlyArray<{ id: string; from: number; frames: number }>): FoleyCue[] {
  const at = (id: string, frame: number) => (beats.find((b) => b.id === id)!.from + frame) / FPS;
  const bf = (id: string) => beats.find((b) => b.id === id)!.frames;
  const seg = (b: string, s: string) => segmentStart(HALF_EGG_STORYBOARD, b, s, bf(b));
  const c: FoleyCue[] = [];
  c.push({ kind: 'stamp', at: at('hook', 0), gain: 0.5 }, { kind: 'whoosh', at: at('hook', 0), gain: 0.25 }, { kind: 'thump', at: at('hook', 7), gain: 0.55 }, { kind: 'clack', at: at('hook', 8), gain: 0.4 }, { kind: 'boing', at: at('hook', 9), gain: 0.3 }, { kind: 'whoosh', at: at('hook', seg('hook', 'b') - 2), gain: 0.2 }, { kind: 'gulp', at: at('hook', 70), gain: 0.35 });
  c.push({ kind: 'whoosh', at: at('panic', 0), gain: 0.2 }, { kind: 'plink', at: at('panic', 2), gain: 0.2 }, { kind: 'whoosh', at: at('panic', 34), gain: 0.2 }, { kind: 'plink', at: at('panic', 36), gain: 0.2 }, { kind: 'gulp', at: at('panic', 20), gain: 0.3 }, { kind: 'stamp', at: at('panic', 84), gain: 0.55 }, { kind: 'whoosh', at: at('panic', 80), gain: 0.18 });
  c.push({ kind: 'ding', at: at('idea', 8), gain: 0.4 }, { kind: 'whoosh', at: at('idea', 13), gain: 0.2 }, { kind: 'thump', at: at('idea', 23), gain: 0.35 }, { kind: 'boing', at: at('idea', 24), gain: 0.2 });
  const u = seg('idea', 'b');
  c.push({ kind: 'clack', at: at('idea', u + 34), gain: 0.4 }, { kind: 'clack', at: at('idea', u + 42), gain: 0.4 }, { kind: 'pop', at: at('idea', u + 48), gain: 0.5 }, { kind: 'plink', at: at('idea', u + 56), gain: 0.25 });
  for (let f = 4; f < 100; f += 13) c.push({ kind: 'whoosh', at: at('mix', f), gain: 0.12, seconds: 0.2 });
  [108, 114, 120].forEach((f, i) => c.push({ kind: 'plink', at: at('mix', f), gain: 0.2 + i * 0.03 }));
  c.push({ kind: 'thump', at: at('weigh', 16), gain: 0.45 }, { kind: 'whoosh', at: at('weigh', 6), gain: 0.18 });
  for (let f = 18; f <= 50; f += 4) c.push({ kind: 'tick', at: at('weigh', f), gain: 0.14 });
  c.push({ kind: 'ding', at: at('weigh', 52), gain: 0.35 }, { kind: 'stamp', at: at('weigh', 62), gain: 0.4 }, { kind: 'plink', at: at('weigh', 72), gain: 0.2 });
  c.push({ kind: 'whoosh', at: at('divide', 6), gain: 0.15 }, { kind: 'whoosh', at: at('divide', 22), gain: 0.12, seconds: 1.5 });
  for (let f = 24; f <= 64; f += 4) c.push({ kind: 'tick', at: at('divide', f), gain: 0.14 });
  c.push({ kind: 'ding', at: at('divide', 64), gain: 0.45 }, { kind: 'stamp', at: at('divide', 64), gain: 0.4 }, { kind: 'stamp', at: at('divide', 84), gain: 0.35 }, { kind: 'plink', at: at('divide', 96), gain: 0.22 });
  c.push({ kind: 'whoosh', at: at('relief', 10), gain: 0.12, seconds: 1.0 });
  for (let f = 34; f <= 52; f += 6) c.push({ kind: 'tick', at: at('relief', f), gain: 0.14 });
  c.push({ kind: 'stamp', at: at('relief', 52), gain: 0.4 }, { kind: 'plink', at: at('relief', 54), gain: 0.3 }, { kind: 'plink', at: at('relief', 62), gain: 0.25 }, { kind: 'whoosh', at: at('relief', seg('relief', 'b') + 12), gain: 0.2 }, { kind: 'thump', at: at('relief', seg('relief', 'b') + 30), gain: 0.3 }, { kind: 'whistle', at: at('relief', seg('relief', 'b') + 34), gain: 0.15 }, { kind: 'plink', at: at('relief', bf('relief') - 24), gain: 0.25 });
  return c;
}

export const HALF_EGG_PRODUCTION_SOURCES = ['video/PipEgg.tsx', 'video/PipStage.tsx', 'video/props/PipProps.tsx', 'video/props/KitchenProps.tsx', 'video/KineticCaptions.tsx', 'video/characters/EggCharacter.tsx', 'video/sets/KitchenSet.tsx', 'video/sets/pipDirection.ts', 'src/formats/pipEgg.ts', 'src/narratedFilm.ts', 'src/motionQa.ts', 'src/foley.ts', 'src/localNarration.ts', 'src/studio.ts', 'video/kit.tsx', 'video/premium/motion.ts'] as const;

export const HALF_EGG_SPEC: NarratedFilmSpec = {
  studioId: 'half-egg-v2', compositionId: 'PipEgg', outName: 'pip-half-an-egg-v4', format: 'original-character-comedy',
  script: HALF_EGG_SCRIPT, band: { minSeconds: 24, maxSeconds: 40 }, foley: halfEggFoley,
  props: (n) => ({ ...n, direction: HALF_EGG_STORYBOARD } satisfies HalfEggProps),
  keyFrames: (beats) => beats.flatMap((b) => (HALF_EGG_STORYBOARD[b.id] ?? []).map((s, i, all) => { const a = s.from < 0 ? b.frames + s.from : s.from; const nx = all[i + 1]; const e = nx ? (nx.from < 0 ? b.frames + nx.from : nx.from) : b.frames; return b.from + Math.min(b.frames - 1, Math.round(a + (e - a) * 0.6)); })),
  summary: 'Pip versus half an egg, second edition: a cleaver gag on frame 0, then the real technique (whisk one whole egg, weigh it, pour out half by weight) and a white-flag payoff.',
  postText: 'The recipe says half an egg. Pip is an egg. Beat one whole egg, weigh it (a large egg is about 50 g without the shell), and use half the weight. Original kitchen comedy. Synthetic narration. #AIvoiceover',
  sources: [SOURCE],
  claims: ['The most accurate way to divide an egg is to use weight (King Arthur Baking).', 'A standard large egg outside its shell weighs about 50 g (King Arthur Baking).', 'Lightly whisk the egg, then weigh out the amount needed; for half a recipe, divide the weight by two.'],
  productionSources: HALF_EGG_PRODUCTION_SOURCES, visibleCopy: HALF_EGG_VISIBLE_COPY,
  factMap: (id) => ({ kind: ['mix', 'weigh', 'divide'].includes(id) ? 'sourced_fact' : 'original_fiction', sourceIds: ['mix', 'weigh', 'divide'].includes(id) ? ['kingArthurReduce'] : [] }),
  imagery: 'Original Pip rig, props, kitchen set and synthesized foley; no footage, stock or product UI.',
  syntheticMedia: 'Synthetic narration (Kokoro, af_heart voice). Animated illustration. Not a real kitchen.',
  uncertainty: 'King Arthur Baking page fetched 2026-12-08 (HTTP 200). The 50 g figure is their stated average for a standard large egg without shell; real eggs vary, so the film teaches halving by weight, not a fixed 25 g. This replaces the stock whisking clip used in the first edition.',
};
export const makeHalfEggV2 = (opts: { brand: BrandId; outDir: string; date?: string; stillsOnly?: boolean; scale?: number; narrationManifest?: string }): Promise<StudioRecord> => makeNarratedFilm(HALF_EGG_SPEC, opts);
void HALF_EGG_BEATS;
