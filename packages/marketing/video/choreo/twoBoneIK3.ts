/** Two-bone reach in 3D with a pole vector: where the joint (elbow, knee) sits when a limb of lengths l1, l2 reaches a target.
 * Pure math on [x, y, z] triples; the rig turns the returned joint and hand positions into aimed, parented bones.
 */
export type V3 = readonly [number, number, number];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V3): V3 => { const l = len(a); return l === 0 ? [0, 0, 0] : [a[0] / l, a[1] / l, a[2] / l]; };

export interface Limb3 { joint: V3; hand: V3; reached: boolean }

/** `pole` is a direction the joint should bend toward (the elbow points toward it); it is made perpendicular to the root-to-target line.
 * An out-of-reach target is clamped to full stretch along the same line (reached = false). A target closer than |l1 - l2| is pushed out to that distance.
 */
export function twoBoneIK3(root: V3, target: V3, pole: V3, l1: number, l2: number): Limb3 {
  if (!(l1 > 0 && l2 > 0)) throw new Error('twoBoneIK3 needs positive bone lengths.');
  const d = sub(target, root);
  const raw = len(d);
  const lo = Math.abs(l1 - l2) + 1e-9, hi = l1 + l2;
  const dist = Math.min(hi, Math.max(lo, raw));
  const dir: V3 = raw === 0 ? [0, 0, -1] : norm(d);
  const along = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  let perp = sub(pole, mul(dir, dot(pole, dir)));
  if (len(perp) < 1e-9) perp = sub([0, 0, -1], mul(dir, dir[2] * -1)); // pole parallel to the line: fall back to "down"
  const joint = add(add(root, mul(dir, along)), mul(norm(perp), h));
  const hand = add(root, mul(dir, dist));
  return { joint, hand, reached: raw <= hi + 1e-9 && raw >= lo - 1e-9 };
}
