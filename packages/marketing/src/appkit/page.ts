/**
 * Film a page that draws itself for any moment you ask for.
 *
 * The quickest of the methods: a scene in HTML or canvas, a phone screen, a
 * camera moving over one big picture, paper burning. No 3D and no waiting for
 * real time, so a film takes minutes and every frame can be drawn again alone.
 *
 * The page gives us `window.seek(seconds)`, which draws that moment and keeps
 * nothing from the one before, `window.END`, its length in seconds, and if it
 * loads anything, `window.ready`, a promise.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, type Browser, type Page } from 'playwright';
import { CHROME } from '../chrome.js';

declare global {
  interface Window { seek: (t: number) => unknown; END: number; ready?: Promise<unknown> }
}

const FPS = 30;
const TABS = 3;
/** A cloud machine has no graphics chip, so 3D is worked out on the processor. A Mac uses its own chip. */
const GRAPHICS = process.platform === 'linux' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [];

export interface PageFilm { file: string; frames: number }

export async function filmSeekPage(html: string, outDir: string, opts: { sound?: string; stills?: number[]; /** Put on `window` before any script of the page runs. */ give?: Record<string, unknown> } = {}): Promise<PageFilm> {
  const frames = path.join(outDir, 'frames');
  mkdirSync(frames, { recursive: true });
  // One browser a tab: the tabs of one browser share a single graphics process, so three of them draw 3D no faster than one.
  const browsers: Browser[] = [];
  const broken: Error[] = [];
  const open = async (): Promise<Page> => {
    const browser = await chromium.launch({ executablePath: CHROME, args: ['--allow-file-access-from-files', ...GRAPHICS] });
    browsers.push(browser);
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
    page.on('pageerror', (e) => broken.push(e));
    if (opts.give) await page.addInitScript((x) => { Object.assign(window, x); }, opts.give);
    const [file, query] = html.split('?'); // film.html?style&film&timing
    await page.goto(pathToFileURL(path.resolve(file!)).href + (query ? `?${query}` : ''));
    await page.evaluate(() => window.ready);
    return page;
  };
  const draw = async (page: Page, t: number, file: string) => {
    await page.evaluate((s) => window.seek(s), t);
    if (broken[0]) throw broken[0];
    // One canvas filling the page is read directly, which is several times faster than a screenshot.
    const data = await page.evaluate(() => {
      const c = document.querySelectorAll('canvas');
      return document.body.children.length === c.length + document.body.querySelectorAll(':scope > script').length && c.length === 1 ? c[0]!.toDataURL('image/jpeg', 0.93) : null;
    });
    writeFileSync(file, data ? Buffer.from(data.slice(data.indexOf(',') + 1), 'base64') : await page.screenshot({ type: 'jpeg', quality: 93 }));
  };
  try {
    const first = await open();
    if (broken[0]) throw broken[0];
    const end = await first.evaluate(() => (typeof window.seek === 'function' ? window.END : NaN));
    if (!(end > 0)) throw new Error('the page needs window.seek(seconds) and window.END');
    if (opts.stills) {
      const files: string[] = [];
      for (const t of opts.stills) {
        files.push(path.join(outDir, `still-${t.toFixed(2)}.jpg`));
        await draw(first, t, files.at(-1)!);
      }
      return { file: files.join('\n'), frames: files.length };
    }
    const n = Math.round(end * FPS);
    // A frame already drawn is kept, so a stopped run carries on. Clear the folder after changing the page.
    const todo = Array.from({ length: n }, (_, f) => f).filter((f) => !existsSync(path.join(frames, `${String(f).padStart(5, '0')}.jpg`)));
    const pages = [first, ...(await Promise.all(Array.from({ length: TABS - 1 }, open)))];
    await Promise.all(pages.map(async (page) => {
      for (let f = todo.shift(); f !== undefined; f = todo.shift()) await draw(page, f / FPS, path.join(frames, `${String(f).padStart(5, '0')}.jpg`));
    }));
    const file = path.join(outDir, 'film.mp4');
    // One gain for the whole film. A levelling pass would lift the quiet lines and flatten the shouts.
    const said = opts.sound ? spawnSync('ffmpeg', ['-nostdin', '-hide_banner', '-i', opts.sound, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' }).stderr.match(/I:\s+(-?[\d.]+) LUFS/g)?.at(-1) : undefined;
    const gain = said ? -14 - Number(/-?[\d.]+/.exec(said)![0]) : 0;
    const sound = opts.sound ? ['-i', opts.sound, '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=0.84:attack=3:release=60:level=0`, '-ar', '48000', '-c:a', 'aac', '-b:a', '192k'] : [];
    execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(frames, '%05d.jpg'), ...sound, '-t', String(n / FPS), '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', file]);
    return { file, frames: n };
  } finally {
    await Promise.all(browsers.map((b) => b.close()));
  }
}
