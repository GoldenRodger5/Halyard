import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { productionMediaDigest, type ProductionReview } from '@halyard/core/productionReview';

// Anything past the gate is production: these sentinels prove whether the entrypoint got there.
const reached = vi.hoisted(() => ({ openStudio: 0, renderVideo: 0, renderStills: 0 }));
vi.mock('./studio.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./studio.js')>()),
  openStudio: () => { reached.openStudio++; throw new Error('REACHED_PRODUCTION'); },
  renderVideo: async () => { reached.renderVideo++; throw new Error('REACHED_PRODUCTION'); },
  renderStills: async () => { reached.renderStills++; throw new Error('REACHED_PRODUCTION'); },
}));

import { EGG_DIRECTION } from '../video/sets/pipDirection.js';
import { EGG_PRODUCTION_SOURCES, EGG_SCRIPT, makeEggComedy } from './formats/egg.js';
import { finalProductionGate, productionReviewBinding, shotMediaFromGeneration, type ProductionSubject } from './productionReviewIntake.js';
import type { GenerationRecord } from './generationJobs.js';

const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');
let root = '';
beforeEach(() => { root = mkdtempSync(path.join(os.tmpdir(), 'halyard-final-gate-')); reached.openStudio = reached.renderVideo = reached.renderStills = 0; });
afterEach(() => rmSync(root, { recursive: true, force: true }));

/** A complete, current, independent preproduction review for `subject`, written as the CLI's --review-manifest. */
function writeManifest(subject: ProductionSubject, opts: { reviewer?: string; producer?: string } = {}) {
  const scene = path.join(root, `scene-${Math.random()}.png`);
  writeFileSync(scene, 'rendered scene bytes');
  const bytes = readFileSync(scene);
  const binding = productionReviewBinding(subject);
  const media = [{ sha256: sha(bytes), bytes: bytes.length }, ...(binding.roughCut ? [binding.roughCut] : [])];
  const artifacts = { concept: binding.concept, storyboard: binding.storyboard, rendered_scene: productionMediaDigest(media), final_media: '0'.repeat(64) };
  const review: ProductionReview = {
    schema: 1, producer: opts.producer ?? 'maker', artifacts,
    reviews: (['concept', 'storyboard', 'rendered_scene'] as const).map((stage, i) => ({
      stage, reviewer: opts.reviewer ?? 'independent', at: `2026-12-08T00:00:0${i}Z`, inputs: { ...artifacts }, verdict: 'accept' as const,
      findings: ['Cause, target and payoff are readable at phone size.'], scope: (['concept', 'storyboard', 'sampled_frames'] as const)[i]!,
    })),
  };
  const manifest = { review, subject: { episode: binding.episode, sourceFiles: binding.sourceFiles, sceneFiles: [{ file: scene, sha256: sha(bytes) }], ...(binding.roughCut ? { roughCut: binding.roughCut } : {}) } };
  const file = path.join(root, `review-${Math.random()}.json`);
  writeFileSync(file, JSON.stringify(manifest));
  return { file, manifest };
}

const egg: ProductionSubject = { episode: 'half-an-egg', script: EGG_SCRIPT, direction: EGG_DIRECTION, sourceFiles: EGG_PRODUCTION_SOURCES };
const run = (reviewManifest?: string, stillsOnly = false) => makeEggComedy({ brand: 'recipefix', outDir: path.join(root, `out-${Math.random()}`), reviewManifest, stillsOnly });

describe('final production gate at the real entrypoint (makeEggComedy, called by the CLI)', () => {
  it('a current independent review reaches production', async () => {
    await expect(run(writeManifest(egg).file)).rejects.toThrow('REACHED_PRODUCTION');
    expect(reached.openStudio).toBe(1);
  });

  it('a missing review cannot reach production', async () => {
    await expect(run(undefined)).rejects.toThrow(/requires --review-manifest/);
    expect(reached).toEqual({ openStudio: 0, renderVideo: 0, renderStills: 0 });
  });

  it('a stale review (source revision changed after review) cannot reach production', async () => {
    const { file, manifest } = writeManifest(egg);
    manifest.subject.sourceFiles[0]!.sha256 = '0'.repeat(64);
    writeFileSync(file, JSON.stringify(manifest));
    await expect(run(file)).rejects.toThrow(/stale/);
    const changedScript = writeManifest({ ...egg, script: [{ text: 'An older script.' }] }).file;
    await expect(run(changedScript)).rejects.toThrow(/does not cover the current script/);
    expect(reached.openStudio).toBe(0);
  });

  it('a self-approved review cannot reach production', async () => {
    await expect(run(writeManifest(egg, { reviewer: 'Maker', producer: 'maker' }).file)).rejects.toThrow(/cannot be approved by its producer/);
    expect(reached.openStudio).toBe(0);
  });

  it('a draft preview without review is allowed and labelled unapproved', () => {
    expect(finalProductionGate({ stillsOnly: true }, egg)).toEqual({ status: 'unapproved_draft_preview' });
    expect(finalProductionGate({ stillsOnly: false, reviewManifest: writeManifest(egg).file }, egg).status).toBe('approved_for_final');
    expect(() => finalProductionGate({ stillsOnly: false }, egg)).toThrow(/requires --review-manifest/);
  });
});

