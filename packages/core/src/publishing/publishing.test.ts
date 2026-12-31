/** The publishing rules, against synthetic accounts and the failure sentences the provider really sends. */
import { describe, expect, it } from 'vitest';
import {
  BlotatoLedgerProvider, DAY, HOUR, MINUTE, accountHealth, checkPublicPost, classifyFailure, covers, findPublic, readPublicAccount, combineFingerprints, decodeCursor, detectIssues, youtubeViews, tiktokCounts, instagramCounts, readPublicCounts, encodeCursor, feedState,
  fitsLimits, fromMetrics, isTiedToADay, iso, limitBreaches, localDate, localInstant, ms, nextValidWindow, pickForQueue, planRecovery, reconcile, sameContent, successRate,
  validatePlacement, validationState, type Placement, type ProviderLimits, type ProviderPost, type ProviderSnapshot, type PublishingAccount,
} from './index.js';

const NOW = '2027-03-10T17:00:00.000Z';
const TZ = 'America/New_York';
const LIMITS: ProviderLimits = { queuedPosts: 200, rolling: [{ platform: 'tiktok', windowHours: 24, distinctAccounts: 3, postsPerAccount: 10 }] };
let n = 0;
const post = (o: Partial<Placement> = {}): Placement => {
  n += 1;
  return { id: `p${n}`, brand: 'acme', accountId: 'fake:1', platform: 'instagram', title: null, caption: `A caption about subject number ${n}`, mediaUrls: [`https://media.test/${n}.mp4`], mediaFingerprint: `md5:${n}`, assetVersion: 1,
    settings: {}, approval: 'approved', plannedAt: iso(ms(NOW) + DAY), scheduledAt: iso(ms(NOW) + DAY), publishedAt: null, provider: 'fake', providerScheduleId: `s${n}`, providerPostId: null, pastPostIds: [], publicUrl: null, status: 'scheduled',
    failureCategory: null, failureMessage: null, retryCount: 0, resolution: null, resolutionPlacementId: null, validation: 'passed', verification: 'none', analytics: 'none', missingSince: null, pendingAttemptFor: null, ...o };
};
const failed = (o: Partial<Placement> = {}): Placement => post({ status: 'failed', plannedAt: iso(ms(NOW) - 2 * HOUR), scheduledAt: iso(ms(NOW) - 2 * HOUR), providerScheduleId: null, providerPostId: `f${n}`, failureCategory: 'temporary', failureMessage: 'x', ...o });
const live = (at: string, o: Partial<Placement> = {}): Placement => post({ status: 'published', plannedAt: at, scheduledAt: at, publishedAt: at, providerPostId: `x${n}`, providerScheduleId: null, publicUrl: 'https://example.test/1', verification: 'provider_confirmed', ...o });
const account = (o: Partial<PublishingAccount> = {}): PublishingAccount => ({ id: 'fake:1', provider: 'fake', providerAccountId: '1', brand: 'acme', platform: 'instagram', handle: 'acme', active: true, expectEveryDays: 1, health: 'healthy', healthEvidence: null, ...o });
const remote = (o: Partial<ProviderPost> = {}): ProviderPost => ({ kind: 'schedule', id: 'r1', providerAccountId: '1', platform: 'instagram', caption: 'c', title: null, mediaUrls: [], settings: null, at: NOW, url: null, error: null, external: false, metrics: null, ...o });
const snap = (posts: ProviderPost[], o: Partial<ProviderSnapshot> = {}): ProviderSnapshot => ({ takenAt: NOW, complete: true, accounts: [], posts, subscription: { active: true, plan: 'starter' }, ...o });
const recon = (rows: Placement[], s: ProviderSnapshot) => reconcile(rows, s, (id) => `fake:${id}`);
const after = (p: Placement, s: ProviderSnapshot): Placement => recon([p], s).updates.reduce((x, u) => ({ ...x, ...u.patch }), p);

