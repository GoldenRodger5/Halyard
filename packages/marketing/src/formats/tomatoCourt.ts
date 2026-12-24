import { COURT_VISIBLE_COPY, type TomatoCourtProps } from '../../video/TomatoCourt.js';
import type { FoleyCue } from '../foley.js';
import { FPS, type StudioRecord } from '../studio.js';
import type { BrandId } from '../brandKit.js';
import { makeNarratedFilm, type NarratedFilmSpec } from '../narratedFilm.js';

export const COURT_SOURCES = [
  { id: 'nixHeddenLoc', name: 'Library of Congress, United States Reports vol. 149, Nix v. Hedden, 149 U.S. 304 (decided May 10, 1893)', url: 'https://tile.loc.gov/storage-services/service/ll/usrep/usrep149/usrep149304/usrep149304.pdf', quote: 'Botanically speaking, tomatoes are the fruit of a vine, just as are cucumbers, squashes, beans, and peas. But in the common language of the people, whether sellers or consumers of provisions, all these are vegetables ...' },
  { id: 'nixHeddenCornell', name: 'Cornell Legal Information Institute, Nix v. Hedden, 149 U.S. 304 (1893), full opinion text', url: 'https://www.law.cornell.edu/supremecourt/text/149/304', quote: 'tomatoes imported by the plaintiff from the West Indies in the spring of 1886, which the collector assessed under Schedule G of the tariff act of March 3, 1883, imposing a duty on vegetables in their natural state ... ten per centum ad valorem; and which the plaintiffs contended came within the clause in the free list of the same act, Fruits, green, ripe, or dried.' },
] as const;
export const COURT_SCRIPT = [
  { id: 'hook', text: 'In 1893, the Supreme Court had to decide what a tomato is.', minSeconds: 5.4 },
  { id: 'tax', text: 'A tariff law taxed imported vegetables ten percent. Fruit paid nothing.', minSeconds: 5.4 },
  { id: 'sue', text: 'An importer paid the tax on West Indies tomatoes, then sued to get it back.', minSeconds: 5.4 },
  { id: 'botany', text: 'His argument: a tomato is a fruit. The court accepted that, botanically speaking.', minSeconds: 5.2 },
  { id: 'twist', text: 'But the law used everyday words. And at dinner, tomatoes are not dessert.', minSeconds: 5.6 },
  { id: 'verdict', text: 'May tenth, 1893. For the tax, a tomato is a vegetable.', minSeconds: 6.3 },
  { id: 'close', text: 'Botany says fruit. The tariff law said vegetable.', minSeconds: 4.8 },
] as const;

export function courtFoley(beats: ReadonlyArray<{ id: string; from: number; frames: number }>): FoleyCue[] {
  const at = (id: string, f: number) => (beats.find((b) => b.id === id)!.from + f) / FPS;
  const c: FoleyCue[] = [];
  c.push({ kind: 'whoosh', at: at('hook', 36), gain: 0.25 }, { kind: 'thump', at: at('hook', 54), gain: 0.5 }, { kind: 'boing', at: at('hook', 55), gain: 0.25 }, { kind: 'pop', at: at('hook', 66), gain: 0.4 }, { kind: 'plink', at: at('hook', 70), gain: 0.22 }, { kind: 'plink', at: at('hook', 80), gain: 0.18 }, { kind: 'pop', at: at('hook', 0), gain: 0.3 }, { kind: 'pop', at: at('hook', 6), gain: 0.28 });
  c.push({ kind: 'whoosh', at: at('tax', 0), gain: 0.22 }, { kind: 'pop', at: at('tax', 6), gain: 0.32 }, { kind: 'stamp', at: at('tax', 26), gain: 0.55 }, { kind: 'whoosh', at: at('tax', 56), gain: 0.22 }, { kind: 'pop', at: at('tax', 58), gain: 0.32 }, { kind: 'stamp', at: at('tax', 84), gain: 0.5 }, { kind: 'plink', at: at('tax', 92), gain: 0.25 });
  c.push({ kind: 'whoosh', at: at('sue', 8), gain: 0.1, seconds: 1.8 }, { kind: 'whistle', at: at('sue', 70), gain: 0.14 }, { kind: 'pop', at: at('sue', 84), gain: 0.35 }, { kind: 'stamp', at: at('sue', 86), gain: 0.35 }, { kind: 'pop', at: at('sue', 118), gain: 0.4 }, { kind: 'plink', at: at('sue', 122), gain: 0.2 });
  c.push({ kind: 'whoosh', at: at('botany', 0), gain: 0.22 }, { kind: 'pop', at: at('botany', 6), gain: 0.3 }, { kind: 'pop', at: at('botany', 40), gain: 0.3 }, { kind: 'ding', at: at('botany', 92), gain: 0.35 }, { kind: 'plink', at: at('botany', 104), gain: 0.22 });
  c.push({ kind: 'pop', at: at('twist', 0), gain: 0.28 }, { kind: 'pop', at: at('twist', 22), gain: 0.32 }, { kind: 'pop', at: at('twist', 70), gain: 0.32 }, { kind: 'stamp', at: at('twist', 100), gain: 0.4 }, { kind: 'plink', at: at('twist', 120), gain: 0.2 });
  c.push({ kind: 'swell', at: at('verdict', 0), gain: 0.14, seconds: 1.6 }, { kind: 'thump', at: at('verdict', 22), gain: 0.55 }, { kind: 'clack', at: at('verdict', 22), gain: 0.55 }, { kind: 'stamp', at: at('verdict', 22), gain: 0.5 }, { kind: 'plink', at: at('verdict', 40), gain: 0.22 }, { kind: 'plink', at: at('verdict', 50), gain: 0.22 }, { kind: 'plink', at: at('verdict', 60), gain: 0.2 });
  c.push({ kind: 'pop', at: at('close', 4), gain: 0.32 }, { kind: 'pop', at: at('close', 40), gain: 0.32 }, { kind: 'plink', at: at('close', 76), gain: 0.25 }, { kind: 'stamp', at: at('close', 90), gain: 0.3 });
  return c;
}

