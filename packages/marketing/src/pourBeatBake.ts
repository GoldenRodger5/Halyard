/* eslint-disable no-console -- local-only pilot script run by hand: stdout is its interface */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BEAT_FRAMES, BOWL, CARD, CUP, EVENTS, FPS, FULL_MARK, buildPourBeat, streamFor, type PourFrame } from '../video/choreo/pourBeat.js';
import { levelForFill } from '../video/choreo/pour.js';
import { orbitCamera, focusPull, type Vec3 } from '../video/choreo/cameraRig.js';
import { track } from '../video/choreo/posePath.js';

/** One baked frame for a renderer that is not Remotion (Blender): every number the scene needs, already derived from the shared choreography. */
export interface BakedFrame extends PourFrame {
  camPos: Vec3; camTarget: Vec3; focusDistance: number; liquidLevel: number;
  stream: Array<readonly [number, number, number]> | null; streamWidth: number;
}

/** Focus follows the story: the cup, then Pip's face at the notice, the cup for the tip and catch, the bowl, Pip's face for the look. */
export function bakePourBeat(): { fps: number; frames: BakedFrame[]; cup: typeof CUP; bowl: typeof BOWL; card: Vec3; events: typeof EVENTS; fullMark: number } {
  const E = EVENTS;
  const frames = buildPourBeat().map((fr): BakedFrame => {
    const c = fr.camera, cam = orbitCamera(c.target, c.radius, c.azimuthDeg, c.elevationDeg, c.fovDeg, 1080, 1920);
    const face: Vec3 = [fr.pip.x, 0.2, -0.1], cup: Vec3 = [fr.cup.base[0], fr.cup.base[1] + 0.05, 0];
    const dist = (p: Vec3) => Math.hypot(p[0] - cam.pos[0], p[1] - cam.pos[1], p[2] - cam.pos[2]);
    const w = (keys: Parameters<typeof track>[0]) => track(keys, fr.t);
    const toFace = w([{ t: 0, v: 0 }, { t: E.notice - 0.05, v: 0 }, { t: E.notice + 0.1, v: 1, ease: 'inOut' }, { t: E.freezeEnd, v: 1 }, { t: E.freezeEnd + 0.15, v: 0, ease: 'inOut' }, { t: E.settled + 0.5, v: 0 }, { t: E.turnToCamera + 0.3, v: 1, ease: 'inOut' }, { t: 99, v: 1 }]);
    const cardPt: Vec3 = [CARD[0], CARD[1], CARD[2]];
    const focusDistance = focusPull(c.cardW, focusPull(toFace, dist(cup), dist(face)), dist(cardPt));
    const level = levelForFill(CUP, Math.max(0, fr.cup.tilt), fr.cup.held);
    const s = streamFor(fr);
    return { ...fr, pip: { ...fr.pip, yawDeg: fr.pip.yawDeg + 0.8 * c.azimuthDeg }, camPos: cam.pos, camTarget: c.target, focusDistance, liquidLevel: fr.cup.base[1] + level, stream: s ? s.points.map((p) => [p[0], p[1], p[2]] as const) : null, streamWidth: 0.004 + 0.012 * fr.flow };
  });
  return { fps: FPS, frames, cup: CUP, bowl: BOWL, card: CARD, events: EVENTS, fullMark: FULL_MARK };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const out = process.argv[2];
  if (!out) throw new Error('usage: tsx pourBeatBake.ts <out.json>');
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(bakePourBeat()));
  console.log(`baked ${BEAT_FRAMES} frames to ${out}`);
}
