/**
 * Campaign manifest -> canonical draft content items (H2, 2026-12-11). Dry-run capable. No provider, no queue, no schedule.
 *
 * This is the caller `packages/core/src/campaignImport.ts` was missing. It is deliberately the SAME shape as `importStudio.ts`
 * (explicit brand, explicit account per platform, content-addressed local assets, one transaction per placement, an
 * advisory lock on the identity, a local-database-only CLI) and reuses the creative lineage writers in `@halyard/db`.
 * What it adds, and where each rule lives:
 *
 *  - IDENTITY is the UUIDv5 `importPlacement` mints, and it is the content item's PRIMARY KEY. Re-importing can only hit
 *    the same row, so a duplicate is impossible rather than checked for. The brand is inside the name, and a row that
 *    already carries that id under another product is refused (never reassigned).
 *  - The FINAL LINK and the copy that holds it are minted by `importPlacement` before any digest exists. The digest that
 *    follows covers body, title, both links, every media hash and the disclosure; nothing downstream restamps.
 *  - APPROVAL INVALIDATION: an owner approval is bound to a snapshot built from the very fields in this digest
 *    (`publicationApproval.ts`). If an import changes any of them, the item goes back to `draft`, loses its schedule and
 *    approved_at, and an audit row names the old and new digest. A scheduled, publishing or published item is refused:
 *    the owner cancels it first.
 *  - ELIGIBILITY: only `qualified_pending_human_review` placements are written, and only those named (default: the manifest's
 *    reviewed starter week). Qualified is not approved: every item lands as a `draft` with `owner_approval_required`.
 *  - MISSING METRICS are not zero: this writes no metrics row of any kind, and says `metrics: 'not_collected'`.
 *
 * `dryRun` (the default) verifies bytes, caption hash, link and action against the database READ-ONLY and writes nothing:
 * no row, no audit entry, no asset copy.
 */
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, readFile, realpath, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { Pool, PoolClient } from 'pg';
import { assertFrozenFinalLink, importPlacement, readbackFinalLink, type ImportedPlacement } from '@halyard/core/campaignImport';
import { campaignManifestProblems, type CampaignManifest, type Placement } from '@halyard/core/campaignManifest';
import { publicationDigest } from '@halyard/core/publicationApproval';
import { insertProductionRecipeRecord, upsertCreativeBriefRecord, upsertCreativePackageRecord, upsertPlatformVariantRecord } from '@halyard/db';

export const CAMPAIGN_IMPORT_ELIGIBLE = 'qualified_pending_human_review';
const sha = (v: Buffer | string): string => createHash('sha256').update(v).digest('hex');
const MIME: Record<string, string> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.mov': 'video/quicktime' };
/** Statuses an import may reset to `draft` (nothing external has happened yet). Anything past this is refused, never rewritten. */
const RESETTABLE = new Set(['draft', 'pending_approval', 'approved', 'rejected', 'archived', 'expired', 'failed']);

export interface CampaignImportOptions {
  manifestFile: string;
  /** Explicit brand. A placement of any other brand is refused, never imported. */
  productId: string;
  /** Explicit target account per platform. A platform with none is refused; nothing is guessed from a handle. */
  accounts: Record<string, string>;
  /** Source boundary for every media path, checked after resolving symlinks. */
  mediaRoot: string;
  /** The worker's local asset store (content-addressed). Untouched by a dry run. */
  assetDir: string;
  /** Default: the manifest's reviewed `starterWeek`. Naming an ineligible placement refuses it; it is never quietly dropped. */
  placementIds?: string[];
  /** Default TRUE. Writing requires `dryRun: false` stated by the caller. */
  dryRun?: boolean;
}