describe('rolling limits', () => {
  const ev = (id: string, a: string, at: string) => ({ id, accountId: a, platform: 'tiktok', at });
  const limit = LIMITS.rolling[0]!;
  it('counts back 24 hours, not to midnight', () => {
    const e = [ev('1', 'a', '2027-03-09T23:00:00Z'), ev('2', 'b', '2027-03-10T01:00:00Z'), ev('3', 'c', '2027-03-10T02:00:00Z'), ev('4', 'd', '2027-03-10T22:30:00Z')];
    expect(limitBreaches(e, limit).map((b) => b.eventId)).toEqual(['4']);
  });
  it('lets a fourth account in once the first has left the window, late starts included', () => {
    const e = [ev('1', 'a', '2027-03-09T23:00:00Z'), ev('2', 'b', '2027-03-10T01:00:00Z'), ev('3', 'c', '2027-03-10T02:00:00Z')];
    expect(fitsLimits(ev('4', 'd', '2027-03-10T23:02:00Z'), e, LIMITS)).toBe(false);
    expect(fitsLimits(ev('4', 'd', '2027-03-10T23:05:00Z'), e, LIMITS)).toBe(true);
  });
  it('refuses a post that would push a LATER one over', () => {
    const e = [ev('1', 'a', '2027-03-10T10:00:00Z'), ev('2', 'b', '2027-03-10T11:00:00Z'), ev('3', 'c', '2027-03-10T20:00:00Z')];
    expect(fitsLimits(ev('4', 'd', '2027-03-10T09:00:00Z'), e, LIMITS)).toBe(false);
  });
  it('limits one account to ten posts, and ignores other platforms', () => {
    const e = Array.from({ length: 11 }, (_, i) => ev(String(i), 'a', iso(ms(NOW) + i * HOUR)));
    expect(limitBreaches(e, limit).map((b) => b.rule)).toEqual(['posts_per_account']);
    expect(limitBreaches(e.map((x) => ({ ...x, platform: 'x' })), limit)).toEqual([]);
  });
  it('keeps local time across the change to daylight saving', () => {
    expect(iso(localInstant('2027-03-13', 20 * 60, TZ))).toBe('2027-03-14T01:00:00.000Z');
    expect(iso(localInstant('2027-03-14', 20 * 60, TZ))).toBe('2027-03-15T00:00:00.000Z');
    expect(localDate('2027-03-15T02:00:00Z', TZ)).toBe('2027-03-14');
  });
  it('finds the next window that keeps the limit', () => {
    const e = [ev('1', 'a', '2027-03-10T22:00:00Z'), ev('2', 'b', '2027-03-10T23:00:00Z'), ev('3', 'c', '2027-03-11T00:00:00Z')];
    const at = nextValidWindow({ id: '4', accountId: 'd', platform: 'tiktok' }, e, LIMITS, NOW, { timezone: TZ, preferred: [20 * 60] })!;
    expect(at).toBe('2027-03-12T01:00:00.000Z');
  });
});

describe('failure categories', () => {
  it.each([
    ['You can publish to 3 different TikTok accounts per 24 hours on your plan', 'account_limit'],
    ['Your Instagram connection has expired. Please reconnect your account', 'auth_expired'],
    ['The account connection is no longer valid', 'auth_expired'],
    ['Rate limit exceeded', 'rate_limited'],
    ['Internal server error', 'temporary'],
    ['Media could not be fetched from this URL', 'media_unavailable'],
    ['The aspect ratio is not supported', 'invalid_media'],
    ['This status is a duplicate', 'duplicate'],
    ['This violates our community guidelines', 'platform_rejected'],
    ['Something nobody has seen before', 'unknown'],
    [null, 'unknown'],
  ])('%s', (message, category) => expect(classifyFailure(message)).toBe(category));
});

describe('the same post', () => {
  it('knows a film at a new address, and a caption with new emoji', () => {
    expect(sameContent(post({ mediaFingerprint: 'md5:a' }), post({ mediaFingerprint: 'md5:a' }))).toBe(true);
    expect(sameContent(post({ caption: 'What is half of three quarters? 👀 #food' }), post({ caption: 'what is half of three quarters' }))).toBe(true);
  });
  it('does not merge a daily game whose words differ by one', () => {
    expect(sameContent(post({ caption: 'Can you take WHEAT down to one letter?' }), post({ caption: 'Can you take PLANT down to one letter?' }))).toBe(false);
  });
  it('needs every file read before a set has a fingerprint', () => {
    expect(combineFingerprints(['md5:a', null])).toBeNull();
    expect(combineFingerprints(['md5:a', 'md5:b'])).not.toBe(combineFingerprints(['md5:b', 'md5:a']));
  });
  it('sees words that belong to a day', () => {
    expect(isTiedToADay('Tonight we burn it')).toBe(true);
    expect(isTiedToADay('What can you make with one onion?')).toBe(false);
  });
});

