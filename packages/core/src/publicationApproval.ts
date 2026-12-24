/** Server-only publication authorization; never imported by a render bundle. */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export interface PublicationIdentity {
  provider: string;
  /** Describes what the provider really returned; never imply a native ID. */
  scopeKind?: 'provider_user' | 'provider_workspace' | 'native_developer_app';
  platformIdentityKind?: 'provider_account' | 'native_account';
  workspaceId: string;
  accountId: string;
  providerAccountId: string;
  platform: string;
  handle: string;
  platformUserId: string;
}
export interface PublicationIdentityReadback extends PublicationIdentity {
  source: 'provider_readback';
  observedAt: string;
  responseSha256: string;
  signature: string;
}
export interface PublicationSnapshot {
  schema: 1;
  contentItemId: string;
  brand: string;
  platform: string;
  scheduledAt: string;
  identity: PublicationIdentity;
  media: Array<{ id: string; sha256: string; bytes: number }>;
  /** Exact final adapter payload, ordered media metadata, disclosures and target options. */
  payload: Record<string, unknown>;
}
export interface OwnerPublicationApproval {
  schema: 1;
  approvedBy: string;
  approvedAt: string;
  snapshot: PublicationSnapshot;
  snapshotSha256: string;
  signature: string;
}

export class PublicationApprovalRequired extends Error {
  constructor(reason: string) { super(`Publication blocked: ${reason}`); this.name = 'PublicationApprovalRequired'; }
}
function required(condition: unknown, reason: string): asserts condition { if (!condition) throw new PublicationApprovalRequired(reason); }
const hashPattern = /^[a-f0-9]{64}$/;
const identityKeys = ['provider', 'workspaceId', 'accountId', 'providerAccountId', 'platform', 'handle', 'platformUserId'] as const;

