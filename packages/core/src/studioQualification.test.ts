import { productionReviewFixture } from '../../../test/productionReviewFixture.js';
import { describe, expect, it } from 'vitest';
import { createStudioQualification, requireStudioQualification, revalidateStudioQualification, studioQualificationProblems, type StudioQualification } from './studioQualification.js';
import { sealPublicationEvidence,type PublicationEvidenceWitness } from './publicationEvidence.js';
import { publicationDigest } from './publicationApproval.js';
import type { StudioImportEvidence } from './studioSourceReview.js';
const key = 'fixture-only-studio-qualification-key-at-least32';
const now = Date.parse('2026-12-03T12:00:00Z');
const source = (): StudioImportEvidence => ({ identity: 'original-egg', sha256: 'a'.repeat(64), media: [{ sha256: 'b'.repeat(64), bytes: 10 }], snapshot: { format: 'original-character-comedy', qa: { passed: true }, sources: [{url:'https://example.org/primary-fixture'}], disclosures:{productionReview:productionReviewFixture([{sha256:'b'.repeat(64),bytes:10}]),voiceSource:{manifestSha256:'e'.repeat(64),lines:[{id:'line',text:'An original kitchen joke.'}]},editorial:{scope:'original_education',hasProductPromotion:false,hasBrandMarks:false,scriptManifestSha256:'e'.repeat(64),script:[{id:'line',text:'An original kitchen joke.'}],visibleCopy:['Pip','Half an egg']},factMap:[{beat:'line',kind:'practical_fact',sourceIds:['fixture-reference']}]}, posts: { tiktok: { ai_voice: true } }, assets: [{ sha256: 'b'.repeat(64) }], claims: [] } });
const item = () => ({ id: 'item-a', product_id: 'recipefix', platform: 'tiktok', account_id: 'account-a', body: 'An original kitchen joke. #AIvoiceover', ai_components: ['voiceover'], requires_ai_label: true, disclosure_text: 'AI voiceover.', attached_asset_ids: ['movie-a'] });
const input = (): Parameters<typeof createStudioQualification>[0] => ({ media: [{ id: 'movie-a', sha256: 'b'.repeat(64), bytes: 10 }], publicCopy:{body:item().body,title:null,altText:null,hashtags:[],disclosure:item().disclosure_text,firstReplyLink:null,chapterTitles:[]}, rights: [{ subjectSha256: 'b'.repeat(64), licence: 'first_party_owned' as const, evidenceId: 'rights-document-a', evidenceSha256: 'c'.repeat(64), evidenceBytes: 100, commercialSocial: true as const, platforms: ['tiktok'], attribution: '', expiresAt: null }], claims: null, facts: [{sourceId:'fixture-reference',sourceUrl:'https://example.org/primary-fixture',scope:'cooking_reference',evidenceId:'fact-document-a',evidenceSha256:'d'.repeat(64),evidenceBytes:99}], owner: { id: 'owner-id', email: 'owner@example.test' }, acceptance: { fullPlayback: true as const, audio: true as const, factual: true as const, creative: true as const, noProductPromotion:true as const } });
describe('typed canonical Studio qualification', () => {
  it('binds actual source/output bytes, owner human acceptance and canonical disclosures', () => {
    const qualified = createStudioQualification(input(), item(), source(), key, now);
    expect(requireStudioQualification(qualified, item(), source(), key, {media:input().media,publicCopy:input().publicCopy}, now)).toEqual(qualified);
    expect(() => requireStudioQualification({ status: 'approved' }, item(), source(), key, {media:input().media,publicCopy:input().publicCopy}, now)).toThrow();
    const changed = { ...item(), body: 'Changed after review. #AIvoiceover' };
    expect(() => requireStudioQualification(qualified, changed, source(), key, {media:input().media,publicCopy:input().publicCopy}, now)).toThrow(/canonical|public-copy|changed/);
  });
  it('does not let source findings, conditional RF10, raw QA failures or system voice licences become clearance', () => {
    const s = source(); s.snapshot.intake = { sourceTier: 'conditional', sourceStatus: 'final (claim-gated)' };
    expect(() => createStudioQualification(input(), item(), s, key, now)).toThrow(/conditional/);
    const failed = source(); failed.snapshot.qa = { passed: false };
    expect(() => createStudioQualification(input(), item(), failed, key, now)).toThrow(/technical/);
    const restricted = source(); restricted.snapshot.disclosures = { voiceCommercialRights: 'Samantha personal/noncommercial only' };
    expect(() => createStudioQualification(input(), item(), restricted, key, now)).toThrow(/restricted/);
  });
  it('requires canonical synthetic voice labels and real listening, not a QA checkbox', () => {
    expect(studioQualificationProblems({ ...item(), ai_components: ['none'], requires_ai_label: false }, source()).join(' ')).toContain('synthetic voice');
    const missing = input(); missing.acceptance.audio = false as true;
    expect(() => createStudioQualification(missing, item(), source(), key, now)).toThrow(/listening/);
  });
  it('refuses changed output bytes, unproved components, expired grants and omitted CC BY credit', () => {
    const wrong = input(); wrong.media[0]!.sha256 = 'd'.repeat(64);
    expect(() => createStudioQualification(wrong, item(), source(), key, now)).toThrow(/byte hashes/);
    const expired = input(); expired.rights[0]!.expiresAt = '2026-12-02T00:00:00Z';
    expect(() => createStudioQualification(expired, item(), source(), key, now)).toThrow(/expire/);
    const credit = input(); credit.rights[0]!.licence = 'CC-BY-4.0'; credit.rights[0]!.attribution = 'Actual named authors';
    expect(() => createStudioQualification(credit, item(), source(), key, now)).toThrow(/credit/);
    expect(() => requireStudioQualification({ status: 'findings_only' } as unknown as StudioQualification, item(), source(), key, {media:input().media,publicCopy:input().publicCopy}, now)).toThrow();
  });
});

