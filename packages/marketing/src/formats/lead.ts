/**
 * H2 lead films for RecipeFix: intro, trivia episode, long-form story.
 * 1080x1920, 30 fps, burned captions, local narration (macOS `say`, $0).
 *
 *   beats (lines + scene) -> per-line narration -> timeline -> LeadFilm props ->
 *   render + loudnorm -> QA (delivery, continuity, caption read-back, copy and
 *   truth rules, ASR, loudness) -> delivery folder
 *
 * Truth rules (coordinator, 2026-12-02): product UI only from real build-140 native
 * captures; the trivia pictures are original SVG; no diet count, rating, user count,
 * price, intake claim or medical claim; a photo in a capture is masked, never shown.
 */
import { createHash } from 'node:crypto';
import { requireFormatOwner, type BrandId } from '../brandKit.js';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { forbiddenMatches, type GateCheck } from '../copyGate.js';
import { forbiddenClaims, loadKnowledgePack } from '../knowledge.js';
import { loadIdeas } from '../runContext.js';
import { FPS, check, contactSheet, continuityChecks, duration, frameAt, humanTextProblems, loudnessChecked, openStudio, probe, qaFrame, relRepo, renderStills, renderVideo, runCost, transcriptCheck, writeJson, type StudioRecord } from '../studio.js';
import type { LeadCaption, LeadImage, LeadPen, LeadProps, LeadScene } from '../../video/lead/types.js';

export const PHOTO_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'assets', 'photos');
const CAPTURES = '/Volumes/T9/RecipeFix-Launch/native140-capture-20261129/native-captures';
export const DELIVER_ROOT = '/Volumes/T9/Halyard-media/h2-20261202';
export const VOICE = { name: 'Samantha', rate: 170 };

/** 9:16 platform safe area for these films: clear of the top bar and the bottom 360 px of reel/short UI. */
export const LEAD_SAFE = { x0: 120, y0: 270, x1: 900, y1: 1560 };

export type FilmId = 'intro' | 'trivia' | 'story';

/** Crops of the nine real captures: [file, top, height] at the capture's native 1206 px width. */
const CROPS: Record<string, { file: string; top: number; h: number; left?: number; w?: number; mask?: Array<[number, number, number, number]> }> = {
  adapt: { file: 'adapt', top: 250, h: 1400 },
  parmesan: { file: 'parmesan', top: 790, h: 1640 },
  method: { file: 'method', top: 175, h: 2447 },
  // the dish photo on the plan card is replaced by a drawn plate: a recipe image is not ours to show
  plan: { file: 'plan', top: 400, h: 1250, mask: [[78, 655, 322, 326]] },
  grocery: { file: 'grocery', top: 440, h: 1260 },
  cook: { file: 'cook', top: 150, h: 1500 },
  cwai: { file: 'cwai', top: 1200, h: 460, left: 40, w: 1126 },
};

interface BeatPen extends Omit<LeadPen, 'at'> {
  line: number;
  off?: number;
}
export type PhotoId = 'crispy-chicken-parmesan' | 'garlic-shrimp-spaghetti' | 'chicken-tikka-masala' | 'lemon-herb-roast-chicken';

type SceneSpec =
  | { kind: 'title'; title: string; sub?: string; underline?: [number, number, number, number]; strike?: { old: string; now: string }; photo?: PhotoId }
  | { kind: 'shot'; crop: keyof typeof CROPS; view: { y: number; h: number }; zoom: [number, number]; focus: [[number, number], [number, number]]; pens?: BeatPen[]; beat?: string; pan?: { y: number; offLine: number }; vw?: number; plate?: PhotoId; strip?: PhotoId[]; bg?: PhotoId }
  | { kind: 'illus'; illus: 'prompt' | 'options'; revealLine?: number; photo?: PhotoId }
  | { kind: 'end'; line: string; photo?: PhotoId };
interface Beat {
  id: string;
  scene: SceneSpec;
  /** One narration clause each, short enough for a two-line caption. `*x*` is the pen colour. */
  lines: string[];
  /** Lines that are spoken but not captioned (the scene already shows the same words). */
  noCaption?: number[];
  /** Seconds of silence before a line (a thinking beat). */
  gapBefore?: Record<number, number>;
  /** The scene is at least this long (lets a capture be read). */
  minSec?: number;
  lead?: number;
  tail?: number;
}

// ── Scripts ────────────────────────────────────────────────────────────────

// The stage is centred in the safe box (y 270 to 1560); captions sit in the lower third (plate bottom 1480).
const VIEW_B = { y: 430, h: 800 };

