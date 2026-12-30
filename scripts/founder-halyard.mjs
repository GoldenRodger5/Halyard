/** Existing Halyard owner tool. No provider write or upstream claim on the Mac. */
import { readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
const [op, file] = process.argv.slice(2);
if (!['status','handoff'].includes(op) || (op === 'handoff' && !file)) throw new Error('Usage: founder-halyard.mjs status | handoff PRIVATE_REQUEST.json');
const credential = join(homedir(),'Library/Application Support/Founder Growth/founder-executor-token');
if ((statSync(credential).mode & 0o077) !== 0) throw new Error('Executor credential permissions must be0600');
const token = readFileSync(credential,'utf8').trim();
const host = process.env.HALYARD_URL;
if (!host || !/^https:\/\/[^/?#\s@]+\/?$/.test(host)) throw new Error('HALYARD_URL must be the actual owned HTTPS deployment');
const url = host.replace(/\/$/,'')+'/api/founder-execution';
const r = await fetch(url,{method:op==='status'?'GET':'POST',redirect:'error',signal:AbortSignal.timeout(30000),
 headers:{authorization:'Bearer '+token,'content-type':'application/json'},...(op==='handoff'?{body:readFileSync(file,'utf8')}:{})});
if (!r.ok) throw new Error('Halyard intake HTTP '+r.status+'; reconcile exact ID before retrying.');
console.log(JSON.stringify(await r.json(),null,2));