export type CampaignImportAction = 'create' | 'unchanged' | 'update_invalidates_approval' | 'refused';
export interface CampaignImportMedia { role: string; file: string; sha256: string; bytes: number; mimeType: string; kind: 'photo' | 'video'; storagePath: string; originalFilename: string }
export interface CampaignImportItem {
  placementId: string;
  contentItemId: string | null;
  platform: string;
  accountId: string | null;
  action: CampaignImportAction;
  reasons: string[];
  digest: string | null;
  body: string;
  title: string | null;
  linkUrl: string | null;
  finalLinkUrl: string | null;
  finalCopySha256: string | null;
  media: CampaignImportMedia[];
  /** Always 'not_collected': an import never writes, estimates or defaults a metric. */
  metrics: 'not_collected';
}
export interface CampaignImportReport { mode: 'dry_run' | 'applied'; campaignId: string; productId: string; approval: 'owner_approval_required'; items: CampaignImportItem[]; counts: Record<CampaignImportAction, number> }

const formatOf = (variant: string): string =>
  variant === 'text' ? 'text' : variant.startsWith('carousel') ? 'carousel' : variant.startsWith('image') ? 'image' : 'video';

/** What actually posts: the derivative set (e.g. Instagram JPEGs) when there is one, otherwise the asset files. */
/** The manifest schema passes unknown keys through, so `title` is untyped there; a title is a string or nothing. */
const titleOf = (p: Placement): string | null => ((p as { title?: unknown }).title && typeof (p as { title?: unknown }).title === 'string' ? ((p as { title?: string }).title ?? null) : null);
const postingFiles = (p: Placement) => (p.derivativeFiles?.length ? p.derivativeFiles : p.assetFiles);

async function verifiedMedia(p: Placement, root: string): Promise<CampaignImportMedia[]> {
  const out: CampaignImportMedia[] = [];
  for (const f of postingFiles(p)) {
    const real = await realpath(f.path);
    const rel = path.relative(root, real);
    if (!rel || rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) throw new Error('media escapes the explicit source root');
    const ext = path.extname(real).toLowerCase();
    if (!MIME[ext]) throw new Error(`unsupported media type ${ext}`);
    const hash = createHash('sha256');
    let bytes = 0;
    await pipeline(createReadStream(real), new Transform({ transform(c, _e, d) { hash.update(c); bytes += c.length; d(null, c); } }), createWriteStream('/dev/null'));
    if (hash.digest('hex') !== f.sha256) throw new Error(`media hash mismatch for ${f.role}`);
    if (!bytes) throw new Error(`empty media ${f.role}`);
    out.push({ role: f.role, file: real, sha256: f.sha256, bytes, mimeType: MIME[ext]!, kind: MIME[ext]!.startsWith('video/') ? 'video' : 'photo', storagePath: `campaign_import/${f.sha256}${ext}`, originalFilename: path.basename(real) });
  }
  return out;
}

function disclosureOf(p: Placement) {
  const aiVoice = p.disclosure.aiVoice === true;
  const line = (p.disclosure as { captionLine?: string | null }).captionLine;
  return { aiVoice, aiComponents: aiVoice ? ['voiceover'] : [], disclosureText: aiVoice && typeof line === 'string' ? line : null };
}

interface Prepared { p: Placement; imp: ImportedPlacement; accountId: string; media: CampaignImportMedia[]; body: string; digest: string }

