import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync}from'node:fs';
import os from'node:os';import path from'node:path';
import{expect,it}from'vitest';import{buildReviewPage}from'./reviewPage.js';
it('does not call finished carousel, still and native text placements unfinished videos',()=>{
  const root=mkdtempSync(path.join(os.tmpdir(),'review-placement-kinds-'));
  try{
    const cases=[
      {id:'carousel',kind:'carousel',format:'original-character-comedy',outputs:{slides:['fixture.png']},label:'Rendered carousel'},
      {id:'poster',kind:'image',format:'short-product-introduction',outputs:{slides:['fixture.png']},label:'Rendered still poster'},
      {id:'native',kind:'text',format:'original-culinary-investigation',outputs:{},label:'Native text draft'},
      {id:'unfinished',kind:null,format:'original-character-comedy',outputs:{slides:['fixture.png']},label:'Storyboard stills · full render pending'},
      {id:'video',kind:'video',format:'original-character-comedy',outputs:{video:'fixture.mp4'},label:'<video controls'},
    ];
    const dirs=cases.map(c=>{const dir=path.join(root,c.id);mkdirSync(dir);writeFileSync(path.join(dir,'record.json'),JSON.stringify({schema:1,id:c.id,brand:'recipefix',format:c.format,summary:'Synthetic placement-kind fixture',outputs:c.outputs,posts:c.kind?{fixture:{platform:'x',kind:c.kind,text:'Fixture copy',media:[]}}:{},sources:[],claims:[],assets:[],qa:{passed:true,checks:[]},cost_usd:0,disclosures:{}}));return dir;});
    const html=readFileSync(buildReviewPage(dirs,{title:'Placement label regression',outDir:path.join(root,'review'),reuseMedia:true,relatedLinks:[{label:'Preserved prior gallery',href:'../prior/index.html'},{label:'Rejected script URL',href:'javascript:alert(1)'}]}),'utf8');
    expect(html).toContain('href="../prior/index.html"');expect(html).not.toContain('javascript:alert');
    for(const c of cases){const start=html.indexOf(`id="${c.id}"`);expect(start).toBeGreaterThan(0);const article=html.slice(start,html.indexOf('</article>',start));expect(article).toContain(c.label);if(c.id!=='unfinished')expect(article).not.toContain('full render pending');}
  }finally{rmSync(root,{recursive:true,force:true});}
});
