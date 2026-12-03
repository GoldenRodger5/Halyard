import {describe,expect,it} from 'vitest';
import {box,text,renderElement} from '@halyard/render';
import {qaSocialCaption} from './image.js';
async function frame(size=74,left=120,artefact=false){
  return(await renderElement(box({width:1080,height:1920,position:'relative',backgroundColor:'#F7F3EA'},
    box({position:'absolute',left:120,top:600},text('One crowded tray.',{fontFamily:'Inter',fontWeight:600,fontSize:74,color:'#171610'})),
    box({position:'absolute',left:120,top:1220},text('BEFORE: ONE CROWDED TRAY',{fontFamily:'Inter',fontWeight:600,fontSize:26,color:'#171610'})),
    box({position:'absolute',left,top:1310,width:780,height:140,backgroundColor:'#171610',padding:20},text('One crowded tray.',{fontFamily:'Inter',fontWeight:600,fontSize:size,color:'#FFFFFF'})),
    ...(artefact?[box({position:'absolute',left:120,top:400},text('undefined',{fontFamily:'Inter',fontWeight:600,fontSize:64,color:'#171610'}))]:[]),
  ),{aspectRatio:'9:16',size:{width:1080,height:1920}})).png;
}
describe('actual SocialCaptions text selector',()=>{
  it('measures the large caption instead of its small decorative duplicate',async()=>{
    const q=await qaSocialCaption(await frame(),['One crowded tray.'],'large-caption');expect(q.passed).toBe(true);expect(q.readBack[0]!.boxes.every(b=>b.y>=1290)).toBe(true);
  });
  it('rejects a genuinely small caption even when a large duplicate exists elsewhere',async()=>{
    const q=await qaSocialCaption(await frame(16),['One crowded tray.'],'small-caption');expect(q.passed).toBe(false);expect(q.checks.find(c=>c.id==='still.text_size')!.passed).toBe(false);
  });
  it('rejects a clipped caption instead of borrowing the complete outside duplicate',async()=>{
    const q=await qaSocialCaption(await frame(74,880),['One crowded tray.'],'clipped-caption');expect(q.passed).toBe(false);expect(q.checks.find(c=>c.id==='still.text_readback')!.passed).toBe(false);
  });
  it('still detects serialization defects outside the caption region',async()=>{
    const q=await qaSocialCaption(await frame(74,120,true),['One crowded tray.'],'scene-artefact');expect(q.checks.find(c=>c.id==='still.no_artefacts')!.passed).toBe(false);
  });
});
