import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { requireFormatOwner, type BrandId } from '../brandKit.js';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { REST_BEATS, REST_VISIBLE_COPY, type PipRestProps } from '../../video/PipRest.js';
import { REST_STORYBOARD, segmentStart } from '../../video/sets/pipDirection.js';
import { attachWordTimings, cueChecks, finalBlock, lastCaptionEndSeconds, narrationEvidence, prepareLocalNarration } from '../localNarration.js';
import { renderFoley, mixTimeline, type FoleyCue } from '../foley.js';
import { REPO_ROOT } from '../runContext.js';
import { studioFontAssets } from '../studioFonts.js';
import { check, contactSheet, FPS, loudnessChecked, openStudio, probe, qaFilmCaptions, renderStills, renderVideo, writeJson, type StudioRecord } from '../studio.js';
import { motionChecks } from '../motionQa.js';
import { planProduction } from '@halyard/core';

export const REST_SOURCE = 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/safe-temperature-chart';
export const REST_SCRIPT = [
  { id: 'hook', text: 'The steak is done. Pip is ready.', minSeconds: 3.0 },
  { id: 'rule', text: 'The USDA says: let it rest at least three minutes.', minSeconds: 4.0 },
  { id: 'calm', text: 'Minute one. Pip is calm.', minSeconds: 3.2 },
  { id: 'fight', text: 'Minute two. Pip fights himself.', minSeconds: 4.0 },
  { id: 'hands', text: 'Minute three. Pip sits on his hands.', minSeconds: 4.0 },
  { id: 'ding', text: 'Ding. The rest is part of the cooking.', minSeconds: 4.2 },
  { id: 'takeaway', text: 'Steak: one forty five, by food thermometer. Then rest it, at least three minutes.', minSeconds: 5.4 },
] as const;
const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
export const REST_PRODUCTION_SOURCES = ['video/PipRest.tsx', 'video/KineticCaptions.tsx', 'video/props/KitchenProps.tsx', 'video/characters/EggCharacter.tsx', 'video/characters/actionGrammar.ts', 'video/sets/KitchenSet.tsx', 'video/sets/OverheadWorkbench.tsx', 'video/sets/pipDirection.ts', 'src/formats/pipRest.ts', 'src/foley.ts', 'src/localNarration.ts', 'src/studio.ts', 'video/kit.tsx', 'video/premium/motion.ts'] as const;

/** Foley cues for the episode, placed from the measured beat boundaries and storyboard segment starts. */
export function restFoley(beats: ReadonlyArray<{ id: string; from: number; frames: number }>): FoleyCue[] {
  const cues: FoleyCue[] = [];
  const at = (id: string, frame: number) => (beats.find((b) => b.id === id)!.from + frame) / FPS;
  const bf = (id: string) => beats.find((b) => b.id === id)!.frames;
  const seg = (b: string, s: string) => segmentStart(REST_STORYBOARD, b, s, bf(b));
  cues.push({ kind: 'sizzle', at: at('hook', 0), gain: 0.16, seconds: 3.4 }, { kind: 'whoosh', at: at('hook', seg('hook', 'b') - 3), gain: 0.22 }, { kind: 'boing', at: at('hook', seg('hook', 'b') + 8), gain: 0.28 }, { kind: 'plink', at: at('hook', seg('hook', 'b') + 40), gain: 0.2 });
  cues.push({ kind: 'whoosh', at: at('rule', 8), gain: 0.28 }, { kind: 'clack', at: at('rule', 28), gain: 0.55 }, { kind: 'gulp', at: at('rule', seg('rule', 'b') + 18), gain: 0.35 }, { kind: 'stamp', at: at('rule', seg('rule', 'c') + 1), gain: 0.5 }, { kind: 'plink', at: at('rule', seg('rule', 'c') + 12), gain: 0.2 });
  const ticks = (b: string, start: number, end: number, gain: number) => { let n = 0; for (let f = start; f < end; f += 15, n++) cues.push({ kind: n % 2 ? 'tock' : 'tick', at: at(b, f), gain }); };
  ticks('calm', 6, bf('calm') - 22, 0.1); cues.push({ kind: 'riser', at: at('calm', seg('calm', 'b') + 6), gain: 0.1, seconds: Math.max(0.6, (bf('calm') - seg('calm', 'b') - 30) / FPS) }, { kind: 'tock', at: at('calm', bf('calm') - 20), gain: 0.45 }, { kind: 'boing', at: at('calm', bf('calm') - 19), gain: 0.22 });
  ticks('fight', 4, bf('fight'), 0.11); cues.push({ kind: 'growl', at: at('fight', 14), gain: 0.35 }, { kind: 'clack', at: at('fight', seg('fight', 'b') + 32), gain: 0.38 }, { kind: 'gulp', at: at('fight', seg('fight', 'b') + 70), gain: 0.3 });
  ticks('hands', 4, bf('hands') - 46, 0.12); cues.push({ kind: 'growl', at: at('hands', 16), gain: 0.5 }, { kind: 'growl', at: at('hands', 52), gain: 0.5 }, { kind: 'gulp', at: at('hands', 34), gain: 0.3 });
  for (let i = 0; i < 4; i++) cues.push({ kind: i % 2 ? 'tock' : 'tick', at: at('hands', bf('hands') - 46 + i * 15), gain: 0.4 });
  cues.push({ kind: 'riser', at: at('hands', bf('hands') - 46), gain: 0.14, seconds: 1.5 });
  cues.push({ kind: 'ding', at: at('ding', 0), gain: 0.6 }, { kind: 'boing', at: at('ding', 7), gain: 0.3 }, { kind: 'whoosh', at: at('ding', seg('ding', 'b') + 10), gain: 0.2 }, { kind: 'slice', at: at('ding', seg('ding', 'b') + 28), gain: 0.55 }, { kind: 'thump', at: at('ding', seg('ding', 'b') + 34), gain: 0.25 }, { kind: 'sizzle', at: at('ding', seg('ding', 'b') + 34), gain: 0.18, seconds: 1.4 }, { kind: 'plink', at: at('ding', seg('ding', 'c') + 2), gain: 0.24 }, { kind: 'plink', at: at('ding', seg('ding', 'c') + 12), gain: 0.2 });
  cues.push({ kind: 'stamp', at: at('takeaway', 6), gain: 0.4 }, { kind: 'plink', at: at('takeaway', 24), gain: 0.22 }, { kind: 'whoosh', at: at('takeaway', bf('takeaway') - 50), gain: 0.15 }, { kind: 'gulp', at: at('takeaway', bf('takeaway') - 30), gain: 0.35 }, { kind: 'plink', at: at('takeaway', bf('takeaway') - 22), gain: 0.25 });
  return cues;
}

