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
 *   - the caller supplies the exact sha256 of every file and of the exact copy.
 * Anything else is a named refusal. The signing key is the server approval key, so
 * this is one authority, not a parallel one.
 */
import { signLedgerOwnerAttestation, type LedgerOwnerAttestation } from '@halyard/core/publicationApproval';
import { currentVersion, latestReview, status } from './ops.js';
import type { LedgerView } from './store.js';

export class AttestationRefused extends Error {
  constructor(reason: string) {
    super(`No owner attestation: ${reason}`);
    this.name = 'AttestationRefused';
  }
}

export interface AttestationInput {
  /** The ledger's own version hash for the asset's current file or slide set. */
  versionSha256: string;
  /** sha256 of each exact approved file, plus the sha256 of the exact post copy. */
  approvedSha256: string[];
}

export function buildOwnerAttestation(view: LedgerView, assetId: string, input: AttestationInput, key: string | undefined, now = new Date()): LedgerOwnerAttestation {
  const current = currentVersion(view, assetId);
  if (!current) throw new AttestationRefused(`the ledger has no record of ${assetId}.`);
  if (current.sha256 !== input.versionSha256) throw new AttestationRefused(`the ledger's current version of ${assetId} is ${current.sha256.slice(0, 12)}, not ${input.versionSha256.slice(0, 12)}; the bytes changed or were never reviewed.`);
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
    approvedSha256: [...new Set(input.approvedSha256)],
    readiness: 'approved',
    clearedBy: 'owner',
    ownerReviewId: scoring.reviewId,
    attestedAt: now.toISOString(),
  }, key);
}
