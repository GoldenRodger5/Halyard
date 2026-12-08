import {describe,it,expect,vi,afterEach} from 'vitest';
import type {Pool} from 'pg';
import {assertStudioPublication} from './publicationSource.js';
import {createGeneratedProductionReview,generatedProductionBinding} from '../../../packages/core/src/generatedProductionReview.js';
import {productionReviewFixture} from '../../../test/productionReviewFixture.js';
import type {PublicationSnapshot} from '@halyard/core/publicationApproval';
const key='fixture-generated-publication-key-at-least-32-bytes';
const item={id:'item',product_id:'recipefix',account_id:'account',platform:'instagram',format:'story',title:'One clove',ai_components:['copy'],generation_meta:{model:'legacy-model'}};
const snapshot={payload:{item:{format:'story',body:'Exact story'},assets:[{id:'movie',kind:'video'}],disclosures:{}},media:[{id:'movie',sha256:'a'.repeat(64),bytes:100}]} as unknown as PublicationSnapshot;
afterEach(()=>vi.unstubAllEnvs());
describe('shared exact preview and worker production evidence consumer',()=>{
 it('holds legacy generated and manual media without a qualified receipt before any provider operation',async()=>{
  const query=vi.fn().mockResolvedValue({rows:[]});
  await expect(assertStudioPublication({query} as unknown as Pool,item,snapshot)).rejects.toThrow(/four-stage/);
  await expect(assertStudioPublication({query} as unknown as Pool,{id:'masked',format:'text'},snapshot)).rejects.toThrow(/four-stage/);
  expect(query.mock.calls[0]?.[0]).toContain("actor='human'");
  await expect(assertStudioPublication({query} as unknown as Pool,{...item,ai_components:[],generation_meta:{}},snapshot)).rejects.toThrow(/four-stage/);
 });
 it('consumes exact signed four-stage evidence and refuses a stale signed source',async()=>{
  vi.stubEnv('HALYARD_PUBLICATION_APPROVAL_KEY',key);
  const binding=generatedProductionBinding(item,snapshot),review=productionReviewFixture(binding.media,binding.moving);
  review.artifacts={concept:binding.concept,storyboard:binding.storyboard,rendered_scene:binding.rendered_scene,final_media:binding.final_media};
  for(const r of review.reviews) for(const k of Object.keys(r.inputs)) r.inputs[k as keyof typeof r.inputs]=review.artifacts[k as keyof typeof review.artifacts];
  const receipt=createGeneratedProductionReview(item,snapshot,review,'owner@example.test',key);
  const db={query:vi.fn().mockResolvedValue({rows:[{detail:{review:receipt}}]})} as unknown as Pool;
  await expect(assertStudioPublication(db,item,snapshot)).resolves.toBeUndefined();
  await expect(assertStudioPublication(db,{...item,account_id:'wrong'},snapshot)).rejects.toThrow();
 });
 it('leaves truly manual text to existing exact owner approval controls',async()=>{
  const query=vi.fn();await expect(assertStudioPublication({query} as unknown as Pool,{id:'manual',format:'text',generation_meta:{publication_review_request:{}}},{...snapshot,media:[],payload:{...snapshot.payload,assets:[]}})).resolves.toBeUndefined();expect(query).not.toHaveBeenCalled();
 });
});
