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

import type { LegacyHybridOutput } from '@halyard/core/production/reviewReceipt';
import { bindingSubject, examinedFiles, legacyInputsSha256, shaOfJson, type HybridTrust } from './hybridShotAcceptance.js';
import type { GenerationRecord } from './generationJobs.js';
import { LEGACY_HYBRID_OUTPUTS } from '@halyard/core/production/reviewReceipt';
import { buildHybridReviewManifest, hybridFilmProps, B1_VO, b1TakeOf, HYBRID_PRODUCER, HYBRID_REVIEWER, hybridShotBindingFor, hybridSubject, makeHybridNote, makeHybridOnion } from './formats/hybridProofs.js';

const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');
let root = '';
const HIST = new Set<string>();
const trustOf = (legacy: LegacyHybridOutput[] = []): HybridTrust => ({ historicalBytes: new Set(HIST), legacy });

/** A miniature hybrid studio: the files the reviewer saw, plus Agent C's two review documents. */
function studio(opts: { proceed?: boolean } = {}) {
  root = mkdtempSync(path.join(os.tmpdir(), 'halyard-hybrid-gate-'));
  const put = (f: string, body: string | Buffer) => { mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); writeFileSync(path.join(root, f), body); };
  // bytes the fixture declares to be pinned history (the real table pins the real bytes by hash); anything else needs a generation record
  HIST.clear(); HIST.add(sha('swapped bytes')); HIST.add(sha('re-voiced'));
  const gen = (f: string, body: string) => { put(f, body); HIST.add(sha(body)); };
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
  for (const t of ['s0506r2e-720p-t1', 's09-720p-t3', 's10-720p-t3']) gen(`${a1p}/clips/paid-${t}.mp4`, `clip ${t}`);
  put(`${a1p}/clips/bridge.mp4`, 'bridge'); put(`${a1p}/clips/note-track.json`, '[null]'); put(`${a1p}/clips/bridge-note-track.json`, '[null]');
  for (const b of ['k1v2-hook', 'k2v2-books-try', 'k2b-books-fail', 'k4-attempt-inside', 'k5-sealed']) put(`${a1p}/frames/board-${b}-1080.png`, `board ${b}`);
  put(`${a1p}/frames/cutin-slice-alone-1080.png`, 'cutin'); put('A1-the-note/storyboard-v2/overlays/o1.png', 'overlay');
  const b1p = 'B1-onion-second-key/production';
  for (const f of ['onion', 'plate-hidden', 'plate-silenced', 'plume', 'key2', 'drop', 'knife']) put(`${b1p}/plates/${f}.png`, `plate ${f}`);
  put(`${b1p}/plates/recipefix-icon.svg`, 'icon'); gen('B1-onion-second-key/keyframes/relay.png', 'relay keyframe'); gen('B1-onion-second-key/keyframes/knife.png', 'knife keyframe'); put('_work/photo.jpg', 'photo');
  put(`${b1p}/plates/plates.json`, JSON.stringify({ inputs: { relay: { file: path.join(root, 'B1-onion-second-key/keyframes/relay.png') }, knife: { file: path.join(root, 'B1-onion-second-key/keyframes/knife.png') }, photo: { file: path.join(root, '_work/photo.jpg') } } }));
  for (const l of B1_VO) gen(`${b1p}/takes/${b1TakeOf(l)}.mp3`, `take ${l.id}`);
  put('REVIEW_C_PREPRODUCTION.md', '# Review C\n### Proof A, Pip comedy: SELECT A1\n- Want, three attempts, a reversal.\n### Proof B, food mystery: SELECT B1\n- Named primary sources.\n## 2. next\n');
  const verdict = opts.proceed === false ? 'HOLD' : 'PROCEED to production';
  put('REVIEW_C_ROUGHCUT_R3.md', `# Review C round 3\nHashes: A1 \`${animatics.A1}…\`, B1 \`${animatics.B1}…\`.\n## A1 "The Note" v2: ${verdict}\n- **Verified fixed:** F9c9d06d7, every attempt fails on screen.\n## B1 "The Onion's Second Key" v2: ${verdict}\n- **Verified fixed:** Fa95d37f9, one plate in every state.\n## C1 other\n`);
}
beforeEach(() => { studio(); reached.openStudio = reached.renderVideo = reached.renderStills = 0; });
afterEach(() => rmSync(root, { recursive: true, force: true }));

