import { execFileSync } from 'node:child_process';
import { readProductionReview } from '../productionReviewIntake.js';
import { requireFormatOwner, type BrandId } from '../brandKit.js';
import { planProduction } from '@halyard/core';
import { GARLIC_DIRECTION } from '../../video/sets/pipDirection.js';
import { studioFontAssets } from '../studioFonts.js';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { GARLIC_VISIBLE_COPY, type GarlicComedyProps } from '../../video/GarlicComedy.js';
import { cueChecks, narrationEvidence, prepareLocalNarration } from '../localNarration.js';
import { check,FPS,loudnessChecked,openStudio,probe,qaFilmCaptions,renderStills,renderVideo,writeJson,type StudioRecord } from '../studio.js';
import { socialCreativeReview } from './creativeReferences.js';
import { REPO_ROOT } from '../runContext.js';
export const GARLIC_SOURCE='https://extension.usu.edu/nutrition/research/garlic';
export const GARLIC_SCRIPT=[
  {id:'delivery',text:'The recipe said one clove.',minSeconds:3.1},
  {id:'confidence',text:'Pip brought the whole department.',minSeconds:3.6},
  {id:'struggle',text:'This meeting could have been a clove.',minSeconds:3.8},
  {id:'reveal',text:'A clove is one piece of the bulb.',minSeconds:4.1},
  {id:'peel',text:'Pull one free. Peel off its papery skin.',minSeconds:4.2},
  {id:'payoff',text:'One clove. Everyone else can go home.',minSeconds:3.7},
] as const;
const sha=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex');
/** A second episode uses the same Pip rig and existing narration/render/QC contracts. */
export const GARLIC_PRODUCTION_SOURCES = ["video/GarlicComedy.tsx", "video/GarlicPeelInsert.tsx", "video/characters/actionGrammar.ts", "video/sets/OverheadWorkbench.tsx", "video/characters/EggCharacter.tsx", "video/sets/KitchenSet.tsx", "video/sets/pipDirection.ts", "src/formats/garlic.ts", "src/localNarration.ts", "src/formats/creativeReferences.ts", "video/SocialCaptions.tsx", "src/studio.ts", "src/productionReviewIntake.ts", "video/kit.tsx", "video/premium/motion.ts"] as const;

