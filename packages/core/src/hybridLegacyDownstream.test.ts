import { describe, expect, it } from 'vitest';
import { productionReviewFixture } from '../../../test/productionReviewFixture.js';
import { createGeneratedProductionReview, generatedProductionBinding, requireGeneratedProductionReview } from './generatedProductionReview.js';
import type { PublicationSnapshot } from './publicationApproval.js';
import { LEGACY_HYBRID_OUTPUTS, legacyHybridMediaProblems } from './production/reviewReceipt.js';
import { studioQualificationProblems } from './studioQualification.js';

/**
 * The hybrid candidates cut from the producer's own selection.json are archived history. This is the DOWNSTREAM half: whatever is
 * attached to them, the qualification and the generated-production review that publication requires refuse their exact bytes.
 * Names are listed literally (gotcha 14a): a row deleted from the table must fail here, not silently shrink both sides.
 */
const KNOWN = {
  'a1-final': 'd9068c5a7d292dddb492861a6341d83c37b07a423fd2d4a770bbd54a3c3ab02a',
  'a1-v2': '245339482f80fe8820a2023e5fd618d5d9d411c3437f1ba8bb9a7830fafbf432',
  'b1-final': '58b7261fdff5c08079f6739620090d3b5d12e8587099c6443ca721cc40d095ee',
  'b1-v2': 'c99c7d9d2b6151cd3a2ebc93b2a72a1c37891b52ae24e2305c0d30aaf9bc6cbb',
  'b1-v3': '6d1cde1e46b81a3bd439f33c516450eff6548e706be424794273ecdd7efb8771',
  'b1-v4': 'b40e1d231e324f90aa12eeadb530acc03f7280e254d6a7ccc152188ae89784a3',
  'b1-v5': '78a7d7780c65bc097cd7d77e01c0e66fc4d5d8864389c04f6ac463e7cee0a127',
} as const;
const key = 'fixture-generated-review-key-at-least-32-bytes';
const item = () => ({ id: 'hybrid-a', product_id: 'recipefix', account_id: 'account-a', platform: 'tiktok', format: 'video', category: 'education', title: 'The Note', ai_components: ['copy', 'voice'], generation_meta: { creative: { type: 'hybrid' } }, screenplay: { shots: ['door'] } });
const snapshotOf = (sha: string) => ({ payload: { item: { format: 'video', body: 'Exact caption' }, disclosures: { requiresAiLabel: true } }, media: [{ id: 'film', sha256: sha, bytes: 120 }] }) as unknown as PublicationSnapshot;
/** A complete, valid four-stage independent review of exactly these bytes: a legacy hash is refused even with one. */
function reviewed(sha: string) {
  const it = item(), snap = snapshotOf(sha), binding = generatedProductionBinding(it, snap), review = productionReviewFixture(binding.media, binding.moving);
  review.artifacts = { concept: binding.concept, storyboard: binding.storyboard, rendered_scene: binding.rendered_scene, final_media: binding.final_media };
  for (const r of review.reviews) for (const stage of Object.keys(r.inputs)) r.inputs[stage as keyof typeof r.inputs] = review.artifacts[stage as keyof typeof review.artifacts];
  return { it, snap, review };
}
const source = (sha: string) => ({ sha256: 'a'.repeat(64), identity: 'hybrid', snapshot: { format: 'video', posts: {}, disclosures: {}, qa: { passed: true } }, media: [{ sha256: sha, bytes: 120 }] });

describe('legacy hybrid candidates cannot qualify or be published, whatever is attached', () => {
  it('the table is exactly the seven archived renders, each pinned by its full hash', () => {
    expect(LEGACY_HYBRID_OUTPUTS.map((e) => e.outputSha256).sort()).toEqual(Object.values(KNOWN).sort());
  });
  it.each(Object.entries(KNOWN))('%s: qualification names it as a legacy render and the generated-production review refuses it, even with a complete valid review', (_name, sha) => {
    expect(legacyHybridMediaProblems([{ sha256: sha }]).join(' ')).toMatch(/legacy producer-selected hybrid render/);
    expect(studioQualificationProblems(item() as never, source(sha) as never).join(' ')).toMatch(/legacy producer-selected hybrid render/);
    const { it: i, snap, review } = reviewed(sha);
    expect(() => createGeneratedProductionReview(i, snap, review, 'owner@example.test', key)).toThrow(/legacy producer-selected hybrid render/);
    expect(() => requireGeneratedProductionReview({ schema: 1, contentItemId: i.id, reviewedBy: 'owner@example.test', reviewedAt: '2026-12-09T05:00:00.000Z', subjectSha256: 'b'.repeat(64), review, signature: 'c'.repeat(64) }, i, snap, key)).toThrow();
  });
  it('any other bytes are not caught by this refusal: a new render with a new independent review still passes the same gate', () => {
    const fresh = 'e'.repeat(64);
    expect(legacyHybridMediaProblems([{ sha256: fresh }])).toEqual([]);
    expect(studioQualificationProblems(item() as never, source(fresh) as never).join(' ')).not.toMatch(/legacy/);
    const { it: i, snap, review } = reviewed(fresh);
    const made = createGeneratedProductionReview(i, snap, review, 'owner@example.test', key);
    expect(() => requireGeneratedProductionReview(made, i, snap, key)).not.toThrow();
  });
  it('one legacy file among new ones is enough to refuse the set', () => {
    expect(legacyHybridMediaProblems([{ sha256: 'e'.repeat(64) }, { sha256: KNOWN['b1-v5'] }])).toHaveLength(1);
  });
});
