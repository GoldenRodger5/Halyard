import { NUT_VISIBLE_COPY, type NutPuzzleProps } from '../../video/NutPuzzle.js';
import type { StudioRecord } from '../studio.js';
import { makeNarratedFilm, type NarratedFilmSpec } from '../narratedFilm.js';
import { puzzleFoley } from './foodPuzzle.js';

export const NUT_SOURCES = [
  { id: 'osuHazelnut', name: 'Oregon State University Extension, Growing Hazelnuts in the Pacific Northwest: Pollination and Nut Development (EM 9074), glossary', url: 'https://extension.oregonstate.edu/catalog/pub/em9074', quote: 'Ovary. Basal portion of the female flower that bears the ovules. The ovary consists of a wall of tissue (eventually the nut shell) and two ovules.' },
  { id: 'ncstatePeanut', name: 'North Carolina State University Extension, Plant Toolbox: Arachis hypogaea (peanut)', url: 'https://plants.ces.ncsu.edu/plants/arachis-hypogaea/', quote: 'Arachis hypogaea, or peanut, is a legume that is native to Central Brazil and now widely grown worldwide, mainly for its edible seeds. ... the pods containing edible seeds grow below ground.' },
  { id: 'wikiNut', name: 'Wikipedia, Nut (fruit)', url: 'https://en.wikipedia.org/wiki/Nut_(fruit)', quote: 'Botanically, a nut is a fruit with a woody pericarp developing from a syncarpous gynoecium. ... True nuts are produced by plant families of the order Fagales. These include beech, chestnut, oak ... as well as hazel, filbert (Corylus) and hornbeam in the family Betulaceae.' },
  { id: 'wikiAlmond', name: 'Wikipedia, Almond', url: 'https://en.wikipedia.org/wiki/Almond', quote: 'The fruit of the almond is a drupe, consisting of an outer hull and a hard shell with the seed, which is not a true nut.' },
  { id: 'wikiCashew', name: 'Wikipedia, Cashew', url: 'https://en.wikipedia.org/wiki/Cashew', quote: 'Ripe fruit and attached drupe, which contains the edible seed.' },
] as const;
export const NUT_SCRIPT = [
  { id: 'hook', text: 'By strict botany, only one of these four is a true nut.', minSeconds: 4.2 },
  { id: 'clue1', text: 'Clue one. A true nut is a hard shelled fruit that does not open by itself.', minSeconds: 5.4 },
  { id: 'clue2', text: 'Clue two. A peanut is a legume. Its pods grow underground.', minSeconds: 4.8 },
  { id: 'pause', text: 'Lock in your guess.', minSeconds: 5.4 },
  { id: 'reveal', text: 'The hazelnut.', minSeconds: 3.2 },
  { id: 'explain', text: 'Its shell is the ovary wall. Almonds and cashews are seeds of drupes.', minSeconds: 5.8 },
  { id: 'close', text: 'By that strict definition, the hazelnut is the true nut.', minSeconds: 5.0 },
] as const;
export const NUT_PRODUCTION_SOURCES = ['video/NutPuzzle.tsx', 'video/trivia/kinetic.tsx', 'video/trivia/NutArt.tsx', 'video/KineticCaptions.tsx', 'video/props/KitchenProps.tsx', 'src/formats/nutPuzzle.ts', 'src/formats/foodPuzzle.ts', 'src/foley.ts', 'src/localNarration.ts', 'src/narratedFilm.ts', 'src/motionQa.ts', 'src/studio.ts', 'video/kit.tsx'];
const SOURCED = ['clue1', 'clue2', 'reveal', 'explain', 'close'];
export const NUT_SPEC: NarratedFilmSpec = {
  studioId: 'nut-puzzle', compositionId: 'NutPuzzle', outName: 'which-is-a-true-nut', format: 'food-puzzle',
  script: NUT_SCRIPT, band: { minSeconds: 20, maxSeconds: 40 }, foley: puzzleFoley, pause: { beat: 'pause', minSeconds: 5 },
  props: (n) => ({ ...n } satisfies NutPuzzleProps),
  keyFrames: (beats) => beats.map((b) => b.from + Math.round(b.frames * 0.6)),
  summary: 'Food puzzle by elimination: which of peanut, almond, cashew and hazelnut is a true nut by the strict botanical definition. Clues knock cards out one by one; the hazelnut is left.',
  postText: 'Which of these is a true nut, by strict botany? Peanut, almond, cashew or hazelnut. Sources: Oregon State University Extension, NC State Extension, Wikipedia. Synthetic narration. #AIvoiceover #foodscience',
  sources: [...NUT_SOURCES],
  claims: [
    'Botanically, a nut is a fruit with a woody pericarp that does not open at maturity; true nuts include hazelnut (hazel, Corylus) (Wikipedia, Nut (fruit)).',
    'In the hazelnut flower the ovary wall eventually becomes the nut shell (Oregon State University Extension, EM 9074).',
    'The peanut is a legume whose pods grow below ground (NC State Extension).',
    'The almond fruit is a drupe and the seed is not a true nut (Wikipedia, Almond); the cashew is likewise a drupe-borne seed (Wikipedia, Cashew).',
  ],
  productionSources: NUT_PRODUCTION_SOURCES, visibleCopy: NUT_VISIBLE_COPY,
  factMap: (id) => ({ kind: SOURCED.includes(id) ? 'sourced_fact' : 'original_fiction', sourceIds: SOURCED.includes(id) ? ['osuHazelnut', 'ncstatePeanut', 'wikiNut', 'wikiAlmond', 'wikiCashew'] : [] }),
  imagery: 'Original vector illustration and kinetic type (nut art, market table); no photographs, footage, stock or product UI.',
  syntheticMedia: 'Synthetic narration (Kokoro, af_heart voice). Illustrated, not documentary footage.',
  uncertainty: 'Fetched 2026-12-08 (HTTP 200): Oregon State Extension EM 9074, NC State Plant Toolbox, Wikipedia Nut (fruit), Almond and Cashew. Definitions of a true nut vary: the narration says "by strict botany" and uses the Fagales/indehiscent-woody-pericarp definition, under which hazelnut qualifies; walnuts and pecans are classed differently by different authors and are not in the puzzle. OSU Extension supports the ovary-wall-to-shell fact for hazelnut; the broader definition and the almond and cashew drupe statements rest on Wikipedia (secondary). A peer-reviewed paper (New Zealand Journal of Botany, 2011) that names hazel as the only true edible nut could not be fetched (403) and is not cited.',
};
export const makeNutPuzzle = (opts: { outDir: string; date?: string; stillsOnly?: boolean; scale?: number; narrationManifest?: string }): Promise<StudioRecord> => makeNarratedFilm(NUT_SPEC, opts);