export async function makeGarlicComedy(opts:{brand: BrandId; outDir:string;date?:string;stillsOnly?:boolean;scale?:number;narrationManifest?:string;reviewManifest?:string}):Promise<StudioRecord>{
  const brand = requireFormatOwner('garliccomedy', 'recipefix', opts.brand);
  const productionReview = opts.stillsOnly && !opts.reviewManifest ? undefined : readProductionReview(opts.reviewManifest, { episode: 'one-clove', script: GARLIC_SCRIPT, direction: GARLIC_DIRECTION, sourceFiles: GARLIC_PRODUCTION_SOURCES });
  const out=path.resolve(opts.outDir);if(existsSync(path.join(out,'record.json')))throw new Error('Preserve the existing episode; choose a new output directory.');mkdirSync(out,{recursive:true});
  const st=openStudio('original', 'one-clove', opts.date, path.join(out,'_work'), { brand, brandMark: false });
  const narration=await prepareLocalNarration(st,GARLIC_SCRIPT,{minSeconds:20,maxSeconds:40},{narrationManifest:opts.narrationManifest,captions:{maxWords:7,commaBreak:false}});
  const props:GarlicComedyProps={direction:GARLIC_DIRECTION,beats:narration.beats,frames:narration.frames,audio:narration.audio,captions:narration.captions};
  const keyFrames=narration.beats.map(b=>b.from+Math.min(b.frames-1,Math.round(b.frames*.6)));
  writeJson(path.join(st.dir,'render-props.json'),props);
  const stills=await renderStills(st,'GarlicClove',props as unknown as Record<string,unknown>,keyFrames,'garlic',{scale:opts.scale??.5,outDir:out});
  const video=opts.stillsOnly?undefined:await renderVideo(st,'GarlicClove',props as unknown as Record<string,unknown>,narration.frames,'one-clove',{outDir:out,audio:'normalise',crf:17});
  const metadata=video?probe(video):null,loud=video?loudnessChecked(video):null;
  const checks=[check('duration.band',narration.frames>=20*FPS&&narration.frames<=40*FPS,`${narration.frames/FPS}s`),check('delivery.video',Boolean(metadata&&metadata.width===1080&&metadata.height===1920&&metadata.audio),'Full 1080×1920 video/audio required; stills alone are not delivery.'),check('audio.loudness',Boolean(loud&&Math.abs(loud.lufs+14)<=1&&loud.peak<=-1.5),loud?`${loud.lufs}LUFS,${loud.peak}dBTP`:'pending')];
  if(video)checks.push(...await qaFilmCaptions(st,video,cueChecks(narration.captions)));
  const voices=narrationEvidence(st,narration.voiceImport,'audio/narration.wav');
  const files=GARLIC_PRODUCTION_SOURCES;
  const assets=files.map(file=>({id:file,sha256:sha(readFileSync(path.join(REPO_ROOT,'packages/marketing',file))),licence:'first-party original source; Inter/Lilita One SIL OFL fonts',provenance:'Original Pip episode, reusable character joints/expressions and authored garlic/cart movement.'}));
  const script=GARLIC_SCRIPT.map(l=>({id:l.id,text:l.text}));
  const record:StudioRecord={schema:1,id:st.id,brand,format:'original-character-comedy',summary:'Pip and the garlic department: one clove versus a whole bulb.',made_at:new Date().toISOString(),outputs:{video,slides:stills},posts:video?{tiktok:{platform:'tiktok',kind:'video',media:[video],text:'One clove. Pip brought the whole department. Original kitchen comedy and a practical garlic distinction. Synthetic narration. #AIvoiceover',ai_voice:true}}:{},sources:[{id:'garlicClove',name:'Utah State University Extension — Garlic',url:GARLIC_SOURCE,quote:'Garlic is a bulb of separate cloves; remove the papery skin from the clove.'}],claims:[],assets:[...studioFontAssets(st),...assets,...voices.assets],qa:{passed:checks.every(c=>c.passed),checks},cost_usd:0,disclosures:{productionReview,productionPlan:planProduction({channel:'short_video',media:'video',sourced:true}),...voices.disclosures,creativeReview:socialCreativeReview('garlic'),refinement:'Actual Chikn seek-samples: face+cookie at0/2s, reverse hand/prop5s, functional stove9s, physical hand-to-mouth payoff13/17s. Applied original Pip cart inertia/brace, plate-work close shot, hand-target skin action and whole-bulb exit. No copied artwork/character; audio not heard, refreshed player stalled0:00. Physical1 failures and physical2 still acceptance retained, not full-motion approval.',imagery:'Original Pip rig, garlic props and physical movement; no footage, copied creator artwork or product UI.',commercial:'No product logo, feature claim or CTA in this original comedy.',factMap:script.map(l=>({beat:l.id,kind:['reveal','peel'].includes(l.id)?'practical_fact':'original_fiction',sourceIds:['reveal','peel'].includes(l.id)?['garlicClove']:[]})),editorial:{scope:'original_education',hasProductPromotion:false,hasBrandMarks:false,scriptManifestSha256:narration.voiceImport?.manifestSha256??'',script,visibleCopy:[...GARLIC_VISIBLE_COPY,...script.map(l=>l.text)]},review:'Human normal-speed playback, listening, factual/creative and exact publication approval remain open.'}};
  writeJson(path.join(out,'record.json'),record);writeJson(path.join(st.dir,'record.json'),record);
  writeJson(path.join(out,'render-receipt.json'),{sourceHead:execFileSync('git',['-C',REPO_ROOT,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),propsSha256:sha(Buffer.from(JSON.stringify(props))),sourceFiles:assets,assets:record.assets,frames:narration.frames,keyFrames,narrationManifestSha256:narration.voiceImport?.manifestSha256,files:[...stills,...(video?[video]:[])].map(file=>({file,sha256:sha(readFileSync(file))})),fullPlaybackApproval:false});
  return record;
}