async function prepare(p: Placement, o: CampaignImportOptions, root: string): Promise<{ item: CampaignImportItem; prepared?: Prepared }> {
  const base: CampaignImportItem = { placementId: p.placementId, contentItemId: null, platform: p.platform, accountId: null, action: 'refused', reasons: [], digest: null,
    body: '', title: null, linkUrl: null, finalLinkUrl: null, finalCopySha256: null, media: [], metrics: 'not_collected' };
  const refuse = (...reasons: string[]) => ({ item: { ...base, reasons } });
  if (p.brand !== o.productId) return refuse(`brand ${p.brand} is not ${o.productId}`);
  if (p.qualificationStatus !== CAMPAIGN_IMPORT_ELIGIBLE) return refuse(`status ${p.qualificationStatus} is not importable (${p.qualification.blockers.join(',') || 'no blocker code'})`);
  const accountId = o.accounts[p.platform];
  if (!accountId) return refuse(`no explicit account target for ${p.platform}`);
  if (p.copy === null) return refuse('a placement with no final caption has nothing to import');
  const title = titleOf(p);
  const withTitle = title ? sha(`${p.copy}\n${title}`) : null;
  if (sha(p.copy) !== p.copySha256 && withTitle !== p.copySha256) return refuse('caption hash does not match the manifest');
  const imp = importPlacement(p);
  const rb = readbackFinalLink(imp);
  if (!rb.ok) return refuse(`final link does not read back: ${rb.reason}`);
  let media: CampaignImportMedia[];
  try { media = await verifiedMedia(p, root); } catch (e) { return refuse((e as Error).message); }
  const body = imp.finalCopy ?? p.copy;
  const d = disclosureOf(p);
  const digest = publicationDigest({ contentItemId: imp.contentItemId, brand: p.brand, platform: p.platform, accountId, body, title: titleOf(p), linkUrl: imp.linkUrl,
    finalLinkUrl: imp.finalLinkUrl, media: media.map((m) => ({ role: m.role, sha256: m.sha256, bytes: m.bytes })), aiComponents: d.aiComponents, disclosureText: d.disclosureText });
  return { item: { ...base, contentItemId: imp.contentItemId, accountId, action: 'create', digest, body, title: titleOf(p), linkUrl: imp.linkUrl, finalLinkUrl: imp.finalLinkUrl,
    finalCopySha256: imp.finalCopySha256, media }, prepared: { p, imp, accountId, media, body, digest } };
}

interface Existing { id: string; product_id: string; account_id: string; platform: string; status: string; digest: string | null }
const existingOf = async (db: Pick<Pool | PoolClient, 'query'>, id: string): Promise<Existing | null> =>
  (await db.query<Existing>(`select id, product_id, account_id, platform, status, generation_meta->'campaign_import'->>'digest' as digest from content_items where id = $1`, [id])).rows[0] ?? null;

function classify(prep: Prepared, o: CampaignImportOptions, ex: Existing | null): { action: CampaignImportAction; reasons: string[] } {
  if (!ex) return { action: 'create', reasons: [] };
  if (ex.product_id !== o.productId) return { action: 'refused', reasons: ['content item id already belongs to another product; never reassigned'] };
  if (ex.account_id !== prep.accountId || ex.platform !== prep.p.platform) return { action: 'refused', reasons: ['the existing item targets a different account or platform'] };
  if (ex.digest === prep.digest) return { action: 'unchanged', reasons: [] };
  if (!RESETTABLE.has(ex.status)) return { action: 'refused', reasons: [`item is ${ex.status}; cancel it before its content can change`] };
  return { action: 'update_invalidates_approval', reasons: [`content changed since the last import (status ${ex.status} returns to draft)`] };
}

async function storeAsset(m: CampaignImportMedia, assetDir: string): Promise<void> {
  const target = path.join(assetDir, m.storagePath.replaceAll('/', '-'));
  const tmp = path.join(assetDir, `.campaign-${randomUUID()}`);
  try {
    const hash = createHash('sha256');
    await pipeline(createReadStream(m.file), new Transform({ transform(c, _e, d) { hash.update(c); d(null, c); } }), createWriteStream(tmp, { flags: 'wx' }));
    if (hash.digest('hex') !== m.sha256 || (await stat(tmp)).size !== m.bytes) throw new Error('media changed while importing');
    await rename(tmp, target); // content-addressed: safe to repeat
  } finally { await rm(tmp, { force: true }); }
}

async function attachAssets(c: PoolClient, productId: string, media: CampaignImportMedia[]): Promise<string[]> {
  const ids: string[] = [];
  for (const m of media) {
    const found = await c.query<{ id: string }>('select id from assets where product_id=$1 and storage_path=$2 and checksum=$3 order by created_at limit 1', [productId, m.storagePath, m.sha256]);
    if (found.rows[0]) { ids.push(found.rows[0].id); continue; }
    const a = await c.query<{ id: string }>(`insert into assets(product_id,kind,storage_path,mime_type,bytes,checksum,source,original_filename) values($1,$2,$3,$4,$5,$6,'campaign_import',$7) returning id`,
      [productId, m.kind, m.storagePath, m.mimeType, m.bytes, m.sha256, m.originalFilename]);
    ids.push(a.rows[0]!.id);
  }
  return ids;
}

