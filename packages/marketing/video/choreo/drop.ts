/** A dropped object under gravity with bounces: height above the ground at time t. Pure math. */
export function bounceDrop(t: number, h0: number, g: number, restitution: number, ground = 0): number {
  if (!(g > 0) || !(restitution >= 0 && restitution < 1)) throw new Error('bounceDrop needs g > 0 and 0 <= restitution < 1.');
  if (t <= 0) return ground + h0;
  let tt = t, v: number;
  const h = h0;
  // free fall to the first contact, then a chain of bounces each at restitution times the impact speed
  const fall = Math.sqrt((2 * h) / g);
  if (tt < fall) return ground + h - 0.5 * g * tt * tt;
  tt -= fall; v = g * fall * restitution;
  for (let i = 0; i < 40; i++) {
    const air = (2 * v) / g;
    if (air < 1e-6) return ground;
    if (tt < air) return ground + v * tt - 0.5 * g * tt * tt;
    tt -= air; v *= restitution;
  }
  return ground;
}
