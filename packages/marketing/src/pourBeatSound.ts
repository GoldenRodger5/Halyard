/* eslint-disable no-console -- local-only pilot script run by hand: stdout is its interface */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { renderFoley, mixTimeline, type FoleyCue } from './foley.js';
import { BEAT_SECONDS, EVENTS as E } from '../video/choreo/pourBeat.js';

/** The soundtrack for the "half a cup" beat: no voice, synthesized foley only, keyed to the same events the picture uses. */
export function pourBeatFoley(opts: { treatment?: 'acting' | 'editorial' } = {}): FoleyCue[] {
  const c: FoleyCue[] = [{ kind: 'room', at: 0, gain: 0.35, seconds: BEAT_SECONDS }];
  const at = (kind: FoleyCue['kind'], t: number, gain: number, seconds?: number) => c.push({ kind, at: t, gain, seconds });
  at('whoosh', 0.2, 0.12); at('clack', 0.55, 0.16); at('slosh', 1.0, 0.2);
  at('gasp', E.notice - 0.02, 0.5); at('pop', E.notice + 0.03, 0.28);
  at('whoosh', E.cardIn - 0.04, 0.34); at('plink', E.cardIn + 0.36, 0.22); at('tick', E.cardIn + 0.55, 0.2); at('tick', E.cardIn + 0.9, 0.2);
  at('whoosh', E.cardOut - 0.04, 0.3); at('plink', E.freezeEnd - 0.2, 0.2);
  at('slosh', E.tip + 0.02, 0.4); at('pour', E.tip + 0.12, 0.5, 0.9); at('glug', E.tip + 0.2, 0.3); at('splash', E.tip + 0.3, 0.28); at('glug', E.tip + 0.38, 0.26); at('splash', E.tip + 0.5, 0.26);
  at('gasp', E.lungeStart - 0.04, 0.55); at('whoosh', E.lungeStart + 0.04, 0.4); at('squeak', E.lungeStart + 0.18, 0.28); at('squeak', E.lungeStart + 0.34, 0.24);
  at('clack', E.caught + 0.02, 0.36); at('slosh', E.caught + 0.06, 0.42); at('splash', E.caught + 0.12, 0.3); at('thump', E.caught + 0.04, 0.3);
  at('gulp', E.settled + 0.08, 0.3); at('slosh', E.settled + 0.18, 0.18); at('whoosh', E.settled + 0.3, 0.12, 0.9);
  at('squeak', E.glanceCard + 0.05, 0.14); at('whoosh', E.turnToCamera - 0.02, 0.14);
  at('thump', E.deadpan + 0.05, 0.22);
  at('tick', E.blink, 0.2); at('squeak', 6.45, 0.1); at('tick', 8.07, 0.18); at('plink', E.drip + 0.1, 0.18);
  if (opts.treatment === 'editorial') at('stamp', E.cardIn + 0.4, 0.3);
  return c;
}

/** Two-pass loudnorm to -14 LUFS / -2 dBTP: a sparse foley mix undershoots a single pass by about 3 dB. */
export function normaliseWav(input: string, out: string): string {
  const probe = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', input, '-af', 'loudnorm=I=-14:TP=-2:LRA=11:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' });
  const json = /\{[^{}]*"input_i"[^{}]*\}/s.exec(probe.stderr)?.[0];
  if (!json) throw new Error('loudnorm measurement failed');
  const m = JSON.parse(json) as Record<string, string>;
  const af = `loudnorm=I=-14:TP=-2:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', input, '-af', af, '-ar', '48000', '-ac', '2', out]);
  return out;
}

/** Render the mix to <dir>/episode.wav and return its path. */
export function renderPourBeatSound(dir: string, opts: { treatment?: 'acting' | 'editorial'; extra?: readonly FoleyCue[] } = {}): string {
  mkdirSync(dir, { recursive: true });
  const cues = [...pourBeatFoley(opts), ...(opts.extra ?? [])];
  const foley = renderFoley(path.join(dir, 'foley'), cues);
  const raw = mixTimeline({ inputs: foley.inputs, seconds: BEAT_SECONDS, out: path.join(dir, 'episode-raw.wav') });
  return normaliseWav(raw, path.join(dir, 'episode.wav'));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const dir = process.argv[2];
  if (!dir) throw new Error('usage: tsx pourBeatSound.ts <dir> [acting|editorial]');
  const wav = renderPourBeatSound(dir, { treatment: (process.argv[3] as 'acting' | 'editorial' | undefined) ?? 'acting' });
  console.log(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav], { encoding: 'utf8' }).trim(), wav);
}
