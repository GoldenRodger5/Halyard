/* eslint-disable no-console -- local-only pilot script run by hand: stdout is its interface */
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { renderFoley, mixTimeline, type FoleyCue } from './foley.js';
import { normaliseWav } from './pourBeatSound.js';
import { REPO_ROOT } from './runContext.js';
import { contactSheet, loudnessChecked, openStudio, probe, renderStills, renderVideo } from './studio.js';
import { captionCollisions, type CaptionBox, type Rect } from '../video/choreo/clearZone.js';
import { BEATS, END, FPS, HEAD_ZONE, LAST_CAPTION_AT, NOTE_ZONE, SOUND_SECONDS, TOTAL_FRAMES, WIN } from '../video/rfMethodChangeScript.js';

/** rf-method-change: usage  tsx rfMethodChangeRun.ts <stills a,b,c | render | qa>. Everything local; no provider call. */
const ROOT = '/Volumes/T9/Halyard-media/claude-20261208-premium-pilot/rf-method-change';
const WORK = '/private/tmp/claude-501/s/415827211594/scratchpad/pilotfix-rf';
const sha = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex');

export function cues(): FoleyCue[] {
  const c: FoleyCue[] = [{ kind: 'room', at: 0, gain: 0.3, seconds: SOUND_SECONDS }];
  for (const b of BEATS) {
    if (b.from > 0) c.push({ kind: 'whoosh', at: b.from / FPS - 0.04, gain: 0.1 });
    for (const p of b.pens) if (p.at >= 0) c.push({ kind: p.kind === 'circle' ? 'plink' : 'tick', at: (b.from + p.at) / FPS, gain: p.kind === 'circle' ? 0.1 : 0.12 });
  }
  c.push({ kind: 'swell', at: 0, gain: 0.12, seconds: 1.2 });
  c.push({ kind: 'stamp', at: END.from / FPS + 0.1, gain: 0.22 }, { kind: 'plink', at: END.disclosureAt / FPS, gain: 0.1 });
  return c;
}

export function captionBoxes(): { captions: CaptionBox[]; window: Rect } {
  const captions: CaptionBox[] = [];
  for (const b of BEATS) {
    const from = b.from / FPS, to = (b.from + b.frames) / FPS;
    captions.push({ text: `${b.id} headline`, from, to, box: { ...HEAD_ZONE } });
    captions.push({ text: `${b.id} note`, from, to, box: { x0: NOTE_ZONE.x0 + 30, y0: NOTE_ZONE.y0, x1: NOTE_ZONE.x1 - 30, y1: NOTE_ZONE.y1 } });
  }
  captions.push({ text: 'end card', from: END.from / FPS, to: TOTAL_FRAMES / FPS, box: { x0: 120, y0: 270, x1: 900, y1: 1250 } });
  return { captions, window: { x0: WIN.x, y0: WIN.y, x1: WIN.x + WIN.w, y1: WIN.y + WIN.h } };
}

function stage() {
  const st = openStudio('original', 'rf-method-change', '2026-12-08', path.join(WORK, 'runs'), { brand: 'recipefix' });
  mkdirSync(path.join(st.pub, 'cap'), { recursive: true });
  mkdirSync(path.join(st.pub, 'audio'), { recursive: true });
  const used = new Set(BEATS.map((b) => b.still));
  for (const s of used) copyFileSync(path.join(WORK, 'frames', path.basename(s)), path.join(st.pub, s));
  return st;
}

async function main() {
  const [mode, arg] = process.argv.slice(2);
  if (mode === 'qa') {
    const { captions, window } = captionBoxes();
    const safe = { x0: 120, y0: 270, x1: 900, y1: 1250 };
    // The notes tag sits on the foot of the window by design; the headlines must stay clear of the window, and everything inside the safe box.
    const hit = [...captionCollisions(captions.filter((c) => c.text.endsWith('headline')), () => [window], safe, 0.5), ...captionCollisions(captions.filter((c) => c.text.endsWith('note')), () => [], safe, 0.5)];
    const endHit = captionCollisions(captions.filter((c) => c.text === 'end card'), () => [], safe, 0.5);
    console.log(JSON.stringify({ collisions: hit.length + endHit.length, hit, endHit }));
    return;
  }
  if (!existsSync(path.join(WORK, 'frames'))) { mkdirSync(path.join(WORK, 'frames'), { recursive: true }); for (const f of BEATS.map((b) => path.basename(b.still))) copyFileSync(path.join(ROOT, 'evidence', f), path.join(WORK, 'frames', f)); }
  const st = stage();
  const soundDir = path.join(WORK, 'sound');
  const foley = renderFoley(path.join(soundDir, 'foley'), cues());
  const raw = mixTimeline({ inputs: foley.inputs, seconds: SOUND_SECONDS, out: path.join(soundDir, 'episode-raw.wav'), lastWordEnd: LAST_CAPTION_AT });
  copyFileSync(normaliseWav(raw, path.join(soundDir, 'episode.wav')), path.join(st.pub, 'audio', 'episode.wav'));
  if (mode === 'stills') {
    const times = (arg ?? '0').split(',').map(Number);
    const files = await renderStills(st, 'RfMethodChange', { audio: null }, times.map((s) => Math.round(s * FPS)), 'still', { scale: 0.5, outDir: path.join(WORK, 'stills') });
    console.log(files.join('\n'));
    return;
  }
  if (mode !== 'render') throw new Error('usage: stills <t,..> | render | qa');
  const loadBefore = os.loadavg();
  const t0 = Date.now();
  const video = await renderVideo(st, 'RfMethodChange', { audio: 'audio/episode.wav' }, TOTAL_FRAMES, 'rf-method-change-v2', { outDir: ROOT, audio: 'normalise', crf: 17 });
  const renderSeconds = (Date.now() - t0) / 1000;
  const meta = probe(video), loud = loudnessChecked(video);
  contactSheet(video, path.join(ROOT, 'contact-sheet-0.5s-v2.jpg'), 0.5);
  writeFileSync(path.join(ROOT, 'render-receipt-v2.json'), JSON.stringify({
    piece: 'rf-method-change', renderSeconds: Number(renderSeconds.toFixed(1)), frames: TOTAL_FRAMES, fps: FPS, resolution: `${meta.width}x${meta.height}`,
    machine: { cpus: os.cpus().length, loadAvgBefore: loadBefore.map((v) => Number(v.toFixed(2))), loadAvgAfter: os.loadavg().map((v) => Number(v.toFixed(2))), platform: `${os.type()} ${os.release()}` },
    video: { file: video, sha256: sha(video), bytes: meta.bytes, seconds: Number(meta.seconds.toFixed(2)), codec: meta.codec, audio: meta.audio, lufs: loud.lufs, truePeakDb: loud.peak },
    sourceHead: execFileSync('git', ['-C', REPO_ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), tooling: 'Remotion 4 (swangle), real capture stills cropped under an eased camera, ffmpeg lavfi foley, two-pass loudnorm',
  }, null, 2));
  console.log(JSON.stringify({ video, seconds: meta.seconds, renderSeconds, lufs: loud.lufs, peak: loud.peak }));
}
main().catch((e) => { console.error(e); process.exit(1); });
