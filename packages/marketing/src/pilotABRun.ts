/* eslint-disable no-console -- local-only pilot script run by hand: stdout is its interface */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { A_CAPS, A_FRAMES, A_SECONDS } from '../video/premium/onionScript.js';
import { B_CAPS, B_FRAMES, B_SECONDS } from '../video/premium/shadowScript.js';
import { OC_CAPS, OC_FRAMES, OC_SECONDS } from '../video/premium/onionCutScript.js';
import { SF_CAPS, SF_FRAMES, SF_SECONDS } from '../video/premium/shadowFairScript.js';
import { lastCaptionEnd } from '../video/premium/pilotText.js';
import { REVEAL_AT } from '../video/premium/onionCutScript.js';
import { renderFoley, mixTimeline, type FoleyCue } from './foley.js';
import { normaliseWav } from './pourBeatSound.js';
import { REPO_ROOT } from './runContext.js';
import { contactSheet, loudnessChecked, openStudio, probe, renderStills, renderVideo } from './studio.js';

/** Premium pilot, pieces A and B. Usage: tsx pilotABRun.ts <onion|shadow> <stills a,b,c | render> [--root DIR]
 * Everything is local. No provider call. Temp work lives under <root>/_work-ab and the studio dir is removed after a render.
 */
const ROOT = '/Volumes/T9/Halyard-media/claude-20261208-premium-pilot';
const SCRATCH = '/private/tmp/claude-501/s/415827211594/scratchpad/pilotfix-ab';
const sha = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex');
const git = () => execFileSync('git', ['-C', REPO_ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();

const cue = (kind: FoleyCue['kind'], at: number, gain: number, seconds?: number): FoleyCue => ({ kind, at, gain, seconds });
const ONION_CUES: FoleyCue[] = [
  cue('room', 0, 0.3, A_SECONDS),
  cue('swell', 0.0, 0.16, 3.2), ...[1.0, 1.9, 2.7, 3.6, 5.1, 6.0].map((t, i) => cue('tick', t, 0.1 + 0.02 * (i % 2))), cue('whoosh', 4.4, 0.14, 0.8), cue('whoosh', 7.2, 0.2),
  cue('plink', 8.15, 0.2), cue('tick', 9.0, 0.12), cue('tock', 9.9, 0.2), cue('plink', 10.65, 0.2), cue('tick', 12.2, 0.1), cue('tick', 13.9, 0.1), cue('tick', 15.6, 0.1), cue('whoosh', 17.0, 0.1, 0.9), cue('tick', 17.2, 0.14), cue('whoosh', 19.2, 0.2),
  cue('clack', 19.6, 0.22), cue('plink', 19.95, 0.14), cue('tock', 20.45, 0.18), cue('squeak', 21.5, 0.12), cue('slosh', 23.4, 0.22, 1.1), cue('thump', 24.1, 0.34), cue('thump', 25.3, 0.34), cue('thump', 26.5, 0.4), cue('thump', 27.7, 0.42), cue('whoosh', 28.9, 0.2),
  cue('clack', 29.35, 0.24), cue('whoosh', 30.0, 0.1, 0.8), cue('thump', 33.35, 0.3), cue('riser', 33.3, 0.28, 1.2), cue('ding', 34.5, 0.34), cue('plink', 34.62, 0.22), cue('whoosh', 38.8, 0.2),
  cue('clack', 39.25, 0.22), cue('riser', 40.2, 0.2, 1.0), ...Array.from({ length: 22 }, (_, i) => cue(i % 2 ? 'tock' : 'tick', 41.3 + i * 0.17, 0.1 + 0.008 * (22 - i))), cue('thump', 45.1, 0.4), cue('plink', 45.3, 0.16), cue('whoosh', 47.3, 0.1, 0.7), cue('whoosh', 49.2, 0.2),
  cue('stamp', 50.8, 0.34), cue('slosh', 51.7, 0.16, 1.0), cue('plink', 53.25, 0.18), cue('plink', 54.45, 0.2), cue('tock', 57.6, 0.24), cue('whoosh', 59.4, 0.2),
  cue('swell', 60.2, 0.3, 3.6), cue('plink', 62.7, 0.14), cue('plink', 63.0, 0.1),
];
const SHADOW_CUES: FoleyCue[] = [
  cue('room', 0, 0.26, B_SECONDS),
  cue('whoosh', 0.3, 0.16, 1.0), cue('tick', 2.4, 0.08), cue('tick', 4.8, 0.08), cue('whoosh', 5.9, 0.28, 1.3), cue('ding', 7.0, 0.3), cue('plink', 7.15, 0.18), cue('clack', 7.05, 0.16),
  cue('whoosh', 9.3, 0.3, 0.9), ...[10.15, 10.4, 10.65, 10.85].map((t) => cue('tick', t, 0.12)), cue('whoosh', 11.0, 0.2, 0.9), cue('whoosh', 11.9, 0.14, 1.2), cue('whoosh', 16.3, 0.28, 1.3), cue('ding', 17.4, 0.3), cue('plink', 17.55, 0.18), cue('clack', 17.45, 0.16),
  cue('whoosh', 19.3, 0.3, 0.9), ...[20.15, 20.35, 20.55, 20.8].map((t) => cue('tick', t, 0.1)), cue('whoosh', 21.0, 0.2, 0.9), cue('whoosh', 22.0, 0.12, 1.2), cue('whoosh', 26.1, 0.3, 1.4), cue('swell', 26.2, 0.34, 2.4), cue('ding', 27.45, 0.34), cue('plink', 27.6, 0.2), cue('clack', 27.5, 0.18),
  cue('plink', 29.5, 0.14), cue('plink', 30.1, 0.1),
];

const ONION2_CUES: FoleyCue[] = [
  cue('room', 0, 0.3, OC_SECONDS), cue('swell', 0.0, 0.16, 3.2), ...[0.8, 1.6, 2.4].map((t) => cue('plink', t, 0.12)),
  cue('whoosh', 3.2, 0.18), cue('plink', 3.4, 0.16), cue('plink', 3.9, 0.16), cue('plink', 4.4, 0.16), cue('tick', 5.4, 0.1), cue('tick', 6.4, 0.1),
  cue('whoosh', 7.2, 0.2), cue('riser', 6.9, 0.2, 1.0), cue('ding', REVEAL_AT, 0.36), cue('clack', REVEAL_AT, 0.2), cue('plink', REVEAL_AT + 0.3, 0.18), cue('tick', 10.2, 0.1),
  cue('whoosh', 12.4, 0.2), cue('clack', 12.7, 0.2), ...Array.from({ length: 16 }, (_, i) => cue(i % 2 ? 'tock' : 'tick', 13.8 + i * 0.175, 0.1 + 0.006 * i)), cue('thump', 16.65, 0.4), cue('ding', 16.7, 0.3),
  cue('whoosh', 19.4, 0.2), cue('slosh', 19.7, 0.1, 1.0), cue('plink', 21.4, 0.18),
  cue('whoosh', 23.2, 0.2), cue('plink', 23.4, 0.16), cue('plink', 23.6, 0.16), cue('plink', 23.8, 0.16), cue('clack', 24.6, 0.24), cue('riser', 25.0, 0.2, 1.3), cue('ding', 26.4, 0.26), cue('thump', 27.2, 0.46), cue('stamp', 27.25, 0.3), cue('plink', 27.8, 0.16),
  cue('whoosh', 31.0, 0.18), cue('stamp', 31.5, 0.2), cue('plink', 31.8, 0.14), cue('swell', 32.6, 0.22, 2.4),
];
const SHADOW2_CUES: FoleyCue[] = [
  cue('room', 0, 0.26, SF_SECONDS), cue('whoosh', 0.3, 0.14, 1.0), cue('tick', 2.4, 0.08), cue('whoosh', 5.0, 0.26, 1.3), cue('ding', 6.4, 0.3), cue('plink', 6.55, 0.16),
  cue('whoosh', 8.5, 0.24, 0.9), ...[9.6, 9.72, 9.84].map((t) => cue('plink', t, 0.14)), ...[11.8, 12.8, 13.8].map((t) => cue('tick', t, 0.18)), cue('riser', 13.0, 0.2, 1.8), cue('whoosh', 14.8, 0.28, 1.3), cue('ding', 16.4, 0.3), cue('clack', 16.4, 0.14),
  cue('whoosh', 21.0, 0.24, 0.9), ...[22.0, 22.12, 22.24].map((t) => cue('plink', t, 0.14)), ...[25.6, 26.6, 27.6].map((t) => cue('tick', t, 0.18)), cue('riser', 26.2, 0.24, 2.4), cue('whoosh', 28.6, 0.3, 1.4), cue('ding', 30.2, 0.34), cue('clack', 30.2, 0.14),
  cue('whoosh', 33.4, 0.16), cue('plink', 34.0, 0.14), cue('swell', 33.8, 0.2, 2.6),
];

interface Piece { folder?: string; suffix?: string; disclosure?: string; slug: string; comp: string; frames: number; seconds: number; cues: FoleyCue[]; lastWordEnd: number; caps: typeof A_CAPS; id: string; title: string; summary: string; scripts: string[]; palette: string }
const PIECES: Record<string, Piece> = {
  onion2: { folder: 'onion-missing-step', suffix: '-v2', slug: 'onion-missing-step', comp: 'OnionCut', frames: OC_FRAMES, seconds: OC_SECONDS, cues: ONION2_CUES, lastWordEnd: 33.8, caps: OC_CAPS, id: 'onion-missing-step', title: 'Who builds the onion’s tears? The missing step (v2)',
    summary: 'A 36 s silent re-cut of the onion film: a drawn cut onion on frame 0, the textbook chain with its missing middle, the second enzyme (LFS) named on screen before 12 s, a log gauge up to 1,544-fold, the aroma that was absent, the sulfur that moved, and taste tests still pending. Large type, synthesized foley, both papers on the end card.',
    scripts: ['video/OnionCut.tsx', 'video/premium/onionCutScript.ts', 'video/premium/pilotText.ts', 'video/premium/pilotCaption.tsx', 'src/pilotABRun.ts'], palette: 'ink navy, saffron, terracotta' },
  shadow2: { folder: 'shadow-play', suffix: '-v2', disclosure: 'Animated illustration with synthesized sound effects. No voice. The tools are drawings and the shadows are computed, not photographed.', slug: 'shadow-play', comp: 'ShadowFair', frames: SF_FRAMES, seconds: SF_SECONDS, cues: SHADOW2_CUES, lastWordEnd: 37.2, caps: SF_CAPS, id: 'shadow-play', title: 'Name the tool from its shadow (v2, harder)',
    summary: 'A 38 s visual game: three kitchen tools hang on a rail and cast distorted shadows on a lit wall. Round one is easy, rounds two and three are squashed and sheared until the outline reads as something else, with three choices and a held guess beat; the reveal eases the distortion away so the shadow collapses into the lit tool, and names the clue (slots, rows of holes). The end asks which round fooled you.',
    scripts: ['video/ShadowFair.tsx', 'video/premium/shadowFairScript.ts', 'video/premium/pilotText.ts', 'video/premium/pilotCaption.tsx', 'src/pilotABRun.ts'], palette: 'warm charcoal, amber key light, cream' },
  onion: { slug: 'onion-missing-step', comp: 'OnionMissingStep', frames: A_FRAMES, seconds: A_SECONDS, cues: ONION_CUES, lastWordEnd: 64.0, caps: A_CAPS, id: 'onion-missing-step', title: 'Who builds the tears? The missing step in the onion',
    summary: 'A 66 s silent-first food-science mystery: the textbook gave onion tears one enzyme; lachrymatory-factor synthase (LFS) turned out to build the tear factor; switching its gene off cut the activity up to 1,544-fold, and the sulfur chemistry moved elsewhere while formal taste testing was still pending. Shapes-and-light documentary, seven settings, kinetic type, synthesized foley.',
    scripts: ['video/OnionMissingStep.tsx', 'video/premium/onionScript.ts', 'video/premium/pilotText.ts', 'video/premium/pilotCaption.tsx', 'src/pilotABRun.ts'], palette: 'ink navy, saffron, terracotta' },
  shadow: { slug: 'shadow-play', comp: 'ShadowPlay', frames: B_FRAMES, seconds: B_SECONDS, cues: SHADOW_CUES, lastWordEnd: 31.3, caps: B_CAPS, id: 'shadow-play', title: 'Name the tool from its shadow',
    summary: 'A 33 s visual game: three kitchen tools (balloon whisk, slotted spoon, box grater) shown only as cast shadows under one raking amber light that sweeps; the light lifts overhead and the shadow collapses into the named tool. Macro texture clue opens rounds two and three. No timer, no counter.',
    scripts: ['video/ShadowPlay.tsx', 'video/premium/shadowScript.ts', 'video/premium/pilotText.ts', 'video/premium/pilotCaption.tsx', 'src/pilotABRun.ts'], palette: 'warm charcoal, amber key light, cream' },
};

const FONT_ASSETS = [
  { id: 'Inter-SemiBold.woff / Inter-Regular.woff', licence: 'SIL-OFL-1.1', provenance: 'packages/render/assets/fonts, staged by openStudio.' },
  { id: 'InstrumentSerif-Regular.ttf / InstrumentSerif-Italic.woff2', licence: 'SIL-OFL-1.1', provenance: 'packages/render/assets/fonts and @fontsource/instrument-serif, staged by openStudio.' },
  { id: 'brand/recipefix-mark-512.png', licence: 'first-party brand mark', provenance: 'recipe-fix LAUNCH_KIT/assets/brand/recipefix-mark-512.png at the pinned ref, staged by openStudio.' },
];

const SOURCES_A = [
  { id: 'eady2008', name: 'Eady CC, Kamoi T, Kato M, Porter NG, Davis S, Shaw M, Kamoi A, Imai S. Plant Physiology 2008;147(4):2096-2106 (RNA interference of onion lachrymatory factor synthase)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2492635',
    quote: 'This reduced lachrymatory synthase activity by up to 1,544-fold, so that when wounded the onions produced significantly reduced levels of tear-inducing lachrymatory factor.' },
  { id: 'eady2008b', name: 'Eady et al., Plant Physiology 2008 (same paper, further passages)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2492635',
    quote: 'LFS acts specifically upon 1-propenyl sulfenic acid, following the action of alliinase on 1-PRENCSO to produce LF. | In the absence of LFS, the unstable 1-propenyl sulfenic acid would undergo spontaneous self-condensation | the pungent aroma was absent in the reduced-LF plants. | Pinking analysis of the reduced-LF plants confirmed increased levels of 1-propenyl-containing thiosulfinates. | Formalized taste evaluation of the transgenic plants requires regulatory approval, and this has not yet been granted.' },
  { id: 'musah2009', name: 'Musah RA, He Q, Kubec R. Plant Physiology 2009;151(3):1294-1303', url: 'https://academic.oup.com/plphys/article/151/3/1294/6108529', quote: 'was thought to be mediated by only a single enzyme' },
  { id: 'imai2002', name: 'PubMed record: Imai S, Tsuge N, Tomotake M, Nagatome Y, Sawada H, Nagata T, Kumagai H. Plant biochemistry: an onion enzyme that makes the eyes water. Nature 2002 Oct 17;419(6908):685. doi 10.1038/419685a. House Foods Corporation. PMID 12384686', url: 'https://pubmed.ncbi.nlm.nih.gov/12384686/', quote: 'Plant biochemistry: an onion enzyme that makes the eyes water.' },
];
const CLAIMS_A: Record<string, string> = {
  'The textbook picture was that one enzyme mediated tear-factor formation': 'musah2009',
  'Alliinase acts on the precursor 1-PRENCSO and LFS then acts on 1-propenyl sulfenic acid to produce the tear factor': 'eady2008b',
  'Without LFS the unstable sulfenic acid would self-condense': 'eady2008b',
  'A House Foods team reported an onion enzyme that makes the eyes water (Nature, 2002)': 'imai2002',
  'RNA interference reduced lachrymatory synthase activity by up to 1,544-fold': 'eady2008',
  'The pungent aroma was absent in the reduced-LF plants (the authors’ initial smell assessment)': 'eady2008b',
  'The reduced-LF onions had more 1-propenyl thiosulfinate and more downstream sulfur compounds': 'eady2008b',
  'Formal taste evaluation of the plants was awaiting regulatory approval when the paper was written': 'eady2008b',
};

const POSTS: Record<string, string> = {
  onion: `[TikTok]
The textbook gave onion tears one enzyme. A second one turned out to build the tear factor. When researchers switched its gene off in 2008, the pungent aroma was absent, but the sulfur chemistry did not disappear. It moved. Source: Eady et al., Plant Physiology 2008. #foodscience #onion

[Instagram Reels]
Who builds the tears? For a while the picture had one enzyme in it. Then a second enzyme, LFS, was found, and in 2008 a team switched its gene off: activity fell up to 1,544-fold, the pungent aroma was absent, and the sulfur chemistry shifted to other compounds. Taste tests were still waiting on approval. Source: Eady et al., Plant Physiology 2008 (PMC2492635). #foodscience #onions

[YouTube Shorts]
Title: Who builds the tears? The missing step in the onion
Description: A short, sourced look at lachrymatory-factor synthase (LFS): the second enzyme behind onion tears, and what happened when its gene was switched off. Source: Eady et al., Plant Physiology 2008, pmc.ncbi.nlm.nih.gov/articles/PMC2492635

[X]
Onion tears had one enzyme in the textbook. Then a second, LFS, turned out to build the tear factor. Switch it off (2008) and the pungent aroma was absent, but the sulfur went elsewhere. pmc.ncbi.nlm.nih.gov/articles/PMC2492635
`,
  shadow: `[TikTok]
Name the tool from its shadow. Three rounds, easy to hard. Which one fooled you, and what gave it away? #kitchen

[Instagram Reels]
Three kitchen tools, one hard light, only shadows. Work out each one before the light swings overhead. Tell us the one that got you, and how you knew. #kitchentools

[YouTube Shorts]
Title: Name the kitchen tool from its shadow
Description: Three rounds, easy to hard. A whisk, a spoon and a grater, seen only as shadows until the light lifts. Say how you knew in the comments.

[X]
Name the tool from its shadow. Three rounds, easy to hard. Reply with the one that fooled you and how you knew.
`,
};

function cleanCheck(texts: string[]) {
  const bad = texts.filter((s) => /[–—―]/.test(s));
  if (bad.length) throw new Error(`dash in copy: ${bad[0]}`);
}

async function main() {
  const [whichArg, mode, arg] = process.argv.slice(2);
  const which = whichArg ?? '';
  const p = PIECES[which];
  if (!p || !mode) throw new Error('usage: tsx pilotABRun.ts <onion|shadow> <stills a,b|render>');
  const out = path.join(ROOT, p.folder ?? p.slug), work = path.join(SCRATCH, p.slug + (p.suffix ?? '')); const sfx = p.suffix ?? '';
  cleanCheck(p.caps.map((c) => c.text));
  mkdirSync(work, { recursive: true });
  const st = openStudio('original', `pilot-ab-${which}`, '2026-12-08', work, { brand: 'recipefix' });
  mkdirSync(path.join(st.pub, 'audio'), { recursive: true });
  const soundDir = path.join(work, 'sound');
  const foley = renderFoley(path.join(soundDir, 'foley'), p.cues);
  const raw = mixTimeline({ inputs: foley.inputs, seconds: p.seconds, out: path.join(soundDir, 'episode-raw.wav'), lastWordEnd: p.lastWordEnd });
  const wav = normaliseWav(raw, path.join(soundDir, 'episode.wav'));
  copyFileSync(wav, path.join(st.pub, 'audio', 'episode.wav'));
  if (mode === 'stills') {
    const times = (arg ?? '0').split(',').map(Number);
    const files = await renderStills(st, p.comp, { audio: null }, times.map((s) => Math.round(s * 30)), `still-${which}`, { scale: 0.5, outDir: path.join(SCRATCH, 'stills') });
    console.log(files.join('\n'));
    return;
  }
  const loadBefore = os.loadavg();
  const t0 = Date.now();
  const video = await renderVideo(st, p.comp, { audio: 'audio/episode.wav' }, p.frames, p.slug + sfx, { outDir: out, audio: 'normalise', crf: 17 });
  const renderSeconds = (Date.now() - t0) / 1000;
  const meta = probe(video), loud = loudnessChecked(video);
  contactSheet(video, path.join(out, `contact-sheet-0.5s${sfx}.jpg`), 0.5);
  const lce = lastCaptionEnd(p.caps);
  const sourceFiles = p.scripts.map((f) => ({ id: f, sha256: sha(path.join(REPO_ROOT, 'packages/marketing', f)), licence: 'first-party original source', provenance: 'Authored in this repository for the 2026-12-08 premium pilot.' }));
  writeFileSync(path.join(out, `render-receipt${sfx}.json`), JSON.stringify({
    piece: p.id, renderSeconds: Number(renderSeconds.toFixed(1)), frames: p.frames, fps: 30, resolution: `${meta.width}x${meta.height}`,
    machine: { cpus: os.cpus().length, loadAvgBefore: loadBefore.map((v) => Number(v.toFixed(2))), loadAvgAfter: os.loadavg().map((v) => Number(v.toFixed(2))), platform: `${os.type()} ${os.release()}` },
    video: { file: video, sha256: sha(video), bytes: meta.bytes, seconds: Number(meta.seconds.toFixed(2)), codec: meta.codec, audio: meta.audio, lufs: loud.lufs, truePeakDb: loud.peak },
    lastCaptionEnd: lce, sourceHead: git(), tooling: 'Remotion 4 (SVG, swangle), ffmpeg lavfi foley, two-pass loudnorm via pourBeatSound.normaliseWav',
  }, null, 2));
  const record = {
    schema: 1, id: p.id, brand: 'recipefix', format: 'premium-pilot', title: p.title, made_at: new Date().toISOString(), summary: p.summary,
    outputs: { video, contactSheet: path.join(out, `contact-sheet-0.5s${sfx}.jpg`) },
    final: { file: path.basename(video), durationSeconds: Number(meta.seconds.toFixed(2)), lastCaptionEnd: lce },
    sources: which.startsWith('onion') ? SOURCES_A : [], claims: which.startsWith('onion') ? CLAIMS_A : {},
    cost_usd: 0, publication: 'none; produced for owner review, not published or scheduled', review: 'PENDING', audioListened: false,
    assets: [...FONT_ASSETS, { id: 'all shapes, tools, rings, dials, textures', licence: 'first-party original', provenance: `Drawn in code in this repo (${p.scripts[0]}); no image, model or texture was downloaded.` }, ...sourceFiles,
      { id: 'episode.wav', licence: 'first-party original; synthesized by ffmpeg lavfi expressions', provenance: 'src/foley.ts recipes mixed by mixTimeline; no sample, no voice, no third-party audio.' }, ...foley.assets],
    disclosures: { syntheticMedia: p.disclosure ?? 'Animated illustration with synthesized sound effects. No voice. Not footage of a real onion experiment or kitchen.', review: 'PENDING. Producer cannot hear audio; human playback at phone size is still open.' },
    palette: p.palette,
  };
  cleanCheck([JSON.stringify(record)]);
  writeFileSync(path.join(out, `record${sfx}.json`), JSON.stringify(record, null, 2));
  cleanCheck([POSTS[which.replace('2', '')]!]);
  writeFileSync(path.join(out, `post${sfx}.txt`), POSTS[which.replace('2', '')]!);
  rmSync(work, { recursive: true, force: true });
  console.log(JSON.stringify({ video, seconds: meta.seconds, renderSeconds, lufs: loud.lufs, lastCaptionEnd: lce }));
}
main().catch((e) => { console.error(e); process.exit(1); });
