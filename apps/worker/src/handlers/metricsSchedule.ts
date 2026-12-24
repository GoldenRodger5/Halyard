/**
 * Where a published post's measurement windows are scheduled.
 *
 * This used to be one `collect_metrics` job at +1h that, on success, enqueued
 * the next one. A chain breaks at its first failure: a 1h poll that found no
 * credential, or whose provider had no snapshot yet, ended the chain, so the
 * 24h, 72h and 7d snapshots were never even queued — and those are the ones
 * learning reads.
 *
 * Every window is now queued up front, from the moment the publication is known
 * to be live, each with its own dedupe key. A failed 1h poll cannot cancel the
 * 72h one, and queuing twice (publish and reconcile both reach here) is a no-op.
 */
import { METRIC_WINDOWS_HOURS, metricsDedupeKey } from '@halyard/core';
import type { HandlerContext } from '../poller.js';

export async function enqueueMetricWindows(
  ctx: Pick<HandlerContext, 'enqueue'>,
  publicationId: string,
  publishedAt: Date = new Date(),
): Promise<void> {
  for (const windowHours of METRIC_WINDOWS_HOURS) {
    await ctx.enqueue(
      'collect_metrics',
      { publicationId, windowHours },
      {
        runAfter: new Date(publishedAt.getTime() + windowHours * 3_600_000),
        dedupeKey: metricsDedupeKey(publicationId, windowHours),
      },
    );
  }
}
