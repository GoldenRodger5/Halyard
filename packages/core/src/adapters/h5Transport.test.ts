/**
 * H5 distribution transport defects. Every test here runs against RECORDED
 * responses written from the providers' own documentation; no provider is
 * called. Each fixture names the page it was built from.
 *
 * A fetch that is never called is the assertion for every "refused before the
 * network" case: `calls` must stay empty.
 */
import { describe, expect, it } from 'vitest';
import { BlueskyAdapter } from './bluesky.js';
import { InstagramAdapter } from './instagram.js';
import { PinterestAdapter } from './pinterest.js';
import { createVirtualClock } from './clock.js';
import { composeCaptionStrict, placementIdempotencyKey, preflightPublish, xWeightedLength } from './preflight.js';
import { ThreadsAdapter } from './threads.js';
import { TikTokAdapter, TIKTOK_CONSTRAINTS } from './tiktok.js';
import { PublishError, submitStep, type PublishAccount, type PublishAsset, type PublishItem } from './types.js';
import { UnifiedAdapter, unverified, type ProviderCapabilities } from './unified/index.js';
import { INSTAGRAM_CONSTRAINTS } from './instagram.js';
import { XAdapter, X_CONSTRAINTS } from './x.js';
import { YOUTUBE_CONSTRAINTS } from './youtube.js';

interface Call { url: string; method: string; body: unknown }
type Route = { match: (url: string, init?: RequestInit) => boolean; respond: (url: string, init?: RequestInit) => Response | Promise<Response> };

function recorder(routes: Route[]) {
  const calls: Call[] = [];
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    let body: unknown = init?.body;
    if (body instanceof URLSearchParams) body = Object.fromEntries(body);
    else if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { body = Object.fromEntries(new URLSearchParams(String(body))); }
    }
    calls.push({ url, method: init?.method ?? 'GET', body });
    const route = routes.find((r) => r.match(url, init));
    if (!route) return new Response(JSON.stringify({ error: `unrouted ${url}` }), { status: 404 });
    return route.respond(url, init);
  }) as unknown as typeof fetch;
  return { fetchImpl, calls };
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const never: Route[] = [{ match: () => true, respond: () => json({ unexpected: true }) }];

const account = (over: Partial<PublishAccount> = {}): PublishAccount => ({
  id: 'acct-1', platform: 'x', handle: '@recipefix', platformUserId: 'user-1', capabilityState: 'live',
  tokens: { accessToken: 'token-abc', scopes: [] }, meta: {}, ...over,
});
const item = (over: Partial<PublishItem> = {}): PublishItem => ({
  id: 'item-1', platform: 'x', format: 'text', body: 'Vinegar firms the crumb of a gluten-free loaf.', hashtags: [], ...over,
});
const jpeg = (id = 'i1', over: Partial<PublishAsset> = {}): PublishAsset => ({
  id, publicUrl: `https://storage.example.com/public/${id}.jpg`, mimeType: 'image/jpeg', kind: 'image', width: 1080, height: 1350, bytes: 400_000, ...over,
});
const reel = (over: Partial<PublishAsset> = {}): PublishAsset => ({
  id: 'v1', publicUrl: 'https://storage.example.com/public/v.mp4', mimeType: 'video/mp4', kind: 'video', width: 1080, height: 1920, durationSeconds: 30, bytes: 20_000_000, ...over,
});

