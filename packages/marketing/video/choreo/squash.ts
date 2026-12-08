/** Squash and stretch that keeps volume: what one axis gains the other loses. Pure math. */

/** Scale factors for a stretch amount s (positive = taller and thinner, negative = squashed). Area-preserving: sx * sy = 1. */
export function squashStretch(s: number): { sx: number; sy: number } {
  const sy = 1 + s;
  if (!(sy > 0.05)) throw new Error('squashStretch cannot flatten a body below 5% height.');
  return { sx: 1 / sy, sy };
}

/** Stretch along a velocity: angle (radians) of travel, along and across scales. Speed is in units per frame. */
export function stretchAlongVelocity(vx: number, vy: number, k: number, maxStretch = 0.45): { angle: number; along: number; across: number } {
  const speed = Math.hypot(vx, vy);
  const s = Math.min(maxStretch, speed * k);
  return { angle: Math.atan2(vy, vx), along: 1 + s, across: 1 / (1 + s) };
}

/** Landing squash: a damped oscillation of the stretch amount after an impact at time 0. Starts at -amp (squashed). */
export function impactSquash(t: number, amp: number, decay: number, freq: number): number {
  if (t < 0) return 0;
  return -amp * Math.exp(-decay * t) * Math.cos(2 * Math.PI * freq * t);
}
