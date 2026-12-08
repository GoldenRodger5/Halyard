/** A small perspective camera for 2.5D layouts and for baking a Blender camera: project world points to the frame,
 * orbit a target, shift parallax layers, and pull focus with a thin-lens circle of confusion. Pure math.
 * World axes: x right, y up, z away from a camera that has yaw 0 and pitch 0.
 */
export type Vec3 = readonly [number, number, number];
export interface Camera { pos: Vec3; yawDeg: number; /** Positive pitch looks down. */ pitchDeg: number; fovDeg: number; width: number; height: number }

const rad = (d: number) => (d * Math.PI) / 180;

/** Project a world point. `scale` is pixels per world unit at that depth; `depth` is distance along the view axis (negative = behind the camera). */
export function project(p: Vec3, cam: Camera): { x: number; y: number; scale: number; depth: number } {
  const dx = p[0] - cam.pos[0], dy = p[1] - cam.pos[1], dz = p[2] - cam.pos[2];
  const cy = Math.cos(rad(cam.yawDeg)), sy = Math.sin(rad(cam.yawDeg));
  const x1 = cy * dx - sy * dz, z1 = sy * dx + cy * dz;
  const cp = Math.cos(rad(cam.pitchDeg)), sp = Math.sin(rad(cam.pitchDeg));
  const y2 = cp * dy + sp * z1, z2 = -sp * dy + cp * z1;
  const f = cam.height / 2 / Math.tan(rad(cam.fovDeg) / 2);
  const scale = f / z2;
  return { x: cam.width / 2 + x1 * scale, y: cam.height / 2 - y2 * scale, scale, depth: z2 };
}

/** A camera placed on a sphere around `target` and aimed at it. Azimuth 0 looks along +z from -z; positive azimuth moves the camera to +x. */
export function orbitCamera(target: Vec3, radius: number, azimuthDeg: number, elevationDeg: number, fovDeg: number, width: number, height: number): Camera {
  const az = rad(azimuthDeg), el = rad(elevationDeg);
  const pos: Vec3 = [target[0] + radius * Math.sin(az) * Math.cos(el), target[1] + radius * Math.sin(el), target[2] - radius * Math.cos(az) * Math.cos(el)];
  return { pos, yawDeg: -azimuthDeg, pitchDeg: elevationDeg, fovDeg, width, height };
}

/** Screen shift of a layer at `depth` when the camera slides `camShift` sideways; the layer at `focalDepth` moves exactly `camShift`. */
export function parallaxShift(camShift: number, depth: number, focalDepth: number): number {
  if (!(depth > 0 && focalDepth > 0)) throw new Error('parallaxShift needs positive depths.');
  return (camShift * focalDepth) / depth;
}

/** Thin-lens circle-of-confusion radius in pixels for a point at `depth` when focused at `focusDepth`. Zero at the focus plane. */
export function blurRadiusPx(depth: number, focusDepth: number, aperture: number): number {
  if (!(depth > 0 && focusDepth > 0)) throw new Error('blurRadiusPx needs positive depths.');
  return aperture * Math.abs(depth - focusDepth) / depth;
}

/** Focus distance for a pull between two subjects: holds, eases, holds. u in [0,1]. */
export function focusPull(u: number, from: number, to: number): number {
  const t = u < 0 ? 0 : u > 1 ? 1 : u;
  const e = t * t * (3 - 2 * t);
  return from + (to - from) * e;
}
