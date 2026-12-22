/**
 * Cuts a recording of a real app into a finished vertical demo film.
 *
 * The script hangs on marks set while recording, so a caption lands on the
 * frame where the thing it describes appears, however the app's timing moves.
 */
import { copyFileSync, cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { FPS, check, continuityChecks, humanTextProblems, openStudio, probe, renderVideo } from '../studio.js';
import type { GateCheck } from '../copyGate.js';
import { REPO_ROOT } from '../runContext.js';
import { cutOut } from './art.js';
import { inRepo, loadKit } from './kit.js';
import type { Recording } from './record.js';

export interface DemoScript {
  id: string;
  kit: string;
  /** Folder holding the numbered frames and recording.json. */
  recording: string;
  lines: Array<{
    /** A mark in the recording, plus frames after it. */
    at: string;
    after?: number;
    caption: string;
    hot?: string[];
    voice?: string;
    /** Size of the camera beat, 1.07 at most. */
    zoom?: number;
  }>;
  end: { image: string; line: string; voice?: string; seconds: number };
}

export async function makeDemo(scriptFile: string, outDir: string): Promise<{ file: string; checks: GateCheck[] }> {
  const script = JSON.parse(readFileSync(scriptFile, 'utf8')) as DemoScript;
  const here = (f: string) => path.resolve(path.dirname(scriptFile), f);
  const kit = loadKit(here(script.kit));
  const rec = JSON.parse(readFileSync(here(path.join(script.recording, 'recording.json')), 'utf8')) as Recording;
  if (rec.fps !== FPS) throw new Error(`recording is ${rec.fps} fps, films are ${FPS}`);
  const mark = (name: string) => {
    const e = rec.events.find((x) => x.kind === 'mark' && x.name === name);
    if (!e) throw new Error(`no mark "${name}" in the recording`);
    return e;
  };

  const s = openStudio('demo', script.id, undefined, undefined, { brandMark: null });
  const put = (from: string, to: string) => {
    mkdirSync(path.dirname(path.join(s.pub, to)), { recursive: true });
    copyFileSync(from, path.join(s.pub, to));
    return to;
  };
  cpSync(here(script.recording), path.join(s.pub, 'footage'), { recursive: true });

  const end = rec.frames;
  const frames = end + Math.round(script.end.seconds * FPS);
  const starts = script.lines.map((l) => mark(l.at).frame + (l.after ?? 0));
  const captions = script.lines.map((l, i) => ({
    // The first line is already on screen when the film starts: that frame is the cover.
    from: i === 0 ? -14 : starts[i]!,
    to: starts[i + 1] ?? end,
    text: l.caption,
    hot: l.hot,
  }));

  // A small beat of the camera when something new arrives. Never enough to crop
  // the app: people have to be able to read it to play along.
  const camera: Array<{ frame: number; x: number; y: number; zoom: number }> = [{ frame: 0, x: 0.5, y: 0.5, zoom: 1 }];
  script.lines.forEach((l, i) => {
    const r = mark(l.at).rect;
    const y = r ? (r.y + r.height / 2) / rec.viewport.height : 0.5;
    const zoom = Math.min(l.zoom ?? 1.03, 1.07);
    for (const [after, z] of [[0, 1], [5, zoom], [22, 1]] as const) {
      const frame = starts[i]! + after;
      if (frame > camera[camera.length - 1]!.frame) camera.push({ frame, x: 0.5, y, zoom: z });
    }
  });

  // Any recording of a voice will do; the mixer wants 48 kHz mono.
  const spoken = (from: string, i: number) => {
    const wav = path.join(s.dir, `line-${i}.wav`);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', here(from), '-ar', '48000', '-ac', '1', wav]);
    return wav;
  };
  const voice = [
    ...script.lines.flatMap((l, i) => (l.voice ? [{ file: spoken(l.voice, i), at: (starts[i]! + (i ? 3 : 0)) / FPS }] : [])),
    ...(script.end.voice ? [{ file: spoken(script.end.voice, script.lines.length), at: (end + 8) / FPS }] : []),
  ];
  const marks = [...new Set(script.lines.map((l) => mark(l.at).frame))];
  const plan = path.join(s.dir, 'sound.json');
  writeFileSync(plan, JSON.stringify({ fps: FPS, frames, end, marks, events: rec.events, voice }));
  execFileSync(process.env.HALYARD_PYTHON || 'python3', [path.join(REPO_ROOT, 'packages/marketing/scene3d/demo_sound.py'), plan, path.join(s.pub, 'mix.wav')], { stdio: 'inherit' });

  const { look } = kit;
  mkdirSync(path.join(s.pub, 'app'), { recursive: true });
  await cutOut(inRepo(kit, kit.logo.onDark), path.join(s.pub, 'app/logo.png'), true);
  const font = (f: typeof look.display, name: string) => ({ ...f, file: put(inRepo(kit, f.file), `app/${name}${path.extname(f.file)}`) });
  const props = {
    look: { display: font(look.display, 'display'), accent: font(look.accent, 'accent'), ink: look.ink, paper: look.paper, hot: look.hot },
    footage: { dir: 'footage', frames: rec.frames, ...rec.viewport },
    camera,
    captions,
    end: {
      from: end,
      image: put(inRepo(kit, kit.images[script.end.image]!.file), 'app/end.jpg'),
      logo: 'app/logo.png',
      line: script.end.line,
      url: kit.url,
    },
    audio: 'mix.wav',
    frames,
  };
  const problems = humanTextProblems([...script.lines.map((l) => l.caption), script.end.line]);
  if (problems.length) throw new Error(problems.join('\n'));
  const file = await renderVideo(s, 'AppDemo', props, frames, script.id, { outDir });
  const p = probe(file);
  return {
    file,
    checks: [
      check('video.size', p.width === 1080 && p.height === 1920, `${p.width}x${p.height}`),
      check('video.length', Math.abs(p.seconds - frames / FPS) < 0.2, `${p.seconds.toFixed(1)} s`),
      check('audio.present', Boolean(p.audio), p.audio ?? 'silent'),
      ...continuityChecks(file, 4.5),
    ],
  };
}
