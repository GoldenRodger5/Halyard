/**
 * X `deletePost` and the read-only identity lookup, against a recorded fetch. Nothing reaches X.
 * Provider documentation: DELETE /2/tweets/:id answers { data: { deleted: true } }
 * (https://docs.x.com/x-api/posts/delete-post). The adapter's own cost note says reading your own
 * data is the cheap path; a delete's price is not stated in this repo, so none is asserted.
 */
import { describe, expect, it } from 'vitest';
import { PublishError, type PublishAccount } from './types.js';
import { XAdapter } from './x.js';

interface Call { url: string; method: string }
function account(fetchImpl: typeof fetch): PublishAccount {
  return { id: 'acct-1', platform: 'x', handle: '@recipefix', platformUserId: '1850000000000000099', capabilityState: 'live', tokens: { accessToken: 'tok', scopes: [] }, meta: { fetchImpl } };
}
function recorder(answer: () => Response | Promise<Response>) {
  const calls: Call[] = [];
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => { calls.push({ url: String(input), method: init?.method ?? 'GET' }); return answer(); }) as unknown as typeof fetch;
  return { calls, fetchImpl };
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const caught = async (p: Promise<unknown>): Promise<PublishError> => p.then(() => { throw new Error('expected a failure'); }, (e) => e as PublishError);

describe('X deletePost', () => {
  it('sends exactly one DELETE /2/tweets/:id and reports the provider\'s own confirmation', async () => {
    const r = recorder(() => json({ data: { deleted: true } }));
    const out = await new XAdapter().deletePost({ platformPostId: '1850000000000000001' }, account(r.fetchImpl));
    expect(r.calls).toEqual([{ url: 'https://api.x.com/2/tweets/1850000000000000001', method: 'DELETE' }]);
    expect(out.deleted).toBe(true);
  });
  it('does not call a response without data.deleted === true a deletion', async () => {
    const r = recorder(() => json({ data: { deleted: false } }));
    expect((await new XAdapter().deletePost({ platformPostId: '1850000000000000001' }, account(r.fetchImpl))).deleted).toBe(false);
  });
  it.each([['digits with a path', '123/../users/me'], ['empty', ''], ['letters', 'abc'], ['a query', '1?x=1']])('refuses a post id that is %s before any network call', async (_n, id) => {
    const r = recorder(() => json({}));
    const e = await caught(new XAdapter().deletePost({ platformPostId: id }, account(r.fetchImpl)));
    expect(e.kind).toBe('permanent');
    expect(r.calls).toHaveLength(0);
  });
  it('marks a 503 ambiguous: the post may be gone, so the caller must not retry', async () => {
    const r = recorder(() => json({}, 503));
    const e = await caught(new XAdapter().deletePost({ platformPostId: '1850000000000000001' }, account(r.fetchImpl)));
    expect(e.ambiguous).toBe(true);
    expect(r.calls).toHaveLength(1);
  });
  it('marks a dropped connection ambiguous', async () => {
    const r = recorder(() => { throw new Error('socket hang up'); });
    expect((await caught(new XAdapter().deletePost({ platformPostId: '1850000000000000001' }, account(r.fetchImpl)))).ambiguous).toBe(true);
  });
  it.each([[403], [404], [429]])('passes a definitive %s through as NOT ambiguous', async (status) => {
    const r = recorder(() => json({ title: 'no' }, status));
    const e = await caught(new XAdapter().deletePost({ platformPostId: '1850000000000000001' }, account(r.fetchImpl)));
    expect(e.ambiguous).toBe(false);
    expect(e.status).toBe(status);
  });
});

describe('X readLiveIdentity', () => {
  it('is one GET /2/users/me with no optional fields, returning id and username', async () => {
    const r = recorder(() => json({ data: { id: '1850000000000000099', username: 'recipefix', name: 'RecipeFix' } }));
    const out = await new XAdapter().readLiveIdentity!(account(r.fetchImpl));
    expect(r.calls).toEqual([{ url: 'https://api.x.com/2/users/me', method: 'GET' }]);
    expect(out).toEqual({ platformUserId: '1850000000000000099', handle: 'recipefix' });
  });
  it('treats a response with no user as malformed, not as an identity', async () => {
    const r = recorder(() => json({ data: {} }));
    expect((await caught(new XAdapter().readLiveIdentity!(account(r.fetchImpl)))).kind).toBe('malformed_response');
  });
});