describe('reconcile', () => {
  it('follows a post from its schedule id to its new published id', () => {
    const p = post({ scheduledAt: iso(ms(NOW) - MINUTE), plannedAt: iso(ms(NOW) - MINUTE) });
    const x = after(p, snap([remote({ kind: 'published', id: '9', caption: p.caption, at: NOW, url: 'https://e.test/9' })]));
    expect(x).toMatchObject({ status: 'published', providerPostId: '9', publicUrl: 'https://e.test/9', verification: 'provider_confirmed', publishedAt: NOW });
  });
  it('keeps two posts with the same words apart by time', () => {
    const a = post({ caption: 'same words here now', scheduledAt: iso(ms(NOW) - 4 * HOUR) });
    const b = post({ caption: 'same words here now', scheduledAt: iso(ms(NOW) - MINUTE) });
    const r = recon([a, b], snap([remote({ kind: 'published', id: '1', caption: a.caption, at: iso(ms(NOW) - 4 * HOUR + MINUTE) }), remote({ kind: 'published', id: '2', caption: a.caption, at: NOW })]));
    expect([r.owner.get('1'), r.owner.get('2')]).toEqual([a.id, b.id]);
    expect(r.inserts).toEqual([]);
  });
  it('does not count a post twice when it goes out between the two reads', () => {
    const p = post({ scheduledAt: iso(ms(NOW) - MINUTE) });
    const r = recon([p], snap([remote({ id: p.providerScheduleId!, caption: p.caption, at: p.scheduledAt! }), remote({ kind: 'published', id: '9', caption: p.caption })]));
    expect(r.inserts).toEqual([]);
    expect(r.updates.map((u) => u.event)).toEqual(['published']);
  });
  it('never calls a post published because it left the queue', () => {
    const p = post({ scheduledAt: iso(ms(NOW) - MINUTE) });
    expect(after(p, snap([])).status).toBe('submitted');
  });
  it('believes an absence only on the second complete read', () => {
    const p = post();
    const once = after(p, snap([]));
    expect(once).toMatchObject({ status: 'scheduled', missingSince: NOW });
    expect(after(p, snap([], { complete: false }))).toEqual(p);
    expect(after(once, snap([], { takenAt: iso(ms(NOW) + 15 * MINUTE) })).status).toBe('cancelled');
  });
  it('records a move, a new film and a slot given to another account', () => {
    const p = post();
    const s = remote({ id: p.providerScheduleId!, caption: p.caption, mediaUrls: ['https://media.test/new.mp4'], at: iso(ms(NOW) + 2 * DAY) });
    expect(after(p, snap([s]))).toMatchObject({ scheduledAt: s.at, assetVersion: 2, mediaFingerprint: null, validation: 'unchecked' });
    const r = recon([p], snap([{ ...s, providerAccountId: '2' }]));
    expect(r.updates[0]!.patch.status).toBe('cancelled');
    expect(r.inserts).toHaveLength(1);
  });
  it('ignores the provider’s old record of a failure that was sent again', () => {
    const p = failed({ providerPostId: null, pastPostIds: ['old'], pendingAttemptFor: iso(ms(NOW) + HOUR) });
    const r = recon([p], snap([remote({ kind: 'failed', id: 'old', caption: p.caption, at: p.plannedAt, error: 'x' })]));
    expect(r.inserts).toEqual([]);
    expect(r.updates).toEqual([]);
  });
  it('finds the repost in the queue, then marks the original recovered when it is up', () => {
    const p = failed({ providerPostId: null, pastPostIds: ['old'], retryCount: 1, pendingAttemptFor: iso(ms(NOW) + HOUR) });
    const queued = after(p, snap([remote({ id: 's-new', caption: p.caption, at: iso(ms(NOW) + HOUR) })]));
    expect(queued).toMatchObject({ status: 'scheduled', providerScheduleId: 's-new' });
    const up = after(queued, snap([remote({ kind: 'published', id: 'new', caption: p.caption, at: iso(ms(NOW) + HOUR) })], { takenAt: iso(ms(NOW) + 2 * HOUR) }));
    expect(up).toMatchObject({ status: 'published', resolution: 'recovered', plannedAt: p.plannedAt });
  });
});

