import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { mixTimeline, tailFade, TAIL_FADE_SECONDS, TAIL_RING_SECONDS } from './foley.js';

const meanDb = (wav: string, from: number, to: number): number => {
  const r = execFileSync('sh', ['-c', `ffmpeg -hide_banner -ss ${from} -t ${to - from} -i '${wav}' -af volumedetect -f null - 2>&1 | grep mean_volume`], { encoding: 'utf8' });
  return Number(/mean_volume: (-?[\d.]+|-inf) dB/.exec(r)?.[1] ?? '-120');
};

describe('mix tail', () => {
  it('names the fade from the last spoken word', () => {
    expect(tailFade(10)).toBe(`afade=t=out:st=${(10 + TAIL_RING_SECONDS).toFixed(3)}:d=${TAIL_FADE_SECONDS}`);
  });
  it('fades a sound that runs to the end of the file to silence before the final hold', () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'tail-'));
    const tone = path.join(dir, 'tone.wav');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=6', '-ar', '48000', tone]);
    const plain = mixTimeline({ inputs: [{ file: tone, at: 0, gain: 0.5 }], seconds: 6, out: path.join(dir, 'plain.wav') });
    const faded = mixTimeline({ inputs: [{ file: tone, at: 0, gain: 0.5 }], seconds: 6, out: path.join(dir, 'faded.wav'), lastWordEnd: 3 });
    expect(meanDb(plain, 4.6, 6)).toBeGreaterThan(-40);          // without the fade the sound runs to the cut
    expect(meanDb(faded, 4.6, 6)).toBeLessThan(-60);              // with it the last 1.4 s are silent
    expect(meanDb(faded, 0.5, 2.5)).toBeGreaterThan(-40);          // speech and foley before the last word are untouched
  });
});
