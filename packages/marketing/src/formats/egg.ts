import { readProductionReview } from '../productionReviewIntake.js';
import { planProduction } from '@halyard/core';
import { requireFormatOwner, type BrandId } from '../brandKit.js';
import { EGG_DIRECTION } from '../../video/sets/pipDirection.js';
import { EGG_VISIBLE_COPY } from '../../video/EggComedy.js';
import { studioFontAssets } from '../studioFonts.js';
/** Original character comedy on the existing Remotion/FFmpeg production path. */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { EGG_BEATS, type EggBeatTiming, type EggComedyProps } from '../../video/EggComedy.js';
import { cueChecks, prepareSocialCaptions, prepareNarrationVoices, narrationEvidence } from '../localNarration.js';
import { REPO_ROOT } from '../runContext.js';
import { socialCreativeReview } from './creativeReferences.js';
import { check, FPS, loudnessChecked, openStudio, probe, qaFilmCaptions, renderStills, renderVideo, writeJson, type StudioRecord } from '../studio.js';

import { EGG_SOURCE } from './culinarySources.js';
export { EGG_SOURCE } from './culinarySources.js';
export const EGG_SCRIPT = [
  { id: 'notice', text: 'The recipe said half an egg.', minSeconds: 3.2 },
  { id: 'panic', text: 'Pip had questions. Top half? Bottom half?', minSeconds: 4.1 },
  { id: 'dodge', text: 'Absolutely no shell surgery.', minSeconds: 3 },
  { id: 'idea', text: "Here's the trick: beat one whole egg.", minSeconds: 4 },
  { id: 'mix', text: 'Mix the yolk and white together.', minSeconds: 3.4 },
  { id: 'divide', text: 'Then weigh the mixture and use half.', minSeconds: 4.2 },
  { id: 'relief', text: 'Half an egg. One whole sigh of relief.', minSeconds: 4.2 },
] as const;

export function eggTimeline(voiceDurations: number[]): { beats: EggBeatTiming[]; frames: number } {
  if (voiceDurations.length !== EGG_SCRIPT.length || voiceDurations.some((value) => !Number.isFinite(value) || value <= 0)) throw new Error('Each egg-comedy beat requires a measured positive narration duration.');
  let cursor = 0;
  const beats = EGG_SCRIPT.map((line, i) => {
    if (line.id !== EGG_BEATS[i]) throw new Error('Egg script and animation beat order disagree.');
    const frames = Math.ceil(Math.max(line.minSeconds, voiceDurations[i]! + 0.85) * FPS);
    const beat = { id: line.id, from: cursor, frames, caption: line.text };
    cursor += frames; return beat;
  });
  if (cursor < FPS * 20 || cursor > FPS * 40) throw new Error('Egg comedy must remain in its 20–40-second narrative band.');
  return { beats, frames: cursor };
}

const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

export const EGG_PRODUCTION_SOURCES = ["video/EggComedy.tsx", "video/characters/EggCharacter.tsx", "video/sets/KitchenSet.tsx", "video/sets/pipDirection.ts", "src/formats/egg.ts", "src/localNarration.ts", "src/makeShort.ts", "src/formats/creativeReferences.ts", "video/SocialCaptions.tsx", "src/studio.ts", "src/productionReviewIntake.ts", "video/kit.tsx", "video/premium/motion.ts"] as const;

