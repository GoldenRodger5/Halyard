import { describe, expect, it } from 'vitest';
import {
  LEARNING_WINDOW_HOURS,
  METRIC_WINDOWS_HOURS,
  REPORT_WINDOWS_HOURS,
  metricsDedupeKey,
  recordSnapshot,
} from './metricWindows.js';

describe('measurement windows', () => {
  it('poll at 1h, 6h, 24h, 72h and 7d, keeping the 1h job', () => {
    expect([...METRIC_WINDOWS_HOURS]).toEqual([1, 6, 24, 72, 168]);
  });

  it('score and learn from 24h, 72h and 7d only', () => {
    expect([...REPORT_WINDOWS_HOURS]).toEqual([24, 72, 168]);
    expect(LEARNING_WINDOW_HOURS).toBe(72);
  });

  it('keys one job per publication and window', () => {
    expect(metricsDedupeKey('pub-1', 24)).toBe('metrics:pub-1:24h');
    expect(metricsDedupeKey('pub-1', 168)).toBe('metrics:pub-1:168h');
  });
});

describe('recordSnapshot', () => {
  it('stores a metric the provider did not return as null with a reason, never 0', () => {
    const { values, reasons } = recordSnapshot({ impressions: 1200, likes: 44 });
    expect(values.impressions).toBe(1200);
    expect(values.likes).toBe(44);
    expect(values.saves).toBeNull();
    expect(values.watch_time_seconds).toBeNull();
    expect(reasons.saves).toBe('not_returned_by_provider');
    expect(reasons.watch_time_seconds).toBe('not_returned_by_provider');
    expect(reasons.impressions).toBeUndefined();
  });

  it('keeps a returned zero as zero, with no reason', () => {
    const { values, reasons } = recordSnapshot({ impressions: 900, saves: 0 });
    expect(values.saves).toBe(0);
    expect(reasons.saves).toBeUndefined();
  });

  it('treats NaN as not returned rather than storing it', () => {
    const { values, reasons } = recordSnapshot({ impressions: Number.NaN });
    expect(values.impressions).toBeNull();
    expect(reasons.impressions).toBe('not_returned_by_provider');
  });

  it('maps the camel-case snapshot onto the table columns', () => {
    const { values } = recordSnapshot({ videoViews: 7, watchTimeSeconds: 3, profileVisits: 2, linkClicks: 1 });
    expect(values.video_views).toBe(7);
    expect(values.watch_time_seconds).toBe(3);
    expect(values.profile_visits).toBe(2);
    expect(values.link_clicks).toBe(1);
  });
});
