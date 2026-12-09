import { track, type EaseName, type Key } from '../video/choreo/posePath.js';
import { twoBoneIK3, type V3 } from '../video/choreo/twoBoneIK3.js';
import type { Rect } from '../video/choreo/clearZone.js';

/** "Pip: Lights Out", the 3D comedy episode. This file is the whole performance: every pose, camera, the door and the lights, as keyed numbers.
 * Blender (tools/blender/lightsOutScene.py) only plays them back. World axes are Blender's: x right, y away from the default camera, z up. Time in seconds.
 */
export const FPS = 30;
export const SECONDS = 34.0;
export const FRAMES = Math.round(FPS * SECONDS);
export const GEOM = { fx0: 0.35, fx1: 1.05, fy0: 0.9, fy1: 1.55, fh: 1.15, doorW: 0.7, shelves: [0.35, 0.62, 0.92], ledges: [0.08, 0.4, 0.72] } as const;
const HINGE: V3 = [GEOM.fx1, GEOM.fy0, 0];
const PLATE: V3 = [0.66, 1.18, GEOM.shelves[2] + 0.004];
const rad = (d: number) => (d * Math.PI) / 180;

export const SHOTS = [
  { id: 'sneak', from: 0, to: 3.4 }, { id: 'back-glow', from: 3.4, to: 4.9 }, { id: 'cake-note', from: 4.9, to: 6.3 }, { id: 'face-awe', from: 6.3, to: 7.3 },
  { id: 'jump', from: 7.3, to: 10.3 }, { id: 'climb', from: 10.3, to: 14.8 }, { id: 'ride', from: 14.8, to: 17.8 }, { id: 'closed-hold', from: 17.8, to: 21.0 },
  { id: 'pop-open', from: 21.0, to: 23.8 }, { id: 'light-on', from: 23.8, to: 29.3 }, { id: 'button', from: 29.3, to: SECONDS },
] as const;
export const EVENTS = { sneakStep: 0.27, crouch: 8.0, push: 8.22, land: 9.3, creak: 14.9, slam: 17.15, popOpen: 21.0, lightOn: 24.4, offer: 27.0, forkIn: 28.2, bite: 28.6 } as const;

interface Pose { x: number; y: number; lift: number; yaw: number; lean: number; pitch: number; stretch: number; eye: number; brow: number; worry: number; mouth: number; jaw: number; puff: number; frost: number; cherry: number; gx: number; gy: number; gz: number }
const BASE: Pose = { x: 0, y: 0.45, lift: 0, yaw: 0, lean: 0, pitch: 0, stretch: 0, eye: 1, brow: 0, worry: 0, mouth: 0.2, jaw: 0, puff: 0, frost: 0, cherry: 0, gx: 0.4, gy: -1.2, gz: 0.2 };
type PoseKey = Partial<Pose> & { t: number; e?: EaseName };

function channels(keys: readonly PoseKey[]): Record<keyof Pose, (t: number) => number> {
  const sorted = [...keys].sort((a, b) => a.t - b.t);
  const out = {} as Record<keyof Pose, (t: number) => number>;
  for (const name of Object.keys(BASE) as Array<keyof Pose>) {
    let cur = BASE[name];
    const ks: Key[] = [];
    for (const k of sorted) {
      if (k[name] !== undefined) cur = k[name] as number;
      const prev = ks[ks.length - 1];
      if (prev && prev.t === k.t) { prev.v = cur; continue; }
      ks.push({ t: k.t, v: cur, ease: k.e ?? 'inOut' });
    }
    if (ks[0]!.t > 0) ks.unshift({ t: 0, v: ks[0]!.v, ease: 'linear' });
    out[name] = (t: number) => track(ks, t);
  }
  return out;
}

const doorKeys: Key[] = [
  { t: 0, v: 100 }, { t: 10.3, v: 100, ease: 'linear' }, { t: 12.4, v: 99.3, ease: 'inOut' }, { t: 13.6, v: 98.2, ease: 'inOut' }, { t: 14.8, v: 96.5, ease: 'inOut' }, // a climber's weight starts it drifting
  { t: 15.9, v: 90, ease: 'inOut' }, { t: 17.05, v: 3, ease: 'in' }, { t: 17.15, v: 0, ease: 'out' }, { t: 17.27, v: 4, ease: 'out' }, { t: 17.45, v: 0, ease: 'inOut' },
  { t: 20.99, v: 0, ease: 'linear' }, { t: 21.3, v: 106, ease: 'out' }, { t: 21.9, v: 96, ease: 'inOut' }, { t: SECONDS, v: 96, ease: 'linear' },
];
/** M's shadow on the fridge back wall: neck-base position, then three keyed channels. arm is degrees about the shoulder (0 = fork pointing at Pip, negative = hanging); nod is degrees about the neck (negative = chin down). */
export const M_POS: V3 = [0.62, 1.525, 0.66];
const mk = (rows: Array<[number, number, EaseName?]>): Key[] => rows.map(([t, v, e]) => ({ t, v, ease: e ?? 'inOut' }));
export const M_LOOM = mk([[0, 0.45], [EVENTS.lightOn, 0.45, 'linear'], [EVENTS.lightOn + 1.1, 1.0, 'out'], [SECONDS, 1.0, 'linear']]);
export const M_ARM = mk([[0, -84], [26.9, -84, 'linear'], [28.0, -14, 'out'], [28.25, -14, 'linear'], [28.45, -28, 'inOut'], [28.8, -12, 'out'], [SECONDS, -12, 'linear']]);
export const M_NOD = mk([[0, 0], [28.9, 0, 'linear'], [29.15, -13, 'out'], [29.55, 0, 'inOut'], [29.95, -13, 'out'], [30.35, 0, 'inOut'], [SECONDS, 0, 'linear']]);
export const doorDeg = (t: number) => track(doorKeys, t);

