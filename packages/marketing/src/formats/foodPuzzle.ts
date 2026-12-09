import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { requireFormatOwner, type BrandId } from '../brandKit.js';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { PUZZLE_VISIBLE_COPY, type FoodPuzzleProps } from '../../video/FoodPuzzle.js';
import { attachWordTimings, cueChecks, finalBlock, lastCaptionEndSeconds, narrationEvidence, prepareLocalNarration } from '../localNarration.js';
import { renderFoley, mixTimeline, type FoleyCue } from '../foley.js';
import { REPO_ROOT } from '../runContext.js';
import { studioFontAssets } from '../studioFonts.js';
import { check, contactSheet, FPS, loudnessChecked, openStudio, probe, qaFilmCaptions, renderStills, renderVideo, writeJson, type StudioRecord } from '../studio.js';
import { motionChecks } from '../motionQa.js';
import { planProduction } from '@halyard/core';

export const BERRY_SOURCES = [
  { id: 'ucanrStrawberry', name: 'UC Agriculture and Natural Resources, strawberry biology', url: 'https://ucanr.edu/node/116390', quote: 'The true botanical fruits are the achenes, the small hardened "seeds", distributed on the outside of the ripened receptacle, the fleshy part we eat.' },
  { id: 'leewardBotany', name: 'Leeward Community College (University of Hawaii system), Botany in Hawaii, Flowers, fruits and seeds: Fruits (LibreTexts)', url: 'https://bio.libretexts.org/Bookshelves/Botany/Botany_in_Hawaii_(Daniela_Dutra_Elliott_and_Paula_Mejia_Velasquez)/05%3A_Flowers_fruits_and_seeds/5.03%3A_Fruits', quote: 'If we follow the botanical definition, then lilikoi (passion fruit), tomato and bananas are berries. ... Squashes, watermelons, and cucumbers are all examples of pepos ... modified berries with a hard rim (exocarp).' },
  { id: 'scienceNotesBerry', name: 'Science Notes, Is a Strawberry a Berry?', url: 'https://sciencenotes.org/is-a-strawberry-a-berry-why-the-answer-is-surprisingly-no/', quote: 'A berry is a simple fleshy fruit that develops from a single ovary of one flower; banana, tomato and grape are true berries; watermelon belongs to a special type of berry called a pepo; the strawberry flesh develops primarily from the receptacle.' },
] as const;
export const BERRY_SCRIPT = [
  { id: 'hook', text: 'Botanically, three of these are berries. One is not.', minSeconds: 3.4 },
  { id: 'clue1', text: "Clue one. The flesh you eat grows from the flower's ovary.", minSeconds: 4.6 },
  { id: 'clue2', text: "Clue two. A berry's seeds sit inside.", minSeconds: 3.8 },
  { id: 'pause', text: 'Lock in your guess.', minSeconds: 5.4 },
  { id: 'reveal', text: 'The strawberry.', minSeconds: 3.2 },
  { id: 'explain', text: 'Its seeds are outside. Each speck is a tiny fruit.', minSeconds: 4.6 },
  { id: 'close', text: 'Botanically, banana, tomato and watermelon are berries.', minSeconds: 5.0 },
] as const;
const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
export const PUZZLE_PRODUCTION_SOURCES = ['video/FoodPuzzle.tsx', 'video/trivia/kinetic.tsx', 'video/trivia/FruitArt.tsx', 'video/KineticCaptions.tsx', 'video/props/KitchenProps.tsx', 'src/formats/foodPuzzle.ts', 'src/foley.ts', 'src/localNarration.ts', 'src/studio.ts', 'video/kit.tsx', 'video/premium/motion.ts'] as const;