async function applyOne(pool: Pool, prep: Prepared, o: CampaignImportOptions, campaignId: string): Promise<{ action: CampaignImportAction; reasons: string[] }> {
  const { p, imp, accountId, media, body, digest } = prep;
  const c = await pool.connect();
  try {
    await c.query('begin');
    await c.query('select pg_advisory_xact_lock(hashtextextended($1, 0))', [`campaign-import:${o.productId}:${imp.contentItemId}`]);
    const acct = await c.query('select 1 from social_accounts where id=$1 and product_id=$2 and platform=$3 and persona=$4 for share', [accountId, o.productId, p.platform, 'brand']);
    if (!acct.rowCount) throw new Error('campaign import target does not match a brand account for this product and platform');
    const ex = await existingOf(c, imp.contentItemId);
    const verdict = classify(prep, o, ex);
    if (verdict.action === 'refused') throw new Error(verdict.reasons[0]);
    if (verdict.action === 'unchanged') { await c.query('commit'); return verdict; }
    const d = disclosureOf(p);
    const meta = { source: 'campaign_import', approval: 'owner_approval_required', paid_generation: false,
      campaign_import: { digest, campaignId, contentId: p.contentId, placementId: p.placementId, copySha256: imp.finalCopySha256, finalLinkUrl: imp.finalLinkUrl, importedAt: new Date().toISOString() } };
    await mkdir(o.assetDir, { recursive: true });
    for (const m of media) await storeAsset(m, o.assetDir);
    const assetIds = await attachAssets(c, o.productId, media);
    if (!ex) {
      const concept = await upsertCreativePackageRecord(c, { productId: o.productId, originKind: 'campaign', originRef: `campaign:${campaignId}:${p.contentId}`, family: 'creator_style',
        objective: 'learning', title: p.contentId, premise: `Campaign ${campaignId}, placement ${p.placementId}`, evidenceRequirements: [], status: 'proposed' });
      const brief = await upsertCreativeBriefRecord(c, { conceptId: concept.id, productId: o.productId, accountId, platform: p.platform, treatment: 'campaign_import', format: formatOf(p.variant),
        captionBrief: body, evidence: [digest], qualityBar: ['Owner playback, claims, rights and exact publication approval required.'] });
      await c.query(`insert into content_items (id, product_id, account_id, platform, persona, format, category, body, title, link_url, final_link_url, ai_components, disclosure_text,
          status, generation_meta, concept_id, brief_id, attached_asset_ids)
        values ($1,$2,$3,$4,'brand',$5,'campaign_import',$6,$7,$8,$9,$10,$11,'draft',$12::jsonb,$13,$14,$15::uuid[])`,
        [imp.contentItemId, o.productId, accountId, p.platform, formatOf(p.variant), body, titleOf(p), imp.linkUrl, imp.finalLinkUrl, d.aiComponents, d.disclosureText, JSON.stringify(meta), concept.id, brief.id, assetIds]);
      const variant = await upsertPlatformVariantRecord(c, { conceptId: concept.id, briefId: brief.id, contentItemId: imp.contentItemId, platform: p.platform, decision: 'defer',
        decisionReason: 'Imported for review; no publication authorization.' });
      const recipe = await insertProductionRecipeRecord(c, { conceptId: concept.id, briefId: brief.id, platformVariantId: variant.id, contentItemId: imp.contentItemId, mode: 'production', revision: 1,
        status: 'review_required', requirements: [], steps: [], reasons: ['Preserve original media, claims, rights and acceptance state.'], humanReviewRequired: true, costCapUsd: 0 });
      await c.query('update content_items set production_recipe_id=$2 where id=$1', [imp.contentItemId, recipe.id]);
    } else {
      const approved = await c.query('select 1 from audit_log where entity_type=$1 and entity_id=$2 and action=$3 limit 1', ['content_item', imp.contentItemId, 'publication_owner_approved']);
      await c.query(`update content_items set body=$2, title=$3, link_url=$4, final_link_url=$5, ai_components=$6, disclosure_text=$7, attached_asset_ids=$8::uuid[],
          generation_meta = generation_meta || $9::jsonb, status='draft', scheduled_at=null, approved_at=null, slot_id=null, updated_at=now() where id=$1`,
        [imp.contentItemId, body, titleOf(p), imp.linkUrl, imp.finalLinkUrl, d.aiComponents, d.disclosureText, assetIds, JSON.stringify(meta)]);
      await c.query(`insert into audit_log (actor, action, entity_type, entity_id, detail) values ('system','campaign_import_invalidated_approval','content_item',$1,$2::jsonb)`,
        [imp.contentItemId, JSON.stringify({ previousDigest: ex.digest, newDigest: digest, previousStatus: ex.status, hadOwnerApproval: (approved.rowCount ?? 0) > 0, note: 'An owner approval is bound to the previous snapshot; the exact content must be approved again.' })]);
    }
    const back = await c.query<{ final_link_url: string; body: string; attached_asset_ids: string[] }>('select final_link_url, body, attached_asset_ids from content_items where id=$1', [imp.contentItemId]);
    assertFrozenFinalLink(imp, back.rows[0]?.final_link_url);
    if (sha(back.rows[0]!.body) !== imp.finalCopySha256 || back.rows[0]!.attached_asset_ids.length !== media.length) throw new Error('imported row does not read back as minted');
    await c.query('commit');
    return verdict;
  } catch (e) {
    await c.query('rollback').catch(() => undefined);
    throw e;
  } finally { c.release(); }
}