// ───────────────────────────────────────────────────────────────────────────
// 1. X: text and single image only. Everything else is refused before the network.
// ───────────────────────────────────────────────────────────────────────────
describe('H5 defect 1: X refuses what it cannot take, before any network call', () => {
  const x = new XAdapter();
  const attempt = async (it: PublishItem, assets: PublishAsset[]) => {
    const { fetchImpl, calls } = recorder(never);
    const result = await x.publish(it, assets, account({ meta: { fetchImpl } })).then(() => null, (e: PublishError) => e);
    return { result, calls };
  };

  it('marks video unqualified with a named reason and sends nothing', async () => {
    const { result, calls } = await attempt(item({ format: 'video' }), [reel()]);
    expect(result?.code).toBe('x_video_unqualified');
    expect(result?.message).toMatch(/INIT\/APPEND\/FINALIZE/);
    expect(calls).toHaveLength(0);
  });

  it('refuses five images instead of dropping the fifth', async () => {
    const { result, calls } = await attempt(item({ format: 'carousel' }), [1, 2, 3, 4, 5].map((n) => jpeg(`i${n}`)));
    expect(result?.code).toBe('x_too_many_images');
    expect(calls).toHaveLength(0);
  });

  it('accepts exactly four images', () => {
    expect(() => preflightPublish(item({ format: 'carousel' }), [1, 2, 3, 4].map((n) => jpeg(`i${n}`)), { transport: 'direct' }, X_CONSTRAINTS)).not.toThrow();
  });

  it('refuses text over the limit instead of truncating it', async () => {
    const { result, calls } = await attempt(item({ body: 'a'.repeat(281) }), []);
    expect(result?.code).toBe('x_text_too_long');
    expect(calls).toHaveLength(0);
  });

  it('counts weighted length: 141 emoji exceed 280 although they are fewer than 280 characters', () => {
    expect(xWeightedLength('a'.repeat(280))).toBe(280);
    expect(xWeightedLength('\u{1F355}'.repeat(141))).toBe(282);
    expect(() => composeCaptionStrict(item({ body: '\u{1F355}'.repeat(141) }), X_CONSTRAINTS, xWeightedLength)).toThrow(/x_text_too_long/);
  });

  it('refuses a GIF and an oversize image', async () => {
    expect((await attempt(item({ format: 'image' }), [jpeg('g', { mimeType: 'image/gif' })])).result?.code).toBe('x_image_format_unsupported');
    expect((await attempt(item({ format: 'image' }), [jpeg('big', { bytes: 5 * 1024 * 1024 + 1 })])).result?.code).toBe('x_image_too_large');
  });

  it('posts a text-only item and a single image normally (one create call, no upload for text)', async () => {
    const { fetchImpl, calls } = recorder([
      // https://docs.x.com/x-api/posts/creation-of-a-post : 201 {"data":{"id":"...","text":"..."}}
      { match: (u) => u.endsWith('/2/tweets'), respond: () => json({ data: { id: '1850000000000000001', text: 'ok' } }, 201) },
    ]);
    const result = await x.publish(item(), [], account({ meta: { fetchImpl } }));
    expect(result.platformPostId).toBe('1850000000000000001');
    expect(calls.filter((c) => c.method === 'POST')).toHaveLength(1);
  });
});

