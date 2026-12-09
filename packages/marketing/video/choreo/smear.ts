/** Smear frames: stacked, fading copies along a fast move, so a limb or a cup reads as a streak instead of two poses. Pure math. */
export interface Ghost { x: number; y: number; opacity: number; stretch: number }

/** Ghost copies trailing from `cur` back toward `prev`. Nothing below `minSpeed` (units per frame): smear belongs to fast moves only. */
export function smearGhosts(prev: { x: number; y: number }, cur: { x: number; y: number }, count: number, minSpeed: number): Ghost[] {
  const speed = Math.hypot(cur.x - prev.x, cur.y - prev.y);
  if (speed < minSpeed || count < 1) return [];
  const out: Ghost[] = [];
  for (let i = 1; i <= count; i++) {
    const u = i / (count + 1);
    out.push({ x: cur.x + (prev.x - cur.x) * u, y: cur.y + (prev.y - cur.y) * u, opacity: 0.55 * (1 - u), stretch: 1 + 0.25 * u });
  }
  return out;
}

/** A "smear frame" decision: only the frames inside the fastest part of a move get one, to keep it from becoming a blur on everything. */
export function isSmearFrame(speed: number, peakSpeed: number): boolean {
  return peakSpeed > 0 && speed >= 0.6 * peakSpeed;
}