describe('shot plan, references, generated media and rough cut are bound into the review', () => {
  function hybrid() {
    const ref = path.join(root, 'pip-turnaround.png'); writeFileSync(ref, 'pip reference v1');
    const clip = path.join(root, 'shot-2.mp4'); writeFileSync(clip, 'generated clip bytes');
    const animatic = path.join(root, 'animatic.mp4'); writeFileSync(animatic, 'rough cut v1');
    const generation = { key: 'k'.repeat(64), state: 'settled', review: { verdict: 'accepted', reviewer: 'independent', reason: 'ok', at: '2026-12-08T00:00:00Z' }, media: { file: clip, sha256: sha('generated clip bytes'), bytes: 20, mime: 'video/mp4' }, provenance: { aiGenerated: true, provider: 'runway', modelId: 'kling-4.0', modelVersion: '4.0', operationId: 'op-9', requestKey: 'k'.repeat(64), promptSha256: 'p', references: [], generatedAt: '', commercialRights: 'r', disclosure: 'AI-generated' } } as unknown as GenerationRecord;
    const subject: ProductionSubject = {
      ...egg, episode: 'hybrid-test', roughCut: animatic,
      shots: [
        { id: 'hook', camera: 'low wide, slow push', narration: 'Half an egg?', audioCues: ['fridge hum'], referenceAssets: [ref] },
        { id: 'reveal', camera: 'macro insert', audioCues: ['whisk ding'], generatedMedia: [shotMediaFromGeneration(generation)] },
      ],
    };
    return { ref, clip, animatic, subject, generation };
  }

  it('accepts the reviewed plan and refuses after any reference, generated clip, shot order, cue or animatic changes', () => {
    const { ref, clip, animatic, subject } = hybrid();
    const { file } = writeManifest(subject);
    expect(finalProductionGate({ reviewManifest: file }, subject).status).toBe('approved_for_final');
    expect(() => finalProductionGate({ reviewManifest: file }, { ...subject, shots: [...subject.shots!].reverse() })).toThrow(/shot plan/);
    expect(() => finalProductionGate({ reviewManifest: file }, { ...subject, shots: [{ ...subject.shots![0]!, audioCues: ['silence'] }, subject.shots![1]!] })).toThrow(/shot plan/);
    writeFileSync(ref, 'pip reference v2');
    expect(() => finalProductionGate({ reviewManifest: file }, subject)).toThrow(/shot plan/);
    writeFileSync(ref, 'pip reference v1');
    writeFileSync(animatic, 'rough cut v2');
    expect(() => finalProductionGate({ reviewManifest: file }, subject)).toThrow(/did not watch this rough cut/);
    writeFileSync(animatic, 'rough cut v1');
    writeFileSync(clip, 'swapped clip');
    expect(() => finalProductionGate({ reviewManifest: file }, subject)).toThrow(/no longer match their provenance/);
  });

  it('only an accepted, settled generation can feed a shot', () => {
    const { generation } = hybrid();
    expect(() => shotMediaFromGeneration({ ...generation, state: 'provenanced' })).toThrow(/not an accepted, settled asset/);
    expect(() => shotMediaFromGeneration({ ...generation, review: { ...generation.review!, verdict: 'rejected' } })).toThrow(/not an accepted/);
  });

  it('a subject without a shot plan keeps the pre-existing storyboard hash', () => {
    const binding = productionReviewBinding(egg);
    expect(binding.storyboard).toBe(sha(JSON.stringify({ episode: egg.episode, direction: egg.direction, sourceFiles: binding.sourceFiles })));
    expect('roughCut' in binding).toBe(false);
  });
});
