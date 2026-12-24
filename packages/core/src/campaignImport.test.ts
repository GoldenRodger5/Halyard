import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CAMPAIGN_PLACEMENT_NAMESPACE, assertFrozenFinalLink, contentItemIdFor, importCampaignManifest, importPlacement, joinAttributionToCampaign, readbackFinalLink, uuidV5, type ImportablePlacement } from './campaignImport.js';
import type { CampaignManifest } from './campaignManifest.js';
import { createOwnerPublicationApproval, requireUnchangedSnapshot, signPublicationIdentityReadback, type PublicationSnapshot } from './publicationApproval.js';
import { buildAttributionQuery, readUtmContent, stampUtm, type AttributionRow } from './scoring/attribution.js';

const load = (): CampaignManifest => JSON.parse(readFileSync(new URL('../../../docs/campaigns/recipefix-v1/CAMPAIGN_MANIFEST_20261209.json', import.meta.url), 'utf8'));
const placement = (m: CampaignManifest, id: string) => m.placements.find((p) => p.placementId === id)!;
const X10 = 'rfv1-w3-x10:x:text';
const row = (contentItemId: string, over: Partial<AttributionRow> = {}): AttributionRow => ({ contentItemId, sessions: 0, signups: 0, activatedUsers: 0, adaptations: 0, saves: 0, cookStarts: 0, paidConversions: 0, ...over });

describe('campaign import: the real importer consumes the real manifest', () => {
  it('computes UUIDv5 exactly as RFC 4122 and Python do (known vector)', () => {
    expect(uuidV5('python.org', '6ba7b810-9dad-11d1-80b4-00c04fd430c8')).toBe('886313e1-3b8a-5372-9b90-0c9aee199e5d');
    expect(CAMPAIGN_PLACEMENT_NAMESPACE).toBe('6f0a3c2e-5b1d-4c7a-9e84-2d1f0b7a5c93');
  });

  it('imports all 85 placements with no problem and one distinct content item UUID each', () => {
    const m = load();
    const { items, problems } = importCampaignManifest(m);
    expect(problems).toEqual([]);
    expect(items).toHaveLength(85);
    expect(new Set(items.map((i) => i.contentItemId)).size).toBe(85);
  });

  it('agrees with the join the manifest carries (the Python builder and the TypeScript importer mint the same link)', () => {
    const m = load();
    const { items } = importCampaignManifest(m);
    const bad = m.placements.filter((p, i) => {
      const it = items[i]!, j = p.attributionJoin;
      return it.contentItemId !== j.contentItemId || it.finalLinkUrl !== j.finalLinkUrl || it.linkUrl !== j.linkUrl || it.finalCopySha256 !== j.finalCopySha256 || (it.finalCopy !== p.copy ? it.finalCopy : null) !== j.finalCopy;
    });
    expect(bad.map((p) => p.placementId)).toEqual([]);
  });
});

