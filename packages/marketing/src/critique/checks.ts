/**
 * Prevention checks: each repeat category in the ledger that a machine can see becomes a pure
 * function here. The evaluators take numbers or raw pixels; the wrappers read an MP4 through
 * ffmpeg/ffprobe (niced: this machine is shared). No model, no network.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { pickFinalFile, type PickedFinal } from './final.js';
import type { Category, Dimension, Severity } from './schema.js';

export interface CheckResult {
  check: 'finalHold' | 'coverFrame' | 'frameUse' | 'dashes' | 'visibleText' | 'disclosureSize' | 'xPosts';
  passed: boolean;
  detail: string;
  category: Category;
  dimension: Dimension;
  severity: Severity;
  timestampSec?: number;
  requestedFix: string;
  /** How the check decided, when it has more than one way (finalHold: caption or silence). */
  method?: string;
}

export function ff(bin: 'ffmpeg' | 'ffprobe', args: string[]): { status: number | null; stdout: Buffer; stderr: string } {
  const r = spawnSync('nice', ['-n', '10', bin, ...(bin === 'ffmpeg' ? ['-hide_banner', '-nostats'] : []), ...args], { maxBuffer: 1 << 28 });
  return { status: r.status, stdout: r.stdout, stderr: String(r.stderr) };
}

export function durationOf(file: string): number {
  const r = ff('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
  const d = Number(r.stdout.toString().trim());
  if (r.status !== 0 || !Number.isFinite(d)) throw new Error(`ffprobe could not read the duration of ${file}`);
  return d;
}

// ---------- (a) finalHold ----------

export const MIN_FINAL_HOLD_SEC = 1.0;

export interface Silence { start: number; end?: number }

/** Parse ffmpeg silencedetect stderr into intervals. A silence with no end runs to the end of the file. */
export function parseSilences(stderr: string): Silence[] {
  const out: Silence[] = [];
  for (const line of stderr.split('\n')) {
    const s = line.match(/silence_start:\s*(-?[\d.]+)/);
    if (s) out.push({ start: Math.max(0, Number(s[1])) });
    const e = line.match(/silence_end:\s*(-?[\d.]+)/);
    if (e && out.length) out[out.length - 1]!.end = Number(e[1]);
  }
  return out;
}

export interface CaptionTiming { end: number; source: string }

/**
 * Pure. Two ways to find the last spoken or captioned moment, tried in this order:
 *  1. caption/narration timing the pipeline wrote (`caption`): authoritative, because it is the
 *     script's own timing and cannot be fooled by a music or foley tail;
 *  2. silence detection on the audio: the start of a silence that runs to the end of the file, or
 *     the end of the file when there is none. A music bed or foley after the last word defeats it
 *     (it is counted as speech), so the detail says which method decided.
 * A caption end outside the file (negative, or past the end by over 0.25 s) is ignored, with a note.
 */
export function evaluateFinalHold(duration: number, silences: Silence[], caption?: CaptionTiming, minHold = MIN_FINAL_HOLD_SEC): CheckResult {
  const usable = caption && Number.isFinite(caption.end) && caption.end >= 0 && caption.end <= duration + 0.25 ? caption : undefined;
  let lastEnd: number, method: string, what: string;
  if (usable) {
    lastEnd = Math.min(usable.end, duration);
    method = `caption timing, ${usable.source}`;
    what = 'caption/narration';
  } else {
    const tail = [...silences].reverse().find((s) => s.end === undefined || s.end >= duration - 0.05);
    lastEnd = tail ? tail.start : duration;
    method = `silence detection${caption ? `; ignored caption timing ${caption.end} s from ${caption.source} because it is outside the ${duration.toFixed(2)} s file` : '; no caption timing in the folder, so a music or foley tail after the last word would count as speech'}`;
    what = 'narration';
  }
  const hold = duration - lastEnd;
  const passed = hold >= minHold;
  return {
    check: 'finalHold', passed, category: 'ending_clipped', dimension: 'craft', severity: 'major', method: usable ? 'caption' : 'silence',
    timestampSec: Number(Math.max(0, duration - 1.5).toFixed(1)),
    detail: `method ${method}: last ${what} ends ${lastEnd.toFixed(2)} s into a ${duration.toFixed(2)} s file: ${hold.toFixed(2)} s of hold (need ${minHold.toFixed(1)} s)`,
    requestedFix: `Extend the end of the film so the last spoken word and caption are followed by at least ${minHold.toFixed(1)} s of hold on a finished frame.`,
  };
}

const CAPTION_END_KEYS = ['lastCaptionEnd', 'captionEnd', 'narrationEnd'] as const;

function numberKey(o: unknown, keys: readonly string[]): { key: string; value: number } | undefined {
  if (!o || typeof o !== 'object') return undefined;
  for (const key of keys) { const v = (o as Record<string, unknown>)[key]; if (typeof v === 'number' && Number.isFinite(v)) return { key, value: v }; }
  return undefined;
}

function readJson(file: string): unknown {
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return undefined; }
}

