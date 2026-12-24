import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks=vi.hoisted(()=>({qa:vi.fn(),open:vi.fn()}));
vi.mock('./studio.js',()=>({qaFilmCaptions:mocks.qa,openStudio:mocks.open,FPS:30,duration:vi.fn()}));
import { recheckCaptionRun } from './captionRecheck.js';
const hash=(b:Buffer|string)=>createHash('sha256').update(b).digest('hex');
function fixture() {
  const root=mkdtempSync(path.join(os.tmpdir(),'halyard-caption-recheck-')),run=path.join(root,'raw');mkdirSync(run);
  const movie=path.join(run,'video.mp4');writeFileSync(movie,'synthetic movie');
  const captions=[{start:0,end:30,text:'Pull one free.'},{start:30,end:60,text:'Then peel it.'}];
  const propsFile=path.join(run,'render-props.json'),props=JSON.stringify({frames:60,captions});writeFileSync(propsFile,props);
  const original={schema:1,id:'fixture',brand:'fixture',format:'video',made_at:'2026-12-01',outputs:{video:movie},posts:{tiktok:{kind:'video',media:[movie],text:'Exact original copy'}},assets:[],sources:[],claims:[],cost_usd:0,qa:{passed:false,checks:[{id:'audio.loudness',passed:true,detail:'Actual original audio check',problems:[]},{id:'caption-1:still.text_readback',passed:false,detail:'Original missed word',problems:['one']}]},disclosures:{editorial:{script:[{text:'Pull one free.'},{text:'Then peel it.'}]}}};
  writeFileSync(path.join(run,'record.json'),JSON.stringify(original));writeFileSync(path.join(run,'render-receipt.json'),JSON.stringify({propsSha256:hash(props),files:[{file:movie,sha256:hash('synthetic movie')}]}));
  return {root,run,movie,propsFile,original,options:{brand:'recipefix' as const,runDir:run,propsFile,outDir:path.join(root,'qc'),platform:'tiktok'}};
}
beforeEach(()=>{
  vi.clearAllMocks();mocks.open.mockReturnValue({dir:'unused-mock'});
  mocks.qa.mockResolvedValue([1,2].map(n=>({id:`caption-${n}:still.text_readback`,passed:true,detail:'Fresh actual-frame check fixture',problems:[]})));
});
describe('immutable all-caption technical recheck',()=>{
  it('checks every original cue, carries only unchanged noncaption QA and preserves original failures/bytes',async()=>{
    const f=fixture(),before=readFileSync(path.join(f.run,'record.json'));
    const result=await recheckCaptionRun(f.options);
    expect(mocks.qa).toHaveBeenCalledWith(expect.anything(),f.movie,[{from:0,frames:30,caption:'Pull one free.'},{from:30,frames:30,caption:'Then peel it.'}]);
    expect(result.record.qa.passed).toBe(true);
    expect(result.record.qa.checks.find(c=>c.id==='audio.loudness')).toEqual(f.original.qa.checks[0]);
    expect(readFileSync(path.join(f.run,'record.json'))).toEqual(before);
    expect(result.record.disclosures?.captionRecheck).toMatchObject({originalQaPassed:false,originalFailures:[{problems:['one']}]});
  });
  it('accepts existing compact-JSON receipts with pretty persisted props and still rejects semantic edits',async()=>{
    const f=fixture();const props=JSON.parse(readFileSync(f.propsFile,'utf8'));
    writeFileSync(f.propsFile,JSON.stringify(props,null,2));
    const result=await recheckCaptionRun(f.options);
    expect(result.record.qa.passed).toBe(true);
    expect(result.record.disclosures?.captionRecheck).toMatchObject({originalPropsHashBound:true,originalPropsHashBinding:'compact_json'});
    const changed=fixture();const different=JSON.parse(readFileSync(changed.propsFile,'utf8'));different.frames+=1;writeFileSync(changed.propsFile,JSON.stringify(different,null,2));
    await expect(recheckCaptionRun(changed.options)).rejects.toThrow(/props changed/);
  });
  it('repeats successful QC without record-byte drift and changes ID when parent metadata changes',async()=>{
    const f=fixture();const first=await recheckCaptionRun(f.options);
    const second=await recheckCaptionRun({...f.options,outDir:path.join(f.root,'second')});
    expect(readFileSync(first.recordFile)).toEqual(readFileSync(second.recordFile));
    const original=JSON.parse(readFileSync(path.join(f.run,'record.json'),'utf8'));original.summary='Metadata-only revision';writeFileSync(path.join(f.run,'record.json'),JSON.stringify(original));
    const changed=await recheckCaptionRun({...f.options,outDir:path.join(f.root,'changed')});
    expect(changed.record.id).not.toBe(first.record.id);
  });
  it('refuses changed movies, changed bound props or removed script words before QC',async()=>{
    const f=fixture();writeFileSync(f.movie,'edited');await expect(recheckCaptionRun(f.options)).rejects.toThrow(/movie bytes/);
    const p=fixture();writeFileSync(p.propsFile,'{}');await expect(recheckCaptionRun(p.options)).rejects.toThrow(/props changed/);
    const script=fixture();const raw=JSON.parse(readFileSync(path.join(script.run,'record.json'),'utf8'));raw.disclosures.editorial.script=[{text:'Different words'}];writeFileSync(path.join(script.run,'record.json'),JSON.stringify(raw));await expect(recheckCaptionRun(script.options)).rejects.toThrow(/script words/);
    expect(mocks.qa).not.toHaveBeenCalled();
  });
  it('never promotes incomplete rechecks or noncaption failures and refuses overwritten output',async()=>{
    const f=fixture();mocks.qa.mockResolvedValue([{id:'caption-1:still.text_readback',passed:true,detail:'Only one cue checked',problems:[]}]);
    expect((await recheckCaptionRun(f.options)).record.qa.passed).toBe(false);
    await expect(recheckCaptionRun(f.options)).rejects.toThrow(/new QC directory/);
    const audio=fixture();const raw=audio.original;raw.qa.checks[0]!.passed=false;writeFileSync(path.join(audio.run,'record.json'),JSON.stringify(raw));
    expect((await recheckCaptionRun(audio.options)).record.qa.passed).toBe(false);
  });
});
