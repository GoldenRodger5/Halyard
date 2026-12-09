/**
 * Prevention checks for what a viewer READS in the finished asset, added after the independent
 * review of 2026-12-08 found defects the first four checks could not see: "11/2 cups" typeset for
 * "1 1/2 cups" and an en dash inside captured UI. `dashes` reads text files; these read pixels.
 *
 *  - visibleText:    OCR of sampled frames or slides; dashes, broken mixed fractions, forbidden phrases.
 *  - disclosureSize: OCR of the end card; the disclosure line must be there and at least 34 px tall.
 *  - slideFrameUse:  the still-image form of frameUse, one verdict per slide.
 *  - xPosts:         numbered text posts: length, links, dashes, hashtags, claim map.
 *
 * Every OCR finding says "OCR, verify by eye": OCR is noisy, so the matched text and the raw line
 * are printed for a person to judge. The evaluators are pure (they take OCR output); the wrappers
 * decode frames with ffmpeg and read them with the repo's OCR helpers (see ocr.ts).
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { FRAME_USE, type CheckResult, durationOf, emptyLowerHalf, ff, sampleGray } from './checks.js';
import { type OcrLine, type OcrRead, ocrPngFile, pngSize, withTempDir } from './ocr.js';
import type { Category, Dimension, Severity } from './schema.js';

/** One image the OCR read: a video frame (with its time) or a slide (with its file name). */
export interface OcrFrame {
  label: string;
  timestampSec?: number;
  width: number;
  reads: OcrRead[];
}

/** minConf: a word or line below it is ignored. minDashConf: a lone dash glyph is the noisiest thing OCR reads (photo grain, icons), so it and both its neighbours must clear this higher bar. */
export const VISIBLE_TEXT = { minConf: 35, minDashConf: 50 };
export const DISCLOSURE = { minPx: 34, refWidth: 1080, minConf: 25, keyword: /synthetic|recorded/i };

// ---------- forbidden phrases ----------

export const DEFAULT_PHRASES_FILE = new URL('./forbidden-phrases.json', import.meta.url).pathname;

/** The phrase list: `file`, else $HALYARD_FORBIDDEN_PHRASES, else the seeded forbidden-phrases.json next to this file. */
export function loadForbiddenPhrases(file?: string): string[] {
  const f = file ?? process.env.HALYARD_FORBIDDEN_PHRASES ?? DEFAULT_PHRASES_FILE;
  if (!existsSync(f)) throw new Error(`forbidden phrase list not found: ${f}`);
  const j = JSON.parse(readFileSync(f, 'utf8')) as { phrases?: unknown };
  if (!Array.isArray(j.phrases) || j.phrases.some((p) => typeof p !== 'string' || !p.trim())) throw new Error(`${f} must hold {"phrases": [non-empty strings]}`);
  return (j.phrases as string[]).map((p) => p.trim());
}

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Pure. Whole-word, case-insensitive; a space in a phrase also matches a hyphen ("allergy safe" finds "allergy-safe"). */
export function phraseMatches(text: string, phrase: string): string | undefined {
  const body = phrase.trim().split(/[\s-]+/).map(escapeRe).join('[\\s-]+');
  return text.match(new RegExp(`(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])`, 'iu'))?.[0];
}

// ---------- visibleText ----------

const DASH_CHARS = /[–—―]/;
/** A word that is only dash-like glyphs (hyphen, en or em dash, minus sign). */
const LONE_DASH = /^[-–—―−]+$/;
const FLAT_DASH = 3;
/** A dash glyph with a letter or digit on BOTH sides inside one word ("23–29", "word—word"). A trailing or leading dash ("4—" for the arrow in "serves 4 → 6", "—S") is OCR noise on arrows, icons and art. */
const ATTACHED_DASH = /[\p{L}\p{N}][–—―][\p{L}\p{N}]/u;
/** A real word or number: two or more letters or digits in a row. */
const TEXTUAL = /[\p{L}\p{N}]{2,}/u;

