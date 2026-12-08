import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import type { Studio } from './studio.js';
/** Actual staged font bytes are separate licensed components, not first-party code. */
export function studioFontAssets(studio: Studio) {
  return ['Inter-Regular.woff','Inter-SemiBold.woff','InstrumentSerif-Regular.ttf','LilitaOne.woff2'].map(file=>({
    id:path.join(studio.pub,'fonts',file),sha256:createHash('sha256').update(readFileSync(path.join(studio.pub,'fonts',file))).digest('hex'),
    licence:'SIL-OFL-1.1',provenance:`Actual staged font ${file}; existing licensed font assets, not a first-party ownership claim.`,
  }));
}
