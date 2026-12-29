import { createElement, Fragment } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { byType, lead, standout, typicalMiss } from './findings';
import type { RoomPost } from './types';

let n = 0;
const post = (category: string, firstDay: number | null, over: Partial<RoomPost> = {}): RoomPost => ({
  id: String(++n), brand: 'one', platform: 'tiktok', handle: 'one', status: 'published', at: `2026-12-01T00:00:${String(n % 60).padStart(2, '0')}.000Z`, title: null, caption: 'x', media: [], group: null,
  wide: false, seconds: null, category, pinComment: null, pinned: false, url: null, problem: null, verdict: '', note: '', views: firstDay, atLeast: false, likes: 0, firstDay, measuredAt: null, forecast: null, ...over,
});

describe('what is working', () => {
  it('leaves out posts whose first day is not over', () => {
    expect(byType([post('tip', 100), post('tip', null)])).toMatchObject([{ category: 'tip', posts: 1, usual: 100 }]);
  });
  it('calls a lead only when the gap is wide', () => {
    expect(lead(byType([post('tip', 120), post('demo', 100)]))!.clear).toBe(false);
    expect(lead(byType([post('tip', 519), post('demo', 45)]))).toMatchObject({ clear: true, first: { category: 'tip' } });
    expect(lead(byType([post('tip', 0), post('demo', 0)]))!.clear).toBe(false);
    expect(lead(byType([post('tip', 5)]))).toBeNull();
  });
  it('finds the post far above its own type, and none among ordinary ones', () => {
    expect(standout(byType([post('game', 90), post('game', 88), post('game', 776)]))!.best.firstDay).toBe(776);
    expect(standout(byType([post('game', 90), post('game', 120)]))).toBeNull();
  });
  it('keeps accounts apart', () => {
    expect(byType([post('tip', 1), post('tip', 9, { platform: 'youtube' })])).toHaveLength(2);
  });
});

it('measures a miss the same way whether the guess was high or low', () => {
  expect(typicalMiss([{ likely: 99, got: 49 }])).toBeCloseTo(2);
  expect(typicalMiss([{ likely: 49, got: 99 }])).toBeCloseTo(2);
  expect(typicalMiss([])).toBeNull();
});

describe('platform names', () => {
  // The ledger turns the provider's "twitter" into "x". The page once looked for "twitter" and showed X posts with no icon and pin instructions.
  it('knows every platform by the name the ledger stores', async () => {
    vi.stubGlobal('React', { createElement, Fragment });
    const { HOW_TO_PIN, PLATFORMS } = await import('./look');
    for (const p of ['tiktok', 'instagram', 'youtube', 'x']) {
      expect(PLATFORMS[p]).toBeTruthy();
      expect(HOW_TO_PIN[p]).toBeTruthy();
    }
  });
});