export const INTRO: Beat[] = [
  { id: 'hook', scene: { kind: 'title', title: 'You already *have* the recipe.', photo: 'crispy-chicken-parmesan', strike: { old: '¼ cup all-purpose flour', now: '¾ cup gluten-free all-purpose flour blend' } }, lines: ['You already have the recipe.', 'It just does not fit how you eat.'], noCaption: [0], tail: 0.35 },
  { id: 'bring', scene: { kind: 'shot', crop: 'adapt', view: VIEW_B, zoom: [1.0, 1.08], focus: [[0.5, 0.3], [0.5, 0.82]], beat: 'Bring it', strip: ['crispy-chicken-parmesan', 'chicken-tikka-masala', 'lemon-herb-roast-chicken'] }, lines: ['Bring RecipeFix a website, a photo,', 'or pasted text.'], minSec: 4.2 },
  {
    id: 'rewrite',
    scene: {
      kind: 'shot', crop: 'parmesan', view: VIEW_B, zoom: [1.0, 1.06], focus: [[0.5, 0.2], [0.42, 0.8]], beat: 'Adapt', plate: 'crispy-chicken-parmesan',
      pens: [
        { kind: 'strike', line: 1, off: 6, x: 0.04, y: 0.7, w: 0.42, h: 0.035 },
        { kind: 'underline', line: 1, off: 22, x: 0.04, y: 0.735, w: 0.8, h: 0.048 },
        { kind: 'ring', line: 2, off: 4, x: 0.52, y: 0.8, w: 0.4, h: 0.05 },
      ],
    },
    lines: ['It rewrites the recipe for how you eat.', 'Here, gluten-free, for six.', 'Every change comes with a reason.'],
    minSec: 9,
  },
  {
    id: 'steps',
    scene: {
      kind: 'shot', crop: 'method', view: VIEW_B, zoom: [1.0, 1.1], focus: [[0.5, 0.08], [0.5, 0.34]], beat: 'Adapt', plate: 'crispy-chicken-parmesan',
      pens: [{ kind: 'ring', line: 2, off: 6, x: 0.13, y: 0.245, w: 0.84, h: 0.085 }],
    },
    lines: ['And it rewrites the instructions,', 'not only the swaps.', 'A full pan crowds the pieces,', 'so the instruction changes.'],
    minSec: 10,
  },
  { id: 'end', scene: { kind: 'end', line: 'Your recipe, *rewritten* for how you eat.', photo: 'crispy-chicken-parmesan' }, lines: ['Your recipe, rewritten for how you eat.'], tail: 1.6 },
];

export const TRIVIA: Beat[] = [
  { id: 'prompt', scene: { kind: 'illus', illus: 'prompt', photo: 'chicken-tikka-masala' }, lines: ['This tikka masala calls for heavy cream.', 'You want it dairy-free.', 'What do you swap in so the sauce still works?'], minSec: 7.5 },
  {
    id: 'options',
    scene: { kind: 'illus', illus: 'options', revealLine: 4 },
    lines: ['A, skim milk.', 'B, full-fat coconut milk.', 'C, water.', 'Take a second.', 'Coconut milk has the fat a sauce needs.', 'Skim milk and water just thin it out.'],
    gapBefore: { 3: 0.3, 4: 1.3 },
    minSec: 12,
  },
  {
    id: 'method',
    scene: { kind: 'shot', crop: 'cwai', vw: 1020, view: { y: 380, h: 420 }, zoom: [1.0, 1.04], focus: [[0.5, 0.3], [0.5, 0.68]], pan: { y: 850, offLine: 2 }, bg: 'chicken-tikka-masala' },
    lines: ['But the swap is only half of it.', 'RecipeFix also rewrites the step.', 'Stir it in off the heat,', 'and warm it gently.', 'Coconut milk splits at a boil.'],
    minSec: 11,
  },
  { id: 'end', scene: { kind: 'end', line: 'Swap the ingredient. *Rewrite the method.*', photo: 'chicken-tikka-masala' }, lines: ['RecipeFix rewrites both halves.'], tail: 1.6 },
];

