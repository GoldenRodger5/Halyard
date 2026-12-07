import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from '../app/media/[id]/route';
const mocks = vi.hoisted(() => ({ one: vi.fn(), operator: vi.fn(), bytes: vi.fn() }));
vi.mock('./db', () => ({ one: mocks.one }));
vi.mock('./auth', () => ({ getOperator: mocks.operator }));
vi.mock('@halyard/core/storedAssetBytes', () => ({ readStoredAssetBytes: mocks.bytes }));
afterEach(() => vi.clearAllMocks());
const id = '11111111-1111-4111-8111-111111111111';
const bytes = Buffer.from('exact privately reviewed movie bytes');
const asset = { storage_path: `studio_import/${createHash('sha256').update(bytes).digest('hex')}.mp4`, public_url: null, mime_type: 'video/mp4', bytes: bytes.length };
const get = (range?: string) => GET(new NextRequest(`http://localhost/media/${id}`, { headers: range ? { range } : {} }), { params: Promise.resolve({ id }) });
describe('private canonical draft movie review', () => {
  it('rejects unauthenticated requests before reading any unapproved bytes', async () => {
    mocks.one.mockResolvedValue(asset); mocks.operator.mockResolvedValue(null);
    expect((await get()).status).toBe(401); expect(mocks.bytes).not.toHaveBeenCalled();
  });
  it('serves actual exact bytes and valid ranges privately without making an asset public', async () => {
    mocks.one.mockResolvedValue(asset); mocks.operator.mockResolvedValue({ email: 'reviewer@example.test' }); mocks.bytes.mockResolvedValue(bytes);
    const result = await get('bytes=2-7');
    expect(result.status).toBe(206); expect(Buffer.from(await result.arrayBuffer())).toEqual(bytes.subarray(2, 8));
    expect(result.headers.get('cache-control')).toBe('private, no-store');
    expect(result.headers.get('content-range')).toBe(`bytes 2-7/${bytes.length}`);
    expect(mocks.one.mock.calls).toHaveLength(1);
  });
  it('refuses same-size tampering and invalid ranges rather than presenting a different movie', async () => {
    mocks.one.mockResolvedValue(asset); mocks.operator.mockResolvedValue({ email: 'reviewer@example.test' }); mocks.bytes.mockResolvedValue(Buffer.alloc(bytes.length, 42));
    expect((await get()).status).toBe(404);
    mocks.bytes.mockResolvedValue(bytes); expect((await get('bytes=999-1000')).status).toBe(416);
  });
});
