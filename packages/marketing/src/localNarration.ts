/** Shared local narration preparation for existing Remotion compositions. No providers. */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import os from 'node:os';
import { createRequire } from 'node:module';
import { REPO_ROOT } from './runContext.js';
import path from 'node:path';
import { duration, FPS, type Studio } from './studio.js';
import { alignScript, captionCues, transcribe, WHISPER_MODEL, type TimedWord } from './makeShort.js';
import type { SocialCaptionCue } from '../video/SocialCaptions.js';

export interface NarrationLine<Id extends string = string> { id: Id; text: string; minSeconds: number }
export interface NarrationBeat<Id extends string = string> { id: Id; from: number; frames: number; caption: string }

/** Reuses the existing local Whisper/script-alignment/cue pipeline; never a provider call. */
/** Whisper sometimes mishears a short line and piles several words onto one span. The script itself says which beat each word lives in,
 * and the measured speech length says how long that beat is spoken, so any beat whose aligned words leave its own window (or collapse)
 * gets proportional-by-letters timings across its measured speech instead. Returns the repaired words and which beats were repaired. */
export function repairBeatAlignment(aligned: TimedWord[], beats: readonly NarrationBeat[], speech: readonly number[], lead = 0.3, fps = FPS) {
  const out = aligned.map((w) => ({ ...w })), repaired: string[] = [];
  let at = 0;
  beats.forEach((beat, bi) => {
    const n = beat.caption.split(/\s+/).filter(Boolean).length, words = out.slice(at, at + n);
    const t0 = beat.from / fps + lead, t1 = t0 + (speech[bi] ?? 0);
    const bad = words.some((w, i) => !(w.start >= t0 - 0.25 && w.start <= t1 + 0.2 && w.end > w.start && (i === 0 || w.start >= words[i - 1]!.start - 0.001))) ||
      words.length > 2 && new Set(words.map((w) => w.start.toFixed(2))).size < words.length * 0.7;
    if (!bad) words.forEach((w) => { w.end = Math.min(w.end, Math.max(w.start + 0.05, t1 + 0.3)); });
    if (bad && speech[bi]) {
      const total = words.reduce((a, w) => a + w.word.length + 2, 0); let cursor = t0;
      words.forEach((w) => { const span = (w.word.length + 2) / total * (t1 - t0); w.start = cursor; w.end = cursor + span; cursor += span; });
      repaired.push(beat.id);
    }
    at += n;
  });
  return { aligned: out, repaired };
}