export async function makeEggComedy(opts: { brand: BrandId; outDir: string; date?: string; stillsOnly?: boolean; scale?: number; narrationManifest?: string; reviewManifest?: string }): Promise<StudioRecord> {
  const brand = requireFormatOwner('eggcomedy', 'recipefix', opts.brand);
  const productionReview = opts.stillsOnly && !opts.reviewManifest ? undefined : readProductionReview(opts.reviewManifest, { episode: 'half-an-egg', script: EGG_SCRIPT, direction: EGG_DIRECTION, sourceFiles: EGG_PRODUCTION_SOURCES });
  const out = path.resolve(opts.outDir);
  if (existsSync(path.join(out, 'record.json'))) throw new Error('Preserve the existing episode; choose a new output directory for a revision.');
  if (!Number.isFinite(opts.scale ?? 0.5) || (opts.scale ?? 0.5) <= 0 || (opts.scale ?? 0.5) > 1) throw new Error('Still scale must be greater than 0 and at most 1.');
  mkdirSync(out, { recursive: true });
  const st = openStudio('original', 'half-an-egg', opts.date, path.join(out, '_work'), { brand, brandMark: false });
  const audioDir = path.join(st.pub, 'audio'); mkdirSync(audioDir, { recursive: true });
  const { voices, voiceImport } = prepareNarrationVoices(st, EGG_SCRIPT, { narrationManifest: opts.narrationManifest });
  const timeline = eggTimeline(voices.map((voice) => voice.seconds));
  // Original generated foley: a low paper-thump, a whisk idea-ding and relief-pop.
  const effects = [
    { beat: 'notice', delay: 0.9, expression: 'sin(2*PI*100*t)*exp(-22*t)' },
    { beat: 'idea', delay: 0.35, expression: '(sin(2*PI*880*t)+0.4*sin(2*PI*1320*t))*exp(-12*t)' },
    { beat: 'relief', delay: 0.35, expression: 'sin(2*PI*(550-350*t)*t)*exp(-18*t)' },
  ];
  const effectFiles = effects.map((effect, i) => {
    const file = path.join(audioDir, `foley-${i}.wav`);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `aevalsrc=${effect.expression}:s=48000:d=0.35`, '-af', 'volume=0.12', file]);
    return { file, at: timeline.beats.find((beat) => beat.id === effect.beat)!.from / FPS + effect.delay };
  });
  const inputs = [...voices.map((voice, i) => ({ file: voice.file, at: timeline.beats[i]!.from / FPS + 0.3 })), ...effectFiles];
  const filters = inputs.map((input, i) => `[${i}:a]adelay=${Math.round(input.at * 1000)}|${Math.round(input.at * 1000)}[a${i}]`);
  filters.push(`${inputs.map((_, i) => `[a${i}]`).join('')}amix=inputs=${inputs.length}:normalize=0,apad=whole_dur=${timeline.frames / FPS},atrim=0:${timeline.frames / FPS}[m]`);
  const audio = path.join(audioDir, 'episode.wav');
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs.flatMap((input) => ['-i', input.file]), '-filter_complex', filters.join(';'), '-map', '[m]', '-ar', '48000', '-ac', '2', audio]);
  const captions = await prepareSocialCaptions(st, timeline.beats, audio);
  const footageRoot = path.join(REPO_ROOT, 'packages/marketing/assets/footage');
  const footage = JSON.parse(readFileSync(path.join(footageRoot, 'pexels-5379899.json'), 'utf8')) as { file: string; sha256: string; source: string; attribution: string; licence: string };
  const footageBytes = readFileSync(path.join(footageRoot, footage.file));
  if (sha(footageBytes) !== footage.sha256) throw new Error('Whisking footage hash mismatch.');
  mkdirSync(path.join(st.pub, 'footage'), { recursive: true });
  copyFileSync(path.join(footageRoot, footage.file), path.join(st.pub, 'footage', footage.file));
  const props: EggComedyProps = { direction: EGG_DIRECTION, ...timeline, captions, audio: 'audio/episode.wav', whiskFootage: `footage/${footage.file}` };
  writeJson(path.join(st.dir, 'render-props.json'), props);
  writeFileSync(path.join(out, 'narration-script.txt'), EGG_SCRIPT.map((line) => line.text).join('\n'));
  const keyFrames = timeline.beats.flatMap((beat) => (beat.id === 'dodge' ? [12, 36, 65] : [Math.floor(beat.frames * 0.65)]).map((offset) => beat.from + Math.min(beat.frames - 1, offset)));
  const stills = await renderStills(st, 'EggComedy', props as unknown as Record<string, unknown>, keyFrames, 'scene', { scale: opts.scale ?? 0.5, outDir: out });
  const tiles = await Promise.all(stills.map(async (file, i) => ({ input: await sharp(file).resize(270, 480).toBuffer(), left: (i % 3) * 270, top: Math.floor(i / 3) * 480 })));
  await sharp({ create: { width: 810, height: Math.ceil(stills.length / 3) * 480, channels: 3, background: '#294C48' } }).composite(tiles).jpeg({ quality: 92 }).toFile(path.join(out, 'contact.jpg'));
  const video = opts.stillsOnly ? undefined : await renderVideo(st, 'EggComedy', props as unknown as Record<string, unknown>, timeline.frames, 'half-an-egg', { outDir: out, audio: 'normalise', crf: 17 });
  const technical = video ? probe(video) : null;
  const loudness = video ? loudnessChecked(video) : null;
  const checks = [
    check('duration.band', timeline.frames >= 20 * FPS && timeline.frames <= 40 * FPS, `${timeline.frames / FPS} seconds`),
    check('narration.coverage', voices.every((voice, i) => (voice.seconds + 0.3) * FPS <= timeline.beats[i]!.frames), 'Measured narration fits its corresponding caption/animation beat without overlap.'),
    check('delivery.video', Boolean(technical && technical.width === 1080 && technical.height === 1920 && technical.codec === 'h264' && technical.fps === '30/1' && technical.audio && Math.abs(technical.seconds - timeline.frames / FPS) < 0.2), video ? `${technical?.width}x${technical?.height}, ${technical?.codec}` : 'Still checkpoint only; video QA outstanding.'),
    check('audio.loudness', Boolean(loudness && Math.abs(loudness.lufs + 14) <= 1 && loudness.peak <= -1.5), loudness ? `${loudness.lufs} LUFS, ${loudness.peak} dBTP` : 'No video audio qualification.'),
  ];
  if (video) checks.push(...await qaFilmCaptions(st, video, cueChecks(captions)));
  const sourceFiles = EGG_PRODUCTION_SOURCES.map((file) => ({ id: file, provenance: 'Original SVG/React illustration and deterministic animation authored in Halyard.', licence: 'first-party original source', sha256: sha(readFileSync(path.join(REPO_ROOT, 'packages/marketing', file))) }));
  const voiceEvidence = narrationEvidence(st, voiceImport, 'audio/episode.wav');
  const record: StudioRecord = {
    schema: 1, id: st.id, brand, format: 'original-character-comedy', summary: 'Pip encounters half an egg: a physical kitchen comedy with a practical answer.', made_at: new Date().toISOString(),
    outputs: { video, slides: stills },
    posts: video ? { tiktok: { platform: 'tiktok', kind: 'video', media: [video], text: 'Half an egg. Zero shell surgery. Whisk the whole egg, weigh the mixture, and use half by weight. Original illustration and labelled stock mixing example. Synthetic narration. #AIvoiceover', ai_voice: true } } : {},
    sources: [{ name: 'King Arthur Baking — reducing a recipe, accounting for eggs', url: EGG_SOURCE, quote: 'Whisk the whole egg and divide the mixed egg by weight; no fixed egg-weight assumption.' }],
    claims: [], assets: [...studioFontAssets(st), ...voiceEvidence.assets, ...sourceFiles, { id: footage.file, provenance: `${footage.attribution}; ${footage.source}; 2.5-second muted stock technique example, not a measured single-egg demonstration.`, licence: footage.licence, sha256: footage.sha256 }], qa: { passed: checks.every((result) => result.passed), checks }, cost_usd: 0,
    disclosures: { productionReview, productionPlan: planProduction({channel:'short_video',media:'video',sourced:true}), ...voiceEvidence.disclosures, creativeReview: socialCreativeReview('egg'), editorial:{scope:'original_education',hasProductPromotion:false,hasBrandMarks:false,scriptManifestSha256:voiceImport?.manifestSha256??'',script:EGG_SCRIPT.map(l=>({id:l.id,text:l.text})),visibleCopy:[...EGG_VISIBLE_COPY,...EGG_SCRIPT.map(l=>l.text)]}, factMap:EGG_SCRIPT.map(l=>({beat:l.id,kind:['idea','mix','divide'].includes(l.id)?'practical_fact':'original_fiction',sourceIds:['idea','mix','divide'].includes(l.id)?['halfEgg']:[]})), refinement:'Chikn seek-samples: prop causes the reaction, eye-lead before body motion, functional work shot and physical callback. New Pip side-eye, listening, determined/recoil/relief acting; existing character and footage retained. Reference audio and refreshed normal-rate playback were not established.', captions: 'Automatic local Whisper timing aligned to the exact script; interpolation and word sync require listening review.', art: 'Original code-drawn characters/props plus one labelled 2.5-second real stock whisking cutaway by KATRIN BOLOVTSOVA/Pexels. The stock quantity is not claimed to be one egg; no endorsement. Exact source, trim, encoding and hashes in asset manifest.', fonts: 'Inter and Lilita One, existing SIL Open Font License assets; no new downloads.', foley: 'Original FFmpeg lavfi synthesized cues, no third-party recordings.', product_promotion: 'No RecipeFix name, logo, product claim or CTA appears in the film.', review: 'Unapproved. Technical checks do not establish creative quality, factual approval, audio performance or publication authorization.' },
  };
  writeJson(path.join(out, 'record.json'), record);
  writeJson(path.join(st.dir, 'record.json'), record);
  writeJson(path.join(out, 'render-receipt.json'), { sourceHead: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), sourceFiles, assets: record.assets, narrationManifestSha256: voiceImport?.manifestSha256, propsSha256: sha(Buffer.from(JSON.stringify(props))), frames: timeline.frames, keyFrames, playbackApproval: 'outstanding', files: [...stills, ...(video ? [video] : [])].map((file) => ({ file, sha256: sha(readFileSync(file)) })) });
  return record;
}