export const COURT_PRODUCTION_SOURCES = ['video/TomatoCourt.tsx', 'video/trivia/kinetic.tsx', 'video/trivia/FruitArt.tsx', 'video/KineticCaptions.tsx', 'video/props/KitchenProps.tsx', 'src/formats/tomatoCourt.ts', 'src/narratedFilm.ts', 'src/motionQa.ts', 'src/foley.ts', 'src/localNarration.ts', 'src/studio.ts', 'video/kit.tsx', 'video/premium/motion.ts'] as const;
const SOURCED = ['hook', 'tax', 'sue', 'botany', 'twist', 'verdict', 'close'];
export const COURT_SPEC: NarratedFilmSpec = {
  studioId: 'tomato-court', compositionId: 'TomatoCourt', outName: 'the-tomato-that-went-to-court-v3', format: 'food-history',
  script: COURT_SCRIPT, band: { minSeconds: 30, maxSeconds: 45 }, foley: courtFoley,
  props: (n) => ({ ...n } satisfies TomatoCourtProps),
  keyFrames: (beats) => beats.map((b) => b.from + Math.round(b.frames * 0.62)),
  summary: 'Food history in seven beats: the 1883 tariff, a tomato importer, the botanical argument, the dinner-table test and the 1893 Supreme Court verdict (Nix v. Hedden).',
  postText: 'In 1893 the Supreme Court ruled a tomato is a vegetable, for a tax. Botany says fruit; the tariff law said vegetable. Source: Nix v. Hedden, 149 U.S. 304. Synthetic narration. #AIvoiceover #foodhistory',
  sources: COURT_SOURCES,
  claims: [
    'Nix v. Hedden, 149 U.S. 304, was decided May 10, 1893.',
    'The Tariff Act of March 3, 1883 imposed a duty of ten per centum ad valorem on vegetables in their natural state; Fruits, green, ripe, or dried, were on the free list.',
    'The plaintiffs imported tomatoes from the West Indies in the spring of 1886, paid the duty under protest and sued the collector of the port of New York (action brought February 4, 1887) to recover it.',
    'The opinion says botanically tomatoes are the fruit of a vine, but in the common language of the people they are vegetables, usually served at dinner and not as dessert; the tomatoes were held to be vegetables under the 1883 act.',
  ],
  productionSources: COURT_PRODUCTION_SOURCES, visibleCopy: COURT_VISIBLE_COPY,
  factMap: (id) => ({ kind: SOURCED.includes(id) ? 'sourced_fact' : 'original_fiction', sourceIds: SOURCED.includes(id) ? ['nixHeddenLoc', 'nixHeddenCornell'] : [] }),
  imagery: 'Original vector illustration and kinetic type (courthouse, crates, ship, plates, gavel, tomato); no photographs, footage, stock or product UI.',
  syntheticMedia: 'Synthetic narration (Kokoro, af_heart voice). Illustrated, not documentary footage; the ship, crates and courthouse are generic illustrations.',
  uncertainty: 'Both cited pages were fetched on 2026-12-08 (Library of Congress PDF: HTTP 200, text confirmed; Cornell LII: HTTP 200). They reproduce the same opinion, so they are one fact chain with two copies, not two independent analyses. Smithsonian, Britannica, Justia and History.com were not fetchable (403/404) and are not cited. Wording is simplified: the film says "the court agreed" about the botanical point because the opinion itself says botanically tomatoes are the fruit of a vine; it does not claim a ruling about botany. "Importer" stands for the plaintiff firm named Nix.',
};
export const makeTomatoCourt = (opts: { brand: BrandId; outDir: string; date?: string; stillsOnly?: boolean; scale?: number; narrationManifest?: string }): Promise<StudioRecord> => makeNarratedFilm(COURT_SPEC, opts);