/** A point on the door: radial distance r from the hinge, height z, and `off` out along the inner normal. */
export function doorPoint(deg: number, r: number, z: number, off: number): V3 {
  const a = rad(deg);
  return [HINGE[0] - r * Math.cos(a) - off * Math.sin(a), HINGE[1] - r * Math.sin(a) + off * Math.cos(a), z];
}
const doorAt = (t: number, r: number, z: number, off: number) => doorPoint(doorDeg(t), r, z, off);
const LT = GEOM.ledges.map((z) => z + 0.008);
/** Facing the door face (climbing) and facing along the door toward its free edge (riding). */
const yawToward = (t: number) => doorDeg(t);
const yawRide = (t: number) => doorDeg(t) - 90;

function poseKeys(): PoseKey[] {
  const k: PoseKey[] = [];
  // ---- S1 sneak (0 - 3.4): tiptoe in along the floor, slide eyes to the camera ("shh"), turn to the fridge
  k.push({ t: 0, x: 0.0, y: 0.5, yaw: 90, pitch: -9, eye: 0.7, brow: -0.3, mouth: 0.5, gx: -0.2, gy: -0.9, gz: 0.3 });
  for (let i = 0; i < 9; i++) { const t = i * 0.275; k.push({ t, x: 0.0 + i * 0.05, lift: 0, stretch: 0, e: 'out' }); k.push({ t: t + 0.14, lift: 0.012, stretch: 0.05, e: 'inOut' }); }
  k.push({ t: 1.0, eye: 0.45, brow: -0.6, gx: -0.8, gy: -1.0, gz: 0.25 });
  k.push({ t: 2.4, x: 0.44, y: 0.5, yaw: 90, pitch: -9, eye: 0.9, brow: 0.2, gx: 0.45, gy: 0.9, gz: 0.8, e: 'out' });
  k.push({ t: 3.35, yaw: 180, x: 0.55, y: 0.48, pitch: -9, eye: 1.25, brow: 0.8, worry: 0.3, mouth: 0.1, gx: PLATE[0], gy: PLATE[1], gz: PLATE[2], lift: 0, stretch: 0, e: 'inOut' });
  // ---- S2 the reveal (3.4 - 7.3): back to camera in the glow, then the cake, then his face
  k.push({ t: 4.9, yaw: 180, x: 0.55, y: 0.48, pitch: -13, stretch: 0.06, e: 'out' });
  k.push({ t: 6.3, x: 0.55, y: 0.48, yaw: 20, pitch: -4, eye: 1.0, brow: 0.3, worry: 0, mouth: 0.2, gx: 0.55, gy: -1.2, gz: 0.4, stretch: 0, e: 'linear' });
  k.push({ t: 6.75, eye: 1.45, brow: 1, worry: 0.7, mouth: 0.5, e: 'back' });
  k.push({ t: 7.15, eye: 1.4, brow: 1, mouth: 0.9, gx: 0.6, gy: 0.9, gz: 0.8, e: 'out' });
  // ---- S3 the jump (7.3 - 10.3): wind-up, leap, short, splat
  k.push({ t: 7.3, x: 0.55, y: 0.48, yaw: 0, pitch: 0, eye: 1.1, brow: -0.5, worry: 0, mouth: 0.3, gx: PLATE[0], gy: PLATE[1], gz: PLATE[2], lift: 0, stretch: 0, e: 'inOut' });
  k.push({ t: 8.0, stretch: -0.32, brow: -1, eye: 0.7, mouth: -0.3, e: 'out' });
  k.push({ t: 8.22, stretch: 0.38, lift: 0, e: 'in' });
  k.push({ t: 8.42, stretch: 0.34, lift: 0.18, eye: 1.2, mouth: 0.5, jaw: 0.5, e: 'out' });
  k.push({ t: 8.7, stretch: 0.2, lift: 0.46, e: 'out' });
  k.push({ t: 8.95, stretch: 0, lift: 0.46, eye: 1.5, worry: 0.8, jaw: 0.6, e: 'linear' });
  k.push({ t: 9.25, stretch: 0.25, lift: 0, eye: 1.3, e: 'in' });
  k.push({ t: 9.32, stretch: -0.5, eye: 0.35, jaw: 0, mouth: -0.7, puff: 0.6, e: 'out' });
  k.push({ t: 9.55, stretch: -0.2, e: 'out' });
  k.push({ t: 9.95, stretch: 0, eye: 0.8, brow: -0.2, worry: 0.5, puff: 0, mouth: -0.2 });
  k.push({ t: 10.3, stretch: 0, eye: 0.8, brow: -0.9, worry: 0, mouth: 0.1, gx: 1.05, gy: 0.5, gz: 0.5 });
  // ---- S4 the door as a ladder (10.3 - 14.8): floor to the first ledge, then two pull-ups; Pip is positioned ON the door from here on
  const stand = (t: number, ledgeIdx: number, off: number, r = 0.32) => { const z = ledgeIdx < 0 ? 0 : LT[ledgeIdx]!; const p = doorAt(t, r, z, off); return { x: p[0], y: p[1], lift: z }; };
  // floor: beside the door facing it
  const f0 = stand(10.3, -1, 0.22);
  k.push({ t: 10.3, x: f0.x, y: f0.y, lift: 0, yaw: yawToward(10.3), stretch: 0, e: 'inOut' });
  k.push({ t: 10.75, ...stand(10.75, -1, 0.2), lift: 0, stretch: -0.28, brow: -1, yaw: yawToward(10.75), e: 'out' }); // crouch for the first ledge
  k.push({ t: 10.98, ...stand(10.98, -1, 0.14), lift: 0.12, stretch: 0.3, yaw: yawToward(10.98), eye: 1.1, mouth: 0.3, e: 'out' });
  k.push({ t: 11.3, ...stand(11.3, 0, 0.055), yaw: yawToward(11.3), stretch: -0.15, e: 'out' });
  k.push({ t: 11.55, ...stand(11.55, 0, 0.055), yaw: yawToward(11.55), stretch: 0, eye: 1, mouth: 0.4, e: 'out' });
  // ledge 1 -> 2: look up, pull-up
  k.push({ t: 12.0, ...stand(12.0, 0, 0.055), yaw: yawToward(12.0), pitch: -8, brow: -0.6, gx: 1.0, gy: 0.5, gz: 1.2, stretch: 0.08 });
  k.push({ t: 12.3, ...stand(12.3, 0, 0.055), yaw: yawToward(12.3), stretch: -0.25, pitch: 6, brow: -1, e: 'out' });
  k.push({ t: 12.55, ...stand(12.55, 0.45, 0.075), lift: 0.24, stretch: 0.3, pitch: 0, e: 'out' });
  k.push({ t: 12.95, ...stand(12.95, 1, 0.055), yaw: yawToward(12.95), stretch: -0.12, pitch: 8, e: 'out' });
  k.push({ t: 13.15, ...stand(13.15, 1, 0.055), stretch: 0, pitch: 0, eye: 1.1, mouth: 0.5 });
  // ledge 2 -> 3
  k.push({ t: 13.5, ...stand(13.5, 1, 0.055), yaw: yawToward(13.5), stretch: -0.28, brow: -1, e: 'out' });
  k.push({ t: 13.76, ...stand(13.76, 1.45, 0.075), lift: 0.56, stretch: 0.3, e: 'out' });
  k.push({ t: 14.2, ...stand(14.2, 2, 0.055), yaw: yawToward(14.2), stretch: -0.1, pitch: 8, e: 'out' });
  k.push({ t: 14.5, ...stand(14.5, 2, 0.055), yaw: yawToward(14.5), stretch: 0, pitch: -3, eye: 1.0, brow: 0.2, mouth: 0.8, gx: 0.4, gy: -1.3, gz: 0.8 });
  // ---- S5 the ride (14.8 - 17.8): turns to stand along the door, the door drifts, then comes down; he is carried inside
  k.push({ t: 14.8, ...stand(14.8, 2, 0.055), yaw: yawRide(14.8), pitch: 0, eye: 1.0, mouth: 0.6 });
  k.push({ t: 15.4, ...stand(15.4, 2, 0.055), yaw: yawRide(15.4), eye: 1.35, brow: 0.8, worry: 0.7, mouth: 0.0, gx: 0.2, gy: -1.2, gz: 0.8, e: 'back' }); // the door creaks; he looks at us
  k.push({ t: 16.0, ...stand(16.0, 2, 0.055), yaw: yawRide(16.0), eye: 1.5, worry: 1, jaw: 0.5, mouth: 0 });
  k.push({ t: 16.6, ...stand(16.6, 2, 0.055), yaw: yawRide(16.6), eye: 1.5, jaw: 0.8, worry: 1, pitch: -6, stretch: 0.1, e: 'linear' });
  k.push({ t: 17.05, ...stand(17.05, 2, 0.055), yaw: yawRide(17.05), eye: 1.2, jaw: 0.6, worry: 1, e: 'linear' });
  k.push({ t: 17.15, ...stand(17.15, 2, 0.055), yaw: yawRide(17.15), eye: 0.3, jaw: 0, mouth: -0.4, stretch: -0.2, e: 'out' });
  k.push({ t: 17.5, ...stand(17.5, 2, 0.055), yaw: yawRide(17.5), eye: 0.3 });
  // ---- S6 closed (17.8 - 21.0): unseen, inside; he eats. Cheeks fill and frosting builds so S7 pays it off
  k.push({ t: 18.0, ...stand(18.0, 2, 0.055), yaw: yawRide(18.0), eye: 0.8, brow: -0.3, mouth: 0.6, puff: 0.2, frost: 0 });
  k.push({ t: 20.0, ...stand(20.0, 2, 0.055), yaw: yawRide(20.0), eye: 0.9, mouth: 0.9, puff: 0.9, frost: 0.9, cherry: 0, e: 'linear' });
  // ---- S7 pop open (21.0 - 23.8): he stands on the top ledge with the plate, cherry on his head, deadpan to camera
  k.push({ t: 21.0, ...stand(21.0, 2, 0.055), yaw: yawRide(21.0), eye: 0.9, puff: 0.9, frost: 0.9, cherry: 1, mouth: 0.5, gx: 0.3, gy: -1.2, gz: 0.8, e: 'linear' });
  k.push({ t: 21.9, ...stand(21.9, 2, 0.055), yaw: yawRide(21.9), eye: 0.55, brow: -0.2, worry: 0, mouth: -0.1, puff: 0.9, jaw: 0, e: 'out' }); // deadpan
  k.push({ t: 22.7, ...stand(22.7, 2, 0.055), yaw: yawRide(22.7), eye: 0.1, puff: 0.9, e: 'linear' });                                              // one slow blink
  k.push({ t: 22.85, ...stand(22.85, 2, 0.055), yaw: yawRide(22.85), eye: 0.6, e: 'out' });
  k.push({ t: 23.8, ...stand(23.8, 2, 0.055), yaw: yawRide(23.8), eye: 0.6, puff: 0.9 });
  // ---- S8 the light snaps on (23.8 - 29.3): he freezes, swallows, eyes slide to the shadow, offers a forkful
  k.push({ t: 24.4, ...stand(24.4, 2, 0.055), yaw: yawRide(24.4), eye: 1.5, worry: 1, brow: 1, stretch: 0.2, puff: 0.9, mouth: 0, e: 'out' });
  k.push({ t: 24.7, ...stand(24.7, 2, 0.055), yaw: yawRide(24.7), eye: 1.3, stretch: 0.0, e: 'out' });
  k.push({ t: 25.6, ...stand(25.6, 2, 0.055), yaw: yawRide(25.6), eye: 1.2, worry: 0.6, puff: 0.9, gx: 0.2, gy: -1.2, gz: 0.8, e: 'linear' });
  k.push({ t: 25.9, ...stand(25.9, 2, 0.055), yaw: yawRide(25.9), puff: 0.0, jaw: 0.4, stretch: -0.12, eye: 1.0, mouth: 0, gx: 0.5, gy: -1.6, gz: 1.0, e: 'out' }); // gulp
  k.push({ t: 26.2, ...stand(26.2, 2, 0.055), yaw: yawRide(26.2), puff: 0, jaw: 0, stretch: 0, eye: 0.85, brow: -0.2, worry: 0.5, mouth: -0.1 });
  k.push({ t: 27.0, ...stand(27.0, 2, 0.055), yaw: yawRide(27.0), eye: 0.85, brow: 0.1, mouth: 0.3, gx: 0.3, gy: -1.6, gz: 1.0, e: 'out' });
  k.push({ t: 28.2, ...stand(28.2, 2, 0.055), yaw: yawRide(28.2), eye: 1.0, mouth: 0.4, worry: 0, brow: 0.3, stretch: 0.0 });
  k.push({ t: 28.7, ...stand(28.7, 2, 0.055), yaw: yawRide(28.7), eye: 1.3, brow: 0.7, mouth: 0.7, stretch: 0.08, e: 'back' });
  // ---- S9 button: the shadow nods, Pip takes the cherry off and holds it out
  k.push({ t: 29.3, ...stand(29.3, 2, 0.055), yaw: yawRide(29.3), eye: 1.0, brow: 0.2, mouth: 0.8, stretch: 0, gx: 0.3, gy: -1.2, gz: 1.0, cherry: 1 });
  k.push({ t: 30.0, ...stand(30.0, 2, 0.055), yaw: yawRide(30.0), eye: 0.7, mouth: 0.9, brow: 0, cherry: 1, e: 'out' });
  k.push({ t: SECONDS, ...stand(SECONDS, 2, 0.055), yaw: yawRide(SECONDS), eye: 0.7, mouth: 0.9, cherry: 1 });
  return k;
}

