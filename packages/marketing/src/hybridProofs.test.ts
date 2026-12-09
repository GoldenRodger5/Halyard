import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Anything past the gate is production: these sentinels prove whether an entrypoint got there.
const reached = vi.hoisted(() => ({ openStudio: 0, renderVideo: 0, renderStills: 0 }));
vi.mock('./studio.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./studio.js')>()),
  openStudio: () => { reached.openStudio++; throw new Error('REACHED_PRODUCTION'); },
  renderVideo: async () => { reached.renderVideo++; throw new Error('REACHED_PRODUCTION'); },
  renderStills: async () => { reached.renderStills++; throw new Error('REACHED_PRODUCTION'); },
}));

import { buildHybridReviewManifest, B1_VO, b1TakeOf, HYBRID_PRODUCER, HYBRID_REVIEWER, hybridShotBindingFor, hybridSubject, makeHybridNote, makeHybridOnion } from './formats/hybridProofs.js';

const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');
let root = '';

/** A miniature hybrid studio: the files the reviewer saw, plus Agent C's two review documents. */
function studio(opts: { proceed?: boolean } = {}) {
  root = mkdtempSync(path.join(os.tmpdir(), 'halyard-hybrid-gate-'));
  const put = (f: string, body: string | Buffer) => { mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); writeFileSync(path.join(root, f), body); };
  put('concepts/A-pip-comedy.md', 'A1 The Note'); put('concepts/B-food-mystery.md', 'B1 The Onion');
  const animatics: Record<string, string> = {};
  for (const [dir, name] of [['A1-the-note', 'A1'], ['B1-onion-second-key', 'B1']] as const) {
    put(`${dir}/SCRIPT_AND_SHOTS-v2.md`, `${name} script v2`);
    put(`${dir}/storyboard-v2/01.png`, `${name} board 01`);
    put(`${dir}/animatic/receipt-v2.json`, JSON.stringify({ shots: [{ still: 'storyboard-v2/01.png', sha256: sha(`${name} board 01`) }] }));
    const bytes = Buffer.from(`${name} animatic v2 bytes`);
    put(`${dir}/animatic/${name}-animatic-v2-UNAPPROVED-DRAFT.mp4`, bytes);
    animatics[name] = sha(bytes).slice(0, 8);
  }
  // the files the render reads AFTER the gate: A1 paid clips + windows, B1 narration takes + plates + keyframes + the product mark
  const a1p = 'A1-the-note/production';
  put(`${a1p}/selection.json`, JSON.stringify({ shots: { s0506: { take: 's0506r2e-720p-t1', window: [0, 3.2] }, s09: { take: 's09-720p-t3', window: [0.55, 3.35] }, s10: { take: 's10-720p-t3', window: [0.3, 3.3] } } }));
  for (const t of ['s0506r2e-720p-t1', 's09-720p-t3', 's10-720p-t3']) put(`${a1p}/clips/paid-${t}.mp4`, `clip ${t}`);
  put(`${a1p}/clips/bridge.mp4`, 'bridge'); put(`${a1p}/clips/note-track.json`, '[null]'); put(`${a1p}/clips/bridge-note-track.json`, '[null]');
  for (const b of ['k1v2-hook', 'k2v2-books-try', 'k2b-books-fail', 'k4-attempt-inside', 'k5-sealed']) put(`${a1p}/frames/board-${b}-1080.png`, `board ${b}`);
  put(`${a1p}/frames/cutin-slice-alone-1080.png`, 'cutin'); put('A1-the-note/storyboard-v2/overlays/o1.png', 'overlay');
  const b1p = 'B1-onion-second-key/production';
  for (const f of ['onion', 'plate-hidden', 'plate-silenced', 'plume', 'key2', 'drop', 'knife']) put(`${b1p}/plates/${f}.png`, `plate ${f}`);
  put(`${b1p}/plates/recipefix-icon.svg`, 'icon'); put('B1-onion-second-key/keyframes/relay.png', 'relay keyframe'); put('B1-onion-second-key/keyframes/knife.png', 'knife keyframe'); put('_work/photo.jpg', 'photo');
  put(`${b1p}/plates/plates.json`, JSON.stringify({ inputs: { relay: { file: path.join(root, 'B1-onion-second-key/keyframes/relay.png') }, knife: { file: path.join(root, 'B1-onion-second-key/keyframes/knife.png') }, photo: { file: path.join(root, '_work/photo.jpg') } } }));
  for (const l of B1_VO) put(`${b1p}/takes/${b1TakeOf(l)}.mp3`, `take ${l.id}`);
  put('REVIEW_C_PREPRODUCTION.md', '# Review C\n### Proof A, Pip comedy: SELECT A1\n- Want, three attempts, a reversal.\n### Proof B, food mystery: SELECT B1\n- Named primary sources.\n## 2. next\n');
  const verdict = opts.proceed === false ? 'HOLD' : 'PROCEED to production';
  put('REVIEW_C_ROUGHCUT_R3.md', `# Review C round 3\nHashes: A1 \`${animatics.A1}…\`, B1 \`${animatics.B1}…\`.\n## A1 "The Note" v2: ${verdict}\n- **Verified fixed:** F9c9d06d7, every attempt fails on screen.\n## B1 "The Onion's Second Key" v2: ${verdict}\n- **Verified fixed:** Fa95d37f9, one plate in every state.\n## C1 other\n`);
}
beforeEach(() => { studio(); reached.openStudio = reached.renderVideo = reached.renderStills = 0; });
afterEach(() => rmSync(root, { recursive: true, force: true }));

