import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { mixTimeline, renderFoley, tailFade, TAIL_FADE_SECONDS, TAIL_RING_SECONDS } from './foley.js';
import { tmpDir } from './critique/tmpDirs.js';

const meanDb = (wav: string, from: number, to: number): number => {
  const r = execFileSync('sh', ['-c', `ffmpeg -hide_banner -ss ${from} -t ${to - from} -i '${wav}' -af volumedetect -f null - 2>&1 | grep mean_volume`], { encoding: 'utf8' });
  return Number(/mean_volume: (-?[\d.]+|-inf) dB/.exec(r)?.[1] ?? '-120');
};

describe('mix tail', () => {
  it('names the fade from the last spoken word', () => {
    expect(tailFade(10)).toBe(`afade=t=out:st=${(10 + TAIL_RING_SECONDS).toFixed(3)}:d=${TAIL_FADE_SECONDS}`);
  });
  it('fades a sound that runs to the end of the file to silence before the final hold', () => {
    const dir = tmpDir('tail-');
    const tone = path.join(dir, 'tone.wav');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=6', '-ar', '48000', tone]);
    const plain = mixTimeline({ inputs: [{ file: tone, at: 0, gain: 0.5 }], seconds: 6, out: path.join(dir, 'plain.wav') });
    const faded = mixTimeline({ inputs: [{ file: tone, at: 0, gain: 0.5 }], seconds: 6, out: path.join(dir, 'faded.wav'), lastWordEnd: 3 });
    expect(meanDb(plain, 4.6, 6)).toBeGreaterThan(-40);          // without the fade the sound runs to the cut
    expect(meanDb(faded, 4.6, 6)).toBeLessThan(-60);              // with it the last 1.4 s are silent
    expect(meanDb(faded, 0.5, 2.5)).toBeGreaterThan(-40);          // speech and foley before the last word are untouched
  });
});

describe('held foley', () => {
  it('hum holds at level for the requested duration and only fades in its last 0.4 s', () => {
    const dir = tmpDir('hum-');
    const { inputs } = renderFoley(dir, [{ kind: 'hum', at: 0, seconds: 6 }]);
    const wav = inputs[0]!.file;
    const seconds = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav], { encoding: 'utf8' }));
    expect(seconds).toBeCloseTo(6, 1);
    const early = meanDb(wav, 0.5, 1.5);
    const late = meanDb(wav, 4.5, 5.5);
    expect(early).toBeGreaterThan(-20);                 // audible, not a fading blip
    expect(Math.abs(late - early)).toBeLessThan(1.5);   // steady: still at level a second before the end
    expect(meanDb(wav, 5.9, 6)).toBeLessThan(late - 6); // and it does fade at the very end
  });
});
