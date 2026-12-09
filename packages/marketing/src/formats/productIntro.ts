import { studioFontAssets } from '../studioFonts.js';
import { execFileSync } from 'node:child_process';
import { requireFormatOwner, type BrandId } from '../brandKit.js';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import type { ProductIntroProps } from '../../video/ProductIntro.js';
import { cueChecks, prepareLocalNarration, narrationEvidence } from '../localNarration.js';
import { REPO_ROOT } from '../runContext.js';
import { socialCreativeReview } from './creativeReferences.js';
import { check, FPS, loudnessChecked, openStudio, probe, qaFilmCaptions, qaFrame, renderStills, renderVideo, writeJson, RECIPEFIX_REPO, type StudioRecord } from '../studio.js';

export const PRODUCT_INTRO_SCRIPT = [
  {id:'hook',text:'Six cutlets. One crowded tray.',minSeconds:3.1},
  {id:'source',text:'Four servings become six. The method changes, too.',minSeconds:4.2},
  {id:'method',text:'A second rack and sheet, if needed.',minSeconds:4.0},
  {id:'payoff',text:'Your recipe. Made to fit.',minSeconds:4.0},
] as const;
const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
// Pinned after actual frame review: the build-140 same-recipe ingredient proof.
export const INGREDIENT_PROOF_SHA256 = '3155fa46925fe9f532ebb0f8de8bc9d3532b8f99ded1083d00229b54011ea6e5';
interface CaptureManifest { native: boolean; kind: string; recipe: string; sourceHead: string; sourceQualification?: string; limitations: string[]; captures: Array<{ id: number; file: string; sha256: string }> }

export function validateProductIntroSources(source: CaptureManifest) {
  if (source.native !== false || source.recipe !== 'Crispy Gluten-Free Chicken Parmesan' || !source.sourceHead || !Array.isArray(source.limitations) || ![3,4].every((id) => source.captures.some((capture) => capture.id === id && /^[a-f0-9]{64}$/.test(capture.sha256)))) throw new Error('This short requires the product-owned same-recipe web method captures and their limitations.');
}

export function readIngredientQuotation() {
  const quoteFile = path.join(REPO_ROOT, 'packages/marketing/assets/evidence/parmesan-ingredient-quote.json');
  const quoteBytes = readFileSync(quoteFile), quote = JSON.parse(quoteBytes.toString('utf8')) as { original: string; adapted: string; rawOriginal: string; rawAdapted: string; nativeCaptureSha256: string; sourceCommit: string; sourceFile: string; sourceFileSha256: string };
  const actualData = execFileSync('git', ['-C', RECIPEFIX_REPO, 'show', `${quote.sourceCommit}:${quote.sourceFile}`]);
  if (sha(actualData) !== quote.sourceFileSha256 || quote.nativeCaptureSha256 !== INGREDIENT_PROOF_SHA256 || !actualData.toString('utf8').includes(JSON.stringify(quote.rawOriginal)) || !actualData.toString('utf8').includes(JSON.stringify(quote.rawAdapted)) || quote.rawOriginal !== quote.original || quote.rawAdapted.replace(/^¾ /, '3/4 ') !== quote.adapted) throw new Error('Ingredient quote does not match its pinned actual recorded data/capture.');
  return { quote, quoteFile, quoteBytes };
}