export async function prepareSocialCaptions(studio: Studio, beats: readonly NarrationBeat[], audioFile: string, profile: { maxWords?: number; commaBreak?: boolean; speech?: readonly number[] } = {}): Promise<SocialCaptionCue[]> {
  const audioSha256 = createHash('sha256').update(readFileSync(audioFile)).digest('hex');
  const model = WHISPER_MODEL;
  const modelStat = statSync(model);
  const modelIdentity = `${model}:${modelStat.size}:${modelStat.mtimeMs}`;
  const key = createHash('sha256').update(`${audioSha256}|${modelIdentity}|local-captions-v1`).digest('hex');
  const cacheDir = process.env.MK_CAPTION_CACHE || path.join(os.tmpdir(), 'halyard-caption-cache');
  mkdirSync(cacheDir, { recursive: true });
  const cacheFile = path.join(cacheDir, `${key}.json`);
  let heard: TimedWord[];
  if (existsSync(cacheFile)) {
    const cached = JSON.parse(readFileSync(cacheFile, 'utf8'));
    if (cached.audioSha256 !== audioSha256 || cached.modelIdentity !== modelIdentity || !Array.isArray(cached.heard)) throw new Error('Cached caption identity is invalid.');
    heard = cached.heard;
  } else {
    const wav = path.join(studio.dir, 'caption-narration-16k.wav');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', audioFile, '-ar', '16000', '-ac', '1', wav]);
    heard = transcribe(wav, path.join(cacheDir, `${key}.raw`), { threads: 2 });
    writeFileSync(cacheFile, JSON.stringify({ audioSha256, modelIdentity, heard }));
  }
  if (!heard.length || heard.some((word) => !Number.isFinite(word.start) || !Number.isFinite(word.end) || word.start < 0 || word.end < word.start)) throw new Error('Local caption transcription has no valid word timing.');
  const discardedTimings = heard.filter((word) => word.end === word.start);
  // Whisper snaps the first word of each segment to a whole second (zero length), about one per beat. With the measured speech of every beat
  // supplied, repairBeatAlignment re-times any beat whose words leave its own spoken window, so a longer film may carry a few more of them.
  const discardLimit = profile.speech ? 0.25 : 0.2;
  if (discardedTimings.length > heard.length * discardLimit) throw new Error('Too many local caption words have no reliable timing; alignment held for review.');
  // Whisper sometimes emits a zero-length token. Keep it in raw evidence, never as a timing anchor.
  // The existing aligner retains every script word and interpolates its neighbouring span.
  heard = heard.filter((word) => word.end > word.start);
  const scriptWords = beats.flatMap((beat) => beat.caption.split(/\s+/));
  const normalise = (word: string) => word.toLowerCase().replace(/[^a-z0-9]/g, '');
  const heardKeys = new Set(heard.map((word) => normalise(word.word)));
  const unmatched = scriptWords.filter((word) => !heardKeys.has(normalise(word)));
  const wordMatchFraction = 1 - unmatched.length / scriptWords.length;
  if (wordMatchFraction < 0.8) throw new Error(`Actual narration/script word match is ${wordMatchFraction.toFixed(2)}; automatic caption alignment held for review.`);
  const rawAligned = alignScript(scriptWords, heard);
  const { aligned, repaired } = profile.speech ? repairBeatAlignment(rawAligned, beats, profile.speech) : { aligned: rawAligned, repaired: [] as string[] };
  const frames = beats.at(-1)!.from + beats.at(-1)!.frames;
  const fontFile = path.join(REPO_ROOT, 'packages/render/assets/fonts/Inter-SemiBold.woff');
  const fontBytes = readFileSync(fontFile);
  // Reuse Satori's already-installed OpenType reader; no host-font fallback or new package.
  const renderRequire = createRequire(path.join(REPO_ROOT, 'packages/render/package.json'));
  const fontReader = createRequire(renderRequire.resolve('satori'))('@shuding/opentype.js');
  const font = await fontReader.parse(fontBytes.buffer.slice(fontBytes.byteOffset, fontBytes.byteOffset + fontBytes.byteLength));
  const width = (text: string): number => font.getAdvanceWidth(text, 74, { kerning: true });
  const lines = (text: string): string[] | null => {
    if (width(text) <= 720) return [text];
    const words = text.split(/\s+/);
    const options = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]).filter((pair) => pair.every((line) => width(line) <= 720));
    options.sort((a, b) => Math.abs(width(a[0]!) - width(a[1]!)) - Math.abs(width(b[0]!) - width(b[1]!)));
    return options[0] ?? null;
  };
  const cues = captionCues(aligned, FPS, { maxWords: profile.maxWords ?? 6, maxChars: 80, natural: true, commaBreak: profile.commaBreak, fits: (text) => lines(text) !== null }).map((cue) => {
    const measured = lines(cue.text);
    if (!measured) throw new Error('Caption exceeds two measured lines; do not shrink it below the readable size.');
    return { ...cue, text: measured.join('\n'), start: Math.max(0, cue.start), end: Math.min(frames, Math.max(cue.start + 1, cue.end)) };
  });
  const captionLayout = { fontFile, fontSha256: createHash('sha256').update(fontBytes).digest('hex'), fontPx: 74, maxLineWidth: 720, maxLines: 2, profile: 'natural-phrases-v1', maxWords: profile.maxWords ?? 6, commaBreak: profile.commaBreak ?? true };
  if (cues.some((cue) => cue.start >= frames || cue.end <= cue.start)) throw new Error('Caption alignment lies outside its actual narration timeline.');
  writeFileSync(path.join(studio.dir, 'caption-alignment.json'), JSON.stringify({ method: 'existing local Whisper, alignScript and captionCues', audioSha256, modelIdentity, cacheFile, captionLayout, wordMatchFraction, unmatched, discardedTimings, heard, aligned, rawAligned, repairedBeats: repaired, cues, approval: 'Human listening and word-sync review required.' }, null, 2));
  return cues;
}

