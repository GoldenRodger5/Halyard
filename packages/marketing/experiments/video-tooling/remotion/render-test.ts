/**
 * Tool test 1 (Remotion + the premium blocks): one ~4 s shot of the real
 * capture with the eased camera, two red-pen circles and a serif caption,
 * rendered through the studio's own render path. Also renders the Matter.js
 * IngredientSettle beat (tool test 5). Prints wall-clock timings as JSON.
 *
 *   pnpm tsx packages/marketing/experiments/video-tooling/remotion/render-test.ts
 */
import { copyFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { DEFAULT_FOOTAGE, filmProps } from '../../../src/formats/film.js';
import { openStudio, renderVideo, probe, contactSheet } from '../../../src/studio.js';
import { execFileSync, spawnSync } from 'node:child_process';

const OUT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../out');
mkdirSync(OUT, { recursive: true });
const proxy = process.env.FOOTAGE_PROXY ?? '';

async function main(): Promise<void> {
  const results: Record<string, unknown> = {};
  const which = process.argv[2] ?? 'all';

  if (which === 'all' || which === 'remotion') {
    const st = openStudio('exp', 'remotion-blocks');
    copyFileSync(proxy || DEFAULT_FOOTAGE, path.join(st.pub, 'footage.mp4'));
    const full = filmProps('appstore', 'footage.mp4');
    const shot = full.shots.find((x) => x.id === 'make-it-fit')!;
    const props = { ...full, shots: [{ ...shot, transitionIn: undefined }], outro: { ...full.outro, frames: 30 } };
    const frames = shot.frames + 30 - 15;
    const t0 = Date.now();
    const file = await renderVideo(st, 'RecipeFixFilm', props as unknown as Record<string, unknown>, frames, 'remotion-blocks-886x1920', { audio: 'silent', outDir: OUT });
    results.remotion = { file, seconds: (Date.now() - t0) / 1000, frames, probe: probe(file) };
    contactSheet(file, path.join(OUT, 'remotion-blocks-contact.png'), 0.25);
  }

  if (which === 'all' || which === 'matter') {
    const st = openStudio('exp', 'matter-settle');
    const lines = [
      { text: '6 chicken breast cutlets' },
      { text: '1½ teaspoons kosher salt' },
      { text: '½ cup all-purpose flour', struck: true },
      { text: '¾ cup gluten-free flour blend' },
      { text: '3 large eggs' },
      { text: '1½ cups panko breadcrumbs', struck: true },
      { text: '2¼ cups gluten-free panko' },
      { text: '¾ cup finely grated parmesan' },
      { text: '2¼ cups marinara sauce' },
      { text: '9 ounces mozzarella' },
    ];
    for (const [w, h] of [[1080, 1920], [1920, 1080]] as const) {
      const props = { width: w, height: h, kicker: 'Gluten-free, for six', title: 'Two swaps. The rest stays.', lines };
      const t0 = Date.now();
      const file = await renderVideo(st, 'IngredientSettle', props, 30 * 4, `matter-settle-${w}x${h}`, { audio: 'silent', outDir: OUT });
      results[`matter_${w}x${h}`] = { file, seconds: (Date.now() - t0) / 1000, frames: 120 };
      contactSheet(file, path.join(OUT, `matter-settle-${w}x${h}-contact.png`), 0.33);
    }
    // Determinism: render one frame twice in separate renders and compare bytes.
    const a = path.join(OUT, 'matter-f90-a.png');
    const b = path.join(OUT, 'matter-f90-b.png');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '3', '-i', path.join(OUT, 'matter-settle-1080x1920.mp4'), '-frames:v', '1', a]);
    const st2 = openStudio('exp', 'matter-settle-2');
    const file2 = await renderVideo(st2, 'IngredientSettle', { width: 1080, height: 1920, kicker: 'Gluten-free, for six', title: 'Two swaps. The rest stays.', lines }, 30 * 4, 'matter-settle-1080x1920-rerun', { audio: 'silent', outDir: OUT });
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '3', '-i', file2, '-frames:v', '1', b]);
    const r = spawnSync('ffmpeg', ['-hide_banner', '-i', a, '-i', b, '-lavfi', 'psnr', '-f', 'null', '-'], { encoding: 'utf8' });
    results.matter_determinism = { note: 'two independent renders, frame at 3.0 s', psnr: /PSNR.*$/m.exec(String(r.stderr))?.[0] ?? 'n/a' };
  }
  console.log(JSON.stringify(results, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
