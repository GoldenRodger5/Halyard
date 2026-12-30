// node shoot.mjs OUT --film thin_walls [--timing T.json] [--at 0.5,2 or --at each: one of every shot] [--scale 0.5] [--fps 24] [--part 0/3 or --only LIST.json: numbers of the pictures to draw] [--prints OUT.json: no pictures, only what each would show] [--samples 12] [--fine 0.7] : pictures of a story, or only the moments named.
// After `pnpm install` it needs nothing else. Without one, THREE_MODULES names a node_modules with three 0.188 and esbuild in it.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), own = path.join(here, '../node_modules'), mods = process.env.THREE_MODULES ?? own;
const need = createRequire(path.join(mods, 'x.js')), { chromium } = createRequire(import.meta.url)('playwright'), { build } = (mods === own ? createRequire(need.resolve('@remotion/bundler')) : need)('esbuild');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const out = process.argv[2], film = arg('film'), scale = +arg('scale', 1), fps = +arg('fps', 24), [part, parts] = arg('part', '0/1').split('/').map(Number), samples = +arg('samples', 12), fine = +arg('fine', 1); mkdirSync(out, { recursive: true });
const entry = `import { build } from './${film}.js'; window.SAMPLES = ${samples}; window.FINE = ${fine}; window.start = async (s, T) => { await document.fonts.load('40px Cap'); window.f = await build(document.createElement('canvas'), s, T); return f.T; };`;
const js = (await build({ stdin: { contents: entry, resolveDir: here }, bundle: true, write: false, format: 'iife', nodePaths: [mods] })).outputFiles[0].text;
const srv = http.createServer((q, r) => { if (q.url === '/font') r.end(readFileSync(path.join(here, '../scene3d/fonts/lilita-one.ttf'))); else if (q.url === '/hand') r.end(readFileSync(path.join(here, '../scene3d/fonts/caveat-brush.ttf'))); else { r.setHeader('content-type', 'text/html'); r.end(readFileSync(path.join(here, 'film.html'))); } }).listen(0, '127.0.0.1'); await new Promise((r) => srv.once('listening', r));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || process.env.HALYARD_CHROME || ['/opt/pw-browsers/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((f) => existsSync(f)), args: ['--use-gl=angle', process.platform === 'darwin' ? '--use-angle=metal' : '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), page = await browser.newPage();
page.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; }); page.on('console', (m) => { if (m.type() === 'error') console.error(m.text().slice(0, 900)); });
await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.addStyleTag({ content: '@font-face{font-family:Cap;src:url(/font)}@font-face{font-family:Hand;src:url(/hand)}' }); await page.addScriptTag({ content: js });
const T = await page.evaluate(async ([s, t]) => { await document.fonts.load('40px Hand'); return window.start(s, t); }, [scale, arg('timing') ? JSON.parse(readFileSync(arg('timing'))) : null]);
const at = arg('at') === 'each' ? (await page.evaluate(() => window.f.starts)).map((a, i, all) => (a + 0.62 * ((all[i + 1] ?? T) - a)).toFixed(2)).join(',') : arg('at'), frames = at ? at.split(',').map(Number) : (arg('only') ? JSON.parse(readFileSync(arg('only'))) : [...Array(Math.round(T * fps)).keys()].filter((i) => i % parts === part)).map((i) => i / fps), t0 = Date.now(), prints = arg('prints') && {};
for (const t of frames) {
  const file = path.join(out, at ? `t${t.toFixed(2).padStart(5, '0')}.jpg` : `${String(Math.round(t * fps)).padStart(5, '0')}.jpg`); if (!at && !prints && existsSync(file)) continue;
  const url = await page.evaluate((a) => { window.f.draw(a); return (window.f.flat ?? window.f.canvas).toDataURL('image/jpeg', 0.94); }, t);
  if (prints) { prints[Math.round(t * fps)] = createHash('md5').update(url).digest('hex'); continue; }
  writeFileSync(file + '.tmp', Buffer.from(url.split(',')[1], 'base64')); renameSync(file + '.tmp', file);
}
if (prints) writeFileSync(arg('prints'), JSON.stringify(prints));
console.log(`${frames.length} pictures, ${((Date.now() - t0) / frames.length / 1000).toFixed(2)} s each`); await browser.close(); srv.close();