export const cueChecks = (cues: readonly SocialCaptionCue[]) => cues.map((cue) => ({ from: cue.start, frames: cue.end - cue.start, caption: cue.text }));
/** Seconds of picture the last beat keeps after its last spoken word (the critique finalHold check wants at least 1.0 s). */
export const FINAL_HOLD_SECONDS = 1.15;
/** Seconds into the film at which the last caption or word of narration ends: the later of the last caption cue and the last spoken word. */
export function lastCaptionEndSeconds(narration: { beats: readonly NarrationBeat[]; voices: ReadonlyArray<{ seconds: number }>; captions: ReadonlyArray<{ end: number }> }, fps = FPS): number {
  const last = narration.beats.length - 1;
  const spoken = narration.beats[last]!.from / fps + 0.3 + narration.voices[last]!.seconds;
  const cue = Math.max(0, ...narration.captions.map((c) => c.end)) / fps;
  return Math.round(Math.max(spoken, cue) * 100) / 100;
}
/** The `final` block every pipeline writes into record.json: the file, its length and when the last caption ends. Absent for a stills-only run. */
export function finalBlock(video: string | undefined, narration: Parameters<typeof lastCaptionEndSeconds>[0], frames: number, fps = FPS) {
  return video ? { file: video, durationSeconds: Math.round(frames / fps * 100) / 100, lastCaptionEnd: lastCaptionEndSeconds(narration, fps) } : undefined;
}
/** Frame 0 is the cover: the first caption is on screen from the first frame (the voice still starts 0.3 s in; the word highlight follows the speech). */
export function coverCaption<C extends { start: number }>(cues: readonly C[]): C[] {
  return cues.map((cue, i) => (i === 0 ? { ...cue, start: 0 } : cue));
}
export function narrationTimeline<Id extends string>(script: readonly NarrationLine<Id>[], measured: number[], band: { minSeconds: number; maxSeconds: number }) {
  if (!script.length || script.length !== measured.length || new Set(script.map((line) => line.id)).size !== script.length ||
      measured.some((seconds) => !Number.isFinite(seconds) || seconds <= 0) || script.some((line) => !line.text.trim() || !Number.isFinite(line.minSeconds) || line.minSeconds <= 0)) throw new Error('Narration needs unique beats and actual positive speech durations.');
  let cursor = 0;
  const beats: NarrationBeat<Id>[] = script.map((line, i) => {
    const tail = i === script.length - 1 ? 0.3 + FINAL_HOLD_SECONDS : 0.85;
    const frames = Math.ceil(Math.max(line.minSeconds, measured[i]! + tail) * FPS);
    const beat = { id: line.id, from: cursor, frames, caption: line.text }; cursor += frames; return beat;
  });
  if (cursor < band.minSeconds * FPS || cursor > band.maxSeconds * FPS) throw new Error(`Narrative duration ${cursor / FPS}s is outside ${band.minSeconds}–${band.maxSeconds}s.`);
  return { beats, frames: cursor };
}

export interface NarrationWavManifest {
  schema: 1;
  engine: string;
  voice: string;
  licence: string;
  provenance: Record<string, unknown>;
  lines: Array<{ id: string; text: string; file: string; sha256: string }>;
}

/** Explicit local WAV import; a file hash never substitutes for rights or listening review. */
export function readNarrationWavs(file: string, script: readonly { id: string; text: string }[]) {
  const bytes = readFileSync(file);
  const manifest = JSON.parse(bytes.toString('utf8')) as NarrationWavManifest;
  if (manifest.schema !== 1 || [manifest.engine, manifest.voice, manifest.licence].some((value) => typeof value !== 'string' || !value.trim()) || !manifest.provenance || typeof manifest.provenance !== 'object' || Array.isArray(manifest.provenance) || !Object.keys(manifest.provenance).length || !Array.isArray(manifest.lines) || manifest.lines.length !== script.length || new Set(manifest.lines.map((line) => line.id)).size !== script.length) throw new Error('Narration manifest needs exact unique script beats and source/licence provenance.');
  const rows = script.map((line) => {
    const supplied = manifest.lines.find((row) => row.id === line.id);
    if (!supplied || supplied.text !== line.text) throw new Error(`Narration text differs from the actual script: ${line.id}`);
    const source = path.resolve(path.dirname(file), supplied.file);
    const wav = readFileSync(source);
    if (createHash('sha256').update(wav).digest('hex') !== supplied.sha256 || wav.toString('ascii', 0, 4) !== 'RIFF' || wav.toString('ascii', 8, 12) !== 'WAVE') throw new Error(`Narration WAV bytes/hash do not match: ${line.id}`);
    return { ...supplied, file: source };
  });
  return { ...manifest, lines: rows, manifestFile: file, manifestSha256: createHash('sha256').update(bytes).digest('hex'), listeningApproval: 'outstanding' };
}

