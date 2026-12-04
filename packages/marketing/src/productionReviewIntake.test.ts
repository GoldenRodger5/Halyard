import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { productionMediaDigest, type ProductionReview } from '@halyard/core/productionReview';
import { productionReviewBinding, readProductionReview } from './productionReviewIntake.js';

describe('reviewed production source and scene binding', () => {
  it('accepts the reviewed piece and rejects another episode, source, image, or self-review', () => {
    const root = mkdtempSync(path.join(os.tmpdir(), 'halyard-review-intake-'));
    try {
      const scene = path.join(root, 'scene.png');
      writeFileSync(scene, Buffer.from('test image bytes'));
      const bytes = readFileSync(scene), hash = createHash('sha256').update(bytes).digest('hex');
      const subject = { episode: 'test-pip', script: [{text:'A physical payoff.'}], direction: { shot:'workbench' }, sourceFiles: ['video/sets/KitchenSet.tsx'] };
      const binding = productionReviewBinding(subject);
      const artifacts = { concept:binding.concept, storyboard:binding.storyboard, rendered_scene:productionMediaDigest([{sha256:hash,bytes:bytes.length}]), final_media:'0'.repeat(64) };
      const review: ProductionReview = { schema:1, producer:'maker', artifacts, reviews: ['concept','storyboard','rendered_scene'].map((stage,i) => ({ stage:stage as 'concept'|'storyboard'|'rendered_scene', reviewer:'independent', at:`2026-12-01T00:00:0${i}Z`, inputs:{...artifacts}, verdict:'accept', findings:['Physical cause and target are readable.'], scope: ['concept','storyboard','sampled_frames'][i] as 'concept'|'storyboard'|'sampled_frames' })) };
      const manifest = {review, subject:{episode:binding.episode,sourceFiles:binding.sourceFiles,sceneFiles:[{file:scene,sha256:hash}]}};
      const file = path.join(root, 'review.json');
      const save = () => writeFileSync(file, JSON.stringify(manifest)); save();
      expect(readProductionReview(file, subject).producer).toBe('maker');
      expect(() => readProductionReview(undefined, subject)).toThrow(/Full export/);
      expect(() => readProductionReview(file, {...subject,episode:'another'})).toThrow(/another episode/);
      expect(() => readProductionReview(file, {...subject,script:['Changed claim']})).toThrow(/current script/);
      manifest.subject.sourceFiles[0]!.sha256 = '0'.repeat(64); save();
      expect(() => readProductionReview(file, subject)).toThrow(/stale/);
      manifest.subject.sourceFiles = productionReviewBinding(subject).sourceFiles; manifest.review.reviews[0]!.reviewer='maker'; save();
      expect(() => readProductionReview(file, subject)).toThrow(/producer/);
      manifest.review.reviews[0]!.reviewer='independent'; save(); writeFileSync(scene,'replaced bytes');
      expect(() => readProductionReview(file, subject)).toThrow(/scene bytes changed/);
    } finally { rmSync(root,{recursive:true,force:true}); }
  });
});
