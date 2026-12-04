/** Synthetic reviews for boundary tests only; never media or owner acceptance. */
import { CREATIVE_REVIEW_STAGES, productionMediaDigest, type ProductionReview } from '../packages/core/src/creative/productionReview.js';
export function productionReviewFixture(media: Array<{sha256:string;bytes:number}>, moving = true): ProductionReview {
  const artifacts = { concept: '1'.repeat(64), storyboard: '2'.repeat(64), rendered_scene: '3'.repeat(64), final_media: productionMediaDigest(media) };
  return { schema: 1, producer: 'fixture-producer', artifacts, reviews: CREATIVE_REVIEW_STAGES.map((stage,index) => ({
    stage, reviewer: 'fixture-independent-reviewer', at: '2026-12-01T10:00:00Z',
    inputs: Object.fromEntries(CREATIVE_REVIEW_STAGES.slice(0,index + 1).map(key => [key,artifacts[key]])),
    verdict: 'accept', findings: ['Synthetic boundary-test evidence; no real media acceptance.'],
    scope: stage === 'concept' ? 'concept' : stage === 'storyboard' ? 'storyboard' : stage === 'rendered_scene' ? 'sampled_frames' : moving ? 'full_playback_and_audio' : 'complete_static_or_text',
    ...(stage === 'final_media' ? { scores: { hookStory: 1.8, visualCraft: 1.8, valueOriginality: 1.8, audioReadabilityPlatform: 1.8, truthRightsTechnical: 1.8 } } : {}),
  })) };
}