export const STORY: Beat[] = [
  { id: 'hook', scene: { kind: 'title', title: 'One dinner. *One problem.*', sub: 'Six people. One eats gluten-free.', underline: [130, 893, 544, 885], photo: 'crispy-chicken-parmesan' }, lines: ['Monday dinner for six.', 'One of them eats gluten-free.', 'And the family favourite is breaded in flour.'], minSec: 7 },
  { id: 'find', scene: { kind: 'shot', crop: 'adapt', view: VIEW_B, zoom: [1.0, 1.05], focus: [[0.5, 0.28], [0.5, 0.8]], beat: 'Bring it', strip: ['crispy-chicken-parmesan', 'chicken-tikka-masala', 'lemon-herb-roast-chicken'] }, lines: ['Start with the recipe you already have.', 'From a website, a photo,', 'or pasted text.'], minSec: 8 },
  {
    id: 'adapt',
    scene: {
      kind: 'shot', crop: 'parmesan', view: VIEW_B, zoom: [1.0, 1.05], focus: [[0.5, 0.2], [0.42, 0.8]], beat: 'Adapt', plate: 'crispy-chicken-parmesan',
      pens: [
        { kind: 'strike', line: 1, off: 8, x: 0.04, y: 0.7, w: 0.42, h: 0.035 },
        { kind: 'underline', line: 1, off: 24, x: 0.04, y: 0.735, w: 0.8, h: 0.048 },
        { kind: 'ring', line: 3, off: 4, x: 0.52, y: 0.8, w: 0.4, h: 0.05 },
      ],
    },
    lines: ['Adapt it. Gluten-free, six servings.', 'The flour is swapped,', 'and the amounts are scaled.', 'Every change comes with a reason.'],
    minSec: 11,
  },
  {
    id: 'steps',
    scene: {
      kind: 'shot', crop: 'method', view: VIEW_B, zoom: [1.0, 1.05], focus: [[0.5, 0.1], [0.5, 0.7]], beat: 'Adapt', plate: 'crispy-chicken-parmesan',
      pens: [
        { kind: 'ring', line: 1, off: 6, x: 0.13, y: 0.245, w: 0.84, h: 0.085 },
        { kind: 'ring', line: 3, off: 6, x: 0.13, y: 0.665, w: 0.84, h: 0.075 },
      ],
    },
    lines: ['The steps change too.', 'A full pan crowds the pieces,', 'so it tells you to space them out.', 'It also has you smooth out flour lumps,', 'so the breading goes on light.'],
    minSec: 12,
  },
  { id: 'plan', scene: { kind: 'shot', crop: 'plan', view: VIEW_B, zoom: [1.0, 1.05], focus: [[0.5, 0.3], [0.5, 0.75]], beat: 'Plan', bg: 'lemon-herb-roast-chicken', strip: ['crispy-chicken-parmesan', 'garlic-shrimp-spaghetti', 'chicken-tikka-masala', 'lemon-herb-roast-chicken'], pens: [{ kind: 'underline', line: 1, off: 8, x: 0.35, y: 0.6, w: 0.48, h: 0.1 }] }, lines: ['Plan it. Put it on Monday,', 'among the other dinners', 'you chose for the week.'], minSec: 9 },
  { id: 'shop', scene: { kind: 'shot', crop: 'grocery', view: VIEW_B, zoom: [1.0, 1.05], focus: [[0.5, 0.2], [0.5, 0.6]], beat: 'Shop', pens: [{ kind: 'ring', line: 1, off: 6, x: 0.13, y: 0.1, w: 0.62, h: 0.13 }] }, lines: ['Shop. The week becomes one grocery list.', 'Here it merges two other recipes,', 'and groups it for the store.'], minSec: 9 },
  { id: 'cook', scene: { kind: 'shot', crop: 'cook', view: VIEW_B, zoom: [1.0, 1.05], focus: [[0.5, 0.25], [0.5, 0.72]], beat: 'Cook', bg: 'garlic-shrimp-spaghetti', plate: 'garlic-shrimp-spaghetti' }, lines: ['Then cook. Any recipe in your plan opens step by step.', 'Here, a different dinner,', 'with just the ingredients each step needs.'], minSec: 9 },
  { id: 'end', scene: { kind: 'end', line: 'Bring it. Adapt. Plan. Shop. *Cook.*', photo: 'crispy-chicken-parmesan' }, lines: ['Bring it. Adapt it. Plan it. Shop. Cook.'], tail: 1.0 },
];

export const FILMS: Record<FilmId, { title: string; beats: Beat[]; seconds: [number, number]; summary: string }> = {
  intro: { title: 'Introduction', beats: INTRO, seconds: [30, 40], summary: 'You already have the recipe; RecipeFix rewrites it, steps included. Real before/after of one recipe.' },
  trivia: { title: 'Trivia episode', beats: TRIVIA, seconds: [30, 45], summary: 'Substitution guess (heavy cream, dairy-free) with a reveal that explains the change to the method. Original SVG illustration.' },
  story: { title: 'Long-form story', beats: STORY, seconds: [65, 90], summary: 'One dinner, one constraint: Bring it, Adapt, Plan, Shop, Cook with real product captures.' },
};

// ── Narration ──────────────────────────────────────────────────────────────

const GAP = 0.16;
const s2f = (sec: number) => Math.round(sec * FPS);
const say = (t: string) => t.replace(/\*/g, '').replace(/RecipeFix/g, 'Recipe Fix');

interface Timed {
  beat: Beat;
  from: number;
  frames: number;
  lines: Array<{ text: string; start: number; end: number; file: string }>;
}

