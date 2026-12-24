import { spawnSync } from 'node:child_process';
import { check } from './studio.js';

/** Frame-difference motion measured on the exported film: no model, no network.
 * Samples at `rate` fps on a 54x96 grayscale proxy and reports mean absolute pixel change between consecutive samples.
 */
export function motionProfile(file: string, rate = 6): { rate: number; diffs: number[] } {
  const w = 54, h = 96;
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', `fps=${rate},scale=${w}:${h}:flags=area,format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 28 });
  if (r.status !== 0 || !r.stdout?.length) throw new Error('Motion profile could not decode the film.');
  const buf = r.stdout, n = Math.floor(buf.length / (w * h));
  const diffs: number[] = [];
  for (let i = 1; i < n; i++) {
    let sum = 0; const a = (i - 1) * w * h, b = i * w * h;
    for (let p = 0; p < w * h; p++) sum += Math.abs(buf[b + p]! - buf[a + p]!);
    diffs.push(sum / (w * h));
  }
  return { rate, diffs };
}

/** Per-window motion: each `seconds`-long window must contain real change (threshold is mean abs gray level per sample pair, 0..255). */
export function motionChecks(file: string, opts: { windowSeconds?: number; minWindow?: number; hookSeconds?: number; minHook?: number } = {}) {
  const win = opts.windowSeconds ?? 3, minWindow = opts.minWindow ?? 0.5, hookSeconds = opts.hookSeconds ?? 2, minHook = opts.minHook ?? 1.0;
  const { rate, diffs } = motionProfile(file);
  const per = Math.round(win * rate);
  const windows: number[] = [];
  for (let i = 0; i + per <= diffs.length; i += per) windows.push(diffs.slice(i, i + per).reduce((a, b) => a + b, 0) / per);
  const tail = diffs.length % per ? diffs.slice(diffs.length - (diffs.length % per)) : [];
  if (tail.length >= Math.round(per / 2)) windows.push(tail.reduce((a, b) => a + b, 0) / tail.length);
  const hook = diffs.slice(0, Math.round(hookSeconds * rate)).reduce((a, b) => a + b, 0) / Math.max(1, Math.round(hookSeconds * rate));
  const low = windows.map((v, i) => ({ v, i })).filter((x) => x.v < minWindow);
  return [
    check('motion.windows', windows.length > 0 && low.length === 0, `${windows.length} windows of ${win}s, min ${Math.min(...windows).toFixed(2)}, mean ${(windows.reduce((a, b) => a + b, 0) / windows.length).toFixed(2)} (floor ${minWindow})`, low.map((x) => `window ${x.i} (${x.i * win}s) motion ${x.v.toFixed(2)}`)),
    check('motion.hook', hook >= minHook, `first ${hookSeconds}s motion ${hook.toFixed(2)} (floor ${minHook})`),
  ];
}
