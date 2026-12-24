/**
 * The identity refresh the worker makes immediately before it submits a post.
 *
 * Background (docs/DISTRIBUTION_QUALIFICATION_20261208.md section 8, finding D3): the signed
 * provider readback that proves WHICH account is about to be posted to is good for five
 * minutes (`verifiedPublicationIdentity`), and nothing refreshed it, so a post scheduled an hour
 * after approval was blocked at its slot. The owner's decision (2026-12-08): keep the five
 * minute rule, and let the worker re-read the identity itself, read-only, as the last step
 * before submission.
 *
 * What makes that safe rather than self-attestation:
 *  - the live observation is compared FIELD BY FIELD with the identity inside the owner's signed
 *    approval snapshot (`diffApprovedIdentity`); any difference is a permanent refusal;
 *  - the worker then signs a fresh readback of what it observed, and the existing gates
 *    (`requireUnchangedPublication`, five-minute window included) run against THAT, unchanged;
 *  - a read that fails never submits and never becomes a permanent refusal: it is retriable.
 *
 * Pure. No provider is called here; the worker passes in what the adapter returned.
 */
import {
  publicationDigest,
  signPublicationIdentityReadback,
  type PublicationIdentity,
  type PublicationIdentityReadback,
} from './publicationApproval.js';

/** Every identity field compared, by the name an operator will read in the refusal. */
export const REFRESH_COMPARED_FIELDS = ['accountId', 'platform', 'handle', 'providerAccountId', 'platformUserId', 'provider'] as const;
export type RefreshComparedField = (typeof REFRESH_COMPARED_FIELDS)[number];

/** What the worker saw: the live provider read, joined with the local account row. */
export interface LiveIdentityObservation {
  accountId: string;
  platform: string;
  /** From the provider's own response. */
  handle: string;
  /** From the provider's own response (the provider-scoped account id). */
  providerAccountId: string;
  /** The platform user id the provider reported. */
  platformUserId: string;
  /** `blotato` or `direct:<platform>`: the transport the worker is about to use. */
  provider: string;
  /** Unified only: the provider user scope the read returned. Compared with workspaceId when present. */
  workspaceId?: string;
}

const handleKey = (h: string): string => h.trim().replace(/^@/, '').toLowerCase();

/** The fields on which the live read disagrees with the approved identity. Empty means they agree. */
export function diffApprovedIdentity(approved: PublicationIdentity, live: LiveIdentityObservation): string[] {
  const differs: string[] = [];
  if (approved.accountId !== live.accountId) differs.push('accountId');
  if (approved.platform !== live.platform) differs.push('platform');
  // Handles are case-insensitive and an "@" is presentation on every platform that has handles.
  if (handleKey(approved.handle) !== handleKey(live.handle)) differs.push('handle');
  if (approved.providerAccountId !== live.providerAccountId) differs.push('providerAccountId');
  if (approved.platformUserId !== live.platformUserId) differs.push('platformUserId');
  if (approved.provider !== live.provider) differs.push('provider');
  if (live.workspaceId !== undefined && approved.workspaceId !== live.workspaceId) differs.push('workspaceId');
  return differs;
}

export class IdentityRefreshRefused extends Error {
  constructor(readonly fields: string[]) {
    super(`Publication blocked: the live provider identity differs from the owner-approved identity (${fields.join(', ')}). Nothing was submitted.`);
    this.name = 'IdentityRefreshRefused';
  }
}

/** A refresh that could not read the provider. Retriable: nothing was compared and nothing was submitted. */
export class IdentityRefreshUnavailable extends Error {
  constructor(readonly platform: string, cause: unknown) {
    super(`Publication deferred: the provider identity could not be re-read for ${platform} (${(cause instanceof Error ? cause.message : String(cause)).slice(0, 200)}). Nothing was submitted; the job will be retried.`);
    this.name = 'IdentityRefreshUnavailable';
  }
}

/**
 * Compare, and if (and only if) every field agrees, sign a fresh readback of what was observed.
 * `observedAt` is the moment the read returned, so the five-minute rule is applied to a read
 * that happened seconds ago.
 */
export function freshReadbackFromObservation(
  approved: PublicationIdentity,
  live: LiveIdentityObservation,
  responseSha256: string,
  key: string | undefined,
  now = Date.now(),
): PublicationIdentityReadback {
  const differs = diffApprovedIdentity(approved, live);
  if (differs.length > 0) throw new IdentityRefreshRefused(differs);
  // Sign the APPROVED identity (it is equal, field by field, to what was observed), so the
  // digest comparison inside requireUnchangedPublication is exact.
  return signPublicationIdentityReadback(
    { ...approved, source: 'provider_readback', observedAt: new Date(now).toISOString(), responseSha256 },
    key,
  );
}

/** A stable digest of the observation, stored in the audit row and as the readback's response hash. */
export const observationDigest = (live: LiveIdentityObservation): string => publicationDigest({ liveIdentityObservation: live });
