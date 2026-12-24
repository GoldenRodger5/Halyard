/** §581. One set of motion timings, and the rules that keep it one. */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { MOTION, STAGGER_LIMIT, motionAt, staggerDelay, wordTimes, type MotionJob } from './motionSystem.js';

const JOBS = Object.keys(MOTION) as MotionJob[];

describe('the motion system', () => {
  it.each(JOBS)('%s starts at rest and ends exactly on its target', (job) => {
    expect(motionAt(job, 0, 30)).toBe(0);
    expect(motionAt(job, 300, 30)).toBe(1);
  });

  it('lets only emphasis pass its target', () => {
    for (const job of JOBS) {
      const peak = Math.max(...Array.from({ length: 60 }, (_, f) => motionAt(job, f, 60)));
      if (job === 'emphasis') expect(peak).toBeGreaterThan(1.01);
      else expect(peak, job).toBeLessThanOrEqual(1);
      expect(peak, job).toBeLessThan(1.12);
    }
  });

  it('stops staggering a long list', () => {
    expect(staggerDelay(30)).toBe(staggerDelay(STAGGER_LIMIT));
  });

  it('lights every word in order, and finishes well before the beat does', () => {
    const words = 'After 1 hour, about 25 percent of it is still in the pan.'.split(' ');
    const times = wordTimes(words, 6);
    expect([...times].sort((a, b) => a - b)).toEqual(times);
    expect(times.at(-1)!).toBeLessThan(6 * 0.76);
  });

  /* The defect this replaced: over thirty hand-tuned springs for four jobs. */
  it.each(['narrative.tsx', 'narrativeScene.tsx', 'quiz.tsx', 'quizTemplates.tsx', 'compositions.tsx'])(
    '%s defines no spring of its own',
    (file) => {
      expect(readFileSync(path.join(__dirname, file), 'utf8')).not.toMatch(/\bspring\(/);
    },
  );
});