const ENTRY = { a1: makeHybridNote, b1: makeHybridOnion } as const;
const run = (proof: 'a1' | 'b1', reviewManifest?: string, stillsOnly = false, extra: { shotAcceptance?: string; legacyShotSelection?: boolean; candidate?: string; trust?: HybridTrust; generations?: Record<string, GenerationRecord> } = {}) => ENTRY[proof]({ outDir: path.join(root, `out-${proof}`), reviewManifest, stillsOnly, root, trust: trustOf(), ...extra });
type Receipt = { schema: number; kind: string; scope: string; subject: { kind: string; sha256: string }; decision: string; at: string; reviewer: { kind: string; id: string }; provenance: { actor: string; runId: string }; examined: Array<{ id: string; sha256: string }>; findings: string[] };
type Acc = { kind: string; scope: string; proof: string; receipt: Receipt; binding: { product: { brand: string }; preproduction: Record<string, string>; takes: Array<{ sha256: string }>; trims: Array<{ window: number[] }>; narration: Array<{ sha256: string; take: string }>; derived: Array<{ sha256: string }>; plan: string; renderer: string } };
/** Stands in for the independent reviewer: wraps the CURRENT binding in a structured accept receipt. Production code never does this. */
function acceptanceFor(proof: 'a1' | 'b1', edit?: (a: Acc) => void, generations?: Record<string, GenerationRecord>): string {
  const binding = hybridShotBindingFor(proof, root, generations, trustOf());
  const receipt: Receipt = { schema: 1, kind: 'independent_review_receipt', scope: 'generated_shots_and_final_plan', subject: bindingSubject(binding), decision: 'accept', at: '2026-12-09T03:00:00Z', reviewer: { kind: 'independent_agent', id: HYBRID_REVIEWER }, provenance: { actor: HYBRID_REVIEWER, runId: 'run-fixture-1' }, examined: examinedFiles(binding), findings: ['Watched every selected take at full length against the animatic.'] };
  const a = { schema: 1, kind: 'hybrid_generated_shot_acceptance', proof, scope: 'generated_shots_and_final_plan', receipt, binding } as unknown as Acc;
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
    expect(hybridShotBindingFor(proof, root, undefined, trustOf())).not.toHaveProperty('verdict'); // the binding a reviewer is shown carries no decision
  });
  it('an acceptance of the exact current bytes reaches production, and a draft preview needs none', async () => {
    await expect(run(proof, manifestFor(proof), false, { shotAcceptance: acceptanceFor(proof) })).rejects.toThrow('REACHED_PRODUCTION');
    expect(reached.openStudio).toBe(1);
  });
  it.each([
    ['a selected clip / take changed after acceptance', (_a: string) => writeFileSync(path.join(root, dir, proof === 'a1' ? 'clips/paid-s09-720p-t3.mp4' : 'plates/../../keyframes/relay.png'), 'swapped bytes'), /selected take "(s09|relay-keyframe)" bytes changed/],
    ['a derived clip changed after acceptance', (_a: string) => writeFileSync(path.join(root, dir, proof === 'a1' ? 'clips/bridge.mp4' : 'plates/plume.png'), 'swapped derived bytes'), /derived media "(a1\/bridge.mp4|b1\/plume.png)" bytes changed/],
    ['the narration changed after acceptance (B1) / a track changed (A1)', (_a: string) => writeFileSync(path.join(root, dir, proof === 'a1' ? 'clips/note-track.json' : `takes/${b1TakeOf(B1_VO[1]!)}.mp3`), proof === 'a1' ? '[null,null]' : 're-voiced'), proof === 'a1' ? /derived media "note-track.json" bytes changed/ : /narration selection, its bytes, its generation or its timing changed/],
    ['the product mark changed after acceptance (B1) / the renderer-bound plan (A1 board)', (_a: string) => writeFileSync(path.join(root, dir, proof === 'a1' ? 'frames/board-k5-sealed-1080.png' : 'plates/recipefix-icon.svg'), 'another mark'), proof === 'a1' ? /derived media "a1\/board-k5-sealed-1080.png" bytes changed/ : /derived media "b1\/recipefix-icon.svg" bytes changed/],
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
    await refused(acceptanceFor(proof, (a) => { a.receipt.reviewer.id = HYBRID_PRODUCER.toUpperCase(); a.receipt.provenance.actor = HYBRID_PRODUCER.toUpperCase(); }), /cannot be accepted by its producer/);
    await refused(acceptanceFor(proof, (a) => { a.binding.takes[0]!.sha256 = a.binding.takes[0]!.sha256.slice(0, 8); }), /full 64-character sha256/);
    await refused(acceptanceFor(proof, (a) => { a.binding.preproduction.storyboard = 'f'.repeat(64); }), /not written against the preproduction review/);
    await refused(acceptanceFor(proof, (a) => { a.binding.plan = 'a'.repeat(64); }), /final shot plan changed/); // the plan is code: a reviewer saw a different cut
    await refused(acceptanceFor(proof, (a) => { a.binding.renderer = 'b'.repeat(64); }), /renderer source changed/);
    await refused(acceptanceFor(proof, (a) => { a.receipt.decision = 'revise'; }), /decision is revise/);
    await refused(acceptanceFor(proof, (a) => { a.receipt.at = '2020-01-01T00:00:00Z'; }), /before the stage it sits after/);
    await refused(manifestFor(proof), /not a generated-shot acceptance/); // the preproduction manifest cannot stand in for it
  });
});