// ───────────────────────────────────────────────────────────────────────────
// 2. Instagram Reels and carousels
// ───────────────────────────────────────────────────────────────────────────
describe('H5 defect 2: Instagram child count, ratio, duration, container flow and AI label', () => {
  const ig = new InstagramAdapter();
  const igAccount = (fetchImpl: typeof fetch) => account({ platform: 'instagram', platformUserId: 'ig-1', meta: { fetchImpl, clock: createVirtualClock() } });
  const bodyOf = (c: Call) => c.body as Record<string, string>;

  const preflight = (it: PublishItem, assets: PublishAsset[]) => () => preflightPublish(it, assets, { transport: 'direct' }, INSTAGRAM_CONSTRAINTS);
  const carousel = (n: number) => Array.from({ length: n }, (_, i) => jpeg(`s${i + 1}`));

  it('enforces 2 to 20 children, with named reasons', () => {
    expect(preflight(item({ platform: 'instagram', format: 'carousel' }), carousel(1))).toThrow(/instagram_carousel_too_few/);
    expect(preflight(item({ platform: 'instagram', format: 'carousel' }), carousel(21))).toThrow(/instagram_carousel_too_many/);
    expect(preflight(item({ platform: 'instagram', format: 'carousel' }), carousel(2))).not.toThrow();
    expect(preflight(item({ platform: 'instagram', format: 'carousel' }), carousel(20))).not.toThrow();
  });

  it('enforces JPEG only, the documented 4:5 to 1.91:1 image ratio, and 8 MB', () => {
    const c = item({ platform: 'instagram', format: 'image' });
    expect(preflight(c, [jpeg('p', { mimeType: 'image/png' })])).toThrow(/instagram_image_format_unsupported/);
    expect(preflight(c, [jpeg('tall', { width: 1000, height: 1600 })])).toThrow(/instagram_image_aspect_ratio/);
    expect(preflight(c, [jpeg('wide', { width: 2000, height: 1000 })])).toThrow(/instagram_image_aspect_ratio/);
    expect(preflight(c, [jpeg('big', { bytes: 8 * 1024 * 1024 + 1 })])).toThrow(/instagram_image_too_large/);
    expect(preflight(c, [jpeg('ok')])).not.toThrow();
  });

  it('enforces Reel duration 3 s to 15 min and an unknown duration is refused', () => {
    const c = item({ platform: 'instagram', format: 'video' });
    expect(preflight(c, [reel({ durationSeconds: 2 })])).toThrow(/instagram_reel_duration/);
    expect(preflight(c, [reel({ durationSeconds: 901 })])).toThrow(/instagram_reel_duration/);
    expect(preflight(c, [reel({ durationSeconds: undefined })])).toThrow(/instagram_duration_unknown/);
    expect(preflight(c, [reel({ durationSeconds: 3 })])).not.toThrow();
    expect(preflight(c, [reel({ durationSeconds: 900 })])).not.toThrow();
  });

  it('refuses mixed-ratio carousel children', () => {
    const slides = [jpeg('a'), jpeg('b', { width: 1080, height: 1080 })];
    expect(preflight(item({ platform: 'instagram', format: 'carousel' }), slides)).toThrow(/instagram_carousel_mixed_aspect/);
  });

  // https://developers.facebook.com/docs/instagram-platform/content-publishing/ : status_code
  // EXPIRED | ERROR | FINISHED | IN_PROGRESS | PUBLISHED; query ~once a minute for at most 5 minutes.
  function flow(statusFor: (containerId: string, poll: number) => string) {
    const polls = new Map<string, number>();
    let n = 0;
    return recorder([
      { match: (u, i) => /\/ig-1\/media(\?|$)/.test(u) && i?.method === 'POST', respond: (_u, i) => {
        const b = Object.fromEntries(new URLSearchParams(String(i?.body)));
        return json({ id: b.media_type === 'CAROUSEL' ? 'parent-1' : `child-${++n}` });
      } },
      { match: (u) => u.includes('status_code'), respond: (u) => {
        const id = /\/(parent-1|child-\d+)\?/.exec(u)![1]!;
        const p = (polls.get(id) ?? 0) + 1; polls.set(id, p);
        return json({ status_code: statusFor(id, p) });
      } },
      { match: (u) => u.includes('/media_publish'), respond: () => json({ id: 'ig-post-1' }) },
      { match: (u) => u.includes('fields=permalink'), respond: () => json({ permalink: 'https://instagram.com/p/x' }) },
    ]);
  }

  it('runs children, polls each to FINISHED, builds the parent, polls it, and only then publishes', async () => {
    const { fetchImpl, calls } = flow((_id, poll) => (poll < 2 ? 'IN_PROGRESS' : 'FINISHED'));
    await ig.publish(item({ platform: 'instagram', format: 'carousel' }), carousel(3), igAccount(fetchImpl));
    const order = calls.map((c) => {
      if (c.url.includes('media_publish')) return 'publish';
      if (c.url.includes('status_code')) return `poll:${/\/(parent-1|child-\d)\?/.exec(c.url)![1]}`;
      if (c.method === 'POST') return bodyOf(c).media_type === 'CAROUSEL' ? 'parent' : 'child';
      return 'other';
    }).filter((s) => s !== 'other');
    const firstParent = order.indexOf('parent');
    const publishAt = order.indexOf('publish');
    expect(order.slice(0, 3)).toEqual(['child', 'child', 'child']);
    for (const child of ['child-1', 'child-2', 'child-3']) expect(order.indexOf(`poll:${child}`)).toBeGreaterThan(2);
    expect(order.slice(3, firstParent).every((s) => s.startsWith('poll:child'))).toBe(true);
    expect(order.slice(firstParent + 1, publishAt).some((s) => s === 'poll:parent-1')).toBe(true);
    expect(publishAt).toBe(order.length - 1);
  });

  it('fails clearly on a child ERROR and never creates the parent or publishes', async () => {
    const { fetchImpl, calls } = flow((id) => (id === 'child-2' ? 'ERROR' : 'FINISHED'));
    await expect(ig.publish(item({ platform: 'instagram', format: 'carousel' }), carousel(3), igAccount(fetchImpl))).rejects.toThrow(/child-2 ended as ERROR/);
    expect(calls.some((c) => c.url.includes('media_publish'))).toBe(false);
    expect(calls.some((c) => c.method === 'POST' && bodyOf(c).media_type === 'CAROUSEL')).toBe(false);
  });

  it('fails clearly on a parent EXPIRED and never publishes', async () => {
    const { fetchImpl, calls } = flow((id) => (id === 'parent-1' ? 'EXPIRED' : 'FINISHED'));
    await expect(ig.publish(item({ platform: 'instagram', format: 'carousel' }), carousel(2), igAccount(fetchImpl))).rejects.toThrow(/parent-1 ended as EXPIRED/);
    expect(calls.some((c) => c.url.includes('media_publish'))).toBe(false);
  });

  it('puts is_ai_generated on the carousel PARENT only; a child with it is an API error', async () => {
    const { fetchImpl, calls } = flow(() => 'FINISHED');
    await ig.publish(item({ platform: 'instagram', format: 'carousel', requiresAiLabel: true }), carousel(2), igAccount(fetchImpl));
    const creates = calls.filter((c) => /\/ig-1\/media(\?|$)/.test(c.url) && c.method === 'POST').map(bodyOf);
    expect(creates.filter((b) => b.media_type === 'CAROUSEL')[0]!.is_ai_generated).toBe('true');
    expect(creates.filter((b) => b.is_carousel_item === 'true').every((b) => b.is_ai_generated === undefined)).toBe(true);
  });

  it('sets is_ai_generated on a single image and waits for it to finish', async () => {
    const { fetchImpl, calls } = flow(() => 'FINISHED');
    await ig.publish(item({ platform: 'instagram', format: 'image', requiresAiLabel: true }), [jpeg()], igAccount(fetchImpl));
    const create = calls.find((c) => c.method === 'POST' && /\/media(\?|$)/.test(c.url))!;
    expect(bodyOf(create).is_ai_generated).toBe('true');
    expect(calls.findIndex((c) => c.url.includes('status_code'))).toBeLessThan(calls.findIndex((c) => c.url.includes('media_publish')));
  });

  it('sends carousel video children as VIDEO, since REELS is not a legal child type', async () => {
    const { fetchImpl, calls } = flow(() => 'FINISHED');
    await ig.publish(item({ platform: 'instagram', format: 'carousel' }), [jpeg('a'), reel({ id: 'b', width: 1080, height: 1350 })], igAccount(fetchImpl));
    const child = calls.filter((c) => c.method === 'POST').map(bodyOf).find((b) => b.video_url);
    expect(child?.media_type).toBe('VIDEO');
  });
});

