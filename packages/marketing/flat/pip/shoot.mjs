// node shoot.mjs SCENE LOOK TIMING.json OUT_DIR [--at 0.5,2,...] : pictures at 24 a second, or only the moments named
// PART=1/3 draws every third picture, starting with the second, so three can work at once
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const [scene, look, timing, out, , at] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || process.env.HALYARD_CHROME || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), args: ['--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
await page.goto(pathToFileURL(path.join(here, 'film.html')).href);
await page.evaluate((p) => { window.PLATES = p; }, process.env.PLATES ? pathToFileURL(process.env.PLATES).href.replace(/\/?$/, '/') : '');
await page.evaluate((t) => { window.T = t; }, JSON.parse(readFileSync(timing, 'utf8')));
await page.addScriptTag({ path: path.join(here, 'rig.js') });
const style = readFileSync(path.join(here, `${look}.js`), 'utf8'); // a look can stand on the cartoon and change only what makes it different
for (const base of ['cartoon.js', 'finish.js']) if (look + '.js' !== base && style.includes(base)) await page.addScriptTag({ path: path.join(here, base) });
await page.addScriptTag({ path: path.join(here, `${look}.js`) });
if (readFileSync(path.join(here, `${scene}.js`), 'utf8').includes('props.js')) await page.addScriptTag({ path: path.join(here, 'props.js') });
if (readFileSync(path.join(here, `${scene}.js`), 'utf8').includes('xmas.js')) await page.addScriptTag({ path: path.join(here, 'xmas.js') }); // the three Christmas films share a cast
await page.addScriptTag({ path: path.join(here, `${scene}.js`) });
await page.evaluate(async () => { await Promise.all(['Lilita', 'Caveat'].map((f) => document.fonts.load(`40px ${f}`))); window.LOOK.ready?.(); await window.LOOK.load?.(); });
const [part, parts] = (process.env.PART || '0/1').split('/').map(Number);
const frames = (at ? at.split(',').map((s) => Math.round(Number(s) * 24)) : [...Array(Math.ceil((await page.evaluate(() => window.END)) * 24)).keys()]).filter((_, i) => i % parts === part);
for (const f of frames) {
  const url = await page.evaluate((t) => { window.frame(t); return document.querySelector('canvas').toDataURL('image/jpeg', 0.93); }, f / 24 + 1e-4);
  writeFileSync(path.join(out, `${String(f).padStart(5, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
}
await browser.close();
