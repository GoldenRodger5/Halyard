import {makeList} from '../../../packages/marketing/src/formats/list.js';
import {makeTransform} from '../../../packages/marketing/src/formats/transform.js';
const originalFetch=globalThis.fetch;
globalThis.fetch=(input,init)=>{const u=String(input instanceof Request?input.url:input);if(/api\.(openai|anthropic)\.com/.test(u)) throw new Error('Benchmark re-render must reuse cached assets: paid provider blocked');return originalFetch(input,init);};
async function main(){for(const id of ['hidden-dairy','hidden-gluten','kitchen-rules-wrong']){const r=await makeList(id,{voice:false,date:'2026-10-28-benchmark'});console.log(JSON.stringify({id:r.id,passed:r.qa.passed,failed:r.qa.checks.filter(c=>!c.passed)}));}const r=await makeTransform('tikka-dairy-free',{voice:false,date:'2026-10-28-benchmark'});console.log(JSON.stringify({id:r.id,passed:r.qa.passed,failed:r.qa.checks.filter(c=>!c.passed)}));}
main().catch(e=>{console.error(e);process.exitCode=1;});
