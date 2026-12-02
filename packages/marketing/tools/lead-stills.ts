/**
 * Design check for the lead films: renders one still per scene (settled, and mid-caption)
 * without rendering any video. Output: <run>/stills/<film>-<scene>-<n>.png
 * usage: tsx tools/lead-stills.ts intro,trivia,story
 */
import { mkdirSync, copyFileSync, writeFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { buildTimeline, FILMS, leadProps, preparePhotos, type FilmId } from '../src/formats/lead.js';
import { openStudio, renderStills } from '../src/studio.js';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

const films = (process.argv[2] ?? 'intro,trivia,story').split(',') as FilmId[];
const CAPTURES = '/Volumes/T9/RecipeFix-Launch/native140-capture-20261129/native-captures';
const crops: Record<string, [string, number, number, Array<[number, number, number, number]>?]> = {
  adapt: ['adapt', 250, 1400], parmesan: ['parmesan', 790, 1640], method: ['method', 175, 2447],
  plan: ['plan', 400, 1250, [[78, 655, 322, 326]]], grocery: ['grocery', 440, 1260], cook: ['cook', 150, 1500], cwai: ['cwai', 1200, 460],
};
for (const film of films) {
  const st = openStudio('lead-stills', film);
  const { timed, total } = buildTimeline(st.dir, film);
  const images: Record<string, { src: string; w: number; h: number }> = {};
  mkdirSync(path.join(st.pub, 'cap'), { recursive: true });
  for (const [name, [f, top, h, mask]] of Object.entries(crops)) {
    let buf = await sharp(path.join(CAPTURES, `iphone140clean-fixture-${f}.png`)).extract({ left: 0, top, width: 1206, height: h }).png().toBuffer();
    if (mask) buf = await sharp(buf).composite([{ input: Buffer.from(`<svg width="1206" height="${h}" xmlns="http://www.w3.org/2000/svg">${mask.map(([x, y, w, hh]) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="26" fill="#E7DDCE"/>`).join('')}</svg>`) }]).png().toBuffer();
    writeFileSync(path.join(st.pub, 'cap', `${name}.png`), buf);
    images[name] = { src: `cap/${name}.png`, w: 1206, h };
  }
  const photos = await preparePhotos(st, ['crispy-chicken-parmesan', 'garlic-shrimp-spaghetti', 'chicken-tikka-masala', 'lemon-herb-roast-chicken']);
  const props = leadProps(timed, total, images, '', photos);
  props.audio = null;
  const frames: number[] = [];
  for (const [i, tb] of timed.entries()) {
    for (const k of [0.35, 0.7, 0.95]) frames.push(tb.from + Math.floor(tb.frames * k));
    void i;
  }
  const files = await renderStills(st, 'LeadFilm', props as unknown as Record<string, unknown>, frames, `${film}`);
  console.log(`${film}: ${(total / 30).toFixed(1)} s, beats ${timed.map((t) => `${t.beat.id}:${(t.frames / 30).toFixed(1)}`).join(' ')}`);
  console.log(files.filter((f) => f.endsWith('.jpg')).join('\n'));
  void FILMS; void copyFileSync; void readFileSync; void execFileSync;
}