// ───────────────────────────────────────────────────────────────────────────
// 3. TikTok: accepted is not published
// ───────────────────────────────────────────────────────────────────────────
describe('H5 defect 3: TikTok draft vs direct, explicit privacy, status reconciliation, no public while unaudited', () => {
  const tt = new TikTokAdapter();
  const choice = (over: Record<string, unknown> = {}) => ({
    privacyLevel: 'SELF_ONLY', deliveryMode: 'direct', allowComment: false, allowDuet: false, allowStitch: false,
    commercialContent: false, brandOrganic: false, brandedContent: false,
    musicConfirmedAt: '2026-12-01T00:00:00.000Z', creatorInfoFetchedAt: '2026-12-01T00:00:00.000Z', ...over,
  }) as never;
  const ttItem = (over: Partial<PublishItem> = {}) => item({ platform: 'tiktok', format: 'video', tiktokOptions: choice(), ...over });
  const run = async (it: PublishItem, scopes: string[] = ['video.publish']) => {
    const { fetchImpl, calls } = recorder([
      // https://developers.tiktok.com/doc/content-posting-api-reference-direct-post : {"data":{"publish_id":"v_pub_url~v2..."},"error":{"code":"ok",...}}
      { match: (u) => u.includes('/video/init/') || u.includes('/inbox/video/init/'), respond: () => json({ data: { publish_id: 'v_pub_url~v2.123' }, error: { code: 'ok', message: '' } }) },
    ]);
    const result: { r?: Awaited<ReturnType<typeof tt.publish>>; e?: PublishError } = await tt
      .publish(it, [reel()], account({ platform: 'tiktok', tokens: { accessToken: 't', scopes }, meta: { fetchImpl } }))
      .then((r) => ({ r }), (e: PublishError) => ({ e }));
    return { ...result, calls };
  };

  it('refuses public visibility while the app is unaudited, before the network', async () => {
    const { e, calls } = await run(ttItem({ tiktokOptions: choice({ privacyLevel: 'PUBLIC_TO_EVERYONE' }) }));
    expect(e?.code).toBe('tiktok_public_unaudited');
    expect(calls).toHaveLength(0);
  });

  it('refuses a missing delivery mode and a missing privacy; nothing is defaulted', async () => {
    expect((await run(ttItem({ tiktokOptions: choice({ deliveryMode: undefined }) }))).e?.code).toBe('tiktok_delivery_mode_missing');
    expect((await run(ttItem({ tiktokOptions: choice({ privacyLevel: null }) }))).e?.code).toBe('tiktok_privacy_missing');
  });

  it('returns an accepted submission as PENDING with the receipt, never as a publication', async () => {
    const { r, calls } = await run(ttItem());
    expect(r?.pending).toBe(true);
    expect(r?.mode).toBe('direct');
    expect(r?.providerStatus).toBe('accepted');
    expect(calls[0]!.url).toContain('/post/publish/video/init/');
  });

  it('models draft as the inbox endpoint, needs video.upload, and is never direct', async () => {
    const withScope = await run(ttItem({ tiktokOptions: choice({ deliveryMode: 'draft' }) }), ['video.upload']);
    expect(withScope.r?.mode).toBe('draft');
    expect(withScope.calls[0]!.url).toContain('/post/publish/inbox/video/init/');
    expect((withScope.calls[0]!.body as Record<string, unknown>).post_info).toBeUndefined();
    const without = await run(ttItem({ tiktokOptions: choice({ deliveryMode: 'draft' }) }), ['video.publish']);
    expect(without.e?.code).toBe('tiktok_inbox_scope_missing');
    expect(without.calls).toHaveLength(0);
  });

  // https://developers.tiktok.com/doc/content-posting-api-reference-get-video-status
  // status: PROCESSING_UPLOAD | PROCESSING_DOWNLOAD | SEND_TO_USER_INBOX | PUBLISH_COMPLETE | FAILED;
  // the post id field is spelled `publicaly_available_post_id` and is a list of int64.
  const settle = async (data: Record<string, unknown>) => {
    // Serialised by hand so an int64 survives as digits, exactly as TikTok sends it.
    const raw = JSON.stringify({ data, error: { code: 'ok' } }).replace(/"(7\d{18})"/g, '$1');
    const { fetchImpl } = recorder([{ match: (u) => u.includes('/status/fetch/'), respond: () => new Response(raw, { status: 200 }) }]);
    return tt.fetchDeliveryStatus('v_pub_url~v2.123', account({ platform: 'tiktok', meta: { fetchImpl } }));
  };
  it('stores a post id only when TikTok reports one', async () => {
    expect(await settle({ status: 'PUBLISH_COMPLETE', publicaly_available_post_id: ['7431234567890123456'] })).toMatchObject({ state: 'published', platformPostId: '7431234567890123456' });
    // Complete but not (yet) public: no id. The publish_id is NOT a post id.
    const selfOnly = await settle({ status: 'PUBLISH_COMPLETE', publicaly_available_post_id: [] });
    expect(selfOnly.state).toBe('published');
    expect(selfOnly.platformPostId).toBeNull();
  });
  it('maps the other documented statuses', async () => {
    expect((await settle({ status: 'PROCESSING_DOWNLOAD' })).state).toBe('pending');
    expect((await settle({ status: 'SEND_TO_USER_INBOX' })).state).toBe('draft');
    const failed = await settle({ status: 'FAILED', fail_reason: 'video_pull_failed' });
    expect(failed.state).toBe('failed');
    expect(failed.errorMessage).toMatch(/video_pull_failed/);
  });
  it('keeps the TikTok constraints the adapter exports', () => {
    expect(TIKTOK_CONSTRAINTS.maxChars).toBe(2200);
  });
});

