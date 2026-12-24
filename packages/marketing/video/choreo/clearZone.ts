/** Caption placement against moving subjects: rectangles in frame pixels, an overlap test, a sweep that samples a caption
 * against the subjects on a time grid, and a chooser for the first band that stays clear. Pure math.
 */
export interface Rect { x0: number; y0: number; x1: number; y1: number }

export const rectsOverlap = (a: Rect, b: Rect): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
export const insideRect = (inner: Rect, outer: Rect): boolean => inner.x0 >= outer.x0 && inner.y0 >= outer.y0 && inner.x1 <= outer.x1 && inner.y1 <= outer.y1;

export interface CaptionBox { text: string; from: number; to: number; box: Rect }

/** Every sample time (seconds, on a `step` grid, caption window inclusive of its start) at which the caption's box overlaps an obstacle,
 * or leaves `safe`. `obstaclesAt(t)` returns the subject rectangles on screen at time t.
 */
export function captionCollisions(captions: readonly CaptionBox[], obstaclesAt: (t: number) => readonly Rect[], safe: Rect, step = 0.5): Array<{ text: string; t: number; reason: 'overlap' | 'outside-safe' }> {
  if (!(step > 0)) throw new Error('captionCollisions needs step > 0.');
  const found: Array<{ text: string; t: number; reason: 'overlap' | 'outside-safe' }> = [];
  for (const c of captions) {
    for (let t = c.from; t < c.to - 1e-9; t += step) {
      if (!insideRect(c.box, safe)) { found.push({ text: c.text, t: Number(t.toFixed(3)), reason: 'outside-safe' }); continue; }
      if (obstaclesAt(t).some((o) => rectsOverlap(c.box, o))) found.push({ text: c.text, t: Number(t.toFixed(3)), reason: 'overlap' });
    }
  }
  return found;
}

/** The first candidate band (in the given preference order) that clears every obstacle over [from, to] on the grid; null when none does. */
export function firstClearBand(candidates: readonly Rect[], obstaclesAt: (t: number) => readonly Rect[], from: number, to: number, step = 0.25): Rect | null {
  for (const band of candidates) {
    let clear = true;
    for (let t = from; t <= to + 1e-9 && clear; t += step) if (obstaclesAt(t).some((o) => rectsOverlap(band, o))) clear = false;
    if (clear) return band;
  }
  return null;
}