/** Synthesise each clause with the local voice and lay the beats out on one timeline. */
export function buildTimeline(dir: string, film: FilmId): { timed: Timed[]; total: number } {
  const vdir = path.join(dir, 'voice');
  mkdirSync(vdir, { recursive: true });
  const timed: Timed[] = [];
  let cursor = 0;
  for (const beat of FILMS[film].beats) {
    const lead = beat.lead ?? 0.25;
    const tail = beat.tail ?? 0.5;
    let t = lead;
    const lines: Timed['lines'] = [];
    for (const [i, text] of beat.lines.entries()) {
      t += beat.gapBefore?.[i] ?? 0;
      const base = path.join(vdir, `${film}-${beat.id}-${i}`);
      execFileSync('say', ['-v', VOICE.name, '-r', String(VOICE.rate), '-o', `${base}.aiff`, say(text)]);
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${base}.aiff`, '-ar', '48000', '-ac', '1', `${base}.wav`]);
      const d = duration(`${base}.wav`);
      lines.push({ text, start: t, end: t + d, file: `${base}.wav` });
      t += d + GAP;
    }
    const sec = Math.max(t - GAP + tail, beat.minSec ?? 0);
    const frames = s2f(sec);
    timed.push({ beat, from: cursor, frames, lines });
    cursor += frames;
  }
  return { timed, total: cursor };
}

function mixNarration(dir: string, timed: Timed[], total: number, out: string): void {
  const inputs: string[] = [];
  const filters: string[] = [];
  let n = 0;
  for (const tb of timed) {
    for (const l of tb.lines) {
      inputs.push('-i', l.file);
      const ms = Math.round(((tb.from / FPS) + l.start) * 1000);
      filters.push(`[${n}:a]adelay=${ms}|${ms}[a${n}]`);
      n++;
    }
  }
  const mix = `${filters.join(';')};${filters.map((_, i) => `[a${i}]`).join('')}amix=inputs=${n}:normalize=0,apad=whole_dur=${(total / FPS).toFixed(3)},atrim=0:${(total / FPS).toFixed(3)}[m]`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', mix, '-map', '[m]', '-ar', '48000', '-ac', '2', out]);
}

// ── Captures ───────────────────────────────────────────────────────────────

const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');

async function prepareCrops(st: ReturnType<typeof openStudio>, names: string[]): Promise<Record<string, LeadImage>> {
  const out: Record<string, LeadImage> = {};
  mkdirSync(path.join(st.pub, 'cap'), { recursive: true });
  for (const name of names) {
    const c = CROPS[name]!;
    const srcFile = path.join(CAPTURES, `iphone140clean-fixture-${c.file}.png`);
    const src = readFileSync(srcFile);
    const cw = c.w ?? 1206;
    const img = sharp(src).extract({ left: c.left ?? 0, top: c.top, width: cw, height: c.h });
    let buf = await img.png().toBuffer();
    if (c.mask?.length) {
      // the dish photo on the plan card is the rights-cleared stock photo of the NAMED dish (never a publisher image)
      const photoBytes = readFileSync(path.join(PHOTO_DIR, 'crispy-chicken-parmesan-1x1.webp'));
      const comps = await Promise.all(c.mask.map(async ([x, y, w, h]) => {
        const tile = await sharp(photoBytes).resize(w, h, { fit: 'cover' }).png().toBuffer();
        const rounded = await sharp(tile).composite([{ input: Buffer.from(`<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg"><rect width="${w}" height="${h}" rx="26" fill="#fff"/></svg>`), blend: 'dest-in' }]).png().toBuffer();
        return { input: rounded, left: x, top: y };
      }));
      buf = await sharp(buf).composite(comps).png().toBuffer();
    }
    const rel = `cap/${name}.png`;
    writeFileSync(path.join(st.pub, rel), buf);
    out[name] = { src: rel, w: cw, h: c.h };
    st.assets.push({
      id: rel,
      provenance: `${srcFile} (real build-140 native capture), cropped to y ${c.top}..${c.top + c.h}${c.mask ? ', dish photo replaced by the rights-cleared stock photo of the named dish' : ''}`,
      licence: 'first-party capture',
      sha256: sha(src),
    });
  }
  return out;
}

