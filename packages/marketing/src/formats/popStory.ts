import { POP_VISIBLE_COPY, type PopStoryProps } from '../../video/PopStory.js';
import type { FoleyCue } from '../foley.js';
import { FPS, type StudioRecord } from '../studio.js';
import { makeNarratedFilm, type NarratedFilmSpec } from '../narratedFilm.js';

export const POP_SOURCES = [
  { id: 'historyPopsicle', name: 'HISTORY, Frozen History: The Story of the Popsicle (Stephanie Butler, published Aug. 16, 2013, updated Sept. 2, 2025)', url: 'https://www.history.com/articles/frozen-history-the-story-of-the-popsicle', quote: 'in 1905, an 11-year-old boy named Frank Epperson of Oakland, California had an accidental epiphany after he inadvertently left a glass filled with water, powdered soda mix and a wooden stick for stirring outside overnight. When young Frank found the glass in the morning, the soda mixture was frozen solid, so he ran the glass under hot water and removed the ice pop using the stick as a handle. ... In 1923, Epperson filed for a patent for his invention. Up until then, he had been calling the frozen treats "Eppsicles," but his children insisted on calling them "Pop\'s \'sicles."' },
  { id: 'patent1505592', name: 'US Patent 1,505,592, Frozen confectionery, Frank W. Epperson of Oakland, California, patented Aug. 19, 1924 (Google Patents)', url: 'https://patents.google.com/patent/US1505592A/en', quote: 'small containers which may be ordinary test tubes are charged with the liquid syrup from which the confection is frozen and the handle sticks are inserted thereinto ... This application is a division of my copending application, Serial No. 719,295, filed June 11, 1924, which, in turn, is a continuation in part as to all common subject-matter of my earlier copending application, Serial No. 622,830, filed March 5, 1923.' },
] as const;
export const POP_SCRIPT = [
  { id: 'hook', text: 'The story goes that an eleven year old invented the popsicle.', minSeconds: 4.8 },
  { id: 'night', text: 'In 1905, Frank Epperson left soda powder, water and a stick outside overnight.', minSeconds: 5.6 },
  { id: 'morning', text: 'By morning it was frozen. He ran the glass under hot water and pulled it out by the stick.', minSeconds: 6.2 },
  { id: 'name', text: 'He called them Eppsicles. His own children said Pop\'s sicles. That name stuck.', minSeconds: 6.0 },
  { id: 'wait', text: 'He filed for a patent in 1923, eighteen years after that night.', minSeconds: 5.0 },
  { id: 'twist', text: 'The patent, granted in 1924, calls it frozen confectionery. It describes test tubes and a handle stick.', minSeconds: 6.4 },
  { id: 'close', text: 'The porch story is the popular account. The patent paper trail starts in 1923.', minSeconds: 6.0 },
] as const;

export function popFoley(beats: ReadonlyArray<{ id: string; from: number; frames: number }>): FoleyCue[] {
  const at = (id: string, f: number) => (beats.find((b) => b.id === id)!.from + f) / FPS;
  const c: FoleyCue[] = [];
  c.push({ kind: 'whoosh', at: at('hook', 0), gain: 0.22 }, { kind: 'pop', at: at('hook', 6), gain: 0.32 }, { kind: 'boing', at: at('hook', 30), gain: 0.25 }, { kind: 'plink', at: at('hook', 40), gain: 0.22 });
  c.push({ kind: 'pop', at: at('night', 6), gain: 0.3 }, { kind: 'pop', at: at('night', 30), gain: 0.3 }, { kind: 'pop', at: at('night', 54), gain: 0.3 }, { kind: 'swell', at: at('night', 80), gain: 0.12, seconds: 1.6 });
  c.push({ kind: 'ding', at: at('morning', 8), gain: 0.3 }, { kind: 'whoosh', at: at('morning', 56), gain: 0.2 }, { kind: 'pop', at: at('morning', 96), gain: 0.35 }, { kind: 'plink', at: at('morning', 112), gain: 0.22 });
  c.push({ kind: 'pop', at: at('name', 6), gain: 0.3 }, { kind: 'stamp', at: at('name', 76), gain: 0.4 }, { kind: 'pop', at: at('name', 80), gain: 0.32 }, { kind: 'plink', at: at('name', 100), gain: 0.2 });
  c.push({ kind: 'whoosh', at: at('wait', 12), gain: 0.15, seconds: 1.8 }, { kind: 'pop', at: at('wait', 100), gain: 0.35 }, { kind: 'stamp', at: at('wait', 102), gain: 0.35 });
  c.push({ kind: 'pop', at: at('twist', 6), gain: 0.3 }, { kind: 'stamp', at: at('twist', 12), gain: 0.4 }, { kind: 'plink', at: at('twist', 44), gain: 0.22 }, { kind: 'plink', at: at('twist', 52), gain: 0.2 });
  c.push({ kind: 'pop', at: at('close', 4), gain: 0.32 }, { kind: 'pop', at: at('close', 40), gain: 0.32 }, { kind: 'plink', at: at('close', 76), gain: 0.25 }, { kind: 'stamp', at: at('close', 110), gain: 0.35 });
  return c;
}