describe('recovery', () => {
  const plan = (p: Placement, others: Placement[] = [], o: { account?: PublishingAccount; lastPublishedAt?: string | null; looked?: boolean } = {}) =>
    planRecovery(p, { now: NOW, timezone: TZ, account: o.account ?? account({ platform: p.platform }), others: [p, ...others], limits: LIMITS, lastPublishedAt: o.lastPublishedAt ?? null, looked: o.looked ?? true });
  it('never sends what is already up, or already queued again', () => {
    const p = failed();
    const hand = live(iso(ms(NOW) - HOUR), { mediaFingerprint: p.mediaFingerprint });
    expect(plan(p, [hand])).toMatchObject({ action: 'resolve', resolution: 'already_published', by: hand.id });
    const again = post({ mediaFingerprint: p.mediaFingerprint });
    expect(plan(p, [again])).toMatchObject({ action: 'resolve', resolution: 'replaced', by: again.id });
  });
  it('waits while an earlier send is unaccounted for', () => expect(plan(failed({ pendingAttemptFor: NOW })).action).toBe('wait'));
  it('keeps an expired login’s post until a later success proves the login works', () => {
    const p = failed({ failureCategory: 'auth_expired' });
    expect(plan(p, [], { lastPublishedAt: iso(ms(NOW) - DAY) }).action).toBe('wait');
    expect(plan(p, [], { lastPublishedAt: iso(ms(NOW) - HOUR) }).action).toBe('repost');
  });
  it('moves a limited TikTok post to a window that fits', () => {
    const p = failed({ platform: 'tiktok', accountId: 'fake:4', failureCategory: 'account_limit' });
    const others = ['1', '2', '3'].map((a, i) => post({ platform: 'tiktok', accountId: `fake:${a}`, scheduledAt: iso(ms(NOW) + (3 + i) * HOUR) }));
    const r = plan(p, others, { account: account({ platform: 'tiktok' }) });
    if (r.action !== 'repost') throw new Error(r.why);
    expect(fitsLimits({ id: p.id, accountId: p.accountId, platform: 'tiktok', at: r.at }, others.map((o) => ({ id: o.id, accountId: o.accountId, platform: 'tiktok', at: o.scheduledAt! })), LIMITS)).toBe(true);
  });
  it('asks for a look when nobody has seen the account, unless the post cannot have got that far', () => {
    expect(plan(failed(), [], { looked: false }).action).toBe('ask');
    expect(plan(failed({ failureCategory: 'account_limit' }), [], { looked: false }).action).toBe('repost');
  });
  it('stops after its last try and asks', () => {
    expect(plan(failed({ retryCount: 2 })).action).toBe('repost');
    expect(plan(failed({ retryCount: 3 })).action).toBe('ask');
  });
  it.each(['invalid_media', 'invalid_settings', 'platform_rejected', 'lost', 'unknown', 'duplicate'] as const)('does not send %s again', (failureCategory) => expect(plan(failed({ failureCategory })).action).toBe('ask'));
  it('leaves a post tied to its day, or not approved, to a person', () => {
    expect(plan(failed({ caption: 'Tonight: the last page', failureCategory: 'account_limit' })).action).toBe('ask');
    expect(plan(failed({ approval: 'needs_changes' })).action).toBe('ask');
  });
});

