import { describe, expect, it } from 'vitest';
import { productionReviewFixture } from '../../../../test/productionReviewFixture.js';
import { requireProductionReview } from './productionReview.js';
const media = [{ sha256: 'a'.repeat(64),bytes: 100 }];
describe('independent production review checkpoints',() => {
  it('allows scene work after independent concept/storyboard/scene critiques without inventing a final pass',() => {
    const p = productionReviewFixture(media);p.reviews.pop();
    expect(requireProductionReview(p,'rendered_scene')).toBe(p);
    expect(() => requireProductionReview(p,'final_media',{media})).toThrow(/final_media/);
  });
  it('invalidates every downstream critique after a concept, storyboard or sample revision',() => {
    for (const stage of ['concept','storyboard','rendered_scene'] as const) {
      const p = productionReviewFixture(media);p.artifacts[stage] = 'f'.repeat(64);
      expect(() => requireProductionReview(p,'final_media',{media})).toThrow(/stale/);
    }
  });
  it('rejects self review, unreviewed/rejected work, duplicate or unordered checkpoints and vague evidence',() => {
    for (const mutate of [
      (p:ReturnType<typeof productionReviewFixture>) => {p.reviews[0]!.reviewer=p.producer;},
      (p:ReturnType<typeof productionReviewFixture>) => {p.reviews[1]!.verdict='revise';},
      (p:ReturnType<typeof productionReviewFixture>) => {p.reviews.push(p.reviews[0]!);},
      (p:ReturnType<typeof productionReviewFixture>) => {p.reviews[1]!.at='2026-11-01';},
      (p:ReturnType<typeof productionReviewFixture>) => {p.reviews[2]!.findings=[];},
    ]) {
      const p=productionReviewFixture(media);mutate(p);
      expect(() => requireProductionReview(p,'final_media',{media})).toThrow();
    }
    expect(() => requireProductionReview(null,'concept')).toThrow(/missing/);
  });
  it('requires exact ordered media, actual complete viewing/listening scope and the canonical rubric',() => {
    expect(requireProductionReview(productionReviewFixture(media),'final_media',{media})).toBeTruthy();
    expect(() => requireProductionReview(productionReviewFixture(media),'final_media',{media:[{...media[0]!,bytes:101}]})).toThrow(/exact ordered/);
    const frames=productionReviewFixture(media);frames.reviews[3]!.scope='sampled_frames';
    expect(() => requireProductionReview(frames,'final_media',{media})).toThrow(/full_playback_and_audio/);
    for (const scores of [undefined,{hookStory:2,visualCraft:2,valueOriginality:2,audioReadabilityPlatform:1,truthRightsTechnical:2},{hookStory:1.5,visualCraft:1.5,valueOriginality:1.5,audioReadabilityPlatform:1.5,truthRightsTechnical:1.5}]) {
      const p=productionReviewFixture(media);p.reviews[3]!.scores=scores;
      expect(() => requireProductionReview(p,'final_media',{media})).toThrow(/rubric/);
    }
    expect(requireProductionReview(productionReviewFixture(media,false),'final_media',{media,moving:false})).toBeTruthy();
  });
});