const ENTRY = { a1: makeHybridNote, b1: makeHybridOnion } as const;
const run = (proof: 'a1' | 'b1', reviewManifest?: string, stillsOnly = false, extra: { shotAcceptance?: string; legacyShotSelection?: boolean; candidate?: string } = {}) => ENTRY[proof]({ outDir: path.join(root, `out-${proof}`), reviewManifest, stillsOnly, root, ...extra });
type Acc = { reviewer: string; at: string; verdict: string; scope: string; kind: string; findings: string[]; binding: { product: { brand: string }; preproduction: Record<string, string>; takes: Array<{ sha256: string }>; trims: Array<{ window: number[] }>; narration: Array<{ sha256: string; take: string }>; derived: Array<{ sha256: string }>; plan: string; renderer: string } };
/** Stands in for the independent reviewer: wraps the CURRENT binding in an accept decision. Production code never does this. */
function acceptanceFor(proof: 'a1' | 'b1', edit?: (a: Acc) => void): string {
  const a = { schema: 1, kind: 'hybrid_generated_shot_acceptance', proof, reviewer: HYBRID_REVIEWER, at: '2026-12-09T03:00:00Z', verdict: 'accept', scope: 'generated_shots_and_final_plan', findings: ['Watched every selected take at full length against the animatic.'], binding: hybridShotBindingFor(proof, root) } as unknown as Acc;
  edit?.(a);
  const out = path.join(root, `acceptance-${proof}.json`); writeFileSync(out, JSON.stringify(a)); return out;
}
const manifestFor = (proof: 'a1' | 'b1') => { const out = path.join(root, `manifest-${proof}.json`); buildHybridReviewManifest(proof, out, root, { concept: '2026-12-08T22:00:00Z', roughCut: '2026-12-08T23:00:00Z' }); return out; };