export async function makePipRest(opts: { brand: BrandId; outDir: string; date?: string; stillsOnly?: boolean; scale?: number; narrationManifest?: string; reviewManifest?: string }): Promise<StudioRecord> {
  const brand = requireFormatOwner('piprest', 'recipefix', opts.brand);
  const out = path.resolve(opts.outDir);
  if (existsSync(path.join(out, 'record.json'))) throw new Error('Preserve the existing episode; choose a new output directory.');
  mkdirSync(out, { recursive: true });
  const st = openStudio('original', 'pip-rest', opts.date, path.join(out, '_work'), { brand, brandMark: false });
  const narration = await prepareLocalNarration(st, REST_SCRIPT, { minSeconds: 20, maxSeconds: 38 }, { narrationManifest: opts.narrationManifest, captions: { maxWords: 5, commaBreak: true } });
  const alignment = JSON.parse(readFileSync(path.join(st.dir, 'caption-alignment.json'), 'utf8')) as { aligned: Array<{ word: string; start: number; end: number }> };
  const captions = attachWordTimings(narration.captions, alignment.aligned);
  const foleyCues = restFoley(narration.beats);
  const foley = renderFoley(path.join(st.pub, 'audio', 'foley'), foleyCues);
  const inputs = [...narration.voices.map((voice, i) => ({ file: voice.file, at: narration.beats[i]!.from / FPS + 0.3, gain: 1 })), ...foley.inputs];
  mixTimeline({ inputs, seconds: narration.frames / FPS, out: path.join(st.pub, 'audio', 'episode.wav'), lastWordEnd: lastCaptionEndSeconds(narration) });
  const props: PipRestProps = { beats: narration.beats, frames: narration.frames, audio: 'audio/episode.wav', captions, direction: REST_STORYBOARD };
  writeJson(path.join(st.dir, 'render-props.json'), props);
  writeFileSync(path.join(out, 'narration-script.txt'), REST_SCRIPT.map((l) => l.text).join('\n'));
  // One still per storyboard segment, at 60% of the segment.
  const keyFrames = narration.beats.flatMap((beat) => (REST_STORYBOARD[beat.id] ?? []).map((s, i, all) => { const a = s.from < 0 ? beat.frames + s.from : s.from; const nextRaw = all[i + 1]; const b = nextRaw ? (nextRaw.from < 0 ? beat.frames + nextRaw.from : nextRaw.from) : beat.frames; return beat.from + Math.min(beat.frames - 1, Math.round(a + (b - a) * 0.6)); }));
  const stills = await renderStills(st, 'PipRest', props as unknown as Record<string, unknown>, keyFrames, 'scene', { scale: opts.scale ?? 0.5, outDir: out });
  const video = opts.stillsOnly ? undefined : await renderVideo(st, 'PipRest', props as unknown as Record<string, unknown>, narration.frames, 'pip-three-minute-rest-v3', { outDir: out, audio: 'normalise', crf: 17 });
  const metadata = video ? probe(video) : null, loud = video ? loudnessChecked(video) : null;
  if (video) contactSheet(video, path.join(out, 'contact-sheet-2s.jpg'), 2);
  const checks = [
    check('duration.band', narration.frames >= 15 * FPS && narration.frames <= 35 * FPS, `${(narration.frames / FPS).toFixed(2)}s`),
    check('narration.coverage', narration.voices.every((v, i) => (v.seconds + 0.3) * FPS <= narration.beats[i]!.frames), 'Measured narration fits its beat.'),
    check('storyboard.setups', new Set(REST_BEATS.flatMap((b) => REST_STORYBOARD[b]!.map((s) => `${s.kind}:${s.shot?.shot ?? 'x'}`))).size >= 4, 'At least four distinct camera setups.'),
    check('delivery.video', Boolean(metadata && metadata.width === 1080 && metadata.height === 1920 && metadata.codec === 'h264' && metadata.audio), video ? `${metadata?.width}x${metadata?.height} ${metadata?.codec}` : 'stills only'),
    check('audio.loudness', Boolean(loud && Math.abs(loud.lufs + 14) <= 1 && loud.peak <= -1.5), loud ? `${loud.lufs} LUFS, ${loud.peak} dBTP` : 'pending'),
  ];
  if (video) { checks.push(...await qaFilmCaptions(st, video, cueChecks(narration.captions))); checks.push(...motionChecks(video)); }
  const voices = narrationEvidence(st, narration.voiceImport, 'audio/episode.wav');
  const sources = REST_PRODUCTION_SOURCES.map((file) => ({ id: file, sha256: sha(readFileSync(path.join(REPO_ROOT, 'packages/marketing', file))), licence: 'first-party original source; Inter/Lilita One SIL OFL fonts', provenance: 'Original Pip episode authored in Halyard: shared KitchenSet, Pip rig, new props and foley.' }));
  const script = REST_SCRIPT.map((l) => ({ id: l.id, text: l.text }));
  const record: StudioRecord = {
    schema: 1, id: st.id, brand, format: 'original-character-comedy', summary: 'Pip versus the three-minute rest: temptation, a wrestled knife hand and a sourced steak-safety takeaway.', made_at: new Date().toISOString(),
    outputs: { video, slides: stills },
    posts: video ? { tiktok: { platform: 'tiktok', kind: 'video', media: [video], text: 'Pip vs. the three-minute rest. USDA: cook beef steak to 145°F (measured with a food thermometer), then rest it at least 3 minutes. Original kitchen comedy. Synthetic narration. #AIvoiceover', ai_voice: true } } : {},
    sources: [{ id: 'usdaFsis', name: 'USDA FSIS, Safe Minimum Internal Temperature Chart', url: REST_SOURCE, quote: 'Beef steaks, roasts, chops: 145°F (63°C) as measured with a food thermometer, with a rest time of at least 3 minutes before carving or consuming.' }],
    claims: ['Raw beef steaks should reach 145°F and then rest at least 3 minutes (USDA FSIS).', 'During the rest the temperature holds or rises, continuing to destroy pathogens (FSIS 2011 announcement); the rest is part of the cooking.'],
    assets: [...studioFontAssets(st), ...sources, ...foley.assets, ...voices.assets], qa: { passed: checks.every((c) => c.passed), checks }, cost_usd: 0, final: finalBlock(video, narration, narration.frames),
    disclosures: {
      productionPlan: planProduction({ channel: 'short_video', media: 'video', sourced: true }), ...voices.disclosures,
      productionReview: 'PENDING: no independent concept/storyboard/final-media review is attached. Producer self-critique only; an independent reviewer attaches review via attach-review.',
      imagery: 'Original Pip rig, props and kitchen set; no footage, stock, copied artwork or product UI.', commercial: 'No product logo, feature claim or CTA.',
      syntheticMedia: 'Synthetic narration (Kokoro, af_heart voice). Animated illustration. Not a real kitchen.',
      uncertainty: 'USDA wording was confirmed through FSIS pages surfaced by search; direct fetch of the chart returned 403 to the automated client. Re-open the chart in a browser before publication.',
      factMap: script.map((l) => ({ beat: l.id, kind: ['rule', 'ding', 'takeaway'].includes(l.id) ? 'sourced_fact' : 'original_fiction', sourceIds: ['rule', 'ding', 'takeaway'].includes(l.id) ? ['usdaFsis'] : [] })),
      editorial: { scope: 'original_education', hasProductPromotion: false, hasBrandMarks: false, scriptManifestSha256: narration.voiceImport?.manifestSha256 ?? '', script, visibleCopy: [...REST_VISIBLE_COPY, ...script.map((l) => l.text)] },
      review: 'Producer cannot hear audio. Human normal-speed viewing, listening and independent rubric review remain open.',
    },
  };
  writeJson(path.join(out, 'record.json'), record); writeJson(path.join(st.dir, 'record.json'), record);
  writeJson(path.join(out, 'render-receipt.json'), { sourceHead: execFileSync('git', ['-C', REPO_ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), propsSha256: sha(Buffer.from(JSON.stringify(props))), frames: narration.frames, keyFrames, foleyCues, narrationManifestSha256: narration.voiceImport?.manifestSha256, files: [...stills, ...(video ? [video] : [])].map((file) => ({ file, sha256: sha(readFileSync(file)) })), fullPlaybackApproval: false });
  return record;
}
