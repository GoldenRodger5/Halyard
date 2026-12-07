/** Independent creative checkpoints carried by the existing immutable Studio record.
 * Drafts may be incomplete; production and qualification consume the same evidence.
 * This is evidence validation, never an owner publication grant.
 */
import { publicationDigest } from '../publicationApproval.js';
export const CREATIVE_REVIEW_STAGES = ['concept', 'storyboard', 'rendered_scene', 'final_media'] as const;
export type CreativeReviewStage = typeof CREATIVE_REVIEW_STAGES[number];
export interface ProductionReview {
  schema: 1;
  producer: string;
  artifacts: Record<CreativeReviewStage, string>;
  reviews: Array<{
    stage: CreativeReviewStage;
    reviewer: string;
    at: string;
    /** Hashes of every input through this stage, invalidating downstream reviews after edits. */
    inputs: Partial<Record<CreativeReviewStage, string>>;
    verdict: 'accept' | 'revise' | 'hold';
    findings: string[];
    scope: 'concept' | 'storyboard' | 'sampled_frames' | 'full_playback_and_audio' | 'complete_static_or_text';
    /** Canonical five dimensions, each 0–2; technical QC never supplies these. */
    scores?: { hookStory: number; visualCraft: number; valueOriginality: number; audioReadabilityPlatform: number; truthRightsTechnical: number };
  }>;
}
export function productionMediaDigest(media: readonly { sha256: string; bytes: number }[]): string {
  return publicationDigest(media.map(m => ({ sha256: m.sha256, bytes: m.bytes })));
}
export function requireProductionReview(input: unknown, through: CreativeReviewStage, options: {
  media?: readonly { sha256: string; bytes: number }[];
  moving?: boolean;
  now?: number;
} = {}): ProductionReview {
  const fail = (why: string): never => { throw new Error(`Independent creative review required: ${why}`); };
  if (!input || typeof input !== 'object') fail('concept, storyboard, rendered-scene and final-media evidence is missing');
  const packet = input as ProductionReview;
  if (packet.schema !== 1 || typeof packet.producer !== 'string' || !packet.producer.trim() || !packet.artifacts || !Array.isArray(packet.reviews)) fail('invalid checkpoint packet');
  const last = CREATIVE_REVIEW_STAGES.indexOf(through);
  if (last < 0) fail('unknown checkpoint');
  let previous = -Infinity;
  for (const [index, stage] of CREATIVE_REVIEW_STAGES.entries()) {
    if (index > last) break;
    const hash = packet.artifacts[stage];
    if (typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash)) fail(`${stage} artifact hash is missing`);
    const entries = packet.reviews.filter(r => r?.stage === stage);
    if (entries.length !== 1) fail(`${stage} needs exactly one current independent critique`);
    const review = entries[0]!;
    if (typeof review.reviewer !== 'string' || !review.reviewer.trim() || review.reviewer.trim().toLowerCase() === packet.producer.trim().toLowerCase()) fail(`${stage} cannot be approved by its producer`);
    const at = Date.parse(review.at);
    if (!Number.isFinite(at) || at < previous || at > (options.now ?? Date.now()) + 30_000) fail(`${stage} review order or timestamp is invalid`);
    previous = at;
    if (review.verdict !== 'accept') fail(`${stage} remains ${review.verdict ?? 'unreviewed'}`);
    if (!Array.isArray(review.findings) || !review.findings.length || review.findings.some(f => typeof f !== 'string' || !f.trim())) fail(`${stage} needs concrete critique findings`);
    for (const dependency of CREATIVE_REVIEW_STAGES.slice(0,index + 1)) {
      if (review.inputs?.[dependency] !== packet.artifacts[dependency]) fail(`${stage} critique is stale after ${dependency} changed`);
    }
    const scope = stage === 'concept' ? 'concept' : stage === 'storyboard' ? 'storyboard' : stage === 'rendered_scene' ? 'sampled_frames' : options.moving === false ? 'complete_static_or_text' : 'full_playback_and_audio';
    if (review.scope !== scope) fail(`${stage} needs ${scope} evidence`);
    if (stage === 'final_media') {
      if (!options.media?.length || packet.artifacts.final_media !== productionMediaDigest(options.media)) fail('final critique does not cover the exact ordered media bytes');
      const scores = review.scores;
      const values = scores && ['hookStory','visualCraft','valueOriginality','audioReadabilityPlatform','truthRightsTechnical'].map(k => scores[k as keyof typeof scores]);
      if (!values || values.some(v => !Number.isFinite(v) || v < 1.5 || v > 2) || values.reduce((sum,v) => sum + v,0) < 8.5) fail('final five-dimension rubric is below 8.5/10 or a dimension is below 1.5/2');
    }
  }
  return packet;
}
