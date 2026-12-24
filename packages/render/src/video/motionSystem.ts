/**
 * §581. One motion system for every video composition.
 *
 * Each composition used to carry its own springs: over thirty different
 * damping and stiffness pairs across this package and the marketing films, for
 * what is really four jobs. A piece whose every element arrives on a slightly
 * different curve does not read as varied, it reads as assembled.
 *
 * The idea of naming motion by the job it does, and of staggering only the
 * first few items, is adapted from the `motion-system` skill in
 * github.com/60fps-Design/plugin (MIT, © 2026 60fps.design). That skill is
 * written for SwiftUI. Nothing here is copied from it: a video has no touch,
 * no haptics and no interruption, and it has two jobs an app does not, which
 * are the cut and following a voice.
 *
 * Pure functions of the frame. No React, no Remotion hooks and no clock, so
 * the timings can be tested, and nothing Node-only (gotcha 10).
 */

export const MOTION = {
  /** A state change in place: an option fills, a word lights up. */
  change: { seconds: 0.2 },
  /** Something arrives: a line, a panel, a picture. Settles, no overshoot. */
  arrival: { seconds: 0.46 },
  /** The one moment a piece is built around. The only curve that overshoots. */
  emphasis: { seconds: 0.56 },
  /** One scene handing over to the next. */
  handover: { seconds: 0.36 },
  /** A drawn stroke. Slower, because a hand is slower than a cut. */
  stroke: { seconds: 0.42 },
} as const;
export type MotionJob = keyof typeof MOTION;

/** Seconds between items arriving in order. */
export const STAGGER_SECONDS = 0.05;
/** Items past this one arrive together, so a long list never makes anyone wait. */
export const STAGGER_LIMIT = 8;

const clamp01 = (n: number): number => Math.max(0, Math.min(1, n));

const CURVES: Record<MotionJob, (t: number) => number> = {
  change: (t) => 1 - (1 - t) ** 3,
  arrival: (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t)),
  /* Back-out, peaking near 6% past the target. */
  emphasis: (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2,
  handover: (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2),
  stroke: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
};

/** How far a movement has run, 0 to 1. `emphasis` passes 1 before it settles. */
export function motionAt(job: MotionJob, frame: number, fps: number, delaySeconds = 0): number {
  const t = clamp01((frame / fps - delaySeconds) / MOTION[job].seconds);
  return t === 0 ? 0 : t === 1 ? 1 : CURVES[job](t);
}

/** When item `index` of an ordered group starts, in seconds. */
export function staggerDelay(index: number, startSeconds = 0): number {
  return startSeconds + Math.min(index, STAGGER_LIMIT) * STAGGER_SECONDS;
}

export function framesFor(job: MotionJob, fps: number): number {
  return Math.max(1, Math.round(MOTION[job].seconds * fps));
}

/** The narrator starts this long after a line appears. Matches `narrativeFrom`. */
export const VOICE_LEAD_SECONDS = 0.25;

/**
 * When each word of a line lights up, in seconds from the start of its beat.
 *
 * Longer words take longer to say, so time is shared by length rather than
 * evenly. The last word starts by three quarters of the beat, because a line that
 * finishes lighting up as it leaves was never readable as a whole.
 */
export function wordTimes(words: readonly string[], beatSeconds: number): number[] {
  const weights = words.map((w) => 2 + w.length);
  const total = weights.reduce((a, b) => a + b, 0);
  const span = Math.max(0, beatSeconds * 0.75 - VOICE_LEAD_SECONDS);
  let run = 0;
  return weights.map((weight) => {
    const at = VOICE_LEAD_SECONDS + (span * run) / Math.max(1, total);
    run += weight;
    return Number(at.toFixed(3));
  });
}