function canonical(value: unknown): string {
  if (value instanceof Date) return JSON.stringify(value.toISOString());
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.entries(value).filter(([, v]) => v !== undefined).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, child]) => `${JSON.stringify(key)}:${canonical(child)}`).join(',')}}`;
  required(value === null || typeof value === 'string' || typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value)), 'snapshot contains an unsupported value');
  return JSON.stringify(value);
}
export const publicationDigest = (value: unknown): string => createHash('sha256').update(canonical(value)).digest('hex');
function signingKey(key: string | undefined): string {
  required(key && Buffer.byteLength(key) >= 32, 'server approval key is missing or too short'); return key;
}
const sign = (domain: string, value: unknown, key: string | undefined) => createHmac('sha256', signingKey(key)).update(`${domain}\n${canonical(value)}`).digest('hex');
function sameSignature(actual: unknown, expected: string): boolean {
  return typeof actual === 'string' && hashPattern.test(actual) && timingSafeEqual(Buffer.from(actual, 'hex'), Buffer.from(expected, 'hex'));
}
/**
 * Sign and verify a value under one of this module's domains, with the same server key and
 * the same canonical form as owner approvals. Other server-only authorizations (a deletion
 * authorization) reuse it rather than inventing a second signing scheme.
 */
export const signApprovalDomain = (domain: string, value: unknown, key: string | undefined): string => sign(domain, value, key);
export const approvalSignatureMatches = (actual: unknown, expected: string): boolean => sameSignature(actual, expected);
function identityOf(value: PublicationIdentity): PublicationIdentity {
  for (const key of identityKeys) required(typeof value?.[key] === 'string' && value[key].trim().length > 0, `verified target ${key} is missing`);
  if (value.scopeKind !== undefined) required(['provider_user', 'provider_workspace', 'native_developer_app'].includes(value.scopeKind), 'unknown provider scope kind');
  if (value.platformIdentityKind !== undefined) required(['provider_account', 'native_account'].includes(value.platformIdentityKind), 'unknown platform identity kind');
  return { ...Object.fromEntries(identityKeys.map((key) => [key, value[key]])),
    ...(value.scopeKind ? { scopeKind: value.scopeKind } : {}),
    ...(value.platformIdentityKind ? { platformIdentityKind: value.platformIdentityKind } : {}),
  } as unknown as PublicationIdentity;
}

/** Only a trusted provider-readback producer may call this; configuration is not readback. */
export function signPublicationIdentityReadback(value: Omit<PublicationIdentityReadback, 'signature'>, key: string | undefined): PublicationIdentityReadback {
  identityOf(value);
  required(value.source === 'provider_readback' && hashPattern.test(value.responseSha256), 'provider readback evidence is missing');
  return { ...value, signature: sign('publication-identity-v1', value, key) };
}

export function verifiedPublicationIdentity(input: unknown, key: string | undefined, now = Date.now()): PublicationIdentity {
  required(input && typeof input === 'object', 'signed provider identity readback is missing');
  const { signature, ...value } = input as PublicationIdentityReadback;
  const identity = identityOf(value);
  required(value.source === 'provider_readback' && hashPattern.test(value.responseSha256), 'configured identity is not provider verification');
  required(sameSignature(signature, sign('publication-identity-v1', value, key)), 'provider identity signature does not match');
  const observed = Date.parse(value.observedAt);
  required(Number.isFinite(observed) && observed <= now + 30_000 && now - observed <= 5 * 60_000, 'provider identity needs fresh readback (within five minutes)');
  return identity;
}

export function validatePublicationSnapshot(snapshot: PublicationSnapshot): void {
  required(snapshot?.schema === 1 && snapshot.contentItemId && snapshot.brand && snapshot.platform, 'snapshot identity is incomplete');
  identityOf(snapshot.identity);
  required(snapshot.identity.platform === snapshot.platform, 'platform and verified identity disagree');
  required(typeof snapshot.scheduledAt === 'string' && Number.isFinite(Date.parse(snapshot.scheduledAt)) && new Date(snapshot.scheduledAt).toISOString() === snapshot.scheduledAt, 'exact UTC publication time is missing');
  required(Array.isArray(snapshot.media), 'ordered media hashes are missing');
  for (const media of snapshot.media) required(media.id && hashPattern.test(media.sha256) && Number.isSafeInteger(media.bytes) && media.bytes > 0, 'an exact media byte hash is missing');
  required(snapshot.payload && typeof snapshot.payload === 'object', 'final publication payload is missing');
  const item = snapshot.payload.item as Record<string, unknown> | undefined;
  const assets = snapshot.payload.assets as Array<{ id?: string }> | undefined;
  required(item && item.id === snapshot.contentItemId && item.platform === snapshot.platform && typeof item.body === 'string' && typeof item.format === 'string', 'exact adapter copy and item identity are missing');
  required(Array.isArray(assets) && assets.length === snapshot.media.length && assets.every((asset, i) => asset.id === snapshot.media[i]!.id), 'ordered adapter media and byte hashes disagree');
  required(item.format === 'text' || snapshot.media.length > 0, 'non-text publication has no verified media');
  required((item.scheduledAt instanceof Date ? item.scheduledAt.toISOString() : item.scheduledAt) === snapshot.scheduledAt, 'adapter publication time and reviewed time disagree');
  required(snapshot.payload.disclosures && typeof snapshot.payload.disclosures === 'object', 'required disclosures are missing');
  const rejectCredentials = (value: unknown): void => {
    if (!value || typeof value !== 'object') return;
    for (const [field, child] of Object.entries(value)) {
      required(!/^(access.?token|refresh.?token|api.?key|secret|password|authorization|cookie|credentials?|tokens)$/i.test(field), 'approval snapshots cannot contain credentials');
      rejectCredentials(child);
    }
  };
  rejectCredentials(snapshot.payload);
  required(Buffer.byteLength(canonical(snapshot)) <= 1024 * 1024, 'snapshot exceeds the authorization bound');
}

/** Called only after an authenticated owner explicitly confirms this exact digest. */
export function createOwnerPublicationApproval(snapshot: PublicationSnapshot, owner: string, identityReadback: unknown, key: string | undefined, now = Date.now()): OwnerPublicationApproval {
  validatePublicationSnapshot(snapshot);
  required(typeof owner === 'string' && owner.trim(), 'authenticated owner identity is missing');
  required(publicationDigest(verifiedPublicationIdentity(identityReadback, key, now)) === publicationDigest(snapshot.identity), 'reviewed target and verified identity differ');
  const value = { schema: 1 as const, approvedBy: owner, approvedAt: new Date(now).toISOString(), snapshot, snapshotSha256: publicationDigest(snapshot) };
  return { ...value, signature: sign('owner-publication-v1', value, key) };
}

export function requireOwnerPublicationApproval(input: unknown, contentItemId: string, key: string | undefined): OwnerPublicationApproval {
  signingKey(key);
  required(input && typeof input === 'object', 'an authenticated owner approval snapshot is required; approved status or automated critique is insufficient');
  const approval = input as OwnerPublicationApproval;
  const { signature, ...value } = approval;
  validatePublicationSnapshot(approval.snapshot);
  required(approval.schema === 1 && typeof approval.approvedBy === 'string' && approval.approvedBy.trim() && Number.isFinite(Date.parse(approval.approvedAt)), 'owner approval identity is incomplete');
  required(approval.snapshot.contentItemId === contentItemId, 'owner approval belongs to a different content item');
  required(approval.snapshotSha256 === publicationDigest(approval.snapshot) && sameSignature(signature, sign('owner-publication-v1', value, key)), 'owner approval signature or media/copy digest does not match');
  return approval;
}

/**
 * The LOCAL half of `requireUnchangedPublication`: the signed approval is genuine and the media,
 * copy, brand, target (as the approval names it), time and disclosures are exactly what the owner
 * approved. It reads no readback, so it can run before the worker's pre-submission identity refresh.
 */
export function requireUnchangedSnapshot(approval: OwnerPublicationApproval, current: PublicationSnapshot, key: string | undefined): void {
  requireOwnerPublicationApproval(approval, current.contentItemId, key);
  validatePublicationSnapshot(current);
  required(publicationDigest(current) === approval.snapshotSha256, 'media, copy, brand, target, time or disclosures changed; owner reapproval is required');
}

export function requireUnchangedPublication(approval: OwnerPublicationApproval, current: PublicationSnapshot, identityReadback: unknown, key: string | undefined, now = Date.now()): void {
  requireOwnerPublicationApproval(approval, current.contentItemId, key);
  validatePublicationSnapshot(current);
  required(publicationDigest(verifiedPublicationIdentity(identityReadback, key, now)) === publicationDigest(current.identity), 'actual target and provider readback differ');
  required(publicationDigest(current) === approval.snapshotSha256, 'media, copy, brand, target, time or disclosures changed; owner reapproval is required');
}

// ── H5: critique-ledger owner attestation ────────────────────────────────────
//
// The signed owner approval above proves the owner confirmed exact bytes, copy,
// target and time. It does not prove the critique ledger agrees the asset is
// ready. This adds the ledger as an ADDITIONAL required condition inside the same
// authority (same key, same module), not a second publication authority.
//
// "Approved" in the ledger means no gate is open. It is not enough on its own:
// a local reviewer score, or an automated check passed by waiver, can reach
// `approved`. An attestation therefore exists only when the clearing review is
// the OWNER's, no automated finding was waived on the current version, and the
// exact sha256 of every approved byte (and of the copy) is listed.

export interface LedgerOwnerAttestation {
  schema: 1;
  assetId: string;
  /** The ledger's own version hash for the asset (video sha, or the slide-set hash). */
  versionSha256: string;
  /** sha256 of every exact file approved, plus the sha256 of the exact post copy. */
  approvedSha256: string[];
  readiness: 'approved';
  /** Must be 'owner'. A reviewer's or an automaton's pass never produces an attestation. */
  clearedBy: 'owner';
  ownerReviewId: string;
  attestedAt: string;
  signature: string;
}

export const copySha256 = (copy: string): string => createHash('sha256').update(copy, 'utf8').digest('hex');

export function signLedgerOwnerAttestation(value: Omit<LedgerOwnerAttestation, 'signature'>, key: string | undefined): LedgerOwnerAttestation {
  required(value.schema === 1 && value.readiness === 'approved' && value.clearedBy === 'owner', 'a ledger attestation must be an owner-cleared approved asset');
  required(typeof value.ownerReviewId === 'string' && value.ownerReviewId.trim(), 'the owner review id is missing');
  required(hashPattern.test(value.versionSha256) && Array.isArray(value.approvedSha256) && value.approvedSha256.length > 0 && value.approvedSha256.every((h) => hashPattern.test(h)), 'attested sha256 values are malformed');
  return { ...value, signature: sign('critique-ledger-owner-v1', value, key) };
}

/** Every exact hash a publication depends on: each media sha256 and the sha256 of the copy. */
export function requiredLedgerHashes(snapshot: PublicationSnapshot): string[] {
  const body = (snapshot.payload.item as { body?: unknown } | undefined)?.body;
  required(typeof body === 'string', 'exact adapter copy is missing');
  return [...new Set([...snapshot.media.map((m) => m.sha256), copySha256(body as string)])];
}

/**
 * Refuses unless every media sha256 AND the exact copy are covered by a valid,
 * signed, owner-cleared `approved` attestation. Reviewer-only, automated or
 * stale (different bytes or different copy) evidence covers nothing.
 */
export function requireLedgerOwnerApproval(attestations: unknown, snapshot: PublicationSnapshot, key: string | undefined): void {
  signingKey(key);
  const valid: LedgerOwnerAttestation[] = [];
  for (const candidate of Array.isArray(attestations) ? attestations : []) {
    if (!candidate || typeof candidate !== 'object') continue;
    const { signature, ...value } = candidate as LedgerOwnerAttestation;
    if (value.schema !== 1 || value.readiness !== 'approved' || value.clearedBy !== 'owner' || !value.ownerReviewId || !Array.isArray(value.approvedSha256)) continue;
    try {
      if (sameSignature(signature, sign('critique-ledger-owner-v1', value, key))) valid.push(candidate as LedgerOwnerAttestation);
    } catch { /* malformed values are simply not evidence */ }
  }
  required(valid.length > 0, 'the critique ledger has no owner-approved attestation for this placement; a reviewer score or an automated waiver is not owner approval');
  const covered = new Set(valid.flatMap((a) => a.approvedSha256));
  const missing = requiredLedgerHashes(snapshot).filter((h) => !covered.has(h));
  required(missing.length === 0, `the critique ledger owner approval does not cover the exact bytes or copy being published (uncovered sha256 ${missing.map((h) => h.slice(0, 12)).join(', ')}); re-review the current version`);
}
