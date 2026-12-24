/** Kinetic type timing: per-character and per-word entrances with overshoot. Pure math; the composition draws the glyphs. */
import { springStep } from './posePath.js';

export interface GlyphState { char: string; opacity: number; dy: number; scale: number }

/** A character's entrance: it starts `rise` px low and small, springs in and overshoots, staggered `stagger` time units per character. */
export function typeReveal(text: string, t: number, opts: { stagger: number; rise?: number; zeta?: number; omega?: number; start?: number } = { stagger: 0.03 }): GlyphState[] {
  const rise = opts.rise ?? 40, zeta = opts.zeta ?? 0.55, omega = opts.omega ?? 18, start = opts.start ?? 0;
  return [...text].map((char, i) => {
    const s = springStep(t - start - i * opts.stagger, zeta, omega);
    return { char, opacity: Math.min(1, s * 3), dy: rise * (1 - s), scale: 0.6 + 0.4 * s };
  });
}

/** A slam: scale from `from` down to 1 with a hard stop and one small bounce. t in time units since the hit. */
export function slamScale(t: number, from = 1.9): number {
  if (t < 0) return from;
  return 1 + (from - 1) * (1 - springStep(t, 0.4, 22));
}
