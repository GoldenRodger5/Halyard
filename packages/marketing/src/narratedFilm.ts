import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { requireFormatOwner, type BrandId } from './brandKit.js';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { planProduction } from '@halyard/core';
import type { KineticCue } from '../video/KineticCaptions.js';
import { renderFoley, mixTimeline, type FoleyCue } from './foley.js';
import { attachWordTimings, cueChecks, finalBlock, lastCaptionEndSeconds, narrationEvidence, prepareLocalNarration, type NarrationBeat, type NarrationLine } from './localNarration.js';
import { motionChecks } from './motionQa.js';
import { REPO_ROOT } from './runContext.js';
import { studioFontAssets } from './studioFonts.js';
import { check, contactSheet, FPS, loudnessChecked, openStudio, probe, qaFilmCaptions, renderStills, renderVideo, writeJson, type PlatformKey, type Studio, type StudioRecord } from './studio.js';

const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

/** The narrated-film pipeline shared by the 2026-12-08 films: local Kokoro WAVs, word-timed captions, synthesized foley,
 * Remotion render, loudness, caption OCR and frame-difference motion QA, and a record that marks review PENDING.
 * No provider call, no network, no publishing.
 */
export interface NarratedFilmSpec {
  studioId: string; compositionId: string; outName: string; format: string;
  script: readonly NarrationLine[]; band: { minSeconds: number; maxSeconds: number };
  foley: (beats: ReadonlyArray<NarrationBeat>) => FoleyCue[];
  props: (n: { beats: NarrationBeat[]; frames: number; audio: string; captions: KineticCue[] }) => Record<string, unknown>;
  keyFrames: (beats: ReadonlyArray<NarrationBeat>) => number[];
  summary: string; postText: string;
  sources: ReadonlyArray<{ id: string; name: string; url: string; quote: string }>; claims: readonly string[];
  productionSources: readonly string[]; visibleCopy: readonly string[];
  factMap: (id: string) => { kind: string; sourceIds: string[] };
  imagery: string; syntheticMedia: string; uncertainty: string; commercial?: string;
  motionFloor?: number; hookFloor?: number; pause?: { beat: string; minSeconds: number };
  /** Product films: stage real screens into the studio's public dir before bundling, and return their asset records. */
  stage?: (st: Studio) => Array<{ id: string; sha256: string; licence: string; provenance: string }>;
  /** Product films may promote RecipeFix; the original-education default stays unless a spec says otherwise. */
  editorial?: { scope: string; hasProductPromotion: boolean; hasBrandMarks: boolean };
  /** Extra disclosure keys merged into the record (for example the on-screen recording disclosure). */
  extraDisclosures?: Record<string, unknown>;
  /** Platforms the post text is written for; default is a single TikTok-shaped video post. */
  platforms?: PlatformKey[];
  /** Where the caption plate sits (px from the top) at a frame, when the film moves it off the default 1296; the caption read-back looks there. */
  captionTopAt?: (frame: number, beats: ReadonlyArray<NarrationBeat>) => number;
}