// ───────────────────────────────────────────────────────────────────────────
// 4. YouTube and Threads through the unified (Blotato) transport
// ───────────────────────────────────────────────────────────────────────────
describe('H5 defect 4: unified YouTube is private by default; Threads refuses multi-asset', () => {
  function caps(platform: 'youtube' | 'threads', publishesPublicly: 'yes' | 'no' | 'unknown'): ProviderCapabilities {
    const base = unverified('blotato', [platform]);
    base.verifiedAt = '2026-12-01T00:00:00.000Z';
    base.platforms[platform] = { ...base.platforms[platform]!, publish: 'yes', publishesPublicly, notes: [] } as never;
    return base;
  }
  // https://help.blotato.com/api/publish-post : youtube target requires title, privacyStatus (private|public|unlisted), shouldNotifySubscribers.
  const submit = async (platform: 'youtube' | 'threads', it: PublishItem, assets: PublishAsset[], publicly: 'yes' | 'no' | 'unknown' = 'no') => {
    const { fetchImpl, calls } = recorder([{ match: (u) => u.endsWith('/v2/posts'), respond: () => json({ postSubmissionId: 'sub-1' }) }]);
    const adapter = new UnifiedAdapter({ platform, constraints: platform === 'youtube' ? YOUTUBE_CONSTRAINTS : X_CONSTRAINTS, capabilities: caps(platform, publicly), apiKey: 'k', fetchImpl });
    const out: { r?: Awaited<ReturnType<typeof adapter.publish>>; e?: PublishError } = await adapter
      .publish(it, assets, account({ platform, meta: { providerAccountId: 'b-1' } }))
      .then((r) => ({ r }), (e: PublishError) => ({ e }));
    return { ...out, calls };
  };
  const yt = (over: Partial<PublishItem> = {}) => item({ platform: 'youtube', format: 'video', title: 'A short', ...over });

  it('sends privacyStatus private when nothing was chosen', async () => {
    const { calls, r } = await submit('youtube', yt(), [reel()], 'yes');
    const target = ((calls[0]!.body as { post: { target: Record<string, unknown> } }).post.target);
    expect(target.privacyStatus).toBe('private');
    expect(r?.mode).toBe('private');
  });

  it('refuses an explicit public request when public posting is not verified, before the network', async () => {
    const { e, calls } = await submit('youtube', yt({ privacyStatus: 'public' }), [reel()], 'no');
    expect(e?.code).toBe('youtube_public_unqualified');
    expect(calls).toHaveLength(0);
  });

  it('allows public only when explicit AND verified', async () => {
    const { calls } = await submit('youtube', yt({ privacyStatus: 'public' }), [reel()], 'yes');
    expect((calls[0]!.body as { post: { target: Record<string, unknown> } }).post.target.privacyStatus).toBe('public');
  });

  it('refuses a two-asset Threads post instead of posting the first image', async () => {
    const { e, calls } = await submit('threads', item({ platform: 'threads', format: 'carousel' }), [jpeg('a'), jpeg('b')]);
    expect(e?.code).toBe('threads_multi_asset_unsupported');
    expect(calls).toHaveLength(0);
  });

  it('refuses the same two-asset Threads post on the direct transport', async () => {
    const { fetchImpl, calls } = recorder(never);
    await expect(new ThreadsAdapter().publish(item({ platform: 'threads', format: 'carousel' }), [jpeg('a'), jpeg('b')], account({ platform: 'threads', meta: { fetchImpl } }))).rejects.toThrow(/threads_multi_asset_unsupported/);
    expect(calls).toHaveLength(0);
  });
});

