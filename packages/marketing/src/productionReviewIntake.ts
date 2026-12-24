/** File-backed review intake for existing studio producers; no new job/state store. */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { productionMediaDigest, requireProductionReview, type ProductionReview } from '@halyard/core/productionReview';
import { REPO_ROOT } from './runContext.js';
import type { GenerationRecord } from './generationJobs.js';

const sha = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');
const repoFile = (file: string) => (path.isAbsolute(file) ? file : path.join(REPO_ROOT, 'packages/marketing', file));

/** Generated media a shot uses: the bytes plus the accepted generation that made them. */
export interface ShotGeneratedMedia {
  file: string;
  sha256: string;
  generationKey: string;
  provider: string;
  modelId: string;
  operationId: string;
  reviewVerdict: 'accepted';
}

/** One ordered shot of the preproduction plan (optional; older subjects have none). */
export interface PreproductionShot {
  id: string;
  camera: string;
  narration?: string;
  audioCues?: string[];
  /** Reference assets (repo-relative to packages/marketing, or absolute), hashed into the storyboard binding. */
  referenceAssets?: string[];
  generatedMedia?: ShotGeneratedMedia[];
}

export interface ProductionSubject {
  episode: string;
  script: unknown;
  direction: unknown;
  sourceFiles: readonly string[];
  /** Ordered shots: camera, narration/audio cues, references and generated media. Bound into the storyboard hash. */
  shots?: readonly PreproductionShot[];
  /** The low-cost animatic/rough cut the reviewer watched. Bound into the rendered-scene digest after the scenes. */
  roughCut?: string;
}

/** Only an independently accepted, settled generation may feed a shot. */
export function shotMediaFromGeneration(record: GenerationRecord): ShotGeneratedMedia {
  if (record.state !== 'settled' || record.review?.verdict !== 'accepted' || !record.media || !record.provenance) {
    throw new Error(`Generation ${record.key} is not an accepted, settled asset (state ${record.state}).`);
  }
  return { file: record.media.file, sha256: record.media.sha256, generationKey: record.key, provider: record.provenance.provider, modelId: record.provenance.modelId, operationId: record.provenance.operationId, reviewVerdict: 'accepted' };
}

function bindShots(shots: readonly PreproductionShot[]) {
  return shots.map((shot) => {
    if (!shot.id?.trim() || !shot.camera?.trim()) throw new Error('Every preproduction shot needs an id and a camera direction.');
    return {
      id: shot.id, camera: shot.camera, narration: shot.narration ?? null, audioCues: shot.audioCues ?? [],
      referenceAssets: (shot.referenceAssets ?? []).map((file) => ({ file, sha256: sha(readFileSync(repoFile(file))) })),
      generatedMedia: (shot.generatedMedia ?? []).map((media) => {
        if (media.reviewVerdict !== 'accepted') throw new Error(`Shot ${shot.id} uses generated media that was not accepted.`);
        if (sha(readFileSync(media.file)) !== media.sha256) throw new Error(`Shot ${shot.id} generated media bytes no longer match their provenance.`);
        return { sha256: media.sha256, generationKey: media.generationKey, provider: media.provider, modelId: media.modelId, operationId: media.operationId };
      }),
    };
  });
}

/** Stable ordered JSON definitions used by both producer and independent reviewer. */
export function productionReviewBinding(subject: ProductionSubject) {
  const sourceFiles = subject.sourceFiles.map(file => ({ file, sha256: sha(readFileSync(repoFile(file))) }));
  const shots = subject.shots ? bindShots(subject.shots) : undefined;
  const roughCut = subject.roughCut ? (() => { const bytes = readFileSync(subject.roughCut!); return { sha256: sha(bytes), bytes: bytes.length }; })() : undefined;
  return {
    episode: subject.episode,
    sourceFiles,
    concept: sha(JSON.stringify({ episode: subject.episode, script: subject.script })),
    // Without shots the hash is exactly the pre-shot-plan formula, so existing reviews stay valid.
    storyboard: sha(JSON.stringify(shots ? { episode: subject.episode, direction: subject.direction, sourceFiles, shots } : { episode: subject.episode, direction: subject.direction, sourceFiles })),
    ...(roughCut ? { roughCut } : {}),
  };
}

export function readProductionReview(file: string | undefined, subject: ProductionSubject): ProductionReview {
  if (!file) throw new Error('Full export requires --review-manifest with independent concept, storyboard and rendered-scene critiques. Draft --stills-only remains available.');
  const manifest = JSON.parse(readFileSync(file, 'utf8')) as {
    review: ProductionReview;
    subject: { episode: string; sourceFiles: Array<{ file: string; sha256: string }>; sceneFiles: Array<{ file: string; sha256: string }>; roughCut?: { sha256: string; bytes: number } };
  };
  const binding = productionReviewBinding(subject);
  if (manifest.subject?.episode !== binding.episode || JSON.stringify(manifest.subject.sourceFiles) !== JSON.stringify(binding.sourceFiles)) throw new Error('Independent storyboard review is stale or belongs to another episode/source revision.');
  const review = requireProductionReview(manifest.review, 'rendered_scene');
  if (review.artifacts.concept !== binding.concept || review.artifacts.storyboard !== binding.storyboard) throw new Error('Independent concept/storyboard review does not cover the current script, direction and shot plan.');
  if (!manifest.subject.sceneFiles?.length) throw new Error('Independent scene review requires actual rendered scene files.');
  const scenes = manifest.subject.sceneFiles.map(scene => {
    const bytes = readFileSync(scene.file);
    if (sha(bytes) !== scene.sha256) throw new Error('Reviewed scene bytes changed.');
    return { sha256: scene.sha256, bytes: bytes.length };
  });
  if (binding.roughCut && (manifest.subject.roughCut?.sha256 !== binding.roughCut.sha256)) throw new Error('Independent review did not watch this rough cut; the animatic changed or was never reviewed.');
  const reviewed = binding.roughCut ? [...scenes, binding.roughCut] : scenes;
  if (productionMediaDigest(reviewed) !== review.artifacts.rendered_scene) throw new Error('Independent scene review does not cover these exact ordered images and rough cut.');
  return review;
}

export type PreproductionStatus = 'approved_for_final' | 'unapproved_draft_preview';

/**
 * The one gate every final-render entrypoint calls first. A draft (stills only,
 * no manifest) is allowed and labelled unapproved; anything else must pass the
 * independent, current, non-self-approved preproduction review.
 */
export function finalProductionGate(opts: { stillsOnly?: boolean; reviewManifest?: string }, subject: ProductionSubject): { status: PreproductionStatus; review?: ProductionReview } {
  if (opts.stillsOnly && !opts.reviewManifest) return { status: 'unapproved_draft_preview' };
  return { status: 'approved_for_final', review: readProductionReview(opts.reviewManifest, subject) };
}