/** The stock dish photos (rights-cleared, see assets/photos/PROVENANCE.md), 1200 px, plus a tileable paper grain. */
export async function preparePhotos(st: ReturnType<typeof openStudio>, ids: PhotoId[]): Promise<Partial<Record<PhotoId, string>>> {
  const out: Partial<Record<PhotoId, string>> = {};
  mkdirSync(path.join(st.pub, 'photo'), { recursive: true });
  mkdirSync(path.join(st.pub, 'bg'), { recursive: true });
  for (const id of ids) {
    const srcFile = path.join(PHOTO_DIR, `${id}-1x1.webp`);
    const wide = path.join(PHOTO_DIR, `${id}-4x3-1200.webp`);
    const bytes = readFileSync(srcFile);
    const wideBytes = readFileSync(wide);
    const lic = 'Unsplash License (rights-cleared stock); illustrates the named dish only, never the reader result';
    // hero: the 4x3 original at native 1200x900 (shown at <= 1.0 pixel ratio across the 1080 frame)
    const rel = `photo/${id}.jpg`;
    await sharp(wideBytes).jpeg({ quality: 93 }).toFile(path.join(st.pub, rel));
    out[id] = rel;
    st.assets.push({ id: rel, provenance: `${path.relative(process.cwd(), wide)} (RecipeFix originals, Unsplash; ids in assets/photos/PROVENANCE.md), 1200x900 native`, licence: lic, sha256: sha(wideBytes) });
    // thumbnail: the square original, 1200 px, shown at 130 to 190 px
    const sq = `photo/${id}-sq.jpg`;
    await sharp(bytes).resize(600, 600, { fit: 'cover' }).jpeg({ quality: 92 }).toFile(path.join(st.pub, sq));
    st.assets.push({ id: sq, provenance: `${path.relative(process.cwd(), srcFile)} (RecipeFix originals, Unsplash; ids in assets/photos/PROVENANCE.md), downscaled to 600 px`, licence: lic, sha256: sha(bytes) });
    // backdrop: the same photo heavily blurred, lifted toward paper and darkened at the edges (never legible as a photo)
    const bg = `bg/${id}.jpg`;
    const veil = Buffer.from(`<svg width="1080" height="1920" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="v" cx="50%" cy="46%" r="75%"><stop offset="45%" stop-color="#F7F4ED" stop-opacity="0.50"/><stop offset="100%" stop-color="#3A2A1E" stop-opacity="0.38"/></radialGradient></defs><rect width="1080" height="1920" fill="url(#v)"/></svg>`);
    await sharp(wideBytes).resize(1080, 1920, { fit: 'cover' }).blur(46).modulate({ saturation: 1.1, brightness: 1.02 }).composite([{ input: veil }]).jpeg({ quality: 90 }).toFile(path.join(st.pub, bg));
    st.assets.push({ id: bg, provenance: `derived from ${path.relative(process.cwd(), wide)}: blurred (sigma 46), warmed and edge-darkened backdrop`, licence: lic, sha256: sha(wideBytes) });
  }
  // paper grain: 256 px tile of faint warm speckle (generated, no source image)
  const px = Buffer.alloc(256 * 256 * 4);
  let seed = 1337;
  for (let i = 0; i < 256 * 256; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const v = (seed >>> 24) & 0xff;
    px[i * 4] = 120; px[i * 4 + 1] = 88; px[i * 4 + 2] = 56; px[i * 4 + 3] = v > 200 ? 26 : v > 120 ? 10 : 0;
  }
  await sharp(px, { raw: { width: 256, height: 256, channels: 4 } }).png().toFile(path.join(st.pub, 'bg/grain.png'));
  return out;
}

// ── Props ──────────────────────────────────────────────────────────────────

export function leadProps(timed: Timed[], total: number, images: Record<string, LeadImage>, audio: string, photos: Partial<Record<PhotoId, string>> = {}): LeadProps {
  const scenes: LeadScene[] = [];
  const captions: LeadCaption[] = [];
  for (const tb of timed) {
    const sp = tb.beat.scene;
    const common = { id: tb.beat.id, from: tb.from, frames: tb.frames };
    const lineFrame = (i: number) => s2f(tb.lines[i]!.start);
    if (sp.kind === 'title') scenes.push({ ...common, kind: 'title', title: sp.title, sub: sp.sub, underline: sp.underline, strike: sp.strike, photo: sp.photo ? photos[sp.photo] : undefined });
    else if (sp.kind === 'end') scenes.push({ ...common, kind: 'end', line: sp.line, photo: sp.photo ? photos[sp.photo] : undefined });
    else if (sp.kind === 'illus') scenes.push({ ...common, kind: 'illus', illus: sp.illus, revealAt: sp.revealLine !== undefined ? lineFrame(sp.revealLine) : undefined, photo: sp.photo ? photos[sp.photo] : undefined });
    else {
      scenes.push({
        ...common,
        kind: 'shot',
        image: images[sp.crop]!,
        view: sp.view,
        vw: sp.vw,
        zoom: sp.zoom,
        focus: sp.focus,
        beat: sp.beat,
        plate: sp.plate ? photos[sp.plate]?.replace(/\.jpg$/, '-sq.jpg') : undefined,
        strip: sp.strip?.map((id) => photos[id]!.replace(/\.jpg$/, '-sq.jpg')),
        bg: sp.bg ? `bg/${sp.bg}.jpg` : undefined,
        pens: sp.pens?.map(({ line, off, ...p }) => ({ ...p, at: lineFrame(line) + (off ?? 0) })),
        pan: sp.pan ? { y: sp.pan.y, offAt: lineFrame(sp.pan.offLine) + 6 } : undefined,
      });
    }
    // Captions: each clause shows from just before it is spoken until the next one starts (or a short hold).
    tb.lines.forEach((l, i) => {
      const from = tb.from + s2f(l.start) - 2;
      const next = tb.lines[i + 1];
      const holdTo = tb.from + s2f(l.end) + 7;
      const to = next && s2f(next.start) - s2f(l.end) < 12 ? tb.from + s2f(next.start) - 2 : Math.min(holdTo, tb.from + tb.frames);
      if (!(tb.beat.noCaption ?? []).includes(i)) captions.push({ text: l.text, from, to });
    });
  }
  return { scenes, captions, audio, frames: total, grain: 'bg/grain.png' };
}

// ── QA ─────────────────────────────────────────────────────────────────────

