import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { productionMediaDigest, type ProductionReview } from '@halyard/core/productionReview';
import { finalProductionGate, productionReviewBinding, type ProductionSubject } from '../productionReviewIntake.js';
import { contactSheet, loudnessChecked, openStudio, probe, renderStills, renderVideo } from '../studio.js';
import { mixTimeline, renderFoley, type FoleyCue } from '../foley.js';
import { aboutPoint, mapPoint, type Affine, type EndCard, type HybridFilmProps, type Layer } from '../../video/HybridFilm.js';
import { DEFAULT_HYBRID_TRUST, hybridShotBinding, LEGACY_SHOT_SELECTION, legacyInputsSha256, RECIPEFIX_ICON_SHA256, requireHybridShotAcceptance, requireLegacyHistoricalCandidate, shaOfFile, shaOfJson, type HybridShotBinding, type HybridShotInputs, type HybridTrust } from '../hybridShotAcceptance.js';
import type { GenerationRecord } from '../generationJobs.js';
import type { BrandId } from '../brandKit.js';

/**
 * The two hybrid proofs of 2026-12-08, each behind `finalProductionGate`:
 *  - A1 "The Note" (Pip): locked storyboard stills, three paid image-to-video shots (05+06, 09, 10), every word drawn
 *    in Remotion (the note is lettered over the blank card the pictures carry, tracked inside the paid shots), foley.
 *  - B1 "The Onion's Second Key": 2D compositing only (no video generation): a real CC0 onion, one relay plate in
 *    every state, synthetic narration.
 * The preproduction subject binds exactly what the independent reviewer (Agent C) watched: the v2 script, its
 * animatic receipt and boards, and the v2 animatic itself. Producer and reviewer are different people by construction.
 */
export const HYBRID_STUDIO = '/Volumes/T9/Halyard-media/claude-20261208-hybrid-studio';
export const HYBRID_PRODUCER = 'agent2-creative-director';
export const HYBRID_REVIEWER = 'agent-c-independent';
const FPS = 30;
const sha = (b: Buffer | string): string => createHash('sha256').update(b).digest('hex');
const shaFile = (f: string): string => sha(readFileSync(f));

type Proof = 'a1' | 'b1';

export const hybridBrand = (proof: 'a1' | 'b1'): BrandId => PROOF[proof].brand;
const PROOF = {
  a1: { brand: 'recipefix' as BrandId, episode: 'hybrid-a1-the-note', dir: 'A1-the-note', concept: 'concepts/A-pip-comedy.md', heading: '## A1 "The Note" v2', conceptHeading: '### Proof A' },
  b1: { brand: 'recipefix' as BrandId, episode: 'hybrid-b1-onion-second-key', dir: 'B1-onion-second-key', concept: 'concepts/B-food-mystery.md', heading: '## B1 "The Onion\'s Second Key" v2', conceptHeading: '### Proof B' },
} as const;

/** Direction the reviewer approved for production (REVIEW_C_ROUGHCUT_R3.md), restated as data so a change re-opens review. */
export const A1_DIRECTION = {
  aspect: '9:16', style: 'A1 ink and gouache (locked keyframes)',
  paidImageToVideo: ['05+06 door swing reaches Pip', '09 light snap, M\'s shadow pulls the door', '10 close-up, sweat, grin, plate offered'],
  deterministic: ['all lettering: the note DO NOT EAT. / M. with its doodle, the end card, the disclosure', 'hook push', 'slice cut-in', 'attempt 1', 'attempt-3 door wipe', 'the hold with chew ticks and crumbs', 'end card'],
  sound: 'synthetic foley, no voice',
} as const;
export const B1_DIRECTION = {
  aspect: '9:16', style: 'B2 scientific engraving, opened on a real CC0 onion',
  paidImageToVideo: [] as string[],
  relay: 'one plate in every state: key 1, the drop travels, key 2 fades in, the plume rises; key 2 dashes out, the plume thins but does not vanish, the arrow carries the drop to thiosulfinates',
  knife: 'deterministic droplet particles, labelled Illustration',
  voice: 'synthetic narration, disclosed as "Voiceover is synthetic."',
} as const;

/** What the reviewer saw for one proof, under `root` (the hybrid studio folder). */
export function hybridSubject(proof: Proof, root = HYBRID_STUDIO): ProductionSubject {
  const p = PROOF[proof], d = path.join(root, p.dir);
  return {
    episode: p.episode,
    script: readFileSync(path.join(d, 'SCRIPT_AND_SHOTS-v2.md'), 'utf8'),
    direction: proof === 'a1' ? A1_DIRECTION : B1_DIRECTION,
    sourceFiles: [path.join(root, p.concept), path.join(d, 'SCRIPT_AND_SHOTS-v2.md'), path.join(d, 'animatic/receipt-v2.json')],
    roughCut: path.join(d, 'animatic', `${proof.toUpperCase()}-animatic-v2-UNAPPROVED-DRAFT.mp4`),
  };
}

