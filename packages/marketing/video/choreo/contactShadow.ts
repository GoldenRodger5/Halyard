/** Contact and cast shadow shape for an object resting on or lifted above a surface. Pure math. */

/** A blob shadow under an object of footprint `radius` lifted `height` above the floor: it widens, softens and fades as the object rises. */
export function contactShadow(radius: number, height: number, opts: { spread?: number; fade?: number; baseOpacity?: number; squashY?: number } = {}) {
  const spread = opts.spread ?? 2.5, fade = opts.fade ?? 1.2, base = opts.baseOpacity ?? 0.42, squashY = opts.squashY ?? 0.3;
  const h = Math.max(0, height);
  const rx = radius * (1 + spread * h);
  return { rx, ry: rx * squashY, opacity: base / (1 + fade * h * 4), blur: radius * 0.18 * (1 + h * 6) };
}

/** Where a cast shadow lands on the floor: the light comes from azimuth `lightDeg` (0 = from the left of frame), elevation `elevDeg`. */
export function castOffset(height: number, lightDeg: number, elevDeg: number): { dx: number; dz: number } {
  const len = height / Math.tan((elevDeg * Math.PI) / 180);
  const a = (lightDeg * Math.PI) / 180;
  return { dx: len * Math.cos(a), dz: len * Math.sin(a) };
}
