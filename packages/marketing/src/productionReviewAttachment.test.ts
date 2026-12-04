import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { productionReviewFixture } from '../../../test/productionReviewFixture.js';
import { attachProductionReview } from './productionReviewAttachment.js';
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
function setup() {
  const root=mkdtempSync(path.join(os.tmpdir(),'halyard-review-attachment-')),run=path.join(root,'run');
  // A tiny synthetic fixture; never a playable production or real critique.
  const bytes=Buffer.from('fixture movie'),movie=path.join(root,'movie.mp4');writeFileSync(movie,bytes);
  const media=[{sha256:sha(bytes),bytes:bytes.length}],review=productionReviewFixture(media);
  const record={schema:1,id:'fixture',brand:'fixture',made_at:'2026-12-01',format:'video',posts:{tiktok:{kind:'video',platform:'tiktok',media:[movie],text:'Exact fixture copy'}},outputs:{video:movie},assets:[],sources:[],claims:[],qa:{passed:true,checks:[]},cost_usd:0,disclosures:{productionReview:{...review,reviews:review.reviews.slice(0,3)}}};
  mkdirSync(run);writeFileSync(path.join(run,'record.json'),JSON.stringify(record));writeFileSync(path.join(run,'render-receipt.json'),JSON.stringify({files:[{file:movie,sha256:sha(bytes)}]}));
  const manifest=path.join(root,'review.json');writeFileSync(manifest,JSON.stringify({review}));
  return {root,run,movie,manifest,review,media,record,options:{runDir:run,manifest,outDir:path.join(root,'derived'),platform:'tiktok'}};
}
describe('immutable post-render critique attachment',()=>{
  it('preserves raw records and media while attaching exact final creative acceptance without publication authority',()=>{
    const f=setup(),before=readFileSync(path.join(f.run,'record.json'));
    const result=attachProductionReview(f.options);
    expect(result.finalAccepted).toBe(true);
    expect(result.record.id).not.toBe(f.record.id);
    expect(result.record.posts.tiktok?.text).toBe('Exact fixture copy');
    for (const file of result.record.posts.tiktok!.media) {
      const asset=result.record.assets.find(a=>a.id===file);
      expect(asset).toMatchObject({id:f.movie,sha256:f.media[0]!.sha256});
      expect(asset?.provenance).toContain('parent record SHA256');
      expect(asset?.licence).toContain('not a rights grant');
    }
    expect(readFileSync(path.join(f.run,'record.json'))).toEqual(before);
    expect(JSON.parse(readFileSync(result.receiptFile,'utf8'))).toMatchObject({ownerPublicationApproval:false,media:f.media.map(m=>({...m,file:f.movie}))});
  });
  it('repeats the same input into a new directory with identical record bytes and binds metadata changes to a new ID',()=>{
    const f=setup();const first=attachProductionReview(f.options);
    const second=attachProductionReview({...f.options,outDir:path.join(f.root,'second')});
    expect(readFileSync(first.recordFile)).toEqual(readFileSync(second.recordFile));
    const original=JSON.parse(readFileSync(path.join(f.run,'record.json'),'utf8'));original.summary='Metadata-only revision';writeFileSync(path.join(f.run,'record.json'),JSON.stringify(original));
    const changed=attachProductionReview({...f.options,outDir:path.join(f.root,'changed')});
    expect(changed.record.id).not.toBe(first.record.id);
  });
  it('refuses conflicting output receipts instead of silently replacing their source or rights',()=>{
    const f=setup();const original=JSON.parse(readFileSync(path.join(f.run,'record.json'),'utf8'));
    original.assets=[{id:f.movie,sha256:'0'.repeat(64),licence:'Original restriction must be preserved',provenance:'Existing evidence'}];
    writeFileSync(path.join(f.run,'record.json'),JSON.stringify(original));
    expect(()=>attachProductionReview(f.options)).toThrow(/asset receipt conflicts/);
  });
  it('records honest final HOLD as a draft and never fabricates a rubric/audio pass',()=>{
    const f=setup();f.review.reviews[3]!.verdict='hold';f.review.reviews[3]!.scope='sampled_frames';delete f.review.reviews[3]!.scores;
    writeFileSync(f.manifest,JSON.stringify({review:f.review}));
    const result=attachProductionReview(f.options);
    expect(result.finalAccepted).toBe(false);expect(result.blockingReason).toContain('hold');
    expect(result.record.disclosures?.finalCreativeAcceptance).toBe('held');
  });
  it('rejects edited movie bytes, earlier critiques, missing final critique and overwritten output directories',()=>{
    const bytes=setup();writeFileSync(bytes.movie,'changed movie');expect(()=>attachProductionReview(bytes.options)).toThrow(/Original rendered media bytes/);
    const changed=setup();changed.review.reviews[0]!.findings=['Replaced original critique'];writeFileSync(changed.manifest,JSON.stringify({review:changed.review}));expect(()=>attachProductionReview(changed.options)).toThrow(/Earlier critiques/);
    const missing=setup();missing.review.reviews.pop();writeFileSync(missing.manifest,JSON.stringify({review:missing.review}));expect(()=>attachProductionReview(missing.options)).toThrow(/explicit final/);
    const old=setup();attachProductionReview(old.options);expect(()=>attachProductionReview(old.options)).toThrow(/Preserve existing/);
    expect(()=>attachProductionReview({...old.options,outDir:path.join(old.run,'derived')})).toThrow(/outside/);
  });
});