describe('checks before posting', () => {
  const facts = (url: string, o = {}) => new Map([[url, { url, reachable: true, error: null, bytes: 9e6, mediaType: 'video/mp4', width: 1080, height: 1920, durationS: 20, videoCodec: 'h264', hasAudio: true, ...o }]]);
  const codes = (p: Placement, o: { media?: ReturnType<typeof facts>; account?: PublishingAccount; others?: Placement[] } = {}) =>
    validatePlacement(p, { now: NOW, account: o.account ?? account({ platform: p.platform }), media: o.media ?? facts(p.mediaUrls[0]!), others: o.others ?? [], limits: LIMITS, subscriptionActive: true });
  it('passes a sound post', () => expect(codes(post({ settings: { isAiGenerated: true } }))).toEqual([]));
  it('finds a wrong brand, a dead file, a long film, a codec and a repeat', () => {
    const p = post();
    const has = (code: string, f: ReturnType<typeof codes>) => expect(f.map((x) => x.code)).toContain(code);
    has('wrong_brand', codes(p, { account: account({ brand: 'other' }) }));
    has('media_unreachable', codes(p, { media: facts(p.mediaUrls[0]!, { reachable: false, error: 'HTTP 404' }) }));
    has('video_length', codes(p, { media: facts(p.mediaUrls[0]!, { durationS: 5000 }) }));
    has('video_codec', codes(p, { media: facts(p.mediaUrls[0]!, { videoCodec: 'prores' }) }));
    has('already_posted', codes(p, { others: [live(iso(ms(NOW) - DAY), { mediaFingerprint: p.mediaFingerprint })] }));
    has('caption_too_long', codes(post({ platform: 'x', caption: 'a'.repeat(281) })));
    has('account_not_connected', codes(p, { account: account({ health: 'needs_reconnect' }) }));
    has('over_plan_limit', codes(post({ platform: 'tiktok', accountId: 'fake:4' }), { others: ['1', '2', '3'].map((a) => post({ platform: 'tiktok', accountId: `fake:${a}`, scheduledAt: iso(ms(NOW) + DAY - HOUR) })) }));
  });
  it('says unknown, not passed, for a file nobody has read', () => {
    const f = codes(post({ settings: { isAiGenerated: true } }), { media: new Map() as ReturnType<typeof facts> });
    expect(f.map((x) => x.level)).toEqual(['unknown']);
    expect(validationState(f)).toBe('warning');
  });
});

describe('health', () => {
  const listed = { providerAccountId: '1', platform: 'instagram', handle: 'a', connected: true, note: null };
  it('claims healthy only on a recent success', () => {
    expect(accountHealth(listed, [], NOW).health).toBe('unknown');
    expect(accountHealth(listed, [live(iso(ms(NOW) - HOUR))], NOW).health).toBe('healthy');
    expect(accountHealth(listed, [live(iso(ms(NOW) - DAY)), failed({ failureCategory: 'auth_expired' })], NOW).health).toBe('needs_reconnect');
    expect(accountHealth(listed, [live(iso(ms(NOW) - HOUR)), failed({ failureCategory: 'auth_expired' })], NOW).health).toBe('healthy');
    expect(accountHealth({ ...listed, connected: false }, [], NOW).health).toBe('needs_reconnect');
    expect(accountHealth(undefined, [], NOW).health).toBe('disconnected');
  });
});

describe('exceptions', () => {
  const run = (rows: Placement[], accounts = [account()], queued = 0) => detectIssues({ now: NOW, timezone: TZ, accounts, rows, limits: LIMITS, queued });
  const cover = () => [0, 1, 2, 3, 4].map((d) => post({ scheduledAt: iso(ms(NOW) + d * DAY + HOUR), plannedAt: iso(ms(NOW) + d * DAY + HOUR) }));
  it('is silent when all is well', () => expect(run(cover())).toEqual([]));
  it('finds a hole, a shortage, a repeat, a stuck post and a lost connection', () => {
    const kinds = (rows: Placement[], accounts?: PublishingAccount[]) => run(rows, accounts).map((i) => i.kind);
    expect(kinds(cover().filter((_, i) => i !== 2))).toEqual(['day_without_post']);
    expect(kinds(cover().slice(0, 2))).toEqual(['content_running_out']);
    const c = cover();
    expect(kinds([...c.slice(0, 4), { ...c[4]!, mediaFingerprint: c[0]!.mediaFingerprint }])).toEqual(['duplicate_upcoming']);
    expect(kinds([...cover(), post({ status: 'submitted', scheduledAt: iso(ms(NOW) - 2 * HOUR), plannedAt: iso(ms(NOW) - 2 * HOUR) })])).toEqual(['never_published']);
    expect(kinds([], [account({ health: 'needs_reconnect' })])).toEqual(['account_connection']);
  });
  it('lets an every-other-day account rest a day', () => {
    const rows = [1, 3, 5].map((d) => post({ scheduledAt: iso(ms(NOW) + d * DAY) }));
    expect(run(rows, [account({ expectEveryDays: 2 })])).toEqual([]);
  });
  it('warns before a TikTok limit is hit', () => {
    const accounts = ['1', '2', '3', '4'].map((a) => account({ id: `fake:${a}`, providerAccountId: a, platform: 'tiktok', expectEveryDays: 0 }));
    const rows = accounts.map((a, i) => post({ accountId: a.id, platform: 'tiktok', scheduledAt: iso(ms(NOW) + (i + 1) * HOUR) }));
    expect(run(rows, accounts).map((i) => [i.kind, i.placementId])).toEqual([['limit_ahead', rows[3]!.id]]);
  });
});

