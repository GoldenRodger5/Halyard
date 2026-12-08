/** Liquid in a tilted cylindrical cup and the stream that leaves it. Pure math, shared by the SVG composition and the Blender bake.
 * Cup-local axes: x across the cup toward the pouring side, a along the cup's axis from the base (0) to the rim (h).
 * Tilt is the rotation, in radians, of the cup toward +x (the pouring side); world y is up.
 */
const TAU = Math.PI * 2;

export interface Cup { radius: number; height: number }
export type Pt = readonly [number, number];

/** World y of the lowest point of the rim at this tilt. Liquid above this plane spills. */
export function lipLevel(cup: Cup, tilt: number): number {
  return -cup.radius * Math.sin(tilt) + cup.height * Math.cos(tilt);
}

/** Fraction of the cup's volume that lies below the horizontal plane y = L (world, relative to the cup base). Numerical on a polar grid. */
export function volumeBelow(cup: Cup, tilt: number, level: number, grid = 96): number {
  const c = Math.cos(tilt), s = Math.sin(tilt);
  if (!(c > 0.02)) throw new Error('volumeBelow needs a tilt under about 89 degrees.');
  let acc = 0, area = 0;
  for (let i = 0; i < grid; i++) {
    const r = ((i + 0.5) / grid) * cup.radius;
    const n = Math.max(8, Math.round(grid * 0.5 * (r / cup.radius) * 2));
    for (let j = 0; j < n; j++) {
      const phi = ((j + 0.5) / n) * TAU;
      const x = r * Math.cos(phi);
      const column = Math.min(cup.height, Math.max(0, (level + x * s) / c));
      const w = r; // polar area element, constant angular step per ring
      acc += column * w / n; area += cup.height * w / n;
    }
  }
  return acc / area;
}

/** The plane level y = L at which the cup holds `fraction` of its volume (bisection). Defined for fractions the tilt can hold. */
export function levelForFill(cup: Cup, tilt: number, fraction: number): number {
  let lo = -cup.radius * Math.sin(Math.abs(tilt)) - 1e-6, hi = cup.height * Math.cos(tilt) + cup.radius * Math.abs(Math.sin(tilt)) + 1e-6;
  for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (volumeBelow(cup, tilt, mid) < fraction) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/** The most the cup can hold at this tilt without spilling, as a fraction of its volume. */
export function capacityFraction(cup: Cup, tilt: number): number {
  return volumeBelow(cup, tilt, lipLevel(cup, tilt));
}

/** One step of the spill: the cup keeps min(what it held, what the tilt allows). Returns the new fraction and what left the cup this step. */
export function spillStep(cup: Cup, tilt: number, held: number): { held: number; spilled: number } {
  const cap = capacityFraction(cup, tilt);
  const next = Math.min(held, cap);
  return { held: next, spilled: held - next };
}

/** Cross-section of the liquid in the cup's x-a plane: the rectangle clipped below the line a = (L + x sin t) / cos t. Returns polygon vertices in cup-local coordinates. */
export function liquidCrossSection(cup: Cup, tilt: number, level: number): Pt[] {
  const c = Math.cos(tilt), s = Math.sin(tilt);
  const rect: Pt[] = [[-cup.radius, 0], [cup.radius, 0], [cup.radius, cup.height], [-cup.radius, cup.height]];
  // Keep points where a <= (L + x s) / c, i.e. g(p) = (L + x s) / c - a >= 0.
  const g = (p: Pt) => (level + p[0] * s) / c - p[1];
  const out: Pt[] = [];
  for (let i = 0; i < rect.length; i++) {
    const a = rect[i]!, b = rect[(i + 1) % rect.length]!, ga = g(a), gb = g(b);
    if (ga >= 0) out.push(a);
    if ((ga >= 0) !== (gb >= 0)) { const u = ga / (ga - gb); out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); }
  }
  return out;
}

export function polygonArea(poly: readonly Pt[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) { const p = poly[i]!, q = poly[(i + 1) % poly.length]!; a += p[0] * q[1] - q[0] * p[1]; }
  return Math.abs(a) / 2;
}

export interface Stream { points: Array<readonly [number, number, number]>; landing: readonly [number, number, number]; flight: number }

/** The ballistic arc of a stream leaving the lip at `lip` with velocity `v` until it reaches the plane y = floorY. `n` samples along the arc. */
export function streamPoints(lip: readonly [number, number, number], v: readonly [number, number, number], floorY: number, n: number, g = 9.81): Stream {
  if (lip[1] <= floorY) return { points: [lip], landing: lip, flight: 0 };
  // y(t) = y0 + vy t - g t^2 / 2 = floorY
  const disc = v[1] * v[1] + 2 * g * (lip[1] - floorY);
  const flight = (v[1] + Math.sqrt(disc)) / g;
  const at = (t: number): readonly [number, number, number] => [lip[0] + v[0] * t, lip[1] + v[1] * t - (g * t * t) / 2, lip[2] + v[2] * t];
  const points = Array.from({ length: n + 1 }, (_, i) => at((flight * i) / n));
  return { points, landing: at(flight), flight };
}

/** Stream thickness from a normalised flow (0..1): a thin thread, then a rope. Thins slightly as it falls (it accelerates). */
export function streamWidth(flow: number, along: number, thread = 0.004, rope = 0.016): number {
  const f = Math.max(0, Math.min(1, flow));
  return (thread + (rope - thread) * f) * (1 - 0.35 * Math.max(0, Math.min(1, along)));
}
