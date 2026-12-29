// node portrait.mjs ID SCENE OUT.png : one character on nothing, for the cast page. SCENE is the flat/pip file that draws them, such as breakfast
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const films = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../packages/marketing');
const { chromium } = createRequire(path.join(films, 'flat/pip/'))('playwright');
const [id, scene, out] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || process.env.HALYARD_CHROME || undefined });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
await page.goto(pathToFileURL(path.join(films, 'flat/pip/film.html')).href);
const lines = JSON.parse(readFileSync(path.join(films, `scene3d/toon_${scene}.lines.json`), 'utf8')).map((n, i) => ({ at: i * 2, who: n.who, m: Array(30).fill(0) }));
await page.evaluate((T) => { window.T = T; }, { lines, caps: [], notes: [], end: lines.length * 2 + 2, shots: {}, old: [0], new: [0] });
const shared = readFileSync(path.join(films, `flat/pip/${scene}.js`), 'utf8').includes('week.js') ? ['week'] : [];
for (const f of ['rig', 'cartoon', 'props', 'xmas', ...shared, scene]) await page.addScriptTag({ path: path.join(films, `flat/pip/${f}.js`) });
await page.evaluate(() => Promise.all(['Lilita', 'Caveat'].map((f) => document.fonts.load(`40px ${f}`))));
/* global G, actor, cook, count */
const url = await page.evaluate((who) => {
  G.setTransform(1, 0, 0, 1, 0, 0); G.clearRect(0, 0, 1080, 1920);
  const pose = [[0, { x: 540, y: 1200, lid: 0.25, smile: 0.5, rh: [1.25, 0.6], lh: [-1.2, 0.25] }]];
  if (who === 'hand') cook(560, 900, -0.1, 1, 'open', { long: 330 }); else if (who === 'cake') count(1.95, pose); else actor(who, 1.95, pose);
  return document.querySelector('canvas').toDataURL('image/png');
}, id);
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await browser.close();
