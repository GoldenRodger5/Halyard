import { NUT_VISIBLE_COPY, type NutPuzzleProps } from '../../video/NutPuzzle.js';
import { FPS, type StudioRecord } from '../studio.js';
import type { FoleyCue } from '../foley.js';
import type { BrandId } from '../brandKit.js';
import { makeNarratedFilm, type NarratedFilmSpec } from '../narratedFilm.js';
import { puzzleFoley } from './foodPuzzle.js';

export const NUT_SOURCES = [
  { id: 'wsuNuts', name: 'Washington State University Extension (Skagit County Master Gardeners), Fruit or Vegetable? It\'s Complicated, 2020', url: 'https://wpcdn.web.wsu.edu/wp-extension/uploads/sites/2073/2020/04/Is-it-a-Fruit-or-a-Vegetable.pdf', quote: 'Botanically, however, a true nut is a hard-shelled pod growing on a tree that contains both fruit and seed of the plant where the fruit does not open to release the seed. True nuts include hazelnuts, chestnuts and acorns. ... a peanut ... grows underground in pods so is classified as a legume ... Even almonds, pistachios and cashews are considered drupes, not nuts.' },
  { id: 'osuHazelnut', name: 'Oregon State University Extension, Growing Hazelnuts in the Pacific Northwest: Pollination and Nut Development (EM 9074), glossary', url: 'https://extension.oregonstate.edu/catalog/pub/em9074', quote: 'Ovary. Basal portion of the female flower that bears the ovules. The ovary consists of a wall of tissue (eventually the nut shell) and two ovules.' },
  { id: 'illinoisNuts', name: 'University of Illinois Extension, Nutty for Nuts (Dec. 1, 2017)', url: 'https://extension.illinois.edu/blogs/ilriverhort/2017-12-01-nutty-nuts', quote: 'Almonds are closely related to peaches and are not true nuts. Similar to the peach, almonds are drupes. ... Cashews ... The curve-shaped "nut" is a drupe that sprouts from its fruit - the cashew apple. ... Peanuts ... grows underground, peanuts are legumes similar to peas and beans.' },
  { id: 'ncstatePeanut', name: 'North Carolina State University Extension, Plant Toolbox: Arachis hypogaea (peanut)', url: 'https://plants.ces.ncsu.edu/plants/arachis-hypogaea/', quote: 'Arachis hypogaea, or peanut, is a legume that is native to Central Brazil and now widely grown worldwide, mainly for its edible seeds. ... the pods containing edible seeds grow below ground.' },
] as const;
export const NUT_SCRIPT = [
  { id: 'hook', text: 'By strict botany, only one of these four is a true nut.', minSeconds: 4.2 },
  { id: 'clue1', text: 'Clue one. A true nut is a hard shelled fruit that does not open to release its seed.', minSeconds: 5.4 },
  { id: 'clue2', text: 'Clue two. A peanut is a legume. Its pods grow underground.', minSeconds: 4.8 },
  { id: 'clue3', text: 'Clue three. Almonds and cashews are drupes, not true nuts.', minSeconds: 4.6 },
  { id: 'pause', text: 'Lock in your guess.', minSeconds: 5.4 },
  { id: 'reveal', text: 'The hazelnut.', minSeconds: 3.2 },
  { id: 'explain', text: 'Its shell grows from the flower\'s ovary wall.', minSeconds: 4.0 },
  { id: 'close', text: 'By that strict definition, the hazelnut is the true nut.', minSeconds: 5.0 },
] as const;
const clue3Foley = (beats: ReadonlyArray<{ id: string; from: number }>) => { const at = (f: number) => (beats.find((b) => b.id === 'clue3')!.from + f) / FPS; return [{ kind: 'whoosh', at: at(0), gain: 0.25 }, { kind: 'pop', at: at(40), gain: 0.32 }, { kind: 'pop', at: at(52), gain: 0.32 }, { kind: 'plink', at: at(66), gain: 0.26 }] satisfies FoleyCue[]; };
export const NUT_PRODUCTION_SOURCES = ['video/NutPuzzle.tsx', 'video/trivia/kinetic.tsx', 'video/trivia/NutArt.tsx', 'video/KineticCaptions.tsx', 'video/props/KitchenProps.tsx', 'src/formats/nutPuzzle.ts', 'src/formats/foodPuzzle.ts', 'src/foley.ts', 'src/localNarration.ts', 'src/narratedFilm.ts', 'src/motionQa.ts', 'src/studio.ts', 'video/kit.tsx'];
const SOURCED = ['clue1', 'clue2', 'clue3', 'reveal', 'explain', 'close'];
export const NUT_SPEC: NarratedFilmSpec = {
  studioId: 'nut-puzzle', compositionId: 'NutPuzzle', outName: 'which-is-a-true-nut', format: 'food-puzzle',
  script: NUT_SCRIPT, band: { minSeconds: 20, maxSeconds: 40 }, foley: (b) => [...puzzleFoley(b), ...clue3Foley(b)], pause: { beat: 'pause', minSeconds: 5 },
  props: (n) => ({ ...n } satisfies NutPuzzleProps),
  keyFrames: (beats) => beats.map((b) => b.from + Math.round(b.frames * 0.6)),
  summary: 'Food puzzle by elimination: which of peanut, almond, cashew and hazelnut is a true nut by the strict botanical definition. Clues knock cards out one by one; the hazelnut is left.',
  postText: 'Which of these is a true nut, by strict botany? Peanut, almond, cashew or hazelnut. Sources: Washington State, Oregon State, University of Illinois and NC State extension. Synthetic narration. #AIvoiceover #foodscience',
  sources: [...NUT_SOURCES],
  claims: [
    'Botanically, a true nut is a hard-shelled fruit whose fruit does not open to release the seed; true nuts include hazelnuts, chestnuts and acorns (Washington State University Extension).',
    'In the hazelnut flower the ovary wall eventually becomes the nut shell (Oregon State University Extension, EM 9074).',
    'The peanut is a legume whose pods grow below ground (Washington State, Illinois and NC State extension).',
    'Almonds and cashews are drupes, not true nuts (Washington State and University of Illinois Extension).',
  ],

  productionSources: NUT_PRODUCTION_SOURCES, visibleCopy: NUT_VISIBLE_COPY,
  factMap: (id) => ({ kind: SOURCED.includes(id) ? 'sourced_fact' : 'original_fiction', sourceIds: SOURCED.includes(id) ? ['wsuNuts', 'osuHazelnut', 'illinoisNuts', 'ncstatePeanut'] : [] }),
  imagery: 'Original vector illustration and kinetic type (nut art, market table); no photographs, footage, stock or product UI.',
  syntheticMedia: 'Synthetic narration (Kokoro, af_heart voice). Illustrated, not documentary footage.',
  uncertainty: 'Fetched 2026-12-08 (HTTP 200, text read): WSU Extension (Skagit County Master Gardeners PDF), Oregon State Extension EM 9074, University of Illinois Extension blog, NC State Plant Toolbox. Definitions of a true nut vary: the narration says "by strict botany" and WSU lists hazelnuts, chestnuts and acorns; walnuts and pecans are classed differently by different authors and are not in the puzzle. The WSU piece is a master gardener article, less formal than a peer-reviewed source; the Oregon State glossary supports the hazelnut ovary-wall fact. No Wikipedia source is cited. A New Zealand Journal of Botany paper (403) was not fetched and is not cited.',
};
export const makeNutPuzzle = (opts: { brand: BrandId; outDir: string; date?: string; stillsOnly?: boolean; scale?: number; narrationManifest?: string }): Promise<StudioRecord> => makeNarratedFilm(NUT_SPEC, opts);
