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

export const QUALIFICATION_STATUSES = ['qualified_pending_human_review', 'review_required_current_bytes', 'held'] as const;
/** Blockers that an independent review of the exact current bytes can clear. Every other blocker means `held`. */
export const REVIEWABLE_BLOCKERS = ['SCORE_STALE', 'CURRENT_BYTES_UNVERIFIED', 'STARTER_REVIEW_MISSING', 'REVIEW_NOT_BOUND_TO_CURRENT_FILES', 'REVIEW_NOT_BOUND_TO_CURRENT_COPY'] as const;
export const QUALIFICATION_BAR = 8.5;

const qualificationSchema = z.object({
  verifiedOn: z.string().min(1),
  planned: z.boolean(),
  starter: z.boolean().optional(),
  blockers: z.array(z.string()),
  /** Gates only a person can clear. Always present: no machine field stands in for them. */
  ownerGates: z.array(z.string()).min(1),
  gates: z.object({
    bytesOnDisk: z.boolean().nullable(),
    copyHash: z.boolean().nullable(),
    technicalQc: z.boolean().nullable(),
    scoreAtLeast8_5: z.boolean(),
    scoreBoundToCurrentBytes: z.boolean(),
    reviewBasis: z.string().min(1),
    openDefectMajors: z.number().int().min(0),
  }),
  strongerExisting: z.object({ contentId: z.string().nullable(), score: z.number().optional(), why: z.string().min(1) }).optional(),
  notes: z.array(z.string()).optional(),
});

/** The production scoring join minted at import (campaignImport.ts). The manifest's own stable utm block stays documentation. */
const attributionJoinSchema = z.object({
  contentItemId: z.string().uuid(),
  linkUrl: z.string().url(),
  finalLinkUrl: z.string().url(),
  scoringUtm: z.object({ utm_source: z.enum(PLATFORMS), utm_medium: z.literal('social'), utm_campaign: z.string().min(1), utm_content: z.string().uuid() }),
  finalCopy: z.string().nullable(),
  finalCopySha256: sha.nullable(),
  manifestCopySha256: sha.nullable(),
  note: z.string().min(1),
});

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
  /**
   * `qualified_pending_human_review` means ONLY that every machine gate passed (bytes, copy hash, technical QC, a score of at
   * least 8.5 that is hash-bound to the exact current bytes, no open defect-class major finding) and a person must still
   * listen, look and approve. It is never "accepted". A stale or unbound score is `review_required_current_bytes`; anything
   * else that stops it is `held`. See `qualification` for the gates and the codes.
   */
  qualificationStatus: z.enum(QUALIFICATION_STATUSES),
  /** A caption or title fixed against current main by qualify_manifest.py; the prior hash stays as history. */
  copyRevision: z.object({ priorCopySha256: sha.nullable(), priorCopy: z.string(), reason: z.string().min(1), at: z.string() }).optional(),
  titleRevision: z.object({ priorTitle: z.string().nullable(), reason: z.string().min(1), at: z.string() }).optional(),
  review: z.object({ total: z.number().nullable(), onCurrentBytes: z.boolean().nullable(), reviewedFile: z.string() }).passthrough(),
  qualification: qualificationSchema,
  attributionJoin: attributionJoinSchema,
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
  revision: z.string().optional(),
  qualifiedOn: z.string().optional(),
  qualificationPolicy: z.string().optional(),
  /** The current-main claims reconciliation (docs/campaigns/recipefix-v1/CLAIMS_PACK_20261211.md); the old pack stays as history. */
  claimsPack: z.object({ path: z.string().min(1), sha256: sha.nullable(), productCommit: z.string().min(1), history: z.string().min(1) }).optional(),
  /** Placement ids reviewed on the exact current files and caption (reviews/STARTER_WEEK_REVIEW_20261211.json). Not scheduled, not approved. */
  starterWeek: z.array(z.string().min(1)).optional(),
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
    p.push(...qualificationProblems(x));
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

/**
 * A status is a CLAIM, so it is derived from the evidence on the same placement and refused when they disagree. The case
 * this exists for: a placement labelled qualified while its score is on earlier bytes, its score is below the bar, a
 * defect-class major finding is open, or a hash does not match.
 */
