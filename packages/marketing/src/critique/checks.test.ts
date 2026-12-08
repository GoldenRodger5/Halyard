import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { COVER, dashes, coverFrame, emptyLowerHalf, evaluateCoverFrame, evaluateDashes, evaluateFinalHold, evaluateFrameUse, findDashes, finalHold, frameUse, parseSilences } from './checks.js';

const dir = mkdtempSync(path.join(tmpdir(), 'critique-checks-'));
const mk = (name: string, args: string[]) => {
  const out = path.join(dir, name);
  execFileSync('nice', ['-n', '10', 'ffmpeg', '-v', 'error', '-y', ...args, '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'ultrafast', '-r', '30', '-c:a', 'aac', out]);
  return out;
};
const SIZE = 's=216x384:r=30';
const dashChars = { em: '—', en: '–' };

describe('finalHold (pure)', () => {
  it('parses silencedetect output, including a silence that never ends', () => {
    const s = parseSilences('[silencedetect @ 0x1] silence_start: 2.5\n[silencedetect @ 0x1] silence_end: 3.1 | silence_duration: 0.6\n[silencedetect @ 0x1] silence_start: 5.25');
    expect(s).toEqual([{ start: 2.5, end: 3.1 }, { start: 5.25 }]);
  });
  it('passes at exactly 1.0 s of trailing silence and fails below it', () => {
    expect(evaluateFinalHold(10, [{ start: 9 }]).passed).toBe(true);
    expect(evaluateFinalHold(10, [{ start: 9.2 }]).passed).toBe(false);
  });
  it('treats speech running to the file end as zero hold, and a mid-film silence as irrelevant', () => {
    const r = evaluateFinalHold(10, [{ start: 3, end: 4 }]);
    expect(r.passed).toBe(false);
    expect(r.detail).toContain('0.00 s of hold');
  });
  it('lets a later caption end override a quiet tail', () => {
    expect(evaluateFinalHold(10, [{ start: 5 }], 9.5).passed).toBe(false);
    expect(evaluateFinalHold(10, [{ start: 5 }], 8.5).passed).toBe(true);
  });
});

describe('coverFrame (pure)', () => {
  const flat = (v: number) => new Uint8Array(100).fill(v);
  const busy = () => Uint8Array.from({ length: 100 }, (_, i) => (i % 2 ? 40 : 200));
  it('fails a near-blank frame 0, passes a detailed steady one, fails a frame that is far from 0.5 s', () => {
    expect(evaluateCoverFrame(flat(240), flat(240)).passed).toBe(false);
    expect(evaluateCoverFrame(busy(), busy()).passed).toBe(true);
    const moved = Uint8Array.from(busy(), (v) => 255 - v);
    const r = evaluateCoverFrame(busy(), moved);
    expect(r.passed).toBe(false);
    expect(r.detail).toContain('mid-transition');
    expect(COVER.maxChange).toBe(40);
  });
});

describe('frameUse (pure)', () => {
  const W = 60, H = 120;
  const noisy = (seed: number) => Uint8Array.from({ length: W * H }, (_, i) => ((i * 2654435761 + seed * 97) >>> 0) % 256);
  const upperOnly = () => { const f = new Uint8Array(W * H).fill(230); f.set(noisy(1).subarray(0, W * 50), 0); return f; };
  it('measures the empty share of the lower half', () => {
    expect(emptyLowerHalf(noisy(3), W, H)).toBeLessThan(0.05);
    expect(emptyLowerHalf(upperOnly(), W, H)).toBeGreaterThan(0.9);
  });
  it('honours the 40 percent line: 60 percent empty fails, 25 percent empty passes', () => {
    // lower half is rows 60..119; keep the top `busyRows` of it noisy, the rest flat background
    const withBusyRows = (busyRows: number) => { const f = new Uint8Array(W * H).fill(230); f.set(noisy(5).subarray(0, W * (60 + busyRows)), 0); return f; };
    const sixtyEmpty = withBusyRows(24), quarterEmpty = withBusyRows(45);
    expect(emptyLowerHalf(sixtyEmpty, W, H)).toBeGreaterThan(0.5);
    expect(emptyLowerHalf(sixtyEmpty, W, H)).toBeLessThan(0.7);
    expect(evaluateFrameUse({ w: W, h: H, frames: [sixtyEmpty, sixtyEmpty] }).passed).toBe(false);
    expect(emptyLowerHalf(quarterEmpty, W, H)).toBeLessThan(0.35);
    expect(evaluateFrameUse({ w: W, h: H, frames: [quarterEmpty, quarterEmpty] }).passed).toBe(true);
  });
  it('fails when most sampled frames leave the lower half empty, passes when only a few do', () => {
    const empty = { w: W, h: H, frames: [upperOnly(), upperOnly(), upperOnly(), noisy(2)] };
    expect(evaluateFrameUse(empty).passed).toBe(false);
    const full = { w: W, h: H, frames: [noisy(1), noisy(2), noisy(3), upperOnly()] };
    expect(evaluateFrameUse(full).passed).toBe(true);
  });
});

describe('dashes (pure)', () => {
  it('finds em and en dashes with their line numbers, and ignores hyphens and minus signs', () => {
    const hits = findDashes(`one\ntwo ${dashChars.em} three\nfour-five − six\n7${dashChars.en}9`, 'post.txt');
    expect(hits.map((h) => h.line)).toEqual([2, 4]);
    expect(evaluateDashes([{ file: 'a', text: 'clean text - hyphen' }]).passed).toBe(true);
    expect(evaluateDashes([{ file: 'a', text: `bad ${dashChars.em}` }]).passed).toBe(false);
  });
});

describe('checks on synthetic MP4s', () => {
  let holdOk = '', holdBad = '', blank = '', steady = '', jump = '', fullFrame = '', topHeavy = '';
  beforeAll(() => {
    // 2 s of tone then 2 s of silence = 2 s hold; tone to the very end = 0 s hold
    holdOk = mk('hold-ok.mp4', ['-f', 'lavfi', '-i', `testsrc=${SIZE}:d=4`, '-f', 'lavfi', '-i', 'sine=f=440:d=2', '-af', 'apad', '-t', '4']);
    holdBad = mk('hold-bad.mp4', ['-f', 'lavfi', '-i', `testsrc=${SIZE}:d=4`, '-f', 'lavfi', '-i', 'sine=f=440:d=4', '-t', '4']);
    blank = mk('blank.mp4', ['-f', 'lavfi', '-i', `color=c=0xf2efe6:${SIZE}:d=2`, '-an']);
    // a still image held for 2 s: steady and detailed
    const still = path.join(dir, 'still.png');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'smptebars=s=216x384', '-frames:v', '1', still]);
    steady = mk('steady.mp4', ['-loop', '1', '-i', still, '-t', '2', '-an']);
    // detailed bars for 0.25 s, then an inverted-brightness pattern: frame 0 is mid-transition
    jump = mk('jump.mp4', ['-f', 'lavfi', '-i', `smptebars=${SIZE}:d=0.25`, '-f', 'lavfi', '-i', `color=c=white:${SIZE}:d=2`, '-filter_complex', '[0][1]concat=n=2:v=1:a=0,format=yuv420p', '-an']);
    fullFrame = mk('full.mp4', ['-f', 'lavfi', '-i', `testsrc2=${SIZE}:d=3`, '-an']);
    topHeavy = mk('top.mp4', ['-f', 'lavfi', '-i', `testsrc2=s=216x192:r=30:d=3`, '-vf', 'pad=216:384:0:0:color=0xefece4', '-an']);
  }, 60_000);

  it('finalHold passes with a quiet tail and fails when speech runs to the end', () => {
    expect(finalHold(holdOk).passed).toBe(true);
    const bad = finalHold(holdBad);
    expect(bad.passed).toBe(false);
    expect(bad.category).toBe('ending_clipped');
  });
  it('coverFrame fails a blank frame 0 and a mid-transition frame 0, passes a steady detailed one', () => {
    expect(coverFrame(blank).passed).toBe(false);
    expect(coverFrame(blank).detail).toContain('near-blank');
    expect(coverFrame(steady).passed).toBe(true);
    expect(coverFrame(jump).passed).toBe(false);
  });
  it('frameUse fails a film whose lower half is empty background and passes a full frame', () => {
    expect(frameUse(fullFrame).passed).toBe(true);
    const top = frameUse(topHeavy);
    expect(top.passed).toBe(false);
    expect(top.category).toBe('empty_frame_area');
  });
  it('dashes reads post.txt, narration-script.txt and the record, and passes a clean folder', () => {
    const clean = path.join(dir, 'clean'); mkdirSync(clean);
    writeFileSync(path.join(clean, 'post.txt'), 'Plain post. Half an egg.');
    writeFileSync(path.join(clean, 'narration-script.txt'), 'One line.\nAnother line.');
    expect(dashes(clean).passed).toBe(true);
    const dirty = path.join(dir, 'dirty'); mkdirSync(dirty);
    writeFileSync(path.join(dirty, 'post.txt'), 'Fine.');
    writeFileSync(path.join(dirty, 'narration-script.txt'), `A line ${dashChars.em} with a dash.`);
    writeFileSync(path.join(dirty, 'record.json'), JSON.stringify({ disclosures: { editorial: { visibleCopy: [`7${dashChars.en}9 min`] } } }));
    const r = dashes(dirty);
    expect(r.passed).toBe(false);
    expect(r.detail).toContain('narration-script.txt:1');
    expect(r.detail).toContain('record.json#visibleCopy:1');
  });
});