/** Claims a RecipeFix film must never make (coordinator product-truth rules). */
const FORBIDDEN: Array<[string, RegExp]> = [
  ['diet count', /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen)\s+(different\s+)?diets\b/i],
  ['rating / review / user count', /\b(\d[\d,.]*\+?\s*(users|people|cooks|downloads|reviews|ratings)|rated|five[- ]star|\d(\.\d)?\s*stars?|reviews?)\b/i],
  ['price', /[$£€]\s?\d|\bprice|\bfree trial|\bper (month|year)|\bsubscription/i],
  ['intake tracking', /calories? (left|remaining)|\bcount (your )?calories|\btrack(ing)? (your )?(intake|calories|macros)/i],
  ['medical / allergy', /\ballerg|\bmedical|\bdoctor|\bcure|\btreat(s|ment)?\b|safe (for|to eat)|\bguarantee/i],
];

function copyProblems(texts: string[]): string[] {
  const out = humanTextProblems(texts);
  for (const t of texts) for (const [name, re] of FORBIDDEN) if (re.test(t)) out.push(`${name}: "${t.slice(0, 60)}"`);
  return out;
}

async function contactWithTimes(video: string, out: string, step = 2): Promise<void> {
  const d = duration(video);
  const times: number[] = [];
  for (let t = 0.3; t < d; t += step) times.push(t);
  const tiles = await Promise.all(
    times.map(async (t) => {
      const f = path.join(path.dirname(out), `.contact-${t.toFixed(1)}.png`);
      const buf = frameAt(video, t, f);
      const img = await sharp(buf).resize({ width: 270 }).png().toBuffer();
      const label = Buffer.from(`<svg width="270" height="40" xmlns="http://www.w3.org/2000/svg"><rect width="270" height="40" fill="#1F1A17"/><text x="12" y="28" font-family="Helvetica" font-size="24" fill="#FBF8F2">${t.toFixed(1)} s</text></svg>`);
      execFileSync('rm', ['-f', f]);
      return sharp({ create: { width: 270, height: 480 + 40, channels: 3, background: '#1F1A17' } }).composite([{ input: img, top: 0, left: 0 }, { input: label, top: 480, left: 0 }]).png().toBuffer();
    }),
  );
  const cols = 6;
  const rows = Math.ceil(tiles.length / cols);
  await sharp({ create: { width: cols * 282 + 12, height: rows * 532 + 12, channels: 3, background: '#FFFFFF' } })
    .composite(tiles.map((input, i) => ({ input, left: 12 + (i % cols) * 282, top: 12 + Math.floor(i / cols) * 532 })))
    .png()
    .toFile(out);
}

function asr(wav: string, txt: string): string {
  const model = process.env.WHISPER_MODEL || path.join(process.env.HOME ?? '', '.halyard-models/ggml-base.en.bin');
  const heard = execFileSync('whisper-cli', ['-m', model, '-f', wav, '-np'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).replace(/\[[^\]]*\]\s*/g, ' ').replace(/\s+/g, ' ').trim();
  writeFileSync(txt, `${heard}\n`);
  return heard;
}

// ── Make ───────────────────────────────────────────────────────────────────

async function prepareLead(film: FilmId, opts: { brand: BrandId; date?: string; outDir?: string; runsRoot?: string }) {
  const brand = requireFormatOwner('lead', 'recipefix', opts.brand);
  const st = openStudio('lead', film, opts.date, opts.runsRoot ?? (opts.outDir ? path.join(opts.outDir, '_work') : undefined), { brand });
  const deliver = path.join(opts.outDir ?? DELIVER_ROOT, film);
  mkdirSync(deliver, { recursive: true });

  const { timed, total } = buildTimeline(st.dir, film);
  const audioRel = `audio/${film}-narration.wav`;
  mkdirSync(path.join(st.pub, 'audio'), { recursive: true });
  mixNarration(st.dir, timed, total, path.join(st.pub, audioRel));

  const used = [...new Set(timed.flatMap((t) => (t.beat.scene.kind === 'shot' ? [t.beat.scene.crop as string] : [])))];
  const images = await prepareCrops(st, used);
  const photoIds = [...new Set(timed.flatMap((t) => {
    const sc = t.beat.scene;
    return (sc.kind === 'shot' ? [sc.plate, sc.bg, ...(sc.strip ?? [])] : [sc.photo]).filter(Boolean) as PhotoId[];
  })), 'crispy-chicken-parmesan' as PhotoId].filter((v, i, a) => a.indexOf(v) === i);
  const photos = await preparePhotos(st, photoIds);
  const props = leadProps(timed, total, images, audioRel, photos);
  writeJson(path.join(st.dir, 'render-props.json'), props);

  return { st, deliver, timed, total, props, used };
}

