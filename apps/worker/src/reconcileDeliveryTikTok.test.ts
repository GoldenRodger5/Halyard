/**
 * The direct TikTok settlement branch of `reconcile_delivery` (added by H5).
 *
 * A direct TikTok submission is a receipt (`publish_id`), not a post. The
 * branch asks TikTok's own status endpoint and then must decide three things
 * that are easy to get wrong in the same direction (looking like a success):
 *
 *   - a draft, or a private upload TikTok reports as complete, is delivered and
 *     is NOT published: `awaiting_manual_publish`, nothing scheduled after it;
 *   - a published post with a REPORTED id stores that id and starts metrics;
 *   - a published post with NO reported id stores none and starts nothing,
 *     because metrics and comments are keyed by a real post id.
 *
 * The adapter is mocked. TikTok is never called.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Job } from './poller.js';
import { testContext } from './testContext.js';

const adapter = vi.hoisted(() => ({
  fetchDeliveryStatus: vi.fn(),
}));

vi.mock('@halyard/core', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@halyard/core')>()),
  getAdapter: () => adapter,
  openToken: () => 'opened-token',
}));

import { reconcileDeliveryHandler } from './handlers/reconcileDelivery.js';

const PUBLICATION = '11111111-1111-4111-8111-111111111111';
const ITEM = '22222222-2222-4222-8222-222222222222';
const ACCOUNT = '33333333-3333-4333-8333-333333333333';

const job = (): Job =>
  ({ id: 'j', kind: 'reconcile_delivery', payload: { publicationId: PUBLICATION, pollNumber: 2 }, attempts: 1, max_attempts: 3 }) as unknown as Job;

/** Built per test so no test inherits another's mutated row. */
const deliveryRow = (mode?: string) => ({
  publication_id: PUBLICATION,
  content_item_id: ITEM,
  submission_id: 'v_pub_url~receipt',
  platform: 'tiktok',
  account_id: ACCOUNT,
  handle: 'halyard_test',
  transport: 'direct',
  provider_account_id: null,
  content_status: 'publishing',
  raw_response: mode ? { halyardDelivery: { mode } } : null,
  platform_user_id: 'open-id',
  access_token_enc: Buffer.from('sealed'),
  refresh_token_enc: null,
  token_expires_at: null,
  scopes: ['video.publish'],
});

function fakePool(row: ReturnType<typeof deliveryRow>) {
  const calls: Array<{ sql: string; params: unknown[] }> = [];
  const query = vi.fn(async (sql: string, params: unknown[] = []) => {
    calls.push({ sql, params });
    return { rows: calls.length === 1 ? [row] : [] };
  });
  return { pool: { query } as never, calls };
}

const callWith = (calls: Array<{ sql: string; params: unknown[] }>, fragment: string) =>
  calls.find((c) => c.sql.includes(fragment));

beforeEach(() => {
  adapter.fetchDeliveryStatus.mockReset();
});

describe('direct TikTok settlement', () => {
  it('settles a draft as awaiting_manual_publish and schedules nothing', async () => {
    adapter.fetchDeliveryStatus.mockResolvedValue({ state: 'draft', raw: { status: 'SEND_TO_USER_INBOX' } });
    const { pool, calls } = fakePool(deliveryRow('draft'));
    const ctx = testContext({ pool });

    await reconcileDeliveryHandler(job(), ctx);

    expect(adapter.fetchDeliveryStatus).toHaveBeenCalledWith('v_pub_url~receipt', expect.objectContaining({ platform: 'tiktok' }));
    expect(callWith(calls, `set status = 'awaiting_manual_publish'`)?.params).toEqual([ITEM]);
    expect(callWith(calls, `set status = 'published'`)).toBeUndefined();
    expect(callWith(calls, 'platform_post_id = case when')).toBeUndefined();
    expect(callWith(calls, 'publish_settled_not_public')?.params[0]).toBe(ITEM);
    expect(ctx.enqueued).toEqual([]);
  });

  it('settles a private upload that TikTok reports as complete as awaiting_manual_publish, not published', async () => {
    adapter.fetchDeliveryStatus.mockResolvedValue({ state: 'published', platformPostId: '7300000000000000001', raw: {} });
    const { pool, calls } = fakePool(deliveryRow('private'));
    const ctx = testContext({ pool });

    await reconcileDeliveryHandler(job(), ctx);

    expect(callWith(calls, `set status = 'awaiting_manual_publish'`)?.params).toEqual([ITEM]);
    expect(callWith(calls, `set status = 'published'`)).toBeUndefined();
    expect(callWith(calls, 'platform_post_id = case when')).toBeUndefined();
    expect(ctx.enqueued).toEqual([]);
  });

  it('stores a reported post id and enqueues metrics and comments for a published post', async () => {
    adapter.fetchDeliveryStatus.mockResolvedValue({
      state: 'published',
      platformPostId: '7300000000000000001',
      publicUrl: 'https://www.tiktok.com/@halyard_test/video/7300000000000000001',
      raw: { status: 'PUBLISH_COMPLETE' },
    });
    const { pool, calls } = fakePool(deliveryRow());
    const ctx = testContext({ pool });

    await reconcileDeliveryHandler(job(), ctx);

    const stored = callWith(calls, 'platform_post_id = case when');
    expect(stored?.params[0]).toBe(PUBLICATION);
    expect(stored?.params[1]).toBe('https://www.tiktok.com/@halyard_test/video/7300000000000000001');
    expect(stored?.params[3]).toBe(true);
    expect(stored?.params[4]).toBe('7300000000000000001');
    expect(callWith(calls, `set status = 'published'`)?.params).toEqual([ITEM]);
    // One collect_metrics job per measurement window (1, 6, 24, 72 and 168 hours), then the comments pass.
    expect(ctx.enqueued.map((e) => e.kind)).toEqual(['collect_metrics', 'collect_metrics', 'collect_metrics', 'collect_metrics', 'collect_metrics', 'collect_comments']);
    expect(ctx.enqueued.every((e) => e.payload.publicationId === PUBLICATION)).toBe(true);
  });

  it('stores no post id and enqueues nothing when TikTok reports published with no id', async () => {
    adapter.fetchDeliveryStatus.mockResolvedValue({ state: 'published', raw: { status: 'PUBLISH_COMPLETE' } });
    const { pool, calls } = fakePool(deliveryRow());
    const ctx = testContext({ pool });

    await reconcileDeliveryHandler(job(), ctx);

    const stored = callWith(calls, 'platform_post_id = case when');
    expect(stored?.params[3]).toBe(true);
    expect(stored?.params[4]).toBeNull();
    // The receipt is kept where it belongs: in raw_response, never as a post id.
    expect(stored?.params[2]).toEqual({ receipt: 'v_pub_url~receipt', provider: { status: 'PUBLISH_COMPLETE' } });
    expect(callWith(calls, `set status = 'published'`)?.params).toEqual([ITEM]);
    expect(ctx.enqueued).toEqual([]);
  });
});