describe.each(['a1', 'b1'] as const)('hybrid proof %s: final production gate at the real entrypoint', (proof) => {
  it('a current independent review, transcribed from the reviewer\'s documents, reaches production', async () => {
    const file = manifestFor(proof);
    const m = JSON.parse(readFileSync(file, 'utf8'));
    expect(m.review.producer).toBe(HYBRID_PRODUCER);
    expect(m.review.reviews.map((r: { reviewer: string }) => r.reviewer)).toEqual([HYBRID_REVIEWER, HYBRID_REVIEWER, HYBRID_REVIEWER]);
    await expect(run(proof, file, false, { shotAcceptance: acceptanceFor(proof) })).rejects.toThrow('REACHED_PRODUCTION');
    expect(reached.openStudio).toBe(1);
  });

  it('a missing review cannot reach production', async () => {
    await expect(run(proof, undefined)).rejects.toThrow(/requires --review-manifest/);
    expect(reached).toEqual({ openStudio: 0, renderVideo: 0, renderStills: 0 });
  });

  it('a stale review cannot reach production: the script or the animatic changed after review', async () => {
    const file = manifestFor(proof);
    const dir = proof === 'a1' ? 'A1-the-note' : 'B1-onion-second-key';
    writeFileSync(path.join(root, dir, 'SCRIPT_AND_SHOTS-v2.md'), 'an edited script');
    await expect(run(proof, file)).rejects.toThrow(/stale/);
    const fresh = manifestFor(proof);
    writeFileSync(path.join(root, dir, 'animatic', `${proof.toUpperCase()}-animatic-v2-UNAPPROVED-DRAFT.mp4`), 'a different cut');
    await expect(run(proof, fresh)).rejects.toThrow(/did not watch this rough cut/);
    expect(reached.openStudio).toBe(0);
  });

  it('a self-approved review cannot reach production', async () => {
    const file = manifestFor(proof);
    const m = JSON.parse(readFileSync(file, 'utf8'));
    for (const r of m.review.reviews) r.reviewer = HYBRID_PRODUCER.toUpperCase();
    writeFileSync(file, JSON.stringify(m));
    await expect(run(proof, file)).rejects.toThrow(/cannot be approved by its producer/);
    expect(reached.openStudio).toBe(0);
  });

  it('the manifest builder refuses when the reviewer did not say PROCEED', () => {
    rmSync(root, { recursive: true, force: true }); studio({ proceed: false });
    expect(() => manifestFor(proof)).toThrow(/does not say PROCEED/);
  });

  it('a draft without review is allowed only as an unapproved preview', async () => {
    await expect(run(proof, undefined, true)).rejects.toThrow('REACHED_PRODUCTION');
    expect(reached.openStudio).toBe(1);
    expect(hybridSubject(proof, root).roughCut).toMatch(/UNAPPROVED-DRAFT\.mp4$/);
  });
});

