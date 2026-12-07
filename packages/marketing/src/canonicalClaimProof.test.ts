import { describe, expect, it } from 'vitest';
import { verifyCanonicalClaimFacts } from './canonicalClaimProof.js';
import type { KnowledgePack } from './knowledge.js';
const now = Date.parse('2026-12-03T12:00:00Z');
const pack = (status = 'live_receipt', scope = 'recorded_example') => ({ claims: [{ id: 'loop.cook_with_ai_in_cook', status, evidence_scope: scope, evidence: ['pinned recorded fixture'] }], verifiedAgainst: { verified_at: '2026-12-03T11:00:00Z' }, state: {}, source: { kind: 'dir', dir: '/not-read' } }) as unknown as KnowledgePack;
describe('canonical source claim scope', () => {
  it('does not convert a recorded fixture receipt into current hosted or native release proof', () => {
    expect(() => verifyCanonicalClaimFacts(pack(), ['loop.cook_with_ai_in_cook'], 'current_hosted', now)).toThrow(/scope/);
    expect(() => verifyCanonicalClaimFacts(pack(), ['loop.cook_with_ai_in_cook'], 'recorded_example', now)).not.toThrow();
  });
  it('keeps conditional/unverified claims and stale or unspecified evidence blocked', () => {
    expect(() => verifyCanonicalClaimFacts(pack('unverified'), ['loop.cook_with_ai_in_cook'], 'recorded_example', now)).toThrow();
    const stale = pack(); stale.verifiedAgainst.verified_at = '2026-10-26T00:00:00Z';
    expect(() => verifyCanonicalClaimFacts(stale, ['loop.cook_with_ai_in_cook'], 'recorded_example', now)).toThrow(/older than seven days/);
    expect(() => verifyCanonicalClaimFacts(pack('live_receipt', ''), ['loop.cook_with_ai_in_cook'], 'recorded_example', now)).toThrow();
  });
});
