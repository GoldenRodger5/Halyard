/**
 * Makes a play-along film from a list of beats.
 *
 * A beat lasts as long as its spoken line, plus a breath. What a rule knocks
 * out is worked out here from the rule itself, so a film cannot drop something
 * that should have stayed.
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import type { AppPlayProps, ClimbFilm, Scene, WallFilm } from '../../video/app/AppPlay.js';
import type { GateCheck } from '../copyGate.js';
import { REPO_ROOT } from '../runContext.js';
import { FPS, check, continuityChecks, duration, humanTextProblems, openStudio, probe, renderStills, renderVideo } from '../studio.js';
import { APP_KIT } from '../brandKit.js';
import { PYTHON } from './python.js';
import { cutLogo, mist } from './art.js';
import { inRepo, loadKit, says } from './kit.js';

/** One rule about the letters of a word. A word must pass to stay up. */
export type LetterRule =
  | { no: string } | { has: string } | { starts: string } | { second: string } | { ends: string }
  | { letters: number } | { atLeast: number } | { atMost: number } | { vowels: number } | { repeated: true };

export function passes(word: string, rule: LetterRule): boolean {
  const w = word.toLowerCase();
  if ('no' in rule) return !w.includes(rule.no);
  if ('has' in rule) return w.includes(rule.has);
  if ('starts' in rule) return w.startsWith(rule.starts);
  if ('second' in rule) return w[1] === rule.second;
  if ('ends' in rule) return w.endsWith(rule.ends);
  if ('letters' in rule) return w.length === rule.letters;
  if ('atLeast' in rule) return w.length >= rule.atLeast;
  if ('atMost' in rule) return w.length <= rule.atMost;
  if ('vowels' in rule) return [...w].filter((c) => 'aeiou'.includes(c)).length === rule.vowels;
  return new Set(w).size < w.length;
}

interface BeatBase {
  voice?: string;
  /** Seconds of quiet after the line. */
  breath?: number;
  /** Shortest the beat may be, in seconds. */
  least?: number;
  /** Move to this picture from the kit. */
  scene?: string;
  focus?: string;
  /** The music stops for this beat: before a punchline, or while people think. */
  hush?: boolean;
}
export type WallBeat = BeatBase & { rule?: LetterRule; show?: string; hot?: string[]; reveal?: true };
/** `think` counts down on screen for that many seconds, with nothing said. */
/** `late` keeps the last picture up until the voice has made its pause, so the screen never says the answer first. */
export type ClimbBeat = BeatBase & { big: string; late?: true; think?: number; breaks?: string; roll?: boolean; small: string; hot?: string[]; rung?: { strong: string; quiet?: string } };

export type PlayScript = {
  id: string;
  kit: string;
  /** Where each fact or number in the film was read or counted. */
  sources: string[];
  /** `full` has a pulse that climbs. `quiet` is a held chord and little else, for riddles. */
  music?: 'full' | 'quiet';
  /** The kit picture that travels up the ladder, or crowns the last thing standing. */
  traveller: string;
  end: { on?: 'light' | 'dark'; image: string; line: string; voice?: string; seconds: number };
} & ({ kind: 'wall'; title: string; hot?: string[]; things: string[]; beats: WallBeat[] } | { kind: 'climb'; beats: ClimbBeat[] });

/** Plays the rules out in order. Throws unless every round removes something and exactly one is left. */
export function playOut(things: string[], rules: LetterRule[]): { out: number[][]; last: number } {
  let up = things.map((_, i) => i);
  if (new Set(things.map((t) => t.toLowerCase())).size !== things.length) throw new Error('the same thing is on the wall twice');
  const out = rules.map((rule) => {
    const gone = up.filter((i) => !passes(things[i]!, rule));
    if (!gone.length) throw new Error(`nothing falls for ${JSON.stringify(rule)}`);
    up = up.filter((i) => !gone.includes(i));
    return gone;
  });
  if (up.length !== 1) throw new Error(`${up.length} left at the end (${up.map((i) => things[i]).join(', ')}), need exactly one`);
  return { out, last: up[0]! };
}