export function narrationEvidence(studio: Studio, imported: ReturnType<typeof readNarrationWavs> | undefined, audio: string) {
  const licence = imported?.licence ?? 'macOS System Voices: personal/noncommercial preview only; commercial use not cleared.';
  return {
    disclosures: {
      voice: imported ? `${imported.engine}, voice ${imported.voice}, imported exact per-beat WAVs. Synthetic narration; pronunciation, performance and listening approval outstanding.` : 'macOS Samantha system voice, personal/noncommercial preview only; owner audio approval is not a commercial licence.',
      voiceCommercialRights: imported ? `Source/licence provenance retained: ${licence}. Model/voice/producer hashes are in the exact imported manifest; this does not approve performance or publication.` : 'HOLD: installed macOS27.0.1 System Voices licence, SHA25648badb0bb42e0bcd72d84ddc51c45c37896ec5ec753201b381262745ec10ae63. Replace with licensed or authorized human narration before commercial publication.',
      voiceSource: imported ?? { engine: 'macOS say', voice: 'Samantha', commercialRights: 'HOLD' },
    },
    assets: [{ id: audio, sha256: createHash('sha256').update(readFileSync(path.join(studio.pub, audio))).digest('hex'), provenance: imported ? `Mixed source audio from exact narration manifest ${imported.manifestFile}, SHA256${imported.manifestSha256}; human listening approval outstanding.` : 'Local Samantha source audio; preview only under the installed System Voices licence.', licence }],
  };
}

export function prepareNarrationVoices(studio: Studio, script: readonly { id: string; text: string }[], opts: { name?: string; rate?: number; narrationManifest?: string } = {}) {
  const imported = opts.narrationManifest ? readNarrationWavs(path.resolve(opts.narrationManifest), script) : undefined;
  const voiceDir = path.join(studio.dir, 'voice'); mkdirSync(voiceDir, { recursive: true });
  const voices = script.map((line) => {
    if (!/^[a-z0-9-]+$/.test(line.id)) throw new Error('Narration beat identity must be a safe filename.');
    const base = path.join(voiceDir, line.id);
    let source = imported?.lines.find((row) => row.id === line.id)?.file;
    if (!source) {
      execFileSync('say', ['-v', opts.name ?? 'Samantha', '-r', String(opts.rate ?? 166), '-o', `${base}.aiff`, line.text]);
      source = `${base}.aiff`;
    }
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', source, '-ar', '48000', '-ac', '1', `${base}.wav`]);
    return { file: `${base}.wav`, seconds: duration(`${base}.wav`) };
  });
  return { voices, voiceImport: imported };
}

export async function prepareLocalNarration<Id extends string>(studio: Studio, script: readonly NarrationLine<Id>[], band: { minSeconds: number; maxSeconds: number }, opts: { name?: string; rate?: number; narrationManifest?: string; captions?: { maxWords?: number; commaBreak?: boolean } } = {}) {
  const { voices, voiceImport } = prepareNarrationVoices(studio, script, opts);
  const audioDir = path.join(studio.pub, 'audio'); mkdirSync(audioDir, { recursive: true });
  const timeline = narrationTimeline(script, voices.map((voice) => voice.seconds), band);
  const filters = voices.map((_, i) => { const ms = Math.round((timeline.beats[i]!.from / FPS + 0.3) * 1000); return `[${i}:a]adelay=${ms}|${ms}[a${i}]`; });
  filters.push(`${voices.map((_, i) => `[a${i}]`).join('')}amix=inputs=${voices.length}:normalize=0,apad=whole_dur=${timeline.frames / FPS},atrim=0:${timeline.frames / FPS}[m]`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...voices.flatMap((voice) => ['-i', voice.file]), '-filter_complex', filters.join(';'), '-map', '[m]', '-ar', '48000', '-ac', '2', path.join(audioDir, 'narration.wav')]);
  const captions = coverCaption(await prepareSocialCaptions(studio, timeline.beats, path.join(audioDir, 'narration.wav'), { ...opts.captions, speech: voices.map((voice) => voice.seconds) }));
  return { ...timeline, captions, audio: 'audio/narration.wav', voices, voiceImport };
}

/** Gives each caption cue its words' measured start/end frames, from the same local Whisper alignment that cut the cues.
 * `aligned` is the `aligned` array in `caption-alignment.json` (seconds on the narration timeline). */
export function attachWordTimings(cues: readonly SocialCaptionCue[], aligned: ReadonlyArray<{ word: string; start: number; end: number }>, fps = FPS) {
  let cursor = 0;
  return cues.map((cue) => {
    const count = cue.text.split(/\s+/).filter(Boolean).length;
    const slice = aligned.slice(cursor, cursor + count);
    cursor += count;
    if (slice.length !== count) throw new Error('Caption cue words are not covered by the measured alignment.');
    const words = slice.map((word, i) => {
      const start = Math.round(word.start * fps);
      const next = slice[i + 1] ? Math.round(slice[i + 1]!.start * fps) : Math.max(start + 1, Math.round(word.end * fps));
      return { w: word.word, start, end: Math.max(start + 1, Math.min(next, cue.end)) };
    });
    return { ...cue, words };
  });
}