export function puzzleFoley(beats: ReadonlyArray<{ id: string; from: number; frames: number }>): FoleyCue[] {
  const at = (id: string, frame: number) => (beats.find((b) => b.id === id)!.from + frame) / FPS;
  const bf = (id: string) => beats.find((b) => b.id === id)!.frames;
  const start = Math.max(40, bf('pause') - 110);
  const cues: FoleyCue[] = [];
  [0, 4, 8, 12].forEach((f) => cues.push({ kind: 'pop', at: at('hook', f), gain: 0.3 }));
  cues.push({ kind: 'plink', at: at('hook', 56), gain: 0.2 });
  cues.push({ kind: 'whoosh', at: at('clue1', 0), gain: 0.25 }, { kind: 'pop', at: at('clue1', 26), gain: 0.35 }, { kind: 'riser', at: at('clue1', 46), gain: 0.14, seconds: 0.7 }, { kind: 'plink', at: at('clue1', 66), gain: 0.28 });
  cues.push({ kind: 'whoosh', at: at('clue2', 0), gain: 0.25 }); [8, 13, 18, 23].forEach((f) => cues.push({ kind: 'pop', at: at('clue2', f), gain: 0.3 })); cues.push({ kind: 'plink', at: at('clue2', 44), gain: 0.28 });
  cues.push({ kind: 'riser', at: at('pause', start), gain: 0.1, seconds: 3 }); [0, 30, 60].forEach((f, i) => cues.push({ kind: i % 2 ? 'tock' : 'tick', at: at('pause', start + f), gain: 0.55 })); cues.push({ kind: 'ding', at: at('pause', start + 92), gain: 0.4 });
  cues.push({ kind: 'swell', at: at('reveal', 0), gain: 0.14, seconds: 1.6 }, { kind: 'stamp', at: at('reveal', 14), gain: 0.6 }, { kind: 'plink', at: at('reveal', 22), gain: 0.22 }, { kind: 'plink', at: at('reveal', 30), gain: 0.2 });
  cues.push({ kind: 'pop', at: at('explain', 12), gain: 0.35 }, { kind: 'pop', at: at('explain', 66), gain: 0.35 });
  [26, 40, 54].forEach((f, i) => cues.push({ kind: 'plink', at: at('close', f), gain: 0.28 + i * 0.03 })); cues.push({ kind: 'stamp', at: at('close', 72), gain: 0.35 }, { kind: 'plink', at: at('close', 90), gain: 0.2 });
  return cues;
}

