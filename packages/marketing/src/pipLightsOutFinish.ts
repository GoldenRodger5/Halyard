/* eslint-disable no-console -- local-only pilot script run by hand: stdout is its interface */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildBake, FPS, FRAMES, pipBox, screenOf, SHOTS, type Frame } from './pipLightsOutBake.js';
import { renderLightsOutSound } from './pipLightsOutSound.js';
import { captionCollisions, firstClearBand, type CaptionBox, type Rect } from '../video/choreo/clearZone.js';
import { deadHolds } from '../video/choreo/holds.js';
import { REPO_ROOT } from './runContext.js';
import { contactSheet, loudnessChecked, openStudio, probe, renderVideo } from './studio.js';

/** Usage: tsx pipLightsOutFinish.ts <outDir> <framesDir> [--renderSeconds N]. Encodes the Blender frames, plans captions into clear bands, renders the overlay, writes the receipts. */
const sha = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex');
const WIDTH: Rect = { x0: 90, y0: 0, x1: 990, y1: 0 };
const BANDS: Record<'top' | 'low' | 'mid', Rect> = { top: { ...WIDTH, y0: 300, y1: 440 }, low: { ...WIDTH, y0: 1040, y1: 1180 }, mid: { ...WIDTH, y0: 570, y1: 670 } };
const SAFE: Rect = { x0: 60, y0: 270, x1: 1020, y1: 1250 };
/** `force`: the shot is a cake close-up with Pip out of frame, where the screen projection of Pip is meaningless (camera inside the fridge); the low band was checked by eye on frames 5.0, 5.7 and 6.2 s. */
const CAPS: Array<{ text: string; from: number; to: number; small?: boolean; force?: 'low' }> = [
  { text: '2:07 AM.', from: 0.3, to: 2.0 }, { text: 'One slice of cake left.', from: 2.1, to: 3.3 }, { text: 'The note says no.', from: 5.0, to: 6.3, force: 'low' as const },
  { text: 'Attempt one. Jump.', from: 7.6, to: 9.4 }, { text: 'Attempt two. Climb the door.', from: 10.5, to: 13.6 }, { text: 'The door has opinions.', from: 15.2, to: 17.0 },
  { text: '[muffled chewing]', from: 18.4, to: 20.9, small: true }, { text: 'Caught.', from: 24.9, to: 26.3 }, { text: 'So he offers half.', from: 27.0, to: 28.7 }, { text: 'M accepts.', from: 29.0, to: 31.3 },
];