/** The receipt is a structured record somebody else authored; each case changes ONE field of an otherwise accepted receipt. */
describe.each(['a1', 'b1'] as const)('hybrid proof %s: the independent review receipt is structured, scoped and independent', (proof) => {
  const refused = async (edit: (a: Acc) => void, why: RegExp) => {
    await expect(run(proof, manifestFor(proof), false, { shotAcceptance: acceptanceFor(proof, edit) })).rejects.toThrow(why);
    expect(reached).toEqual({ openStudio: 0, renderVideo: 0, renderStills: 0 });
  };
  it('narration or a keyframe nobody recorded (bytes that are not pinned history) is refused on the missing generation evidence', async () => {
    const target = proof === 'b1' ? `B1-onion-second-key/production/takes/${b1TakeOf(B1_VO[1]!)}.mp3` : 'A1-the-note/production/clips/paid-s09-720p-t3.mp4';
    const acceptance = acceptanceFor(proof);
    writeFileSync(path.join(root, target), 'a voice or a clip nobody recorded');
    await expect(run(proof, manifestFor(proof), false, { shotAcceptance: acceptance })).rejects.toThrow(/Take (l2|s09) has no accepted, settled generation record/);
    expect(reached).toEqual({ openStudio: 0, renderVideo: 0, renderStills: 0 });
  });
  it('a string reviewer with a verdict and no receipt is not an acceptance', async () => {
    await refused((a) => { const legacy = a as unknown as Record<string, unknown>; delete legacy.receipt; legacy.reviewer = HYBRID_REVIEWER; legacy.verdict = 'accept'; legacy.at = '2026-12-09T03:00:00Z'; legacy.findings = ['looked fine']; }, /receipt is missing/);
  });
  it('every field of the receipt is checked: kind, decision, subject, provenance, examined files, scope, time', async () => {
    await refused((a) => { a.receipt.reviewer.kind = 'owner'; }, /reviewer kind must be one of/);
    await refused((a) => { a.receipt.reviewer.kind = 'producer'; }, /reviewer kind must be one of/);
    await refused((a) => { a.receipt.decision = 'looks-good'; }, /decision must be one of/);
    await refused((a) => { a.receipt.decision = 'hold'; }, /decision is hold/);
    await refused((a) => { a.receipt.decision = 'reject'; }, /decision is reject/);
    await refused((a) => { a.receipt.subject.sha256 = a.receipt.subject.sha256.slice(0, 8); }, /full 64-character sha256/);
    await refused((a) => { a.receipt.subject.sha256 = 'c'.repeat(64); }, /not the exact binding under review/);
    await refused((a) => { a.receipt.subject.kind = 'final_media'; }, /subject must name its kind/);
    await refused((a) => { a.receipt.provenance.runId = ''; }, /actor and run provenance/);
    await refused((a) => { a.receipt.provenance.actor = 'someone-else'; }, /provenance actor must be the reviewer/);
    await refused((a) => { a.receipt.examined = a.receipt.examined.filter((e) => !e.id.startsWith('take:') && !e.id.startsWith('narration:')); }, /does not say it examined "(take|narration):/);
    await refused((a) => { a.receipt.examined[3]!.sha256 = 'd'.repeat(64); }, /examined different bytes/);
    await refused((a) => { a.receipt.examined[3]!.sha256 = 'abc'; }, /every examined file needs a role and a full 64-character sha256/);
    await refused((a) => { a.receipt.scope = 'final_media'; }, /scope must be generated_shots_and_final_plan/);
    await refused((a) => { a.receipt.findings = []; }, /concrete findings/);
    await refused((a) => { a.receipt.at = '2999-01-01T00:00:00Z'; }, /in the future/);
  });
  it('a binding edited after acceptance fails on what changed even when the receipt hash is re-pointed at the edit', async () => {
    // the reviewer saw one product; the file now says another, and the receipt hash no longer matches the binding it wraps
    await refused((a) => { a.binding.product.brand = 'kinolog'; a.receipt.subject.sha256 = shaOfJson(a.binding); }, /product identity/);
  });
});

/** New paid takes need an accepted, SETTLED generation record that names the exact model, version, capability, mode, brand and bytes. */
describe('hybrid proof a1: a generated take is bound to its generation, or it is pinned history', () => {
  const sel = { s0506: 's0506r2e-720p-t1', s09: 's09-720p-t3', s10: 's10-720p-t3' } as const;
  type Overrides = Partial<{ brand: string; purpose: string; modelEntryId: string; modelId: string; modelVersion: string; mode: string; state: string; verdict: string; settled: boolean; sha: string }>;
  /** A factory, not a shared fixture: every call returns a fresh object. */
  const record = (id: keyof typeof sel, o: Overrides = {}): GenerationRecord => {
    const file = path.join(root, 'A1-the-note/production/clips', `paid-${sel[id]}.mp4`), bytes = readFileSync(file);
    return {
      key: `gen-${id}`, state: (o.state ?? 'settled') as GenerationRecord['state'], estimateUsd: 0.5,
      request: { brand: o.brand ?? 'recipefix', modelEntryId: o.modelEntryId ?? 'google-omni-1.2-flash-720p', provider: 'gemini-omni', modelId: o.modelId ?? 'gemini-omni-1.2-flash', modelVersion: o.modelVersion ?? '1.2', mode: (o.mode ?? 'i2v') as 'i2v', prompt: 'p', purpose: (o.purpose ?? 'production') as 'production' },
      media: { file, sha256: o.sha ?? sha(bytes), bytes: bytes.length, mime: 'video/mp4' },
      provenance: { aiGenerated: true, provider: 'gemini-omni', modelId: o.modelId ?? 'gemini-omni-1.2-flash', modelVersion: o.modelVersion ?? '1.2', operationId: `op-${id}`, requestKey: `gen-${id}`, promptSha256: 'e'.repeat(64), references: [], generatedAt: '2026-12-09T01:00:00Z', commercialRights: 'terms', disclosure: 'AI-generated' },
      review: { verdict: (o.verdict ?? 'accepted') as 'accepted', reviewer: 'independent', reason: 'ok', at: '2026-12-09T02:00:00Z' },
      ...(o.settled === false ? {} : { settlement: { actualUsd: 0.3, estimateUsd: 0.5, source: 'provider' as const } }),
      history: [],
    };
  };
  const all = (o: Overrides = {}): Record<string, GenerationRecord> => ({ s0506: record('s0506', o), s09: record('s09'), s10: record('s10') });
  const refused = async (generations: Record<string, GenerationRecord> | undefined, why: RegExp, trust = trustOf()) => {
    const acceptance = acceptanceFor('a1'); // accepted against the historical binding; the take evidence below is judged first
    await expect(run('a1', manifestFor('a1'), false, { shotAcceptance: acceptance, trust, ...(generations ? { generations } : {}) })).rejects.toThrow(why);
    expect(reached).toEqual({ openStudio: 0, renderVideo: 0, renderStills: 0 });
  };
  it('a take with no generation record and bytes that are not pinned history is refused: missing generation evidence', async () => {
    await refused(undefined, /no accepted, settled generation record/, { historicalBytes: new Set(), legacy: [] });
    await refused(undefined, /no accepted, settled generation record/, { historicalBytes: new Set([...HIST].filter((h) => h !== sha('clip s09-720p-t3'))), legacy: [] });
  });
  it('a record that is not accepted and settled, or not for this product, model, capability, mode or bytes, is refused', async () => {
    await refused(all({ state: 'verified' }), /not an accepted, settled asset/);
    await refused(all({ verdict: 'rejected' }), /not an accepted, settled asset/);
    await refused(all({ settled: false }), /is not settled/);
    await refused(all({ brand: 'kinolog' }), /made for kinolog, not recipefix/);
    await refused(all({ purpose: 'calibration' }), /calibration generation cannot feed a production shot/);
    await refused(all({ modelEntryId: 'elevenlabs-v4-voice', modelId: 'eleven_v4', modelVersion: 'v4', mode: 'tts' }), /is speech, but this shot needs video_generation/);
    await refused(all({ modelEntryId: 'google-omni-1.2-flash-720p', mode: 'tts' }), /does not offer mode tts/);
    await refused(all({ modelVersion: '9.9' }), /not gemini-omni-1.2-flash 1.2/);
    await refused(all({ modelEntryId: 'no-such-model' }), /not in the production model table/);
    await refused(all({ sha: 'f'.repeat(64) }), /not the accepted generation's bytes/);
  });
  it('a reviewer\'s acceptance names the generation: swapping to a different accepted generation after review is refused', async () => {
    const generations = all();
    const acceptance = acceptanceFor('a1', undefined, generations);
    await expect(run('a1', manifestFor('a1'), false, { shotAcceptance: acceptance, generations })).rejects.toThrow('REACHED_PRODUCTION'); // the exact generations reach production
    reached.openStudio = 0;
    const swapped = all(); swapped.s09 = { ...record('s09'), key: 'a-different-job', provenance: { ...record('s09').provenance!, operationId: 'op-other' } };
    await expect(run('a1', manifestFor('a1'), false, { shotAcceptance: acceptance, generations: swapped })).rejects.toThrow(/take "s09" is not the generation that was accepted/);
    expect(reached.openStudio).toBe(0);
  });
});

/** The legacy path is closed to new work: only a known historical candidate, from the inputs that produced it, labelled, never over the archive. */
describe.each(['a1', 'b1'] as const)('hybrid proof %s: legacy shot selection is an allowlist, not a suffix', (proof) => {
  const pin = (candidate: string, inputs: string | null): LegacyHybridOutput => ({ proof, candidate, outputSha256: '9'.repeat(64), inputsSha256: inputs });
  const inputsHash = () => legacyInputsSha256(hybridShotBindingFor(proof, root, undefined, trustOf()));
  const legacy = (candidate: string | undefined, table: LegacyHybridOutput[], extra = {}) => run(proof, manifestFor(proof), false, { legacyShotSelection: true, ...(candidate ? { candidate } : {}), trust: trustOf(table), ...extra });
  const none = () => expect(reached).toEqual({ openStudio: 0, renderVideo: 0, renderStills: 0 });
  it('needs a candidate name, and an arbitrary suffix is refused', async () => {
    await expect(legacy(undefined, [])).rejects.toThrow(/--candidate <suffix>/); none();
    await expect(legacy('v6-candidate', [pin('v5-candidate', inputsHash())])).rejects.toThrow(/closed to new work: "[ab]1-v6-candidate" is not a known historical candidate/); none();
    await expect(legacy('anything', [])).rejects.toThrow(/not a known historical candidate/); none();
  });
  it('a known candidate whose inputs were superseded is archive-only, and one whose inputs changed is refused', async () => {
    await expect(legacy('v2-candidate', [pin('v2-candidate', null)])).rejects.toThrow(/archive-only/); none();
    await expect(legacy('v5-candidate', [pin('v5-candidate', 'a'.repeat(64))])).rejects.toThrow(/exact inputs that produced it/); none();
    const row = pin('v5-candidate', inputsHash());
    const dir = proof === 'a1' ? 'A1-the-note/production' : 'B1-onion-second-key/production';
    writeFileSync(path.join(root, dir, proof === 'a1' ? 'clips/bridge.mp4' : 'plates/plume.png'), 'a derived file moved after the candidate');
    await expect(legacy('v5-candidate', [row])).rejects.toThrow(/exact inputs that produced it/); none();
  });
  it('a legacy render carries an on-frame banner, a draft carries its own, and only an accepted render is clean', () => {
    const film = { layers: [], end: {} as never };
    expect(hybridFilmProps(film, 'a.wav', 'n', false, true).draftLabel).toMatch(/^UNAPPROVED LEGACY CANDIDATE · n$/);
    expect(hybridFilmProps(film, 'a.wav', 'n', true, false).draftLabel).toMatch(/^UNAPPROVED DRAFT · n$/);
    expect(hybridFilmProps(film, 'a.wav', 'n', false, false)).not.toHaveProperty('draftLabel');
  });
  it('the real table has no row that can reproduce anything but the two current historical candidates, and pins every archived hash in full', () => {
    expect(LEGACY_HYBRID_OUTPUTS.filter((e) => e.inputsSha256).map((e) => `${e.proof}-${e.candidate}`).sort()).toEqual(['a1-v2-candidate', 'b1-v5-candidate']);
    expect(LEGACY_HYBRID_OUTPUTS.map((e) => `${e.proof}:${e.candidate ?? 'final'}`).sort()).toEqual(['a1:final', 'a1:v2-candidate', 'b1:final', 'b1:v2-candidate', 'b1:v3-candidate', 'b1:v4-candidate', 'b1:v5-candidate']);
    for (const e of LEGACY_HYBRID_OUTPUTS) { expect(e.outputSha256).toMatch(/^[a-f0-9]{64}$/); expect(Object.isFrozen(e)).toBe(true); }
    expect(Object.isFrozen(LEGACY_HYBRID_OUTPUTS)).toBe(true);
  });
  it('a pinned candidate reaches production only as an unapproved, labelled legacy render, and never over archived bytes', async () => {
    const table = [pin('v5-candidate', inputsHash())];
    await expect(legacy('v5-candidate', table)).rejects.toThrow('REACHED_PRODUCTION');
    expect(reached.openStudio).toBe(1);
    await expect(legacy('v5-candidate', table, { shotAcceptance: acceptanceFor(proof) })).rejects.toThrow(/not both/);
    reached.openStudio = 0;
    const archived = path.join(root, `out-${proof}`, `${proof === 'a1' ? 'A1-the-note' : 'B1-onion-second-key'}-v5-candidate.mp4`);
    mkdirSync(path.dirname(archived), { recursive: true }); writeFileSync(archived, 'archived bytes');
    await expect(legacy('v5-candidate', table)).rejects.toThrow(/archived bytes are never overwritten/);
    expect(readFileSync(archived, 'utf8')).toBe('archived bytes'); none();
  });
});