it('fills the queue soonest first, within room and limits', () => {
  const w = (h: number, o: Partial<Placement> = {}) => post({ status: 'waiting', scheduledAt: null, providerScheduleId: null, plannedAt: iso(ms(NOW) + h * HOUR), ...o });
  const [late, soon, bad, held] = [w(9), w(2), w(1, { validation: 'failed' }), w(1, { approval: 'needs_changes' })];
  expect(pickForQueue([late, soon, bad, held], LIMITS, { now: NOW, queued: 199, max: 20 })).toEqual([soon]);
  expect(pickForQueue([late, soon], LIMITS, { now: NOW, queued: 200, max: 20 })).toEqual([]);
});

it('filters dispatch eligibility without removing protected rows from rolling limits',()=>{
 const held=post({status:'scheduled',platform:'tiktok',accountId:'protected',plannedAt:iso(ms(NOW)+HOUR),scheduledAt:iso(ms(NOW)+HOUR)});
 const candidate=post({status:'waiting',platform:'tiktok',accountId:'protected',plannedAt:iso(ms(NOW)+3*HOUR),scheduledAt:null});
 const ordinary=post({status:'waiting',platform:'tiktok',accountId:'ordinary',plannedAt:iso(ms(NOW)+2*HOUR),scheduledAt:null});
 const onlyFounder=new Set([candidate.id]);
 expect(pickForQueue([held,candidate,ordinary],LIMITS,{now:NOW,queued:0,max:20,eligibleIds:onlyFounder})).toEqual([candidate]);
 const strict={queuedPosts:200,rolling:[{platform:'tiktok',windowHours:24,distinctAccounts:3,postsPerAccount:1}]};
 expect(pickForQueue([held,candidate,ordinary],strict,{now:NOW,queued:0,max:20,eligibleIds:onlyFounder})).toEqual([]);
});

it('keeps feed states honest', () => {
  expect(feedState({ status: 'submitted', retryCount: 0, resolution: null })).toBe('pending');
  expect(feedState({ status: 'published', retryCount: 1, resolution: 'recovered' })).toBe('recovered');
  expect(successRate([])).toMatchObject({ rate: null });
  expect(successRate(['published', 'recovered', 'failed', 'scheduled']).rate).toBeCloseTo(2 / 3);
  const id = '00000000-0000-4000-8000-000000000001';
  expect(decodeCursor(encodeCursor(NOW, id))).toEqual({ updatedAt: NOW, id });
  expect(decodeCursor('nonsense')).toBeNull();
});

describe('Blotato', () => {
  const answer = (status: number, body: unknown) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
  const input = { providerAccountId: '1', platform: 'x', caption: 'c', mediaUrls: [], settings: {}, at: NOW };
  it('separates refused from maybe', async () => {
    expect((await new BlotatoLedgerProvider('k', answer(201, { postSubmissionId: 'q' })).schedule(input)).outcome).toBe('accepted');
    expect((await new BlotatoLedgerProvider('k', answer(422, { message: 'no' })).schedule(input)).outcome).toBe('refused');
    expect((await new BlotatoLedgerProvider('k', answer(502, {})).schedule(input)).outcome).toBe('ambiguous');
    expect((await new BlotatoLedgerProvider('k', answer(201, {})).schedule(input)).outcome).toBe('ambiguous');
    expect((await new BlotatoLedgerProvider('k', (async () => { throw new Error('timeout'); }) as unknown as typeof fetch).schedule(input)).outcome).toBe('ambiguous');
  });
  it('always schedules, under the provider’s own platform name', async () => {
    let body: { scheduledTime?: string; post?: { target?: { targetType?: string } } } = {};
    await new BlotatoLedgerProvider('k', (async (_u: string, i: RequestInit) => { body = JSON.parse(String(i.body)); return new Response('{"postSubmissionId":"q"}'); }) as unknown as typeof fetch).schedule(input);
    expect(body.scheduledTime).toBe(NOW);
    expect(body.post?.target?.targetType).toBe('twitter');
  });
  it('keeps absent apart from zero', () => {
    expect(fromMetrics({ fetchedAt: NOW, metrics: { viewsCount: '0' } })).toMatchObject({ views: 0, likes: null });
    expect(fromMetrics({ fetchedAt: NOW, metrics: {} })).toBe('empty');
    expect(fromMetrics(null)).toBeNull();
  });
});

