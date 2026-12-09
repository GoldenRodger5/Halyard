import { describe, expect, it } from 'vitest';
import { productionReviewFixture } from '../../../test/productionReviewFixture.js';
import { createGeneratedProductionReview, generatedProductionBinding, requireGeneratedProductionReview } from './generatedProductionReview.js';
import type { PublicationSnapshot } from './publicationApproval.js';
import { LEGACY_HISTORICAL_SCOPE, LEGACY_HISTORICAL_SUBJECT_KIND, LEGACY_HYBRID_OUTPUTS, legacyHistoricalExamined, legacyHistoricalSubjectSha256, legacyHybridMediaProblems, type LegacyHistoricalBinding, type LegacyHistoricalEvidence } from './production/reviewReceipt.js';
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

/**
 * The two archived films whose producing inputs are still pinned (A1 v2, B1 v5) may qualify, never by being re-rendered: only an
 * independent receipt that binds those pinned inputs, the plan, the renderer and the exact final file lifts the refusal.
 * Pins are typed literally (gotcha 14a). The receipts below are test fixtures, not a review of anything real.
 */
const PINNED = {
  'a1-v2': { proof: 'a1', candidate: 'v2-candidate', inputs: '1f683bc9e2d3a8d4d09b52b369c04090553020382ec1caaeaedb156da7b90df4' },
  'b1-v5': { proof: 'b1', candidate: 'v5-candidate', inputs: '9ab2a0e916009d2fc42fead3cab3046aa7f85ce7ca6b33422326b8c5c79c7962' },
} as const;
const NOW = Date.parse('2026-12-09T12:00:00.000Z');
const evidenceFor = (name: keyof typeof PINNED, over: Partial<LegacyHistoricalBinding> = {}, receiptOver: Record<string, unknown> = {}): LegacyHistoricalEvidence => {
  const binding: LegacyHistoricalBinding = { proof: PINNED[name].proof, candidate: PINNED[name].candidate, outputSha256: KNOWN[name], inputsSha256: PINNED[name].inputs, planSha256: '1'.repeat(64), rendererSha256: '2'.repeat(64), ...over };
  return { binding, producerId: 'producer-agent', receipt: { schema: 1, kind: 'independent_review_receipt', scope: LEGACY_HISTORICAL_SCOPE, subject: { kind: LEGACY_HISTORICAL_SUBJECT_KIND, sha256: legacyHistoricalSubjectSha256(binding) }, decision: 'accept', at: '2026-12-08T10:00:00.000Z', reviewer: { kind: 'independent_agent', id: 'critic-1' }, provenance: { actor: 'critic-1', runId: 'run-1' }, examined: legacyHistoricalExamined(binding), findings: ['examined the pinned takes, plan and renderer; the audio was not heard'], ...receiptOver } };
};

