/** File intake into the canonical creative lineage. No provider or queue calls. */
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { copyFile, mkdir, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { Pool } from 'pg';
import { stageCreativeVariantRecord, type CreativeSourceImport } from '@halyard/db';

interface StudioImportRecord {
  schema: number; id: string; brand: string; format: string; summary: string;
  posts: Record<string, { platform: string; text: string; kind: string; media: string[] }>;
  assets: Array<{ id: string; sha256: string; licence: string; provenance: string }>;
  sources: unknown[]; claims: string[]; disclosures: Record<string, unknown>;
}

const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
const types: Record<string, string> = { '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.mov': 'video/quicktime' };

export interface StudioImportOptions {
  recordFile: string; postId: string; productId: string; accountId: string;
  /** Explicit source boundary; both relative paths and symlinks are checked. */
  mediaRoot: string;
  /** Existing worker local asset store; never an implicit public upload. */
  assetDir: string;
}

export async function importStudioRecord(pool: Pool, options: StudioImportOptions) {
  const bytes = await readFile(options.recordFile);
  const record = JSON.parse(bytes.toString()) as StudioImportRecord;
  if (record.schema !== 1 || !record.id?.trim() || record.brand !== options.productId ||
      !record.summary?.trim() || !Array.isArray(record.sources) || !Array.isArray(record.claims) ||
      !record.disclosures || !Array.isArray(record.assets)) throw new Error('Invalid Studio record or explicit brand mismatch.');
  const post = record.posts?.[options.postId];
  if (!post || !['x', 'instagram', 'tiktok', 'pinterest', 'youtube', 'threads'].includes(post.platform) ||
      !['text', 'image', 'carousel', 'video'].includes(post.kind) || typeof post.text !== 'string' ||
      !Array.isArray(post.media) || (post.kind === 'text' ? post.media.length !== 0 : !post.media.length)) {
    throw new Error('Missing or invalid Studio placement.');
  }
  const root = await realpath(options.mediaRoot);
  await mkdir(options.assetDir, { recursive: true });
  const media: CreativeSourceImport['media'] = [];
  for (const source of post.media) {
    const file = await realpath(path.resolve(path.dirname(options.recordFile), source));
    const relative = path.relative(root, file);
    if (!relative || relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
      throw new Error('Studio media escapes the explicit source root.');
    }
    const receipt = record.assets.find((asset) => asset.id === source);
    const ext = path.extname(file).toLowerCase();
    if (!receipt || !/^[a-f0-9]{64}$/.test(receipt.sha256) || !receipt.licence?.trim() ||
        !receipt.provenance?.trim() || !types[ext]) throw new Error('Missing media hash, rights, provenance or supported type.');
    const temporary = path.join(options.assetDir, `.studio-${randomUUID()}`);
    const hash = createHash('sha256');
    try {
      await pipeline(createReadStream(file), new Transform({ transform(chunk, _encoding, done) {
        hash.update(chunk); done(null, chunk);
      } }), createWriteStream(temporary, { flags: 'wx' }));
      if (hash.digest('hex') !== receipt.sha256) throw new Error('Studio media hash mismatch.');
      const size = (await stat(temporary)).size;
      if (!size) throw new Error('Empty Studio media.');
      const storagePath = `studio_import/${receipt.sha256}${ext}`;
      // Content-addressed bytes are safely reusable after partial/repeated intake.
      await rename(temporary, path.join(options.assetDir, storagePath.replaceAll('/', '-')));
      media.push({ storagePath, sha256: receipt.sha256, bytes: size, mimeType: types[ext]!,
        kind: types[ext]!.startsWith('video/') ? 'video' : 'photo', originalFilename: path.basename(file) });
    } finally { await rm(temporary, { force: true }); }
  }
  const identity = JSON.stringify([record.id, options.postId]);
  return stageCreativeVariantRecord(pool, {
    sourceImport: { identity, sha256: sha(bytes), snapshot: record as unknown as Record<string, unknown>, media },
    package: { productId: options.productId, originKind: 'manual', originRef: `studio:${record.id}`,
      family: 'creator_style', objective: 'learning', title: record.summary,
      premise: record.summary, evidenceRequirements: record.sources, status: 'proposed' },
    brief: { productId: options.productId, accountId: options.accountId, platform: post.platform,
      treatment: 'studio_import', format: post.kind, captionBrief: post.text,
      evidence: [sha(bytes)], qualityBar: ['Owner playback, claims, rights and exact publication approval required.'] },
    content: { productId: options.productId, accountId: options.accountId, platform: post.platform,
      persona: 'brand', format: post.kind, category: 'studio_import', body: post.text,
      generationMeta: { source: 'studio_import', approval: 'owner_approval_required', paid_generation: false } },
    variant: { decision: 'defer', decisionReason: 'Imported for review; no publication authorization.' },
    recipe: { mode: 'production', status: 'review_required', requirements: [], steps: [],
      reasons: ['Preserve original media, claims, rights and acceptance state.'], humanReviewRequired: true, costCapUsd: 0 },
  });
}

/** Portable, read-only draft bundle. Export is not approval or publication. */
export async function exportStudioDraft(pool: Pool, contentItemId: string, assetDir: string, outDir: string) {
  const { rows } = await pool.query(
    `select id,product_id,account_id,platform,status,body,generation_meta,attached_asset_ids,
            concept_id,brief_id,production_recipe_id from content_items where id=$1`, [contentItemId]);
  const row = rows[0];
  const receipt = row?.generation_meta?.studio_import as CreativeSourceImport | undefined;
  if (!receipt) throw new Error('Content has no canonical Studio import receipt.');
  const assets = await pool.query('select id,storage_path,checksum from assets where id=any($1::uuid[])', [row.attached_asset_ids]);
  if (assets.rows.length !== receipt.media.length || receipt.media.some((m) =>
    !assets.rows.some((a) => a.storage_path === m.storagePath && a.checksum === m.sha256))) {
    throw new Error('Canonical imported attachments disagree with the receipt.');
  }
  await mkdir(outDir, { recursive: false });
  const exported = [];
  for (const m of receipt.media) {
    if (!/^studio_import\/[a-f0-9]{64}\.(png|jpe?g|webp|mp4|mov)$/.test(m.storagePath)) throw new Error('Invalid imported storage path.');
    const source = path.join(assetDir, m.storagePath.replaceAll('/', '-'));
    const target = path.basename(source);
    await copyFile(source, path.join(outDir, target));
    const copied = await readFile(path.join(outDir, target));
    if (sha(copied) !== m.sha256 || copied.length !== m.bytes) throw new Error('Exported media integrity mismatch.');
    exported.push({ ...m, file: target });
  }
  const bundle = { schema: 1, exportedAt: new Date().toISOString(), approval: 'owner_approval_required',
    content: row, media: exported, sourceRecord: receipt.snapshot };
  await writeFile(path.join(outDir, 'draft.json'), JSON.stringify(bundle, null, 2), { flag: 'wx' });
  return bundle;
}
