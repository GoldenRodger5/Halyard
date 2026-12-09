import { describe, expect, it } from 'vitest';
import { metricsDedupeKey, planMetricWindows } from './metricWindows.js';

const PUBLISHED = new Date('2026-12-01T10:00:00.000Z');
describe('planMetricWindows anchors every window to the verified publication time', () => {
  it('schedules every window when the post is only just recorded', () => {
    const plan = planMetricWindows('pub-1', PUBLISHED, new Date('2026-12-01T10:30:00.000Z'));
    expect(plan.passed).toEqual([]);
    expect(plan.due.map((w) => [w.windowHours, w.runAfter.toISOString(), w.dedupeKey])).toEqual([
      [1, '2026-12-01T11:00:00.000Z', 'metrics:pub-1:1h'],
      [6, '2026-12-01T16:00:00.000Z', 'metrics:pub-1:6h'],
      [24, '2026-12-02T10:00:00.000Z', 'metrics:pub-1:24h'],
      [72, '2026-12-04T10:00:00.000Z', 'metrics:pub-1:72h'],
      [168, '2026-12-08T10:00:00.000Z', 'metrics:pub-1:168h'],
    ]);
  });
  it('marks windows already over as passed, never scheduled, measured from the VERIFIED time, not from now', () => {
    const plan = planMetricWindows('pub-1', PUBLISHED, new Date('2026-12-05T10:00:00.000Z'));
    expect(plan.passed).toEqual([1, 6, 24, 72]);
    expect(plan.due.map((w) => w.windowHours)).toEqual([168]);
    // The one window still ahead runs at published + 168h, not at reconcile time + 168h.
    expect(plan.due[0]!.runAfter.toISOString()).toBe('2026-12-08T10:00:00.000Z');
  });
  it('uses the very dedupe key the publish path uses', () => {
    expect(planMetricWindows('pub-9', PUBLISHED, PUBLISHED).due[0]!.dedupeKey).toBe(metricsDedupeKey('pub-9', 1));
  });
  it('treats a window ending exactly now as passed', () => {
    expect(planMetricWindows('pub-1', PUBLISHED, new Date('2026-12-01T11:00:00.000Z')).passed).toEqual([1]);
  });
});
