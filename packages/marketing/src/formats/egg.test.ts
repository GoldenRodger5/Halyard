import { describe, expect, it } from 'vitest';
import { eggTimeline, EGG_SCRIPT } from './egg.js';

describe('narration-driven egg episode', () => {
  it('keeps actual speech inside each scene and preserves the complete 20–40-second narrative', () => {
    const measured = [2.3, 3.5, 2.1, 3.6, 3.1, 4.0, 4.1];
    const timeline = eggTimeline(measured);
    expect(timeline.frames / 30).toBeGreaterThanOrEqual(20);
    expect(timeline.frames / 30).toBeLessThanOrEqual(40);
    expect(timeline.beats.map((beat) => beat.id)).toEqual(['notice', 'panic', 'dodge', 'idea', 'mix', 'divide', 'relief']);
    timeline.beats.forEach((beat, i) => {
      expect(beat.caption).toBe(EGG_SCRIPT[i]!.text);
      expect(beat.frames / 30).toBeGreaterThan(measured[i]! + 0.3);
      if (i > 0) expect(beat.from).toBe(timeline.beats[i - 1]!.from + timeline.beats[i - 1]!.frames);
    });
    const last = timeline.beats.at(-1)!;
    expect(last.from + last.frames).toBe(timeline.frames);
  });
  it('refuses missing, invalid or oversized speech rather than clipping it to fit', () => {
    expect(() => eggTimeline([1])).toThrow(/measured/);
    expect(() => eggTimeline([1, 1, 1, Number.NaN, 1, 1, 1])).toThrow(/measured/);
    expect(() => eggTimeline([1, 1, 1, -1, 1, 1, 1])).toThrow(/measured/);
    expect(() => eggTimeline([8, 8, 8, 8, 8, 8, 8])).toThrow(/20–40/);
  });
});
