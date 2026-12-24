/**
 * Cuts 3D shots and a recording of the real app into one vertical film.
 *
 * The 3D shots are drawn once, on their own clock (scene3d/page_film.py). A shot
 * may sit later in the film than it was drawn, so a slower voice needs a new cut
 * and not a new render. Phone shots name where in the recording they start, and
 * may hold a still moment of it while a line is said.
 */
import { copyFileSync, cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { FPS, check, continuityChecks, humanTextProblems, openStudio, probe, renderStills, renderVideo } from '../studio.js';
import { APP_KIT } from '../brandKit.js';
import type { GateCheck } from '../copyGate.js';
import { REPO_ROOT } from '../runContext.js';
import type { AppFilmProps, FilmShot } from '../../video/app/AppFilm.js';
import { PYTHON } from './python.js';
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
  /**
   * Seconds. `drawn` is when a 3D shot starts on the clock it was drawn on, if that is not `from`.
   * A phone shot says where in the recording it starts (a mark, or a frame) and may hold it still.
   */
  shots: Array<{ from: number; to: number; drawn?: number; phone?: string; footage?: string | number; holds?: Array<{ at: number; for: number }>; lean?: Array<{ at: number; on?: string; x?: number; y?: number; zoom: number }> }>;
  captions: Array<{ at: number; to?: number; text: string; hot?: string[]; size?: number }>;
  notes?: Array<{ from: number; to: number; text: string }>;
  voice: Array<{ at: number; file: string }>;
  end: { at: number; line: string };
  /** A stretch where the band drops to one soft chord, so the line after it lands. */
  quiet?: [number, number];
  /** What plays under the voice (scene3d/film_sound.py). Films should not all sound alike. */
  band?: 'kitchen' | 'guitar' | 'keys' | 'track';
  /** For `track`: the recording, and which part of it plays when (see scene3d/film_sound.py). */
  track?: string;
  pieces?: { at: number; from: number; to?: number; level?: number; in?: number; out?: number }[];
  /** Seconds where a photo is taken: a flash and a shutter. */
  shutters?: number[];
  seconds: number;
}

const fr = (s: number) => Math.round(s * FPS);

/** Puts the recording behind each phone shot: which frame it opens on, where the fingers land, where the camera leans. */
export function planShots(script: Pick<FilmScript, 'shots'>, rec: Recording, lastDrawn = Infinity): FilmShot[] {
  const mark = (name: string) => {
    const e = rec.events.find((x) => x.kind === 'mark' && x.name === name);
    if (!e) throw new Error(`no mark "${name}" in the recording`);
    return e;
  };
  const centre = (r?: Rect) => ({ x: r ? (r.x + r.width / 2) / rec.viewport.width : 0.5, y: r ? (r.y + r.height / 2) / rec.viewport.height : 0.5 });
  return script.shots.map((x) => {
    const [from, to] = [fr(x.from), fr(x.to)];
    if (!x.phone) return { kind: 'scene', from, to, drawn: fr(x.drawn ?? x.from), last: Math.min(lastDrawn, fr(x.drawn ?? x.from) + to - from - 1) };
    const start = typeof x.footage === 'number' ? x.footage : mark(x.footage ?? '').frame;
    const holds = (x.holds ?? []).map((h) => ({ frame: fr(h.at), for: fr(h.for) }));
    const used = to - from - holds.reduce((n, h) => n + h.for, 0);
    /** Where a recorded frame falls in the film, once the holds before it have been waited out. */
    const inFilm = (frame: number) => holds.reduce((at, h) => (at > h.frame ? at + h.for : at), from + frame - start);
    if (start + used > rec.frames) throw new Error(`the shot at ${x.from} s needs ${start + used} frames of recording, there are ${rec.frames}`);
    return {
      kind: 'phone', from, to, still: `phones/${x.phone}`, footageFrom: start, holds,
      taps: rec.events.filter((e) => e.kind === 'tap' && e.rect && e.frame >= start && e.frame < start + used).map((e) => ({ frame: inFilm(e.frame), ...centre(e.rect) })),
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

  const s = openStudio('film', script.id, undefined, undefined, { brand: APP_KIT });
  cpSync(here(script.recording), path.join(s.pub, 'footage'), { recursive: true });
  cpSync(here(script.scenes), path.join(s.pub, 'scenes'), { recursive: true });
  cpSync(here(script.phones), path.join(s.pub, 'phones'), { recursive: true });
  mkdirSync(path.join(s.pub, 'app'), { recursive: true });
  await cutLogo(inRepo(kit, kit.logo.onDark), path.join(s.pub, 'app/logo.png'), kit.logo.lockup);

  const drawn = readdirSync(here(script.scenes)).map((f) => parseInt(f, 10)).filter(Number.isFinite);
  const shots = planShots(script, rec, Math.max(...drawn));

  const voice = script.voice.map((v, i) => {
    const wav = path.join(s.dir, `line-${i}.wav`);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', here(v.file), '-ar', '48000', '-ac', '1', wav]);
    return { file: wav, at: v.at };
  });
  const edits = script.page ? (JSON.parse(readFileSync(here(script.page), 'utf8')) as { edits: Array<{ at: number; takes: number; do: string }> }).edits : [];
  // The strokes are timed on the clock the page was drawn on; the sound needs them where the shot now sits.
  const heard = script.shots.flatMap((x) => {
    const start = x.drawn ?? x.from;
    return x.phone ? [] : edits.filter((e) => e.at >= start && e.at < start + x.to - x.from).map((e) => ({ ...e, at: e.at + x.from - start }));
  });
  const plan = path.join(s.dir, 'sound.json');
  writeFileSync(plan, JSON.stringify({ seconds: script.seconds, end: script.end.at, cuts: script.shots.map((x) => x.from), taps: shots.flatMap((x) => (x.kind === 'phone' ? x.taps.map((t) => t.frame / FPS) : [])), edits: heard, quiet: script.quiet, band: script.band, track: script.track, pieces: script.pieces, shutters: script.shutters, voice }));
  execFileSync(PYTHON, [path.join(REPO_ROOT, 'packages/marketing/scene3d/film_sound.py'), plan, path.join(s.pub, 'mix.wav')], { stdio: 'inherit' });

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
    flashes: (script.shutters ?? []).map(fr),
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
