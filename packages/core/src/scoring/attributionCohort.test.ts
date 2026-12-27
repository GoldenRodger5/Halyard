import { describe, expect, it } from 'vitest';
import { attributionReadiness, buildAttributionQuery, fetchAttribution } from './attribution.js';
const config = (results: unknown[][]) => ({ host: 'https://fixture.invalid', apiKey: 'fixture', projectId: 'fixture', fetchImpl: (async () => new Response(JSON.stringify({ results }))) as typeof fetch });
const id = '11111111-1111-4111-8111-111111111111';
describe('exact product activation cohort', () => {
 it('asks for the same person and same first session intersection', () => { const sql = buildAttributionQuery('2026-12-20T00:00:00Z'); expect(sql).toContain('s.adapted and (s.saved or s.cooked)'); expect(sql).toContain('s.session_id = f.first_session'); expect(sql).toContain('argMin(properties.$session_id, timestamp)'); });
 it('never infers an intersection from marginal totals', async () => { const rows = await fetchAttribution(config([[id, 10, 2, 7, 6, 4, 1, 0]]), '2026-12-20T00:00:00Z'); expect(rows[0]!.activatedUsers).toBe(0); });
 it('holds legacy responses without the actual activation column', async () => { await expect(fetchAttribution(config([[id, 10, 2, 7, 6, 4, 1]]), '2026-12-20T00:00:00Z')).rejects.toThrow(/complete measured cohort/); });
 it('refuses null observations instead of manufacturing zeros', async () => { await expect(fetchAttribution(config([[id, 10, 2, 7, null, 4, 1, 0]]), '2026-12-20T00:00:00Z')).rejects.toThrow(/complete measured cohort/); });
 it('validates the timestamp before query interpolation', () => expect(() => buildAttributionQuery("2026-12-20'; select 1")).toThrow(/timezone/));
});

describe('integration gaps are not empty customer cohorts', () => {
 it('distinguishes unsupported product mappings from credentials', () => { const r=attributionReadiness({postsWithStampedLinks:1,attributionRowsSeen:0,postHogConfigured:true,productMapping:'unsupported'});expect(r.ready).toBe(false);expect(r.message).toContain('another brand'); });
 it('distinguishes unverified scope from missing measured rows', () => { expect(attributionReadiness({postsWithStampedLinks:1,attributionRowsSeen:0,postHogConfigured:true,productMapping:'unverified'}).message).toContain('scope is unverified'); });
});
