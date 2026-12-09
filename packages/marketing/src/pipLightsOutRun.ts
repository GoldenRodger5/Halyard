/* eslint-disable no-console -- local-only pilot script run by hand: stdout is its interface */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { buildBake } from './pipLightsOutBake.js';
const out = process.argv[2];
if (!out) throw new Error('usage: tsx pipLightsOutRun.ts <dir>');
mkdirSync(out, { recursive: true });
const bake = buildBake();
writeFileSync(path.join(out, 'bake.json'), JSON.stringify(bake));
console.log('frames', bake.frames.length);
