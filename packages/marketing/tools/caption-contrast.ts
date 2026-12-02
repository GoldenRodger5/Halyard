/**
 * Re-checks every caption of the sample product film against the real QA gate
 * (qaFrame: OCR read-back, safe box, 4.5:1 contrast) by rendering ONLY the
 * caption frames, not the whole film. Used to prove a caption fix without a
 * nine-minute render. Run from packages/marketing:
 *   nice -n 10 npx tsx tools/caption-contrast.ts [appstore|wide]
 */
import { copyFileSync } from 'node:fs';
import path from 'node:path';
import { CUTS, DEFAULT_FOOTAGE, OUTRO, filmProps, footageProxy } from '../src/formats/film.js';
import { FPS, openStudio, qaFrame, renderStills } from '../src/studio.js';
import { shotStarts, transitionFramesOf, type Cut } from '../video/premium/types.js';

const cut = (process.argv[2] ?? 'appstore') as Cut;
const proxy = await footageProxy(process.env.MK_FILM_FOOTAGE ?? DEFAULT_FOOTAGE);
const st = openStudio('film', `caption-contrast-${cut}`);
const pub = 'footage-parmesan-cfr30.mp4';
copyFileSync(proxy.file, path.join(st.pub, pub));
const props = filmProps(cut, pub);
const c = CUTS[cut];
const starts = shotStarts(props, transitionFramesOf);
const jobs: Array<{ label: string; frame: number; text: string[] }> = [];
for (const [i, shot] of props.shots.entries()) {
  for (const [j, cap] of shot.captions.entries()) {
    const landed = starts[i]! + (cap.at ?? 4) + 30;
    const gone = starts[i]! + (cap.out ?? shot.frames - 2) - 12;
    jobs.push({ label: `${shot.id}-cap${j + 1}`, frame: Math.min(landed, gone), text: [cap.text.replace(/\*/g, '')] });
  }
}
jobs.push({ label: 'end-card', frame: starts[starts.length - 1]! + props.outro.frames - 8, text: [OUTRO.line, 'recipefix.app'] });
await renderStills(st, 'RecipeFixFilm', props as unknown as Record<string, unknown>, jobs.map((j) => j.frame), 'cc');
let failed = 0;
for (const [i, j] of jobs.entries()) {
  const checks = await qaFrame(st, path.join(st.dir, `cc-${i + 1}.png`), j.frame / FPS, j.label, j.text, { width: c.width, height: c.height }, c.safe);
  for (const k of checks.filter((x) => !x.passed)) { failed++; console.log('FAIL', k.id, k.detail); }
  const contrast = checks.filter((x) => /contrast/.test(x.id)).map((x) => x.detail).join(' | ');
  console.log(j.label.padEnd(18), contrast.slice(0, 120));
}
console.log(failed ? `${failed} failing checks` : 'all caption checks pass');
process.exit(failed ? 1 : 0);
