/**
 * Motion vocabulary for premium product films: one set of curves, springs and
 * transitions so every film moves the same calm way.
 *
 * Rules (from the owner's "calm and readable" bar and Apple's app preview
 * guidance, which asks for simple dissolves and fades):
 * - camera moves ease in AND out (never linear, never a snap);
 * - things that arrive use an expo-out settle, things that leave a quick ease-in;
 * - transitions are dissolves by default; slides and wipes are for social cuts.
 *
 * Browser-bundled by Remotion: nothing Node-only here.
 */
import { Easing, interpolate, spring, type SpringConfig } from 'remotion';
import { linearTiming, springTiming, type TransitionPresentation, type TransitionTiming } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import { wipe } from '@remotion/transitions/wipe';

export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Cubic-bezier curves, named for what they are used for. */
export const EASE = {
  /** Arrivals: fast start, long soft settle (expo-out). Titles, cards, captions. */
  settle: Easing.bezier(0.16, 1, 0.3, 1),
  /** Camera moves: a gentle start and a gentle landing, like a dolly. */
  camera: Easing.bezier(0.45, 0, 0.15, 1),
  /** Symmetric in-out for crossfades and holds. */
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  /** A pen stroke: accelerates into the line, decelerates as the nib lifts. */
  pen: Easing.bezier(0.55, 0.05, 0.25, 1),
  /** Exits: leave quickly, do not linger. */
  exit: Easing.bezier(0.5, 0, 0.75, 0),
} as const;

/** Spring presets (Remotion spring configs). `settle` has no overshoot. */
export const SPRING: Record<'settle' | 'gentle' | 'pop', Partial<SpringConfig>> = {
  settle: { damping: 200, mass: 1, stiffness: 100 },
  gentle: { damping: 22, mass: 1, stiffness: 90 },
  pop: { damping: 14, mass: 0.8, stiffness: 160 },
};

/** interpolate() with a named curve, clamped both ends. */
export function ease(frame: number, [f0, f1]: [number, number], [v0, v1]: [number, number], curve: (t: number) => number = EASE.settle): number {
  if (f1 <= f0) return frame >= f1 ? v1 : v0;
  return interpolate(frame, [f0, f1], [v0, v1], { ...clamp, easing: curve });
}

/** 0→1 spring that starts at `at`. */
export function springIn(frame: number, fps: number, at: number, preset: keyof typeof SPRING = 'settle', durationInFrames?: number): number {
  return spring({ frame: frame - at, fps, config: SPRING[preset], durationInFrames });
}

export type TransitionName = 'dissolve' | 'slide' | 'wipe' | 'cut';

/**
 * Named transitions for <TransitionSeries.Transition>. `dissolve` is the only
 * one allowed in an App Store preview (Apple: "simple transitions like
 * dissolves and fades"); the others are for social cuts.
 */
export function transitionPreset(name: TransitionName, fps = 30): { presentation: TransitionPresentation<Record<string, unknown>>; timing: TransitionTiming } {
  switch (name) {
    case 'dissolve':
      return { presentation: fade() as TransitionPresentation<Record<string, unknown>>, timing: linearTiming({ durationInFrames: Math.round(0.5 * fps), easing: EASE.inOut }) };
    case 'slide':
      return { presentation: slide({ direction: 'from-right' }) as TransitionPresentation<Record<string, unknown>>, timing: springTiming({ config: SPRING.settle, durationInFrames: Math.round(0.7 * fps) }) };
    case 'wipe':
      return { presentation: wipe({ direction: 'from-left' }) as TransitionPresentation<Record<string, unknown>>, timing: linearTiming({ durationInFrames: Math.round(0.6 * fps), easing: EASE.inOut }) };
    case 'cut':
      return { presentation: fade() as TransitionPresentation<Record<string, unknown>>, timing: linearTiming({ durationInFrames: 1 }) };
  }
}

/** Seeded PRNG (mulberry32): hand-drawn wobble that is identical on every render. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
