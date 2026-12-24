/** Two-bone reach in one plane (shoulder to elbow to hand), the arm and leg solver for rigged characters. Pure math.
 * Angles are degrees measured from the +x axis, counter-clockwise (x right, y up in the plane of the limb).
 */
export interface LimbPose { /** Direction of the upper bone. */ rootDeg: number; /** Bend at the joint: 0 is a straight limb, positive bends toward `bend`. */ jointDeg: number; hand: readonly [number, number]; reached: boolean }

const deg = (r: number) => (r * 180) / Math.PI;
const rad = (d: number) => (d * Math.PI) / 180;

/** Solve for a target. `bend` +1 puts the joint on the counter-clockwise side of the root-to-target line, -1 the other side.
 * A target out of reach is clamped to the arm's full stretch along the same direction (reached = false); a target closer than |l1 - l2| is clamped to the fully folded limb.
 */
export function twoBoneIK(root: readonly [number, number], target: readonly [number, number], l1: number, l2: number, bend: 1 | -1 = 1): LimbPose {
  if (!(l1 > 0 && l2 > 0)) throw new Error('twoBoneIK needs positive bone lengths.');
  const dx = target[0] - root[0], dy = target[1] - root[1];
  const raw = Math.hypot(dx, dy);
  const dir = raw === 0 ? 0 : Math.atan2(dy, dx);
  const reach = Math.min(l1 + l2, Math.max(Math.abs(l1 - l2) + 1e-9, raw));
  // law of cosines: interior angle at the joint, and the offset of the upper bone from the root-to-target line
  const cosJoint = (l1 * l1 + l2 * l2 - reach * reach) / (2 * l1 * l2);
  const interior = Math.acos(Math.max(-1, Math.min(1, cosJoint)));
  const cosRoot = (l1 * l1 + reach * reach - l2 * l2) / (2 * l1 * reach);
  const offset = Math.acos(Math.max(-1, Math.min(1, cosRoot)));
  const rootAngle = dir - bend * offset;
  const jointBend = bend * (Math.PI - interior);
  const elbow: [number, number] = [root[0] + l1 * Math.cos(rootAngle), root[1] + l1 * Math.sin(rootAngle)];
  const hand: [number, number] = [elbow[0] + l2 * Math.cos(rootAngle + jointBend), elbow[1] + l2 * Math.sin(rootAngle + jointBend)];
  return { rootDeg: deg(rootAngle), jointDeg: deg(jointBend), hand, reached: raw <= l1 + l2 + 1e-9 && raw >= Math.abs(l1 - l2) - 1e-9 };
}

/** Where the hand ends up for given angles (forward kinematics), to check a solve or to drive a limb straight from keys. */
export function limbHand(root: readonly [number, number], rootDeg: number, jointDeg: number, l1: number, l2: number): [number, number] {
  const a = rad(rootDeg), b = rad(rootDeg + jointDeg);
  return [root[0] + l1 * Math.cos(a) + l2 * Math.cos(b), root[1] + l1 * Math.sin(a) + l2 * Math.sin(b)];
}
