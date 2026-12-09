import { studioFontAssets } from '../studioFonts.js';
/** Sourced nonpromotional culinary investigation; original schematic art with credited actual research imagery. */
import { execFileSync } from 'node:child_process';
import { requireFormatOwner, type BrandId } from '../brandKit.js';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { CHEESE_SCENES, CHEESE_VISIBLE_COPY, type CheeseMysteryProps } from '../../video/CheeseMystery.js';
import { cueChecks, prepareLocalNarration, narrationEvidence } from '../localNarration.js';
import { REPO_ROOT } from '../runContext.js';
import { socialCreativeReview } from './creativeReferences.js';
import { check, FPS, loudnessChecked, openStudio, probe, qaFilmCaptions, renderStills, renderVideo, writeJson, type StudioRecord } from '../studio.js';

import { CHEESE_SOURCES } from './culinarySources.js';
export { CHEESE_SOURCES } from './culinarySources.js';
export const CHEESE_SCRIPT = [
  { id: 'mystery-1', text: 'How do holes start inside cheese?', minSeconds: 3.2, sourceIds: ['study2026'] },
  { id: 'mystery-2', text: 'Microfiltered milk can complicate them.', minSeconds: 3.3, sourceIds: ['study2015'] },
  { id: 'gas-1', text: 'Propionic acid bacteria produce gas.', minSeconds: 3.3, sourceIds: ['study2026'] },
  { id: 'gas-2', text: 'During ripening, they release carbon dioxide.', minSeconds: 3.8, sourceIds: ['study2026'] },
  { id: 'gas-3', text: 'Gas is only part of the story.', minSeconds: 3, sourceIds: ['conference2016'] },
  { id: 'lab-1', text: 'In 2015, Agroscope tested Emmental.', minSeconds: 3.5, sourceIds: ['study2015'] },
  { id: 'lab-2', text: 'The milk was microfiltered.', minSeconds: 2.6, sourceIds: ['study2015'] },
  { id: 'lab-3', text: 'The extra ingredient? Tiny hay particles.', minSeconds: 3.7, sourceIds: ['study2015'] },
  { id: 'dose-1', text: 'Trace amounts changed eye formation.', minSeconds: 3.2, sourceIds: ['study2015'] },
  { id: 'dose-2', text: 'They could provide starting points.', minSeconds: 3.2, sourceIds: ['study2015', 'study2026'] },
  { id: 'scan-1', text: 'Imaging let researchers look inside.', minSeconds: 3.6, sourceIds: ['conference2016', 'study2026'] },
  { id: 'scan-2', text: 'They tracked eyes as the cheese ripened.', minSeconds: 3, sourceIds: ['study2026'] },
  { id: 'nucleus-1', text: 'A microscopic cavity can trap air.', minSeconds: 3.2, sourceIds: ['study2026'] },
  { id: 'nucleus-2', text: 'Dissolved gas can collect around it.', minSeconds: 3.2, sourceIds: ['study2026'] },
  { id: 'nucleus-3', text: 'A tiny start becomes a visible eye.', minSeconds: 3.2, sourceIds: ['study2026'] },
  { id: 'test-1', text: 'A 2026 study tested capillaries.', minSeconds: 3.5, sourceIds: ['study2026'] },
  { id: 'test-2', text: 'Hollow fibres supported that explanation.', minSeconds: 3.5, sourceIds: ['study2026'] },
  { id: 'filter-1', text: 'Filtration can remove starting points.', minSeconds: 3.2, sourceIds: ['study2015', 'conference2016'] },
  { id: 'filter-2', text: 'That can change the pattern of holes.', minSeconds: 3.2, sourceIds: ['study2015'] },
  { id: 'reveal-1', text: 'Fewer starting points can mean fewer holes.', minSeconds: 3.3, sourceIds: ['study2015','study2026'] },
  { id: 'reveal-2', text: 'The missing piece? A place for a bubble to begin.', minSeconds: 4.1, sourceIds: ['study2015', 'study2026'] },
] as const;

export function validateCheeseScript(lines: readonly { id: string; sourceIds: readonly string[] }[] = CHEESE_SCRIPT) {
  for (const line of lines) {
    if (!(CHEESE_SCENES as readonly string[]).includes(line.id.split('-')[0]!) || !line.sourceIds.length || line.sourceIds.some((id) => !(id in CHEESE_SOURCES))) throw new Error(`Unsourced or unknown cheese-story beat: ${line.id}`);
  }
}
const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

