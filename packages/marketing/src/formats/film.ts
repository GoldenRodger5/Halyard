/**
 * Premium product film: one real RecipeFix adaptation, from the iOS capture,
 * cut for the App Store preview (886×1920, ≤30 s) and for 16:9.
 *
 *   storyboard (cut-agnostic, footage pixels) → per-cut layout + camera →
 *   RecipeFixFilm (Remotion) → silent master with a stereo track →
 *   QA: delivery spec, OCR read-back of every caption in its safe box,
 *   contrast, black/freeze continuity, copy rules, truth rules → record.json
 *
 * Truth rules this format enforces (owner, 2026-11-24):
 * - ONE recipe and ONE revision: every shot comes from one continuous capture
 *   of one adaptation (Crispy Chicken Parmesan → Gluten-Free, 4 → 6 servings);
 * - the original's photo is labelled as the source dish;
 * - nutrition is called an estimate wherever it is shown;
 * - nothing is drawn that imitates UI; the camera and the pen only point;
 * - every trim is recorded (edit decision list), and a shortened WAIT is
 *   said on screen;
 * - silent with captions until a licensed score exists.
 */
import { createHash } from 'node:crypto';
import { requireFormatOwner, type BrandId } from '../brandKit.js';
import { copyFileSync, createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { forbiddenMatches, type GateCheck } from '../copyGate.js';
import { forbiddenClaims, loadKnowledgePack } from '../knowledge.js';
import { loadIdeas, RUNS_DIR } from '../runContext.js';
import { FPS, check, contactSheet, continuityChecks, humanTextProblems, openStudio, probe, qaFrame, relRepo, renderVideo, runCost, writeJson, writeStudioPreview, type StudioRecord } from '../studio.js';
import type { CameraKey, StageLayout } from '../../video/premium/Stage.js';
import { filmFrames, shotStarts, transitionFramesOf, type Cut, type FilmProps, type FilmShot, type NoteSpec, type PenSpec } from '../../video/premium/types.js';

/** The capture: agent B, round 3, iPhone 17 Pro Max simulator, one continuous take. */
export const DEFAULT_FOOTAGE = '/Volumes/T9/RecipeFix-Launch/final-closeout-20261124/agent-b-captures/r3/r3-parmesan-continuous-raw.mp4';
const SIZE: [number, number] = [1320, 2868];

// ── Storyboard ─────────────────────────────────────────────────────────────
// Footage pixels and seconds were read off the capture (gridded stills and
// freezedetect holds, 2026-11-24). `z` is [appstore zoom, wide zoom].

interface Key {
  at: number;
  dur?: number;
  focus: [number, number];
  z: [number, number];
}
interface BoardNote extends Omit<NoteSpec, 'x' | 'y' | 'arrow'> {
  cuts: Cut[];
  /** Footage point an arrow should reach (wide cut); the note's position is laid out per cut. */
  points?: [number, number];
  /** App Store cut: footage point the tag sits on (canvas position at rest). */
  over?: [number, number];
  slot?: number;
}
interface BoardShot extends Omit<FilmShot, 'camera' | 'notes'> {
  keys: Key[];
  notes: BoardNote[];
  /** What the shot shows, for the edit decision list. */
  shows: string;
}

const s = (sec: number) => Math.round(sec * FPS);

export const BOARD: BoardShot[] = [
  {
    id: 'original',
    shows: 'The RecipeFix Original as published: source photo, title, serves 4',
    trimBefore: 0.4,
    frames: s(4.0),
    keys: [
      { at: 0, focus: [660, 1300], z: [1, 1] },
      { at: s(3.6), dur: s(3.0), focus: [500, 1300], z: [1.06, 1.45] },
    ],
    pens: [{ kind: 'underline', from: [52, 1822], to: [930, 1814], at: s(1.0), dur: 16 }],
    notes: [
      { text: 'the source dish, as published', cuts: ['wide'], points: [700, 1150], at: s(1.3), size: 46, slot: 0 },
      { text: 'Source dish', cuts: ['appstore'], over: [64, 585], at: s(1.0), size: 34, tag: true, rotate: -3 },
    ],
    captions: [{ kicker: 'One recipe', text: 'Crispy Chicken Parmesan, *as written.*', at: 4 }],
  },
  {
    id: 'make-it-fit',
    shows: 'Make it fit: Gluten-Free selected, servings 4 → 6',
    trimBefore: 10.0,
    frames: s(3.6),
    transitionIn: 'dissolve',
    keys: [
      { at: 0, focus: [660, 1200], z: [1, 1] },
      { at: 26, dur: 22, focus: [560, 1000], z: [1.1, 1.75] },
      { at: 70, dur: 24, focus: [760, 1445], z: [1.1, 1.75] },
    ],
    pens: [
      { kind: 'circle', center: [485, 997], rx: 215, ry: 74, at: 26, seed: 4 },
      { kind: 'circle', center: [1023, 1447], rx: 96, ry: 72, at: 66, seed: 9 },
    ],
    notes: [
      { text: 'gluten-free', cuts: ['wide'], points: [700, 997], at: 30, size: 50, slot: 0 },
      { text: 'for six, not four', cuts: ['wide'], points: [1130, 1447], at: 70, size: 50, slot: 1 },
    ],
    captions: [{ kicker: 'Make it fit', text: 'Gluten-free, *for six.*', at: 4 }],
  },
  {
    id: 'adapting',
    shows: 'Adapting: "Reading your recipe…" (the first second of the wait)',
    trimBefore: 13.9,
    frames: s(1.4),
    transitionIn: 'dissolve',
    keys: [{ at: 0, focus: [660, 1700], z: [1, 1.2] }],
    pens: [],
    notes: [],
    captions: [{ kicker: 'Adapting', text: 'It reads the recipe, then *rewrites it.*', at: 2 }],
  },
  {
    id: 'result',
    shows: 'End of the wait ("Checking nutrition…"), the result: labelled source photo, new title; scroll to the ingredients; the flour swap scaled ½ → ¾ cup',
    trimBefore: 21.0,
    frames: s(7.5),
    transitionIn: 'dissolve',
    keys: [
      { at: 0, focus: [660, 1700], z: [1, 1.2] },
      { at: s(2.2), dur: 18, focus: [380, 1300], z: [1.08, 1.6] },
      { at: s(4.0), dur: 16, focus: [660, 1400], z: [1, 1.15] },
      { at: s(5.6), dur: 22, focus: [520, 1965], z: [1.12, 1.85] },
    ],
    pens: [
      { kind: 'circle', center: [210, 1234], rx: 172, ry: 54, at: s(2.1), out: s(3.85), seed: 12 },
      { kind: 'underline', from: [52, 1590], to: [720, 1584], at: s(2.6), out: s(3.85), seed: 13 },
      { kind: 'circle', center: [520, 1966], rx: 515, ry: 96, at: s(5.6), seed: 14 },
    ],
    notes: [
      { text: 'same source photo, labelled', cuts: ['wide'], points: [345, 1234], at: s(2.2), out: s(3.85), size: 46, slot: 0 },
      { text: '½ → ¾ cup: scaled for six', cuts: ['wide'], points: [990, 2003], at: s(5.8), size: 46, slot: 1 },
    ],
    captions: [
      { kicker: 'The rewrite', text: 'Same dish, *made gluten-free.*', at: s(1.7), out: s(4.0) },
      { kicker: 'Ingredients', text: 'New flour, *scaled to six.*', at: s(4.4) },
    ],
  },
  {
    id: 'method',
    shows: 'The panko swap, then scroll to the method: step 5 note "Plan on three batches rather than two…"',
    trimBefore: 34.2,
    frames: s(5.5),
    transitionIn: 'dissolve',
    keys: [
      { at: 0, focus: [520, 1630], z: [1.12, 1.85] },
      { at: s(1.4), dur: 14, focus: [660, 1400], z: [1, 1.15] },
      { at: s(3.0), dur: 24, focus: [760, 1300], z: [1.1, 1.8] },
    ],
    pens: [
      { kind: 'circle', center: [512, 1630], rx: 500, ry: 90, at: 4, out: s(1.05), seed: 21 },
      { kind: 'circle', center: [770, 1305], rx: 565, ry: 190, at: s(3.1), dur: 24, seed: 22 },
    ],
    notes: [
      { text: 'the breadcrumbs too', cuts: ['wide'], points: [975, 1667], at: 6, out: s(1.05), size: 46, slot: 0 },
      { text: 'six cutlets, so three batches', cuts: ['wide'], points: [1290, 1300], at: s(3.3), size: 46, slot: 1 },
    ],
    captions: [
      { kicker: 'Ingredients', text: 'The breadcrumbs *too.*', at: 2, out: s(1.7) },
      { kicker: 'Method', text: 'Next, it rewrites *each step.*', at: s(2.0) },
    ],
  },
  {
    id: 'nutrition',
    shows: 'Estimated nutrition per serving (677 cal, 54 g protein, 45 g carbs, 30 g fat)',
    trimBefore: 42.5,
    frames: s(2.6),
    transitionIn: 'dissolve',
    keys: [
      { at: 0, focus: [660, 1100], z: [1, 1.2] },
      { at: s(1.0), dur: 22, focus: [560, 860], z: [1.1, 1.8] },
    ],
    pens: [{ kind: 'circle', center: [212, 636], rx: 150, ry: 46, at: s(1.0), seed: 31 }],
    notes: [{ text: 'an estimate, per serving', cuts: ['wide'], points: [360, 636], at: s(1.2), size: 46, slot: 0 }],
    captions: [{ kicker: 'Nutrition', text: 'Numbers for one plate, *always an estimate.*', at: 4 }],
  },
  {
    id: 'saved',
    shows: 'Save tapped: "Saving…" then "Saved to your cookbook" with What changed and all 7 changes, with reasons',
    trimBefore: 46.5,
    frames: s(3.2),
    transitionIn: 'dissolve',
    keys: [
      { at: 0, focus: [660, 1500], z: [1, 1.2] },
      { at: s(2.0), dur: 22, focus: [560, 1720], z: [1.06, 1.6] },
    ],
    pens: [{ kind: 'underline', from: [62, 1628], to: [600, 1624], at: s(1.9), seed: 41 }],
    notes: [{ text: 'saved, with every reason', cuts: ['wide'], points: [620, 1600], at: s(2.0), size: 46, slot: 0 }],
    captions: [{ kicker: 'Your cookbook', text: 'Saved, with *what changed* and why.', at: 4 }],
  },
];

export const OUTRO = {
  frames: s(2.8),
  line: 'Your recipe, rewritten for how you eat.',
  fine: 'Nutrition is an estimate. Nutrition goals and some features need RecipeFix Plus.',
};

// ── Layout per cut ─────────────────────────────────────────────────────────

export const CUTS: Record<Cut, { width: number; height: number; layout: StageLayout; frame: 'device' | 'screen'; clip: boolean; captionBox: FilmProps['captionBox']; safe: { x0: number; y0: number; x1: number; y1: number }; maxSeconds: number }> = {
  // App Store 6.9"/6.5" portrait preview. The screen keeps native proportions at 0.55× and never grows
  // over the caption band (camera moves happen inside it, ≤1.12×: Apple asks for native UI, not zooms).
  appstore: {
    width: 886,
    height: 1920,
    layout: { x: 81, y: 296, scale: 724 / 1320 },
    frame: 'screen',
    clip: true,
    captionBox: { x: 81, y: 56, width: 724, size: 72, align: 'left' },
    safe: { x0: 40, y0: 40, x1: 846, y1: 1880 },
    maxSeconds: 30,
  },
  // 16:9 (YouTube, Product Hunt gallery, X): a phone on paper, captions and pen notes to its right.
  wide: {
    width: 1920,
    height: 1080,
    layout: { x: 384, y: 70, scale: 940 / 2868 },
    frame: 'device',
    clip: false,
    captionBox: { x: 1040, y: 150, width: 800, size: 82, align: 'left' },
    safe: { x0: 96, y0: 54, x1: 1824, y1: 1026 },
    maxSeconds: 60,
  },
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function cameraFor(cut: Cut, keys: Key[]): CameraKey[] {
  const c = CUTS[cut];
  const rest = (f: [number, number]): [number, number] => [c.layout.x + f[0] * c.layout.scale, c.layout.y + f[1] * c.layout.scale];
  return keys.map((k) => {
    const zoom = cut === 'appstore' ? k.z[0] : k.z[1];
    if (cut === 'appstore') return { at: k.at, dur: k.dur, focus: k.focus, zoom };
    // Wide: as the camera pushes in, the focus drifts to the phone column's centre so a deep zoom
    // on a low line does not fall off the bottom, and the phone never crosses the caption column.
    const t = Math.min(1, Math.max(0, (zoom - 1) / 0.85));
    const r = rest(k.focus);
    return { at: k.at, dur: k.dur, focus: k.focus, zoom, anchor: [lerp(r[0], 500, t), lerp(r[1], 560, t)] };
  });
}

function notesFor(cut: Cut, notes: BoardNote[]): NoteSpec[] {
  const c = CUTS[cut];
  return notes
    .filter((n) => n.cuts.includes(cut))
    .map(({ cuts: _cuts, points, over, slot = 0, ...n }) => {
      if (cut === 'appstore') {
        const at = over ?? [0, 0];
        return { ...n, x: c.layout.x + at[0] * c.layout.scale, y: c.layout.y + at[1] * c.layout.scale };
      }
      const x = c.captionBox.x;
      const y = 560 + slot * 150;
      return { ...n, x, y, width: 760, rotate: -2, arrow: points ? { from: [x - 18, y + 30] as [number, number], to: points, bend: 0.18 } : undefined };
    });
}

export function filmProps(cut: Cut, footageSrc: string): FilmProps {
  const c = CUTS[cut];
  const shots: FilmShot[] = BOARD.map(({ keys, notes, shows: _shows, ...b }) => ({ ...b, camera: cameraFor(cut, keys), notes: notesFor(cut, notes), pens: b.pens as PenSpec[] }));
  // Say a shortened wait out loud, at the cut: from the end of one shot to the start of the next.
  const wait = BOARD.findIndex((b) => b.id === 'adapting');
  if (wait >= 0) {
    const cutFrom = BOARD[wait]!.trimBefore + BOARD[wait]!.frames / FPS;
    const cutTo = BOARD[wait + 1]!.trimBefore;
    shots[wait + 1] = { ...shots[wait + 1]!, trim: `${Math.round(cutTo - cutFrom)} s of the wait cut` };
  }
  return { cut, width: c.width, height: c.height, footage: { src: footageSrc, size: SIZE }, layout: c.layout, frame: c.frame, clip: c.clip, captionBox: c.captionBox, shots, outro: { ...OUTRO, transitionIn: 'dissolve' } };
}

/** Edit decision list: what each shot shows and the exact source range. */
export function editDecisionList(): Array<{ shot: string; source_in: number; source_out: number; shows: string }> {
  return BOARD.map((b) => ({ shot: b.id, source_in: b.trimBefore, source_out: Number((b.trimBefore + b.frames / FPS).toFixed(2)), shows: b.shows }));
}

// ── Footage ────────────────────────────────────────────────────────────────

const FOOTAGE_CACHE = path.join(RUNS_DIR, '_cache', 'footage');

async function sha256File(file: string): Promise<string> {
  const h = createHash('sha256');
  await new Promise<void>((res, rej) => createReadStream(file).on('data', (d) => h.update(d)).on('end', () => res()).on('error', rej));
  return h.digest('hex');
}

/**
 * The capture is variable-frame-rate (the simulator writes frames as they
 * change). Remotion seeks a constant-rate file exactly, so we transcode once
 * to 30 fps CFR (CRF 14, a keyframe every 15 frames for fast seeks), cached
 * by the source's hash.
 */
export async function footageProxy(src: string): Promise<{ file: string; sha: string }> {
  if (!existsSync(src)) throw new Error(`footage not found: ${src} (is the T9 drive mounted?)`);
  const sha = await sha256File(src);
  mkdirSync(FOOTAGE_CACHE, { recursive: true });
  const file = path.join(FOOTAGE_CACHE, `${sha.slice(0, 16)}-cfr30.mp4`);
  if (!existsSync(file) || statSync(file).size === 0) {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-crf', '14', '-preset', 'veryfast', '-g', '15', '-an', file]);
  }
  return { file, sha };
}

// ── Make ───────────────────────────────────────────────────────────────────

export async function makeFilm(opts: { brand: BrandId; cuts?: Cut[]; date?: string; footage?: string; outDir?: string }): Promise<StudioRecord[]> {
  const brand = requireFormatOwner('film', 'recipefix', opts.brand);
  const cuts = opts.cuts ?? ['appstore', 'wide'];
  const footageSrc = opts.footage ?? process.env.MK_FILM_FOOTAGE ?? DEFAULT_FOOTAGE;
  const proxy = await footageProxy(footageSrc);
  const records: StudioRecord[] = [];
  for (const cut of cuts) {
    const st = openStudio('film', `recipefix-parmesan-${cut}`, opts.date, undefined, { brand });
    const pubName = 'footage-parmesan-cfr30.mp4';
    copyFileSync(proxy.file, path.join(st.pub, pubName));
    st.assets.push({ id: pubName, provenance: `${footageSrc} (agent B r3 continuous take, iOS simulator, real RecipeFix result), 30 fps CFR proxy`, licence: 'first-party capture', sha256: proxy.sha });
    const props = filmProps(cut, pubName);
    const total = filmFrames(props, transitionFramesOf);
    writeJson(path.join(st.dir, 'render-props.json'), props);
    const t0 = Date.now();
    const name = `recipefix-parmesan-${cut}-${props.width}x${props.height}`;
    const video = await renderVideo(st, 'RecipeFixFilm', props as unknown as Record<string, unknown>, total, name, { audio: 'silent', crf: 16, outDir: opts.outDir });
    const renderSeconds = (Date.now() - t0) / 1000;
    contactSheet(video, path.join(st.dir, 'contact.png'), 0.5);

    const c = CUTS[cut];
    const checks: GateCheck[] = [];
    const pr = probe(video);
    checks.push(check('delivery.size', pr.width === c.width && pr.height === c.height, `${pr.width}×${pr.height} (want ${c.width}×${c.height})`));
    checks.push(check('delivery.fps', pr.fps === '30/1', `${pr.fps} fps`));
    checks.push(check('delivery.codec', pr.codec === 'h264' && pr.pix_fmt === 'yuv420p', `${pr.codec} ${pr.pix_fmt}`));
    checks.push(check('delivery.audio', pr.audio !== null && /2ch/.test(pr.audio), `audio: ${pr.audio ?? 'none'} (silent stereo until a licensed score exists)`));
    checks.push(check('video.duration', pr.seconds >= 15 && pr.seconds <= c.maxSeconds, `${pr.seconds.toFixed(2)} s (15–${c.maxSeconds} s)`));
    checks.push(...continuityChecks(video, 2.0));

    // Every caption is read back from the export once it has fully landed.
    const starts = shotStarts(props, transitionFramesOf);
    for (const [i, shot] of props.shots.entries()) {
      for (const [j, cap] of shot.captions.entries()) {
        const landed = starts[i]! + (cap.at ?? 4) + 30;
        const gone = starts[i]! + (cap.out ?? shot.frames - 2) - 12;
        const t = Math.min(landed, gone) / FPS;
        checks.push(...(await qaFrame(st, video, t, `${shot.id}-cap${j + 1}`, [cap.text.replace(/\*/g, '')], { width: c.width, height: c.height }, c.safe)));
      }
    }
    const endT = (starts[starts.length - 1]! + props.outro.frames - 8) / FPS;
    checks.push(...(await qaFrame(st, video, endT, 'end-card', [OUTRO.line, 'recipefix.app'], { width: c.width, height: c.height }, c.safe)));

    // Copy: reads human, and nothing the knowledge pack forbids.
    const texts = [...BOARD.flatMap((b) => [...b.captions.map((x) => `${x.kicker ?? ''} ${x.text}`), ...b.notes.map((n) => n.text)]), OUTRO.line, OUTRO.fine];
    const problems = humanTextProblems(texts);
    try {
      const ideas = loadIdeas(brand);
      const pack = loadKnowledgePack({ kind: 'git', repo: ideas.product_repo, ref: ideas.knowledge.ref, path: ideas.knowledge.path });
      for (const fc of forbiddenClaims(pack)) for (const ex of fc.examples ?? []) for (const t of texts) if (forbiddenMatches(t, ex)) problems.push(`forbidden (${fc.id}) "${ex}"`);
    } catch (e) {
      problems.push(`knowledge pack unavailable, forbidden claims unchecked: ${(e as Error).message.slice(0, 120)}`);
    }
    checks.push(check('copy.rules', problems.length === 0, 'reads human; no forbidden claims', problems));
    checks.push(...truthChecks(props));

    const record: StudioRecord = {
    brand,
      schema: 1,
      id: st.id,
      format: 'film',
      summary: `RecipeFix product film (${cut}): Crispy Chicken Parmesan → Gluten-Free, 4 → 6 servings, real iOS capture`,
      made_at: new Date().toISOString(),
      outputs: { video: opts.outDir ? video : relRepo(video) },
      posts: {},
      sources: [{ name: 'Agent B r3 continuous capture (real RecipeFix result)', url: footageSrc, quote: `sha256 ${proxy.sha}` }],
      claims: [],
      assets: st.assets,
      qa: { passed: checks.every((x) => x.passed), checks },
      cost_usd: runCost(st),
      disclosures: {
        ai: 'none: no generated imagery, no synthetic voice',
        audio: 'silent stereo track; no music until a licensed score is chosen',
        edit_decision_list: editDecisionList(),
        render_seconds: Number(renderSeconds.toFixed(1)),
        probe: pr,
      },
    };
    writeJson(path.join(st.dir, 'record.json'), record);
    writeStudioPreview(st, record);
    records.push(record);
  }
  return records;
}

/** Structural truth rules over the props actually rendered. */
export function truthChecks(p: FilmProps): GateCheck[] {
  const all = p.shots.flatMap((sh) => [...sh.captions.map((c) => c.text), ...sh.notes.map((n) => n.text)]).join(' \n');
  const nutrition = p.shots.find((sh) => sh.id === 'nutrition');
  const nutritionWords = nutrition ? [...nutrition.captions.map((c) => c.text), ...nutrition.notes.map((n) => n.text)].join(' ') : '';
  const original = p.shots.find((sh) => sh.id === 'original');
  const labelled = Boolean(original && original.notes.some((n) => /source dish/i.test(n.text)));
  const ordered = p.shots.every((sh, i) => i === 0 || sh.trimBefore >= p.shots[i - 1]!.trimBefore);
  const waitMarked = p.shots.some((sh) => Boolean(sh.trim));
  return [
    check('truth.one_take', new Set([p.footage.src]).size === 1 && ordered, 'every shot from one continuous capture of one adaptation, in recorded order'),
    check('truth.source_labelled', labelled, 'the original photo is labelled as the source dish'),
    check('truth.nutrition_estimate', /estimate/i.test(nutritionWords), 'nutrition is called an estimate where it is shown'),
    check('truth.wait_marked', waitMarked, 'the shortened adaptation wait is said on screen'),
    check('truth.no_numbers_invented', !/\b\d{3,}\b/.test(all.replace(/½|¾/g, '')), 'no large numbers typed into captions (the screen shows them)'),
  ];
}