async function main() {
  const out = path.resolve(process.argv[2]!), framesDir = process.argv[3]!;
  const rs = process.argv.includes('--renderSeconds') ? Number(process.argv[process.argv.indexOf('--renderSeconds') + 1]) : 0;
  mkdirSync(out, { recursive: true });
  const work = '/private/tmp/claude-501/s/415827211594/scratchpad/pilotfix-pipwork'; const loadBefore = os.loadavg();
  const bake = buildBake(); const frames: Frame[] = bake.frames;
  const at = (t: number) => frames[Math.min(frames.length - 1, Math.max(0, Math.round(t * FPS)))]!;
  const platePt = (f: Frame): Rect => { const s = screenOf(f.cam, f.plate.p); return { x0: s.x - 160, x1: s.x + 160, y0: s.y - 160, y1: s.y + 160 }; };
  const obstaclesAt = (t: number): Rect[] => { const f = at(t); return [pipBox(f), ...(t < 7.3 ? [platePt(f)] : [])]; };
  const planned = CAPS.map((c) => { if (c.force) return { ...c, band: c.force }; const band = firstClearBand([BANDS.top, BANDS.low, BANDS.mid], obstaclesAt, c.from, c.to, 0.25); return { ...c, band: band === BANDS.top ? 'top' as const : band === BANDS.low ? 'low' as const : band === BANDS.mid ? 'mid' as const : null }; });
  const unplaced = planned.filter((c) => c.band === null);
  const boxes: CaptionBox[] = planned.filter((c) => c.band && !c.force).map((c) => ({ text: c.text, from: c.from, to: c.to, box: BANDS[c.band!] }));
  const collisions = captionCollisions(boxes, obstaclesAt, SAFE, 0.5);
  console.log('captions', JSON.stringify(planned.map((c) => [c.text, c.band])), 'unplaced', unplaced.length, 'collisions', collisions.length);
  if (unplaced.length || collisions.length) console.log(JSON.stringify({ unplaced, collisions }));
  const channelsPerFrame = frames.map((f) => { const p = f.pip as Record<string, number> & { limbs: Record<string, { hand: number[] }> }; return [p.x, p.y, p.lift, p.yaw, p.stretch, p.eye, p.brow, p.mouth, p.jaw, p.puff, ...p.limbs.aL!.hand, ...p.limbs.aR!.hand, f.door, f.cam.p[0], f.cam.p[1], f.cam.p[2], f.cam.target[0], f.cam.target[1], f.cam.target[2], f.M.arm, f.room] as number[]; });
  const holds = deadHolds(channelsPerFrame, FPS, 1.2, 0.004);
  console.log('dead holds in the bake (over 1.2 s, eps 0.004):', JSON.stringify(holds));

  const st = openStudio('original', 'pip-lights-out', '2026-12-08', work, { brand: 'recipefix', brandMark: false });
  mkdirSync(path.join(st.pub, 'audio'), { recursive: true });
  copyFileSync(renderLightsOutSound(path.join(work, 'sound')), path.join(st.pub, 'audio', 'episode.wav'));
  const base = path.join(st.pub, 'base.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(framesDir, 'f_%04d.jpg'), '-c:v', 'libx264', '-crf', '12', '-preset', 'medium', '-pix_fmt', 'yuv420p', base]);
  const t0 = Date.now();
  const video = await renderVideo(st, 'PipLightsOutOverlay', { video: 'base.mp4', audio: 'audio/episode.wav', captions: planned.filter((c) => c.band), endFrom: 31.3 }, FRAMES, 'pip-lights-out-v2', { outDir: out, audio: 'normalise', crf: 16 });
  const overlaySeconds = (Date.now() - t0) / 1000;
  const meta = probe(video), loud = loudnessChecked(video);
  contactSheet(video, path.join(out, 'contact-sheet-0.5s-v2.jpg'), 0.5);
  const srcs = ['tools/blender/lightsOutScene.py', 'tools/blender/pipRig.py', 'tools/blender/blenderKit.py', 'tools/blender/shadowFigure.py', 'src/pipLightsOutBake.ts', 'src/pipLightsOutSound.ts', 'src/pipLightsOutFinish.ts', 'video/PipLightsOutOverlay.tsx', 'video/choreo/twoBoneIK3.ts', 'video/choreo/holds.ts', 'video/choreo/clearZone.ts', 'src/foley.ts'];
  writeFileSync(path.join(out, 'render-receipt-v2.json'), JSON.stringify({ piece: 'pip-lights-out', blenderRenderSeconds: rs, overlayRenderSeconds: Number(overlaySeconds.toFixed(1)), frames: FRAMES, fps: FPS, resolution: `${meta.width}x${meta.height}`, machine: { cpus: os.cpus().length, loadAvgBefore: loadBefore.map((v) => Number(v.toFixed(2))), loadAvgAfter: os.loadavg().map((v) => Number(v.toFixed(2))) }, video: { file: video, sha256: sha(video), bytes: meta.bytes, seconds: Number(meta.seconds.toFixed(2)), codec: meta.codec, audio: meta.audio, lufs: loud.lufs, truePeakDb: loud.peak }, sourceHead: execFileSync('git', ['-C', REPO_ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), captionCollisions: collisions.length, deadHoldsInBake: holds, shots: SHOTS }, null, 2));
  const assets = [
    { id: 'InstrumentSerif-Regular.ttf, Inter-Regular.woff, Inter-SemiBold.woff', licence: 'SIL-OFL-1.1', provenance: 'Captions, end card and the recipe-note lettering in the 3D set.' },
    { id: 'all geometry, materials, textures, lighting', licence: 'first-party original', provenance: 'Built procedurally in Blender 5.2.2 (GPL tool, author-owned output) by tools/blender/*.py; no downloaded model, HDRI or texture.' },
    { id: 'episode.wav', licence: 'first-party original; synthesized by ffmpeg lavfi expressions', provenance: 'src/foley.ts recipes mixed by src/pipLightsOutSound.ts; no sample, no voice, no third-party audio.' },
    ...srcs.map((f) => ({ id: f, sha256: sha(path.join(REPO_ROOT, 'packages/marketing', f)), licence: 'first-party original source', provenance: 'Authored in this repository for the 2026-12-08 premium pilot.' })),
  ];
  writeFileSync(path.join(out, 'record-v2.json'), JSON.stringify({
    schema: 1, id: 'pip-lights-out', brand: 'recipefix', format: 'pip-3d-comedy', title: 'Pip: Lights Out (3D comedy episode, v2)', made_at: new Date().toISOString(),
    summary: 'Pip sneaks into a night kitchen for the last slice of cake. Three attempts escalate: a jump that falls short, a climb up the fridge door, and a ride on the door that closes with him on it. Sealed in the dark he eats. The door opens, the light snaps on, a giant shadow looms, and he offers half.',
    outputs: { video, contactSheet: path.join(out, 'contact-sheet-0.5s-v2.jpg') }, sources: [], claims: [], claimsMap: {}, cost_usd: 0,
    posts: { tiktok: { platform: 'tiktok', kind: 'video', media: [video], text: 'Pip, 2:07 AM, one slice of cake, a fridge door with opinions. Part of Pip Kitchen Disasters.', ai_voice: false } },
    assets, final: { file: path.basename(video), durationSeconds: Number(meta.seconds.toFixed(2)), lastCaptionEnd: 31.3, sha256: sha(video) },
    disclosures: { syntheticMedia: 'Animated 3D comedy with synthesized sound effects. No voice. The end card says so on screen (synthetic sound effects). Fictional character and kitchen; no cooked outcome, product feature or claim is shown.', review: 'PENDING', audioListened: false, rights: 'All picture, sound and type are first-party or OFL; no third-party footage, music or model.' },
  }, null, 2));
  console.log(JSON.stringify({ video, seconds: meta.seconds, lufs: loud.lufs, peak: loud.peak, overlaySeconds }));
  rmSync(work, { recursive: true, force: true });
}
main().catch((e) => { console.error(e); process.exit(1); });