export async function makeFoodPuzzle(opts: { brand: BrandId; outDir: string; date?: string; stillsOnly?: boolean; scale?: number; narrationManifest?: string }): Promise<StudioRecord> {
  const brand = requireFormatOwner('foodpuzzle', 'recipefix', opts.brand);
  const out = path.resolve(opts.outDir);
  if (existsSync(path.join(out, 'record.json'))) throw new Error('Preserve the existing film; choose a new output directory.');
  mkdirSync(out, { recursive: true });
  const st = openStudio('original', 'berry-puzzle', opts.date, path.join(out, '_work'), { brand, brandMark: false });
  const narration = await prepareLocalNarration(st, BERRY_SCRIPT, { minSeconds: 20, maxSeconds: 40 }, { narrationManifest: opts.narrationManifest, captions: { maxWords: 5, commaBreak: true } });
  const alignment = JSON.parse(readFileSync(path.join(st.dir, 'caption-alignment.json'), 'utf8')) as { aligned: Array<{ word: string; start: number; end: number }> };
  const captions = attachWordTimings(narration.captions, alignment.aligned);
  const foleyCues = puzzleFoley(narration.beats);
  const foley = renderFoley(path.join(st.pub, 'audio', 'foley'), foleyCues);
  const inputs = [...narration.voices.map((voice, i) => ({ file: voice.file, at: narration.beats[i]!.from / FPS + 0.3, gain: 1 })), ...foley.inputs];
  mixTimeline({ inputs, seconds: narration.frames / FPS, out: path.join(st.pub, 'audio', 'episode.wav'), lastWordEnd: lastCaptionEndSeconds(narration) });
  const props: FoodPuzzleProps = { beats: narration.beats, frames: narration.frames, audio: 'audio/episode.wav', captions };
  writeJson(path.join(st.dir, 'render-props.json'), props);
  writeFileSync(path.join(out, 'narration-script.txt'), BERRY_SCRIPT.map((l) => l.text).join('\n'));
  const keyFrames = narration.beats.map((b) => b.from + Math.min(b.frames - 1, b.id === 'pause' ? Math.round(b.frames * 0.7) : Math.round(b.frames * 0.7)));
  const stills = await renderStills(st, 'FoodPuzzle', props as unknown as Record<string, unknown>, keyFrames, 'scene', { scale: opts.scale ?? 0.5, outDir: out });
  const video = opts.stillsOnly ? undefined : await renderVideo(st, 'FoodPuzzle', props as unknown as Record<string, unknown>, narration.frames, 'which-isnt-a-berry-v3', { outDir: out, audio: 'normalise', crf: 17 });
  const metadata = video ? probe(video) : null, loud = video ? loudnessChecked(video) : null;
  if (video) contactSheet(video, path.join(out, 'contact-sheet-2s.jpg'), 2);
  const checks = [
    check('duration.band', narration.frames >= 15 * FPS && narration.frames <= 40 * FPS, `${(narration.frames / FPS).toFixed(2)}s`),
    check('narration.coverage', narration.voices.every((v, i) => (v.seconds + 0.3) * FPS <= narration.beats[i]!.frames), 'Measured narration fits its beat.'),
    check('puzzle.pause', narration.beats.find((b) => b.id === 'pause')!.frames >= 4.5 * FPS, 'A clear pause beat of at least 4.5 s precedes the reveal.'),
    check('delivery.video', Boolean(metadata && metadata.width === 1080 && metadata.height === 1920 && metadata.codec === 'h264' && metadata.audio), video ? `${metadata?.width}x${metadata?.height} ${metadata?.codec}` : 'stills only'),
    check('audio.loudness', Boolean(loud && Math.abs(loud.lufs + 14) <= 1 && loud.peak <= -1.5), loud ? `${loud.lufs} LUFS, ${loud.peak} dBTP` : 'pending'),
  ];
  if (video) { checks.push(...await qaFilmCaptions(st, video, cueChecks(narration.captions))); checks.push(...motionChecks(video)); }
  const voices = narrationEvidence(st, narration.voiceImport, 'audio/episode.wav');
  const sources = PUZZLE_PRODUCTION_SOURCES.map((file) => ({ id: file, sha256: sha(readFileSync(path.join(REPO_ROOT, 'packages/marketing', file))), licence: 'first-party original source; Inter/Lilita One SIL OFL fonts', provenance: 'Original editorial motion graphics and vector fruit art authored in Halyard.' }));
  const script = BERRY_SCRIPT.map((l) => ({ id: l.id, text: l.text }));
  const record: StudioRecord = {
    schema: 1, id: st.id, brand, format: 'food-puzzle', summary: 'Food puzzle: which of four fruits is not a botanical berry? Fair clues, a countdown pause, an earned reveal and a one-line explanation.', made_at: new Date().toISOString(),
    outputs: { video, slides: stills },
    posts: video ? { tiktok: { platform: 'tiktok', kind: 'video', media: [video], text: 'Which of these four is NOT a berry? Banana, tomato, watermelon, strawberry. Two clues, a three-second guess, then the answer. Botanical clue: a berry\'s flesh grows from the flower\'s ovary. Synthetic narration. #AIvoiceover #foodtrivia', ai_voice: true } } : {},
    sources: [...BERRY_SOURCES], claims: ['In botany a berry is a simple fleshy fruit that develops from a single ovary of one flower.', 'Banana and tomato are botanical berries; watermelon is a berry of the special type called a pepo (Leeward Community College, Science Notes).', 'The strawberry is not a botanical berry: its flesh is mostly the flower receptacle and the "seeds" on its surface are separate dry fruits (achenes).'],
    assets: [...studioFontAssets(st), ...sources, ...foley.assets, ...voices.assets], qa: { passed: checks.every((c) => c.passed), checks }, cost_usd: 0, final: finalBlock(video, narration, narration.frames),
    disclosures: {
      productionPlan: planProduction({ channel: 'short_video', media: 'video', sourced: true }), ...voices.disclosures,
      productionReview: 'PENDING: no independent review attached. Producer self-critique only.',
      imagery: 'Original vector illustration and kinetic type; no photographs, footage, stock or product UI.', commercial: 'No product logo, feature claim or CTA.',
      syntheticMedia: 'Synthetic narration (Kokoro, af_heart voice). Illustrated fruit, not photographs.',
      uncertainty: 'Berry classification depends on the botanical definition used. Science Notes states seed number alone does not decide fruit type; some sources add a multi-seed requirement. A ScienceABC page claims only blueberries are true berries, which contradicts the standard definition and was not used. The three cited pages were read through an automated fetch (the Leeward Community College page on 2026-12-08: it supports banana and tomato as berries and watermelon as a pepo, a modified berry, but does not itself state the single-ovary clause, which still rests on Science Notes and the UC ANR strawberry page); Britannica and USDA pages returned HTTP 403 and were not used as citations. Re-verify against a botany reference before publication.',
      factMap: script.map((l) => ({ beat: l.id, kind: ['clue1', 'clue2', 'explain', 'close'].includes(l.id) ? 'sourced_fact' : 'game_framing', sourceIds: ['clue1', 'clue2', 'explain', 'close'].includes(l.id) ? ['scienceNotesBerry', 'ucanrStrawberry', 'leewardBotany'] : [] })),
      editorial: { scope: 'original_education', hasProductPromotion: false, hasBrandMarks: false, scriptManifestSha256: narration.voiceImport?.manifestSha256 ?? '', script, visibleCopy: [...PUZZLE_VISIBLE_COPY, ...script.map((l) => l.text)] },
      review: 'Producer cannot hear audio. Human normal-speed viewing, listening and independent rubric review remain open.',
    },
  };
  writeJson(path.join(out, 'record.json'), record); writeJson(path.join(st.dir, 'record.json'), record);
  writeJson(path.join(out, 'render-receipt.json'), { sourceHead: execFileSync('git', ['-C', REPO_ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), propsSha256: sha(Buffer.from(JSON.stringify(props))), frames: narration.frames, keyFrames, foleyCues, narrationManifestSha256: narration.voiceImport?.manifestSha256, files: [...stills, ...(video ? [video] : [])].map((file) => ({ file, sha256: sha(readFileSync(file)) })), fullPlaybackApproval: false });
  return record;
}
