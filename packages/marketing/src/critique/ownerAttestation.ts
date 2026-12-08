/**
 * H5. Turn "the ledger says approved" into the signed attestation the publish path
 * requires (`requireLedgerOwnerApproval` in @halyard/core/publicationApproval).
 *
 * Ledger `approved` only means no gate is open; an independent reviewer's pass plus
 * a waived automated check can reach it. An attestation is produced ONLY when:
 *   - the asset's readiness for its CURRENT version is `approved`,
 *   - the review that clears it is the OWNER's (the latest independent-or-owner review
 *     is kind `owner`, passes, and was written against the current version),
 *   - no automated finding on the current version was cleared by a waiver,
 *   - every approved hash is COMPUTED from the asset folder (its own files, the Instagram JPEG derivatives proven
 *     to come from them, and the exact copy); a caller cannot add one.
 * Anything else is a named refusal. The signing key is the server approval key, so
 * this is one authority, not a parallel one.
 */
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { copySha256, signLedgerOwnerAttestation, type LedgerOwnerAttestation } from '@halyard/core/publicationApproval';
import { folderKind, folderVersion } from './folder.js';
import { slidesOf } from './content-checks.js';
import { pickFinalFile } from './final.js';
import { currentVersion, latestReview, sha256File, status } from './ops.js';
import type { LedgerView } from './store.js';

export class AttestationRefused extends Error {
  constructor(reason: string) {
    super(`No owner attestation: ${reason}`);
    this.name = 'AttestationRefused';
  }
}

export interface AttestationInput {
  /** The asset's final folder. EVERY approved hash is computed from what is in it; none is accepted from a caller. */
  folder: string;
  /** The exact post copy, byte for byte, when the placement has copy. Hashed here. */
  copy?: string;
  /** Optional assertion only: refuse unless the folder's computed version hash is this. Never an input to the hash list. */
  expectVersionSha256?: string;
}

export interface ComputedHashes {
  versionSha256: string;
  /** The reviewed version's own files (the mp4, or each slide). */
  files: Array<{ name: string; sha256: string }>;
  /** Instagram JPEG derivatives that were proven to come from a reviewed file. */
  derivatives: Array<{ jpeg: string; jpegSha256: string; sourceSha256: string }>;
  copySha256?: string;
  approvedSha256: string[];
}

const HASH = /^[a-f0-9]{64}$/;

/**
 * The hashes an attestation may cover, derived ONLY from the folder on disk:
 *  - the current version's own files (the final mp4, or each slide of the current set),
 *  - each Instagram JPEG listed in `ig-jpeg/derivation.json`, but ONLY when its `sourceSha256` is the
 *    sha256 of a file in the reviewed version AND the jpeg's actual bytes hash to `jpegSha256`,
 *  - the sha256 of the exact copy.
 * A listed derivative that fails either check refuses the attestation (naming the file) rather than being
 * skipped: a stale manifest is how an unreviewed picture would be vouched for.
 */
