import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { openStudio, renderVideo } from '../studio.js';
import type { EndCard, HybridFilmProps, Layer } from '../../video/HybridFilm.js';
import { HYBRID_STUDIO, RECIPEFIX_ICON_SHA256 } from './hybridProofs.js';

/**
 * Proof C, "Ready to Cook" (2026-12-09 rough cut). The ONLY picture is K1, a genuine RecipeFix capture: the kitchen screen
 * of a disposable FREE QA account, live recipefix.app, 2026-11-13 (RecipeFix-Launch/screens/README.md and appstore-v3/README.md).
 * Nothing on it is drawn or edited; the film scrolls it and adds type and one red ring. The recording p09-kitchen.mp4 is NOT used:
 * it never shows the "Ready to cook" section, and it shows the retired Creamy Tuscan photograph.
 * Claims come from TIER_MATRIX at recipe-fix origin/main 3e51c0363 (entitlements.ts: "See what you can cook from your kitchen"
 * anonymous false, free true; "Shop what a kitchen recipe is missing, in one tap" free false, Plus true).
 */
export const K1_FILE = '/Volumes/T9/RecipeFix-Launch/screens/raw-v3/07-kitchen.png';
export const K1_SHA256 = 'e0e9323b9fd37ceac04bfb34134a5c19ef69473e1d3dc994c09b0c20d2d316f7';
export const C_CAPTURED = '2026-11-13';
const NAVY = '#1B2A4A', RED = '#B3261E', PAPER = '#F6EBD3';
const SCALE = 1080 / 1320;           // the capture is 1320 x 2868; it is shown full width
const K1_H = Math.round(2868 * SCALE); // 2346
export const C_SCROLL = 426;          // px of scroll: the "A short shop away" card and its button come into the 1920 px window

export function readyToCookTimeline(): { layers: Layer[]; end: EndCard; seconds: number } {
  const pill = (from: number, to: number, text: string, y: number, size = 46): Layer => ({ type: 'text', from, to, text, x: 40, y, w: 1000, size, font: 'bold', color: '#FFF6E5', bg: 'rgba(27,42,74,0.92)', align: 'center' });
  const layers: Layer[] = [
    { type: 'rect', from: 0, to: 18.4, x: 0, y: 0, w: 1080, h: 1920, color: PAPER },
    { type: 'media', kind: 'image', src: 'c/k1-kitchen.png', from: 0, to: 18.4, rect: [0, 0, 1080, K1_H], dy: [[0, 0], [5.2, 0], [9.6, -C_SCROLL], [18.4, -C_SCROLL]] },
    { type: 'text', from: 0, to: 5.0, text: 'Nothing planned. Nothing to buy.', x: 40, y: 104, w: 1000, size: 56, font: 'bold', color: NAVY, fadeIn: 0, fadeOut: 0.3 },
    pill(5.4, 9.6, 'Ready to cook, or one short shop away', 100),
    pill(10.2, 12.4, 'Seeing what you can cook:\nfree with an account', 100),
    { type: 'rect', from: 10.6, to: 18.4, x: 620, y: 1566, w: 402, h: 112, color: 'transparent', radius: 40, border: `6px solid ${RED}`, opacity: [[10.6, 0], [11.0, 1]] },
    pill(12.4, 14.0, 'Adding what is missing\nto your list: Plus', 100, 46),
    { type: 'text', from: 0, to: 14.0, text: `Example kitchen. Screen captured ${C_CAPTURED}.\nNutrition shown is estimated.`, x: 40, y: 1812, w: 1000, size: 34, font: 'bold', color: '#FFF6E5', bg: 'rgba(27,42,74,0.92)', align: 'center', fadeIn: 0 },
  ];
  return {
    layers, seconds: 18.4,
    end: {
      from: 14.0, title: 'Ready to cook?', subtitle: '', bg: '#F6EBD3', ink: '#1E1B18', top: 330, brand: { icon: 'c/recipefix-icon.svg', name: 'RecipeFix', line: 'recipefix.app', top: 60 },
      lines: [
        { text: 'See what you can cook from your kitchen:', size: 48, bold: true, gap: 40 }, { text: 'free with an account.', size: 48, bold: true, gap: 6 },
        { text: 'Adding what is missing to your list\nis part of RecipeFix Plus.', size: 44, gap: 60 },
        { text: 'Example kitchen. Photos on the recipe cards are\nlicensed stock from RecipeFix Originals.', size: 36, gap: 80 },
      ],
    },
  };
}