/** Current script and artwork through the existing renderer, with bounded output. */
export async function makeLeadStills(film: FilmId, opts: { brand: BrandId; date?: string; outDir: string; scale?: number }) {
  requireFormatOwner('leadstills', 'recipefix', opts.brand);
  if (!Number.isFinite(opts.scale ?? 0.5) || (opts.scale ?? 0.5) <= 0 || (opts.scale ?? 0.5) > 1) throw new Error('Still scale must be greater than 0 and at most 1.');
  const { st, deliver, timed, total, props } = await prepareLead(film, { ...opts, runsRoot: path.join(opts.outDir, '_work') });
  const frames = pickKeyTimes(timed).map((time) => Math.min(total - 1, Math.round(time * FPS)));
  const files = await renderStills(st, 'LeadFilm', props as unknown as Record<string, unknown>, frames, 'checkpoint', { scale: opts.scale ?? 0.5, outDir: deliver });
  const thumbnails = await Promise.all(files.map(async (file, i) => ({ input: await sharp(file).resize(270, 480).jpeg().toBuffer(), left: (i % 3) * 270, top: Math.floor(i / 3) * 480 })));
  const contact = path.join(deliver, 'checkpoint-contact.jpg');
  await sharp({ create: { width: 810, height: Math.ceil(files.length / 3) * 480, channels: 3, background: '#f7f4ed' } }).composite(thumbnails).jpeg({ quality: 90 }).toFile(contact);
  const sourceFiles = ['src/formats/lead.ts', 'video/lead/LeadFilm.tsx', 'video/lead/types.ts', 'video/lead/illus.tsx'].map((file) => {
    const absolute = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', file);
    return { file, sha256: sha(readFileSync(absolute)) };
  });
  const receipt = {
    film, sourceHead: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), sourceFiles,
    review: 'unapproved stills; complete motion/audio playback and full-video QA outstanding',
    durationSeconds: total / FPS, scale: opts.scale ?? 0.5, contact,
    propsSha256: sha(Buffer.from(JSON.stringify(props))),
    files: files.map((file, i) => ({ file, frame: frames[i], sha256: sha(readFileSync(file)) })),
  };
  writeJson(path.join(deliver, 'stills-receipt.json'), receipt);
  return receipt;
}