/** When speech picks up again after the last real pause in a recording, in seconds. */
function afterPause(wav: string): number {
  const heard = spawnSync('ffmpeg', ['-i', wav, '-af', 'silencedetect=noise=-45dB:d=0.4', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const ends = [...heard.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1])).filter((s) => s < duration(wav) - 0.15);
  const last = ends.at(-1);
  if (last === undefined) throw new Error(`${wav} has no pause for the picture to wait for`);
  return last;
}

export const beatFrames = (spoken: number, b: BeatBase, first: boolean) => Math.round(Math.max(b.least ?? 1.1, spoken + (b.breath ?? 0.35) + (first ? 0 : 0.1)) * FPS);

export async function makePlay(scriptFile: string, outDir: string, stills?: number[]): Promise<{ file: string; checks: GateCheck[] }> {
  const script = JSON.parse(readFileSync(scriptFile, 'utf8')) as PlayScript;
  const here = (f: string) => path.resolve(path.dirname(scriptFile), f);
  const kit = loadKit(here(script.kit));
  const s = openStudio('play', script.id, undefined, undefined, { brand: APP_KIT });
  mkdirSync(path.join(s.pub, 'app'), { recursive: true });
  const put = (file: string, name: string) => {
    const to = `app/${name}${path.extname(file)}`;
    copyFileSync(inRepo(kit, file), path.join(s.pub, to));
    return to;
  };
  const picture = (id: string) => {
    const found = kit.images[id];
    if (!found) throw new Error(`the ${kit.name} kit has no picture called "${id}"`);
    return put(found.file, id);
  };

  const shown = script.kind === 'wall'
    ? [script.title, ...script.things, ...script.beats.flatMap((b) => (b.show ? [b.show] : []))]
    : script.beats.flatMap((b) => [b.big, b.small, b.rung?.strong ?? '', b.rung?.quiet ?? '']);
  const said = [...shown, script.end.line].join('\n').toLowerCase();
  const problems = [...humanTextProblems([...shown, script.end.line]), ...kit.voice.neverSays.filter((w) => says(said, w)).map((w) => `says "${w}", which ${kit.name} never says`)];
  if (/\d/.test(said) && !script.sources.length) problems.push('states a number and names no source');
  if (problems.length) throw new Error(problems.join('\n'));

  let at = 0;
  const starts: number[] = [];
  const voice: Array<{ file: string; at: number }> = [];
  const speak = (file: string, frame: number) => {
    const wav = path.join(s.dir, `line-${voice.length}.wav`);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', here(file), '-ar', '48000', '-ac', '1', wav]);
    voice.push({ file: wav, at: frame / FPS });
    return duration(wav);
  };
  const scenes: Scene[] = [];
  const hush: Array<[number, number]> = [];
  for (const [i, b] of script.beats.entries()) {
    starts.push(at);
    if ('think' in b && b.think) b.least = b.think;
    if (b.scene || i === 0) scenes.push({ from: at, image: picture(b.scene ?? script.end.image), focus: b.focus });
    at += beatFrames(b.voice ? speak(b.voice, at + (i ? 3 : 0)) : 0, b, i === 0);
    if (b.hush || ('think' in b && b.think)) hush.push([starts[i]! / FPS, at / FPS]);
  }
  const end = at;
  if (script.end.voice) speak(script.end.voice, end + 8);
  const frames = end + Math.round(script.end.seconds * FPS);

  const events: Array<{ frame: number; kind: string }> = [];
  let film: WallFilm | ClimbFilm;
  if (script.kind === 'wall') {
    const ruled = script.beats.flatMap((b, i) => (b.rule ? [{ ...b, rule: b.rule, from: starts[i]! }] : []));
    const { out, last } = playOut(script.things, ruled.map((r) => r.rule));
    const lit = script.beats.findIndex((b) => b.reveal);
    if (lit < 0) throw new Error('no beat reveals the last one standing');
    out.forEach((gone, r) => gone.slice(0, 9).forEach((_, k) => events.push({ frame: ruled[r]!.from + 14 + Math.round((k * 13) / Math.min(9, gone.length)), kind: 'fall' })));
    film = {
      kind: 'wall', things: script.things, last, reveal: starts[lit]!, crown: picture(script.traveller),
      lines: [{ from: 0, text: script.title, hot: script.hot }, ...script.beats.flatMap((b, i) => (b.show && !b.rule ? [{ from: starts[i]!, text: b.show, hot: b.hot }] : []))],
      rounds: ruled.map((r, i) => ({ from: r.from, rule: r.show ?? '', hot: r.hot, out: out[i]! })),
    };
  } else {
    // The voice starts three frames into its beat.
    const seenAt = (b: ClimbBeat, i: number) => starts[i]! + (b.late && b.voice ? 3 + Math.round(afterPause(here(b.voice)) * FPS) : 0);
    const value = (t: string) => Number(t.replace(/,/g, ''));
    film = {
      kind: 'climb', traveller: picture(script.traveller),
      steps: script.beats.flatMap((b, i) => {
        const step = { from: seenAt(b, i), big: b.big, small: b.small, hot: b.hot, rung: b.rung, breaks: b.breaks };
        if (b.think) return Array.from({ length: b.think }, (_, k) => ({ ...step, from: starts[i]! + k * FPS, big: String(b.think! - k), rung: k ? undefined : b.rung }));
        return [{ ...step, ...(b.roll && i ? { count: { from: value(script.beats[i - 1]!.big), to: value(b.big) } } : {}) }];
      }),
    };
    for (const [i, b] of script.beats.entries()) {
      for (let k = 0; k < (b.think ?? 0); k++) events.push({ frame: starts[i]! + k * FPS, kind: 'tick' });
      if (b.breaks) events.push({ frame: seenAt(b, i) + 10, kind: 'fall' });
    }
    for (const [i, b] of script.beats.entries()) if (b.roll) for (let k = 0; k < 9; k++) events.push({ frame: starts[i]! + 4 + k * 3, kind: 'key' });
  }

  const plan = path.join(s.dir, 'sound.json');
  writeFileSync(plan, JSON.stringify({ fps: FPS, frames, end, marks: starts, events, voice, clock: false, music: script.music ?? 'full', hush }));
  if (!stills) execFileSync(PYTHON, [path.join(REPO_ROOT, 'packages/marketing/scene3d/demo_sound.py'), plan, path.join(s.pub, 'mix.wav')], { stdio: 'inherit' });

  const { look } = kit;
  await cutLogo(inRepo(kit, script.end.on === 'light' ? kit.logo.onLight : kit.logo.onDark), path.join(s.pub, 'app/logo.png'), kit.logo.lockup);
  await mist(path.join(s.pub, 'app/mist.png'));
  const props: AppPlayProps = {
    look: { display: { ...look.display, file: put(look.display.file, 'display') }, accent: { ...look.accent, file: put(look.accent.file, 'accent') }, ink: look.ink, paper: look.paper, hot: look.hot },
    scenes, mist: 'app/mist.png', film,
    end: { on: script.end.on ?? 'dark', ...(kit.logo.lockup ? {} : { name: kit.name }), from: end, image: put(kit.images[script.end.image]!.file, 'end'), logo: 'app/logo.png', line: script.end.line, url: kit.url },
    audio: stills ? null : 'mix.wav',
    frames,
  };
  if (stills) {
    const wanted = stills.length ? stills : [...starts.map((x, i) => Math.min((starts[i + 1] ?? end) - 1, x + 40)), frames - 20];
    const files = await renderStills(s, 'AppPlay', props as unknown as Record<string, unknown>, wanted, script.id, { outDir, scale: 0.4 });
    return { file: files.join('\n'), checks: [] };
  }
  const file = await renderVideo(s, 'AppPlay', props as unknown as Record<string, unknown>, frames, script.id, { outDir });
  const p = probe(file);
  return {
    file,
    checks: [
      check('video.size', p.width === 1080 && p.height === 1920, `${p.width}x${p.height}`),
      check('video.length', Math.abs(p.seconds - frames / FPS) < 0.2, `${p.seconds.toFixed(1)} s`),
      check('audio.present', Boolean(p.audio), p.audio ?? 'silent'),
      ...continuityChecks(file),
    ],
  };
}
