/** Pose and timing primitives for authored acting: pure math, no Remotion import, so a composition, the Blender bake
 * and a unit test all read the same numbers. Time is in any one unit (seconds or frames) as long as it stays consistent.
 */
export type EaseName = 'linear' | 'in' | 'out' | 'inOut' | 'hold' | 'back';
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** Named curves on 0..1. `hold` keeps the start value until the next key (a step), `back` overshoots 10% then settles. */
export function ease(name: EaseName, u: number): number {
  const t = clamp01(u);
  switch (name) {
    case 'linear': return t;
    case 'in': return t * t * t;
    case 'out': return 1 - (1 - t) ** 3;
    case 'inOut': return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
    case 'hold': return t >= 1 ? 1 : 0;
    case 'back': { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2; }
  }
}

/** A key: value `v` at time `t`; `ease` shapes the segment that ENDS at this key. */
export interface Key { t: number; v: number; ease?: EaseName }

/** Piecewise value at time `t`. Holds the first value before the first key and the last value after the last. */
export function track(keys: readonly Key[], t: number): number {
  if (keys.length === 0) throw new Error('track needs at least one key.');
  const first = keys[0]!;
  if (t <= first.t) return first.v;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1]!, b = keys[i]!;
    if (b.t < a.t) throw new Error('track keys must be in time order.');
    if (t <= b.t) return a.v + (b.v - a.v) * ease(b.ease ?? 'inOut', b.t === a.t ? 1 : (t - a.t) / (b.t - a.t));
  }
  return keys[keys.length - 1]!.v;
}

export interface AnticipationOptions {
  /** How far the wind-up travels AWAY from the target, as a fraction of the move (0.2 = 20% back). */
  back?: number;
  /** Fraction of the move spent winding up. */
  windup?: number;
  /** Fraction of the move at which the target is first reached; the rest is overshoot and settle. */
  strike?: number;
  /** How far past the target the strike goes, as a fraction of the move. */
  overshoot?: number;
}

/** A move from `from` to `to` over u in [0,1] with a wind-up in the opposite direction, a fast strike that overshoots, and a settle.
 * u=0 is `from`, u=windup is the deepest wind-up, u=strike is `to` for the first time, u=1 is `to` and at rest.
 */
export function anticipatedMove(u: number, from: number, to: number, o: AnticipationOptions = {}): number {
  const back = o.back ?? 0.18, windup = o.windup ?? 0.3, strike = o.strike ?? 0.55, overshoot = o.overshoot ?? 0.12;
  if (!(windup > 0 && strike > windup && strike < 1)) throw new Error('anticipatedMove needs 0 < windup < strike < 1.');
  const d = to - from, t = clamp01(u);
  const wound = from - back * d, over = to + overshoot * d;
  if (t < windup) return from + (wound - from) * ease('out', t / windup);
  if (t < strike) return wound + (to - wound) * ease('in', (t - windup) / (strike - windup));
  const mid = strike + (1 - strike) * 0.4;
  if (t < mid) return to + (over - to) * ease('out', (t - strike) / (mid - strike));
  return over + (to - over) * ease('inOut', (t - mid) / (1 - mid));
}

/** Unit step response of a damped spring: 0 at t=0, rings around 1, settles at 1. `zeta` < 1 overshoots; `omega` is rad per time unit. */
export function springStep(t: number, zeta: number, omega: number): number {
  if (t <= 0) return 0;
  if (!(zeta > 0 && zeta < 1) || !(omega > 0)) throw new Error('springStep needs 0 < zeta < 1 and omega > 0.');
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * t));
}

/** Pose blend: mix two pose records channel by channel with weight w (0 = a, 1 = b). Keys missing from `b` keep a's value. */
export function blendPose<T extends Record<string, number>>(a: T, b: Partial<T>, w: number): T {
  const out = { ...a };
  for (const k of Object.keys(b) as Array<keyof T>) out[k] = ((a[k] as number) + (((b[k] as number) ?? (a[k] as number)) - (a[k] as number)) * w) as T[keyof T];
  return out;
}

/** Quantise time to a hold: "on twos" holds each drawing for `step` frames, the stepped look of held poses on impact beats. */
export function onSteps(frame: number, step: number): number {
  if (!(step >= 1)) throw new Error('onSteps needs step >= 1.');
  return Math.floor(frame / step) * step;
}