// ---- limbs: targets are authored in world space (a hand on a ledge) or Pip-local space (a hand in the air), converted at each key's time
type Key3 = { t: number; w?: V3; l?: V3; e?: EaseName };
const ledgeEdge = (t: number, idx: number, side: number): V3 => doorAt(t, 0.32 + 0.09 * side, LT[idx]!, 0.105);

export interface Frame {
  t: number;
  pip: Record<string, unknown>;
  gaze: V3; door: number; fridge: number; room: number; moon: number; seam: number;
  plate: { p: V3; rot: V3; smash: number; note: number; cherry: number };
  M: { on: number; p: V3; arm: number; nod: number; bob: number; scale: number };
  cam: { p: V3; target: V3; fov: number; focus: number; fstop: number };
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
/** Ease through camera key tables for one shot. */
function camTrack(keys: Array<{ t: number; p: V3; target: V3; fov: number; fstop?: number; focus?: V3 | number }>, t: number) {
  const ch = (f: (k: (typeof keys)[number]) => number): number => track(keys.map((k) => ({ t: k.t, v: f(k), ease: 'inOut' as EaseName })), t);
  const p: V3 = [ch((k) => k.p[0]), ch((k) => k.p[1]), ch((k) => k.p[2])];
  const target: V3 = [ch((k) => k.target[0]), ch((k) => k.target[1]), ch((k) => k.target[2])];
  const fov = ch((k) => k.fov);
  const fstop = ch((k) => k.fstop ?? 2.2);
  const fd = ch((k) => (typeof k.focus === 'number' ? k.focus : dist(k.p, (k.focus ?? k.target) as V3)));
  return { p, target, fov, fstop, focus: fd };
}

export function buildBake() {
  const pk = poseKeys();
  const P = channels(pk);
  const pipAt = (t: number) => ({ x: P.x(t), y: P.y(t), lift: P.lift(t), yaw: P.yaw(t), pitch: P.pitch(t), lean: P.lean(t), stretch: P.stretch(t) });
  const toLocal = (w: V3, t: number): V3 => {
    const s = pipAt(t); const a = -rad(s.yaw);
    let x = w[0] - s.x, y = w[1] - s.y, z = w[2];
    const rx = x * Math.cos(a) - y * Math.sin(a), ry = x * Math.sin(a) + y * Math.cos(a); x = rx; y = ry; z -= s.lift;
    // undo lean (about y) then pitch (about x)
    const b = -rad(s.lean); const x2 = x * Math.cos(b) + z * Math.sin(b), z2 = -x * Math.sin(b) + z * Math.cos(b);
    const c = -rad(s.pitch); const y3 = y * Math.cos(c) - z2 * Math.sin(c), z3 = y * Math.sin(c) + z2 * Math.cos(c);
    return [x2, y3, z3];
  };
  const toWorld = (l: V3, t: number): V3 => {
    const s = pipAt(t);
    const c = rad(s.pitch); let y = l[1] * Math.cos(c) - l[2] * Math.sin(c), z = l[1] * Math.sin(c) + l[2] * Math.cos(c);
    const b = rad(s.lean); const x = l[0] * Math.cos(b) + z * Math.sin(b); z = -l[0] * Math.sin(b) + z * Math.cos(b);
    const a = rad(s.yaw);
    return [s.x + x * Math.cos(a) - y * Math.sin(a), s.y + x * Math.sin(a) + y * Math.cos(a), z + s.lift];
  };
  const resolve = (keys: Key3[]) => keys.map((k) => ({ t: k.t, l: k.l ?? toLocal(k.w!, k.t), e: k.e ?? ('inOut' as EaseName) }));
  const limbTrack = (keys: Key3[]) => { const r = resolve(keys.sort((a, b) => a.t - b.t)); return (t: number): V3 => [0, 1, 2].map((i) => track(r.map((k) => ({ t: k.t, v: k.l[i]!, ease: k.e })), t)) as unknown as V3; };

  // hands: relaxed by default, reaching and gripping where the story needs them
  const relaxed = (s: number): V3 => [s * 0.15, -0.01, 0.1];
  const aL: Key3[] = [], aR: Key3[] = [];
  for (const [list, s] of [[aL, -1], [aR, 1]] as const) list.push({ t: 0, l: [s * 0.14, 0.02, 0.12] });
  const hand = (list: Key3[], t: number, l: V3 | null, w?: V3) => list.push(l ? { t, l } : { t, w: w! });
  // S1 sneak: finger to the lips ("shh") then arms in
  hand(aR, 0.9, [0.06, -0.12, 0.24]); hand(aR, 1.6, [0.06, -0.12, 0.24]); hand(aR, 2.0, relaxed(1)); hand(aL, 0.9, [-0.1, -0.05, 0.14]);
  // S2: arms rise in awe, then the face shot
  hand(aL, 3.4, [-0.14, -0.02, 0.16]); hand(aR, 3.4, [0.14, -0.02, 0.16]); hand(aL, 4.9, [-0.16, -0.06, 0.34]); hand(aR, 4.9, [0.16, -0.06, 0.34]); hand(aL, 6.3, [-0.17, -0.05, 0.3]); hand(aR, 6.3, [0.17, -0.05, 0.3]);
  hand(aL, 7.0, [-0.12, -0.1, 0.34]); hand(aR, 7.0, [0.12, -0.1, 0.34]);
  // S3 jump: arms wind back, swing up, flail, then down
  hand(aL, 7.4, relaxed(-1)); hand(aR, 7.4, relaxed(1)); hand(aL, 8.0, [-0.12, 0.1, 0.06]); hand(aR, 8.0, [0.12, 0.1, 0.06]); hand(aL, 8.4, [-0.08, -0.1, 0.5]); hand(aR, 8.4, [0.08, -0.1, 0.5]);
  hand(aL, 8.7, [-0.05, -0.08, 0.56]); hand(aR, 8.7, [0.05, -0.08, 0.56]); hand(aL, 9.1, [-0.2, 0.0, 0.5]); hand(aR, 9.1, [0.2, 0.0, 0.5]); hand(aL, 9.32, [-0.2, 0.05, 0.1]); hand(aR, 9.32, [0.2, 0.05, 0.1]);
  hand(aL, 9.9, relaxed(-1)); hand(aR, 9.9, relaxed(1));
  // S4 climb: grips are world points on the ledge edges
  hand(aL, 10.5, [-0.1, -0.1, 0.1]); hand(aR, 10.5, [0.1, -0.1, 0.1]);
  hand(aL, 10.98, [-0.1, -0.16, 0.34]); hand(aR, 10.98, [0.1, -0.16, 0.34]);
  hand(aL, 11.3, null, ledgeEdge(11.3, 0, -1)); hand(aR, 11.3, null, ledgeEdge(11.3, 0, 1)); hand(aL, 11.9, [-0.1, -0.14, 0.12]); hand(aR, 11.9, [0.1, -0.14, 0.12]);
  hand(aL, 12.3, null, ledgeEdge(12.3, 1, -1)); hand(aR, 12.3, null, ledgeEdge(12.3, 1, 1)); hand(aL, 12.55, null, ledgeEdge(12.55, 1, -1)); hand(aR, 12.55, null, ledgeEdge(12.55, 1, 1));
  hand(aL, 12.95, [-0.1, -0.12, 0.1]); hand(aR, 12.95, [0.1, -0.12, 0.1]);
  hand(aL, 13.5, null, ledgeEdge(13.5, 2, -1)); hand(aR, 13.5, null, ledgeEdge(13.5, 2, 1)); hand(aL, 13.76, null, ledgeEdge(13.76, 2, -1)); hand(aR, 13.76, null, ledgeEdge(13.76, 2, 1));
  hand(aL, 14.3, [-0.14, -0.04, 0.12]); hand(aR, 14.3, [0.14, -0.04, 0.12]);
  // S5 ride: he grips the edge of the ledge beside him, white knuckled, then both hands up in alarm
  hand(aL, 15.4, [-0.12, -0.08, 0.1]); hand(aR, 15.4, [0.12, -0.08, 0.1]); hand(aL, 16.0, [-0.12, -0.1, 0.34]); hand(aR, 16.0, [0.12, -0.1, 0.34]); hand(aL, 16.9, [-0.16, -0.02, 0.42]); hand(aR, 16.9, [0.16, -0.02, 0.42]); hand(aL, 17.3, [-0.1, -0.05, 0.2]); hand(aR, 17.3, [0.1, -0.05, 0.2]);
  // S6-S7: both hands hold the plate in front of his chest, then a fork's worth of cake
  hand(aL, 18.2, [-0.1, -0.15, 0.08]); hand(aR, 18.2, [0.1, -0.15, 0.08]); hand(aL, 20.0, [-0.1, -0.16, 0.09]); hand(aR, 20.0, [0.1, -0.16, 0.09]); hand(aL, 21.9, [-0.1, -0.17, 0.09]); hand(aR, 21.9, [0.1, -0.17, 0.09]);
  hand(aL, 25.6, [-0.1, -0.17, 0.09]); hand(aR, 25.6, [0.1, -0.17, 0.09]); hand(aL, 27.0, [-0.1, -0.18, 0.1]); hand(aR, 27.0, [0.12, -0.22, 0.14]); hand(aL, 28.6, [-0.1, -0.19, 0.1]); hand(aR, 28.6, [0.15, -0.25, 0.16]);
  hand(aL, SECONDS, [-0.1, -0.19, 0.1]); hand(aR, SECONDS, [0.15, -0.25, 0.16]);

  // feet: local, with the walk and the jumps authored; planted otherwise
  const fL: Key3[] = [], fR: Key3[] = [];
  for (const [list, s] of [[fL, -1], [fR, 1]] as const) list.push({ t: 0, l: [s * 0.055, -0.01, 0.012] });
  for (let i = 0; i < 9; i++) { const t = i * 0.275; const list = i % 2 ? fR : fL; const s = i % 2 ? 1 : -1; list.push({ t: t + 0.02, l: [s * 0.055, 0.03, 0.012] }); list.push({ t: t + 0.14, l: [s * 0.055, -0.07, 0.05] }); list.push({ t: t + 0.27, l: [s * 0.055, -0.1, 0.012] }); }
  const planted = (t: number, extra: Key3[] = [], extra2: Key3[] = []) => { fL.push({ t, l: [-0.055, -0.01, 0.012] }); fR.push({ t, l: [0.055, -0.01, 0.012] }); fL.push(...extra); fR.push(...extra2); };
  planted(2.6); planted(7.3);
  fL.push({ t: 8.4, l: [-0.05, 0.02, 0.0] }, { t: 8.7, l: [-0.06, 0.04, 0.0] }); fR.push({ t: 8.4, l: [0.05, 0.02, 0.0] }, { t: 8.7, l: [0.06, 0.04, 0.0] }); planted(9.32); planted(10.3);
  // climbing: feet scramble against the door, then dangle
  for (const [list, s] of [[fL, -1], [fR, 1]] as const) {
    list.push({ t: 10.98, l: [s * 0.05, 0.04, 0.0] }); list.push({ t: 11.3, w: doorAt(11.3, 0.32 + s * 0.05, LT[0]!, 0.055) }); list.push({ t: 12.0, w: doorAt(12.0, 0.32 + s * 0.05, LT[0]!, 0.055) });
    list.push({ t: 12.3, l: [s * 0.05, 0.0, 0.05] }); list.push({ t: 12.55, l: [s * 0.05, 0.06, 0.0] }); list.push({ t: 12.95, w: doorAt(12.95, 0.32 + s * 0.05, LT[1]!, 0.055) }); list.push({ t: 13.5, w: doorAt(13.5, 0.32 + s * 0.05, LT[1]!, 0.055) });
    list.push({ t: 13.76, l: [s * 0.05, 0.06, 0.0] }); list.push({ t: 14.2, w: doorAt(14.2, 0.32 + s * 0.05, LT[2]!, 0.055) });
  }
  for (const t of [14.8, 16.0, 17.15, 20.0, 23.8, 29.0, SECONDS]) { fL.push({ t, w: doorAt(t, 0.32 - 0.05, LT[2]!, 0.055) }); fR.push({ t, w: doorAt(t, 0.32 + 0.05, LT[2]!, 0.055) }); }
  const aLt = limbTrack(aL), aRt = limbTrack(aR), fLt = limbTrack(fL), fRt = limbTrack(fR);

  // ---- cameras per shot
  const camAt = (t: number) => {
    const pipHead = (tt: number): V3 => toWorld([0, 0, 0.3], tt);
    const sh = SHOTS.find((s) => t >= s.from && t < s.to) ?? SHOTS[SHOTS.length - 1]!;
    const u = t - sh.from;
    switch (sh.id) {
      case 'sneak': return camTrack([{ t: 0, p: [-0.12, -0.72, 0.26], target: [0.05, 0.55, 0.5], fov: 50, fstop: 3.0, focus: 1.3 }, { t: 3.4, p: [0.32, -0.62, 0.27], target: [0.52, 0.58, 0.46], fov: 48, fstop: 3.0, focus: 1.25 }], t);
      case 'back-glow': return camTrack([{ t: 3.4, p: [0.5, 0.1, 0.14], target: [0.62, 1.15, 0.6], fov: 64, fstop: 1.8, focus: 0.45 }, { t: 4.1, p: [0.52, 0.14, 0.16], target: [0.64, 1.16, 0.72], fov: 62, fstop: 1.8, focus: 1.1 }, { t: 4.9, p: [0.54, 0.2, 0.2], target: [0.66, 1.18, 0.82], fov: 60, fstop: 1.8, focus: 1.05 }], t);
      case 'cake-note': return camTrack([{ t: 4.9, p: [0.5, 0.55, 1.08], target: [0.67, 1.12, 0.94], fov: 40, fstop: 2.0, focus: [0.67, 1.08, 0.95] }, { t: 6.3, p: [0.58, 0.72, 1.04], target: [0.67, 1.1, 0.95], fov: 30, fstop: 2.0, focus: [0.67, 1.08, 0.95] }], t);
      case 'face-awe': return camTrack([{ t: 6.3, p: [0.55, -0.12, 0.3], target: pipHead(6.3), fov: 32, fstop: 1.8, focus: 0.45 }, { t: 7.3, p: [0.55, -0.02, 0.31], target: pipHead(7.3), fov: 28, fstop: 1.8, focus: 0.36 }], t);
      case 'jump': return camTrack([{ t: 7.3, p: [0.62, -1.7, 0.6], target: [0.62, 0.9, 0.58], fov: 38, fstop: 3.0, focus: 2.2 }, { t: 10.3, p: [0.66, -1.6, 0.6], target: [0.66, 0.9, 0.58], fov: 37, fstop: 3.0, focus: 2.15 }], t);
      case 'climb': return camTrack([{ t: 10.3, p: [0.35, -0.9, 0.42], target: [0.98, 0.55, 0.3], fov: 48, fstop: 2.4, focus: 1.6 }, { t: 12.4, p: [0.38, -0.9, 0.62], target: [1.0, 0.55, 0.5], fov: 48, fstop: 2.4, focus: 1.6 }, { t: 14.8, p: [0.4, -0.85, 0.82], target: [1.0, 0.55, 0.72], fov: 46, fstop: 2.4, focus: 1.55 }], t);
      case 'ride': return camTrack([{ t: 14.8, p: [0.4, -0.85, 0.84], target: [1.0, 0.55, 0.74], fov: 46, fstop: 2.2, focus: 1.5 }, { t: 16.2, p: [0.25, -0.8, 0.84], target: [0.9, 0.6, 0.7], fov: 44, fstop: 2.2, focus: 1.45 }, { t: 17.8, p: [0.4, -1.1, 0.8], target: [0.7, 0.9, 0.7], fov: 42, fstop: 2.6, focus: 2.0 }], t);
      case 'closed-hold': return camTrack([{ t: 17.8, p: [0.62, -1.7, 0.6], target: [0.7, 0.9, 0.58], fov: 40, fstop: 3.2, focus: 2.6 }, { t: 21.0, p: [0.64, -1.3, 0.62], target: [0.7, 0.9, 0.6], fov: 36, fstop: 3.2, focus: 2.2 }], t);
      case 'pop-open': return camTrack([{ t: 21.0, p: [0.64, -1.3, 0.62], target: [0.82, 0.9, 0.66], fov: 40, fstop: 2.6, focus: 2.1 }, { t: 23.8, p: [0.35, -1.0, 0.62], target: [0.98, 0.6, 0.7], fov: 40, fstop: 2.4, focus: 1.8 }], t);
      case 'light-on': return camTrack([{ t: 23.8, p: [0.35, -1.0, 0.6], target: [0.8, 0.6, 0.72], fov: 38, fstop: 2.4, focus: 1.8 }, { t: 25.8, p: [0.44, -1.1, 0.62], target: [0.87, 0.6, 0.7], fov: 47, fstop: 2.6, focus: 2.0 }, { t: 29.3, p: [0.44, -1.1, 0.62], target: [0.87, 0.6, 0.7], fov: 47, fstop: 2.6, focus: 2.0 }], t);
      default: return camTrack([{ t: 29.3, p: [0.44, -1.1, 0.62], target: [0.87, 0.6, 0.7], fov: 47, fstop: 2.6, focus: 2.0 }, { t: SECONDS, p: [0.42, -1.15, 0.62], target: [0.87, 0.6, 0.71], fov: 45, fstop: 2.6, focus: 2.05 }], t);
    }
    void u;
  };

  const frames: Frame[] = [];
  const tailPos = [[0, 0, 0], [0, 0, 0]]; const tailVel = [[0, 0, 0], [0, 0, 0]]; let prevKnot: V3 | null = null;
  for (let i = 0; i < FRAMES; i++) {
    const t = i / FPS;
    const s = pipAt(t); const sxy = 1 / Math.sqrt(1 + s.stretch); void sxy;
    const bodyZ = 0.08 + 0.135 * (1 + s.stretch);
    const shoulderZ = bodyZ + 0.01;
    const arm = (side: -1 | 1, target: V3) => {
      const root: V3 = [side * 0.1, -0.005, shoulderZ];
      const r = twoBoneIK3(root, target, [side * 0.8, 0.45, -0.6], 0.095, 0.095);
      return { root, joint: r.joint, hand: r.hand };
    };
    const leg = (side: -1 | 1, target: V3) => {
      const root: V3 = [side * 0.05, 0, 0.095];
      const r = twoBoneIK3(root, target, [0, -1, 0.15], 0.045, 0.045);
      return { root, joint: r.joint, hand: r.hand };
    };
    const door = doorDeg(t);
    const cam = camAt(t);
    // headband tails trail the knot on a spring (world space, solved in order)
    const knot = toWorld([-0.115, 0.014, bodyZ - 0.135 + 0.078 + 0.135 - 0.135], t);
    const kn: V3 = [knot[0], knot[1], knot[2]];
    prevKnot = kn;
    const tail = [0, 1].map((j) => {
      const rest: V3 = [kn[0] + (j ? 0.0 : -0.01), kn[1] + 0.05, kn[2] - 0.04 - 0.03 * j];
      for (let k = 0; k < 3; k++) { const p = tailPos[j]!; const v = tailVel[j]!; for (let a = 0; a < 3; a++) { const acc = (rest[a]! - p[a]!) * 900 - v[a]! * 22; v[a]! += acc * (1 / 90); p[a]! += v[a]! / 90; } }
      if (i === 0) { tailPos[j] = [...rest]; tailVel[j] = [0, 0, 0]; }
      return toLocal([tailPos[j]![0]!, tailPos[j]![1]!, tailPos[j]![2]!], t).map((v, a) => v - (a === 0 ? -0.115 : a === 1 ? 0.014 : bodyZ - 0.135 + 0.078)) as unknown as V3;
    });
    void prevKnot;
    const pl = (): Frame['plate'] => {
      if (t < 18.0) return { p: PLATE, rot: [0, 0, 0], smash: 0, note: 1, cherry: 1 };
      // after the dark: the plate is in his hands, cake wrecked
      const w = toWorld([0, -0.2, 0.045], t);
      return { p: [w[0], w[1], w[2]], rot: [0, 0, 0], smash: 1, note: 0, cherry: 0 };
    };
    const lightOn = t >= EVENTS.lightOn ? 1 : 0;
    const fridgeOn = Math.min(1, Math.max(0, door / 12));
    const mOn = Math.min(1, Math.max(0, (t - EVENTS.lightOn - 0.25) / 0.5));
    const mArm = track(M_ARM, t), mNod = track(M_NOD, t), mScale = 0.8 * track(M_LOOM, t);
    const mBob = t > EVENTS.lightOn ? 0.006 * Math.sin((t - EVENTS.lightOn) * 2.6) : 0;
    const shoulderW = (side: number) => side; void shoulderW;
    frames.push({
      t,
      pip: {
        x: s.x, y: s.y, lift: s.lift, yaw: s.yaw, lean: s.lean, pitch: s.pitch, stretch: s.stretch, eye: P.eye(t), brow: P.brow(t), worry: P.worry(t), mouth: P.mouth(t), jaw: P.jaw(t), puff: P.puff(t), frost: P.frost(t), cherry: P.cherry(t) >= 0.5 ? 1 : 0,
        tail, limbs: { aL: arm(-1, aLt(t)), aR: arm(1, aRt(t)), fL: leg(-1, fLt(t)), fR: leg(1, fRt(t)) },
      },
      gaze: [P.gx(t), P.gy(t), P.gz(t)], door,
      fridge: fridgeOn * (door > 0.5 ? 1 : 0) * (0.9 + 0.1 * Math.sin(t * 40)), room: lightOn * Math.min(1, (t - EVENTS.lightOn) / 0.08), moon: 1,
      seam: door < 12 ? Math.max(0, 1 - door / 12) * (t < 17.2 ? 1 : (0.55 + 0.45 * Math.sin(t * 23)) * (t > 18 ? 0.9 : 0.4)) : 0,
      plate: pl(), M: { on: mOn * lightOn, p: M_POS, arm: mArm, nod: mNod, bob: mBob, scale: mScale },
      cam: { p: cam.p, target: cam.target, fov: cam.fov, focus: cam.focus, fstop: cam.fstop },
    });
  }
  return { fps: FPS, frames, geom: GEOM, shots: SHOTS };
}

/** Project a Blender-space point through a bake camera to 1080x1920 pixels. */
export function screenOf(cam: Frame['cam'], p: V3): { x: number; y: number; depth: number } {
  const f = sub(cam.target, cam.p); const fl = Math.hypot(...f); const fw: V3 = [f[0] / fl, f[1] / fl, f[2] / fl];
  const rightRaw: V3 = [fw[1], -fw[0], 0]; const rl = Math.hypot(...rightRaw) || 1; const right: V3 = [rightRaw[0] / rl, rightRaw[1] / rl, 0];
  const up: V3 = [right[1] * fw[2] - right[2] * fw[1], right[2] * fw[0] - right[0] * fw[2], right[0] * fw[1] - right[1] * fw[0]];
  const d = sub(p, cam.p); const z = d[0] * fw[0] + d[1] * fw[1] + d[2] * fw[2];
  const x = d[0] * right[0] + d[1] * right[1] + d[2] * right[2]; const y = d[0] * up[0] + d[1] * up[1] + d[2] * up[2];
  const fpx = 1920 / 2 / Math.tan(rad(cam.fov) / 2);
  return { x: 540 + (x / z) * fpx, y: 960 - (y / z) * fpx, depth: z };
}
/** On-screen box of Pip (a padded cloud of points around his root), for the caption planner. */
export function pipBox(fr: Frame): Rect {
  const p = fr.pip as { x: number; y: number; lift: number };
  const pts: V3[] = [[p.x - 0.14, p.y, p.lift], [p.x + 0.14, p.y, p.lift], [p.x - 0.14, p.y, p.lift + 0.4], [p.x + 0.14, p.y, p.lift + 0.4]];
  const s = pts.map((q) => screenOf(fr.cam, q));
  return { x0: Math.min(...s.map((q) => q.x)) - 20, x1: Math.max(...s.map((q) => q.x)) + 20, y0: Math.min(...s.map((q) => q.y)) - 20, y1: Math.max(...s.map((q) => q.y)) + 20 };
}
void lerp3;