export async function makeCheeseMystery(opts: { brand: BrandId; outDir: string; date?: string; stillsOnly?: boolean; narrationManifest?: string }): Promise<StudioRecord> {
  const brand = requireFormatOwner('cheesemystery', 'recipefix', opts.brand);
  validateCheeseScript();
  const out = path.resolve(opts.outDir);
  if (existsSync(path.join(out, 'record.json'))) throw new Error('Preserve the existing story; use a new output directory.');
  mkdirSync(out, { recursive: true });
  const st = openStudio('original', 'cheese-hole-mystery', opts.date, path.join(out, '_work'), { brand });
  const narration = await prepareLocalNarration(st, CHEESE_SCRIPT, { minSeconds: 65, maxSeconds: 90 }, { narrationManifest: opts.narrationManifest });
  const researchRoot = path.join(REPO_ROOT, 'packages/marketing/assets/research/agroscope-2026-eye-nuclei');
  const research = JSON.parse(readFileSync(path.join(researchRoot, 'manifest.json'), 'utf8')) as { panels: { file: string; sha256: string }[]; attribution: string; source: string; licence: string };
  const researchPanels = research.panels.map((panel) => {
    const bytes = readFileSync(path.join(researchRoot, panel.file));
    if (sha(bytes) !== panel.sha256) throw new Error(`Research figure hash mismatch: ${panel.file}`);
    const dest = `research/${panel.file}`;
    mkdirSync(path.join(st.pub, 'research'), { recursive: true });
    copyFileSync(path.join(researchRoot, panel.file), path.join(st.pub, dest));
    return dest;
  });
  const props: CheeseMysteryProps = { beats: narration.beats, captions: narration.captions, frames: narration.frames, audio: narration.audio, researchPanels };
  writeJson(path.join(st.dir, 'render-props.json'), props);
  writeFileSync(path.join(out, 'narration-script.txt'), CHEESE_SCRIPT.map((line) => line.text).join('\n'));
  const keyFrames = CHEESE_SCENES.map((scene) => { const group = narration.beats.filter((beat) => beat.id.startsWith(`${scene}-`)); const last = group.at(-1)!; return group[0]!.from + Math.floor((last.from + last.frames - group[0]!.from) * 0.67); });
  const stills = await renderStills(st, 'CheeseMystery', props as unknown as Record<string, unknown>, keyFrames, 'scene', { scale: 0.5, outDir: out });
  const tiles = await Promise.all(stills.map(async (file, i) => ({ input: await sharp(file).resize(270, 480).toBuffer(), left: (i % 3) * 270, top: Math.floor(i / 3) * 480 })));
  await sharp({ create: { width: 810, height: 1440, channels: 3, background: '#111C2A' } }).composite(tiles).jpeg({ quality: 92 }).toFile(path.join(out, 'contact.jpg'));
  const video = opts.stillsOnly ? undefined : await renderVideo(st, 'CheeseMystery', props as unknown as Record<string, unknown>, narration.frames, 'cheese-hole-mystery', { outDir: out, audio: 'normalise', crf: 17 });
  const metadata = video ? probe(video) : null, loud = video ? loudnessChecked(video) : null;
  const checks = [check('duration.band', narration.frames >= 65 * FPS && narration.frames <= 90 * FPS, `${narration.frames / FPS} seconds`), check('narration.fit', narration.voices.every((voice, i) => (voice.seconds + 0.3) * FPS <= narration.beats[i]!.frames), 'Measured phrase captions and speech fit their scenes.'), check('delivery.video', Boolean(metadata && metadata.width === 1080 && metadata.height === 1920 && metadata.fps === '30/1' && metadata.audio), video ? 'Actual 1080x1920/30fps video and audio.' : 'Still checkpoint only.'), check('audio.loudness', Boolean(loud && Math.abs(loud.lufs + 14) <= 1 && loud.peak <= -1.5), loud ? `${loud.lufs} LUFS, ${loud.peak} dBTP` : 'Audio qualification pending.')];
  if (video) checks.push(...await qaFilmCaptions(st, video, cueChecks(narration.captions)));
  const assets = ['video/CheeseMystery.tsx', 'src/formats/cheese.ts', 'src/localNarration.ts', 'src/makeShort.ts', 'src/formats/creativeReferences.ts', 'video/SocialCaptions.tsx'].map((file) => ({ id: file, provenance: 'Original deterministic SVG/React laboratory illustration and narration preparation.', licence: 'first-party original source; existing Inter SIL OFL font', sha256: sha(readFileSync(path.join(REPO_ROOT, 'packages/marketing', file))) }));
  assets.push(...research.panels.map((panel) => ({ id: `research/${panel.file}`, provenance: `${research.attribution}; ${research.source}; discrete original Figure 2a panel, original labels/arrows/ROI retained, cropped and WebP encoded; no interpolated experimental data.`, licence: research.licence, sha256: panel.sha256 })));
  const voiceEvidence = narrationEvidence(st, narration.voiceImport, 'audio/narration.wav');
  const record: StudioRecord = { schema: 1, id: st.id, brand, format: 'original-culinary-investigation', summary: 'The cheese-hole mystery: gas, microscopic starting points and the Agroscope experiments.', made_at: new Date().toISOString(), outputs: { video, slides: stills }, posts: video ? { tiktok: { platform: 'tiktok', kind: 'video', media: [video], text: 'The cheese-hole mystery: gas, microscopic starting points and ripening. Illustrated explanation with credited actual Agroscope X-rays. X-ray images: Dominik Guggisberg, Walter Bisig & Marie-Therese Fröhlich-Wyder (2026), Figure2a, cropped; CC BY4.0 https://creativecommons.org/licenses/by/4.0/. Synthetic narration. #AIvoiceover Sources: https://doi.org/10.1016/j.idairyj.2015.03.001 and https://doi.org/10.1016/j.idairyj.2026.106573', ai_voice: true } } : {}, sources: Object.entries(CHEESE_SOURCES).map(([id,source])=>({id,...source})), claims: [], assets: [...studioFontAssets(st),...assets, ...voiceEvidence.assets], qa: { passed: checks.every((result) => result.passed), checks }, cost_usd: 0, disclosures: { ...voiceEvidence.disclosures, creativeReview: socialCreativeReview('cheese'),editorial:{scope:'original_education',hasProductPromotion:false,hasBrandMarks:false,scriptManifestSha256:narration.voiceImport?.manifestSha256??'',script:CHEESE_SCRIPT.map(l=>({id:l.id,text:l.text})),visibleCopy:[...CHEESE_VISIBLE_COPY,...CHEESE_SCRIPT.map(l=>l.text)]},refinement:'Actual Scrub paid-reference question/reaction/payoff samples informed mystery→evidence→earned reveal, not a claim of organic performance. Distinct milk bench, macro particle/air cavity, actual discrete X-rays and missing-starting-point reveal replace repeated central plate geometry. MinuteEarth remains archival; no unheard audio inference.', captions: 'Automatic local Whisper timing aligned to the exact script; interpolation and word sync require listening review.', imagery: 'Original schematic illustration except the opening-question and scan scenes: actual Figure 2a X-rays from Guggisberg, Bisig & Fröhlich-Wyder (2026), CC BY 4.0, cropped into discrete weeks 2–7 panels. Experimental PEEK tubes, not edible ingredients. Arrows/ROI preserved; red circle marks cracks. No interpolated experimental frames. Full attribution, DOI and modification record in assets/manifest.', scope: 'Swiss-type experimental cheese; not a claim about every cheese or a food-making recommendation. Capillary mechanism described as most likely, with other factors retained.', factMap: CHEESE_SCRIPT.map((line) => ({ beat: line.id, sourceIds: line.sourceIds })), commercial: 'No product name, logo, product claim or CTA in the film.', review: 'Unapproved; full playback, factual/creative review and owner publication authorization remain required.' } };
  writeJson(path.join(out, 'record.json'), record); writeJson(path.join(st.dir, 'record.json'), record);
  writeJson(path.join(out, 'render-receipt.json'), { sourceHead: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), assets: record.assets, narrationManifestSha256: narration.voiceImport?.manifestSha256, frames: narration.frames, keyFrames, propsSha256: sha(Buffer.from(JSON.stringify(props))), playbackApproval: 'outstanding', files: [...stills, ...(video ? [video] : [])].map((file) => ({ file, sha256: sha(readFileSync(file)) })) });
  return record;
}
