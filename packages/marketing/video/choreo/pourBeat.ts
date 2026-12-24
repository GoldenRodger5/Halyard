/** The "half a cup" beat as DATA: one timeline of channels per frame that the SVG composition, the Blender bake and the
 * editorial treatment all read, so three renderers cannot disagree about when Pip freezes or what the cup does.
 * World units are metres. Pip stands on the table (y = 0) near x = PIP_HOME; the bowl sits to his right; a recipe card hangs
 * on the wall behind-left. Pure math from the choreo primitives; no renderer import.
 */
import { anticipatedMove, springStep, track, type Key } from './posePath.js';
import { capacityFraction, lipLevel, spillStep, streamPoints, type Cup } from './pour.js';
import { orbitCamera, type Camera, type Vec3 } from './cameraRig.js';

export const FPS = 30;
export const BEAT_SECONDS = 9.6;
export const BEAT_FRAMES = Math.round(BEAT_SECONDS * FPS);
export const PIP_HOME = -0.06;
export const CUP: Cup = { radius: 0.04, height: 0.09 };
/** The "1 cup" line printed on the cup: the cup is full to here, not to the rim. */
export const FULL_MARK = 0.78;
export const BOWL = { x: 0.24, radius: 0.1, height: 0.065 };
export const CARD: Vec3 = [-0.14, 0.47, 0.43];
/** Where the cup's handle is held, in cup-local coordinates (x, a). */
export const HANDLE: readonly [number, number] = [-(CUP.radius + 0.012), CUP.height * 0.5];
export const SHOULDER_R: readonly [number, number] = [0.105, 0.17];
export const SHOULDER_L: readonly [number, number] = [-0.105, 0.17];

/** Moments the soundtrack and the cuts key on, in seconds. */
export const EVENTS = {
  confidentLift: 0.35, tiltStart: 0.85, notice: 1.28, cardIn: 1.5, cardOut: 2.12, freezeEnd: 2.45, tip: 2.45, lungeStart: 2.65, caught: 3.2, settled: 3.85, glanceCard: 4.35, turnToCamera: 5.1, deadpan: 5.65, blink: 7.05, drip: 8.7,
} as const;

export interface PourFrame {
  frame: number; t: number;
  pip: { x: number; lean: number; squash: number; lift: number; yawDeg: number; eyeOpen: number; brow: number; mouth: number; jaw: number; worry: number };
  gaze: Vec3;
  handR: readonly [number, number]; handL: readonly [number, number];
  cup: { base: readonly [number, number]; tilt: number; held: number; lip: readonly [number, number]; slosh: number };
  flow: number; spilledTotal: number; bowlLevel: number;
  camera: { azimuthDeg: number; elevationDeg: number; radius: number; target: Vec3; fovDeg: number; focusDepth: number; shake: number; cardW: number };
}

const rotLocal = (tilt: number, x: number, a: number): readonly [number, number] => [x * Math.cos(tilt) + a * Math.sin(tilt), -x * Math.sin(tilt) + a * Math.cos(tilt)];
const k = (t: number, v: number, ease?: Key['ease']): Key => ({ t, v, ease });

