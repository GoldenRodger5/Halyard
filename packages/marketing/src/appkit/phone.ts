/**
 * Film an app's own screens on a real 3D phone, in minutes and for nothing.
 *
 * Blender takes 11 to 15 seconds a frame for this and needs a modelled phone
 * and a lighting pass each time (video-tooling/EVALUATION.md). Here three.js
 * draws it in a browser, and the phone, the lamp and the lens are already made
 * (live3d/). The shot file says only what is this app's: which screens, which
 * colours, how it moves, what it says.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { REPO_ROOT } from '../runContext.js';
import { contrast, inRepo, loadKit, says } from './kit.js';
import { filmSeekPage, type PageFilm } from './page.js';
import type { Recording } from './record.js';

/** [seconds, value, how it arrives]. */
type Key = [number, number, ('ease' | 'out' | 'in' | 'back' | 'cut')?];
type Moves = Record<string, number | Key[]>;

export interface PhoneShot {
  kit: string;
  seconds: number;
  /** A colour of the kit by name (paper, hot, mark, velvet), or a hex. Behind and under the phone. */
  ground: string;
  phones: Array<{
    body?: string;
    /** How much of the room shows in the glass. 0 for none, 0.5 is plenty. */
    glass?: number;
    /** Real screens of the app, or a stretch of `mk app-record`, from a mark or a frame. */
    shows: Array<{ at: number; screen: string } | { at: number; recording: string; from?: string | number; speed?: number }>;
    /** x, y, z in phone widths and a bit (a phone is 7 tall), turn, tilt and roll in degrees. */
    moves?: Moves;
  }>;
  /** around, above (degrees), far, x, y, z (what it looks at), lens (mm), blur (how open the lens is). */
  camera?: Moves;
  words?: Array<{ at: number; to: number; text: string; y?: number; size?: number; color?: string }>;
  /** Pictures added up for one frame. 12 for a film, 4 to look at the moves, 32 for a single still. */
  samples?: number;
  lamp?: { x?: number; y?: number; z?: number; wide?: number; power?: number };
  sky?: number;
}

const PHONE_KEYS = ['x', 'y', 'z', 'turn', 'tilt', 'roll'];
const CAMERA_KEYS = ['around', 'above', 'far', 'x', 'y', 'z', 'lens', 'blur'];

const keyed = (moves: Moves | undefined, allowed: string[], what: string) =>
  Object.fromEntries(Object.entries(moves ?? {}).map(([k, v]) => {
    if (!allowed.includes(k)) throw new Error(`${what} cannot move "${k}". It has ${allowed.join(', ')}`);
    const keys: Key[] = typeof v === 'number' ? [[0, v]] : v;
    if (!keys.length || keys.some((x, i) => i > 0 && x[0] <= keys[i - 1]![0])) throw new Error(`${what} ${k}: the times have to go up`);
    return [k, keys];
  }));

