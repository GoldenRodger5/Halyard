import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import path from 'node:path';import {createHash} from 'node:crypto';
import {PexelsFootageClient} from '../../../packages/core/src/imagery/stockFootage.js';
const env=Object.fromEntries(readFileSync('/Users/isaacmineo/PROJECT_2025/Halyard/.env','utf8').split(/\r?\n/).filter(x=>x.startsWith('PEXELS_API_KEY=')).map(x=>[x.split('=')[0]!,x.slice(x.indexOf('=')+1).trim().replace(/^['"]|['"]$/g,'')]));
const client=new PexelsFootageClient(env.PEXELS_API_KEY);const dir='runs/_cache/motion-20261028';mkdirSync(dir,{recursive:true});
async function main(){const rows=[];for(const query of ['tuna salad','cooking steak butter','malt vinegar fish chips','barley grains cooking','baking powder spoon','refrigerator food']){const clips=await client.search(query,{want:2,minSeconds:7});for(const [i,c] of clips.entries()){const f=path.join(dir,`${query.replaceAll(' ','-')}-${i}.mp4`);const b=Buffer.from(await(await fetch(c.url)).arrayBuffer());writeFileSync(f,b);rows.push({...c,query,file:f,sha256:createHash('sha256').update(b).digest('hex'),reviewed:false});}console.log(JSON.stringify({query,clips:clips.length}));}writeFileSync('runs/2026-10-28/editorial/motion-candidates.json',JSON.stringify(rows,null,2));}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
