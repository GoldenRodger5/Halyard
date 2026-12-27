import { describe, expect, it, vi } from 'vitest';
const query = vi.hoisted(() => vi.fn());
vi.mock('./db',()=>({query}));
import { getSocialObservationReport } from './socialObservations.js';
const publishedAt='2026-12-01T00:00:00Z';
const row={id:'publication',content_item_id:'11111111-1111-4111-8111-111111111111',experiment_id:'experiment',format:'carousel',status:'published',platform_post_id:'public-post',permalink:'https://example.com/post',published_at:publishedAt,outcome:'published',raw_response:{halyardPublishedPost:{id:'provider-published',publishedAt,providerAccountId:'provider-own',platform:'instagram'}},submission_id:'submission',scheduled_at:null,platform:'instagram',account_scope:'account-own',provider_account_id:'provider-own',transport:'unified'};
describe('Numbers per-metric read model',()=>{
 it('keeps zero reach separate from absent destination activation',async()=>{
  query.mockResolvedValueOnce([row]).mockResolvedValueOnce([{publication_id:'publication',impressions:'0',collected_at:'2026-12-02T00:00:00Z',metric_reasons:{_observation:'measured',_retrieved_at:'2026-12-02T00:00:00Z'}}]).mockResolvedValueOnce([]);
  const r=await getSocialObservationReport('alpha',24);const f=r.cohorts[0]!.families;
  expect(f.reach!.impressions!.value).toBe(0);expect(f.activation!.activatedUsers!.value).toBeNull();expect(f.activation!.activatedUsers!.coverage.unavailable).toBe(1);
  expect(r.publications[0]!.provenance.providerPublishedPostId).toBe('provider-published');
  expect(query.mock.calls.every((call)=>call[1][0]==='alpha')).toBe(true);
 });
 it('holds legacy source-time provenance instead of showing false measured-zero',async()=>{
  query.mockResolvedValueOnce([row]).mockResolvedValueOnce([{publication_id:'publication',impressions:0,collected_at:'2026-12-02T00:00:00Z',metric_reasons:{}}]).mockResolvedValueOnce([]);
  const r=await getSocialObservationReport('alpha',24);expect(r.cohorts[0]!.families.reach!.impressions!.coverage.unavailable).toBe(1);
 });
 it('does not treat a scheduled draft as a measured publication',async()=>{
  query.mockResolvedValueOnce([{...row,id:null,outcome:null,status:'scheduled',scheduled_at:'2027-01-01T00:00:00Z',raw_response:null,platform_post_id:null,permalink:null}]).mockResolvedValueOnce([]).mockResolvedValueOnce([]);
  const r=await getSocialObservationReport('alpha',24);expect(r.operations.states.scheduled).toBe(1);expect(r.cohorts).toEqual([]);
 });
});