it('calls a post absent only when the platform says so', async () => {
  const check = (status: number) => checkPublicPost({ platform: 'youtube', url: 'https://www.youtube.com/shorts/abcdefghijk', handle: 'A Channel' }, (async () => new Response('', { status })) as unknown as typeof fetch);
  expect((await check(200)).result).toBe('visible');
  expect((await check(404)).result).toBe('absent');
  expect((await check(429)).result).toBe('inconclusive');
});

it('takes a YouTube count only when it belongs to our video', () => {
  const entry = (id: string, label: string) => `viewCountEntityKey":"${Buffer.from(`\u0012\u000b${id} `).toString('base64').replaceAll('=', '%3D')}","x":{"accessibilityText":"${label}"}`;
  const page = [entry('otherotherx', '9,999 views'), entry('abcdefghijk', '1,234 views')].join('').replaceAll('"', '\\x22');
  expect(youtubeViews(page, 'abcdefghijk')).toBe(1234);
  expect(youtubeViews(entry('abcdefghijk', 'No views'), 'abcdefghijk')).toBe(0);
  expect(youtubeViews(page, 'zzzzzzzzzzz')).toBeNull();
});

it('takes TikTok and Instagram counts only from our own post', async () => {
  const tiktok = '"authorStats":{"diggCount":999},"itemStruct":{"id":"70000000001","author":{"stats":1},"stats":{"diggCount":2,"shareCount":1,"commentCount":0,"playCount":70}}';
  expect(tiktokCounts(tiktok, '70000000001')).toEqual({ views: 70, likes: 2, comments: 0, shares: 1 });
  expect(tiktokCounts(tiktok, '70000000002')).toBeNull();
  const reel = '{\\"shortcode\\":\\"AbCdEf\\",\\"video_view_count\\":519,\\"edge_media_to_comment\\":{\\"count\\":0},\\"edge_liked_by\\":{\\"count\\":8}}';
  expect(instagramCounts(reel, 'AbCdEf')).toEqual({ views: 519, likes: 8, comments: 0, shares: null });
  expect(instagramCounts(reel.replace('video_view_count', 'x'), 'AbCdEf')).toMatchObject({ views: null, likes: 8 });
  expect(instagramCounts(reel, 'Other')).toBeNull();
  const never = (async () => { throw new Error('asked'); }) as unknown as typeof fetch;
  expect(await readPublicCounts({ platform: 'tiktok', postId: '70000000001', url: 'https://elsewhere.test/@a/video/70000000001' }, never)).toBeNull();
});

describe('the account’s own page', () => {
  const page = (media: Array<[string, string, string]>, count = 40) => (async () => new Response(`x{"contextJSON":${JSON.stringify(JSON.stringify({ context: { username: 'acme', posts_count: count, graphql_media: media.map(([shortcode, text, at]) => ({ shortcode_media: { shortcode, taken_at_timestamp: ms(at) / 1000, edge_media_to_caption: { edges: [{ node: { text } }] } } })) } }))}}`)) as unknown as typeof fetch;
  const ig = { platform: 'instagram', handle: 'acme' };
  it('finds a failed post that is up after all', async () => {
    const p = failed({ caption: 'Half a batch.\n\nWhat stops you?' });
    const list = await readPublicAccount(ig, page([['AAA', 'Another', NOW], ['BBB', 'Half a batch.\n\nWhat stops you? ', iso(ms(NOW) - HOUR)]]));
    expect(findPublic(list, p)?.postId).toBe('BBB');
    expect(findPublic(list, failed({ caption: 'Something else' }))).toBeUndefined();
  });
  it('says it has looked only when the list reaches back far enough', async () => {
    const p = failed();
    expect(covers(await readPublicAccount(ig, page([['A', 'x', NOW]])), p)).toBe(false);
    expect(covers(await readPublicAccount(ig, page([['A', 'x', NOW], ['B', 'y', iso(ms(NOW) - DAY)]])), p)).toBe(true);
    expect(covers(await readPublicAccount(ig, page([['A', 'x', NOW]], 1)), p)).toBe(true);
    expect(await readPublicAccount(ig, (async () => new Response('log in')) as unknown as typeof fetch)).toBeNull();
    expect(await readPublicAccount({ ...ig, platform: 'tiktok' }, page([]))).toBeNull();
  });
});