type FixtureDocument={id:string;product_id:string;kind:string;source_url:string;body:string;meta:{publication_witness:PublicationEvidenceWitness};collector:string;content_hash:string;superseded_by?:string};
describe('fresh Studio consumer attacks',()=>{
  function prepared(){
    const value=input();const docs=new Map<string,FixtureDocument>();
    for(const p of [...value.rights,...value.facts]){
      const rights='subjectSha256' in p;const body='Synthetic signed fixture; no real owner approval.';
      const witness=sealPublicationEvidence({productId:'recipefix',referenceId:rights?'fixture-owner':'fixture-reference',sourceUrl:rights?'urn:fixture:owner':'https://example.org/primary-fixture',kind:rights?'first_party_grant':'cooking_reference',observation:rights?'owner_grant':'registered_copy',observedAt:new Date(now).toISOString(),allowedLicences:rights?['first_party_owned']:[],...(rights?{subjects:[p.subjectSha256],owner:value.owner}:{})},body,key);
      const row={id:p.evidenceId,product_id:'recipefix',kind:'web_page',source_url:witness.sourceUrl,body,meta:{publication_witness:witness},collector:'fixture',content_hash:'f'.repeat(64)};
      p.evidenceSha256=publicationDigest(row);p.evidenceBytes=Buffer.byteLength(body);docs.set(p.evidenceId,row);
    }
    const qualified=createStudioQualification(value,item(),source(),key,now);
    const readers={evidence:async(id:string)=>docs.get(id)??null,claims:async()=>{throw new Error('No product claim exemption in this educational fixture.');}};
    return {qualified,value,docs,readers,current:{media:value.media,publicCopy:value.publicCopy}};
  }
  it('accepts an intact sealed fixture and denies missing/forged qualification',async()=>{
    const p=prepared();await expect(revalidateStudioQualification(p.qualified,item(),source(),key,p.current,p.readers,now)).resolves.toEqual(p.qualified);
    for(const q of [undefined,{...p.qualified,signature:'0'.repeat(64)}])await expect(revalidateStudioQualification(q,item(),source(),key,p.current,p.readers,now)).rejects.toThrow();
  });
  it('denies replaced bytes and drift on every emitted public-copy surface',async()=>{
    const p=prepared();await expect(revalidateStudioQualification(p.qualified,item(),source(),key,{...p.current,media:[{...p.value.media[0]!,sha256:'0'.repeat(64)}]},p.readers,now)).rejects.toThrow(/fresh execution/);
    for(const change of [{title:'New title'},{altText:'New alt'},{hashtags:['new']},{disclosure:'New disclosure'},{firstReplyLink:'https://example.org/new'},{chapterTitles:['New chapter']}])await expect(revalidateStudioQualification(p.qualified,item(),source(),key,{...p.current,publicCopy:{...p.current.publicCopy,...change}},p.readers,now)).rejects.toThrow(/public-copy/);
  });
  it('denies superseded, mutated and resealed replacement evidence',async()=>{
    for(const mutate of [(r:FixtureDocument)=>r.superseded_by='new-evidence',(r:FixtureDocument)=>r.body+='changed',(r:FixtureDocument)=>r.meta.publication_witness.signature='0'.repeat(64)]){
      const p=prepared();mutate(p.docs.values().next().value!);await expect(revalidateStudioQualification(p.qualified,item(),source(),key,p.current,p.readers,now)).rejects.toThrow(/evidence/);
    }
  });
  it('rechecks the current trusted claim source, including a new pin or paused claim',async()=>{
    const p=prepared();const s=source();s.snapshot.format='short-product-introduction';s.snapshot.claims=['core.feature'];const i={...item(),disclosure_text:'Recorded example. AI voiceover.'};
    const value={...p.value,publicCopy:{...p.value.publicCopy,disclosure:i.disclosure_text}};
    value.claims={productId:'recipefix',scope:'recorded_example',knowledgeCommit:'a'.repeat(40),claimsFileSha256:'c'.repeat(64),verifiedAt:new Date(now).toISOString(),claimIds:['core.feature'],copySha256:publicationDigest(value.publicCopy)};
    const qualified=createStudioQualification(value,i,s,key,now);const current={media:value.media,publicCopy:value.publicCopy};
    await expect(revalidateStudioQualification(qualified,i,s,key,current,{...p.readers,claims:async()=>({...value.claims!,knowledgeCommit:'b'.repeat(40)})},now)).rejects.toThrow(/current canonical/);
    await expect(revalidateStudioQualification(qualified,i,s,key,current,{...p.readers,claims:async()=>{throw new Error('Canonical product posts are paused.');}},now)).rejects.toThrow(/paused/);
  });
});
