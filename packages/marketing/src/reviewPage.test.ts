import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('node:child_process',()=>({execFileSync:vi.fn()}));
import {buildReviewPage} from './reviewPage.js';
const temp=mkdtempSync(path.join(os.tmpdir(),'mk-review-'));
afterEach(()=>rmSync(temp,{recursive:true,force:true}));
describe('owner review inventory',()=>{it('retains all candidates when a later batch updates only one',()=>{
 const run=(id:string,version:string)=>{const dir=path.join(temp,id+version);mkdirSync(dir,{recursive:true});const media=path.join(dir,'fixture.mp4');writeFileSync(media,'video '+version);writeFileSync(path.join(dir,'record.json'),JSON.stringify({id,format:'list',summary:id+version,outputs:{video:media},sources:[],posts:{tiktok:{text:'Reviewed caption',media:[],platform:'tiktok',kind:'video'}}}));return dir;};
 const out=path.join(temp,'review'),a=run('one','v1'),b=run('two','v1');writeFileSync(path.join(b,'critique.json'),JSON.stringify({scores:{stop:6,stay:6,engage:6,human:6},samples:[],cringe:[],problems:[],first_impression:'Fixture',would_leave_at:'End',verdict:'revise'}));buildReviewPage([a,b],{title:'Review',outDir:out});buildReviewPage([run('one','v2')],{title:'Review',outDir:out});const html=readFileSync(path.join(out,'index.html'),'utf8');expect(html.match(/<article /g)).toHaveLength(2);expect(html).toContain('onev2');expect(html).toContain('twov1');expect(html).not.toContain('onev1');expect(html).toContain('Owner approval is required');expect(html.match(/<script>/g)).toHaveLength(1);
});});
