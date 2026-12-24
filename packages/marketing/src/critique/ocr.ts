/**
 * OCR for the critique checks, synchronous like the rest of checks.ts. It reuses the repo's own
 * OCR helpers in qa/image.ts (Apple Vision when tools/vision-ocr is built and working, else
 * Tesseract; the strike-through removal the caption QA uses for struck lines) and adds nothing.
 *
 * One image gives several "reads": the passes are NOT merged into one word list, because a merged
 * list would print the same line twice with two different spellings. Each read keeps its pass name
 * so a finding can say which pass saw the text.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type OcrWord, ocrWords, removeRulesRaw, visionReady, visionWords } from '../qa/image.js';

// Tesseract is multi-threaded by default; this machine is shared.
process.env.OMP_THREAD_LIMIT ??= '1';

export interface OcrLine {
  text: string;
  /** Mean word confidence, 0..100. */
  conf: number;
  y: number;
  words: OcrWord[];
}

export interface OcrRead {
  /** 'vision', 'tesseract', or 'tesseract, rules removed' (strike-through painted out). */
  pass: string;
  lines: OcrLine[];
}

export interface OcrPage {
  width: number;
  height: number;
  reads: OcrRead[];
}

/** Group word boxes into reading-order lines: words whose vertical centres are within half a word height share a line. */
export function linesOf(words: OcrWord[]): OcrLine[] {
  const ws = words.filter((w) => w.text.trim() !== '').map((w) => ({ w, cy: w.y + w.h / 2 })).sort((a, b) => a.cy - b.cy);
  const groups: Array<{ cy: number; h: number; items: OcrWord[] }> = [];
  for (const { w, cy } of ws) {
    const g = groups.find((x) => Math.abs(x.cy - cy) <= Math.max(x.h, w.h) * 0.5);
    if (g) { g.items.push(w); g.cy = g.items.reduce((s, i) => s + i.y + i.h / 2, 0) / g.items.length; g.h = Math.max(g.h, w.h); } else groups.push({ cy, h: w.h, items: [w] });
  }
  return groups
    .sort((a, b) => a.cy - b.cy)
    .map((g) => {
      const items = [...g.items].sort((a, b) => a.x - b.x);
      return { text: items.map((i) => i.text).join(' '), conf: items.reduce((s, i) => s + i.conf, 0) / items.length, y: Math.round(g.cy), words: items };
    });
}

export function pngSize(png: Buffer): { width: number; height: number } {
  if (png.length < 24 || png.toString('latin1', 1, 4) !== 'PNG') throw new Error('not a PNG');
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

/** Raw rgb24 bytes of a PNG, decoded by ffmpeg (niced). */
function rawRgb(file: string): Buffer {
  const r = spawnSync('nice', ['-n', '10', 'ffmpeg', '-hide_banner', '-v', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 28 });
  if (r.status !== 0 || !r.stdout.length) throw new Error(`ffmpeg could not decode ${file}`);
  return r.stdout;
}

const cache = new Map<string, OcrPage>();

/** OCR one PNG file. Identical files (a held frame) are read once per process. */
export function ocrPngFile(file: string): OcrPage {
  const png = readFileSync(file);
  const key = createHash('sha1').update(png).digest('hex');
  const hit = cache.get(key);
  if (hit) return hit;
  const { width, height } = pngSize(png);
  const reads: OcrRead[] = [];
  if (visionReady()) {
    const v = visionWords(png);
    if (v.length) reads.push({ pass: 'vision', lines: linesOf(v) });
  }
  reads.push({ pass: 'tesseract', lines: linesOf(ocrWords(png)) });
  // A strike-through crosses every glyph at mid x-height and Tesseract reads nothing: paint the rule out (same helper the caption QA uses).
  const raw = rawRgb(file);
  if (raw.length === width * height * 3) {
    const ruled = removeRulesRaw(raw, width, height, 3);
    if (!ruled.equals(raw)) {
      // Tesseract reads a binary PPM by content, whatever the file is called.
      const ppm = Buffer.concat([Buffer.from(`P6\n${width} ${height}\n255\n`), ruled]);
      reads.push({ pass: 'tesseract, rules removed', lines: linesOf(ocrWords(ppm)) });
    }
  }
  const page = { width, height, reads };
  cache.set(key, page);
  return page;
}

/** Run `fn` with a fresh temp dir (for decoded frames) and remove it after. */
export function withTempDir<T>(fn: (dir: string) => T): T {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'critique-ocr-'));
  try { return fn(dir); } finally { rmSync(dir, { recursive: true, force: true }); }
}
