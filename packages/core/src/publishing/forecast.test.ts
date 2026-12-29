import { describe, expect, it } from 'vitest';
import { forecastViews, settledBefore, weightedMedian, type MeasuredPost } from './forecast.js';

const post = (views: number, day: number, over: Partial<MeasuredPost> = {}): MeasuredPost => ({
  id: `${over.accountId ?? 'a'}-${day}`, brand: 'one', platform: 'tiktok', accountId: 'a', category: 'story', seconds: 30,
  publishedAt: `2026-12-${String(day).padStart(2, '0')}T12:00:00.000Z`, views, ...over,
});
const target = { platform: 'tiktok', accountId: 'a', category: 'story', seconds: 30 };
const AT = '2026-12-12T12:00:00.000Z';
const guess = (earlier: MeasuredPost[], over: Partial<typeof target> = {}) => forecastViews({ ...target, ...over }, earlier, AT);

describe('forecastViews', () => {
  it('says nothing rather than guess from one post', () => {
    expect(guess([])).toBeNull();
    expect(guess([post(100, 1)])).toBeNull();
  });

  it('gives a likely number inside a range that is never wider than about three to one', () => {
    const f = guess([80, 95, 100, 105, 120].map((v, i) => post(v, i + 5)))!;
    expect(f.likely).toBeGreaterThanOrEqual(95);
    expect(f.likely).toBeLessThanOrEqual(110);
    expect(f.low).toBeLessThan(f.likely);
    expect(f.high / f.low).toBeLessThan(2.2);
    const wild = guess([5, 90, 20, 200, 8, 60].map((v, i) => post(v, i + 5)))!;
    expect(wild.high / wild.low).toBeLessThan(3.6);
  });

  it('separates short films from long ones', () => {
    const earlier = [post(500, 8, { seconds: 22 }), post(130, 9, { seconds: 23 }), post(7, 10, { seconds: 74 }), post(8, 11, { seconds: 80 })];
    expect(guess(earlier, { seconds: 22 })!.likely).toBeGreaterThan(80);
    expect(guess(earlier, { seconds: 75 })!.likely).toBeLessThan(25);
  });

  it('does not let one lucky post set the guess', () => {
    const f = guess([post(519, 10), post(40, 9, { category: 'demo' }), post(50, 11, { category: 'tip' })])!;
    expect(f.likely).toBeGreaterThan(50);
    expect(f.likely).toBeLessThan(260);
    expect(f.basis).toMatchObject({ by: 'like', like: [519] });
  });

  it('names a post that took off, and keeps it out of the likely number', () => {
    const f = guess([90, 95, 100, 776, 98].map((v, i) => post(v, i + 5)))!;
    expect(f.likely).toBeLessThan(120);
    expect(f.basis.jump).toEqual({ posts: 1, of: 5, least: 776 });
  });

  it('forgets an account’s silent first days', () => {
    expect(guess([0, 0, 0, 0, 90, 95, 100, 105].map((v, i) => post(v, i + 1)))!.likely).toBeGreaterThan(60);
  });

  it('starts a new account below the others, and meets its first result halfway', () => {
    const others = [100, 100, 100, 100].map((v, i) => post(v, i + 7, { accountId: 'b' }));
    expect(guess(others)).toMatchObject({ likely: 50, basis: { by: 'platform', like: [] } });
    const f = guess([...others, post(10, 11)])!;
    expect(f.basis).toMatchObject({ by: 'single', like: [10] });
    expect(f.likely).toBeGreaterThan(20);
    expect(f.likely).toBeLessThan(50);
    expect(guess(others, { platform: 'youtube' })).toBeNull();
  });

  it('always leaves a range, even for posts nobody saw', () => {
    expect(guess([post(0, 1), post(0, 2), post(0, 3)])).toMatchObject({ likely: 0, low: 0, high: 2 });
  });

  it('does not depend on the order of the list', () => {
    const list = [0, 5, 90, 95, 100, 105].map((v, i) => post(v, i + 1));
    expect(guess([...list].reverse())).toEqual(guess(list));
  });
});

it('counts a post only once its first day is over', () => {
  const list = [post(1, 1), post(2, 2)];
  expect(settledBefore(list, '2026-12-02T13:00:00.000Z').map((p) => p.views)).toEqual([1]);
});

it('weighs a median', () => {
  expect(weightedMedian([[1, 1], [2, 1], [100, 1]])).toBe(2);
  expect(weightedMedian([[1, 1], [2, 1], [100, 5]])).toBe(100);
});
