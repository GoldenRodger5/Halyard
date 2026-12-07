import { afterEach, describe, expect, it, vi } from 'vitest';
import { publicationDigest } from '@halyard/core/publicationApproval';
import { studioCanonicalDigest, studioReviewRequirements, type StudioImportEvidence } from '@halyard/core/studioSourceReview';
import { recordStudioSourceReview } from './studioSourceReview';
const mocks = vi.hoisted(() => ({ operator: vi.fn(), connect: vi.fn(), query: vi.fn(), release: vi.fn() }));
vi.mock('./auth', () => ({ requireOperator: mocks.operator }));
vi.mock('./db', () => ({ pool: () => ({ connect: mocks.connect }), one: vi.fn() }));
afterEach(() => { vi.clearAllMocks(); vi.unstubAllEnvs(); });
const source: StudioImportEvidence = { identity: 'RF-10', sha256: 'a'.repeat(64), media: [], snapshot: { intake: { sourceStatus: 'conditional', outstandingDecision: 'Plus evidence required' }, claims: ['CookWithAI conditional'], qa: { passed: false } } };
const row = { id: 'item-a', platform: 'x', product_id: 'recipefix', account_id: 'account-a', body: 'Exact copy', ai_components: ['voice'], requires_ai_label: true, disclosure_text: 'Synthetic voice', generation_meta: { studio_import: source } };
const form = () => {
  const f = new FormData(); f.set('id', 'item-a'); f.set('confirmSourceReview', 'yes');
  f.set('sourceReviewDigest', publicationDigest({ source, canonical: studioCanonicalDigest(row) }));
  for (const r of studioReviewRequirements(source)) { f.set(`resolution:${r.id}`, 'Conditional source remains blocked pending current release proof.'); f.set(`outcome:${r.id}`, 'blocked'); }
  return f;
};
describe('shared imported-source findings writer', () => {
  it('rejects development bypass before database writes', async () => {
    mocks.operator.mockResolvedValue({ email: 'dev@localhost', isDevBypass: true });
    await expect(recordStudioSourceReview(form())).rejects.toThrow(/real authenticated owner/);
    expect(mocks.connect).not.toHaveBeenCalled();
  });
  it('locks the exact current row and records findings only without changing conditional status or queuing', async () => {
    vi.stubEnv('HALYARD_PUBLICATION_APPROVAL_KEY', 'fixture-review-key-more-than-thirty-two-bytes');
    mocks.operator.mockResolvedValue({ email: 'owner@example.test', isDevBypass: false });
    mocks.connect.mockResolvedValue({ query: mocks.query, release: mocks.release });
    mocks.query.mockImplementation(async (sql: string) => sql.startsWith('select') ? { rows: [row] } : { rows: [] });
    await recordStudioSourceReview(form());
    const calls = mocks.query.mock.calls;
    expect(calls[1]?.[0]).toContain('for update');
    const audit = calls.find(([sql]) => String(sql).includes('insert into audit_log'))!;
    expect(audit[1][1].review.status).toBe('findings_only');
    expect(audit[1][1].review.resolutions.every((r: { outcome: string }) => r.outcome === 'blocked')).toBe(true);
    expect(calls.some(([sql]) => /update|jobs|approved/.test(String(sql)) && !String(sql).startsWith('select'))).toBe(false);
    expect(mocks.release).toHaveBeenCalled();
  });
  it('rolls back stale canonical AI/disclosure data instead of signing an older display', async () => {
    mocks.operator.mockResolvedValue({ email: 'owner@example.test', isDevBypass: false });
    mocks.connect.mockResolvedValue({ query: mocks.query, release: mocks.release });
    mocks.query.mockImplementation(async (sql: string) => sql.startsWith('select') ? { rows: [{ ...row, requires_ai_label: false }] } : { rows: [] });
    await expect(recordStudioSourceReview(form())).rejects.toThrow(/changed/);
    expect(mocks.query.mock.calls.some(([sql]) => String(sql).includes('insert into audit_log'))).toBe(false);
    expect(mocks.query).toHaveBeenCalledWith('rollback');
  });
});
