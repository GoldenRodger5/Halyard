/** Re-run shared caption QC on immutable movie bytes; never re-render or edit a raw run. */
import { createHash } from 'node:crypto';
import { publicationDigest } from '@halyard/core/publicationApproval';
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { cueChecks } from './localNarration.js';
import { REPO_ROOT } from './runContext.js';
import { requireBrand, type BrandId } from './brandKit.js';
import { openStudio, qaFilmCaptions, type StudioRecord } from './studio.js';
import type { SocialCaptionCue } from '../video/SocialCaptions.js';
const sha=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex');
const words=(value:string)=>value.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export async function recheckCaptionRun(options:{brand:BrandId;runDir:string;propsFile:string;outDir:string;platform:string}) {
  const source=realpathSync(options.runDir),propsFile=realpathSync(options.propsFile),out=path.resolve(options.outDir);
  const inside=(file:string)=>{const r=path.relative(source,file);return r!=='' && r!=='..' && !r.startsWith(`..${path.sep}`) && !path.isAbsolute(r);};
  if (out===source || inside(out) || existsSync(out)) throw new Error('Choose a new QC directory outside the preserved source run.');
  if (!inside(propsFile)) throw new Error('Use original render props inside the preserved source run.');
  const raw=readFileSync(path.join(source,'record.json')),record=JSON.parse(raw.toString('utf8')) as StudioRecord;
  const receiptBytes=readFileSync(path.join(source,'render-receipt.json'));
  const receipt=JSON.parse(receiptBytes.toString('utf8')) as {propsSha256?:string;files?:Array<{file:string;sha256:string}>};
  const post=record.posts?.[options.platform];
  if (post?.kind!=='video' || post.media.length!==1) throw new Error('Caption recheck requires one existing video placement.');
  const movie=path.resolve(REPO_ROOT,post.media[0]!),movieBytes=readFileSync(movie),movieHash=sha(movieBytes);
  if (!receipt.files?.some(file=>path.resolve(REPO_ROOT,file.file)===movie && file.sha256===movieHash)) throw new Error('Original movie bytes changed or lack a render receipt.');
  const propsBytes=readFileSync(propsFile),propsHash=sha(propsBytes);
  const props=JSON.parse(propsBytes.toString('utf8')) as {frames:number;captions:SocialCaptionCue[]};
  // Existing producers hash JSON.stringify(props), while writeJson persists
  // pretty JSON. Bind those exact semantic bytes without mislabelling them as
  // an original file-byte hash; both identities remain in the new receipt.
  const compactPropsHash=sha(Buffer.from(JSON.stringify(props)));
  if (receipt.propsSha256 && receipt.propsSha256!==propsHash && receipt.propsSha256!==compactPropsHash) throw new Error('Original render props changed.');
  const propsBinding=receipt.propsSha256 ? (receipt.propsSha256===propsHash ? 'file_bytes' : 'compact_json') : 'legacy_alignment';
  const script=(record.disclosures?.editorial as {script?:Array<{text:string}>}|undefined)?.script;
  if (!script?.length || !Array.isArray(props.captions) || !props.captions.length || props.captions.length>200 || !Number.isInteger(props.frames) || props.frames<=0) throw new Error('Original script and complete bounded caption timeline are required.');
  if (words(props.captions.map(c=>c.text).join(' '))!==words(script.map(s=>s.text).join(' '))) throw new Error('Recheck cannot remove or rewrite original script words.');
  let end=0;
  for (const cue of props.captions) {
    if (!cue.text.trim() || !Number.isInteger(cue.start) || !Number.isInteger(cue.end) || cue.start<end || cue.end<=cue.start || cue.end>props.frames) throw new Error('Original caption timeline is invalid or overlapping.');
    end=cue.end;
  }
  // Older receipts omit props hashes. Preserve that limitation and compare their
  // saved alignment too, instead of pretending the hash existed at render time.
  const alignment=path.join(path.dirname(propsFile),'caption-alignment.json');
  if (!receipt.propsSha256 && (!existsSync(alignment) || JSON.stringify(JSON.parse(readFileSync(alignment,'utf8')).cues)!==JSON.stringify(props.captions))) throw new Error('Legacy props need matching original caption-alignment evidence.');
  mkdirSync(out,{recursive:true});
  const studio=openStudio('qa','caption-recheck',undefined,path.join(out,'_work'),{brand:requireBrand(options.brand,'recheck-captions'),brandMark:false});
  const fresh=await qaFilmCaptions(studio,movie,cueChecks(props.captions));
  const carried=record.qa.checks.filter(c=>!/^caption-\d+:/.test(c.id) && c.id!=='captions.qa_available');
  const coverage={id:'caption-recheck.coverage',passed:fresh.filter(c=>/^caption-\d+:still.text_readback$/.test(c.id)).length===props.captions.length,detail:`All ${props.captions.length} original cues checked on the unchanged movie.`,problems:[] as string[]};
  if (!coverage.passed) coverage.problems=['Some original cues were not checked.'];
  const checks=[...carried,...fresh,coverage];
  const readerFiles=['src/qa/image.ts','src/studio.ts','src/captionRecheck.ts'].map(file=>({file,sha256:sha(readFileSync(path.join(REPO_ROOT,'packages/marketing',file)))}));
  const value:StudioRecord={...record,made_at:record.made_at,posts:{[options.platform]:{...post,media:[movie]}},cost_usd:0,qa:{passed:checks.every(c=>c.passed),checks},disclosures:{...record.disclosures,captionRecheck:{parentRecord:path.join(source,'record.json'),parentRecordSha256:sha(raw),movieSha256:movieHash,propsSha256:propsHash,compactPropsSha256:compactPropsHash,originalPropsHashBinding:propsBinding,readerFiles,originalPropsHashBound:Boolean(receipt.propsSha256),originalQaPassed:record.qa.passed,originalFailures:record.qa.checks.filter(c=>!c.passed)},review:'Caption-only technical requalification; full-speed audiovisual, creative and owner publication approval remain outstanding.'}};
  const derived:StudioRecord={...value,id:`${record.id}-caption-recheck-v2-${publicationDigest(value).slice(0,20)}`};
  const result={schema:1,checkedAt:new Date().toISOString(),parentRecordSha256:sha(raw),renderReceiptSha256:sha(receiptBytes),movie:{file:movie,sha256:movieHash,bytes:movieBytes.length},props:{file:propsFile,sha256:propsHash,compactSha256:compactPropsHash,originalBinding:propsBinding,originalHashBound:Boolean(receipt.propsSha256)},readerFiles,originalChecks:record.qa.checks,carriedChecks:carried,freshChecks:fresh,coverage,passed:derived.qa.passed,publicationApproved:false};
  writeFileSync(path.join(out,'record.json'),`${JSON.stringify(derived,null,2)}\n`,{flag:'wx'});
  writeFileSync(path.join(out,'render-receipt.json'),receiptBytes,{flag:'wx'});
  writeFileSync(path.join(out,'caption-recheck.json'),`${JSON.stringify(result,null,2)}\n`,{flag:'wx'});
  return {record:derived,recordFile:path.join(out,'record.json'),receiptFile:path.join(out,'caption-recheck.json')};
}