export async function makeLead(film: FilmId, opts: { brand: BrandId; date?: string; outDir?: string }): Promise<StudioRecord> {
  const brand = requireFormatOwner('lead', 'recipefix', opts.brand);
  const def = FILMS[film];
  const { st, deliver, timed, total, props, used } = await prepareLead(film, opts);

  const name = film;
  const t0 = Date.now();
  const video = await renderVideo(st, 'LeadFilm', props as unknown as Record<string, unknown>, total, name, { audio: 'normalise', crf: 16, outDir: deliver });
  const renderSeconds = (Date.now() - t0) / 1000;

  // Deliverables
  const script = timed.flatMap((t) => t.lines.map((l) => l.text.replace(/\*/g, ''))).join('\n');
  writeFileSync(path.join(deliver, 'narration-script.txt'), `${def.title} (${film}), synthetic narration: macOS "${VOICE.name}" at ${VOICE.rate} wpm, no paid TTS.\n\n${script}\n`);
  await contactWithTimes(video, path.join(deliver, 'contact.png'), 2);
  const keyTimes = pickKeyTimes(timed);
  keyTimes.forEach((t, i) => frameAt(video, t, path.join(deliver, `key-${i + 1}.png`)));
  const wav = path.join(st.dir, 'qa-frames', 'audio.wav');
  const loud = loudnessChecked(video);
  writeJson(path.join(deliver, 'loudness.json'), { integrated_lufs: loud.lufs, true_peak_dbtp: loud.peak, target: '-14 LUFS, true peak at or below -1.5 dBTP' });

  const checks: GateCheck[] = [];
  const pr = probe(video);
  checks.push(check('delivery.size', pr.width === 1080 && pr.height === 1920, `${pr.width}x${pr.height}`));
  checks.push(check('delivery.fps', pr.fps === '30/1', `${pr.fps} fps`));
  checks.push(check('delivery.codec', pr.codec === 'h264' && pr.pix_fmt === 'yuv420p', `${pr.codec} ${pr.pix_fmt}`));
  checks.push(check('delivery.audio', pr.audio !== null && /2ch/.test(pr.audio), `audio: ${pr.audio ?? 'none'}`));
  checks.push(check('video.duration', pr.seconds >= def.seconds[0] && pr.seconds <= def.seconds[1], `${pr.seconds.toFixed(2)} s (${def.seconds[0]} to ${def.seconds[1]} s)`));
  checks.push(...continuityChecks(video, 2.0));
  checks.push(check('audio.loudness', Math.abs(loud.lufs - -14) <= 1 && loud.peak <= -1.5, `${loud.lufs} LUFS, true peak ${loud.peak} dBTP`));
  const words = script.split(/\s+/).length;
  const wps = words / (pr.seconds - 1.5);
  checks.push(check('audio.pace', wps <= 3.2, `${wps.toFixed(2)} words per second`));

  // Every caption is read back from the export, inside the safe box, at contrast.
  for (const [i, c] of props.captions.entries()) {
    const t = Math.min(c.from + 12, c.to - 4) / FPS;
    checks.push(...(await qaFrame(st, video, t, `cap${i + 1}`, [c.text.replace(/\*/g, '')], undefined, LEAD_SAFE)));
  }
  // On-screen text that is not a caption.
  for (const tb of timed) {
    const sp = tb.beat.scene;
    const settle = (tb.from + Math.min(tb.frames - 6, 40)) / FPS;
    const end = (tb.from + tb.frames - 8) / FPS;
    if (sp.kind === 'end') checks.push(...(await qaFrame(st, video, end, `end-${tb.beat.id}`, [sp.line.replace(/\*/g, ''), 'recipefix.app'], undefined, LEAD_SAFE)));
    if (sp.kind === 'title') checks.push(...(await qaFrame(st, video, settle, `title-${tb.beat.id}`, [sp.title.replace(/\*/g, ''), ...(sp.sub ? [sp.sub] : [])], undefined, LEAD_SAFE)));
  }

  const onScreen = timed.flatMap((t) => {
    const sp = t.beat.scene;
    return sp.kind === 'title' ? [sp.title, sp.sub ?? ''] : sp.kind === 'end' ? [sp.line] : sp.kind === 'shot' && sp.beat ? [sp.beat] : [];
  });
  const texts = [...script.split('\n'), ...onScreen.map((x) => x.replace(/\*/g, ''))];
  const problems = copyProblems(texts);
  try {
    const ideas = loadIdeas(brand);
    const pack = loadKnowledgePack({ kind: 'git', repo: ideas.product_repo, ref: ideas.knowledge.ref, path: ideas.knowledge.path });
    for (const fc of forbiddenClaims(pack)) for (const ex of fc.examples ?? []) for (const t of texts) if (forbiddenMatches(t, ex)) problems.push(`forbidden (${fc.id}) "${ex}"`);
  } catch (e) {
    problems.push(`knowledge pack unavailable, forbidden claims unchecked: ${(e as Error).message.slice(0, 120)}`);
  }
  checks.push(check('copy.rules', problems.length === 0, 'reads human; no diet count, rating, price, intake or medical claim', problems));
  checks.push(check('truth.real_captures', used.every((u) => existsSync(path.join(CAPTURES, `iphone140clean-fixture-${CROPS[u]!.file}.png`))), `product UI only from real captures: ${used.join(', ')}`));

  checks.push(transcriptCheck(st, video, script.replace(/\n/g, ' ')));
  const heard = asr(wav, path.join(deliver, 'asr-transcript.txt'));

  const record: StudioRecord = {
    schema: 1,
    id: st.id,
    brand,
    format: 'lead-film',
    summary: `RecipeFix lead film (${film}): ${def.summary}`,
    made_at: new Date().toISOString(),
    outputs: { video: video },
    posts: {},
    sources: [{ name: 'RecipeFix build 140 native captures (real UI)', url: CAPTURES, quote: used.join(', ') }],
    claims: [],
    assets: st.assets,
    qa: { passed: checks.every((x) => x.passed), checks },
    cost_usd: runCost(st),
    disclosures: {
      ai: 'none generated: original SVG illustration drawn in code, real captures cropped',
      voice: `synthetic: macOS ${VOICE.name} (local, free); not a person`,
      masked: 'the dish photo on the plan card is replaced by the rights-cleared stock photo of the named dish; no publisher photo is shown',
      photography: 'Unsplash stock (RecipeFix originals; assets/photos/PROVENANCE.md) illustrating the named dish only. It is not the reader result, not an AI image, and not claimed as kitchen-tested.',
      capture_caveat: 'grocery and cook captures are of other recipes in the same fixture account; the narration says so and never implies the same dish (see docs/lead-films-capture-requests.md)',
      render_seconds: Number(renderSeconds.toFixed(1)),
      probe: pr,
      asr: heard,
    },
  };
  writeJson(path.join(deliver, 'qa.json'), { passed: record.qa.passed, checks, disclosures: record.disclosures });
  writeJson(path.join(st.dir, 'record.json'), record);
  void relRepo;
  void contactSheet;
  void copyFileSync;
  return record;
}

/** Six settled moments, spread across the beats (never the first or last frame of a scene). */
export function pickKeyTimes(timed: Timed[]): number[] {
  const mids = timed.map((t) => (t.from + Math.min(t.frames - 10, s2f(t.lines[Math.min(1, t.lines.length - 1)]!.start) + 36)) / FPS);
  if (mids.length <= 6) {
    // fewer beats than frames wanted: add later moments inside the longest beats
    const extra = [...timed].sort((a, b) => b.frames - a.frames).map((t) => (t.from + t.frames * 0.82) / FPS);
    return [...mids, ...extra].slice(0, 6).sort((a, b) => a - b);
  }
  const step = (mids.length - 1) / 5;
  return Array.from({ length: 6 }, (_, i) => mids[Math.round(i * step)]!);
}
