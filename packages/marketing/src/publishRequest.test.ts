import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { publishRun } from './publish.js';
import { buildPublicationRequest } from './publishRequest.js';
import type { StudioRecord } from './studio.js';

const dirs: string[] = [];
const temp = () => { const dir = mkdtempSync(path.join(os.tmpdir(), 'halyard-publish-')); dirs.push(dir); return dir; };
const record = (): StudioRecord => ({
  schema: 1, id: 'fixture', brand: 'recipefix', format: 'text', summary: 'Fixture', made_at: '2026-12-02T12:00:00Z',
  outputs: {}, posts: { x: { platform: 'x', kind: 'text', text: 'An exact caption', media: [] } },
  sources: [], claims: [], assets: [], qa: { passed: true, checks: [] }, cost_usd: 0, disclosures: { commercial: true },
});
const target = () => ({ key: 'x', post: record().posts.x!, provider: 'blotato' as const, workspaceId: 'workspace-a', accountId: 'account-a', handle: '@recipefix', target: { targetType: 'twitter' } as Record<string, unknown>, mediaPaths: [] as string[] });

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('exact publication review requests', () => {
  it('binds actual file bytes and ordered media, never granting owner approval', async () => {
    const dir = temp();
    writeFileSync(path.join(dir, 'still.png'), 'first bytes');
    const post = { ...target(), mediaPaths: ['still.png'] };
    const first = await buildPublicationRequest(record(), 'recipefix', [post], '2026-12-03T13:00:00Z', dir);
    expect(first.approval).toBe('owner_approval_required');
    expect(first.identityVerification).toBe('required');
    expect(first.posts[0]!.media[0]!.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(await buildPublicationRequest(record(), 'recipefix', [post], '2026-12-03T13:00:00Z', dir)).toEqual(first);
    writeFileSync(path.join(dir, 'still.png'), 'other bytes');
    expect((await buildPublicationRequest(record(), 'recipefix', [post], '2026-12-03T13:00:00Z', dir)).requestSha256).not.toBe(first.requestSha256);
  });

  it.each(['workspaceId', 'accountId', 'handle'] as const)('invalidates the request after %s changes', async (field) => {
    const base = await buildPublicationRequest(record(), 'recipefix', [target()], '2026-12-03T13:00:00Z', temp());
    const changed = await buildPublicationRequest(record(), 'recipefix', [{ ...target(), [field]: 'different' }], '2026-12-03T13:00:00Z', temp());
    expect(changed.requestSha256).not.toBe(base.requestSha256);
  });

  it('invalidates changed copy, disclosures, brand, publication time or target options', async () => {
    const make = (r = record(), brand = 'recipefix', at = '2026-12-03T13:00:00Z', t = target()) => buildPublicationRequest(r, brand, [t], at, temp());
    const base = (await make()).requestSha256;
    const changedCopy = record(); changedCopy.posts.x!.text = 'A different caption';
    const changedDisclosure = record(); changedDisclosure.disclosures = { commercial: false };
    for (const changed of [await make(changedCopy), await make(changedDisclosure), await make(record(), 'anotherbrand'), await make(record(), 'recipefix', '2026-12-03T14:00:00Z'), await make(record(), 'recipefix', '2026-12-03T13:00:00Z', { ...target(), target: { targetType: 'twitter', changed: true } })]) {
      expect(changed.requestSha256).not.toBe(base);
    }
  });

  it('refuses missing media and ambiguous publication time', async () => {
    await expect(buildPublicationRequest(record(), 'recipefix', [{ ...target(), mediaPaths: ['missing.png'] }], undefined, temp())).rejects.toThrow();
    await expect(buildPublicationRequest(record(), 'recipefix', [target()], '2026-12-03T13:00:00', temp())).rejects.toThrow(/timezone/);
  });
});

describe('lean publisher cannot authorize publication', () => {
  it('refuses live publication before any provider call or credential read', async () => {
    const fetch = vi.fn(); vi.stubGlobal('fetch', fetch);
    await expect(publishRun('/does-not-exist', { live: true })).rejects.toThrow(/owner approval/);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects brand override conflicts', async () => {
    const dir = temp(); writeFileSync(path.join(dir, 'record.json'), JSON.stringify(record()));
    await expect(publishRun(dir, { live: false, brand: 'momentcircuit' })).rejects.toThrow(/conflicts/);
  });

  it('exports an unapproved dry run without contacting a provider', async () => {
    const dir = temp(); writeFileSync(path.join(dir, 'record.json'), JSON.stringify(record()));
    const fetch = vi.fn(); vi.stubGlobal('fetch', fetch); vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.stubEnv('BLOTATO_ACCOUNT_RECIPEFIX_X', 'account-a');
    await publishRun(dir, { live: false, only: ['x'] });
    const request = JSON.parse(readFileSync(path.join(dir, 'publication-request.json'), 'utf8'));
    expect(request.approval).toBe('owner_approval_required');
    expect(request.posts[0].workspaceId).toBeNull();
    expect(request.scheduledAt).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
    // Even a forged local approval cannot re-enable the duplicate publication path.
    writeFileSync(path.join(dir, 'publication-request.json'), JSON.stringify({ ...request, approval: 'approved' }));
    await expect(publishRun(dir, { live: true })).rejects.toThrow(/disabled/);
    expect(fetch).not.toHaveBeenCalled();
  });
});
