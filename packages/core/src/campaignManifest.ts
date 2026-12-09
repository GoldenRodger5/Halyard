/**
 * The machine-readable shape of a campaign proposal (docs/campaigns/recipefix-v1/CAMPAIGN_MANIFEST_20261209.json).
 * A manifest PROPOSES placements. It carries no schedule and no approval: `humanApprovalStatus` can only be 'pending' here,
 * because approval is the owner's signed publication approval (publicationApproval.ts), a separate later decision that no
 * manifest field can stand in for. Accounts come only from the configured registry; a platform without one says so.
 */
import { z } from 'zod';
import { xWeightedLength } from './adapters/preflight.js';

const sha = z.string().regex(/^[a-f0-9]{64}$/, 'a full 64-character sha256');
const file = z.object({ role: z.string().min(1), path: z.string().min(1), sha256: sha });

/** X counts every URL as 23 characters whatever its length (docs.x.com counting-characters). */
export const xPostLength = (text: string): number => xWeightedLength(text.replace(/https?:\/\/\S+/g, 'x'.repeat(23)));
export const PLATFORMS = ['tiktok', 'instagram', 'youtube', 'x', 'threads'] as const;
/** The configured registry (docs/PLATFORM_STATE.md, supabase migration 0041). Typed literally so a handle cannot be invented in a manifest. */
export const REGISTERED_HANDLES: Record<(typeof PLATFORMS)[number], string> = {
  tiktok: '@recipefix', instagram: '@recipe.fix', youtube: '@recipefix', x: '@Recipe_Fix', threads: '@recipe.fix',
};

const UTM = z.object({ utm_source: z.enum(PLATFORMS), utm_medium: z.literal('organic_social'), utm_campaign: z.string().min(1), utm_content: z.string().min(1) });

