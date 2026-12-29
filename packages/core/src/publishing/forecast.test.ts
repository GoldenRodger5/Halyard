import { describe, expect, it } from 'vitest';
import { forecastViews, quantile, settledBefore, type MeasuredPost } from './forecast.js';

const post = (views: number, day: number, over: Partial<MeasuredPost> = {}): MeasuredPost => ({
  id: `${over.accountId ?? 'a'}-${day}`, brand: 'one', platform: 'tiktok', accountId: 'a', category: 'story',
  publishedAt: `2026-12-${String(day).padStart(2, '0')}T12:00:00.000Z`, views, ...over,
});
const target = { platform: 'tiktok', accountId: 'a', category: 'story' };

describe('forecastViews', () => {
  it('says nothing rather than guess from two posts', () => {
    expect(forecastViews(target, [post(100, 1), post(120, 2)])).toBeNull();
  });

  it('uses the same kind of post on the same account first', () => {
    const f = forecastViews(target, [post(100, 1), post(110, 2), post(120, 3), post(9000, 4, { category: 'demo' })])!;
    expect(f.basis).toEqual({ by: 'category', posts: 3, best: 120 });
    expect(f.low).toBeLessThan(110);
    expect(f.high).toBeGreaterThan(120);
    expect(f.high).toBeLessThan(200);
  });

  it('falls back to the account, then the platform, and says so', () => {
    const account = [post(10, 1, { category: 'demo' }), post(12, 2, { category: 'tip' }), post(14, 3, { category: null })];
    expect(forecastViews(target, account)!.basis.by).toBe('account');
    const others = account.map((p) => ({ ...p, accountId: 'b' }));
    expect(forecastViews(target, others)!.basis.by).toBe('platform');
    expect(forecastViews({ ...target, platform: 'youtube' }, others)).toBeNull();
  });

  it('forgets an account’s silent first days', () => {
    const f = forecastViews(target, [0, 0, 0, 0, 90, 95, 100, 105, 110, 115].map((v, i) => post(v, i + 1)))!;
    expect(f.low).toBeGreaterThan(50);
    expect(f.basis.posts).toBe(6);
  });

  it('always leaves a range, even for posts nobody saw', () => {
    const f = forecastViews(target, [post(0, 1), post(0, 2), post(0, 3)])!;
    expect(f).toMatchObject({ low: 0, high: 3 });
  });

  it('does not mistake an unsorted list for recent posts', () => {
    const list = [0, 0, 0, 0, 90, 95, 100, 105, 110, 115].map((v, i) => post(v, i + 1));
    expect(forecastViews(target, [...list].reverse())).toEqual(forecastViews(target, list));
  });
});

it('counts a post only once its first day is over', () => {
  const list = [post(1, 1), post(2, 2)];
  expect(settledBefore(list, '2026-12-02T13:00:00.000Z').map((p) => p.views)).toEqual([1]);
});

it('finds quantiles between two values', () => {
  expect(quantile([0, 10], 0.5)).toBe(5);
  expect(quantile([7], 0.8)).toBe(7);
});