export const POP_PRODUCTION_SOURCES = ['video/PopStory.tsx', 'video/trivia/kinetic.tsx', 'video/KineticCaptions.tsx', 'video/props/KitchenProps.tsx', 'src/formats/popStory.ts', 'src/narratedFilm.ts', 'src/motionQa.ts', 'src/foley.ts', 'src/localNarration.ts', 'src/studio.ts', 'video/kit.tsx', 'video/premium/motion.ts'] as const;
const SOURCED = ['hook', 'night', 'morning', 'name', 'wait', 'twist', 'close'];
export const POP_SPEC: NarratedFilmSpec = {
  studioId: 'pop-story', compositionId: 'PopStory', outName: 'the-popsicle-and-the-patent', format: 'food-history',
  script: POP_SCRIPT, band: { minSeconds: 30, maxSeconds: 45 }, foley: popFoley,
  props: (n) => ({ ...n } satisfies PopStoryProps),
  keyFrames: (beats) => beats.map((b) => b.from + Math.round(b.frames * 0.62)),
  summary: 'Food history in seven beats: the popular 1905 story of an eleven year old and a glass left outside, the name, the 1923 patent filing and what the 1924 patent document itself says.',
  postText: 'The story goes that an eleven year old invented the popsicle in 1905. The patent paper trail starts in 1923. Sources: HISTORY; US Patent 1,505,592. Synthetic narration. #AIvoiceover #foodhistory',
  sources: [...POP_SOURCES],
  claims: [
    'HISTORY tells the story that in 1905 an 11-year-old Frank Epperson of Oakland, California left a glass of water, powdered soda mix and a wooden stirring stick outside overnight; in the morning it was frozen, he ran it under hot water and pulled it out by the stick.',
    'HISTORY says he called the treats "Eppsicles" until his children insisted on "Pop\'s \'sicles", and that he filed for a patent in 1923.',
    'US Patent 1,505,592, "Frozen confectionery", names Frank W. Epperson of Oakland, California and was patented Aug. 19, 1924; it describes freezing syrup in small containers which may be ordinary test tubes with handle sticks inserted.',
    'The patent states it is a division of application Serial No. 719,295 filed June 11, 1924, itself a continuation in part of an earlier application, Serial No. 622,830, filed March 5, 1923.',
  ],
  productionSources: POP_PRODUCTION_SOURCES, visibleCopy: POP_VISIBLE_COPY,
  factMap: (id) => ({ kind: SOURCED.includes(id) ? 'sourced_fact' : 'original_fiction', sourceIds: SOURCED.includes(id) ? ['historyPopsicle', 'patent1505592'] : [] }),
  imagery: 'Original vector illustration and kinetic type (glass, popsicles, patent card); no photographs, footage, stock or product UI.',
  syntheticMedia: 'Synthetic narration (Kokoro, af_heart voice). Illustrated, not documentary footage; the glass, popsicles and patent card are generic illustrations, not the real patent drawings.',
  uncertainty: 'Both pages were fetched on 2026-12-08 (HISTORY: HTTP 200; Google Patents US1505592A: HTTP 200, text read). The 1905 porch account is told as a story ("the story goes"): HISTORY presents it without a primary document and the film does not claim it is proven. The 1923 date is HISTORY\'s filing date; the patent text independently refers to an earlier application filed March 5, 1923. Patent 1,505,592 itself is a 1924 divisional. The Smithsonian page could not be fetched (403) and is not cited. Spelling "Eppsicles" follows HISTORY.',
};
export const makePopStory = (opts: { outDir: string; date?: string; stillsOnly?: boolean; scale?: number; narrationManifest?: string }): Promise<StudioRecord> => makeNarratedFilm(POP_SPEC, opts);