describe('campaign import: stamp and readback keep the production scoring join', () => {
  it('stamps utm_medium=social and the content item UUID, and never the manifest slug or organic_social', () => {
    const m = load();
    const p = placement(m, 'rfv1-w1-product-intro:tiktok:video_9x16');
    const it = importPlacement(p as unknown as ImportablePlacement);
    const u = new URL(it.finalLinkUrl);
    expect(u.searchParams.get('utm_medium')).toBe('social');
    expect(u.searchParams.get('utm_campaign')).toBe('recipefix_v1');
    expect(u.searchParams.get('utm_source')).toBe('tiktok');
    expect(u.searchParams.get('utm_content')).toBe(it.contentItemId);
    expect(it.finalLinkUrl).not.toContain('organic_social');
    expect(it.finalLinkUrl).not.toContain(p.utm.utm_content + '&');
    expect(u.pathname).toBe('/adapt');
    // the stamp is the one the worker uses: identical to calling stampUtm directly
    expect(it.finalLinkUrl).toBe(stampUtm('https://recipefix.app/adapt', { platform: 'tiktok', category: 'recipefix_v1', contentItemId: it.contentItemId }));
    // the UUID reads back through the production reader
    expect(readUtmContent(it.finalLinkUrl)).toBe(it.contentItemId);
  });

  it('the production query selects exactly the medium the importer stamps (a manifest link would have been invisible to it)', () => {
    expect(buildAttributionQuery('2026-12-01T00:00:00Z')).toContain("$initial_utm_medium = 'social'");
    const m = load();
    const p = placement(m, X10);
    expect(new URL(p.destinationUrl).searchParams.get('utm_medium')).toBe('organic_social');
    expect(new URL(importPlacement(p as unknown as ImportablePlacement).finalLinkUrl).searchParams.get('utm_medium')).toBe('social');
  });

  it('is deterministic: importing twice gives the identical id, link and copy hash', () => {
    const p = placement(load(), X10) as unknown as ImportablePlacement;
    expect(importPlacement(p)).toEqual(importPlacement(structuredClone(p)));
  });

  it('mints the final link BEFORE the copy hash: the X text carries the stamped link and its hash is of that copy', async () => {
    const { createHash } = await import('node:crypto');
    const p = placement(load(), X10);
    const it = importPlacement(p as unknown as ImportablePlacement);
    expect(p.copy).toContain('organic_social');
    expect(it.finalCopy).toContain(it.finalLinkUrl);
    expect(it.finalCopy).not.toContain('{link}');
    expect(it.finalCopy).not.toContain('organic_social');
    expect(it.finalCopySha256).toBe(createHash('sha256').update(it.finalCopy!, 'utf8').digest('hex'));
    expect(it.finalCopySha256).not.toBe(p.copySha256);
  });

  it('readback refuses a link the scoring query would drop or that names the wrong item', () => {
    const it = importPlacement(placement(load(), X10) as unknown as ImportablePlacement);
    expect(readbackFinalLink(it)).toEqual({ ok: true });
    expect(readbackFinalLink({ ...it, finalLinkUrl: it.finalLinkUrl.replace('utm_medium=social', 'utm_medium=organic_social') }).ok).toBe(false);
    expect(readbackFinalLink({ ...it, finalLinkUrl: it.finalLinkUrl.replace(it.contentItemId, 'w3-x10') }).ok).toBe(false);
    expect(readbackFinalLink({ ...it, finalCopy: 'Try it {link}' }).ok).toBe(false);
  });
});

describe('campaign import: approval invalidation (the final link is frozen before the snapshot)', () => {
  const key = 'fixture-only-approval-key-at-least-32-bytes';
  const now = Date.parse('2026-12-11T20:00:00.000Z');
  const identity = { provider: 'blotato', workspaceId: 'workspace-a', accountId: 'account-a', providerAccountId: 'provider-account-a', platform: 'x', handle: '@Recipe_Fix', platformUserId: 'native-a' };
  const readback = () => signPublicationIdentityReadback({ ...identity, source: 'provider_readback', observedAt: new Date(now).toISOString(), responseSha256: 'a'.repeat(64) } as never, key);
  const snapshotOf = (contentItemId: string, body: string, finalLink: string): PublicationSnapshot => ({
    schema: 1, contentItemId, brand: 'recipefix', platform: 'x', scheduledAt: '2026-12-20T15:00:00.000Z', identity: { ...identity }, media: [],
    payload: { item: { id: contentItemId, platform: 'x', format: 'text', body, finalLink, scheduledAt: '2026-12-20T15:00:00.000Z' }, assets: [], disclosures: { ai: false } },
  });

  it('an owner approval over the imported copy and link holds, and breaks the moment either is restamped', () => {
    const it = importPlacement(placement(load(), X10) as unknown as ImportablePlacement);
    const approved = snapshotOf(it.contentItemId, it.finalCopy!, it.finalLinkUrl);
    const approval = createOwnerPublicationApproval(approved, 'owner@example.test', readback(), key, now);
    expect(() => requireUnchangedSnapshot(approval, snapshotOf(it.contentItemId, it.finalCopy!, it.finalLinkUrl), key)).not.toThrow();
    const restamped = stampUtm(it.linkUrl, { platform: 'x', category: 'recipefix_v1', contentItemId: 'w3-x10' });
    expect(() => requireUnchangedSnapshot(approval, snapshotOf(it.contentItemId, it.finalCopy!, restamped), key)).toThrow(/reapproval/);
    expect(() => requireUnchangedSnapshot(approval, snapshotOf(it.contentItemId, it.finalCopy!.replace(it.finalLinkUrl, restamped), it.finalLinkUrl), key)).toThrow(/reapproval/);
  });

  it('assertFrozenFinalLink refuses a link that differs from the one minted at import, and a missing one', () => {
    const it = importPlacement(placement(load(), X10) as unknown as ImportablePlacement);
    expect(() => assertFrozenFinalLink(it, it.finalLinkUrl)).not.toThrow();
    expect(() => assertFrozenFinalLink(it, it.finalLinkUrl + '&utm_term=x')).toThrow(/never be restamped/);
    expect(() => assertFrozenFinalLink(it, null)).toThrow(/never be restamped/);
  });
});