/**
 * Pure. Broken mixed fractions in one token or line: a whole number with no space before a slash
 * fraction, "11/2" for "1 1/2", "21/4" for "2 1/4", "13/4" for "1 3/4". It needs a proper fraction
 * after the first digit (numerator below denominator, denominator 2 to 9), so real fractions ("1/2",
 * "3/4"), mixed numbers with their space ("1 1/2", "2 1/4"), unicode fractions, ratios such as "9/16"
 * and longer numbers do not match. A date such as "12/4" does, which is why a person verifies by eye.
 */
export function brokenFractions(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/(?<![\d/.,:])([1-9])([1-9])\/([2-9])(?![\d/])/g)) {
    if (Number(m[2]) < Number(m[3])) out.push(m[0]);
  }
  return out;
}

export type TextHitKind = 'dash' | 'broken fraction' | 'forbidden phrase';

export interface TextHit {
  kind: TextHitKind;
  match: string;
  rawLine: string;
  where: string;
  timestampSec?: number;
  conf: number;
  pass: string;
}

const clip = (l: OcrLine): string => (l.text.length <= 120 ? l.text : `${l.text.slice(0, 117)}...`);

/** Pure. Every dash, broken fraction and forbidden phrase one frame's OCR reads show, at or above `minConf` (the word's confidence; the line's for a phrase). */
export function findTextHits(frame: OcrFrame, phrases: string[], minConf = VISIBLE_TEXT.minConf): TextHit[] {
  const hits: TextHit[] = [];
  for (const read of frame.reads) {
    for (const line of read.lines) {
      const base = { rawLine: clip(line), where: frame.label, ...(frame.timestampSec !== undefined ? { timestampSec: frame.timestampSec } : {}), pass: read.pass };
      const hasPlus = line.words.some((x) => x.text === '+');
      line.words.forEach((w, i) => {
        if (w.conf < minConf) return;
        if (LONE_DASH.test(w.text)) {
          // Tesseract reads an en dash as "-", a middle dot as "-" and a stepper's minus or an icon as "—". Only a FLAT
          // lone glyph (box at least 3 times wider than tall: a dot is square, an icon is tall) with a word on each
          // side, all read with confidence, counts, and a line with a stepper's "+" is a control, not prose.
          const prev = line.words[i - 1], next = line.words[i + 1];
          if (prev && next && !hasPlus && TEXTUAL.test(prev.text) && TEXTUAL.test(next.text) && Math.min(w.conf, prev.conf, next.conf) >= Math.max(minConf, VISIBLE_TEXT.minDashConf) && w.w / Math.max(1, w.h) >= FLAT_DASH) hits.push({ ...base, kind: 'dash', match: `${prev.text} ${w.text} ${next.text}`, conf: Math.round(w.conf) });
        } else if (ATTACHED_DASH.test(w.text)) hits.push({ ...base, kind: 'dash', match: w.text, conf: Math.round(w.conf) });
        for (const f of brokenFractions(w.text)) hits.push({ ...base, kind: 'broken fraction', match: f, conf: Math.round(w.conf) });
      });
      if (line.conf >= minConf) for (const p of phrases) { const m = phraseMatches(line.text, p); if (m) hits.push({ ...base, kind: 'forbidden phrase', match: m, conf: Math.round(line.conf) }); }
    }
  }
  return hits;
}

const fmtSec = (t: number) => `${Number.isInteger(t) ? t : t.toFixed(1)} s`;

