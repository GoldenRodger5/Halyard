/** Legacy generated drafts use the same independent stage contract as Studio imports.
 * This signed review is separate from exact owner publication consent. No scheduler or
 * automatic reviewer is introduced; absent real review remains a publication HOLD.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { publicationDigest, type PublicationSnapshot } from './publicationApproval.js';
import { requireProductionReview, productionMediaDigest, type ProductionReview } from './creative/productionReview.js';
import { legacyEvidenceOf, legacyHybridMediaProblems } from './production/reviewReceipt.js';

export interface GeneratedProductionReview {
  schema: 1;
  contentItemId: string;
  reviewedBy: string;
  reviewedAt: string;
  subjectSha256: string;
  review: ProductionReview;
  signature: string;
}
const fail = (why: string): never => { throw new Error(`Generated production review blocked: ${why}`); };
export function needsGeneratedProductionReview(item: Record<string, unknown>, snapshot?: PublicationSnapshot): boolean {
  const meta = item.generation_meta as Record<string, unknown> | null;
  return Boolean(snapshot?.media.length || (Array.isArray(snapshot?.payload.assets) && snapshot.payload.assets.length) ||
    (Array.isArray(item.render_ids) && item.render_ids.length) || (Array.isArray(item.attached_asset_ids) && item.attached_asset_ids.length) || (item.format && item.format !== 'text') || item.idea_id || item.screenplay || (Array.isArray(item.ai_components) && item.ai_components.length) ||
    (meta && Object.keys(meta).some(key => !['publication_review_request'].includes(key))));
}
/** Final media has already been read and hashed by the preview/worker consumer.
 * Text-only content is itself the reviewed artifact, including every disclosure.
 */
export function generatedProductionBinding(item: Record<string, unknown>, snapshot: PublicationSnapshot) {
  const meta = (item.generation_meta ?? {}) as Record<string, unknown>;
  const generation = Object.fromEntries(Object.entries(meta).filter(([key]) => !['publication_review_request'].includes(key)));
  const concept = publicationDigest({ product: item.product_id, account: item.account_id, platform: item.platform, format: item.format, idea: item.idea_id ?? null, category: item.category, title: item.title ?? null, generation });
  const storyboard = publicationDigest({ concept, screenplay: item.screenplay ?? null, payload: snapshot.payload });
  const text = JSON.stringify({ item: snapshot.payload.item, disclosures: snapshot.payload.disclosures });
  const media = snapshot.media.length ? snapshot.media : [{ sha256: publicationDigest(JSON.parse(text)), bytes: Buffer.byteLength(text) }];
  const assets = Array.isArray(snapshot.payload.assets) ? snapshot.payload.assets as Array<Record<string, unknown>> : [];
  const moving = ['video', 'story', 'reel', 'short'].includes(String((snapshot.payload.item as Record<string, unknown>).format)) || assets.some(asset => asset.kind === 'video' || asset.kind === 'audio');
  const scene = productionMediaDigest(media);
  return { concept, storyboard, rendered_scene: scene, final_media: scene, media, moving };
}
function subject(item: Record<string, unknown>, snapshot: PublicationSnapshot) {
  const binding = generatedProductionBinding(item, snapshot);
  return { binding, digest: publicationDigest({ id: item.id, ...binding }) };
}
function sign(value: unknown, key: string | undefined): string {
  if (!key || Buffer.byteLength(key) < 32) fail('server signing key is missing or too short');
  return createHmac('sha256', key!).update(`generated-production-review-v1\n${publicationDigest(value)}`).digest('hex');
}
/** Called only by a trusted authenticated real-owner evidence producer after review.
 * It does not change draft status or create publication consent.
 */
export function createGeneratedProductionReview(item: Record<string, unknown>, snapshot: PublicationSnapshot, review: ProductionReview, owner: string, key: string | undefined, now = Date.now()): GeneratedProductionReview {
  if (!item.id || !owner?.trim() || owner === 'dev@localhost') fail('an authenticated real owner is required');
  const legacy = legacyHybridMediaProblems(snapshot.media, legacyEvidenceOf(snapshot.payload.disclosures));
  if (legacy.length) fail(legacy.join(' '));
  const { binding, digest } = subject(item, snapshot);
  requireProductionReview(review, 'final_media', { media: binding.media, moving: binding.moving, now });
  for (const stage of ['concept', 'storyboard', 'rendered_scene', 'final_media'] as const) {
    if (review.artifacts[stage] !== binding[stage]) fail(`${stage} review is stale or belongs to another generated draft`);
  }
  const value = { schema: 1 as const, contentItemId: String(item.id), reviewedBy: owner, reviewedAt: new Date(now).toISOString(), subjectSha256: digest, review };
  return { ...value, signature: sign(value, key) };
}
export function requireGeneratedProductionReview(input: unknown, item: Record<string, unknown>, snapshot: PublicationSnapshot, key: string | undefined): void {
  if (!input || typeof input !== 'object') fail('independent four-stage review is missing; exact owner consent alone cannot qualify generated work');
  const { signature, ...value } = input as GeneratedProductionReview;
  const expected = sign(value, key);
  if (!/^[a-f0-9]{64}$/.test(signature ?? '') || !timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expected, 'hex'))) fail('authenticated evidence signature does not match');
  const current = createGeneratedProductionReview(item, snapshot, value.review, value.reviewedBy, key, Date.parse(value.reviewedAt));
  if (publicationDigest(current) !== publicationDigest(input)) fail('current copy, source, render, media or disclosures changed after review');
}
