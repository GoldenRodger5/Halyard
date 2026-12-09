/** Dead-hold detection for baked animation: a stretch of frames where nothing moves. Pure math over per-frame channel values,
 * so the same check runs on a bake before a slow render and on any other channel table.
 */
export interface Hold { startFrame: number; endFrame: number; seconds: number }

/** Spans where every channel stays within `epsilon` of its value at the span's first frame, longer than `maxSeconds`.
 * `frames[i]` is the channel vector at frame i. `endFrame` is the last frame still inside the hold.
 */
export function deadHolds(frames: ReadonlyArray<readonly number[]>, fps: number, maxSeconds: number, epsilon: number): Hold[] {
  if (!(fps > 0) || !(maxSeconds >= 0) || !(epsilon >= 0)) throw new Error('deadHolds needs fps > 0, maxSeconds >= 0, epsilon >= 0.');
  const out: Hold[] = [];
  let start = 0;
  const flush = (end: number) => { const seconds = (end - start + 1) / fps; if (seconds > maxSeconds) out.push({ startFrame: start, endFrame: end, seconds }); };
  for (let i = 1; i < frames.length; i++) {
    const a = frames[start]!, b = frames[i]!;
    let moved = false;
    for (let k = 0; k < b.length; k++) if (Math.abs(b[k]! - a[k]!) > epsilon) { moved = true; break; }
    if (moved) { flush(i - 1); start = i; }
  }
  if (frames.length > 0) flush(frames.length - 1);
  return out;
}