/** Pure. One result for a whole film or carousel: hits grouped by kind and matched text, with where each was seen and the raw OCR line. */
export function evaluateVisibleText(frames: OcrFrame[], phrases: string[], minConf = VISIBLE_TEXT.minConf): CheckResult {
  const hits = frames.flatMap((f) => findTextHits(f, phrases, minConf));
  const groups = new Map<string, { hit: TextHit; wheres: string[] }>();
  for (const h of hits) {
    const k = `${h.kind}|${h.match}|${h.rawLine}`;
    const g = groups.get(k) ?? { hit: h, wheres: [] };
    const w = h.timestampSec !== undefined ? fmtSec(h.timestampSec) : h.where;
    if (!g.wheres.includes(w)) g.wheres.push(w);
    groups.set(k, g);
  }
  // The same defect read by two OCR passes, or in two lines of one frame, is one finding: collapse on kind + match + place.
  const seen = new Set<string>();
  const unique = [...groups.values()].filter(({ hit, wheres }) => { const k = `${hit.kind}|${hit.match}|${wheres.join(',')}`; if (seen.has(k)) return false; seen.add(k); return true; });
  const kinds = new Set(unique.map((g) => g.hit.kind));
  const phraseOnly = unique.length > 0 && kinds.size === 1 && kinds.has('forbidden phrase');
  const dashOnly = unique.length > 0 && kinds.size === 1 && kinds.has('dash');
  const fraction = kinds.has('broken fraction');
  const category: Category = phraseOnly ? 'overstated_claim' : 'other';
  const dimension: Dimension = dashOnly ? 'brand' : 'truth';
  const severity: Severity = fraction ? 'blocker' : 'major';
  const label = (k: TextHitKind, m: string) => (k === 'dash' ? (/ [-–—−] /.test(m) ? 'spaced dash (OCR reads an en dash as a hyphen)' : 'em or en dash') : k === 'broken fraction' ? 'broken mixed fraction (a missing space)' : 'forbidden phrase');
  const shown = unique.slice(0, 8).map(({ hit, wheres }) => `${label(hit.kind, hit.match)} "${hit.match}" at ${wheres.slice(0, 4).join(', ')}${wheres.length > 4 ? ` and ${wheres.length - 4} more` : ''} (${hit.pass}, confidence ${hit.conf}, raw OCR line: "${hit.rawLine}")`);
  const first = unique[0]?.hit.timestampSec;
  return {
    check: 'visibleText', passed: unique.length === 0, category, dimension, severity, ...(first !== undefined ? { timestampSec: first } : {}),
    detail: unique.length
      ? `OCR, verify by eye. ${unique.length} match${unique.length === 1 ? '' : 'es'} in on-screen text: ${shown.join('; ')}${unique.length > 8 ? `; and ${unique.length - 8} more` : ''}`
      : `no em or en dash, broken mixed fraction or forbidden phrase in the OCR of ${frames.length} ${frames.some((f) => f.timestampSec !== undefined) ? 'sampled frames' : 'slides'} (OCR is noisy: a pass here means nothing was read, not that the text is clean)`,
    requestedFix: 'Fix the on-screen text at the places named: typeset mixed fractions with their space ("1 1/2") or as "1½", crop or redraw captured UI that holds an em or en dash, and remove any phrase from the forbidden list. Then re-render.',
  };
}

// ---------- disclosureSize ----------

/** Pure. The estimated pixel height of one OCR line on a `refWidth`-wide frame: the 75th percentile word box height, so short words without ascenders do not pull it down. */
export function lineHeightPx(line: OcrLine, frameWidth: number, refWidth = DISCLOSURE.refWidth): number {
  const hs = line.words.map((w) => w.h).filter((h) => h >= 6).sort((a, b) => a - b);
  if (!hs.length) return 0;
  return hs[Math.floor((hs.length - 1) * 0.75)]! * (refWidth / frameWidth);
}

/**
 * Pure. The disclosure on the end card: a line containing "synthetic" or "recorded" must be found,
 * and its height must be at least `minPx` on a 1080-wide frame. The estimate is the median over every recognised disclosure line
 * of every OCR pass of every end-card frame: a pass that merges two boxes reads too tall and one that clips reads too short, and the median ignores both. The estimate is the height of the
 * recognised word boxes (ascender to descender), a proxy for type size rather than the CSS size.
 */
