/** File-backed review intake for existing studio producers; no new job/state store. */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { productionMediaDigest, requireProductionReview, type ProductionReview } from '@halyard/core/productionReview';
import { REPO_ROOT } from './runContext.js';

const sha = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');
export interface ProductionSubject {
  episode: string;
  script: unknown;
  direction: unknown;
  sourceFiles: readonly string[];
}
/** Stable ordered JSON definitions used by both producer and independent reviewer. */
export function productionReviewBinding(subject: ProductionSubject) {
  const sourceFiles = subject.sourceFiles.map(file => ({ file, sha256: sha(readFileSync(path.join(REPO_ROOT, 'packages/marketing', file))) }));
  return {
    episode: subject.episode,
    sourceFiles,
    concept: sha(JSON.stringify({ episode: subject.episode, script: subject.script })),
    storyboard: sha(JSON.stringify({ episode: subject.episode, direction: subject.direction, sourceFiles })),
  };
}
export function readProductionReview(file: string | undefined, subject: ProductionSubject): ProductionReview {
  if (!file) throw new Error('Full export requires --review-manifest with independent concept, storyboard and rendered-scene critiques. Draft --stills-only remains available.');
  const manifest = JSON.parse(readFileSync(file, 'utf8')) as {
    review: ProductionReview;
    subject: { episode: string; sourceFiles: Array<{ file: string; sha256: string }>; sceneFiles: Array<{ file: string; sha256: string }> };
  };
  const binding = productionReviewBinding(subject);
  if (manifest.subject?.episode !== binding.episode || JSON.stringify(manifest.subject.sourceFiles) !== JSON.stringify(binding.sourceFiles)) throw new Error('Independent storyboard review is stale or belongs to another episode/source revision.');
  const review = requireProductionReview(manifest.review, 'rendered_scene');
  if (review.artifacts.concept !== binding.concept || review.artifacts.storyboard !== binding.storyboard) throw new Error('Independent concept/storyboard review does not cover the current script and direction.');
  if (!manifest.subject.sceneFiles?.length) throw new Error('Independent scene review requires actual rendered scene files.');
  const scenes = manifest.subject.sceneFiles.map(scene => {
    const bytes = readFileSync(scene.file);
    if (sha(bytes) !== scene.sha256) throw new Error('Reviewed scene bytes changed.');
    return { sha256: scene.sha256, bytes: bytes.length };
  });
  if (productionMediaDigest(scenes) !== review.artifacts.rendered_scene) throw new Error('Independent scene review does not cover these exact ordered images.');
  return review;
}
