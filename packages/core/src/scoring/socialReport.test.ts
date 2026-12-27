import { describe, expect, it } from 'vitest';
import { buildSocialReport, reconcileSocialPublications, socialReportMarkdown, type SocialPublicationEvidence } from './socialReport.js';
import { metricNumber, observeMetric, validInstant } from './observations.js';
const t = '2026-12-20T00:00:00Z';
const at = (h: number) => new Date(Date.parse(t) + h * 3600000).toISOString();
const measurement = (value: unknown = 0, h = 24) => observeMetric({ value, source: 'fixture', publishedAt: t, windowHours: h, observedAt: at(h), collectedAt: at(h) });
const post = (over: Partial<SocialPublicationEvidence> = {}): SocialPublicationEvidence => ({ publicationId: 'local-a', brand: 'alpha', localContentItemId: '11111111-1111-4111-8111-111111111111', externalCorrelationKey: null, placementId: 'placement-a', experimentId: 'exp-a', platform: 'tiktok', format: 'carousel', accountScope: 'alpha-local-account', state: 'published', platformPostId: 'platform-1', permalink: 'https://example.com/post/1', publishedAt: t, scheduledAt: null, provenance: { source: 'fixture', sourceRef: 'fixture:1', collectedAt: at(72), verified: true, submissionId: 'submission-1', providerPublishedPostId: 'provider-published-7' }, metrics: { videoViews: measurement() }, ...over });
const report = (publications: SocialPublicationEvidence[], windowHours = 24) => buildSocialReport({ brand: 'alpha', sourceCommit: 'a'.repeat(40), collectedAt: at(170), windowHours, publications, integrationGaps: ['No verified destination cohort export.'] });
describe('source-time observations and reconciliation', () => {
  it.each(['0', 0, '96', 96])('accepts provider decimal counts including zero: %s', (n) => expect(metricNumber(n)).toBe(Number(n)));
  it.each(['', 'NaN', -1, true, null, undefined, Infinity])('rejects absent or invalid counts %s', (n) => expect(metricNumber(n)).toBeUndefined());
  it('requires timezone-qualified times and validates report collection', () => { expect(validInstant('2026-12-20T00:00:00')).toBe(false); expect(() => buildSocialReport({ brand: 'a', sourceCommit: null, collectedAt: '2026-12-20T00:00:00', windowHours: 24, publications: [], integrationGaps: [] })).toThrow(/timezone/); });
  it('keeps missing, unavailable, stale and measured-zero separate', () => {
    const p = post({ metrics: { videoViews: measurement(), likes: observeMetric({ source: 'fixture', publishedAt: t, windowHours: 24 }), shares: observeMetric({ source: 'x', unavailableReason: 'not_exposed', publishedAt: t, windowHours: 24 }), comments: measurement(3, 72) } });
    const r = report([p]); const f = r.cohorts[0]!.families;
    expect(f.reach!.videoViews!.value).toBe(0); expect(f.engagement!.likes!.coverage.missing).toBe(1); expect(f.engagement!.shares!.coverage.unavailable).toBe(1); expect(f.engagement!.comments!.coverage.stale).toBe(1);
  });
  it('preserves 24h history when a later 72h readback exists', () => {
    const early = post({ provenance: { ...post().provenance, collectedAt: at(24) } });
    const late = post({ metrics: { videoViews: measurement(100, 72) } });
    expect(report([early, late]).cohorts[0]!.families.reach!.videoViews!.value).toBe(0);
    expect(report([early, late], 72).cohorts[0]!.families.reach!.videoViews!.value).toBe(100);
  });
  it('does not let a later partial analytics response erase publication proof', () => {
    const partial = post({ state: 'unverified', publishedAt: null, permalink: null, platformPostId: null, provenance: { ...post().provenance, collectedAt: at(73), verified: false } });
    expect(report([post(), partial]).publications[0]!.state).toBe('published');
  });
  it('quarantines foreign-account partial analytics instead of borrowing their metrics', () => expect(report([post(), post({ accountScope: 'foreign-account', provenance: { ...post().provenance, verified: false } })]).publications[0]!.state).toBe('unverified'));
  it('rejects impossible calendar dates', () => expect(validInstant('2026-02-30T00:00:00Z')).toBe(false));
  it('quarantines a conflicting experiment identity', () => expect(reconcileSocialPublications('alpha', [post(), post({ experimentId: 'foreign-experiment' })], 24).publications[0]!.state).toBe('unverified'));
  it('removes duplicate publications without summing their metrics twice', () => { const r = report([post(), post({ publicationId: 'duplicate-local' })]); expect(r.operations.states.published).toBe(1); expect(r.operations.duplicateReadbacksRemoved).toBe(1); });
  it('isolates brands and platforms/formats', () => { const r = report([post(), post({ brand: 'beta', publicationId: 'foreign' }), post({ publicationId: 'ig', platform: 'instagram', platformPostId: 'ig-1', localContentItemId: '22222222-2222-4222-8222-222222222222', format: 'video' })]); expect(r.cohorts).toHaveLength(2); expect(r.integrationGaps).toContain('foreign_brand:foreign'); });
  it('does not duplicate content-level attribution across publications', () => { const r = report([post({ metrics: { sessions: measurement(3) } }), post({ publicationId: 'second', platformPostId: 'platform-2', metrics: { sessions: measurement(3) } })]); expect(r.cohorts[0]!.families.acquisition!.sessions!.value).toBeNull(); });
  it('keeps an external correlation key separate from a missing local UUID', () => { const r=report([post({localContentItemId:null,externalCorrelationKey:'blotato:external',metrics:{sessions:measurement(3)}})]);expect(r.publications[0]!.localContentItemId).toBeNull();expect(r.publications[0]!.externalCorrelationKey).toBe('blotato:external');expect(r.cohorts[0]!.families.acquisition!.sessions!.value).toBeNull(); });
  it('refuses an external label in the local UUID field',()=>expect(report([post({localContentItemId:'external:blotato:1'})]).integrationGaps).toContain('invalid_local_content_uuid:local-a'));
  it('keeps provider and submission IDs explicit and separate', () => { const r = report([post()]); expect(r.publications[0]!.provenance.providerPublishedPostId).toBe('provider-published-7'); expect(r.publications[0]!.platformPostId).toBe('platform-1'); expect(r.publications[0]!.provenance.submissionId).toBe('submission-1'); });
  it('does not score scheduled posts as performance and emits real markdown lines', () => { const r = report([post({ state: 'scheduled', publishedAt: null })]); expect(r.cohorts).toHaveLength(0); expect(socialReportMarkdown(r)).toContain('\n## Operations\n'); });
});