describe('campaign import: brand isolation', () => {
  const base = (brand: string): ImportablePlacement => ({ brand, campaignId: 'camp', contentId: 'c1', placementId: 'c1:x:text', platform: 'x', destinationUrl: 'https://example.test/?utm_source=x', utm: { utm_campaign: 'camp', utm_content: 'c1' }, copy: 'hello', copyTemplate: null });

  it('the same placement id under two brands mints two different content item ids and two different links', () => {
    const a = importPlacement(base('recipefix')), b = importPlacement(base('kinolog'));
    expect(a.contentItemId).not.toBe(b.contentItemId);
    expect(a.contentItemId).toBe(contentItemIdFor('recipefix', 'camp', 'c1:x:text'));
    expect(a.finalLinkUrl).not.toBe(b.finalLinkUrl);
  });

  it('importing a RecipeFix manifest as another brand imports nothing and says why', () => {
    const r = importCampaignManifest(load(), 'kinolog');
    expect(r.items).toHaveLength(0);
    expect(r.problems).toHaveLength(85);
    expect(r.problems[0]).toMatch(/brand recipefix is not kinolog/);
  });

  it('another brand\'s attribution row is never attributed to a RecipeFix placement', () => {
    const { items } = importCampaignManifest(load());
    const foreign = importPlacement(base('kinolog'));
    const { joined, unmapped } = joinAttributionToCampaign([row(foreign.contentItemId, { sessions: 99 })], items);
    expect(unmapped.map((r) => r.contentItemId)).toEqual([foreign.contentItemId]);
    expect(joined.every((j) => j.status === 'no_data')).toBe(true);
  });
});

describe('campaign import: a placement with no data is not a placement with zero', () => {
  it('reports no_data with a null row when PostHog returned nothing, and measured (including real zeros) when it did', () => {
    const { items } = importCampaignManifest(load());
    const none = joinAttributionToCampaign([], items);
    expect(none.joined).toHaveLength(85);
    for (const j of none.joined) { expect(j.row).toBeNull(); expect(j.status).toBe('no_data'); }
    const target = items.find((i) => i.join.placementId === X10)!;
    const zero = joinAttributionToCampaign([row(target.contentItemId)], items);
    const hit = zero.joined.find((j) => j.placementId === X10)!;
    expect(hit.status).toBe('measured');
    expect(hit.row?.sessions).toBe(0);
    expect(zero.joined.filter((j) => j.status === 'no_data')).toHaveLength(84);
    expect(hit.contentId).toBe('rfv1-w3-x10');
  });
});