export function evaluateDisclosureSize(frames: OcrFrame[], lim = DISCLOSURE): CheckResult {
  const lines: Array<{ px: number; text: string }> = [];
  for (const f of frames) {
    for (const r of f.reads) for (const l of r.lines) {
      if (l.conf < lim.minConf || !lim.keyword.test(l.text)) continue;
      const px = lineHeightPx(l, f.width, lim.refWidth);
      if (px > 0) lines.push({ px, text: l.text });
    }
  }
  const base = { check: 'disclosureSize' as const, dimension: 'craft' as Dimension, severity: 'major' as Severity, timestampSec: frames[0]?.timestampSec };
  const fix = `Set the disclosure line (the "synthetic" or "recorded" wording) on the end card at ${lim.minPx} px or more on a ${lim.refWidth}-wide frame, held for the whole end card.`;
  if (!lines.length) {
    return { ...base, passed: false, category: 'text_too_small', detail: `OCR, verify by eye. no disclosure line (text containing "synthetic" or "recorded") was read on the end card in ${frames.length} frames of the last second, so its size cannot be confirmed; it is missing or too small to read`, requestedFix: fix };
  }
  const px = lines.map((p) => p.px).sort((a, b) => a - b);
  const median = px[Math.floor((px.length - 1) / 2)]!;
  const passed = median >= lim.minPx;
  return {
    ...base, passed, category: 'text_too_small',
    detail: `OCR, verify by eye. disclosure line is about ${median.toFixed(0)} px tall on a ${lim.refWidth}-wide frame (limit ${lim.minPx} px; word-box height, median of ${lines.length} recognised disclosure lines over ${frames.length} end-card frames); raw OCR line: "${lines[0]!.text.slice(0, 120)}"`,
    requestedFix: fix,
  };
}

// ---------- still-image frameUse ----------

export interface SlideGray { name: string; frame: Uint8Array; w: number; h: number }

/** Pure. A slide is flagged when over `emptyFraction` of its lower half is flat background; the check fails when any slide is flagged. */
export function evaluateSlideFrameUse(slides: SlideGray[], lim = FRAME_USE): CheckResult {
  const rows = slides.map((s) => ({ name: s.name, empty: emptyLowerHalf(s.frame, s.w, s.h, lim) }));
  const bad = rows.filter((r) => r.empty > lim.emptyFraction);
  return {
    check: 'frameUse', passed: bad.length === 0, category: 'empty_frame_area', dimension: 'craft', severity: 'major',
    detail: bad.length
      ? `${bad.length} of ${rows.length} slides leave over ${(lim.emptyFraction * 100).toFixed(0)} percent of the lower half as flat background: ${bad.map((b) => `${b.name} ${(b.empty * 100).toFixed(0)} percent`).join(', ')}`
      : `no slide of ${rows.length} leaves over ${(lim.emptyFraction * 100).toFixed(0)} percent of its lower half as flat background (worst ${(Math.max(0, ...rows.map((r) => r.empty)) * 100).toFixed(0)} percent)`,
    requestedFix: 'Use the lower half of each slide named: scale the type and content up or move it down so no more than about 40 percent of the lower half is empty background.',
  };
}

/**
 * The slides of a folder. `record.json` `final.slides` (base names, with or without `.png`) names the CURRENT set,
 * the way `final.file` names the current MP4, so a `-v2` slide set can sit beside the `v1` files without both being
 * checked. A listed slide that is not on disk is dropped here and the folder then fails on the missing file by name
 * elsewhere (`missingSlides`). With no `final.slides`, every top-level .png is a slide, as before.
 */
export const slidesOf = (folder: string): string[] => {
  const all = readdirSync(folder).filter((f) => /\.png$/i.test(f)).sort();
  const named = declaredSlides(folder);
  if (!named) return all;
  return named.filter((n) => all.includes(n));
};

/** `final.slides` from record.json as file names ending in .png, or null when the record does not declare any. */
export function declaredSlides(folder: string): string[] | null {
  const file = path.join(folder, 'record.json');
  if (!existsSync(file)) return null;
  try {
    const slides = (JSON.parse(readFileSync(file, 'utf8')) as { final?: { slides?: unknown } }).final?.slides;
    if (!Array.isArray(slides) || !slides.length || !slides.every((x) => typeof x === 'string')) return null;
    return (slides as string[]).map((n) => path.basename(n).replace(/(\.png)?$/i, '.png'));
  } catch { return null; }
}

