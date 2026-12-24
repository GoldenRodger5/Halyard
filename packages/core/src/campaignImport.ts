/**
 * The import step between a campaign manifest and the content queue (H-B, 2026-12-11).
 *
 * Two attribution vocabularies exist and must not be confused:
 *
 *  - SCORING JOIN (production, `scoring/attribution.ts`): the link is stamped with `utm_medium=social`,
 *    `utm_campaign=<category>` and `utm_content=<content item UUID>`, and PostHog is queried with
 *    `$initial_utm_medium = 'social'` grouped by `$initial_utm_content`. RecipeFix's own first-party capture
 *    (src/lib/attribution.ts) classifies medium `social` as the social channel; `organic_social` is not in that list.
 *  - MANIFEST (documentation): `organic_social` / `recipefix_v1` / a stable human content slug.
 *
 * A link carrying the manifest's own UTMs would be dropped by the scoring query, which reads as ZERO rather than as
 * an error. So the manifest keeps its stable ids for people and for the mapping, and this importer mints the
 * production join: a DETERMINISTIC content item UUID per placement (UUIDv5, so re-importing never forks identity and a
 * brand can never collide with another brand), and the final URL through the same `stampUtm` the worker uses.
 *
 * The final URL, and the copy that contains it, are produced HERE, before any snapshot or copy hash exists. Nothing
 * downstream may restamp them: `assertFrozenFinalLink` is the check, and the snapshot digest (publicationApproval.ts)
 * invalidates an owner approval if either changes.
 *
 * Pure: no network, no database, no clock.
 */
import { createHash } from 'node:crypto';
import { stampUtm, type AttributionRow } from './scoring/attribution.js';
import type { CampaignManifest } from './campaignManifest.js';

/** Fixed namespace for campaign placement identities. Never change it: every minted UUID and link depends on it. */
export const CAMPAIGN_PLACEMENT_NAMESPACE = '6f0a3c2e-5b1d-4c7a-9e84-2d1f0b7a5c93';

const bytesOf = (uuid: string): Buffer => Buffer.from(uuid.replace(/-/g, ''), 'hex');