// ───────────────────────────────────────────────────────────────────────────
// 5. Pinterest and Bluesky: reject, never drop
// ───────────────────────────────────────────────────────────────────────────
describe('H5 defect 5: Pinterest and Bluesky reject unsupported media instead of dropping it', () => {
  it('Pinterest refuses video and multi-asset pins', async () => {
    const { fetchImpl, calls } = recorder(never);
    const p = new PinterestAdapter();
    const acct = account({ platform: 'pinterest', meta: { fetchImpl, defaultBoardId: 'b' } });
    await expect(p.publish(item({ platform: 'pinterest', format: 'pin' }), [reel()], acct)).rejects.toThrow(/pinterest_video_unsupported/);
    await expect(p.publish(item({ platform: 'pinterest', format: 'pin' }), [jpeg('a'), jpeg('b')], acct)).rejects.toThrow(/pinterest_multi_asset_unsupported/);
    expect(calls).toHaveLength(0);
  });
  it('Bluesky refuses video (it used to post text only), five images, and a blob over 1 MB', async () => {
    const { fetchImpl, calls } = recorder(never);
    const b = new BlueskyAdapter();
    const acct = account({ platform: 'bluesky', platformUserId: 'did:plc:x', meta: { fetchImpl } });
    await expect(b.publish(item({ platform: 'bluesky', format: 'video' }), [reel()], acct)).rejects.toThrow(/bluesky_video_unsupported/);
    await expect(b.publish(item({ platform: 'bluesky', format: 'carousel' }), [1, 2, 3, 4, 5].map((n) => jpeg(`i${n}`)), acct)).rejects.toThrow(/bluesky_too_many_images/);
    await expect(b.publish(item({ platform: 'bluesky', format: 'image' }), [jpeg('big', { bytes: 1_000_001 })], acct)).rejects.toThrow(/bluesky_image_too_large/);
    expect(calls).toHaveLength(0);
  });
});

