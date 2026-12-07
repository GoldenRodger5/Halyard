import { describe,it,expect } from 'vitest';
import { productionReviewFixture } from '../../../test/productionReviewFixture.js';
import { createGeneratedProductionReview,generatedProductionBinding,needsGeneratedProductionReview,requireGeneratedProductionReview } from './generatedProductionReview.js';
import type { PublicationSnapshot } from './publicationApproval.js';
const key='fixture-generated-review-key-at-least-32-bytes';
const item={id:'generated-a',product_id:'recipefix',account_id:'account-a',platform:'tiktok',format:'video',category:'education',title:'A clove',ai_components:['copy','voice'],generation_meta:{creative:{type:'trivia'}},screenplay:{shots:['reach','release']}};
const snapshot={payload:{item:{format:'video',body:'Exact caption',altText:'Exact alternative text'},disclosures:{requiresAiLabel:true}},media:[{id:'a',sha256:'a'.repeat(64),bytes:120},{id:'b',sha256:'b'.repeat(64),bytes:90}]} as unknown as PublicationSnapshot;
function packet(subject=item,current=snapshot) {
 const binding=generatedProductionBinding(subject,current),review=productionReviewFixture(binding.media,binding.moving);
 review.artifacts={concept:binding.concept,storyboard:binding.storyboard,rendered_scene:binding.rendered_scene,final_media:binding.final_media};
 for(const r of review.reviews) for(const stage of Object.keys(r.inputs)) r.inputs[stage as keyof typeof r.inputs]=review.artifacts[stage as keyof typeof review.artifacts];
 return createGeneratedProductionReview(subject,current,review,'owner@example.test',key);
}
describe('generated and legacy publication review parity',()=>{
 it('holds generated/media work while preserving truly manual text owner workflow',()=>{
  expect(needsGeneratedProductionReview({format:'text'})).toBe(false);
  for(const data of [{format:'video'},{format:'image'},{format:'text',ai_components:['copy']},{format:'text',idea_id:'idea'},{format:'text',generation_meta:{model:'legacy'}}]) expect(needsGeneratedProductionReview(data)).toBe(true);
  expect(()=>requireGeneratedProductionReview(null,item,snapshot,key)).toThrow(/four-stage/);
  expect(()=>requireGeneratedProductionReview(packet(),item,snapshot,key)).not.toThrow();
 });
 it('invalidates exact copy, disclosures, target, source, bytes and media ordering after independent review',()=>{
  const review=packet();
  for(const changed of [{...item,account_id:'account-b'},{...item,product_id:'another'},{...item,screenplay:{shots:['different']}}]) expect(()=>requireGeneratedProductionReview(review,changed,snapshot,key)).toThrow();
  for(const current of [{...snapshot,media:[...snapshot.media].reverse()},{...snapshot,media:[{...snapshot.media[0]!,bytes:121},snapshot.media[1]!]},{...snapshot,payload:{...snapshot.payload,item:{format:'video',body:'New caption'}}},{...snapshot,payload:{...snapshot.payload,disclosures:{requiresAiLabel:false}}}]) expect(()=>requireGeneratedProductionReview(review,item,current,key)).toThrow();
 });
 it('cannot turn a human audit label, unsigned packet, absent secret, self review or muted sampling into approval',()=>{
  const review=packet();
  expect(()=>requireGeneratedProductionReview({...review,reviewedBy:'other'},item,snapshot,key)).toThrow(/signature/);
  expect(()=>requireGeneratedProductionReview(review,item,snapshot,undefined)).toThrow(/signing key/);
  const binding=generatedProductionBinding(item,snapshot),p=productionReviewFixture(binding.media);
  p.reviews[0]!.reviewer=p.producer;
  expect(()=>createGeneratedProductionReview(item,snapshot,p,'owner@example.test',key)).toThrow(/producer/);
  p.reviews[0]!.reviewer='independent';p.reviews[3]!.scope='sampled_frames';
  expect(()=>createGeneratedProductionReview(item,snapshot,p,'owner@example.test',key)).toThrow(/full_playback/);
 });
 it('requires audiovisual scope for actual story/video/audio assets even when the declared format is a still',()=>{
  for(const current of [{...snapshot,payload:{...snapshot.payload,item:{format:'story',body:'Story'}}},{...snapshot,payload:{...snapshot.payload,item:{format:'carousel',body:'Still declaration'},assets:[{kind:'video'}]}},{...snapshot,payload:{...snapshot.payload,item:{format:'image',body:'Audio declaration'},assets:[{kind:'audio'}]}}]) expect(generatedProductionBinding(item,current).moving).toBe(true);
 });
 it('binds media-free generated text itself as complete content, without inventing audio',()=>{
  const textItem={...item,format:'text'},text={...snapshot,media:[],payload:{...snapshot.payload,item:{format:'text',body:'Exact native text'}}};
  expect(()=>requireGeneratedProductionReview(packet(textItem,text),textItem,text,key)).not.toThrow();
 });
});