/** Generated-shot acceptance (hybridShotAcceptance.ts): after the preproduction gate, before any media is loaded. Each case changes ONE thing. */
describe.each(['a1', 'b1'] as const)('hybrid proof %s: independent generated-shot acceptance at the real entrypoint', (proof) => {
  const dir = proof === 'a1' ? 'A1-the-note/production' : 'B1-onion-second-key/production';
  const refused = async (acceptance: string | undefined, why: RegExp, extra: { legacyShotSelection?: boolean; candidate?: string } = {}) => {
    await expect(run(proof, manifestFor(proof), false, { ...(acceptance ? { shotAcceptance: acceptance } : {}), ...extra })).rejects.toThrow(why);
    expect(reached).toEqual({ openStudio: 0, renderVideo: 0, renderStills: 0 }); // refused before anything was loaded
  };
  it('a producer re-run cannot mint acceptance: no acceptance means no full export, and selection.json is not one', async () => {
    await refused(undefined, /needs --shot-acceptance/);
    expect(hybridShotBindingFor(proof, root)).not.toHaveProperty('verdict'); // the binding a reviewer is shown carries no decision
  });
  it('an acceptance of the exact current bytes reaches production, and a draft preview needs none', async () => {
    await expect(run(proof, manifestFor(proof), false, { shotAcceptance: acceptanceFor(proof) })).rejects.toThrow('REACHED_PRODUCTION');
    expect(reached.openStudio).toBe(1);
  });
  it.each([
    ['a selected clip / take changed after acceptance', (a: string) => writeFileSync(path.join(root, dir, proof === 'a1' ? 'clips/paid-s09-720p-t3.mp4' : 'plates/../../keyframes/relay.png'), 'swapped bytes'), /selected take "(s09|relay-keyframe)" bytes changed/],
    ['a derived clip changed after acceptance', (a: string) => writeFileSync(path.join(root, dir, proof === 'a1' ? 'clips/bridge.mp4' : 'plates/plume.png'), 'swapped derived bytes'), /derived media "(a1\/bridge.mp4|b1\/plume.png)" bytes changed/],
    ['the narration changed after acceptance (B1) / a track changed (A1)', (a: string) => writeFileSync(path.join(root, dir, proof === 'a1' ? 'clips/note-track.json' : `takes/${b1TakeOf(B1_VO[1]!)}.mp3`), proof === 'a1' ? '[null,null]' : 're-voiced'), proof === 'a1' ? /derived media "note-track.json" bytes changed/ : /narration selection, its bytes or its timing changed/],
    ['the product mark changed after acceptance (B1) / the renderer-bound plan (A1 board)', (a: string) => writeFileSync(path.join(root, dir, proof === 'a1' ? 'frames/board-k5-sealed-1080.png' : 'plates/recipefix-icon.svg'), 'another mark'), proof === 'a1' ? /derived media "a1\/board-k5-sealed-1080.png" bytes changed/ : /derived media "b1\/recipefix-icon.svg" bytes changed/],
  ])('%s', async (_name, mutate, why) => {
    const acceptance = acceptanceFor(proof);
    mutate(acceptance);
    await refused(acceptance, why as RegExp);
  });
  it('a different trim, a different source revision, a different product or a missing animatic binding is refused', async () => {
    if (proof === 'a1') {
      const sel = path.join(root, dir, 'selection.json');
      const acceptance = acceptanceFor(proof);
      writeFileSync(sel, readFileSync(sel, 'utf8').replace('[0.55,3.35]', '[0.6,3.4]'));
      await refused(acceptance, /a trim changed after review/);
    }
    const reviewed = manifestFor(proof), accepted = acceptanceFor(proof);
    writeFileSync(path.join(root, proof === 'a1' ? 'A1-the-note' : 'B1-onion-second-key', 'SCRIPT_AND_SHOTS-v2.md'), 'an edited script');
    await expect(run(proof, reviewed, false, { shotAcceptance: accepted })).rejects.toThrow(/stale/); // the source revision moved: the preproduction gate refuses first
    expect(reached.openStudio).toBe(0);
  });
  it('wrong brand, wrong proof, a producer-signed acceptance, a short hash, a stale preproduction and a preproduction review in its place are all refused', async () => {
    await refused(acceptanceFor(proof, (a) => { a.binding.product.brand = 'kinolog'; }), /product identity/);
    await refused(acceptanceFor(proof, (a) => { a.reviewer = HYBRID_PRODUCER.toUpperCase(); }), /cannot be accepted by its producer/);
    await refused(acceptanceFor(proof, (a) => { a.binding.takes[0]!.sha256 = a.binding.takes[0]!.sha256.slice(0, 8); }), /full 64-character sha256/);
    await refused(acceptanceFor(proof, (a) => { a.binding.preproduction.storyboard = 'f'.repeat(64); }), /not written against the preproduction review/);
    await refused(acceptanceFor(proof, (a) => { a.binding.plan = 'a'.repeat(64); }), /final shot plan changed/); // the plan is code: a reviewer saw a different cut
    await refused(acceptanceFor(proof, (a) => { a.binding.renderer = 'b'.repeat(64); }), /renderer source changed/);
    await refused(acceptanceFor(proof, (a) => { a.verdict = 'revise'; }), /remain revise/);
    await refused(acceptanceFor(proof, (a) => { a.at = '2020-01-01T00:00:00Z'; }), /dated before the preproduction review/);
    await refused(manifestFor(proof), /not a generated-shot acceptance/); // the preproduction manifest cannot stand in for it
  });
  it('the legacy path renders a labelled candidate only: it needs --candidate, refuses a final, and is recorded as not accepted', async () => {
    await refused(undefined, /needs --candidate|--candidate <suffix>/, { legacyShotSelection: true });
    await expect(run(proof, manifestFor(proof), false, { legacyShotSelection: true, candidate: 'v5-candidate' })).rejects.toThrow('REACHED_PRODUCTION');
    expect(reached.openStudio).toBe(1);
    await expect(run(proof, manifestFor(proof), false, { legacyShotSelection: true, candidate: 'x', shotAcceptance: acceptanceFor(proof) })).rejects.toThrow(/not both/);
  });
});
