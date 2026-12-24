// node profile.mjs OUT.png : Pip's profile picture, drawn from the same rig as the films. No arms, plain wall, made to sit inside a circle.
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const o = { wall: '#23c4b3', zoom: 1.66, cx: 6, cy: -360, open: 0.52, tilt: -0.10, pose: { lid: 0.35, bh: 0.3, ba: -0.06, smile: 0.95, mw: 1.15, lx: 0.2, rot: -0.06 } };
const out = process.argv[2];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--allow-file-access-from-files'] });
const page = await browser.newPage();
page.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
await page.goto(pathToFileURL(path.join(here, 'film.html')).href);
await page.evaluate(() => { window.T = { lines: [], caps: [] }; });
for (const f of ['rig.js', 'cartoon.js']) await page.addScriptTag({ path: path.join(here, f) });
const url = await page.evaluate((o) => {
  const S = 1080, c = G.canvas, mouth = LOOK.mouth;
  c.width = c.height = S;
  window.arm = () => {};
  LOOK.mouth = (w, _open, smile, who) => { G.save(); G.rotate(o.tilt); mouth.call(LOOK, w, o.open * 78 * 1.15, smile, who); G.restore(); };
  G.fillStyle = o.wall; G.fillRect(0, 0, S, S);
  G.translate(S / 2, S / 2); G.scale(o.zoom, o.zoom); G.translate(-o.cx, -o.cy);
  actor('pip', 0, [[0, { x: 0, y: 0, floor: 4000, seated: 1, ...o.pose }]]);
  LOOK.mouth = mouth;
  return c.toDataURL('image/png');
}, o);
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await browser.close();