/** The bullets under `heading` in a review document, up to the next heading of the same or higher level. */
function section(doc: string, heading: string): string[] {
  const i = doc.indexOf(heading);
  if (i < 0) throw new Error(`Review section not found: ${heading}`);
  const level = heading.match(/^#+/)![0].length;
  const rest = doc.slice(i + heading.length).split('\n');
  const out: string[] = [];
  for (const line of rest.slice(1)) {
    const h = line.match(/^(#+) /); if (h && h[1]!.length <= level) break;
    const t = line.replace(/^\s*(?:[-*]|\d+\.)\s+/, '').trim();
    if (t && !t.startsWith('|')) out.push(t);
  }
  return out;
}

/**
 * Writes the --review-manifest for one proof by TRANSCRIBING Agent C's own review documents (never by judging the
 * work): the concept stage from REVIEW_C_PREPRODUCTION.md, storyboard and sampled frames from REVIEW_C_ROUGHCUT_R3.md.
 * It refuses unless the round-3 review says PROCEED for this proof and names the exact animatic hash it watched.
 */
export function buildHybridReviewManifest(proof: Proof, out: string, root = HYBRID_STUDIO, times = { concept: '2026-12-08T22:51:35.252Z', roughCut: '2026-12-09T00:14:04.988Z' }) {
  const p = PROOF[proof], subject = hybridSubject(proof, root);
  const pre = path.join(root, 'REVIEW_C_PREPRODUCTION.md'), r3 = path.join(root, 'REVIEW_C_ROUGHCUT_R3.md');
  const preDoc = readFileSync(pre, 'utf8'), r3Doc = readFileSync(r3, 'utf8');
  const head = r3Doc.split('\n').find((l) => l.startsWith(p.heading));
  if (!head || !/PROCEED/.test(head)) throw new Error(`Review C round 3 does not say PROCEED for ${proof}`);
  const binding = productionReviewBinding(subject);
  if (!binding.roughCut || !r3Doc.includes(binding.roughCut.sha256.slice(0, 8))) throw new Error(`Review C round 3 does not name the animatic ${binding.roughCut?.sha256.slice(0, 8)} it watched`);
  const receipt = JSON.parse(readFileSync(path.join(root, p.dir, 'animatic/receipt-v2.json'), 'utf8')) as { shots: Array<{ still: string; sha256: string }> };
  const sceneFiles = receipt.shots.map((s) => {
    const file = path.join(root, p.dir, s.still);
    if (shaFile(file) !== s.sha256) throw new Error(`Board ${s.still} changed since the animatic the reviewer watched`);
    return { file, sha256: s.sha256 };
  });
  const media = [...sceneFiles.map((s) => ({ sha256: s.sha256, bytes: readFileSync(s.file).length })), binding.roughCut];
  const artifacts = { concept: binding.concept, storyboard: binding.storyboard, rendered_scene: productionMediaDigest(media), final_media: '0'.repeat(64) };
  const roughCutBullets = section(r3Doc, head);
  const at = { concept: times.concept, storyboard: times.roughCut, rendered_scene: times.roughCut };
  const findings = {
    concept: section(preDoc, preDoc.split('\n').find((l) => l.startsWith(p.conceptHeading))!),
    storyboard: roughCutBullets.filter((b) => /Verified fixed|F[0-9a-f]{8}|gate/i.test(b)),
    rendered_scene: roughCutBullets,
  };
  const review: ProductionReview = {
    schema: 1, producer: HYBRID_PRODUCER, artifacts,
    reviews: (['concept', 'storyboard', 'rendered_scene'] as const).map((stage, i) => ({
      stage, reviewer: HYBRID_REVIEWER, at: at[stage], inputs: { ...artifacts }, verdict: 'accept' as const,
      findings: findings[stage].length ? findings[stage] : roughCutBullets, scope: (['concept', 'storyboard', 'sampled_frames'] as const)[i]!,
    })),
  };
  const manifest = {
    review, subject: { episode: binding.episode, sourceFiles: binding.sourceFiles, sceneFiles, roughCut: binding.roughCut },
    transcribedFrom: [{ file: pre, sha256: shaFile(pre) }, { file: r3, sha256: shaFile(r3) }],
    note: 'Transcribed from Agent C\'s review documents; the producer judged nothing here. Final media still needs its own independent review.',
  };
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(manifest, null, 1));
  return manifest;
}

// ─── A1 "The Note" ────────────────────────────────────────────────────────────

/** Where the blank card sits on each board, measured on the 1080 boards (production/frames/note-boxes-1080.json). */
export const A1_NOTE_BOXES: Record<string, [number, number, number, number]> = {
  'k1v2-hook': [313, 510, 528, 733], 'k2v2-books-try': [291, 577, 403, 691], 'k2b-books-fail': [279, 650, 393, 760], 'k5-sealed': [279, 752, 396, 875],
};
const NOTE = ['DO NOT', 'EAT.', 'M.'];
const CHEW: Array<[number, number]> = [[0.75, 1.05], [1.45, 1.75], [2.15, 2.45]];

export function a1Timeline(track: { swing: Array<Array<[number, number]> | null>; bridge: Array<Array<[number, number]> | null> }): { layers: Layer[]; end: EndCard; seconds: number } {
  const still = (src: string, from: number, to: number, zoom: [number, number], extra: Partial<Layer> = {}): Layer => ({ type: 'media', kind: 'image', src, from, to, zoom, ...extra } as Layer);
  const note = (board: string, from: number, to: number, zoom: [number, number], extra: Record<string, unknown> = {}): Layer => ({ type: 'note', from, to, lines: NOTE, box: A1_NOTE_BOXES[board], zoom, ...extra } as Layer);
  const hookOrigin: [number, number] = [420 / 1080, 620 / 1920];
  // v2 recomposite: every source carries a dead floor in its bottom third, so each shot is scaled about its TOP edge
  // (floor pushed off the frame, subject and action lowered and enlarged). A note rides the affine of its picture.
  const hall = aboutPoint(1.18, 0.5, 0), books = aboutPoint(1.25, 0.5, 0), swing = aboutPoint(1.3, 0.3, 0), inside = aboutPoint(1.3, 0.5, 0);
  const hold = aboutPoint(1.22, 0.3, 0), closeup = aboutPoint(1.25, 0.5, 0);
  const at = (a: Affine, ls: Layer[]): Layer[] => ls.map((l) => ({ ...l, affine: a }) as Layer);
  const layers: Layer[] = [
    ...at(hall, [still('a1/board-k1v2-hook-1080.png', 0, 1.77, [1, 1.18], { origin: hookOrigin }), note('k1v2-hook', 0, 1.77, [1, 1.18], { origin: hookOrigin, doodle: true })]),
    still('a1/cutin-slice-alone-1080.png', 1.77, 2.53, [1, 1.06]),
    ...at(books, [still('a1/board-k2v2-books-try-1080.png', 2.53, 3.7, [1, 1.03], { shake: [[0.3, 1.17]] }), note('k2v2-books-try', 2.53, 3.7, [1, 1.03], { shake: [[0.3, 1.17]] }),
      still('a1/board-k2b-books-fail-1080.png', 3.7, 5.37, [1.04, 1], { shake: [[0, 0.3]] }), note('k2b-books-fail', 3.7, 5.37, [1.04, 1], { shake: [[0, 0.3]] })]),
    ...at(swing, [{ type: 'media', kind: 'video', src: 'a1/paid-s0506.mp4', from: 5.37, to: 8.57 }, { type: 'note', from: 5.37, to: 8.57, lines: NOTE, track: track.swing }]),
    ...at(inside, [still('a1/board-k4-attempt-inside-1080.png', 8.57, 10.37, [1, 1.05])]),
    ...at(hold, [
      still('a1/board-k5-sealed-1080.png', 9.87, 12.87, [1, 1.02], { wipeIn: 0.5, shake: CHEW }), note('k5-sealed', 9.87, 12.87, [1, 1.02], { shake: CHEW }),
      ...['a1-chew-1', 'a1-chew-2', 'a1-chew-3'].map((f, i) => still(`a1/${f}.png`, 9.87 + CHEW[i]![0], 9.87 + CHEW[i]![1], [1, 1])),
      still('a1/a1-crumbs-settled.png', 9.87 + 2.45, 12.87, [1, 1]),
      { type: 'media', kind: 'video', src: 'a1/bridge.mp4', from: 12.87, to: 13.8 } as Layer,
      { type: 'note', from: 12.87, to: 13.8, lines: NOTE, track: track.bridge } as Layer,
      { type: 'media', kind: 'video', src: 'a1/paid-s09.mp4', from: 13.8, to: 16.6 } as Layer,
    ]),
    ...at(closeup, [{ type: 'media', kind: 'video', src: 'a1/paid-s10.mp4', from: 16.6, to: 19.6 }]),
  ];
  return {
    layers,
    end: {
      from: 19.6, title: 'Pip', subtitle: 'The Note', top: 330,
      lines: [{ text: 'Images and video shots in this film are AI-generated.', size: 52, bold: true, gap: 28 }, { text: 'Sound effects are synthetic.', size: 52, bold: true, gap: 14 }],
      image: { src: 'a1/end-pip.png', rect: [60, 1090, 960, 700], radius: 36 },
    },
    seconds: 22.6,
  };
}

export const A1_FOLEY: FoleyCue[] = [
  { kind: 'hum', at: 0, seconds: 12.87, gain: 0.5 }, { kind: 'room', at: 0, seconds: 12.87, gain: 0.5 }, { kind: 'hum', at: 12.87, seconds: 6.73, gain: 0.35 },
  { kind: 'tick', at: 0.4, gain: 0.5 }, { kind: 'tick', at: 0.9, gain: 0.5 }, { kind: 'tick', at: 1.4, gain: 0.5 }, { kind: 'plink', at: 1.85, gain: 0.6 },
  { kind: 'creak', at: 2.73, gain: 1.6 }, { kind: 'thump', at: 3.73, gain: 0.7 }, { kind: 'clack', at: 3.85, gain: 0.6 },
  { kind: 'creak', at: 5.47, gain: 1.6 }, { kind: 'whoosh', at: 6.57, gain: 1.6 }, { kind: 'thump', at: 7.37, gain: 0.8 }, { kind: 'boing', at: 7.5, gain: 0.35 },
  { kind: 'whoosh', at: 9.9, gain: 1.6 }, { kind: 'thump', at: 10.3, gain: 0.6 }, { kind: 'click', at: 10.35, gain: 0.6 },
  { kind: 'chew', at: 10.62, gain: 0.7 }, { kind: 'chew', at: 11.32, gain: 0.7 }, { kind: 'chew', at: 12.02, gain: 0.7 },
  { kind: 'click', at: 13.02, gain: 0.8 }, { kind: 'whoosh', at: 13.6, gain: 0.8 }, { kind: 'gulp', at: 17.9, gain: 0.5 },
];

// ─── B1 "The Onion's Second Key" ─────────────────────────────────────────────

/** The chosen read (ElevenLabs brand voice; production/voice-compare.json): file, start on the film clock, measured length. */
export const B1_VO = [
  { id: 'l1', at: 0.15, seconds: 4.206, text: 'Cutting an onion takes two enzymes\nto make you cry. Not one.' },
  { id: 'l2', at: 4.52, seconds: 4.911, take: 'b1-el-brand-l2fixe', text: 'First, alliinase breaks open the sulfur\nstore, making a sulfenic acid.' },
  { id: 'l3r', at: 9.6, seconds: 5.407, text: 'Then a second enzyme, LFS,\nturns that acid into the tear factor.' },
  { id: 'l4', at: 15.35, seconds: 8.516, text: 'In 2008, researchers silenced LFS.\nThe tear factor fell up to 28-fold.', elsewhereAt: 6.865 },
  { id: 'l5', at: 24.2, seconds: 4.127, text: 'Those were research plants.\nWhat you can change is your knife.' },
  { id: 'l6', at: 28.45, seconds: 5.146, text: 'In lab tests, a sharp blade threw fewer,\nslower droplets than a blunt one.' },
] as ReadonlyArray<{ id: string; at: number; seconds: number; text: string; take?: string; elsewhereAt?: number }>;
export const b1TakeOf = (l: { id: string; take?: string }): string => l.take ?? `b1-el-brand-${l.id}`;
/** The RecipeFix product mark: the file the web app's own header renders (recipe-fix/src/assets/recipefix-icon.svg), pinned by hash and copied beside the plates. */
export { RECIPEFIX_ICON_SHA256 };
export const B1_BRAND_LINE = 'Kitchen science from RecipeFix, recipefix.app';
/** The knife plate's own flat background (every border pixel of plates/knife.png is rgb 250,237,208); the strip above the lowered plate is filled with exactly this. */
export const KNIFE_PAPER = 'rgb(250, 237, 208)';
const PAPER = '#FAEDD0', NAVY = '#1B2A4A', RED = '#B3261E', AMBER = '#8A5A00';
const toB = (x: number, y: number): [number, number] => [90 + x * 900 / 1024, 120 + y * 1350 / 1536];

/** The ONE affine every relay-plate layer shares from frame 0 to the bridge (ink box y 130 to 1455): the one-line title sits above it, the notes below. */
export const B1_PLATE: Affine = { s: 1.22, tx: -118, ty: -154 };
/** Measured in plates.json (plate pixels): the second key's overlay box, and the knife illustration's band on its 1080x1920 plate. */
export const B1_KEY2_BOX: [number, number, number, number] = [326, 1032, 726, 1287];
export const B1_KNIFE_BAND = { top: 330, height: 865 };
export function b1Timeline(): { layers: Layer[]; end: EndCard; seconds: number } {
  const v = Object.fromEntries(B1_VO.map((l) => [l.id, l])) as Record<string, (typeof B1_VO)[number]>;
  // v5: ONE affine for the whole diagram, frame 0 to the bridge. The relay art (ink box x 132..946, y 233..1319 on the 1080x1920 canvas) is scaled
  // 1.22 (top y 130, bottom y 1455); every label goes through the SAME affine. v4 held the diagram at 1.0 and dissolved this 1.22 copy over it,
  // which printed a double-exposed ghost at 4.3 to 4.7 s. The titles are ONE line (72 px, ends y 123) so they clear the art at that scale;
  // a smaller diagram with a two-line title failed the critique frameUse check (62 percent of frames, bar 50).
  const PLATE = B1_PLATE;
  const onPlate = (x: number, y: number): [number, number] => mapPoint(PLATE, x, y);
  const KNIFE_DY = 100;
  const tag = (from: number, to: number, text: string, x: number, y: number, bg: string, size = 44, fade?: number, edge: { fadeIn?: number; fadeOut?: number } = {}): Layer => ({ type: 'text', from, to, text, x, y, w: 1000, size, font: 'bold', bg, color: '#FFF6E5', align: 'left', ...(fade ? { fade } : {}), ...edge });
  const note = (from: number, to: number, text: string, y: number, size = 34): Layer => ({ type: 'text', from, to, text, x: 60, y, w: 960, size, font: 'sans', color: '#3A3F55' });
  const img = (src: string, from: number, to: number, extra: Record<string, unknown> = {}): Layer => ({ type: 'media', kind: 'image', src, from, to, ...extra } as Layer);
  const plate = (src: string, from: number, to: number, extra: Record<string, unknown> = {}): Layer => img(src, from, to, { affine: PLATE, ...extra });
  const raw = (x: number, y: number): [number, number] => [90 + x * 900 / 1024, 120 + y * 1350 / 1536];
  const toB = (x: number, y: number): [number, number] => onPlate(...raw(x, y));
  const [k1x, k1y] = toB(300, 410), [dx, dy] = toB(560, 770), [k2x, k2y] = toB(268, 1210), [px, py] = toB(600, 900), [ax, ay] = raw(560, 800);
  const XFADE = 0.3, LABEL_SIZE = 46, LABEL_Y = 1596;
  const hookEnd = 2.0, plateFrom = 4.45, reveal = 9.75, silence = v.l4!.at + 0.1, bridge = 24.05, knife = 28.3, endAt = 33.9;
  const elsewhere = v.l4!.at + v.l4!.elsewhereAt!;
  const stat = (x: number, y: number, label: string, big: string, c: string): Layer[] => [
    { type: 'rect', from: silence + 0.6, to: bridge, x, y, w: 400, h: 190, color: '#FFF6E5', radius: 16, border: `4px solid ${c}`, opacity: [[silence + 0.6, 0], [silence + 0.9, 1]] },
    { type: 'text', from: silence + 0.6, to: bridge, text: `${label}\ncut by up to`, x, y: y + 18, w: 400, size: 36, font: 'bold', color: '#1E1B18' },
    { type: 'text', from: silence + 0.6, to: bridge, text: big, x, y: y + 110, w: 400, size: 64, font: 'bold', color: c },
  ];
  const ktop = B1_KNIFE_BAND.top + KNIFE_DY, kh = B1_KNIFE_BAND.height;
  const lift: Affine = { s: 1, tx: 0, ty: KNIFE_DY };
  const layers: Layer[] = [
    // 1 the hook (v5): the relay plate is ONE layer from frame 0 to the bridge, at ONE affine, and the title, KEY 1 and KEY 2 labels are readable on frame 0.
    //   The second key is its own overlay on that same plate: it is on screen through the first narration line, leaves (0.3 s) when the line ends, and
    //   comes back at the reveal. No picture is ever dissolved into a differently scaled copy of itself.
    plate('b1/plate-hidden.png', 0, bridge),
    plate('b1/key2.png', 0, bridge, { opacity: [[0, 1], [plateFrom, 1], [plateFrom + XFADE, 0], [reveal + 0.3, 0], [reveal + 0.8, 1], [silence, 1], [silence + 0.5, 0]] }),
    // the title hands over HARD at hookEnd: the first is opaque on its last frame and the second on its first (no fade-to-zero between them)
    { type: 'text', from: 0, to: hookEnd, text: 'Two keys make you cry.', x: 40, y: 40, w: 1000, size: 72, font: 'bold', color: NAVY, fadeIn: 0, fadeOut: 0 },
    { type: 'text', from: hookEnd, to: plateFrom + XFADE, text: 'Two enzymes, not one.', x: 40, y: 40, w: 1000, size: 72, font: 'bold', color: NAVY, fadeIn: 0, fadeOut: XFADE },
    tag(0, bridge, 'KEY 1: alliinase', k1x - 250, k1y - 54, NAVY, 44, 0.25, { fadeIn: 0 }),
    tag(0, plateFrom + XFADE, 'KEY 2: LFS', k2x - 40, k2y + 66, '#B07A00', 44, 0.25, { fadeIn: 0, fadeOut: XFADE }),
    // 2 the relay: key two is not drawn between the first line and the reveal
    tag(v.l2!.at + 3.0, reveal + 0.2, 'sulfenic acid', dx + 40, dy - 50, AMBER, 40),
    // 3 the reveal: the drop travels on, key two fades in and fires, the plume rises
    plate('b1/drop.png', reveal - 0.15, reveal + 0.75, { dy: [[reveal - 0.15, 0], [reveal + 0.6, 230]], opacity: [[reveal - 0.15, 0], [reveal, 1], [reveal + 0.5, 1], [reveal + 0.75, 0]] }),
    plate('b1/plume.png', reveal + 0.8, bridge, { dy: [[reveal + 0.8, 70], [reveal + 1.8, 0]], opacity: [[reveal + 0.8, 0], [reveal + 1.6, 1], [silence + 0.6, 1], [silence + 1.8, 0.18]] }),
    tag(reveal + 0.5, silence, 'KEY 2: LFS', k2x - 40, k2y + 66, '#B07A00'),
    tag(v.l3r!.at + 3.6, silence, 'tear factor', px + 120, py - 60, AMBER, 40),
    note(reveal + 0.5, silence, 'LFS first reported 2002 (Imai et al.),\nas described by Eady et al. 2008', 1490),
    // 4 silenced: the SAME plate, key two dashed, the plume thins but does not vanish
    plate('b1/plate-silenced.png', silence, bridge, { opacity: [[silence, 0], [silence + 0.5, 1]] }),
    plate('b1/plume.png', silence + 0.5, bridge, { opacity: [[silence + 0.5, 1], [silence + 1.8, 0.18]] }),
    tag(silence + 1.4, bridge, 'LFS silenced', k2x - 40, k2y + 66, RED),
    ...stat(60, 610, 'LFS activity', '1,544-fold', NAVY), ...stat(60, 830, 'Tear factor', '28-fold', RED),
    note(silence + 0.6, bridge, 'Eady et al., Plant Physiology 2008; bulb, glasshouse plants', 1466),
    note(silence + 0.6, bridge, 'To the authors, these onions smelled sweeter.\nNo formal taste test (as of 2008).', 1514),
    // 5 the sulfur went elsewhere
    { type: 'arrow', from: elsewhere, to: bridge, draw: 0.6, color: AMBER, width: 10, affine: PLATE, d: `M ${ax + 20} ${ay + 10} C ${ax + 200} ${ay + 40}, ${ax + 260} ${ay + 120}, ${ax + 270} ${ay + 210} M ${ax + 248} ${ay + 190} l 24 34 l 20 -38` },
    tag(elsewhere + 0.4, bridge, 'thiosulfinates', ...mapPoint(PLATE, ax + 90, ay + 240), AMBER, 40),
    // the label: ONE layer from frame 0 to the bridge (it never dips at the dissolve), drawn ABOVE every plate state (a plate is opaque and would hide it)
    { ...(note(0, bridge, 'Illustration, AI-generated diagram', LABEL_Y, LABEL_SIZE) as object), fadeIn: 0 } as Layer, // one layer for the whole diagram, opaque on frame 0
    // 6 bridge: from research plants to the reader's knife
    { type: 'rect', from: bridge, to: knife, x: 0, y: 0, w: 1080, h: 1920, color: PAPER },
    plate('b1/plate-silenced.png', bridge, knife, { opacity: [[bridge, 1], [bridge + 0.4, 0.28]] }),
    tag(bridge + 0.2, knife, 'glasshouse research plants, 2008', 130, 1010, NAVY, 52),
    { type: 'text', from: v.l5!.at + 1.8, to: knife, text: 'What you can change:', x: 40, y: 1150, w: 1000, size: 76, font: 'bold', color: NAVY },
    { type: 'text', from: v.l5!.at + 2.4, to: knife, text: 'your knife.', x: 40, y: 1250, w: 1000, size: 120, font: 'bold', color: RED },
    // 7 the knife (v5): one group, composed on purpose. Title (two lines, 76 px) above the art band, "Illustration" in the empty right of the title row,
    //   the two measured claims side by side UNDER their own onion (never over the art), the source note below, and the whole stack centred in the
    //   frame above the caption. Nothing sits on the knife: every label is outside the art band [ktop, ktop + kh].
    { type: 'rect', from: knife, to: endAt, x: 0, y: 0, w: 1080, h: 1920, color: KNIFE_PAPER },
    img('b1/knife.png', knife, endAt, { affine: lift }),
    { type: 'text', from: knife, to: endAt, text: 'Sharp vs blunt:\nthe droplets', x: 40, y: 220, w: 1000, size: 76, font: 'bold', color: NAVY, align: 'left' },
    { type: 'text', from: knife, to: endAt, text: 'Illustration', x: 40, y: 220, w: 1000, size: 38, font: 'bold', color: '#FFF6E5', bg: 'rgba(27,42,74,0.85)', align: 'right' },
    { type: 'droplets', from: knife + 0.5, to: endAt, x: 236, y: ktop + 200, n: 6, seed: 7, spread: 1.0, speed: 380 },
    { type: 'droplets', from: knife + 0.5, to: endAt, x: 836, y: ktop + 215, n: 26, seed: 11, spread: 2.2, speed: 820 },
    tag(knife + 2.0, endAt, 'sharp: fewer, slower', 60, ktop + kh + 30, NAVY, 40),
    tag(knife + 3.0, endAt, 'blunt: more, faster', 570, ktop + kh + 30, RED, 40),
    note(knife, endAt, 'Wu et al. 2025, preprint arXiv:2505.06016;\nit measured droplets, not tears', ktop + kh + 150, 40),
    // captions: the narration, line by line
    // l2's caption is held to the instant l3r's begins (a hard hand-over), so the ~0.5 s pause at 9.5 s no longer drops the text
    ...B1_VO.flatMap((l, i): Layer[] => {
      const next = B1_VO[i + 1];
      const hold = l.id === 'l2' && next ? { to: next.at, fadeOut: 0.01 } : { to: l.at + l.seconds };
      const join = l.id === 'l3r' ? { fadeIn: 0.01 } : {};
      // the first line is on screen from frame 0 (narration starts at 0.15 s): a thumbnail or first-frame grab carries the words
      if (l.id === 'l1') return [{ type: 'caption', from: 0, text: l.text, y: 1650, to: l.at + l.seconds, fadeIn: 0 } as Layer];
      if (l.id !== 'l4') return [{ type: 'caption', from: l.at, text: l.text, y: 1650, ...hold, ...join } as Layer];
      const e = l.at + l.elsewhereAt!;
      return [{ type: 'caption', from: l.at, to: e - 0.15, text: l.text, y: 1650 }, { type: 'caption', from: e, to: l.at + l.seconds, text: 'The sulfur went elsewhere.', y: 1650 }];
    }),
  ];
  return {
    layers, seconds: 36.5,
    end: {
      from: endAt, title: 'Sources', subtitle: '', bg: '#F6EBD3', ink: '#1E1B18', top: 215, brand: { icon: 'b1/recipefix-icon.svg', name: 'RecipeFix', line: B1_BRAND_LINE, top: 60 }, image: { src: 'b1/end-onions.png', rect: [60, 1170, 960, 640], radius: 28 },
      lines: [
        { text: 'LFS first reported by Imai et al., Nature 2002,', size: 44, gap: 14 }, { text: 'as described by Eady et al. 2008 (Imai not read)', size: 44, gap: 8 },
        { text: 'Eady et al., Plant Physiology 147:2096 (2008)', size: 44, gap: 22 }, { text: 'Wu et al. 2025, arXiv:2505.06016\n(preprint read)', size: 44, gap: 22 },
        { text: 'Onion photo: Ocdp, CC0, Wikimedia Commons', size: 44, gap: 22 }, { text: 'Diagrams and illustrations\nare AI-generated.', size: 50, bold: true, gap: 70 },
        { text: 'Voiceover is synthetic.', size: 64, bold: true, gap: 20 },
      ],
    },
  };
}
export const B1_FOLEY: FoleyCue[] = [{ kind: 'swell', at: 9.6, gain: 0.25 }, { kind: 'plink', at: 10.35, gain: 0.35 }, { kind: 'whoosh', at: 15.4, gain: 0.3 }, { kind: 'slice', at: 28.8, gain: 0.45 }, { kind: 'slice', at: 29.5, gain: 0.45 }];

// ─── entrypoints ─────────────────────────────────────────────────────────────

/** `candidate`: a suffix ("v2-candidate") that names the render beside the reviewed finals instead of overwriting them; the gate is unchanged. */
interface HybridOpts {
  outDir: string; reviewManifest?: string; stillsOnly?: boolean; root?: string; workDir?: string; candidate?: string;
  /** An independent reviewer's acceptance of the exact generated shots (see hybridShotAcceptance.ts). Required for any full export. */
  shotAcceptance?: string;
  /**
   * Reproduces ONLY a known historical A1/B1 candidate (an exact row of LEGACY_HYBRID_OUTPUTS, from the inputs that produced it), which was
   * cut from the producer's selection.json before shot acceptance existed. The output is burned "UNAPPROVED LEGACY", is never `-final`, never
   * overwrites the archived bytes, and cannot qualify, import as finished, or publish. Any other candidate name is refused.
   */
  legacyShotSelection?: boolean;
  /** Test seam: what counts as pinned history. The CLI never sets it; production always runs with DEFAULT_HYBRID_TRUST. */
  trust?: HybridTrust;
  /** Accepted, settled generation records by take id (new proofs); binds each take to the generation that made it. */
  generations?: Record<string, GenerationRecord>;
}

function stage(pub: string, files: Record<string, string>): void {
  for (const [as, from] of Object.entries(files)) { mkdirSync(path.dirname(path.join(pub, as)), { recursive: true }); copyFileSync(from, path.join(pub, as)); }
}
function receiptOf(file: string) {
  const m = probe(file), loud = loudnessChecked(file);
  return { file, sha256: shaFile(file), bytes: m.bytes, seconds: Number(m.seconds.toFixed(3)), resolution: `${m.width}x${m.height}`, fps: m.fps, codec: m.codec, audio: m.audio, lufs: loud.lufs, truePeakDb: loud.peak };
}
/** A draft and a legacy render both carry a banner on every frame; only a render through independent shot acceptance is clean. */
export function hybridFilmProps(film: { layers: Layer[]; end: EndCard }, audio: string, name: string, draft: boolean, legacy: boolean): HybridFilmProps {
  return { layers: film.layers, end: film.end, audio, ...(draft ? { draftLabel: `UNAPPROVED DRAFT · ${name}` } : legacy ? { draftLabel: `UNAPPROVED LEGACY CANDIDATE · ${name}` } : {}) };
}
async function finish(proof: Proof, st: ReturnType<typeof openStudio>, film: { layers: Layer[]; end: EndCard; seconds: number }, audio: string, out: string, name: string, status: string, draft: boolean, legacy = false) {
  mkdirSync(out, { recursive: true });
  const props = hybridFilmProps(film, audio, name, draft, legacy);
  const frames = Math.round(film.seconds * FPS);
  if (draft) {
    const stills = await renderStills(st, 'HybridFilm', props as unknown as Record<string, unknown>, [15, Math.round(frames * 0.3), Math.round(frames * 0.6), frames - 20], `${name}-draft`, { outDir: out, scale: 0.5 });
    return { status, stills };
  }
  const video = await renderVideo(st, 'HybridFilm', props as unknown as Record<string, unknown>, frames, name, { outDir: out, audio: 'normalise', crf: 16 });
  const cover = path.join(out, `${name}-cover.png`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', proof === 'a1' ? '0.6' : '0.5', '-i', video, '-frames:v', '1', cover]);
  contactSheet(video, path.join(out, `${name}-contact-1s.jpg`), 1);
  return { status, video: receiptOf(video), cover: { file: cover, sha256: shaFile(cover) } };
}

/** A1 "The Note". The gate runs first: nothing is staged or rendered without a current independent review. */
/** Everything makeHybridNote reads from disk after the gate, named once so the render and the shot binding cannot disagree about it. */
export function a1Inputs(root: string) {
  const a1 = path.join(root, 'A1-the-note'), prod = path.join(a1, 'production');
  const sel = (JSON.parse(readFileSync(path.join(prod, 'selection.json'), 'utf8')) as { shots: Record<string, { take: string; window: [number, number] }> }).shots;
  const clips = path.join(prod, 'clips'), frames = path.join(prod, 'frames'), ov = path.join(a1, 'storyboard-v2/overlays');
  const boards = ['k1v2-hook', 'k2v2-books-try', 'k2b-books-fail', 'k4-attempt-inside', 'k5-sealed'];
  const paid = (id: 's0506' | 's09' | 's10'): string => path.join(clips, `paid-${sel[id]!.take}.mp4`);
  const stageMap: Record<string, string> = {
    ...Object.fromEntries(boards.map((b) => [`a1/board-${b}-1080.png`, path.join(frames, `board-${b}-1080.png`)])),
    'a1/cutin-slice-alone-1080.png': path.join(frames, 'cutin-slice-alone-1080.png'),
    ...Object.fromEntries(readdirSync(ov).filter((f) => f.endsWith('.png')).sort().map((f) => [`a1/${f}`, path.join(ov, f)])),
    'a1/paid-s0506.mp4': paid('s0506'), 'a1/paid-s09.mp4': paid('s09'), 'a1/paid-s10.mp4': paid('s10'),
    'a1/bridge.mp4': path.join(clips, 'bridge.mp4'),
  };
  const trackFiles = { swing: path.join(clips, 'note-track.json'), bridge: path.join(clips, 'bridge-note-track.json') };
  const tracks = { swing: JSON.parse(readFileSync(trackFiles.swing, 'utf8')), bridge: JSON.parse(readFileSync(trackFiles.bridge, 'utf8')) };
  return { sel, paid, stageMap, trackFiles, tracks, clips };
}
const RENDERER = fileURLToPath(new URL('../../video/HybridFilm.tsx', import.meta.url));
function preproductionOf(proof: Proof, root: string) {
  const b = productionReviewBinding(hybridSubject(proof, root));
  return { concept: b.concept, storyboard: b.storyboard, animatic: b.roughCut!.sha256 };
}
export function a1ShotInputs(root: string, film: { layers: Layer[]; end: EndCard; seconds: number }, generations?: Record<string, GenerationRecord>): HybridShotInputs {
  const i = a1Inputs(root), ids = ['s0506', 's09', 's10'] as const;
  return {
    proof: 'a1', brand: PROOF.a1.brand, preproduction: preproductionOf('a1', root), plan: film, rendererFile: RENDERER, ...(generations ? { generations } : {}),
    takes: ids.map((id) => ({ id, file: i.paid(id), capability: 'video_generation' as const })),
    trims: ids.map((id) => ({ id, window: i.sel[id]!.window })),
    narration: [],
    derived: [...Object.entries(i.stageMap).filter(([as]) => !/paid-s/.test(as)).map(([as, file]) => ({ id: as, file })), { id: 'note-track.json', file: i.trackFiles.swing }, { id: 'bridge-note-track.json', file: i.trackFiles.bridge }],
  };
}
/**
 * The generated-shot stage, after the preproduction gate and before any media is loaded. A full export needs an independent
 * acceptance of the exact bytes; the legacy path exists only so the historical candidates stay reproducible and is labelled.
 */
function shotGate(proof: Proof, opts: HybridOpts, status: string, review: ProductionReview | undefined, inputs: () => HybridShotInputs, outFile: string) {
  if (status !== 'approved_for_final') return { status: 'not_applicable_unapproved_draft' as const };
  if (opts.shotAcceptance && opts.legacyShotSelection) throw new Error('Pass either --shot-acceptance or --legacy-shot-selection, not both.');
  const trust = opts.trust ?? DEFAULT_HYBRID_TRUST;
  if (!opts.shotAcceptance && opts.legacyShotSelection) {
    if (!opts.candidate) throw new Error('--legacy-shot-selection renders a labelled candidate only: pass --candidate <suffix>.');
    // only a known historical candidate, from the exact inputs that produced it; never over the archived bytes
    const row = requireLegacyHistoricalCandidate(proof, opts.candidate, hybridShotBinding(inputs(), RECIPEFIX_ICON_SHA256, trust), trust.legacy);
    if (existsSync(outFile)) throw new Error(`Legacy candidate ${proof}-${opts.candidate} already exists at ${outFile}; the archived bytes are never overwritten.`);
    return { ...LEGACY_SHOT_SELECTION, candidate: row.candidate, archivedOutputSha256: row.outputSha256, publishable: false as const };
  }
  const binding: HybridShotBinding = hybridShotBinding(inputs(), RECIPEFIX_ICON_SHA256, trust);
  const a = requireHybridShotAcceptance(opts.shotAcceptance, binding, review!);
  return { status: 'accepted' as const, reviewer: a.receipt.reviewer, provenance: a.receipt.provenance, decision: a.receipt.decision, at: a.receipt.at, acceptanceSha256: shaOfFile(opts.shotAcceptance!), bindingSha256: shaOfJson(binding) };
}
/** What a reviewer is shown: the exact current bytes of every generated shot and its plan. It never carries a verdict. */
export function hybridShotBindingFor(proof: Proof, root = HYBRID_STUDIO, generations?: Record<string, GenerationRecord>, trust: HybridTrust = DEFAULT_HYBRID_TRUST): HybridShotBinding {
  return hybridShotBinding(proof === 'a1' ? a1ShotInputs(root, a1FilmFor(root), generations) : b1ShotInputs(root, b1Timeline(), generations), RECIPEFIX_ICON_SHA256, trust);
}
const a1FilmFor = (root: string) => a1Timeline(a1Inputs(root).tracks);

export async function makeHybridNote(opts: HybridOpts) {
  const root = opts.root ?? HYBRID_STUDIO;
  const { status, review } = finalProductionGate(opts, hybridSubject('a1', root));
  const a1 = path.join(root, 'A1-the-note'), prod = path.join(a1, 'production');
  let film: ReturnType<typeof a1Timeline> | undefined;
  const name = opts.candidate ? `A1-the-note-${opts.candidate}` : status === 'approved_for_final' ? 'A1-the-note-final' : 'A1-the-note';
  const shot = shotGate('a1', opts, status, review, () => a1ShotInputs(root, (film = a1FilmFor(root)), opts.generations), path.join(opts.outDir, `${name}.mp4`));
  const st = openStudio('hybrid', 'a1-the-note', '2026-12-08', opts.workDir ?? path.join(prod, '_render'), { brand: PROOF.a1.brand, brandMark: false });
  const i = a1Inputs(root);
  stage(st.pub, i.stageMap);
  // end card picture: Pip's grin from the last paid shot, cropped to the lower half of the card (no new generation)
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '2.7', '-i', i.paid('s10'), '-vf', 'crop=960:700:60:560', '-frames:v', '1', path.join(st.pub, 'a1/end-pip.png')]);
  film = film ?? a1Timeline(i.tracks);
  const foley = renderFoley(path.join(st.dir, 'foley'), A1_FOLEY);
  mkdirSync(path.join(st.pub, 'audio'), { recursive: true });
  mixTimeline({ inputs: foley.inputs, seconds: film.seconds, out: path.join(st.pub, 'audio/a1.wav') });
  const res = await finish('a1', st, film, 'audio/a1.wav', opts.outDir, name, status, status !== 'approved_for_final', Boolean(opts.legacyShotSelection));
  return { ...res, preproductionReview: review ? { producer: review.producer, reviewers: review.reviews.map((r) => r.reviewer) } : null, shotAcceptance: shot, foley: foley.assets, staged: st.pub };
}

/** Everything makeHybridOnion reads from disk after the gate. The two keyframes are the generated pictures the plates are cut from. */
export function b1Inputs(root: string) {
  const prod = path.join(root, 'B1-onion-second-key/production'), plates = path.join(prod, 'plates'), takes = path.join(prod, 'takes');
  const plateNames = ['onion', 'plate-hidden', 'plate-silenced', 'plume', 'key2', 'drop', 'knife'];
  const stageMap: Record<string, string> = Object.fromEntries(plateNames.map((f) => [`b1/${f}.png`, path.join(plates, `${f}.png`)]));
  const manifest = path.join(plates, 'plates.json');
  const recorded = existsSync(manifest) ? (JSON.parse(readFileSync(manifest, 'utf8')) as { inputs: Record<'relay' | 'knife' | 'photo', { file: string }> }).inputs : null;
  return { prod, plates, takes, stageMap, manifest, recorded, icon: path.join(plates, 'recipefix-icon.svg'), take: (l: { id: string; take?: string }) => path.join(takes, `${b1TakeOf(l)}.mp3`) };
}
export function b1ShotInputs(root: string, film: { layers: Layer[]; end: EndCard; seconds: number }, generations?: Record<string, GenerationRecord>): HybridShotInputs {
  const i = b1Inputs(root);
  if (!i.recorded) throw new Error(`Build the plates first: python3 -I tools/hybrid/b1_plates.py ${root} ${i.plates}`);
  return {
    proof: 'b1', brand: PROOF.b1.brand, preproduction: preproductionOf('b1', root), plan: film, rendererFile: RENDERER, markFile: i.icon, brandLine: B1_BRAND_LINE, ...(generations ? { generations } : {}),
    takes: [{ id: 'relay-keyframe', file: i.recorded.relay.file, capability: 'image_generation' as const }, { id: 'knife-keyframe', file: i.recorded.knife.file, capability: 'image_generation' as const }],
    trims: [],
    narration: B1_VO.map((l) => ({ id: l.id, take: b1TakeOf(l), file: i.take(l), at: l.at, seconds: l.seconds })),
    derived: [...Object.entries(i.stageMap).map(([as, file]) => ({ id: as, file })), { id: 'b1/recipefix-icon.svg', file: i.icon }, { id: 'photo-onions-cc0', file: i.recorded.photo.file }],
  };
}

/** B1 "The Onion's Second Key". The preproduction gate runs first, then the generated-shot gate, then anything is loaded. */
export async function makeHybridOnion(opts: HybridOpts) {
  const root = opts.root ?? HYBRID_STUDIO;
  const { status, review } = finalProductionGate(opts, hybridSubject('b1', root));
  const film = b1Timeline();
  const name = opts.candidate ? `B1-onion-second-key-${opts.candidate}` : status === 'approved_for_final' ? 'B1-onion-second-key-final' : 'B1-onion-second-key';
  const shot = shotGate('b1', opts, status, review, () => b1ShotInputs(root, film, opts.generations), path.join(opts.outDir, `${name}.mp4`));
  const { prod, plates, stageMap, icon } = b1Inputs(root);
  const st = openStudio('hybrid', 'b1-onion-second-key', '2026-12-08', opts.workDir ?? path.join(prod, '_render'), { brand: PROOF.b1.brand, brandMark: false });
  if (!existsSync(path.join(plates, 'plates.json'))) throw new Error(`Build the plates first: python3 -I tools/hybrid/b1_plates.py ${root} ${plates}`);
  stage(st.pub, stageMap);
  for (const l of B1_VO) {
    const f = b1Inputs(root).take(l);
    const d = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }));
    if (Math.abs(d - l.seconds) > 0.05) throw new Error(`Narration ${l.id} is ${d.toFixed(3)} s, not the ${l.seconds} s the cut was timed to: re-measure and recut`);
  }
  // the product mark, byte-pinned: copied beside the plates by hand from recipe-fix/src/assets/recipefix-icon.svg (what the web header renders)
  if (shaFile(icon) !== RECIPEFIX_ICON_SHA256) throw new Error(`The RecipeFix mark at ${icon} is not the pinned file (${RECIPEFIX_ICON_SHA256}); copy recipe-fix/src/assets/recipefix-icon.svg there`);
  stage(st.pub, { 'b1/recipefix-icon.svg': icon });
  // end card picture: the CC0 photograph the credit line names (two whole onions above the cut face), cropped; no new generation. The opening no longer carries a photo inset (v4's overlapped KEY 2).
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(plates, 'onion.png'), '-vf', 'crop=1080:720:0:500,scale=960:640', '-frames:v', '1', path.join(st.pub, 'b1/end-onions.png')]);
  const foley = renderFoley(path.join(st.dir, 'foley'), B1_FOLEY);
  mkdirSync(path.join(st.pub, 'audio'), { recursive: true });
  mixTimeline({ inputs: [...B1_VO.map((l) => ({ file: b1Inputs(root).take(l), at: l.at, gain: 1 })), ...foley.inputs], seconds: film.seconds, out: path.join(st.pub, 'audio/b1.wav'), lastWordEnd: B1_VO[5]!.at + B1_VO[5]!.seconds });
  const res = await finish('b1', st, film, 'audio/b1.wav', opts.outDir, name, status, status !== 'approved_for_final', Boolean(opts.legacyShotSelection));
  return { ...res, preproductionReview: review ? { producer: review.producer, reviewers: review.reviews.map((r) => r.reviewer) } : null, shotAcceptance: shot, foley: foley.assets, staged: st.pub };
}
