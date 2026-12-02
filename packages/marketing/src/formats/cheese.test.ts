import { describe, expect, it } from 'vitest';
import { CHEESE_SCRIPT, validateCheeseScript } from './cheese.js';
import { narrationTimeline } from '../localNarration.js';

describe('sourced cheese investigation', () => {
  it('keeps every factual scene sourced and the story in its independent long-form band', () => {
    expect(() => validateCheeseScript()).not.toThrow();
    const timeline = narrationTimeline(CHEESE_SCRIPT, CHEESE_SCRIPT.map(() => 2.5), { minSeconds: 65, maxSeconds: 90 });
    expect(timeline.frames / 30).toBeGreaterThanOrEqual(65); expect(timeline.frames / 30).toBeLessThanOrEqual(90);
  });
  it('refuses an unknown source or scene before production', () => {
    expect(() => validateCheeseScript([{ id: 'gas-1', sourceIds: ['unverified'] }])).toThrow(/Unsourced/);
    expect(() => validateCheeseScript([{ id: 'product-claim', sourceIds: ['study2015'] }])).toThrow(/unknown/);
  });
});