export function computeApprovedHashes(folder: string, input: { copy?: string } = {}): ComputedHashes {
  if (!existsSync(folder)) throw new AttestationRefused(`the asset folder ${folder} does not exist.`);
  const kind = folderKind(folder);
  const version = folderVersion(folder, kind);
  const names = kind === 'video' ? [pickFinalFile(folder).name] : kind === 'images' ? slidesOf(folder) : [];
  const files = names.map((name) => ({ name, sha256: sha256File(path.join(folder, name)) }));
  const reviewed = new Set(files.map((f) => f.sha256));
  const byName = new Map(files.map((f) => [f.name, f.sha256]));

  const derivatives: ComputedHashes['derivatives'] = [];
  const manifestPath = path.join(folder, 'ig-jpeg', 'derivation.json');
  if (existsSync(manifestPath)) {
    let manifest: { schema?: unknown; asset?: unknown; files?: unknown };
    try { manifest = JSON.parse(readFileSync(manifestPath, 'utf8')); } catch { throw new AttestationRefused('ig-jpeg/derivation.json is not valid JSON.'); }
    if (manifest.schema !== 1 || !Array.isArray(manifest.files)) throw new AttestationRefused('ig-jpeg/derivation.json is not a schema 1 manifest with a files list.');
    if (typeof manifest.asset === 'string' && manifest.asset !== path.basename(folder)) throw new AttestationRefused(`ig-jpeg/derivation.json belongs to ${manifest.asset}, not ${path.basename(folder)}.`);
    const root = path.resolve(folder, 'ig-jpeg');
    for (const entry of manifest.files as Array<Record<string, unknown>>) {
      const jpeg = typeof entry.jpeg === 'string' ? entry.jpeg : '';
      const label = jpeg || '(unnamed derivative)';
      const { sourceSha256, jpegSha256, source } = entry as { sourceSha256?: unknown; jpegSha256?: unknown; source?: unknown };
      if (typeof sourceSha256 !== 'string' || !HASH.test(sourceSha256) || typeof jpegSha256 !== 'string' || !HASH.test(jpegSha256)) throw new AttestationRefused(`derivative ${label} has a malformed sha256.`);
      if (!reviewed.has(sourceSha256)) throw new AttestationRefused(`derivative ${label} was made from ${sourceSha256.slice(0, 12)}, which is not a file of the reviewed version; it was never reviewed.`);
      if (typeof source === 'string' && byName.has(source) && byName.get(source) !== sourceSha256) throw new AttestationRefused(`derivative ${label} claims source ${source} but that file's sha256 is different.`);
      const file = path.resolve(folder, jpeg);
      if (!jpeg || path.dirname(file) !== root || !/\.jpe?g$/i.test(file) || !existsSync(file) || !lstatSync(file).isFile()) throw new AttestationRefused(`derivative ${label} is not a JPEG file directly inside ig-jpeg/.`);
      const bytes = readFileSync(file);
      if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) throw new AttestationRefused(`derivative ${label} is not a JPEG (bad signature).`);
      if (sha256File(file) !== jpegSha256) throw new AttestationRefused(`derivative ${label} does not hash to the manifest's jpegSha256; the file changed after it was made.`);
      derivatives.push({ jpeg, jpegSha256, sourceSha256 });
    }
  }

  const copyHash = input.copy === undefined ? undefined : copySha256(input.copy);
  const approvedSha256 = [...new Set([...files.map((f) => f.sha256), ...derivatives.map((d) => d.jpegSha256), ...(copyHash ? [copyHash] : [])])];
  return { versionSha256: version.sha256, files, derivatives, copySha256: copyHash, approvedSha256 };
}

export function buildOwnerAttestation(view: LedgerView, assetId: string, input: AttestationInput, key: string | undefined, now = new Date()): LedgerOwnerAttestation {
  const current = currentVersion(view, assetId);
  if (!current) throw new AttestationRefused(`the ledger has no record of ${assetId}.`);
  if (Object.keys(input).some((k) => !['folder', 'copy', 'expectVersionSha256'].includes(k))) throw new AttestationRefused('extra approved hashes cannot be supplied; they are computed from the folder.');
  const hashes = computeApprovedHashes(input.folder, { copy: input.copy });
  if (input.expectVersionSha256 !== undefined && input.expectVersionSha256 !== hashes.versionSha256) throw new AttestationRefused(`the folder's version is ${hashes.versionSha256.slice(0, 12)}, not the ${input.expectVersionSha256.slice(0, 12)} you expected.`);
  if (current.sha256 !== hashes.versionSha256) throw new AttestationRefused(`the ledger's current version of ${assetId} is ${current.sha256.slice(0, 12)} but the files in ${input.folder} are version ${hashes.versionSha256.slice(0, 12)}; the bytes changed or were never reviewed.`);
  const readiness = status(view).assets.find((a) => a.assetId === assetId);
  if (!readiness || readiness.level !== 'approved') throw new AttestationRefused(`readiness is ${readiness?.level ?? 'unknown'}, not approved (open gates or failing checks remain).`);
  const scoring = latestReview(view, assetId, ['independent', 'owner']);
  if (!scoring || scoring.reviewerKind !== 'owner') throw new AttestationRefused('the clearing review is not the owner\'s; a reviewer score is not owner approval.');
  if (!scoring.pass) throw new AttestationRefused('the owner review does not pass the quality gate.');
  if (scoring.assetVersion.sha256 !== current.sha256) throw new AttestationRefused('the owner reviewed an older version than the current bytes.');
  const waived = view.findings.find((f) => f.assetId === assetId && f.state === 'waived' && f.reviewerKind === 'automated' && f.assetVersion.sha256 === current.sha256);
  if (waived) throw new AttestationRefused(`automated finding ${waived.id} was cleared by a waiver; a waiver never satisfies owner approval. Fix the film or re-run the check.`);
  return signLedgerOwnerAttestation({
    schema: 1,
    assetId,
    versionSha256: current.sha256,
    approvedSha256: hashes.approvedSha256,
    readiness: 'approved',
    clearedBy: 'owner',
    ownerReviewId: scoring.reviewId,
    attestedAt: now.toISOString(),
  }, key);
}