// ───────────────────────────────────────────────────────────────────────────
// Across all: ambiguous responses and idempotency
// ───────────────────────────────────────────────────────────────────────────
describe('H5 across all: an ambiguous response is unknown, never retried blindly', () => {
  it('marks a 5xx, a timeout and a dropped connection ambiguous; 4xx, 401 and 429 are definitive', async () => {
    const mk = (status: number) => submitStep(async () => { throw new PublishError('x', status === 401 ? 'auth' : status === 429 ? 'rate_limit' : status >= 500 ? 'transient' : 'permanent', status); }, 'step');
    expect(await mk(502).catch((e: PublishError) => e.ambiguous)).toBe(true);
    expect(await mk(400).catch((e: PublishError) => e.ambiguous)).toBe(false);
    expect(await mk(401).catch((e: PublishError) => e.ambiguous)).toBe(false);
    expect(await mk(429).catch((e: PublishError) => e.ambiguous)).toBe(false);
    const dropped = await submitStep(async () => { throw new TypeError('fetch failed'); }, 'step').then(() => { throw new Error('expected a rejection'); }, (e: PublishError) => e);
    expect(dropped.ambiguous).toBe(true);
    expect(dropped.kind).toBe('transient');
    const timeout = await submitStep(async () => { throw new DOMException('timed out', 'TimeoutError'); }, 'step').then(() => { throw new Error('expected a rejection'); }, (e: PublishError) => e);
    expect(timeout.ambiguous).toBe(true);
  });

  it('X: a 503 on the create call is ambiguous and the adapter made exactly one create call', async () => {
    const { fetchImpl, calls } = recorder([{ match: (u) => u.endsWith('/2/tweets'), respond: () => json({ title: 'Service Unavailable' }, 503) }]);
    const error = await new XAdapter().publish(item(), [], account({ meta: { fetchImpl } })).then(() => { throw new Error('expected a rejection'); }, (e: PublishError) => e);
    expect(error.ambiguous).toBe(true);
    expect(calls.filter((c) => c.method === 'POST')).toHaveLength(1);
  });

  it('Unified: a 500 after submit is ambiguous; a 400 is not', async () => {
    const caps = unverified('blotato', ['x']);
    caps.verifiedAt = '2026-12-01T00:00:00.000Z';
    caps.platforms.x = { ...caps.platforms.x!, publish: 'yes', publishesPublicly: 'yes', notes: [] } as never;
    const run = async (status: number) => {
      const { fetchImpl } = recorder([{ match: () => true, respond: () => json({ message: 'boom' }, status) }]);
      return new UnifiedAdapter({ platform: 'x', constraints: X_CONSTRAINTS, capabilities: caps, apiKey: 'k', fetchImpl })
        .publish(item(), [], account({ meta: { providerAccountId: 'b-1' } })).then(() => { throw new Error('expected a rejection'); }, (e: PublishError) => e);
    };
    expect((await run(500)).ambiguous).toBe(true);
    expect((await run(400)).ambiguous).toBe(false);
  });

  it('Instagram: a failure while building containers is NOT ambiguous (nothing public exists), media_publish 5xx IS', async () => {
    const ig = new InstagramAdapter();
    const build = recorder([
      { match: (u, i) => /\/ig-1\/media(\?|$)/.test(u) && i?.method === 'POST', respond: () => json({ id: 'c1' }) },
      { match: (u) => u.includes('status_code'), respond: () => json({ status_code: 'FINISHED' }) },
      { match: (u) => u.includes('/media_publish'), respond: () => json({ error: { message: 'unexpected' } }, 500) },
    ]);
    const error = await ig.publish(item({ platform: 'instagram', format: 'image' }), [jpeg()], account({ platform: 'instagram', platformUserId: 'ig-1', meta: { fetchImpl: build.fetchImpl, clock: createVirtualClock() } })).then(() => { throw new Error('expected a rejection'); }, (e: PublishError) => e);
    expect(error.ambiguous).toBe(true);
    expect(build.calls.filter((c) => c.url.includes('media_publish'))).toHaveLength(1);

    const failing = recorder([{ match: () => true, respond: () => json({ error: { message: 'bad' } }, 500) }]);
    const early = await ig.publish(item({ platform: 'instagram', format: 'image' }), [jpeg()], account({ platform: 'instagram', platformUserId: 'ig-1', meta: { fetchImpl: failing.fetchImpl, clock: createVirtualClock() } })).then(() => { throw new Error('expected a rejection'); }, (e: PublishError) => e);
    expect(early.ambiguous).toBe(false);
  });

  it('an idempotency key is deterministic per placement and snapshot, and differs across accounts and snapshots', () => {
    const base = { contentItemId: 'ci-1', accountId: 'acct-1', snapshotSha256: 'a'.repeat(64) };
    expect(placementIdempotencyKey(base)).toBe(placementIdempotencyKey({ ...base }));
    expect(placementIdempotencyKey(base)).not.toBe(placementIdempotencyKey({ ...base, accountId: 'acct-2' }));
    expect(placementIdempotencyKey(base)).not.toBe(placementIdempotencyKey({ ...base, snapshotSha256: 'b'.repeat(64) }));
  });
});
