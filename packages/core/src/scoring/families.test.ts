/**
 * Family scoring. Expected numbers are written out, never read from the
 * constants under test, and fixtures come from a factory so no test depends on
 * another having mutated a shared object.
 */
import { describe, expect, it } from 'vitest';
import {
  FAMILY_METRICS,
  METRIC_FAMILIES,
  coverageOf,
  scoreFamilies,
  scoreFamily,
  type FamilyInput,
} from './families.js';

function post(id: string, metrics: FamilyInput['metrics']): FamilyInput {
  return { contentItemId: id, metrics: { ...metrics } };
}

describe('the three families', () => {
  it('are exactly attention, loyalty and acquisition, each with its named metrics', () => {
    expect([...METRIC_FAMILIES]).toEqual(['attention', 'loyalty', 'acquisition']);
    expect([...FAMILY_METRICS.attention]).toEqual(['impressions', 'reach', 'videoViews', 'watchTimeSeconds']);
    expect([...FAMILY_METRICS.loyalty]).toEqual(['saves', 'shares', 'follows', 'comments']);
    expect([...FAMILY_METRICS.acquisition]).toEqual(['linkClicks', 'profileVisits', 'sessions']);
  });

  it('keep every metric in exactly one family', () => {
    const all = [
      ...FAMILY_METRICS.attention,
      ...FAMILY_METRICS.loyalty,
      ...FAMILY_METRICS.acquisition,
    ] as string[];
    expect(all.length).toBe(11);
    expect(new Set(all).size).toBe(11);
  });
});

describe('missing is not zero', () => {
  // 2,000 impressions each, so the rate per 1,000 is half the count.
  const cohort = () => [
    post('a', { impressions: 2000, saves: 10 }),
    post('b', { impressions: 2000, saves: null }),
    post('c', { impressions: 2000, saves: 30 }),
  ];

  it('excludes a post with no saves from the saves cohort instead of ranking it at zero', () => {
    const loyalty = scoreFamily('loyalty', cohort());
    const a = loyalty.scores.find((s) => s.contentItemId === 'a')!;
    const c = loyalty.scores.find((s) => s.contentItemId === 'c')!;
    // Rates 5 and 15 per 1,000. Percentile among TWO posts: 0.25 and 0.75.
    // Had the missing post been counted as a zero the population would be
    // [5, 0, 15] and `a` would sit at 0.5.
    expect(a.score).toBe(0.25);
    expect(c.score).toBe(0.75);
  });

  it('does not score the post that had nothing, and says why it is absent', () => {
    const loyalty = scoreFamily('loyalty', cohort());
    expect(loyalty.scores.map((s) => s.contentItemId)).toEqual(['a', 'c']);
    expect(loyalty.excluded).toEqual(['b']);
  });

  it('reports how many posts had each metric', () => {
    const loyalty = scoreFamily('loyalty', cohort());
    expect(loyalty.coverage.saves).toEqual({ measured: 2, of: 3 });
    expect(loyalty.coverage.shares).toEqual({ measured: 0, of: 3 });
  });

  it('treats a measured zero as a measurement', () => {
    const loyalty = scoreFamily('loyalty', [
      post('a', { impressions: 2000, saves: 0 }),
      post('b', { impressions: 2000, saves: 10 }),
    ]);
    const zero = loyalty.scores.find((s) => s.contentItemId === 'a')!;
    expect(zero.measured).toEqual(['saves']);
    expect(zero.score).toBe(0.25);
    expect(loyalty.coverage.saves).toEqual({ measured: 2, of: 2 });
  });

  it('records each missing metric with its reason on the post', () => {
    const loyalty = scoreFamily('loyalty', [
      post('a', { impressions: 2000, saves: 10 }),
      post('b', { impressions: 2000, saves: 30 }),
    ]);
    const a = loyalty.scores.find((s) => s.contentItemId === 'a')!;
    expect(a.missing).toEqual({
      shares: 'not_reported',
      follows: 'not_reported',
      comments: 'not_reported',
    });
  });

  it('cannot rate a loyalty count without exposure, and says so rather than scoring a raw count', () => {
    const loyalty = scoreFamily('loyalty', [
      post('a', { saves: 5 }),
      post('b', { impressions: 2000, saves: 10 }),
    ]);
    expect(loyalty.excluded).toEqual(['a']);
    const b = loyalty.scores.find((s) => s.contentItemId === 'b')!;
    expect(b.score).toBe(0.5);
  });

  it('falls back to video views as the exposure when impressions are not reported', () => {
    const loyalty = scoreFamily('loyalty', [
      post('a', { videoViews: 1000, saves: 10 }),
      post('b', { videoViews: 1000, saves: 30 }),
    ]);
    expect(loyalty.scores.map((s) => [s.contentItemId, s.score])).toEqual([
      ['a', 0.25],
      ['b', 0.75],
    ]);
  });

  it('flags low confidence when exposure is unknown or under 1,000', () => {
    const attention = scoreFamily('attention', [
      post('thin', { impressions: 400 }),
      post('solid', { impressions: 5000 }),
      post('blind', { watchTimeSeconds: 30 }),
    ]);
    const flag = (id: string) => attention.scores.find((s) => s.contentItemId === id)!.lowConfidence;
    expect(flag('thin')).toBe(true);
    expect(flag('solid')).toBe(false);
    expect(flag('blind')).toBe(true);
  });
});

describe('the families are never blended', () => {
  const base = () => [
    post('a', { impressions: 1000, saves: 10, linkClicks: 1 }),
    post('b', { impressions: 5000, saves: 10, linkClicks: 90 }),
    post('c', { impressions: 3000, saves: 300, linkClicks: 5 }),
  ];

  it('returns one separate result per family', () => {
    const result = scoreFamilies(base());
    expect(Object.keys(result).sort()).toEqual(['acquisition', 'attention', 'loyalty']);
    expect(result.attention.family).toBe('attention');
    expect(result.loyalty.family).toBe('loyalty');
    expect(result.acquisition.family).toBe('acquisition');
  });

  it('ranks the same posts differently in each family', () => {
    const result = scoreFamilies(base());
    const rank = (family: 'attention' | 'loyalty' | 'acquisition') =>
      [...result[family].scores].sort((x, y) => y.score - x.score)[0]!.contentItemId;
    expect(rank('attention')).toBe('b'); // most impressions
    expect(rank('loyalty')).toBe('c'); // 100 saves per 1,000
    expect(rank('acquisition')).toBe('b'); // 18 clicks per 1,000
  });

  it('does not move an attention score when only loyalty numbers change', () => {
    const before = scoreFamilies(base()).attention.scores.map((s) => [s.contentItemId, s.score]);
    const changed = base();
    changed[0]!.metrics.saves = 999;
    changed[1]!.metrics.linkClicks = 0;
    const after = scoreFamilies(changed).attention.scores.map((s) => [s.contentItemId, s.score]);
    expect(after).toEqual(before);
  });
});

describe('coverageOf', () => {
  it('counts how many of the given posts measured each metric of the family', () => {
    const rows = [
      { measured: ['saves', 'shares'] },
      { measured: ['saves'] },
      { measured: [] as string[] },
    ];
    expect(coverageOf('loyalty', rows)).toEqual({
      saves: { measured: 2, of: 3 },
      shares: { measured: 1, of: 3 },
      follows: { measured: 0, of: 3 },
      comments: { measured: 0, of: 3 },
    });
  });
});
