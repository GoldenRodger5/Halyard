/**
 * §582. The colour a frame stands on, and how large its type is set.
 *
 * Every flat frame in every format was the brand's background with small type
 * on it. For RecipeFix that is cream, so a photograph was followed by a blank
 * page, and four formats looked like one. The brand owns more than one colour.
 * This derives a small set of grounds from the tokens it already has and gives
 * each scene one, so consecutive scenes contrast and each piece has a rhythm.
 *
 * Every colour is solved against measured contrast. Nothing here names a
 * product, and a dark brand goes through the same path.
 *
 * No Node imports (gotcha 10).
 */
import type { BrandTokens } from '../brand.js';
import { contrastRatio } from './captionStyle.js';

export const GROUND_IDS = ['paper', 'ink', 'primary', 'accent', 'tint'] as const;
export type GroundId = (typeof GROUND_IDS)[number];

export interface StageGround {
  id: GroundId;
  bg: string;
  /** Main type. At least 4.5:1 on `bg`. */
  fg: string;
  /** Labels and sources. At least 4.5:1 on `bg`. */
  soft: string;
  /** A word the voice has not reached. At least 3:1, the floor for large type. */
  waiting: string;
  /** Marks, rules and figures. At least 3:1 on `bg`. */
  mark: string;
}

const WHITE = '#FFFFFF';

function parse(hex: string): [number, number, number] {
  const v = hex.replace('#', '');
  const full = v.length === 3 ? [...v].map((c) => c + c).join('') : v;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
}

/** `amount` of the way from one colour to another. */
export function blend(from: string, to: string, amount: number): string {
  const a = parse(from);
  const b = parse(to);
  return `#${a.map((v, i) => Math.round(v + (b[i]! - v) * amount).toString(16).padStart(2, '0')).join('')}`;
}

/** Step `colour` toward `toward` until it clears `ratio` on `against`. */
export function until(colour: string, toward: string, against: string, ratio: number): string {
  for (let step = 0; step <= 20; step += 1) {
    const out = blend(colour, toward, step / 20);
    if (contrastRatio(out, against) >= ratio) return out;
  }
  return toward;
}

/** The darkest and lightest colours the brand itself uses. */
function ends(brand: BrandTokens): { dark: string; light: string } {
  const inkIsDark = contrastRatio(brand.ink, WHITE) >= contrastRatio(brand.background, WHITE);
  const dark = inkIsDark ? brand.ink : brand.background;
  const light = inkIsDark ? brand.background : brand.ink;
  /* A mid-tone at either end cannot carry type, so it is pushed out until it can. */
  return { dark: until(dark, '#000000', WHITE, 12), light: until(light, WHITE, '#000000', 14) };
}

function ground(id: GroundId, bg: string, fg: string, mark: string): StageGround {
  return {
    id,
    bg,
    fg,
    soft: until(blend(fg, bg, 0.3), fg, bg, 4.5),
    waiting: until(blend(fg, bg, 0.6), fg, bg, 3),
    mark: until(mark, fg, bg, 3),
  };
}

export function stageGrounds(brand: BrandTokens): Record<GroundId, StageGround> {
  const { dark, light } = ends(brand);
  const deepPrimary = until(brand.primary, dark, light, 4.6);
  const deepAccent = until(brand.accent, dark, light, 4.6);
  const tint = until(blend(brand.primary, light, 0.62), light, dark, 7);
  return {
    paper: ground('paper', light, dark, brand.primary),
    ink: ground('ink', dark, light, brand.primary),
    primary: ground('primary', deepPrimary, light, blend(brand.primary, light, 0.62)),
    accent: ground('accent', deepAccent, light, blend(brand.accent, light, 0.62)),
    tint: ground('tint', tint, dark, deepPrimary),
  };
}

/** Which grounds suit a scene, loudest first. A turn has to break from what came before. */
const SUITS: Record<string, GroundId[]> = {
  hook: ['primary', 'ink', 'accent'],
  setup: ['tint', 'paper'],
  detail: ['tint', 'accent', 'paper', 'primary'],
  turn: ['ink', 'primary'],
  payoff: ['primary', 'accent', 'ink'],
  close: ['paper', 'tint'],
  /* The roles a creative plan uses. */
  demo: ['paper', 'ink'],
  before: ['tint', 'paper'],
  change: ['ink', 'primary'],
  after: ['primary', 'accent'],
  proof: ['paper', 'tint'],
  myth: ['ink', 'primary'],
  fact: ['primary', 'accent'],
  result: ['primary', 'accent', 'ink'],
  cta: ['primary', 'paper'],
};

/**
 * One ground per scene.
 *
 * Never the same ground twice running, and the least used one that suits. The
 * starting point comes from the piece's own words, so two pieces of the same
 * format do not open on the same colour, and a re-render is identical.
 */
export function groundsForScenes(roles: readonly string[], seedText = ''): GroundId[] {
  let seed = 7;
  for (const ch of seedText) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const used = new Map<GroundId, number>();
  const out: GroundId[] = [];
  for (const [i, role] of roles.entries()) {
    const suits = SUITS[role] ?? SUITS.detail!;
    const turned = suits.map((_, k) => suits[(k + seed + i) % suits.length]!);
    const open = turned.filter((g) => g !== out[i - 1]);
    const pick = open.sort((a, b) => (used.get(a) ?? 0) - (used.get(b) ?? 0))[0]!;
    used.set(pick, (used.get(pick) ?? 0) + 1);
    out.push(pick);
  }
  return out;
}

/** The brand as one ground sees it, for drawing code that takes a brand rather than a ground. */
export function brandOnGround(brand: BrandTokens, ground: StageGround): BrandTokens {
  return { ...brand, background: ground.bg, ink: ground.fg, muted: ground.soft, primary: ground.mark };
}

/**
 * Average glyph advance by family, as a share of the font size.
 *
 * Rounded up. Too wide sets a line a little small, too narrow runs it off the
 * frame. An unknown family gets the widest.
 */
const ADVANCE: Array<[RegExp, number]> = [
  [/instrument serif/i, 0.42],
  [/fraunces/i, 0.53],
  [/bricolage|dm sans/i, 0.54],
  [/inter|archivo/i, 0.56],
];

export function advanceFor(family: string): number {
  return ADVANCE.find(([re]) => re.test(family))?.[1] ?? 0.6;
}

/** How many lines `text` wraps to, or Infinity when one word is wider than the column. */
export function linesAt(text: string, size: number, width: number, advance: number): number {
  const fits = Math.floor(width / (size * advance));
  let lines = 1;
  let run = 0;
  for (const word of text.trim().split(/\s+/)) {
    if (word.length > fits) return Infinity;
    if (run > 0 && run + 1 + word.length > fits) {
      lines += 1;
      run = word.length;
    } else run += (run > 0 ? 1 : 0) + word.length;
  }
  return lines;
}

/**
 * The largest size at which a line fits its box.
 *
 * The old sizes were four constants picked by word count, and they left most of
 * the frame empty. This fills the room there is. The grid is coarse so a small
 * edit does not change the size.
 */
export function fitType(
  text: string,
  box: { width: number; height: number },
  opts: { max: number; min?: number; family: string; lineHeight?: number },
): number {
  const advance = advanceFor(opts.family);
  const min = opts.min ?? 44;
  for (let size = opts.max; size > min; size -= 6) {
    if (linesAt(text, size, box.width, advance) * size * (opts.lineHeight ?? 1) <= box.height) return size;
  }
  return min;
}
