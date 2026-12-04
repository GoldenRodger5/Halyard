/** Server-only, owner-authored findings about immutable imported evidence. Never publication clearance. */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { publicationDigest } from './publicationApproval.js';

export interface StudioImportEvidence {
  sha256: string;
  snapshot: Record<string, unknown>;
  media: unknown[];
  identity: string;
}
export interface StudioReviewRequirement { id: string; section: string; evidence: unknown }
export interface StudioResolution { id: string; evidence: string; outcome: 'blocked' | 'evidence_submitted'; sourceReference: string }
export interface StudioSourceReview {
  schema: 1;
  status: 'findings_only';
  contentItemId: string;
  importedSha256: string;
  importDigest: string;
  canonicalDigest: string;
  reviewedBy: string;
  reviewedAt: string;
  resolutions: StudioResolution[];
  signature: string;
}
const hash = /^[a-f0-9]{64}$/;
const fail = (message: string): never => { throw new Error(`Studio source review blocked: ${message}`); };
/** Bind the exact current copy, disclosures, sources, media ordering and target. */
export function studioCanonicalDigest(item: Record<string, unknown>): string {
  const fields = ['id', 'product_id', 'platform', 'account_id', 'format', 'body', 'title', 'alt_text', 'hashtags', 'claims', 'ai_components', 'disclosure_text', 'requires_ai_label', 'tiktok_options', 'tiktok_creator_info', 'render_ids', 'attached_asset_ids', 'scheduled_at', 'link_url', 'final_link_url', 'board_id'];
  return publicationDigest(Object.fromEntries(fields.map(key => [key, item[key] ?? null])));
}
export function studioReviewRequirements(source: StudioImportEvidence): StudioReviewRequirement[] {
  if (!source || !hash.test(source.sha256) || !source.identity?.trim() || !source.snapshot || !Array.isArray(source.media)) fail('original imported evidence is incomplete');
  const requirements: StudioReviewRequirement[] = [];
  const add = (section: string, evidence: unknown) => requirements.push({ id: publicationDigest({ section, evidence, index: requirements.length }), section, evidence });
  // Include every original record entry, including negative/conditional statements;
  // an automated QA result or an imported "final" flag cannot erase a hold.
  for (const asset of Array.isArray(source.snapshot.assets) ? source.snapshot.assets : []) add('asset rights and provenance', asset);
  for (const claim of Array.isArray(source.snapshot.claims) ? source.snapshot.claims : []) add('claim and current release evidence', claim);
  for (const [name, value] of Object.entries((source.snapshot.disclosures ?? {}) as Record<string, unknown>)) add(`disclosure: ${name}`, value);
  add('original intake conditions and approval state', source.snapshot.intake ?? null);
  add('original remaining identity, series and conditions', Object.fromEntries(Object.entries(source.snapshot).filter(([key]) => !['assets', 'claims', 'disclosures', 'intake', 'qa', 'posts', 'sources'].includes(key))));
  add('original technical and creative acceptance', source.snapshot.qa ?? null);
  add('original planned copy and platform disclosures', source.snapshot.posts ?? null);
  add('original source references', source.snapshot.sources ?? null);
  add('exact imported output media rights', source.media);
  return requirements;
}
function signingKey(key: string | undefined): string {
  if (!key || Buffer.byteLength(key) < 32) return fail('server signing key is missing or too short');
  return key;
}
function sign(value: unknown, key: string | undefined): string {
  return createHmac('sha256', signingKey(key)).update(`studio-source-review-v1\n${publicationDigest(value)}`).digest('hex');
}
export function createStudioSourceReview(item: Record<string, unknown>, source: StudioImportEvidence, resolutions: StudioResolution[], owner: string, key: string | undefined, now = Date.now()): StudioSourceReview {
  const requirements = studioReviewRequirements(source);
  if (!item.id || !owner?.trim() || owner === 'dev@localhost') fail('an authenticated real owner is required');
  if (!Array.isArray(resolutions) || resolutions.length !== requirements.length || new Set(resolutions.map(r => r.id)).size !== requirements.length || requirements.some(r => !resolutions.some(v => v.id === r.id && typeof v.evidence === 'string' && v.evidence.trim().length >= 20 && ['blocked', 'evidence_submitted'].includes(v.outcome) && (v.outcome === 'blocked' || (typeof v.sourceReference === 'string' && v.sourceReference.trim().length >= 10))))) fail('every original requirement needs its own explicit evidence-backed owner resolution');
  const value = { schema: 1 as const, status: 'findings_only' as const, contentItemId: String(item.id), importedSha256: source.sha256, importDigest: publicationDigest(source), canonicalDigest: studioCanonicalDigest(item), reviewedBy: owner, reviewedAt: new Date(now).toISOString(), resolutions };
  return { ...value, signature: sign(value, key) };
}
export function requireStudioSourceReview(input: unknown, item: Record<string, unknown>, source: StudioImportEvidence, key: string | undefined): StudioSourceReview {
  signingKey(key);
  if (!input || typeof input !== 'object') fail('authenticated source reconciliation is required');
  const { signature, ...value } = input as StudioSourceReview;
  if (typeof signature !== 'string' || !hash.test(signature) || !timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(sign(value, key), 'hex'))) fail('owner reconciliation signature does not match');
  const current = createStudioSourceReview(item, source, value.resolutions, value.reviewedBy, key, Date.parse(value.reviewedAt));
  if (publicationDigest(current) !== publicationDigest(input)) fail('source evidence, media, copy, disclosures or target changed after reconciliation');
  return current;
}
