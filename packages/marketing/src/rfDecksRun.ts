/* eslint-disable no-console -- local-only pilot script run by hand: stdout is its interface */
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { openStudio, renderStills } from './studio.js';

/** Pilot decks and the X lesson image: usage  tsx rfDecksRun.ts <pan|num|num4|wide>. Local only; the frame index is the slide index.
 * The pan deck writes slide-v2-N.png and the number deck slide-v3-N.png beside the v1 slide-N.png (never over it); set DECK_WORK_DIR to keep the studio scratch off the media folder. */
const ROOT = '/Volumes/T9/Halyard-media/claude-20261208-premium-pilot';
const JOBS: Record<string, { comp: string; frames: number; out: string; prefix: string }> = {
  pan: { comp: 'RfPanDeck', frames: 6, out: 'carousel-pan-areas', prefix: 'slide-v2' },
  num: { comp: 'RfNumberDeck', frames: 7, out: 'carousel-know-your-number', prefix: 'slide-v3' },
  num4: { comp: 'RfNumberDeckV4', frames: 6, out: 'carousel-know-your-number', prefix: 'slide-v4' },
  wide: { comp: 'RfWideImage', frames: 1, out: 'x-posts-pilot/image', prefix: 'lesson-round-pans-v3' },
};
async function main() {
  const job = JOBS[process.argv[2] ?? ''];
  if (!job) throw new Error('usage: rfDecksRun.ts <pan|num|num4|wide>');
  const out = path.join(ROOT, job.out);
  mkdirSync(out, { recursive: true });
  const st = openStudio('original', `rf-${job.out}`, '2026-12-08', process.env.DECK_WORK_DIR ?? path.join(ROOT, '_work-decks'), { brand: 'recipefix' });
  const files = await renderStills(st, job.comp, {}, Array.from({ length: job.frames }, (_, i) => i), job.prefix, { outDir: out });
  for (const f of files) rmSync(f, { force: true }); // the jpeg twin renderStills writes; the deliverable is the PNG
  console.log(readdirSync(out).filter((n) => n.endsWith('.png')).join(' '));
}
main().catch((e) => { console.error(e); process.exit(1); });
