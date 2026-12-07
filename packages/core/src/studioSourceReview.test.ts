import { describe, expect, it } from 'vitest';
import { createStudioSourceReview, requireStudioSourceReview, studioReviewRequirements, type StudioImportEvidence } from './studioSourceReview.js';
const key = 'fixture-source-review-signing-key-long-enough';
const source = (): StudioImportEvidence => ({ identity: 'placement-x', sha256: 'a'.repeat(64), media: [{ sha256: 'b'.repeat(64), bytes: 100 }], snapshot: { intake: { sourceStatus: 'conditional', outstandingDecision: 'CookWithAI claim unqualified' }, assets: [{ licence: 'personal/noncommercial only', sha256: 'c'.repeat(64) }], claims: ['Plus claim: conditional'], disclosures: { audio: 'Human listening NOT approved', creative: 'Held; not a score' }, qa: { passed: false }, posts: { x: { text: 'Exact original copy' } }, sources: ['pinned product source'] } });
const item = () => ({ id: 'item-a', product_id: 'recipefix', account_id: 'account-a', platform: 'x', body: 'Exact final copy', ai_components: ['voice'], disclosure_text: 'Synthetic narration', attached_asset_ids: ['asset-a'] });
const resolutions = (s = source()) => studioReviewRequirements(s).map(r => ({ id: r.id, outcome: 'blocked' as const, sourceReference: '', evidence: `Owner's specific verified source and resolution for ${r.section}.` }));
describe('immutable imported Studio source review', () => {
  it('requires separate owner resolutions for original negative rights, conditional claims, audio, QA and copy', () => {
    const requirements = studioReviewRequirements(source());
    expect(requirements.map(r => JSON.stringify(r.evidence)).join(' ')).toContain('personal/noncommercial');
    expect(requirements.find(r=>r.section.includes('intake'))?.evidence).toMatchObject({sourceStatus:'conditional'});
    const reviewed = createStudioSourceReview(item(), source(), resolutions(), 'owner@example.test', key);
    expect(requireStudioSourceReview(reviewed, item(), source(), key)).toEqual(reviewed);
    expect(reviewed.status).toBe('findings_only');
    expect(() => createStudioSourceReview(item(), source(), resolutions().slice(1), 'owner@example.test', key)).toThrow(/every original requirement/);
    expect(() => createStudioSourceReview(item(), source(), requirements.map(r => ({ id: r.id, evidence: 'QA pass', outcome: 'blocked', sourceReference: '' })), 'owner@example.test', key)).toThrow();
  });
  it.each(['body', 'account_id', 'disclosure_text', 'attached_asset_ids'])('invalidates reconciliation when canonical %s changes', field => {
    const current: Record<string, unknown> = item(); const reviewed = createStudioSourceReview(current, source(), resolutions(), 'owner@example.test', key);
    current[field] = field === 'attached_asset_ids' ? ['different-asset'] : 'changed';
    expect(() => requireStudioSourceReview(reviewed, current, source(), key)).toThrow(/changed after reconciliation/);
  });
  it('refuses erased source holds, edited signatures, dev bypass and unbound approved status', () => {
    const original = source(); const reviewed = createStudioSourceReview(item(), original, resolutions(), 'owner@example.test', key);
    const changed = source(); changed.snapshot.disclosures = {};
    expect(() => requireStudioSourceReview(reviewed, item(), changed, key)).toThrow();
    expect(() => requireStudioSourceReview({ ...reviewed, reviewedBy: 'other' }, item(), original, key)).toThrow(/signature/);
    expect(() => createStudioSourceReview(item(), original, resolutions(), 'dev@localhost', key)).toThrow(/real owner/);
    expect(() => requireStudioSourceReview({ approved: true }, item(), original, key)).toThrow();
  });
});