/** Turns the shot file into what the page draws, and refuses what would look wrong or say something the app never says. */
export async function planPhone(shotFile: string) {
  const shot = JSON.parse(readFileSync(shotFile, 'utf8')) as PhoneShot;
  const here = (f: string) => path.resolve(path.dirname(shotFile), f);
  const url = (f: string) => { if (!existsSync(f)) throw new Error(`${f} is not there`); return pathToFileURL(f).href; };
  const kit = loadKit(here(shot.kit));
  const colour = (c: string) => {
    const hex = c.startsWith('#') ? c : ({ ink: kit.look.ink, paper: kit.look.paper, hot: kit.look.hot, mark: kit.look.mark, ...kit.look.more } as Record<string, string>)[c];
    if (!hex) throw new Error(`the ${kit.name} kit has no colour "${c}"`);
    return hex;
  };
  const ground = colour(shot.ground);
  if (!(shot.seconds > 0)) throw new Error('seconds has to be more than 0');

  let shape = 0;
  const sized = async (file: string) => {
    const m = await sharp(file).metadata(), s = m.width! / m.height!;
    if (s > 0.6 || s < 0.42) throw new Error(`${file} is ${m.width}x${m.height}, which is not a phone screen`);
    if (shape && Math.abs(s / shape - 1) > 0.015) throw new Error(`${file} is a different shape from the screens before it, so it would be cropped`);
    shape ||= s;
  };
  const phones = [];
  for (const [n, p] of shot.phones.entries()) {
    const shows = [];
    for (const s of p.shows) {
      if ('screen' in s) {
        const file = here(s.screen);
        url(file); await sized(file);
        shows.push({ at: s.at, screen: url(file) });
        continue;
      }
      const dir = here(s.recording), rec = JSON.parse(readFileSync(path.join(dir, 'recording.json'), 'utf8')) as Recording;
      const start = typeof s.from === 'string' ? rec.events.find((e) => e.kind === 'mark' && e.name === s.from)?.frame : (s.from ?? 0);
      if (start === undefined) throw new Error(`no mark "${s.from}" in ${s.recording}`);
      const frames = readdirSync(dir).filter((f) => /^\d+\.jpg$/.test(f)).sort().slice(start).map((f) => path.join(dir, f));
      if (!frames.length) throw new Error(`${s.recording} has nothing after frame ${start}`);
      await sized(frames[0]!);
      shows.push({ at: s.at, frames: frames.map(url), speed: s.speed });
    }
    if (!shows.length || shows[0]!.at !== 0) throw new Error(`phone ${n + 1} is blank at the start: its first screen needs "at": 0`);
    phones.push({ body: colour(p.body ?? '#3A3B3F'), glass: p.glass ?? 0.35, shows, moves: keyed(p.moves, PHONE_KEYS, `phone ${n + 1}`) });
  }
  if (!phones.length) throw new Error('no phones');

  const letter = kit.look.display.letter ?? 0.56;
  const words = (shot.words ?? []).map((w) => {
    for (const never of kit.voice.neverSays) if (says(w.text, never)) throw new Error(`"${w.text}" uses "${never}", which ${kit.name} never says`);
    const lines = w.text.split('\n');
    if (lines.length > 2) throw new Error(`"${w.text}" is three lines or more: a viewer reads two`);
    // Measured with the kit's own letter width, so a long line gets smaller and never runs off the side.
    const size = Math.min(w.size ?? 118, Math.floor(920 / (Math.max(...lines.map((l) => l.length)) * letter)));
    if (size < 56) throw new Error(`"${w.text}" would be ${size} px, too small on a phone. Say it shorter`);
    const color = w.color ? colour(w.color) : contrast(kit.look.ink, ground) > contrast(kit.look.paper, ground) ? kit.look.ink : kit.look.paper;
    if (contrast(color, ground) < 4.5) throw new Error(`"${w.text}" is too faint on ${ground}`);
    // Words that last to the end are still whole on the last frame, which is the one a viewer sees held.
    return { at: w.at, to: w.to >= shot.seconds ? shot.seconds + 1 : w.to, lines, size, y: w.y ?? 330, color };
  });
  return { seconds: shot.seconds, samples: shot.samples ?? 12, ground, lamp: shot.lamp, sky: shot.sky, shape, phones, camera: keyed(shot.camera, CAMERA_KEYS, 'the camera'), words, look: { font: url(inRepo(kit, kit.look.display.file)), weight: kit.look.display.weight } };
}

export async function filmPhone(shotFile: string, outDir: string, opts: { sound?: string; stills?: number[]; samples?: number } = {}): Promise<PageFilm> {
  const plan = await planPhone(shotFile);
  if (opts.samples) plan.samples = opts.samples;
  return filmSeekPage(path.join(REPO_ROOT, 'packages/marketing/live3d/phone.html'), outDir, { ...opts, give: { SHOT: plan } });
}
