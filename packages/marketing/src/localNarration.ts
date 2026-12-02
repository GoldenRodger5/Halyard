/** Shared local narration preparation for existing Remotion compositions. No providers. */
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { duration, FPS, type Studio } from './studio.js';

export interface NarrationLine<Id extends string = string> { id: Id; text: string; minSeconds: number }
export interface NarrationBeat<Id extends string = string> { id: Id; from: number; frames: number; caption: string }
export function narrationTimeline<Id extends string>(script: readonly NarrationLine<Id>[], measured: number[], band: { minSeconds: number; maxSeconds: number }) {
  if (!script.length || script.length !== measured.length || new Set(script.map((line) => line.id)).size !== script.length ||
      measured.some((seconds) => !Number.isFinite(seconds) || seconds <= 0) || script.some((line) => !line.text.trim() || !Number.isFinite(line.minSeconds) || line.minSeconds <= 0)) throw new Error('Narration needs unique beats and actual positive speech durations.');
  let cursor = 0;
  const beats: NarrationBeat<Id>[] = script.map((line, i) => {
    const frames = Math.ceil(Math.max(line.minSeconds, measured[i]! + 0.85) * FPS);
    const beat = { id: line.id, from: cursor, frames, caption: line.text }; cursor += frames; return beat;
  });
  if (cursor < band.minSeconds * FPS || cursor > band.maxSeconds * FPS) throw new Error(`Narrative duration ${cursor / FPS}s is outside ${band.minSeconds}–${band.maxSeconds}s.`);
  return { beats, frames: cursor };
}

export async function prepareLocalNarration<Id extends string>(studio: Studio, script: readonly NarrationLine<Id>[], band: { minSeconds: number; maxSeconds: number }, opts: { name?: string; rate?: number } = {}) {
  const voiceDir = path.join(studio.dir, 'voice'); mkdirSync(voiceDir, { recursive: true });
  const audioDir = path.join(studio.pub, 'audio'); mkdirSync(audioDir, { recursive: true });
  const voices = script.map((line) => {
    if (!/^[a-z0-9-]+$/.test(line.id)) throw new Error('Narration beat identity must be a safe filename.');
    const base = path.join(voiceDir, line.id);
    execFileSync('say', ['-v', opts.name ?? 'Samantha', '-r', String(opts.rate ?? 166), '-o', `${base}.aiff`, line.text]);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${base}.aiff`, '-ar', '48000', '-ac', '1', `${base}.wav`]);
    return { file: `${base}.wav`, seconds: duration(`${base}.wav`) };
  });
  const timeline = narrationTimeline(script, voices.map((voice) => voice.seconds), band);
  const filters = voices.map((_, i) => { const ms = Math.round((timeline.beats[i]!.from / FPS + 0.3) * 1000); return `[${i}:a]adelay=${ms}|${ms}[a${i}]`; });
  filters.push(`${voices.map((_, i) => `[a${i}]`).join('')}amix=inputs=${voices.length}:normalize=0,apad=whole_dur=${timeline.frames / FPS},atrim=0:${timeline.frames / FPS}[m]`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...voices.flatMap((voice) => ['-i', voice.file]), '-filter_complex', filters.join(';'), '-map', '[m]', '-ar', '48000', '-ac', '2', path.join(audioDir, 'narration.wav')]);
  return { ...timeline, audio: 'audio/narration.wav', voices };
}