/** Latest cue end in an SRT or WebVTT file, in seconds. */
export function lastCueEnd(text: string): number | undefined {
  let best: number | undefined;
  for (const m of text.matchAll(/-->\s*(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})/g)) {
    const t = Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]!.padEnd(3, '0')) / 1000;
    if (best === undefined || t > best) best = t;
  }
  return best;
}

/**
 * Caption timing a pipeline wrote, if any, in this order: record.json `final.lastCaptionEnd` (or
 * `captionEnd`, `narrationEnd`), the same keys at the top of render-receipt.json,
 * caption-alignment.json {aligned:[{end}]} or captions.json {cues:[{end}]}, then an .srt/.vtt named
 * for the final (or the folder's only one). All in seconds. Undefined means: fall back to silence.
 */
export function captionTimingFromFolder(folder: string, finalName?: string): CaptionTiming | undefined {
  const rec = existsSync(path.join(folder, 'record.json')) ? numberKey((readJson(path.join(folder, 'record.json')) as { final?: unknown } | undefined)?.final, CAPTION_END_KEYS) : undefined;
  if (rec) return { end: rec.value, source: `record.json final.${rec.key}` };
  const rr = existsSync(path.join(folder, 'render-receipt.json')) ? numberKey(readJson(path.join(folder, 'render-receipt.json')), CAPTION_END_KEYS) : undefined;
  if (rr) return { end: rr.value, source: `render-receipt.json ${rr.key}` };
  for (const name of ['caption-alignment.json', 'captions.json']) {
    const f = path.join(folder, name);
    if (!existsSync(f)) continue;
    const j = readJson(f) as { aligned?: Array<{ end: number }>; cues?: Array<{ end: number }> } | undefined;
    const ends = (j?.aligned ?? j?.cues ?? []).map((c) => c.end).filter((x) => Number.isFinite(x));
    if (ends.length) return { end: Math.max(...ends), source: name };
  }
  const subs = readdirSync(folder).filter((f) => /\.(srt|vtt)$/i.test(f));
  const base = finalName ? finalName.replace(/\.mp4$/i, '').toLowerCase() : undefined;
  const named = subs.filter((f) => base && f.replace(/\.(srt|vtt)$/i, '').toLowerCase() === base);
  const pick = named.length === 1 ? named[0] : subs.length === 1 ? subs[0] : undefined;
  if (pick) {
    const end = lastCueEnd(readFileSync(path.join(folder, pick), 'utf8'));
    if (end !== undefined) return { end, source: pick };
  }
  return undefined;
}

export function finalHold(mp4: string, opts: { caption?: CaptionTiming; minHold?: number } = {}): CheckResult {
  const duration = durationOf(mp4);
  const usable = opts.caption && Number.isFinite(opts.caption.end) && opts.caption.end >= 0 && opts.caption.end <= duration + 0.25;
  if (usable) return evaluateFinalHold(duration, [], opts.caption, opts.minHold); // timing decides; the audio is not read
  const hasAudio = ff('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', mp4]).stdout.toString().trim() !== '';
  if (!hasAudio) {
    const r = evaluateFinalHold(duration, [{ start: 0 }], opts.caption, opts.minHold);
    return { ...r, passed: false, method: 'none', detail: 'no audio stream and no usable caption timing, so the end of narration cannot be measured' };
  }
  const r = ff('ffmpeg', ['-i', mp4, '-vn', '-af', 'silencedetect=noise=-38dB:d=0.15', '-f', 'null', '-']);
  if (r.status !== 0) throw new Error(`ffmpeg could not analyse the audio of ${mp4}`);
  return evaluateFinalHold(duration, parseSilences(r.stderr), opts.caption, opts.minHold);
}

// ---------- raw frame sampling ----------

export interface Gray { w: number; h: number; frames: Uint8Array[] }

