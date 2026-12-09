import path from 'node:path';
import { mkdirSync } from 'node:fs';
import { renderFoley, mixTimeline, tailFade, type FoleyCue } from './foley.js';
import { normaliseWav } from './pourBeatSound.js';
import { EVENTS as E, SECONDS } from './pipLightsOutBake.js';

/** The night kitchen: a fridge hum while the door is open, a ticking clock, steps, a hinge, a slam, then silence with chewing in it. No voice. */
export function lightsOutFoley(): FoleyCue[] {
  const c: FoleyCue[] = [];
  const at = (kind: FoleyCue['kind'], t: number, gain: number, seconds?: number) => c.push({ kind, at: t, gain, seconds });
  c.push({ kind: 'room', at: 0, gain: 0.3, seconds: SECONDS });
  for (let t = 0; t < 17; t += 5) at('hum', t, 0.16, 5.3);
  for (let t = 21; t < SECONDS; t += 5) at('hum', t, 0.14, 5.3);
  for (let t = 0.5; t < 17; t += 1) at('tick', t, 0.05);
  for (let i = 0; i < 9; i++) at('tock', i * 0.275 + 0.16, 0.1);
  at('whoosh', 3.35, 0.14); at('whoosh', 7.25, 0.12); at('gasp', 6.7, 0.4); at('plink', 6.78, 0.22);
  at('squeak', 7.98, 0.14); at('boing', E.push, 0.34); at('whoosh', 8.3, 0.22); at('gasp', 8.92, 0.4); at('thump', E.land, 0.5); at('squeak', 9.4, 0.2); at('squeak', 9.7, 0.14);
  for (const t of [10.98, 12.3, 13.5]) at('squeak', t, 0.16);
  for (const t of [11.3, 12.55, 13.76]) { at('clack', t, 0.26); at('thump', t + 0.02, 0.18); }
  at('creak', E.creak, 0.3, 0.8); at('creak', 15.7, 0.36, 0.9); at('gasp', 15.5, 0.36); at('creak', 16.3, 0.44, 0.9); at('riser', 16.1, 0.26, 1.0);
  at('thump', E.slam, 0.8); at('clack', E.slam + 0.03, 0.4); at('click', E.slam + 0.1, 0.2);
  [18.5, 18.95, 19.4, 19.8, 20.15, 20.45].forEach((t, i) => at('chew', t, 0.3 + 0.03 * i));
  at('clink', 19.2, 0.25); at('thump', 18.2, 0.2); at('pop', 20.7, 0.2);
  at('whoosh', E.popOpen, 0.34); at('thump', E.popOpen + 0.1, 0.3); at('ding', E.popOpen + 0.4, 0.14); at('tick', 22.7, 0.16);
  at('click', E.lightOn, 0.5); at('gasp', E.lightOn + 0.05, 0.5); at('thump', E.lightOn + 0.2, 0.3); at('swell', E.lightOn + 0.2, 0.12, 1.6);
  at('gulp', 25.9, 0.45); at('clink', E.forkIn, 0.3); at('slice', E.forkIn + 0.4, 0.14); at('ding', E.bite + 0.3, 0.18); at('gulp', 29.4, 0.2);
  return c;
}
export const LAST_WORD = 31.3;
export function renderLightsOutSound(dir: string): string {
  mkdirSync(dir, { recursive: true });
  const foley = renderFoley(path.join(dir, 'foley'), lightsOutFoley());
  const raw = mixTimeline({ inputs: foley.inputs, seconds: SECONDS, out: path.join(dir, 'episode-raw.wav'), lastWordEnd: LAST_WORD });
  return normaliseWav(raw, path.join(dir, 'episode.wav'));
}
void tailFade;