/** An UNAPPROVED rough cut: silent, draft-labelled, never a final. K1 and the product mark are byte-checked before anything renders. */
export async function makeReadyToCookRoughCut(opts: { outDir: string; root?: string; workDir?: string }) {
  const root = opts.root ?? HYBRID_STUDIO;
  const sha = (f: string): string => createHash('sha256').update(readFileSync(f)).digest('hex');
  if (!existsSync(K1_FILE) || sha(K1_FILE) !== K1_SHA256) throw new Error(`K1 (${K1_FILE}) is not the capture the claims were checked against (${K1_SHA256}).`);
  const icon = path.join(root, 'B1-onion-second-key/production/plates/recipefix-icon.svg');
  if (sha(icon) !== RECIPEFIX_ICON_SHA256) throw new Error('The RecipeFix mark is not the pinned file.');
  const st = openStudio('hybrid', 'c2-ready-to-cook', '2026-12-09', opts.workDir ?? path.join(root, 'C2-product-story/_render'), { brand: 'recipefix', brandMark: false });
  mkdirSync(path.join(st.pub, 'c'), { recursive: true });
  copyFileSync(K1_FILE, path.join(st.pub, 'c/k1-kitchen.png')); copyFileSync(icon, path.join(st.pub, 'c/recipefix-icon.svg'));
  const film = readyToCookTimeline();
  const name = 'C2-ready-to-cook-rough-cut-v1';
  const props: HybridFilmProps = { layers: film.layers, end: film.end, audio: null, draftLabel: `UNAPPROVED ROUGH CUT · ${name}` };
  const file = await renderVideo(st, 'HybridFilm', props as unknown as Record<string, unknown>, Math.round(film.seconds * 30), name, { outDir: opts.outDir, audio: 'silent', crf: 16 });
  return { file, sha256: sha(file), k1Sha256: K1_SHA256, seconds: film.seconds };
}

/**
 * Proof C v2 (2026-12-09): a GENUINE new recording of the live kitchen, replacing the single still. One session on
 * recipefix.app, the existing flagged QA evaluation account (free tier, not Plus), 390x844 css px at 2x in headless Chromium (Chrome DevTools screencast frames, 780 x 1688, assembled at 30 fps). The page is
 * "My kitchen" (/what-can-i-make). Two foods are typed, the one saved recipe shows under "A short shop away" with the card's
 * own "Have 2 of 4" line and its "Add missing with Plus" button; two more are typed and the SAME recipe moves to "Ready to
 * cook" ("You have all 4 . assumes ..."). Nothing is drawn or composited: the film crops the app header and tab bar, cuts
 * four spans of the recording and adds type in bands that never touch the screen. The saved recipe's photo was never loaded
 * (provenance unknown), so the card shows its own placeholder. The recording is pinned by hash; pantry rows added for it were
 * deleted and the pantry read back identical (live-capture-20261209/pantry-*.json).
 */
export const LIVE_FILE = '/Volumes/T9/Halyard-media/claude-20261208-hybrid-studio/C2-product-story/live-capture-20261209/proofC-kitchen-live-20261209.mp4';
export const LIVE_SHA256 = '2b8fe603b93f556a6c840cab4b4e3fbd4cd45838e6765810d5ba654dace31da3';
export const LIVE_RECORDED = '2026-12-09';
/** Spans of the recording used (source seconds), in film order. Each plays at 1x; the film's own clock is the running sum. */
export const LIVE_SPANS: ReadonlyArray<{ from: number; seconds: number }> = [
  { from: 10.0, seconds: 4.0 },  // type "marinara sauce"; the chips read Marinara sauce, Tortellini
  { from: 17.0, seconds: 4.5 },  // scroll to "A short shop away": Have 2 of 4, Add missing with Plus
  { from: 30.5, seconds: 3.0 },  // type "cottage cheese" (baby spinach was typed just before)
  { from: 39.0, seconds: 4.0 },  // scroll to "Ready to cook": You have all 4
];
/** Rows 130 to 1558 of the 780 x 1688 recording (the app header and tab bar are cut), scaled to exactly the rectangle it fills. */
export const LIVE_CROP = 'crop=780:1428:0:130,scale=760:1392:flags=lanczos,setsar=1';
/** The ffmpeg arguments that turn the pinned recording into the 1080 x 1920 stage picture: four spans, cropped, back to back, on the paper ground. */
export function liveStageArgs(input: string, out: string): string[] {
  const parts = LIVE_SPANS.map((sp, i) => `[0:v]trim=start=${sp.from}:duration=${sp.seconds},setpts=PTS-STARTPTS,${LIVE_CROP}[v${i}]`);
  const graph = [...parts, `${LIVE_SPANS.map((_, i) => `[v${i}]`).join('')}concat=n=${LIVE_SPANS.length}:v=1:a=0[ph]`, `color=c=0xF6EBD3:s=1080x1920:r=30:d=${LIVE_END_FROM}[bg]`, `[bg][ph]overlay=${LIVE_PHONE[0]}:${LIVE_PHONE[1]}:eof_action=pass,fps=30,format=yuv420p[o]`].join(';');
  return ['-v', 'error', '-y', '-i', input, '-filter_complex', graph, '-map', '[o]', '-t', String(LIVE_END_FROM), '-c:v', 'libx264', '-crf', '12', '-pix_fmt', 'yuv420p', out];
}
const LIVE_PHONE: [number, number, number, number] = [160, 330, 760, 1392];
export const LIVE_SECONDS = 19.5;
export const LIVE_END_FROM = 15.5;