export function qualificationProblems(x: Placement): string[] {
  const p: string[] = [], q = x.qualification, g = q.gates, id = x.placementId;
  const ownerNeeds = ['OWNER_PUBLICATION_APPROVAL', 'RIGHTS_HUMAN_APPROVAL', 'ACCOUNT_IDENTITY_LIVE_READBACK'];
  for (const need of ownerNeeds) if (!q.ownerGates.includes(need)) p.push(`${id}: owner gate ${need} is missing`);
  if (x.disclosure.aiVoice && !q.ownerGates.includes('LISTEN_TO_AUDIO')) p.push(`${id}: an AI-voice placement without the listening gate`);
  const review = x.review;
  if (x.qualificationStatus === 'qualified_pending_human_review') {
    // A swap (A1/B1) never qualifies from a producer score; an optional piece qualifies only as a STARTER, on a receipt bound to its exact files and caption.
    if (x.optional && !q.starter) p.push(`${id}: an optional swap cannot be qualified`);
    if (q.starter && g.reviewBasis !== 'independent_review_receipt_hash_bound_to_files_and_caption') p.push(`${id}: a starter placement is qualified only by a receipt bound to its files and caption`);
    if (q.blockers.length) p.push(`${id}: qualified with open blockers ${q.blockers.join(',')}`);
    if (g.bytesOnDisk === false || g.copyHash === false || g.technicalQc === false) p.push(`${id}: qualified with a failed byte, copy or QC gate`);
    if (!g.scoreAtLeast8_5 || typeof review.total !== 'number' || review.total < QUALIFICATION_BAR) p.push(`${id}: qualified below the ${QUALIFICATION_BAR} bar`);
    if (!g.scoreBoundToCurrentBytes || review.onCurrentBytes !== true) p.push(`${id}: qualified without a score bound to the exact current bytes`);
    if (g.openDefectMajors > 0) p.push(`${id}: qualified with an open major finding`);
  } else if (x.qualificationStatus === 'review_required_current_bytes') {
    if (!q.blockers.length || !q.blockers.every((b) => (REVIEWABLE_BLOCKERS as readonly string[]).includes(b))) p.push(`${id}: review_required_current_bytes must carry only reviewable blockers`);
    if (!x.holds.length) p.push(`${id}: review_required_current_bytes without a hold the reader can see`);
  } else if (!q.blockers.length) p.push(`${id}: held without a blocker code`);
  if (review.onCurrentBytes === true && !g.scoreBoundToCurrentBytes) p.push(`${id}: onCurrentBytes is true but no score is hash-bound to the current bytes`);
  const j = x.attributionJoin;
  if (j.scoringUtm.utm_content !== j.contentItemId || new URL(j.finalLinkUrl).searchParams.get('utm_content') !== j.contentItemId) p.push(`${id}: final link does not carry the content item UUID`);
  if (new URL(j.finalLinkUrl).searchParams.get('utm_medium') !== 'social') p.push(`${id}: final link medium is not 'social' (the scoring query reads only that)`);
  if (j.finalCopy !== null && (j.finalCopy.includes('{link}') || j.finalCopy.includes('organic_social'))) p.push(`${id}: final copy carries an unresolved or manifest-stamped link`);
  if (x.copy && x.copy.includes(x.destinationUrl) && (j.finalCopySha256 === null || j.finalCopySha256 === j.manifestCopySha256)) p.push(`${id}: link-bearing copy was not re-hashed after the final link was minted`);
  return p;
}

/** Counts by status for the PLANNED set (scheduled, not reserve, not optional): what a morning report quotes. */
export function qualificationCounts(m: { placements: Placement[] }): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = { planned: {}, reserve: {}, optional: {} };
  for (const x of m.placements) {
    const bucket = x.optional ? 'optional' : x.reserve ? 'reserve' : 'planned';
    out[bucket]![x.qualificationStatus] = (out[bucket]![x.qualificationStatus] ?? 0) + 1;
  }
  return out;
}