export const placementSchema = z.object({
  campaignId: z.string().min(1),
  contentId: z.string().min(1),
  placementId: z.string().min(1),
  brand: z.literal('recipefix'),
  platform: z.enum(PLATFORMS),
  variant: z.string().min(1),
  account: z.object({ handle: z.string().nullable(), source: z.string().min(1) }),
  week: z.number().int().min(1).max(4).nullable(),
  day: z.enum(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']).nullable(),
  productLed: z.boolean(),
  cta: z.string().min(1),
  destinationUrl: z.string().url(),
  utm: UTM,
  attribution: z.object({ campaignId: z.string(), contentId: z.string(), placementId: z.string(), criticAssetId: z.string().nullable() }),
  assetFiles: z.array(file),
  assetSha256: sha.nullable(),
  derivativeSha256: sha.nullable(),
  derivativeFiles: z.array(file).nullish(),
  copy: z.string().nullable(),
  copySha256: sha.nullable(),
  source: z.object({ kind: z.string() }).passthrough(),
  rights: z.object({ summary: z.string().min(1), humanRightsApproval: z.literal('pending') }),
  disclosure: z.object({ aiVoice: z.boolean(), platformLabel: z.string(), verifiedByHuman: z.literal(false) }).passthrough(),
  qualificationStatus: z.enum(['qualified_pending_human_review', 'held']),
  humanApprovalStatus: z.literal('pending'),
  holds: z.array(z.string()),
  optional: z.boolean().optional(),
  /** A product-led piece held out of the scheduled mix (kept whole; the owner may add it back). Never a deletion. */
  reserve: z.boolean().optional(),
  reserveReason: z.string().min(1).optional(),
}).passthrough();
export type Placement = z.infer<typeof placementSchema>;

export const campaignManifestSchema = z.object({
  schema: z.literal('recipefix-campaign-manifest/1'),
  campaignId: z.string().min(1),
  generatedOn: z.string(),
  status: z.string().regex(/nothing approved, scheduled or published/),
  accountRegistrySource: z.string().min(1),
  evidenceSource: z.string().min(1),
  placements: z.array(placementSchema).min(1),
}).strict();
export type CampaignManifest = z.infer<typeof campaignManifestSchema>;

/** The scheduled mix is about one third product-led, counted by PIECE (contentId): the planned set, optional swaps and reserve excluded. */
export const PRODUCT_SHARE_BAND = { min: 0.3, max: 0.37 } as const;
export function scheduledMix(m: { placements: Placement[] }): { pieces: number; product: number; share: number } {
  const byPiece = new Map<string, boolean>();
  for (const x of m.placements) if (!x.optional && !x.reserve) byPiece.set(x.contentId, x.productLed);
  const pieces = byPiece.size, product = [...byPiece.values()].filter(Boolean).length;
  return { pieces, product, share: pieces ? product / pieces : 0 };
}

/** Cross-field rules a per-field schema cannot say. Empty list: the manifest is internally honest. */
export function campaignManifestProblems(input: unknown): string[] {
  const parsed = campaignManifestSchema.safeParse(input);
  if (!parsed.success) return parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
  const m = parsed.data, p: string[] = [], ids = new Set<string>(), posted = new Map<string, string>();
  for (const x of m.placements) {
    if (ids.has(x.placementId)) p.push(`duplicate placement id ${x.placementId}`);
    ids.add(x.placementId);
    if (x.campaignId !== m.campaignId || x.attribution.campaignId !== m.campaignId) p.push(`${x.placementId}: campaign id differs`);
    const want = REGISTERED_HANDLES[x.platform];
    if (x.account.handle !== want) p.push(`${x.placementId}: account ${String(x.account.handle)} is not the configured ${x.platform} account ${want}`);
    if (x.utm.utm_source !== x.platform || x.utm.utm_content !== x.contentId.replace(/^rfv1-/, '')) p.push(`${x.placementId}: UTM source or content is not stable`);
    const u = new URL(x.destinationUrl);
    for (const [k, v] of Object.entries(x.utm)) if (u.searchParams.get(k) !== v) p.push(`${x.placementId}: destination ${k} differs from utm`);
    if (x.attribution.placementId !== x.placementId || x.attribution.contentId !== x.contentId) p.push(`${x.placementId}: attribution ids differ`);
    if (x.assetFiles.length && x.assetSha256 === null) p.push(`${x.placementId}: files without an asset hash`);
    if (x.copy !== null && x.copySha256 === null) p.push(`${x.placementId}: copy without a copy hash`);
    if (x.variant !== 'text' && x.qualificationStatus === 'qualified_pending_human_review' && !x.assetFiles.length) p.push(`${x.placementId}: qualified media placement without files`);
    if (x.qualificationStatus === 'held' && !x.holds.length) p.push(`${x.placementId}: held without a reason`);
    if (x.copy !== null && x.copy.includes('{link}')) p.push(`${x.placementId}: unresolved {link}`);
    if (x.platform === 'x' && x.variant === 'text' && x.copy && xPostLength(x.copy) > 280) p.push(`${x.placementId}: over 280 characters`);
    if (x.platform === 'threads' && x.copy && x.copy.length > 500) p.push(`${x.placementId}: over 500 characters`);
    if (x.reserve && (!x.reserveReason || !x.productLed || x.optional)) p.push(`${x.placementId}: a reserve piece must be a planned product-led piece with a reason`);
    if (!x.optional) {
      const key = [x.platform, x.account.handle, x.variant === 'text' ? x.copySha256 : x.assetSha256].join('|');
      const was = posted.get(key);
      if (was) p.push(`${x.placementId}: same content to the same account as ${was}`);
      posted.set(key, x.placementId);
    }
  }
  const mix = scheduledMix(m);
  if (mix.share < PRODUCT_SHARE_BAND.min || mix.share > PRODUCT_SHARE_BAND.max) p.push(`scheduled mix is ${mix.product} of ${mix.pieces} pieces product-led (${(mix.share * 100).toFixed(0)}%), outside ${PRODUCT_SHARE_BAND.min * 100} to ${PRODUCT_SHARE_BAND.max * 100}%`);
  return p;
}
