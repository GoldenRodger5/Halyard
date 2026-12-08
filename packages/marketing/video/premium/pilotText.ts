/** Caption data shared by the two premium-pilot films, their render runner and their tests. Pure: no Remotion import.
 * A caption is a block of text with a fixed top-left, width and size; `capRect` estimates the box it really fills so a
 * test can sweep it against the subjects that share the frame (video/choreo/clearZone.ts).
 */
import type { Rect } from '../choreo/clearZone.js';

export interface Cap {
  id: string;
  from: number; to: number; // seconds
  text: string;
  x: number; y: number; w: number;
  size: number;
  family: 'serif' | 'sans';
  weight?: 400 | 600;
  color: string;
  lh?: number;
  align?: 'left' | 'center';
  /** Fully in at its first frame (frame 0 is the cover: it must be a finished picture). */
  pre?: boolean;
  /** Seconds between words entering. */
  stagger?: number;
  /** Small print (end card), not narration: excluded from the last-caption-end figure. */
  card?: boolean;
}

/** Average glyph advance in em, deliberately generous so an estimate errs toward a wider box. */
export const EM = { serif: 0.36, sans: 0.52 } as const;

export function wrapLines(text: string, size: number, family: 'serif' | 'sans', width: number): string[] {
  const adv = size * EM[family];
  const lines: string[] = [];
  let cur = '';
  for (const word of text.split(' ')) {
    const next = cur ? `${cur} ${word}` : word;
    if (next.length * adv > width && cur) { lines.push(cur); cur = word; } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

export function capRect(c: Cap): Rect {
  const lines = wrapLines(c.text, c.size, c.family, c.w);
  const adv = c.size * EM[c.family];
  const widest = Math.min(c.w, Math.max(...lines.map((l) => l.length * adv)));
  const h = lines.length * c.size * (c.lh ?? 1.12);
  if (c.align === 'center') { const mid = c.x + c.w / 2; return { x0: mid - widest / 2, y0: c.y, x1: mid + widest / 2, y1: c.y + h }; }
  return { x0: c.x, y0: c.y, x1: c.x + widest, y1: c.y + h };
}

export const lastCaptionEnd = (caps: readonly Cap[]): number => Math.max(...caps.filter((c) => !c.card).map((c) => c.to));
export const activeCaps = (caps: readonly Cap[], t: number): Cap[] => caps.filter((c) => t >= c.from && t < c.to);
/** Every string a viewer reads, for the dash and wording checks. */
export const visibleCopy = (caps: readonly Cap[]): string[] => caps.map((c) => c.text);