describe('A1 v2 and B1 v5 qualify only with an independent receipt over their pinned historical inputs', () => {
  it.each(Object.keys(PINNED) as Array<keyof typeof PINNED>)('%s: refused without a receipt, and the message says what is missing', (name) => {
    expect(legacyHybridMediaProblems([{ sha256: KNOWN[name] }]).join(' ')).toMatch(/independent_review_receipt over the pinned historical inputs/);
    expect(legacyHybridMediaProblems([{ sha256: KNOWN[name] }], [], NOW)).toHaveLength(1);
  });
  it.each(Object.keys(PINNED) as Array<keyof typeof PINNED>)('%s: accepted with a valid receipt, at every downstream gate', (name) => {
    const ev = [evidenceFor(name)];
    expect(legacyHybridMediaProblems([{ sha256: KNOWN[name] }], ev, NOW)).toEqual([]);
    const withEvidence = (sha: string) => ({ ...source(sha), snapshot: { ...source(sha).snapshot, disclosures: { legacyHistoricalReceipts: ev } } });
    expect(studioQualificationProblems(item() as never, withEvidence(KNOWN[name]) as never).join(' ')).not.toMatch(/legacy/);
    const snap = snapshotOf(KNOWN[name]);
    (snap.payload as unknown as { disclosures: Record<string, unknown> }).disclosures = { requiresAiLabel: true, legacyHistoricalReceipts: ev };
    const binding = generatedProductionBinding(item(), snap), review = productionReviewFixture(binding.media, binding.moving);
    review.artifacts = { concept: binding.concept, storyboard: binding.storyboard, rendered_scene: binding.rendered_scene, final_media: binding.final_media };
    for (const r of review.reviews) for (const stage of Object.keys(r.inputs)) r.inputs[stage as keyof typeof r.inputs] = review.artifacts[stage as keyof typeof review.artifacts];
    expect(() => createGeneratedProductionReview(item(), snap, review, 'owner@example.test', key)).not.toThrow();
  });
  it.each([
    ['inputs differ from the pinned ones', (n: keyof typeof PINNED) => evidenceFor(n, { inputsSha256: '3'.repeat(64) })],
    ['the bound final file is different bytes', (n: keyof typeof PINNED) => evidenceFor(n, { outputSha256: '4'.repeat(64) })],
    ['the plan changed after the receipt', (n: keyof typeof PINNED) => ({ ...evidenceFor(n), binding: { ...evidenceFor(n).binding, planSha256: '5'.repeat(64) } })],
    ['the renderer changed after the receipt', (n: keyof typeof PINNED) => ({ ...evidenceFor(n), binding: { ...evidenceFor(n).binding, rendererSha256: '6'.repeat(64) } })],
    ['the receipt did not examine the plan', (n: keyof typeof PINNED) => { const e = evidenceFor(n); (e.receipt as { examined: unknown[] }).examined = legacyHistoricalExamined(e.binding).filter((x) => x.id !== 'plan'); return e; }],
    ['the receipt examined other input bytes', (n: keyof typeof PINNED) => { const e = evidenceFor(n); (e.receipt as { examined: Array<{ id: string; sha256: string }> }).examined = legacyHistoricalExamined(e.binding).map((x) => (x.id === 'inputs' ? { ...x, sha256: '7'.repeat(64) } : x)); return e; }],
    ['the decision is hold', (n: keyof typeof PINNED) => evidenceFor(n, {}, { decision: 'hold' })],
    ['the reviewer is the producer', (n: keyof typeof PINNED) => evidenceFor(n, {}, { reviewer: { kind: 'independent_agent', id: 'Producer-Agent' }, provenance: { actor: 'Producer-Agent', runId: 'run-1' } })],
    ['the receipt is for another scope', (n: keyof typeof PINNED) => evidenceFor(n, {}, { scope: 'hybrid_shot_acceptance' })],
    ['the receipt is a different subject', (n: keyof typeof PINNED) => evidenceFor(n, {}, { subject: { kind: LEGACY_HISTORICAL_SUBJECT_KIND, sha256: '8'.repeat(64) } })],
    ['the receipt is for the other film', (n: keyof typeof PINNED) => evidenceFor(n === 'a1-v2' ? 'b1-v5' : 'a1-v2')],
  ])('refused when %s', (_why, make) => {
    for (const name of Object.keys(PINNED) as Array<keyof typeof PINNED>) {
      expect(legacyHybridMediaProblems([{ sha256: KNOWN[name] }], [make(name)], NOW).join(' ')).toMatch(/legacy producer-selected hybrid render/);
    }
  });
  it.each(['a1-final', 'b1-final', 'b1-v2', 'b1-v3', 'b1-v4'] as const)('%s is refused unconditionally, even with an otherwise valid receipt', (name) => {
    const [proof, v] = name.split('-') as ['a1' | 'b1', string];
    const candidate = v === 'final' ? 'final' : `${v}-candidate`;
    const binding: LegacyHistoricalBinding = { proof, candidate, outputSha256: KNOWN[name], inputsSha256: '9'.repeat(64), planSha256: '1'.repeat(64), rendererSha256: '2'.repeat(64) };
    const ev: LegacyHistoricalEvidence = { ...evidenceFor('b1-v5'), binding };
    (ev.receipt as { subject: unknown; examined: unknown }).subject = { kind: LEGACY_HISTORICAL_SUBJECT_KIND, sha256: legacyHistoricalSubjectSha256(binding) };
    (ev.receipt as { examined: unknown }).examined = legacyHistoricalExamined(binding);
    expect(legacyHybridMediaProblems([{ sha256: KNOWN[name] }], [ev], NOW).join(' ')).toMatch(/legacy producer-selected hybrid render/);
    expect(studioQualificationProblems(item() as never, { ...source(KNOWN[name]), snapshot: { ...source(KNOWN[name]).snapshot, disclosures: { legacyHistoricalReceipts: [ev] } } } as never).join(' ')).toMatch(/legacy producer-selected hybrid render/);
  });
  it('a receipt for one film does not lift the refusal of the other in the same set', () => {
    expect(legacyHybridMediaProblems([{ sha256: KNOWN['a1-v2'] }, { sha256: KNOWN['b1-v5'] }], [evidenceFor('a1-v2')], NOW)).toHaveLength(1);
  });
});
