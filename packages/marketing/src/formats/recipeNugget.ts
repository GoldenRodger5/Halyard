/** A five-slide useful product nugget, using the existing verified carousel renderer. */
import { createHash } from 'node:crypto';
import { requireFormatOwner, type BrandId } from '../brandKit.js';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { carouselShapeProblems, renderCarousel, type CarouselCopy, type SlideAssets } from './carousel.js';
import { INGREDIENT_PROOF_SHA256, validateProductIntroSources } from './productIntro.js';
import { qaStill } from '../qa/image.js';
import { REPO_ROOT } from '../runContext.js';
import { check, writeJson, type StudioRecord } from '../studio.js';

const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
const ORIGINAL = 'Heat the oven to 425°F (220°C) with a rack in the upper third. Set a wire rack over a rimmed baking sheet so the breaded chicken stays crisp underneath.';
const REWRITTEN = 'Heat the oven to 425°F (220°C) with a rack in the upper third, and set a wire rack over a 13×18-inch rimmed baking sheet, using a second rack and sheet if needed to hold six cutlets without crowding.';
const PROOF = { recorded: { method: REWRITTEN, reason: 'Six cutlets need more rack space.', ingredient: '½ cup all-purpose flour. ¾ cup gluten-free all-purpose flour blend. Flour changed; amount scaled for six.' } };
export const RECIPE_NUGGET: CarouselCopy = {
  slides: [
    { role: 'cover', kicker: 'A small kitchen fix', headline: 'Six servings need room.', photo_label: 'Recipe example photo · not an adapted result' },
    { role: 'method', kicker: '01 · Equipment', headline: 'More flour is only half the story.', as_written_label: 'The original method', as_written: 'Set a wire rack over a rimmed baking sheet', as_written_struck: false, rewrite_label: 'The rewrite adds', rewrite: 'using a second rack and sheet if needed', why: 'Six cutlets need more rack space.', source: 'recorded.method,recorded.reason' },
    { role: 'proof', kicker: '02 · Read the real step', headline: 'Make room for the full batch.', recap: ['Six cutlets', 'A second rack, if needed', 'Without crowding'] },
    { role: 'proof', kicker: '03 · Ingredient and amount', headline: 'Check both changes.', recap: ['Different ingredient', 'Scaled quantity', 'Read before cooking'] },
    { role: 'proof', kicker: 'Before you cook', headline: 'Ingredients. Method. Space.', recap: ['Check ingredient amounts', 'Read the rewritten method', 'Check equipment and space'] },
  ],
  caption: 'More servings? Check the workspace as well as the ingredient amounts. This recorded RecipeFix parmesan example changes the flour and adds a second rack and sheet if needed for six cutlets. Recipe-example photograph; product proof combines an older native recording and an isolated web demo.',
  hashtags: ['#RecipeFix', '#RecipeScaling', '#GlutenFreeCooking'],
};

export function validateRecipeNugget() {
  return carouselShapeProblems(RECIPE_NUGGET, ['cover', 'method', 'proof', 'proof', 'proof'], PROOF, []);
}

