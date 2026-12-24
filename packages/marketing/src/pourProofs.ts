/* eslint-disable no-console -- local-only pilot script run by hand: stdout is its interface */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { BEAT_FRAMES, FPS } from '../video/choreo/pourBeat.js';
import { renderPourBeatSound } from './pourBeatSound.js';
import { REPO_ROOT } from './runContext.js';
import { requireFormatOwner, type BrandId } from './brandKit.js';
import { contactSheet, loudnessChecked, openStudio, probe, renderVideo } from './studio.js';

/** Calibration proofs for the "half a cup" beat. A and C render through Remotion; B is encoded from Blender frames.
 * Usage: tsx pourProofs.ts <a|c|b-encode> <outDir> [--framesDir D] [--renderSeconds N]
 * Everything is local; no provider call. Temp work lives under <outDir>/_work and is removed in a finally.
 */
const sha = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');
const rel = (f: string) => path.relative(REPO_ROOT, f);

interface ProofSpec { key: 'a' | 'c' | 'b'; id: string; title: string; treatment: 'acting' | 'editorial'; composition?: string; sources: string[]; tooling: string; assets: Array<{ id: string; licence: string; provenance: string }> }
const FONT_ASSETS = [
  { id: 'Inter-SemiBold.woff / Inter-Regular.woff', licence: 'SIL-OFL-1.1', provenance: 'packages/render/assets/fonts, staged by openStudio; existing licensed font assets.' },
  { id: 'InstrumentSerif-Regular.ttf', licence: 'SIL-OFL-1.1', provenance: 'packages/render/assets/fonts; also loaded by Blender for the recipe card.' },
];
const SPECS: Record<string, ProofSpec> = {
  a: { key: 'a', id: 'proof-a-refined-2d', title: 'A. Refined 2D/2.5D (perspective camera, parallax, smear, on-twos lunge)', treatment: 'acting', composition: 'PipPour',
    sources: ['video/PipPour.tsx', 'video/choreo/pourBeat.ts', 'video/choreo/cameraRig.ts', 'video/choreo/pour.ts', 'video/choreo/posePath.ts', 'video/choreo/squash.ts', 'video/choreo/smear.ts', 'video/choreo/contactShadow.ts', 'video/characters/EggCharacter.tsx', 'src/pourBeatSound.ts', 'src/foley.ts'],
    tooling: 'Remotion 4 (SVG) rendering with swangle; existing Pip SVG rig; choreo primitives', assets: [...FONT_ASSETS, { id: 'Pip SVG rig, kitchen, cup, bowl', licence: 'first-party original', provenance: 'Drawn in code in this repo (EggCharacter.tsx, PipPour.tsx).' }] },
  c: { key: 'c', id: 'proof-c-editorial-breakdown', title: 'C. Editorial split-screen breakdown (kinetic type, flat physics diagram, gauge, eyes in a porthole)', treatment: 'editorial', composition: 'PipPourEditorial',
    sources: ['video/PipPourEditorial.tsx', 'video/choreo/pourBeat.ts', 'video/choreo/kineticType.ts', 'video/choreo/pour.ts', 'video/choreo/posePath.ts', 'video/choreo/smear.ts', 'src/pourBeatSound.ts', 'src/foley.ts'],
    tooling: 'Remotion 4 (SVG); typography and diagram; no Pip body, no kitchen', assets: [...FONT_ASSETS, { id: 'diagram, gauge, eyes', licence: 'first-party original', provenance: 'Drawn in code in this repo (PipPourEditorial.tsx).' }] },
  b: { key: 'b', id: 'proof-b-blender-3d', title: 'B. Dimensional character, true 3D in Blender 5.2 (EEVEE, procedural everything)', treatment: 'acting',
    sources: ['tools/blender/pourScene.py', 'src/pourBeatBake.ts', 'video/choreo/pourBeat.ts', 'video/choreo/cameraRig.ts', 'video/choreo/pour.ts', 'src/pourBeatSound.ts', 'src/foley.ts'],
    tooling: 'Blender 5.2.2 LTS (installed locally, GPL; output belongs to the author), EEVEE, motion blur, depth of field; bake from the shared choreography; ffmpeg encode', assets: [{ id: 'InstrumentSerif-Regular.ttf', licence: 'SIL-OFL-1.1', provenance: 'Recipe-card lettering in the 3D set.' }, { id: 'all geometry, materials, textures', licence: 'first-party original', provenance: 'Built procedurally in pourScene.py; no downloaded model, HDRI or texture.' }] },
};

function args() {
  const [which, out, ...rest] = process.argv.slice(2);
  const get = (n: string) => (rest.includes(n) ? rest[rest.indexOf(n) + 1] : undefined);
  if (!which || !out || !SPECS[which === 'b-encode' ? 'b' : which]) throw new Error('usage: tsx pourProofs.ts <a|c|b-encode> <outDir> --brand recipefix [--framesDir D] [--renderSeconds N]');
  const brand = requireFormatOwner('pourProofs', 'recipefix', get('--brand'));
  return { brand, spec: SPECS[which === 'b-encode' ? 'b' : which]!, out: path.resolve(out), framesDir: get('--framesDir'), renderSeconds: get('--renderSeconds') ? Number(get('--renderSeconds')) : undefined };
}