export async function importCampaign(pool: Pool | null, o: CampaignImportOptions): Promise<CampaignImportReport> {
  const dryRun = o.dryRun !== false;
  if (!dryRun && !pool) throw new Error('a write import needs a database');
  const manifest = JSON.parse(await readFile(o.manifestFile, 'utf8')) as CampaignManifest;
  const problems = campaignManifestProblems(manifest);
  if (problems.length) throw new Error(`manifest is not valid: ${problems[0]}`);
  const root = await realpath(o.mediaRoot);
  const wanted = o.placementIds ?? manifest.starterWeek ?? [];
  if (!wanted.length) throw new Error('no placements named and the manifest has no reviewed starter week');
  const items: CampaignImportItem[] = [];
  for (const id of wanted) {
    const p = manifest.placements.find((x) => x.placementId === id);
    if (!p) { items.push({ placementId: id, contentItemId: null, platform: '', accountId: null, action: 'refused', reasons: ['not in this manifest'], digest: null, body: '', title: null, linkUrl: null, finalLinkUrl: null, finalCopySha256: null, media: [], metrics: 'not_collected' }); continue; }
    const { item, prepared } = await prepare(p, o, root);
    if (prepared) {
      const ex = pool ? await existingOf(pool, prepared.imp.contentItemId) : null;
      const verdict = classify(prepared, o, ex);
      item.action = verdict.action; item.reasons = verdict.reasons;
      if (!dryRun && verdict.action !== 'refused') {
        const done = await applyOne(pool!, prepared, o, manifest.campaignId);
        item.action = done.action; item.reasons = done.reasons;
      }
    }
    items.push(item);
  }
  const counts: Record<CampaignImportAction, number> = { create: 0, unchanged: 0, update_invalidates_approval: 0, refused: 0 };
  for (const i of items) counts[i.action]++;
  return { mode: dryRun ? 'dry_run' : 'applied', campaignId: manifest.campaignId, productId: o.productId, approval: 'owner_approval_required', items, counts };
}