export async function makeRecipeNugget(opts: { brand: BrandId; capturesManifest: string; ingredientCapture: string; outDir: string }): Promise<StudioRecord> {
  const brand = requireFormatOwner('recipenugget', 'recipefix', opts.brand);
  const problems = validateRecipeNugget();
  if (problems.length) throw new Error(problems.join('\n'));
  const out = path.resolve(opts.outDir);
  if (existsSync(out)) throw new Error('Preserve prior nugget; choose a new output directory.');
  const manifestFile = path.resolve(opts.capturesManifest), manifestBytes = readFileSync(manifestFile);
  const source = JSON.parse(manifestBytes.toString()); validateProductIntroSources(source);
  const verified = new Map<number, Buffer>();
  const assets: StudioRecord['assets'] = [];
  for (const capture of source.captures) {
    if (path.basename(capture.file) !== capture.file) throw new Error('Capture must stay inside its evidence directory.');
    const file = path.join(path.dirname(manifestFile), capture.file), bytes = readFileSync(file);
    if (sha(bytes) !== capture.sha256) throw new Error(`Source capture changed: ${capture.file}`);
    verified.set(capture.id, bytes); assets.push({ id: file, sha256: sha(bytes), licence: 'first-party recorded interface fixture', provenance: source.sourceQualification ?? source.kind });
  }
  const nativeFile = path.resolve(opts.ingredientCapture), native = readFileSync(nativeFile);
  if (sha(native) !== INGREDIENT_PROOF_SHA256) throw new Error('Native ingredient proof is not the pinned reviewed example.');
  const photoFile = path.join(REPO_ROOT, 'packages/marketing/assets/photos/crispy-chicken-parmesan-4x3-1200.webp');
  const photo = readFileSync(photoFile);
  assets.push({ id: nativeFile, sha256: sha(native), licence: 'first-party product-interface recording', provenance: 'Older native build140, same parmesan recipe; mixed-platform evidence, not a continuous session.' }, { id: photoFile, sha256: sha(photo), licence: 'Unsplash License, existing rights-cleared catalog asset', provenance: 'Unsplash1632778149955-e80f8ceca2e8; assets/photos/PROVENANCE.md; complete4:3recipe example, not adapted result.' });
  const crop = async (bytes: Buffer, region: { left: number; top: number; width: number; height: number }) => {
    const result = await sharp(bytes).extract(region).resize({ width: 936 }).png().toBuffer();
    const meta = await sharp(result).metadata();
    return { uri: `data:image/png;base64,${result.toString('base64')}`, width: meta.width!, height: meta.height! };
  };
  const ingredient = await crop(native, { left: 30, top: 1900, width: 1140, height: 200 });
  const original = await crop(verified.get(4)!, { left: 210, top: 245, width: 960, height: 370 });
  const rewritten = await crop(verified.get(3)!, { left: 40, top: 480, width: 1130, height: 660 });
  const photoJpeg = await sharp(photo).jpeg({ quality: 94 }).toBuffer();
  const layout: SlideAssets = { coverPhoto: `data:image/jpeg;base64,${photoJpeg.toString('base64')}`, coverMode: 'complete', shots: { 1: [rewritten], 2: [rewritten], 3: [ingredient], 4: [ingredient, original] } };
  const slides = await renderCarousel(RECIPE_NUGGET, layout, 'Recorded example · RecipeFix');
  mkdirSync(out, { recursive: true }); writeFileSync(path.join(out, 'source-captures.json'), manifestBytes);
  const checks = [check('source.hashes', true, 'Actual capture/photo bytes verified before lossless crops.'), check('copy.contract', true, 'Existing carousel shape, copy limits and source support checks pass.')];
  const files: string[] = [];
  for (const slide of slides) {
    const file = path.join(out, `slide-${slide.index}.png`); writeFileSync(file, slide.png); files.push(file);
    const proofText = slide.index === 3 ? [REWRITTEN] : slide.index === 4 ? [{ text: '½ cup all-purpose flour', min: 0.8 }, '¾ cup gluten-free all-purpose flour blend'] : slide.index === 5 ? [{ text: '½ cup all-purpose flour', min: 0.8 }, '¾ cup gluten-free all-purpose flour blend', ORIGINAL] : [];
    const qa = await qaStill({ png: slide.png, intended: [...slide.intended, ...proofText], safeBox: slide.safeBox, canvas: { width: 1080, height: 1350 }, minWordHeight: 22, label: `nugget-${slide.index}` });
    checks.push(...qa.checks.map((entry) => ({ ...entry, id: `slide-${slide.index}:${entry.id}` })));
  }
  for (const file of ['src/formats/recipeNugget.ts', 'src/formats/carousel.ts']) assets.push({ id: file, sha256: sha(readFileSync(path.join(REPO_ROOT, 'packages/marketing', file))), licence: 'first-party original composition; existing bundled Inter/Instrument Serif SIL OFL fonts', provenance: 'Existing Satori carousel pipeline and source-grounded nugget copy.' });
  const record: StudioRecord = { schema: 1, id: 'recipefix-nugget-room-for-six', brand, format: 'educational-carousel-nugget', summary: 'A useful kitchen nugget: scaling portions also changes the workspace.', made_at: new Date().toISOString(), outputs: { slides: files }, posts: { instagram: { platform: 'instagram', kind: 'carousel', media: files, text: `${RECIPE_NUGGET.caption}\n\n${RECIPE_NUGGET.hashtags.join(' ')}` } }, sources: [{ name: 'Exact product-owned capture manifest', url: manifestFile, quote: source.limitations.join(' ') }, { name: 'Existing RecipeFix photograph rights', url: path.join(REPO_ROOT, 'packages/marketing/assets/photos/PROVENANCE.md'), quote: 'Existing Unsplash-licensed catalog photograph; illustrates the named dish, not a tested or photographed adaptation.' }], claims: ['core.rewrites_steps'], assets, qa: { passed: checks.every((entry) => entry.passed), checks }, cost_usd: 0, disclosures: { takeaway: 'When you scale portions, check the method and equipment too.', photo: 'Complete catalog recipe-example photograph, not a photographed adaptation or tested cooking result.', evidence: `${source.sourceQualification ?? source.kind} Ingredient proof is older native140; no current native or hosted-authentication claim.`, review: 'Owner approval required; factual/creative acceptance remains open.' } };
  writeJson(path.join(out, 'record.json'), record); writeJson(path.join(out, 'copy.json'), RECIPE_NUGGET);
  writeJson(path.join(out, 'render-receipt.json'), { sourceHead: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), sourceManifestSha256: sha(manifestBytes), assets, files: files.map((file) => ({ file, sha256: sha(readFileSync(file)) })), approved: 0 });
  return record;
}
