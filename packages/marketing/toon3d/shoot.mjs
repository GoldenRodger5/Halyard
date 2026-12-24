// node shoot.mjs OUT [--film onion --timing T.json] [--at 0.5,2] [--scale 0.5] [--sub 8] [--fps 30] [--from 0] [--part 0/2] : pictures of the whole film, or only the moments named.
// The film starts a quarter second before the loop's own zero, so that the first picture has the jaw wide open
import { build } from 'esbuild';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url)), arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const out = process.argv[2], scale = +arg('scale', 1), sub = +arg('sub', 1), film = arg('film', 'loop'), lead = film === 'loop' ? 0.25 : 0, fps = +arg('fps', 30), [part, parts] = arg('part', '0/1').split('/').map(Number); mkdirSync(out, { recursive: true });
const js = (await build({ entryPoints: [path.join(here, film === 'loop' ? 'entry.js' : `entry_${film}.js`)], bundle: true, write: false, format: 'iife', nodePaths: [process.env.THREE_MODULES ?? ''].filter(Boolean) })).outputFiles[0].text;
const font = readFileSync(path.join(here, '../scene3d/fonts/lilita-one.ttf')), lipsFile = path.join(here, '../scene3d/toon3d_loop.mouth.json');
const srv = http.createServer((q, r) => { if (q.url === '/font') r.end(font); else if (q.url === '/hand') r.end(readFileSync(path.join(here, '../scene3d/fonts/caveat-brush.ttf'))); else if (q.url.startsWith('/flat/')) r.end(readFileSync(path.join(here, '../flat/pip', path.basename(q.url)))); else if (q.url === '/timing') r.end(readFileSync(arg('timing'))); else { r.setHeader('content-type', 'text/html'); r.end(readFileSync(path.join(here, 'film.html'))); } }).listen(0, '127.0.0.1'); await new Promise((r) => srv.once('listening', r));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-gl=angle', process.platform === 'darwin' ? '--use-angle=metal' : '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), page = await browser.newPage({ viewport: { width: 540, height: 960 } });
page.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; }); page.on('console', (m) => { if (m.type() === 'error') console.error(m.text().slice(0, 1500)); });
await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.addScriptTag({ content: js });
const T = await page.evaluate(([s, l]) => start(s, l, '/font'), [scale, existsSync(lipsFile) ? JSON.parse(readFileSync(lipsFile)) : []]);
const at = arg('at'), frames = at ? at.split(',').map(Number) : [...Array(Math.round(T * fps)).keys()].filter((i) => i % parts === part).map((i) => i / fps), t0 = Date.now();
for (const t of frames) { const file = path.join(out, at ? `t${t.toFixed(2).padStart(5, '0')}.jpg` : `${String(Math.round(t * fps)).padStart(5, '0')}.jpg`); if (!at && existsSync(file)) continue; const url = await page.evaluate(([a, n, o]) => shot(a, n, o), [at ? t : t - lead, sub, 0.5 / fps]); writeFileSync(file + '.tmp', Buffer.from(url.split(',')[1], 'base64')); renameSync(file + '.tmp', file); }
console.log(`${frames.length} pictures, ${((Date.now() - t0) / frames.length / 1000).toFixed(2)} s each`); await browser.close(); srv.close();