export function liveReadyToCookTimeline(): { layers: Layer[]; end: EndCard; seconds: number } {
  const pill = (from: number, to: number, text: string): Layer => ({ type: 'text', from, to, text, x: 40, y: 124, w: 1000, size: 46, font: 'bold', color: '#FFF6E5', bg: 'rgba(27,42,74,0.92)', align: 'center', fadeIn: 0.15, fadeOut: 0.15 });
  const layers: Layer[] = [{ type: 'rect', from: 0, to: LIVE_END_FROM, x: 0, y: 0, w: 1080, h: 1920, color: PAPER }];
  // ONE full-frame picture: the recording's four spans, cropped and set on the paper ground by `liveStageArgs` (the layer engine does not size a video into a smaller rectangle)
  layers.push({ type: 'media', kind: 'video', src: 'c/live-stage.mp4', from: 0, to: LIVE_END_FROM });
  layers.push(
    { type: 'rect', from: 0, to: LIVE_END_FROM, x: LIVE_PHONE[0] - 6, y: LIVE_PHONE[1] - 6, w: LIVE_PHONE[2] + 12, h: LIVE_PHONE[3] + 12, color: 'transparent', radius: 30, border: `6px solid ${NAVY}` },
    pill(0, 4.0, 'My kitchen:\ntype what you have'),
    pill(4.0, 6.6, 'A short shop away:\nthe card says what is missing'),
    pill(6.6, 8.5, 'Adding what is missing\nto your list: Plus'),
    { type: 'rect', from: 6.8, to: 8.5, x: 176, y: 1076, w: 316, h: 70, color: 'transparent', radius: 30, border: `6px solid ${RED}`, opacity: [[6.8, 0], [7.2, 1]] },
    pill(8.5, 11.5, 'Add the missing foods\nto My kitchen'),
    pill(11.5, LIVE_END_FROM, 'Seeing what you can cook:\nfree with an account'),
    { type: 'text', from: 0, to: LIVE_END_FROM, text: `Example kitchen, recorded live on recipefix.app, ${LIVE_RECORDED}.\nNutrition shown is estimated.`, x: 40, y: 1760, w: 1000, size: 32, font: 'bold', color: NAVY, align: 'center' },
  );
  return {
    layers, seconds: LIVE_SECONDS,
    end: {
      from: LIVE_END_FROM, title: 'Ready to cook?', subtitle: '', bg: '#F6EBD3', ink: '#1E1B18', top: 330, brand: { icon: 'c/recipefix-icon.svg', name: 'RecipeFix', line: 'recipefix.app', top: 60 },
      lines: [
        { text: 'See what you can cook from your kitchen:', size: 48, bold: true, gap: 40 }, { text: 'free with an account.', size: 48, bold: true, gap: 6 },
        { text: 'Adding what is missing to your list\nis part of RecipeFix Plus.', size: 44, gap: 60 },
        { text: `Example kitchen, recorded ${LIVE_RECORDED}.`, size: 36, gap: 80 },
      ],
    },
  };
}

/** An UNAPPROVED rough cut (v2, from the live recording): silent, draft-labelled. The v1 still-based cut is left untouched. */
export async function makeLiveReadyToCookRoughCut(opts: { outDir: string; root?: string; workDir?: string }) {
  const root = opts.root ?? HYBRID_STUDIO;
  const sha = (f: string): string => createHash('sha256').update(readFileSync(f)).digest('hex');
  if (!existsSync(LIVE_FILE) || sha(LIVE_FILE) !== LIVE_SHA256) throw new Error(`The live recording (${LIVE_FILE}) is not the capture the claims were checked against (${LIVE_SHA256}).`);
  const icon = path.join(root, 'B1-onion-second-key/production/plates/recipefix-icon.svg');
  if (sha(icon) !== RECIPEFIX_ICON_SHA256) throw new Error('The RecipeFix mark is not the pinned file.');
  const st = openStudio('hybrid', 'c2-ready-to-cook-live', '2026-12-09', opts.workDir ?? path.join(root, 'C2-product-story/_render'), { brand: 'recipefix', brandMark: false });
  mkdirSync(path.join(st.pub, 'c'), { recursive: true });
  execFileSync('ffmpeg', liveStageArgs(LIVE_FILE, path.join(st.pub, 'c/live-stage.mp4')));
  copyFileSync(icon, path.join(st.pub, 'c/recipefix-icon.svg'));
  const film = liveReadyToCookTimeline();
  const name = 'C2-ready-to-cook-live-rough-cut-v2';
  const props: HybridFilmProps = { layers: film.layers, end: film.end, audio: null, draftLabel: `UNAPPROVED ROUGH CUT · ${name}` };
  const file = await renderVideo(st, 'HybridFilm', props as unknown as Record<string, unknown>, Math.round(film.seconds * 30), name, { outDir: opts.outDir, audio: 'silent', crf: 16 });
  return { file, sha256: sha(file), liveSha256: LIVE_SHA256, seconds: film.seconds };
}