/** Decode `fps` frames per second (or one frame at `at` seconds) to grayscale at w x h. */
export function sampleGray(mp4: string, filter: string, w: number, h: number, inArgs: string[] = [], outArgs: string[] = []): Gray {
  const r = ff('ffmpeg', [...inArgs, '-i', mp4, '-vf', `${filter},scale=${w}:${h}:flags=area,format=gray`, '-an', ...outArgs, '-f', 'rawvideo', '-']);
  if (r.status !== 0 || !r.stdout.length) throw new Error(`ffmpeg could not decode frames from ${mp4}`);
  const n = Math.floor(r.stdout.length / (w * h));
  const frames: Uint8Array[] = [];
  for (let i = 0; i < n; i++) frames.push(new Uint8Array(r.stdout.subarray(i * w * h, (i + 1) * w * h)));
  return { w, h, frames };
}

const mean = (a: ArrayLike<number>): number => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]!; return s / a.length; };
const stdev = (a: ArrayLike<number>): number => { const m = mean(a); let s = 0; for (let i = 0; i < a.length; i++) s += (a[i]! - m) ** 2; return Math.sqrt(s / a.length); };

// ---------- (b) coverFrame ----------

export const COVER = { minDetail: 12, maxChange: 40 };

/**
 * Pure. Frame 0 is the cover. It fails when it is near-blank (grayscale standard deviation under
 * `minDetail`) or when it differs so much from the frame at 0.5 s (mean absolute difference over
 * `maxChange`, on 0..255) that it was captured mid-transition.
 */
export function evaluateCoverFrame(f0: Uint8Array, f05: Uint8Array, limits = COVER): CheckResult {
  const detail0 = stdev(f0);
  let diff = 0; for (let i = 0; i < f0.length; i++) diff += Math.abs(f0[i]! - f05[i]!);
  diff /= f0.length;
  const blank = detail0 < limits.minDetail, moving = diff > limits.maxChange;
  const reasons = [blank ? `near-blank (detail ${detail0.toFixed(1)} < ${limits.minDetail})` : '', moving ? `mid-transition (change vs 0.5 s ${diff.toFixed(1)} > ${limits.maxChange})` : ''].filter(Boolean);
  return {
    check: 'coverFrame', passed: !blank && !moving, category: 'cover_frame_incomplete', dimension: 'hook', severity: 'major', timestampSec: 0,
    detail: reasons.length ? `frame 0 is ${reasons.join(' and ')}` : `frame 0 has detail ${detail0.toFixed(1)} and changes ${diff.toFixed(1)} by 0.5 s`,
    requestedFix: 'Make frame 0 a finished, self-explanatory frame (full title or subject in view, no half-drawn elements), since it is the cover.',
  };
}

export function coverFrame(mp4: string): CheckResult {
  const w = 108, h = 192;
  const a = sampleGray(mp4, 'null', w, h, [], ['-frames:v', '1']);
  const b = sampleGray(mp4, 'null', w, h, ['-ss', '0.5'], ['-frames:v', '1']);
  if (!a.frames[0] || !b.frames[0]) throw new Error('could not read frame 0 and the 0.5 s frame');
  return evaluateCoverFrame(a.frames[0], b.frames[0]);
}

// ---------- (c) frameUse ----------

export const FRAME_USE = { block: 6, flatStdev: 3.5, bgTolerance: 12, emptyFraction: 0.4, filmFraction: 0.5 };

/** Pure. Fraction of the lower half of one frame that is flat background (blocks of one level, same as the lower half's dominant level). */
export function emptyLowerHalf(frame: Uint8Array, w: number, h: number, lim = FRAME_USE): number {
  const y0 = Math.floor(h / 2);
  const hist = new Array<number>(32).fill(0);
  for (let y = y0; y < h; y++) for (let x = 0; x < w; x++) hist[frame[y * w + x]! >> 3]!++;
  const top = hist.indexOf(Math.max(...hist));
  const modeLevel = top * 8 + 4;
  let flat = 0, total = 0;
  for (let by = y0; by + lim.block <= h; by += lim.block) {
    for (let bx = 0; bx + lim.block <= w; bx += lim.block) {
      const px: number[] = [];
      for (let y = by; y < by + lim.block; y++) for (let x = bx; x < bx + lim.block; x++) px.push(frame[y * w + x]!);
      total++;
      if (stdev(px) <= lim.flatStdev && Math.abs(mean(px) - modeLevel) <= lim.bgTolerance) flat++;
    }
  }
  return total ? flat / total : 0;
}

