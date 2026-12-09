import { createHash } from 'node:crypto';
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