export function slideFrameUse(folder: string): CheckResult {
  const w = 108;
  const slides = slidesOf(folder).map((name) => {
    const { width, height } = pngSize(readFileSync(path.join(folder, name)));
    const h = Math.max(12, Math.round((w * height) / width));
    const g = sampleGray(path.join(folder, name), 'null', w, h, [], ['-frames:v', '1']);
    if (!g.frames[0]) throw new Error(`could not decode ${name}`);
    return { name, frame: g.frames[0], w, h };
  });
  return evaluateSlideFrameUse(slides);
}

// ---------- OCR of real files ----------

const frameOf = (file: string, label: string, timestampSec?: number): OcrFrame => {
  const page = ocrPngFile(file);
  return { label, ...(timestampSec !== undefined ? { timestampSec } : {}), width: page.width, reads: page.reads };
};

/** Length of the VIDEO stream: the container (and so durationOf) can run past the picture when the audio is longer. */
export function videoDuration(mp4: string): number {
  const r = ff('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', mp4]);
  const d = Number(r.stdout.toString().trim());
  return Number.isFinite(d) && d > 0 ? d : durationOf(mp4);
}

/**
 * One frame about `fromEnd` seconds before the end of the video stream. A seek past the last frame
 * writes nothing and exits 0, so when the file is empty the seek backs off by 0.1 s and tries again.
 */
function grab(mp4: string, dir: string, vdur: number, fromEnd: number, name: string): { file: string; at: number } {
  const out = path.join(dir, name);
  for (let back = fromEnd; back <= fromEnd + 0.6; back += 0.1) {
    const at = Math.max(0, vdur - back);
    ff('ffmpeg', ['-y', '-ss', at.toFixed(3), '-i', mp4, '-an', '-frames:v', '1', out]);
    if (existsSync(out)) return { file: out, at: Number(at.toFixed(2)) };
  }
  throw new Error(`ffmpeg could not read a frame near ${fromEnd.toFixed(2)} s before the end of ${mp4}`);
}

/** Frames of the current final: one per second from 0, plus the last frame. */
export function visibleTextVideo(mp4: string, phrases: string[]): CheckResult {
  const duration = videoDuration(mp4);
  return withTempDir((dir) => {
    const r = ff('ffmpeg', ['-y', '-i', mp4, '-an', '-vf', 'fps=1', path.join(dir, 'f%04d.png')]);
    if (r.status !== 0) throw new Error(`ffmpeg could not decode frames from ${mp4}`);
    const frames = readdirSync(dir).filter((f) => /^f\d{4}\.png$/.test(f)).sort().map((f, i) => frameOf(path.join(dir, f), `t=${i}s`, i));
    const last = grab(mp4, dir, duration, 0.07, 'last.png');
    frames.push(frameOf(last.file, `t=${last.at}s`, last.at));
    return evaluateVisibleText(frames, phrases);
  });
}

/** Three frames of the last second (0.9, 0.5 and 0.1 s before the end): the end card. */
export function disclosureSizeVideo(mp4: string): CheckResult {
  const duration = videoDuration(mp4);
  return withTempDir((dir) => {
    const frames = [0.9, 0.5, 0.1].map((back, i) => { const g = grab(mp4, dir, duration, back, `end${i}.png`); return frameOf(g.file, `t=${g.at}s`, g.at); });
    return evaluateDisclosureSize(frames);
  });
}

export function visibleTextSlides(folder: string, phrases: string[]): CheckResult {
  return evaluateVisibleText(slidesOf(folder).map((name) => frameOf(path.join(folder, name), name)), phrases);
}

// ---------- xPosts ----------

export const X_POSTS = { maxChars: 279, linkChars: 23, maxLinks: 1, maxHashtags: 1 };

export interface NumberedPost { id: string; text: string }

/** Pure. `[x01] text` blocks, in order; a post runs to the next `[xNN]` marker. */
export function parseNumberedPosts(text: string): NumberedPost[] {
  const marks = [...text.matchAll(/^\[(x\d+)\][ \t]*/gm)];
  return marks.map((m, i) => ({ id: m[1]!, text: text.slice(m.index! + m[0].length, marks[i + 1]?.index ?? text.length).trim() }));
}