/** Pure. Fails when more than `emptyFraction` of the lower half is flat background in more than `filmFraction` of the sampled frames. */
export function evaluateFrameUse(g: Gray, lim = FRAME_USE): CheckResult {
  const fr = g.frames.map((f) => emptyLowerHalf(f, g.w, g.h, lim));
  const bad = fr.filter((x) => x > lim.emptyFraction).length;
  const share = fr.length ? bad / fr.length : 0;
  const worst = fr.length ? Math.max(...fr) : 0;
  return {
    check: 'frameUse', passed: share <= lim.filmFraction, category: 'empty_frame_area', dimension: 'craft', severity: 'major',
    detail: `${bad} of ${fr.length} sampled frames (${(share * 100).toFixed(0)} percent) leave over ${(lim.emptyFraction * 100).toFixed(0)} percent of the lower half as flat background (worst ${(worst * 100).toFixed(0)} percent; limit ${(lim.filmFraction * 100).toFixed(0)} percent of frames)`,
    requestedFix: 'Use the lower half of the frame: move content down or enlarge it, or add subject matter, so no more than about 40 percent of the lower half is empty background through most of the film.',
  };
}

export function frameUse(mp4: string): CheckResult {
  return evaluateFrameUse(sampleGray(mp4, 'fps=1', 108, 192));
}

// ---------- (d) dashes ----------

const DASH = /[–—―]/;

export interface DashHit { file: string; line: number; text: string }

/** Pure. Every line of `text` that holds an en dash, em dash or horizontal bar. */
export function findDashes(text: string, file: string): DashHit[] {
  return text.split('\n').flatMap((l, i) => (DASH.test(l) ? [{ file, line: i + 1, text: l.trim().slice(0, 100) }] : []));
}

/** The text a viewer reads or hears, gathered from a final folder: post.txt, narration-script.txt, caption files, and the record's visible copy. */
export function dashSources(folder: string): Array<{ file: string; text: string }> {
  const out: Array<{ file: string; text: string }> = [];
  for (const name of readdirSync(folder)) {
    if (/^(post|narration-script)\.txt$/.test(name) || /\.(srt|vtt)$/i.test(name) || /^captions?.*\.json$/i.test(name)) out.push({ file: name, text: readFileSync(path.join(folder, name), 'utf8') });
  }
  const rec = path.join(folder, 'record.json');
  if (existsSync(rec)) {
    try {
      const r = JSON.parse(readFileSync(rec, 'utf8')) as { disclosures?: { editorial?: { visibleCopy?: string[]; script?: Array<{ text: string }> } }; posts?: Record<string, { text?: string }> };
      const ed = r.disclosures?.editorial;
      if (ed?.visibleCopy) out.push({ file: 'record.json#visibleCopy', text: ed.visibleCopy.join('\n') });
      if (ed?.script) out.push({ file: 'record.json#script', text: ed.script.map((s) => s.text).join('\n') });
      for (const [k, p] of Object.entries(r.posts ?? {})) if (p.text) out.push({ file: `record.json#posts.${k}`, text: p.text });
    } catch { /* not valid JSON: the QA stage owns that */ }
  }
  return out;
}

export function evaluateDashes(sources: Array<{ file: string; text: string }>): CheckResult {
  const hits = sources.flatMap((s) => findDashes(s.text, s.file));
  return {
    check: 'dashes', passed: hits.length === 0, category: 'other', dimension: 'brand', severity: 'major',
    detail: hits.length ? `em or en dash in ${hits.map((h) => `${h.file}:${h.line}`).join(', ')}` : `no em or en dashes in ${sources.length} text sources`,
    requestedFix: 'Replace every em or en dash with a comma, colon, full stop or the word "to" (house rule: no em or en dashes in post text, narration or captions).',
  };
}

export const dashes = (folder: string): CheckResult => evaluateDashes(dashSources(folder));

/** Run all four on one final folder. `file` overrides which MP4 is the current final (see pickFinalFile). */
export function runChecks(folder: string, file?: string): { mp4: string; picked: PickedFinal; results: CheckResult[] } {
  const picked = pickFinalFile(folder, file);
  const mp4 = path.join(folder, picked.name);
  return { mp4, picked, results: [finalHold(mp4, { caption: captionTimingFromFolder(folder, picked.name) }), coverFrame(mp4), frameUse(mp4), dashes(folder)] };
}