/** RFC 4122 UUIDv5 (SHA-1), the same value `uuid.uuid5` gives in Python (the manifest builder uses it). */
export function uuidV5(name: string, namespace: string = CAMPAIGN_PLACEMENT_NAMESPACE): string {
  const h = createHash('sha1').update(bytesOf(namespace)).update(name, 'utf8').digest();
  h[6] = (h[6]! & 0x0f) | 0x50;
  h[8] = (h[8]! & 0x3f) | 0x80;
  const hex = h.subarray(0, 16).toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** The content item id for one placement. The brand is part of the name, so two brands can never share an id. */
export const contentItemIdFor = (brand: string, campaignId: string, placementId: string): string => uuidV5(`${brand}|${campaignId}|${placementId}`);

/** The minimal placement an import needs. A manifest `Placement` satisfies it; so does a placement from another brand. */
export interface ImportablePlacement {
  brand: string;
  campaignId: string;
  contentId: string;
  placementId: string;
  platform: string;
  destinationUrl: string;
  utm: { utm_campaign: string; utm_content: string };
  copy: string | null;
  copyTemplate?: string | null;
}

export interface CampaignJoin {
  brand: string;
  campaignId: string;
  /** Stable, human-readable ids. These are what a report is shown in; they never reach the scoring query. */
  contentId: string;
  placementId: string;
  /** The manifest's own stable UTM content slug. Documentation only. */
  manifestUtmContent: string;
  manifestUtmCampaign: string;
}

export interface ImportedPlacement {
  /** The production scoring join key: `utm_content` on the live link and `$initial_utm_content` in PostHog. */
  contentItemId: string;
  join: CampaignJoin;
  /** The un-stamped destination (query string removed). */
  baseUrl: string;
  /** `content_items.link_url` */
  linkUrl: string;
  /** `content_items.final_link_url`: minted now, frozen, never restamped. */
  finalLinkUrl: string;
  /** The copy as it will be published: `{link}` / the manifest's own destination replaced by `finalLinkUrl`. */
  finalCopy: string | null;
  /** Hash of `finalCopy`, computed AFTER the final URL exists. This, not the manifest's copySha256, is what a snapshot carries. */
  finalCopySha256: string | null;
}

const sha256 = (s: string): string => createHash('sha256').update(s, 'utf8').digest('hex');

export function baseUrlOf(destinationUrl: string): string {
  const u = new URL(destinationUrl);
  u.search = '';
  u.hash = '';
  return u.toString();
}

/** What the importer would stamp, before any approval. Deterministic: the same placement always yields the same link. */
export function importPlacement(p: ImportablePlacement): ImportedPlacement {
  if (!p.brand || !p.campaignId || !p.placementId) throw new Error('a placement needs a brand, campaign and placement id');
  const contentItemId = contentItemIdFor(p.brand, p.campaignId, p.placementId);
  const baseUrl = baseUrlOf(p.destinationUrl);
  const finalLinkUrl = stampUtm(baseUrl, { platform: p.platform, category: p.utm.utm_campaign, contentItemId });
  let finalCopy: string | null = p.copy;
  if (p.copyTemplate && p.copyTemplate.includes('{link}')) finalCopy = p.copyTemplate.split('{link}').join(finalLinkUrl);
  else if (p.copy && p.copy.includes(p.destinationUrl)) finalCopy = p.copy.split(p.destinationUrl).join(finalLinkUrl);
  return {
    contentItemId,
    join: { brand: p.brand, campaignId: p.campaignId, contentId: p.contentId, placementId: p.placementId, manifestUtmContent: p.utm.utm_content, manifestUtmCampaign: p.utm.utm_campaign },
    baseUrl,
    linkUrl: baseUrl,
    finalLinkUrl,
    finalCopy,
    finalCopySha256: finalCopy === null ? null : sha256(finalCopy),
  };
}

export interface ImportResult {
  items: ImportedPlacement[];
  problems: string[];
}

/** Imports every placement of a manifest. Refuses a collision, a foreign brand, or a link that does not read back. */
export function importCampaignManifest(m: Pick<CampaignManifest, 'campaignId' | 'placements'>, brand = 'recipefix'): ImportResult {
  const items: ImportedPlacement[] = [];
  const problems: string[] = [];
  const ids = new Map<string, string>();
  for (const p of m.placements as ImportablePlacement[]) {
    if (p.brand !== brand) { problems.push(`${p.placementId}: brand ${p.brand} is not ${brand}`); continue; }
    const it = importPlacement(p);
    const was = ids.get(it.contentItemId);
    if (was) problems.push(`${p.placementId}: content item id collides with ${was}`);
    ids.set(it.contentItemId, p.placementId);
    const rb = readbackFinalLink(it);
    if (!rb.ok) problems.push(`${p.placementId}: ${rb.reason}`);
    items.push(it);
  }
  return { items, problems };
}

/** Does the minted link carry exactly the production scoring join, and nothing the scoring query would drop? */
export function readbackFinalLink(it: ImportedPlacement): { ok: true } | { ok: false; reason: string } {
  const u = new URL(it.finalLinkUrl);
  const g = (k: string) => u.searchParams.get(k);
  if (g('utm_medium') !== 'social') return { ok: false, reason: `utm_medium is ${String(g('utm_medium'))}, the scoring query reads only 'social'` };
  if (g('utm_content') !== it.contentItemId) return { ok: false, reason: 'utm_content is not the content item UUID' };
  if (g('utm_campaign') !== it.join.manifestUtmCampaign) return { ok: false, reason: 'utm_campaign is not the campaign category' };
  if (!g('utm_source')) return { ok: false, reason: 'utm_source is missing' };
  if (it.finalCopy !== null && it.finalCopy.includes('{link}')) return { ok: false, reason: 'copy still holds an unresolved {link}' };
  return { ok: true };
}

/** Throws when anything restamped the link after it was minted (the owner must then reapprove: the digest changes). */
export function assertFrozenFinalLink(it: ImportedPlacement, currentFinalLink: string | null | undefined): void {
  if (currentFinalLink !== it.finalLinkUrl) throw new Error('the final link differs from the one minted at import; it must never be restamped after approval');
}

export interface JoinedAttribution {
  /** Stable report key; the UUID is only the join. */
  contentId: string;
  placementId: string;
  contentItemId: string;
  /** `null` means "no row came back", NOT zero. */
  row: AttributionRow | null;
  status: 'measured' | 'no_data';
}

/**
 * Re-keys production attribution rows (keyed by content item UUID) to the stable campaign ids. A placement with no row
 * is `no_data` with a null row, never an invented zero; a row whose UUID is not in this import is returned as `unmapped`
 * (another campaign or brand), never attributed to a placement here.
 */
export function joinAttributionToCampaign(rows: AttributionRow[], items: ImportedPlacement[]): { joined: JoinedAttribution[]; unmapped: AttributionRow[] } {
  const byId = new Map(items.map((i) => [i.contentItemId, i]));
  const seen = new Set<string>();
  const unmapped: AttributionRow[] = [];
  const found = new Map<string, AttributionRow>();
  for (const r of rows) {
    if (byId.has(r.contentItemId)) { found.set(r.contentItemId, r); seen.add(r.contentItemId); } else unmapped.push(r);
  }
  const joined = items.map((i): JoinedAttribution => {
    const row = found.get(i.contentItemId) ?? null;
    return { contentId: i.join.contentId, placementId: i.join.placementId, contentItemId: i.contentItemId, row, status: row ? 'measured' : 'no_data' };
  });
  return { joined, unmapped };
}
