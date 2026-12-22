/**
 * Cuts 3D shots and a recording of the real app into one vertical film.
 *
 * The 3D shots are already drawn on the film's own clock (scene3d/page_film.py),
 * so a frame's number is its place in the film. Phone shots name where in the
 * recording they start, and everything after that follows from real time.
 */
import { copyFileSync, cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { FPS, check, continuityChecks, humanTextProblems, openStudio, probe, renderStills, renderVideo } from '../studio.js';
import type { GateCheck } from '../copyGate.js';
import { REPO_ROOT } from '../runContext.js';
import type { AppFilmProps, FilmShot } from '../../video/app/AppFilm.js';
import { cutLogo } from './art.js';
import { inRepo, loadKit } from './kit.js';
import type { Recording, Rect } from './record.js';

export interface FilmScript {
  id: string;
  kit: string;
  /** Folder of numbered 3D frames. */
  scenes: string;
  /** Folder of phone stills, named in `shots`. */
  phones: string;
  recording: string;
  /** The same file the 3D shots were drawn from. Its strokes are heard. */
  page?: string;
  screen: { share: number; top: number; radius: number };
  /** Seconds. A phone shot also says where in the recording it starts: a mark, or a frame. */
  shots: Array<{ from: number; to: number; phone?: string; footage?: string | number; lean?: Array<{ at: number; on?: string; x?: number; y?: number; zoom: number }> }>;
  captions: Array<{ at: number; to?: number; text: string; hot?: string[]; size?: number }>;
  notes?: Array<{ from: number; to: number; text: string }>;
  voice: Array<{ at: number; file: string }>;
  end: { at: number; line: string };
  seconds: number;
}

const fr = (s: number) => Math.round(s * FPS);

/** Puts the recording behind each phone shot: which frame it opens on, where the fingers land, where the camera leans. */
export function planShots(script: Pick<FilmScript, 'shots'>, rec: Recording): FilmShot[] {
  const mark = (name: string) => {
    const e = rec.events.find((x) => x.kind === 'mark' && x.name === name);
    if (!e) throw new Error(`no mark "${name}" in the recording`);
    return e;
  };
  const centre = (r?: Rect) => ({ x: r ? (r.x + r.width / 2) / rec.viewport.width : 0.5, y: r ? (r.y + r.height / 2) / rec.viewport.height : 0.5 });
  return script.shots.map((x) => {
    const [from, to] = [fr(x.from), fr(x.to)];
    if (!x.phone) return { kind: 'scene', from, to };
    const start = typeof x.footage === 'number' ? x.footage : mark(x.footage ?? '').frame;
    if (start + to - from > rec.frames) throw new Error(`the shot at ${x.from} s needs ${start + to - from} frames of recording, there are ${rec.frames}`);
    return {
      kind: 'phone', from, to, still: `phones/${x.phone}`, footageFrom: start,
      taps: rec.events.filter((e) => e.kind === 'tap' && e.rect && e.frame >= start && e.frame < start + to - from).map((e) => ({ frame: from + e.frame - start, ...centre(e.rect) })),
      camera: (x.lean ?? []).map((l) => {
        const c = centre(l.on ? mark(l.on).rect : undefined);
        return { frame: fr(l.at), zoom: l.zoom, x: l.x ?? c.x, y: l.y ?? c.y };
      }),
    };
  });
}

export async function makeFilm(scriptFile: string, outDir: string, stills: number[] = []): Promise<{ file: string; checks: GateCheck[] }> {
  const script = JSON.parse(readFileSync(scriptFile, 'utf8')) as FilmScript;
  const here = (f: string) => path.resolve(path.dirname(scriptFile), f);
  const kit = loadKit(here(script.kit));
  const rec = JSON.parse(readFileSync(here(path.join(script.recording, 'recording.json')), 'utf8')) as Recording;
  if (rec.fps !== FPS) throw new Error(`recording is ${rec.fps} fps, films are ${FPS}`);
  const frames = fr(script.seconds);
  const words = [...script.captions, ...(script.notes ?? [])].map((c) => c.text);
  const problems = humanTextProblems([...words, script.end.line]);
  if (problems.length) throw new Error(problems.join('\n'));

  const s = openStudio('film', script.id, undefined, undefined, { brandMark: null });
  cpSync(here(script.recording), path.join(s.pub, 'footage'), { recursive: true });
  cpSync(here(script.scenes), path.join(s.pub, 'scenes'), { recursive: true });
  cpSync(here(script.phones), path.join(s.pub, 'phones'), { recursive: true });
  mkdirSync(path.join(s.pub, 'app'), { recursive: true });
  await cutLogo(inRepo(kit, kit.logo.onDark), path.join(s.pub, 'app/logo.png'), kit.logo.lockup);

  const shots = planShots(script, rec);

  const voice = script.voice.map((v, i) => {
    const wav = path.join(s.dir, `line-${i}.wav`);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', here(v.file), '-ar', '48000', '-ac', '1', wav]);
    return { file: wav, at: v.at };
  });
  const edits = script.page ? (JSON.parse(readFileSync(here(script.page), 'utf8')) as { edits: Array<{ at: number; takes: number; do: string }> }).edits : [];
  const plan = path.join(s.dir, 'sound.json');
  writeFileSync(plan, JSON.stringify({ seconds: script.seconds, end: script.end.at, cuts: script.shots.map((x) => x.from), taps: shots.flatMap((x) => (x.kind === 'phone' ? x.taps.map((t) => t.frame / FPS) : [])), edits, voice }));
  execFileSync(process.env.HALYARD_PYTHON || 'python3', [path.join(REPO_ROOT, 'packages/marketing/scene3d/film_sound.py'), plan, path.join(s.pub, 'mix.wav')], { stdio: 'inherit' });

  const { look } = kit;
  const font = (f: typeof look.display, name: string) => {
    const to = `app/${name}${path.extname(f.file)}`;
    copyFileSync(inRepo(kit, f.file), path.join(s.pub, to));
    return { ...f, file: to };
  };
  const width = script.screen.share * 1080;
  const props: AppFilmProps = {
    look: { display: font(look.display, 'display'), accent: font(look.accent, 'accent'), ink: look.ink, paper: look.paper, hot: look.hot },
    sceneDir: 'scenes',
    footageDir: 'footage',
    screen: { left: (1080 - width) / 2, top: script.screen.top * 1920, width, height: (width * rec.viewport.height) / rec.viewport.width, radius: script.screen.radius * width },
    shots,
    // The first line is already up when the film starts: that frame is the cover.
    captions: script.captions.map((c, i) => ({ from: i === 0 ? -(c.text.split(' ').length * 2 + 14) : fr(c.at), to: fr(c.to ?? script.captions[i + 1]?.at ?? script.end.at), text: c.text, hot: c.hot, size: c.size })),
    notes: (script.notes ?? []).map((n) => ({ from: fr(n.from), to: fr(n.to), text: n.text })),
    end: { from: fr(script.end.at), logo: 'app/logo.png', line: script.end.line, url: kit.url },
    audio: 'mix.wav',
    frames,
  };
  // A few half-size frames to look at before the long render. Given in seconds.
  if (stills.length) {
    const files = await renderStills(s, 'AppFilm', { ...props }, stills.map(fr), 'still', { scale: 0.5, outDir });
    return { file: files.join('\n'), checks: [] };
  }
  const file = await renderVideo(s, 'AppFilm', { ...props }, frames, script.id, { outDir });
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