export async function makeProductIntro(opts: { brand: BrandId; capturesManifest: string; ingredientCapture: string; outDir: string; date?: string; stillsOnly?: boolean; narrationManifest?: string }): Promise<StudioRecord> {
  const brand = requireFormatOwner('productintro', 'recipefix', opts.brand);
  const out = path.resolve(opts.outDir);
  if (existsSync(path.join(out, 'record.json'))) throw new Error('Preserve previous introduction; choose a new output directory.');
  const manifestFile = path.resolve(opts.capturesManifest), manifestBytes = readFileSync(manifestFile);
  const source = JSON.parse(manifestBytes.toString()) as CaptureManifest; validateProductIntroSources(source);
  const root = path.dirname(manifestFile);
  const sourceAssets = [];
  const verifiedImages = new Map<number, Buffer>();
  for (const capture of source.captures) {
    if (path.basename(capture.file) !== capture.file) throw new Error('Capture filename must stay inside its evidence directory.');
    const file = path.join(root, capture.file), bytes = readFileSync(file);
    if (sha(bytes) !== capture.sha256) throw new Error(`Product capture changed: ${capture.file}`);
    verifiedImages.set(capture.id, bytes);
    sourceAssets.push({ id: file, provenance: `${source.kind}; HEAD ${source.sourceHead}; ${source.sourceQualification ?? "HEAD alone does not prove clean source; preserve supplied limitations"}; capture ${capture.id}`, licence: 'first-party web-interface fixture; original source limitations preserved', sha256: capture.sha256 });
  }
  mkdirSync(out, { recursive: true });
  const st = openStudio('product', 'short-introduction', opts.date, path.join(out, '_work'), { brand });
  const proofDir = path.join(st.pub, 'proof'); mkdirSync(proofDir, { recursive: true });
  const nativeFile = path.resolve(opts.ingredientCapture), nativeBytes = readFileSync(nativeFile);
  if (sha(nativeBytes) !== INGREDIENT_PROOF_SHA256) throw new Error('Ingredient capture is not the reviewed same-recipe build-140 proof.');
  const { quote, quoteFile, quoteBytes } = readIngredientQuotation();
  sourceAssets.push({ id: quoteFile, provenance: `Editorial quotation, not UI; exact recorded data ${quote.sourceCommit}:${quote.sourceFile}, SHA256${quote.sourceFileSha256}; original native capture remains HOLD.`, licence: 'first-party recorded product example', sha256: sha(quoteBytes) });
  const nativeMeta = await sharp(nativeBytes).metadata();
  if (nativeMeta.width !== 1206 || nativeMeta.height !== 2622) throw new Error('Expected the verified build-140 parmesan fixture capture at 1206x2622.');
  await sharp(nativeBytes).extract({ left: 30, top: 1660, width: 1140, height: 690 }).png().toFile(path.join(proofDir, 'ingredients.png'));
  const original = source.captures.find((capture) => capture.id === 4)!;
  const rewritten = source.captures.find((capture) => capture.id === 3)!;
  await sharp(verifiedImages.get(original.id)!).extract({ left: 80, top: 220, width: 1120, height: 1040 }).png().toFile(path.join(proofDir, 'original-method.png'));
  await sharp(verifiedImages.get(rewritten.id)!).extract({ left: 40, top: 858, width: 1130, height: 292 }).png().toFile(path.join(proofDir, 'rewritten-method.png'));
  sourceAssets.push({ id: nativeFile, provenance: 'Real build-140 native fixture, same named recorded parmesan adaptation; ingredient change cropped losslessly. Mixed-platform evidence, not one continuous session.', licence: 'first-party product-interface fixture capture; no dish photo included', sha256: sha(nativeBytes) });
  const narration = await prepareLocalNarration(st, PRODUCT_INTRO_SCRIPT, { minSeconds: 15, maxSeconds: 25 }, { narrationManifest: opts.narrationManifest, captions: { maxWords: 8, commaBreak: false } });
  const photoFile = path.join(REPO_ROOT, 'packages/marketing/assets/photos/crispy-chicken-parmesan-4x3-1200.webp');
  const photoBytes = readFileSync(photoFile);
  writeFileSync(path.join(proofDir, 'recipe-example.webp'), photoBytes);
  sourceAssets.push({ id: photoFile, provenance: 'Existing RecipeFix catalog example photo; Unsplash1632778149955-e80f8ceca2e8, packages/marketing/assets/photos/PROVENANCE.md. Complete4:3source, not a photographed adaptation or tested result.', licence: 'Unsplash License, existing rights-cleared asset; no new download', sha256: sha(photoBytes) });
  const props: ProductIntroProps = { beats: narration.beats, captions: narration.captions, frames: narration.frames, audio: narration.audio, foodPhoto: 'proof/recipe-example.webp', ingredient: 'proof/ingredients.png', ingredientQuote: { original: quote.original, adapted: quote.adapted }, originalMethod: 'proof/original-method.png', rewrittenMethod: 'proof/rewritten-method.png' };
  writeJson(path.join(st.dir, 'render-props.json'), props); writeFileSync(path.join(out, 'source-captures.json'), manifestBytes);
  writeFileSync(path.join(out, 'narration-script.txt'), PRODUCT_INTRO_SCRIPT.map((line) => line.text).join('\n'));
  const keyFrames = [3, ...narration.beats.map((beat) => beat.from + Math.floor(beat.frames * 0.72))];
  const stills = await renderStills(st, 'ProductIntro', props as unknown as Record<string, unknown>, keyFrames, 'proof', { scale: 0.5, outDir: out });
  const tiles = await Promise.all(stills.map(async (file, i) => ({ input: await sharp(file).resize(270, 480).toBuffer(), left: (i % 3) * 270, top: Math.floor(i / 3) * 480 })));
  await sharp({ create: { width: 810, height: 960, channels: 3, background: '#F7F3EA' } }).composite(tiles).jpeg({ quality: 92 }).toFile(path.join(out, 'contact.jpg'));
  const video = opts.stillsOnly ? undefined : await renderVideo(st, 'ProductIntro', props as unknown as Record<string, unknown>, narration.frames, 'product-introduction', { outDir: out, audio: 'normalise', crf: 17 });
  const metadata = video ? probe(video) : null, loud = video ? loudnessChecked(video) : null;
  const checks = [check('duration.band', narration.frames >= 15 * FPS && narration.frames <= 25 * FPS, `${narration.frames / FPS} seconds`), check('evidence.hashes', true, 'Actual source bytes verified before lossless proof crops.'), check('narration.fit', narration.voices.every((voice, i) => (voice.seconds + 0.3) * FPS <= narration.beats[i]!.frames), 'Each caption follows its measured narration phrase.'), check('delivery.video', Boolean(metadata && metadata.width === 1080 && metadata.height === 1920 && metadata.fps === '30/1' && metadata.audio), video ? 'Actual 1080x1920/30fps video and audio.' : 'Still checkpoint only.'), check('audio.loudness', Boolean(loud && Math.abs(loud.lufs + 14) <= 1 && loud.peak <= -1.5), loud ? `${loud.lufs} LUFS, ${loud.peak} dBTP` : 'Audio QA pending.')];
  if (video) checks.push(...await qaFilmCaptions(st, video, cueChecks(narration.captions)));
  if (video) {
    const proofReadbacks = [
      {id:'source',text:['The method changes, too.']},
      {id:'method',text:['second rack and sheet if needed to hold six cutlets without crowding.']},
      {id:'payoff',text:['recipefix.app']},
    ];
    for (const proof of proofReadbacks) {
      const beat = narration.beats.find((entry) => entry.id === proof.id)!;
      checks.push(...await qaFrame(st, video, (beat.from + Math.floor(beat.frames * 0.93)) / FPS, `proof-${proof.id}`, proof.text, undefined, { x0: 120, y0: 270, x1: 900, y1: 1560 }));
    }
  }
  const codeAssets = ['video/ProductIntro.tsx', 'src/formats/productIntro.ts', 'src/localNarration.ts', 'src/makeShort.ts', 'src/formats/creativeReferences.ts', 'video/SocialCaptions.tsx'].map((file) => ({ id: file, provenance: 'Original cooking illustration/composition and local narration source.', licence: 'first-party original source; existing Inter/Instrument Serif SIL OFL fonts', sha256: sha(readFileSync(path.join(REPO_ROOT, 'packages/marketing', file))) }));
  const voiceEvidence = narrationEvidence(st, narration.voiceImport, 'audio/narration.wav');
  const record: StudioRecord = { schema: 1, id: st.id, brand, format: 'short-product-introduction', summary: 'Recorded Parmesan transformation: four to six, make room, one genuine step excerpt, appetizing source-photo payoff.', made_at: new Date().toISOString(), outputs: { video, slides: stills }, posts: video ? { tiktok: { platform: 'tiktok', kind: 'video', media: [video], text: 'Four servings become six. The method makes room, too. Recorded RecipeFix Parmesan example: one genuine rewritten step. Cooking illustrations and original recipe photo; not a photographed adaptation. #AIvoiceover', ai_voice: true } } : {}, sources: [{ name: 'Product-owned same-recipe capture manifest', url: manifestFile, quote: source.limitations.join(' ') }, { name: 'Actual recorded build-140 ingredient change', url: nativeFile, quote: 'Same named parmesan adaptation; original and gluten-free flour line shown in actual interface.' }], claims: ['core.rewrites_steps'], assets: [...studioFontAssets(st),...sourceAssets, ...codeAssets, ...voiceEvidence.assets], qa: { passed: checks.every((result) => result.passed), checks }, cost_usd: 0, disclosures: { ...voiceEvidence.disclosures, creativeReview: socialCreativeReview('intro'),refinement:'Actual Giselle food samples show the appetizing finished tray immediately and ingredient action later. This cut promises food/tray space, transforms four to six, then shows ONE genuine readable method excerpt; no long original-method or ingredient reading beat. Source photo remains original recipe example, not a photographed adaptation; reference audio not heard.', captions: 'Automatic local Whisper timing aligned to the exact script; interpolation and word sync require listening review.', imagery: 'Complete foreground catalog dish photograph plus a soft derived photo backdrop, labelled recipe example photo, never a photographed adaptation or tested result. Cutlets/racks are original explanatory illustration. Method UI is losslessly cropped from genuine fixtures; the ingredient quotation and original native screenshot are retained only as source receipts and are not shown in this cut. Original native capture is preserved separately with its contrast/safe-margin HOLD.', sourceScope: source, sourceIdentity: `${source.sourceQualification ?? 'Web HEAD alone does not establish clean source; preserve product-owned dirty-tree limitations.'} Ingredient quotation is bound to the recorded data and older native build140 capture; the original screenshot remains HOLD and is not shown in this public-cut candidate. Not native-current/Dynamic-Type or complete release qualification.`, ingredientSourceHold: 'Original native screenshot remains4.31:1/safe-left HOLD; the separate ingredient quotation remains a source receipt, not a public beat in this cut. No original source pixels changed.', review: 'Unapproved. Product truth, playback/creative/rights review and exact owner approval remain required.' } };
  writeJson(path.join(out, 'record.json'), record); writeJson(path.join(st.dir, 'record.json'), record);
  writeJson(path.join(out, 'render-receipt.json'), { sourceHead: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), sourceManifestSha256: sha(manifestBytes), codeAssets, sourceAssets, voiceAssets: voiceEvidence.assets, narrationManifestSha256: narration.voiceImport?.manifestSha256, frames: narration.frames, keyFrames, propsSha256: sha(Buffer.from(JSON.stringify(props))), playbackApproval: 'outstanding', files: [...stills, ...(video ? [video] : [])].map((file) => ({ file, sha256: sha(readFileSync(file)) })) });
  return record;
}