/** The tilt (radians) at which the cup can hold only `fraction` of its volume, found by bisection over [0, 1.4]. */
export function tiltForCapacity(fraction: number, cup: Cup = CUP): number {
  let lo = 0, hi = 1.4;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (capacityFraction(cup, mid) > fraction) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/** How much the cup is left holding once it is righted: the tip drops it to this fraction (of the cup volume) before Pip catches it. */
export const CAUGHT_HOLDS = 0.56;
export const TIP_PEAK = tiltForCapacity(CAUGHT_HOLDS);

export function buildPourBeat(): PourFrame[] {
  const E = EVENTS, deg = Math.PI / 180;
  // Cup tilt: a confident wind-up back, a tilt to the lip, a hold (the freeze), the tip, the catch, the slosh.
  const tiltKeys: Key[] = [k(0, 0), k(E.confidentLift, -6 * deg, 'out'), k(E.tiltStart, -6 * deg, 'linear'), k(E.notice, 22 * deg, 'inOut'), k(E.freezeEnd, 23 * deg, 'linear')];
  const tiltAt = (t: number): number => {
    if (t <= E.freezeEnd) return track(tiltKeys, t);
    // The tip is gravity: tilt grows faster than linearly with the time since the hand let go.
    if (t < E.caught) { const u = (t - E.freezeEnd) / (E.caught - E.freezeEnd); return 23 * deg + (TIP_PEAK - 23 * deg) * u ** 1.2; }
    // The catch: a held beat while the hand arrives, then a fast right-up with a small overshoot.
    if (t < E.settled) return anticipatedMove((t - E.caught) / (E.settled - E.caught), TIP_PEAK, -3 * deg, { back: 0, windup: 0.12, strike: 0.5, overshoot: 0.06 });
    return -3 * deg * (1 - springStep(t - E.settled, 0.35, 16));
  };
  const pipX = (t: number) => PIP_HOME + track([k(E.lungeStart - 0.05, 0), k(E.caught, 0.075, 'out'), k(E.settled + 0.3, 0.04, 'inOut'), k(E.turnToCamera, 0.04), k(E.deadpan, 0.0, 'inOut')], t);
  const lean = (t: number) => track([k(0, 0), k(0.3, -7, 'inOut'), k(E.tiltStart, -2, 'inOut'), k(E.notice - 0.05, 2, 'in'), k(E.notice, -9, 'out'), k(E.freezeEnd, -9, 'linear'), k(E.lungeStart, -9), k(E.caught - 0.05, 20, 'in'), k(E.caught + 0.1, 24, 'out'), k(E.settled, -6, 'inOut'), k(E.settled + 0.5, 0, 'inOut'), k(E.turnToCamera, 0), k(E.deadpan, -3, 'inOut'), k(7.6, -3), k(8.0, 3, 'inOut'), k(8.6, 3), k(9.1, -1, 'inOut')], t);
  const squash = (t: number) => track([k(0, 0), k(0.3, -0.05, 'inOut'), k(E.confidentLift, 0.04, 'out'), k(E.notice - 0.05, 0), k(E.notice, 0.1, 'out'), k(E.notice + 0.2, 0.06, 'inOut'), k(E.freezeEnd, 0.06), k(E.lungeStart, -0.08, 'in'), k(E.lungeStart + 0.12, 0.12, 'out'), k(E.caught, -0.1, 'in'), k(E.caught + 0.25, 0.02, 'out'), k(E.settled, -0.06, 'inOut'), k(E.settled + 0.6, 0.03, 'inOut'), k(E.deadpan, 0)], t) + (t > E.deadpan ? 0.014 * Math.sin((t - E.deadpan) * 5.2) * Math.min(1, (t - E.deadpan) / 0.5) : 0);
  const lift = (t: number) => track([k(0, 0), k(E.notice - 0.05, 0), k(E.notice, 0.022, 'out'), k(E.notice + 0.22, 0, 'in'), k(E.lungeStart + 0.05, 0), k(E.lungeStart + 0.2, 0.03, 'out'), k(E.caught, 0.005, 'in'), k(E.caught + 0.1, 0)], t);
  const eyeOpen = (t: number) => track([k(0, 0.95), k(E.notice - 0.05, 0.95), k(E.notice, 1.25, 'out'), k(E.freezeEnd, 1.2), k(E.lungeStart, 1.35, 'out'), k(E.settled, 1.0, 'inOut'), k(E.glanceCard, 0.9), k(E.turnToCamera + 0.2, 0.55, 'inOut'), k(E.blink - 0.07, 0.55), k(E.blink, 0.05, 'in'), k(E.blink + 0.1, 0.55, 'out'), k(8.0, 0.55), k(8.07, 0.05, 'in'), k(8.17, 0.55, 'out'), k(BEAT_SECONDS, 0.55)], t);
  const brow = (t: number) => track([k(0, 0.1), k(E.notice - 0.05, 0.1), k(E.notice, 0.9, 'out'), k(E.freezeEnd, 0.9), k(E.lungeStart, 1, 'out'), k(E.settled, 0.2, 'inOut'), k(E.turnToCamera + 0.2, -0.45, 'inOut'), k(E.deadpan + 1.5, -0.35, 'inOut'), k(E.blink + 0.2, -0.45), k(E.drip, -0.45), k(E.drip + 0.1, 0.3, 'out'), k(E.drip + 0.6, 0.3), k(E.drip + 0.85, -0.4, 'inOut'), k(BEAT_SECONDS, -0.4)], t);
  // Mouth curvature: + smiles, - frowns. Jaw: how far the mouth is open (the gasp, the shout, the sheepish half-open).
  const mouth = (t: number) => track([k(0, 0.7), k(E.notice - 0.05, 0.7), k(E.notice, 0, 'out'), k(E.lungeStart, -0.5, 'out'), k(E.caught, -0.2), k(E.settled, 0.1, 'inOut'), k(E.turnToCamera + 0.1, -0.15, 'inOut'), k(E.drip + 0.3, -0.15), k(BEAT_SECONDS, -0.1)], t);
  const jaw = (t: number) => track([k(0, 0.15), k(E.notice - 0.05, 0.1), k(E.notice, 0.55, 'out'), k(E.freezeEnd, 0.4), k(E.lungeStart, 1, 'out'), k(E.caught, 0.7), k(E.settled, 0.35, 'inOut'), k(E.turnToCamera, 0, 'inOut'), k(E.drip, 0), k(E.drip + 0.15, 0.25, 'inOut'), k(BEAT_SECONDS, 0.2)], t);
  const worry = (t: number) => track([k(0, 0), k(E.notice, 0.7, 'out'), k(E.freezeEnd, 1), k(E.caught, 0.8), k(E.settled + 0.3, 0, 'inOut')], t);
  const yawTarget = (t: number) => track([k(0, 6), k(E.notice - 0.05, 4), k(E.notice, -26, 'out'), k(E.freezeEnd, -26), k(E.lungeStart + 0.05, 14, 'out'), k(E.settled, 10), k(E.glanceCard, 10), k(E.glanceCard + 0.4, -18, 'inOut'), k(E.turnToCamera, -18), k(E.turnToCamera + 0.4, 0, 'inOut'), k(BEAT_SECONDS, 0)], t);

  const frames: PourFrame[] = [];
  let held = FULL_MARK, spilledTotal = 0, flowPrev = 0;
  for (let f = 0; f < BEAT_FRAMES; f++) {
    const t = f / FPS, x = pipX(t);
    // Right hand: grips the handle, rising on the lift and swinging toward the catch.
    const hr: readonly [number, number] = [x + 0.17 + track([k(0, 0), k(E.confidentLift, -0.01, 'out'), k(E.tiltStart, 0.0), k(E.lungeStart + 0.2, 0.0), k(E.caught, 0.02, 'out'), k(E.settled, -0.012, 'inOut'), k(E.settled + 0.8, -0.03, 'inOut'), k(BEAT_SECONDS, -0.03)], t),
      0.215 + track([k(0, 0), k(E.confidentLift, 0.03, 'out'), k(E.tiltStart, 0.012, 'inOut'), k(E.notice, 0.02, 'inOut'), k(E.caught, 0.015, 'out'), k(E.settled, -0.01, 'inOut'), k(E.settled + 0.8, -0.04, 'inOut'), k(BEAT_SECONDS, -0.04)], t) + lift(t)];
    const tilt = tiltAt(t);
    const off = rotLocal(tilt, HANDLE[0], HANDLE[1]);
    const base: readonly [number, number] = [hr[0] - off[0], hr[1] - off[1]];
    // Substep the spill so a fast tip loses liquid smoothly rather than in one frame.
    let lost = 0;
    for (let s = 0; s < 4; s++) { const tt = tiltAt(t - (3 - s) / (4 * FPS)); const r = spillStep(CUP, Math.max(0, tt), held); held = r.held; lost += r.spilled; }
    spilledTotal += lost;
    const rate = lost * FPS;
    const flow = Math.max(Math.min(1, rate / 0.9), flowPrev * 0.78); flowPrev = flow < 0.02 ? 0 : flow;
    const lipLocal = rotLocal(tilt, CUP.radius, CUP.height);
    const lip: readonly [number, number] = [base[0] + lipLocal[0], base[1] + lipLocal[1]];
    // Left hand: hangs at the side; flies across to the cup base during the catch, then helps hold it.
    const caughtW = track([k(E.lungeStart - 0.02, 0), k(E.caught - 0.05, 1, 'out'), k(E.settled + 0.5, 1), k(E.settled + 1.1, 0, 'inOut')], t);
        const side: readonly [number, number] = [x - 0.17, 0.1 + 0.01 * Math.sin(t * 2.1)];
    const grab: readonly [number, number] = [base[0] - 0.012, base[1] + 0.006];
    const handL: readonly [number, number] = [side[0] + (grab[0] - side[0]) * caughtW, side[1] + (grab[1] - side[1]) * caughtW];
    const slosh = t < E.caught ? 0 : 0.14 * (1 - springStep(t - E.caught, 0.18, 14)) * Math.exp(-0.9 * (t - E.caught)) * Math.cos(t * 21);
    // Camera: wide 3/4, a punch-in at the notice, a creep, a reframe to the pour, a swing to a close on the face.
    const radius = track([k(0, 1.1), k(E.notice - 0.05, 1.08, 'inOut'), k(E.notice + 0.2, 0.8, 'out'), k(E.cardIn, 0.8, 'linear'), k(E.cardIn + 0.3, 0.58, 'inOut'), k(E.cardOut, 0.56, 'linear'), k(E.freezeEnd - 0.08, 0.78, 'inOut'), k(E.freezeEnd, 0.78, 'linear'), k(E.lungeStart + 0.1, 0.96, 'inOut'), k(E.settled, 0.96), k(E.turnToCamera, 0.84, 'inOut'), k(E.deadpan + 0.5, 0.6, 'inOut'), k(BEAT_SECONDS, 0.55, 'linear')], t);
    const az = track([k(0, 28), k(E.notice, 26, 'inOut'), k(E.cardIn, 24, 'linear'), k(E.cardIn + 0.3, 10, 'inOut'), k(E.cardOut, 10, 'linear'), k(E.freezeEnd, 24, 'inOut'), k(E.settled, 24), k(E.turnToCamera + 0.3, 14, 'inOut'), k(BEAT_SECONDS, 9, 'linear')], t);
    const el = track([k(0, 13), k(E.notice, 10, 'inOut'), k(E.cardIn, 9, 'linear'), k(E.cardIn + 0.3, 3, 'inOut'), k(E.cardOut, 3, 'linear'), k(E.freezeEnd, 10, 'inOut'), k(E.lungeStart, 15, 'inOut'), k(E.settled, 13), k(E.turnToCamera + 0.3, 6, 'inOut'), k(BEAT_SECONDS, 4)], t);
    const tx = track([k(0, 0.04), k(E.notice, -0.07, 'out'), k(E.cardIn, -0.07, 'linear'), k(E.cardIn + 0.3, CARD[0] + 0.02, 'inOut'), k(E.cardOut, CARD[0] + 0.02, 'linear'), k(E.freezeEnd, -0.07, 'inOut'), k(E.lungeStart + 0.1, 0.1, 'inOut'), k(E.settled, 0.09), k(E.turnToCamera + 0.2, -0.09, 'inOut'), k(BEAT_SECONDS, -0.09)], t);
    const ty = track([k(0, 0.24), k(E.notice, 0.2, 'out'), k(E.cardIn, 0.2, 'linear'), k(E.cardIn + 0.3, CARD[1] + 0.02, 'inOut'), k(E.cardOut, CARD[1] + 0.02, 'linear'), k(E.freezeEnd, 0.2, 'inOut'), k(E.lungeStart + 0.1, 0.2, 'inOut'), k(E.turnToCamera + 0.2, 0.19, 'inOut'), k(BEAT_SECONDS, 0.19)], t);
    const tz = track([k(E.cardIn, 0), k(E.cardIn + 0.3, CARD[2] - 0.05, 'inOut'), k(E.cardOut, CARD[2] - 0.05, 'linear'), k(E.freezeEnd, 0, 'inOut')], t);
    const shake = t < E.tip ? 0 : 0.004 * Math.exp(-7 * (t - E.tip)) * Math.cos(t * 55) + (t > E.caught && t < E.caught + 0.4 ? 0.003 * Math.exp(-9 * (t - E.caught)) * Math.cos(t * 50) : 0);
    const cam: Camera = orbitCamera([tx, ty, tz], radius, az, el, 46, 1080, 1920);
    const camPos = cam.pos;
    // Gaze: the bowl, then the card (the notice), then the cup, then the bowl, the card once more, then the camera.
    const bowlPt: Vec3 = [BOWL.x, 0.1, 0], cupPt: Vec3 = [base[0] + 0.0, base[1] + 0.07, 0];
    const gx = (a: (v: Vec3) => number) => track([k(0, a(bowlPt)), k(E.notice - 0.06, a(bowlPt)), k(E.notice - 0.01, a(CARD), 'out'), k(E.freezeEnd + 0.06, a(CARD)), k(E.lungeStart, a(cupPt), 'out'), k(E.settled - 0.1, a(cupPt)), k(E.settled + 0.2, a(bowlPt), 'inOut'), k(E.glanceCard - 0.1, a(bowlPt)), k(E.glanceCard + 0.12, a(CARD), 'out'), k(E.turnToCamera - 0.1, a(CARD)), k(E.turnToCamera + 0.4, a(camPos as Vec3), 'inOut'), k(6.3, a(camPos as Vec3)), k(6.45, a(cupPt), 'out'), k(6.85, a(cupPt)), k(7.0, a(camPos as Vec3), 'inOut'), k(E.drip - 0.05, a(camPos as Vec3)), k(E.drip + 0.1, a(CARD), 'out'), k(E.drip + 0.5, a(CARD)), k(E.drip + 0.72, a(camPos as Vec3), 'inOut'), k(BEAT_SECONDS, a(camPos as Vec3))], t);
    frames.push({
      frame: f, t, pip: { x, lean: lean(t), squash: squash(t), lift: lift(t), yawDeg: yawTarget(t), eyeOpen: eyeOpen(t), brow: brow(t), mouth: mouth(t), jaw: jaw(t), worry: worry(t) },
      gaze: [gx((v) => v[0]), gx((v) => v[1]), gx((v) => v[2])],
      handR: hr, handL, cup: { base, tilt, held, lip, slosh }, flow, spilledTotal,
      bowlLevel: 0.006 + spilledTotal * 0.035,
      camera: { azimuthDeg: az, elevationDeg: el, radius, target: [tx + shake, ty + shake * 0.7, tz], fovDeg: 46, focusDepth: 0, shake, cardW: track([k(0, 0), k(E.cardIn + 0.1, 0), k(E.cardIn + 0.3, 1, 'inOut'), k(E.cardOut, 1, 'linear'), k(E.cardOut + 0.3, 0, 'inOut')], t) },
    });
  }
  return frames;
}

/** The stream leaving the lip this frame (world metres), or null when nothing is flowing. */
export function streamFor(fr: PourFrame, n = 14): ReturnType<typeof streamPoints> | null {
  if (fr.flow < 0.03) return null;
  const lip: Vec3 = [fr.cup.lip[0], fr.cup.lip[1], 0];
  const speed = 0.1 + 0.22 * fr.flow;
  const dir = Math.max(0.2, Math.min(1, Math.sin(fr.cup.tilt) * 1.4));
  return streamPoints(lip, [speed * dir, -0.1 * fr.flow, 0], 0.012 + fr.bowlLevel, n);
}
export { lipLevel };
