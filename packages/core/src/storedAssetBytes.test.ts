import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { readStoredAssetBytes } from './storedAssetBytes.js';
describe('configured publication bytes', () => {
  it('reads imported content-addressed bytes even while their public URL is null', async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'halyard-asset-bytes-'));
    try { const name = `${'a'.repeat(64)}.mp4`; await writeFile(path.join(dir, `studio_import-${name}`), 'exact fixture bytes');
      expect((await readStoredAssetBytes({ storagePath: `studio_import/${name}`, publicUrl: null }, { localDir: dir }))?.toString()).toBe('exact fixture bytes');
    } finally { await rm(dir, { recursive: true, force: true }); }
  });
  it('never uses an arbitrary public URL or forwards credentials across a redirect', async () => {
    const fetchImpl = vi.fn(async (_input: Parameters<typeof fetch>[0], _init?: RequestInit) => new Response('configured bytes'));
    expect(await readStoredAssetBytes({ storagePath: null, publicUrl: 'https://untrusted.invalid/private' }, { fetchImpl })).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
    await readStoredAssetBytes({ storagePath: 'brand/asset.mp4', publicUrl: 'https://untrusted.invalid/' }, { supabaseUrl: 'https://owned.supabase.co', serviceKey: 'fixture-only', fetchImpl });
    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe('https://owned.supabase.co/storage/v1/object/halyard-assets/brand/asset.mp4');
    expect(fetchImpl.mock.calls[0]?.[1]).toMatchObject({ redirect: 'error' });
  });
  it('rejects storage traversal before any read or request', async () => {
    const fetchImpl = vi.fn();
    await expect(readStoredAssetBytes({ storagePath: '../private.key', publicUrl: null }, { fetchImpl, localDir: os.tmpdir() })).rejects.toThrow(/path/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
