import type { RfScene } from './RfProduct.js';

/** Layout constants shared by the scene types and the caption placement. */
export const LAYOUT = { kickerY: 250, capTop: 300, capTopUnderHead: 560, capTopEnd: 1370, windowTop: 530, windowTopUnderHead: 800, contentTop: 540, left: 60, width: 900 } as const;
/** Where the caption plate goes for the scene that is on screen when the cue starts. */
export const captionTopFor = (s: RfScene | undefined): number => !s ? LAYOUT.capTop : s.kind === 'end' && !s.strip ? (s.capTop ?? LAYOUT.capTopEnd) : s.kind === 'shot' && (s.head || s.pair) ? LAYOUT.capTopUnderHead : LAYOUT.capTop;