function finish(brand: BrandId, spec: ProofSpec, out: string, video: string, renderSeconds: number, loadBefore: number[], notes: string[]) {
  const meta = probe(video), loud = loudnessChecked(video);
  contactSheet(video, path.join(out, 'contact-sheet-0.5s.jpg'), 0.5);
  const sources = spec.sources.map((f) => ({ id: f, sha256: sha(path.join(REPO_ROOT, 'packages/marketing', f)), licence: 'first-party original source', provenance: 'Authored in this repository for the 2026-12-08 premium calibration.' }));
  const receipt = {
    proof: spec.id, renderSeconds: Number(renderSeconds.toFixed(1)), frames: BEAT_FRAMES, fps: FPS, resolution: `${meta.width}x${meta.height}`,
    machine: { cpus: os.cpus().length, loadAvgBefore: loadBefore.map((v) => Number(v.toFixed(2))), loadAvgAfter: os.loadavg().map((v) => Number(v.toFixed(2))), platform: `${os.type()} ${os.release()}` },
    video: { file: video, sha256: sha(video), bytes: meta.bytes, seconds: Number(meta.seconds.toFixed(2)), codec: meta.codec, audio: meta.audio, lufs: loud.lufs, truePeakDb: loud.peak },
    sourceHead: execFileSync('git', ['-C', REPO_ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), tooling: spec.tooling,
  };
  writeFileSync(path.join(out, 'render-receipt.json'), JSON.stringify(receipt, null, 2));
  const record = {
    schema: 1, id: spec.id, brand, format: 'calibration-proof', title: spec.title, made_at: new Date().toISOString(),
    summary: 'Original story beat: Pip is about to pour a whole measuring cup, notices the recipe says 1/2, freezes, the cup tips anyway, he lunges and catches most of it, and looks at the camera. 9.6 s, 1080x1920, 30 fps. Calibration only; not for publication.',
    outputs: { video, contactSheet: path.join(out, 'contact-sheet-0.5s.jpg') }, sources: [], claims: [], cost_usd: 0, publication: 'none; internal calibration proof',
    assets: [...spec.assets, ...sources, { id: 'episode.wav', licence: 'first-party original; synthesized by ffmpeg lavfi expressions', provenance: 'src/foley.ts recipes mixed by src/pourBeatSound.ts; no sample, no voice, no third-party audio.' }],
    disclosures: { syntheticMedia: 'Animated illustration with synthesized sound effects. No voice. Not a real kitchen; no cooked outcome is claimed.', review: 'PENDING. Producer cannot hear audio; human playback at phone size is still open.', notes },
  };
  writeFileSync(path.join(out, 'record.json'), JSON.stringify(record, null, 2));
  console.log(JSON.stringify({ video, seconds: receipt.video.seconds, renderSeconds: receipt.renderSeconds, lufs: loud.lufs }));
}

async function main() {
  const { brand, spec, out, framesDir, renderSeconds } = args();
  mkdirSync(out, { recursive: true });
  const work = path.join(out, '_work');
  const loadBefore = os.loadavg();
  const name = spec.key === 'a' ? 'pip-pour-a-refined-2d' : spec.key === 'b' ? 'pip-pour-b-blender-3d' : 'pip-pour-c-editorial';
  try {
    if (spec.composition) {
      const st = openStudio('original', `premium-${spec.key}`, '2026-12-08', work, { brand, brandMark: false });
      mkdirSync(path.join(st.pub, 'audio'), { recursive: true });
      copyFileSync(renderPourBeatSound(path.join(work, 'sound'), { treatment: spec.treatment }), path.join(st.pub, 'audio', 'episode.wav'));
      const t0 = Date.now();
      const video = await renderVideo(st, spec.composition, { audio: 'audio/episode.wav' }, BEAT_FRAMES, name, { outDir: out, audio: 'normalise', crf: 17 });
      finish(brand, spec, out, video, (Date.now() - t0) / 1000, loadBefore, []);
    } else {
      if (!framesDir || !existsSync(framesDir)) throw new Error('b-encode needs --framesDir with f_0001.jpg ...');
      const wav = renderPourBeatSound(path.join(work, 'sound'), { treatment: 'acting' });
      const video = path.join(out, `${name}.mp4`);
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(framesDir, 'f_%04d.jpg'), '-i', wav, '-af', 'loudnorm=I=-14:TP=-2:LRA=11', '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', video]);
      finish(brand, spec, out, video, renderSeconds ?? 0, loadBefore, ['Render seconds are Blender frame time only (GPU-assisted EEVEE on Apple silicon); encode time is excluded.']);
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
export { rel };