export interface PostReport { id: string; characters: number; problems: string[]; claimProblem: boolean }

/** Pure. Per post: length under 280 ("{link}" counts as the 23 characters X gives a URL), at most one {link}, no em or en dash, at most one hashtag, and a claim id in record.json `claimMap`. */
export function checkXPosts(postsText: string, record: unknown, lim = X_POSTS): PostReport[] {
  const claimMap = Array.isArray((record as { claimMap?: unknown } | undefined)?.claimMap) ? ((record as { claimMap: Array<{ post?: unknown; claims?: unknown }> }).claimMap) : undefined;
  return parseNumberedPosts(postsText).map((p) => {
    const problems: string[] = [];
    const links = (p.text.match(/\{link\}/g) ?? []).length;
    const characters = [...p.text.replace(/\{link\}/g, 'x'.repeat(lim.linkChars))].length;
    if (characters > lim.maxChars) problems.push(`${characters} characters (limit ${lim.maxChars})`);
    if (links > lim.maxLinks) problems.push(`${links} {link} placeholders (limit ${lim.maxLinks})`);
    if (DASH_CHARS.test(p.text)) problems.push('em or en dash');
    const tags = (p.text.match(/(?:^|[\s(])#[\p{L}\p{N}_]+/gu) ?? []).length;
    if (tags > lim.maxHashtags) problems.push(`${tags} hashtags (limit ${lim.maxHashtags})`);
    let claimProblem = false;
    if (!claimMap) { problems.push('record.json has no claimMap array'); claimProblem = true; } else {
      const entry = claimMap.find((e) => e && e.post === p.id);
      const ids = Array.isArray(entry?.claims) ? (entry!.claims as unknown[]).filter((c): c is string => typeof c === 'string' && /^C\d+$/.test(c)) : [];
      if (!entry) { problems.push('no claimMap entry'); claimProblem = true; } else if (!ids.length) { problems.push('claimMap entry holds no claim id (C1, C2, ...)'); claimProblem = true; }
    }
    return { id: p.id, characters, problems, claimProblem };
  });
}

export function evaluateXPosts(postsText: string, record: unknown): CheckResult {
  const reports = checkXPosts(postsText, record);
  const bad = reports.filter((r) => r.problems.length);
  const claimOnly = bad.length > 0 && bad.every((r) => r.problems.every((x) => /claimMap|claim id/.test(x)));
  const perPost = reports.map((r) => (r.problems.length ? `${r.id} FAIL (${r.problems.join(', ')})` : `${r.id} ok (${r.characters} chars)`)).join('; ');
  return {
    check: 'xPosts', passed: reports.length > 0 && bad.length === 0, category: claimOnly ? 'thin_sourcing' : 'other', dimension: claimOnly ? 'truth' : 'brand', severity: 'major',
    detail: reports.length ? `${bad.length} of ${reports.length} posts fail: ${perPost}` : 'post.txt holds no numbered posts ([x01] ...)',
    requestedFix: 'Fix each failing post: keep it under 280 characters ({link} counts 23), one {link} at most, no em or en dash, at most one hashtag, and give it a claimMap entry in record.json naming the evidence-pack claim ids it rests on.',
  };
}

export function xPosts(folder: string): CheckResult {
  const post = path.join(folder, 'post.txt');
  if (!existsSync(post)) throw new Error(`${folder} has no post.txt`);
  const rec = path.join(folder, 'record.json');
  let record: unknown;
  try { record = existsSync(rec) ? JSON.parse(readFileSync(rec, 'utf8')) : undefined; } catch { record = undefined; }
  return evaluateXPosts(readFileSync(post, 'utf8'), record);
}

/** A folder of numbered posts: no video, no slide, and a post.txt with `[x01]` markers. */
export function hasNumberedPosts(folder: string): boolean {
  const post = path.join(folder, 'post.txt');
  return existsSync(post) && parseNumberedPosts(readFileSync(post, 'utf8')).length > 0;
}