export async function makeNarratedFilm(spec: NarratedFilmSpec, opts: { brand: BrandId; outDir: string; date?: string; stillsOnly?: boolean; scale?: number; narrationManifest?: string }): Promise<StudioRecord> {
  const brand = requireFormatOwner('narratedfilm', 'recipefix', opts.brand);
  const out = path.resolve(opts.outDir);
  if (existsSync(path.join(out, 'record.json'))) throw new Error('Preserve the existing film; choose a new output directory.');
  mkdirSync(out, { recursive: true });
  const st = openStudio('original', spec.studioId, opts.date, path.join(out, '_work'), { brand, brandMark: false });
  const staged = spec.stage ? spec.stage(st) : [];
  const narration = await prepareLocalNarration(st, spec.script, spec.band, { narrationManifest: opts.narrationManifest, captions: { maxWords: 5, commaBreak: true } });
  const alignment = JSON.parse(readFileSync(path.join(st.dir, 'caption-alignment.json'), 'utf8')) as { aligned: Array<{ word: string; start: number; end: number }> };
  const captions = attachWordTimings(narration.captions, alignment.aligned);
  const foleyCues = spec.foley(narration.beats);
  const foley = renderFoley(path.join(st.pub, 'audio', 'foley'), foleyCues);
  const inputs = [...narration.voices.map((voice, i) => ({ file: voice.file, at: narration.beats[i]!.from / FPS + 0.3, gain: 1 })), ...foley.inputs];
  mixTimeline({ inputs, seconds: narration.frames / FPS, out: path.join(st.pub, 'audio', 'episode.wav'), lastWordEnd: lastCaptionEndSeconds(narration) });
  const props = spec.props({ beats: narration.beats, frames: narration.frames, audio: 'audio/episode.wav', captions });
  writeJson(path.join(st.dir, 'render-props.json'), props);
  writeFileSync(path.join(out, 'narration-script.txt'), spec.script.map((l) => l.text).join('\n'));
  writeFileSync(path.join(out, 'post.txt'), `${spec.postText}\n`);
  const keyFrames = spec.keyFrames(narration.beats);
  await renderStills(st, spec.compositionId, props, keyFrames, 'scene', { scale: opts.scale ?? 0.5, outDir: path.join(st.dir, 'stills') });
  const video = opts.stillsOnly ? undefined : await renderVideo(st, spec.compositionId, props, narration.frames, spec.outName, { outDir: out, audio: 'normalise', crf: 17 });
  const metadata = video ? probe(video) : null, loud = video ? loudnessChecked(video) : null;
  if (video) contactSheet(video, path.join(out, 'contact-sheet-2s.jpg'), 2);
  const checks = [
    check('duration.band', narration.frames >= spec.band.minSeconds * FPS && narration.frames <= spec.band.maxSeconds * FPS, `${(narration.frames / FPS).toFixed(2)}s`),
    check('narration.coverage', narration.voices.every((v, i) => (v.seconds + 0.3) * FPS <= narration.beats[i]!.frames), 'Measured narration fits its beat.'),
    check('delivery.video', Boolean(metadata && metadata.width === 1080 && metadata.height === 1920 && metadata.codec === 'h264' && metadata.audio), video ? `${metadata?.width}x${metadata?.height} ${metadata?.codec}` : 'stills only'),
    check('audio.loudness', Boolean(loud && Math.abs(loud.lufs + 14) <= 1 && loud.peak <= -1.5), loud ? `${loud.lufs} LUFS, ${loud.peak} dBTP` : 'pending'),
  ];
  if (spec.pause) checks.push(check('puzzle.pause', narration.beats.find((b) => b.id === spec.pause!.beat)!.frames >= spec.pause.minSeconds * FPS, `A pause beat of at least ${spec.pause.minSeconds}s.`));
  if (video) { checks.push(...await qaFilmCaptions(st, video, cueChecks(narration.captions).map((c) => ({ ...c, top: spec.captionTopAt?.(c.from, narration.beats) })))); checks.push(...motionChecks(video, { minWindow: spec.motionFloor, minHook: spec.hookFloor })); }
  const voices = narrationEvidence(st, narration.voiceImport, 'audio/episode.wav');
  const sources = spec.productionSources.map((file) => ({ id: file, sha256: sha(readFileSync(path.join(REPO_ROOT, 'packages/marketing', file))), licence: 'first-party original source; Inter/Lilita One SIL OFL fonts', provenance: 'Original illustration, kinetic type and animation authored in Halyard.' }));
  const script = spec.script.map((l) => ({ id: l.id, text: l.text }));
  const record: StudioRecord = {
    schema: 1, id: st.id, brand, format: spec.format, summary: spec.summary, made_at: new Date().toISOString(),
    outputs: { video, slides: [] },
    posts: video ? Object.fromEntries((spec.platforms ?? ['tiktok' as PlatformKey]).map((platform) => [platform === 'instagram' ? 'instagram_reel' : platform, { platform, kind: 'video' as const, media: [video], text: spec.postText, ai_voice: true }])) : {},
    sources: [...spec.sources], claims: [...spec.claims],
    assets: [...studioFontAssets(st), ...staged, ...sources, ...foley.assets, ...voices.assets], qa: { passed: checks.every((c) => c.passed), checks }, cost_usd: 0, final: finalBlock(video, narration, narration.frames),
    disclosures: {
      productionPlan: planProduction({ channel: 'short_video', media: 'video', sourced: spec.sources.length > 0 }), ...voices.disclosures,
      productionReview: 'PENDING: no independent concept/storyboard/final-media review is attached. Producer self-critique only; an independent reviewer attaches review via attach-review.',
      imagery: spec.imagery, commercial: spec.commercial ?? 'No product logo, feature claim or CTA.', syntheticMedia: spec.syntheticMedia, uncertainty: spec.uncertainty,
      factMap: script.map((l) => ({ beat: l.id, ...spec.factMap(l.id) })),
      editorial: { ...(spec.editorial ?? { scope: 'original_education', hasProductPromotion: false, hasBrandMarks: false }), scriptManifestSha256: narration.voiceImport?.manifestSha256 ?? '', script, visibleCopy: [...spec.visibleCopy, ...script.map((l) => l.text)] },
      ...spec.extraDisclosures,
      review: 'PENDING. Producer cannot hear audio. Human normal-speed viewing, listening and independent rubric review remain open.',
    },
  };
  writeJson(path.join(out, 'record.json'), record); writeJson(path.join(st.dir, 'record.json'), record);
  writeJson(path.join(out, 'render-receipt.json'), { sourceHead: execFileSync('git', ['-C', REPO_ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), propsSha256: sha(Buffer.from(JSON.stringify(props))), frames: narration.frames, keyFrames, foleyCues, narrationManifestSha256: narration.voiceImport?.manifestSha256, files: (video ? [video] : []).map((file) => ({ file, sha256: sha(readFileSync(file)) })), fullPlaybackApproval: false });
  return record;
}
