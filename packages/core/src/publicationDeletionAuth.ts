/**
 * The owner's authorization to delete ONE post.
 *
 * Deleting a published post is irreversible and touches a real account, so it has its own
 * authorization, separate from the publish approval and independent of the `publishing_enabled`
 * switch: a wrong post must be removable while publishing is OFF. It is:
 *
 *  - SIGNED with the same server approval key as every other authorization
 *    (`signApprovalDomain`, domain `owner-deletion-v1`), so it cannot be forged or edited;
 *  - EXACT: it names the publication, the account id, the platform and the platform post id,
 *    and is refused for any other;
 *  - SHORT-LIVED: at most `MAX_DELETION_AUTH_TTL_MS` (15 minutes) from issue to expiry;
 *  - SINGLE-USE: it carries a random `nonce`, which `publication_delete_attempts.nonce` (unique)
 *    spends. Replaying the same authorization is refused by the database, not by memory.
 *
 * The operator must also RETYPE the post id or the account handle (`confirmationMatches`) so a
 * pasted authorization is not enough without a person reading what it deletes.
 */
import { randomBytes } from 'node:crypto';
import { approvalSignatureMatches, signApprovalDomain } from './publicationApproval.js';
import { requireNamedActor } from './operatorAuthority.js';

export const MAX_DELETION_AUTH_TTL_MS = 15 * 60_000;
export const DEFAULT_DELETION_AUTH_TTL_MS = 10 * 60_000;
const DOMAIN = 'owner-deletion-v1';

export interface DeletionTarget {
  publicationId: string;
  accountId: string;
  platform: string;
  platformPostId: string;
}

export interface OwnerDeletionAuthorization extends DeletionTarget {
  schema: 1;
  authorizedBy: string;
  authorizedAt: string;
  expiresAt: string;
  nonce: string;
  signature: string;
}

export class DeletionAuthorizationRefused extends Error {
  constructor(readonly code: 'authorization_required' | 'authorization_invalid' | 'authorization_expired' | 'authorization_mismatch', message: string) {
    super(message);
    this.name = 'DeletionAuthorizationRefused';
  }
}
const refuse = (code: DeletionAuthorizationRefused['code'], message: string): never => { throw new DeletionAuthorizationRefused(code, message); };

function keyOrRefuse(key: string | undefined): string {
  if (!key || Buffer.byteLength(key) < 32) refuse('authorization_invalid', 'The server approval key is missing or too short, so a deletion authorization cannot be signed or checked.');
  return key as string;
}

/** Issue an authorization. Only an explicit owner action calls this; nothing issues one automatically. */
export function createOwnerDeletionAuthorization(
  target: DeletionTarget, authorizedBy: string, key: string | undefined, now = Date.now(), ttlMs = DEFAULT_DELETION_AUTH_TTL_MS,
): OwnerDeletionAuthorization {
  const k = keyOrRefuse(key);
  if (!Number.isFinite(ttlMs) || ttlMs <= 0 || ttlMs > MAX_DELETION_AUTH_TTL_MS) refuse('authorization_invalid', `A deletion authorization lives at most ${MAX_DELETION_AUTH_TTL_MS / 60_000} minutes.`);
  for (const field of ['publicationId', 'accountId', 'platform', 'platformPostId'] as const) {
    if (typeof target[field] !== 'string' || !target[field].trim()) refuse('authorization_invalid', `A deletion authorization must name the ${field}.`);
  }
  const value = {
    schema: 1 as const, ...target, authorizedBy: requireNamedActor(authorizedBy),
    authorizedAt: new Date(now).toISOString(), expiresAt: new Date(now + ttlMs).toISOString(),
    nonce: randomBytes(16).toString('hex'),
  };
  return { ...value, signature: signApprovalDomain(DOMAIN, value, k) };
}

/** Verify signature, exact target, lifetime and expiry. Does NOT check single-use: the database does. */
export function requireOwnerDeletionAuthorization(input: unknown, expected: DeletionTarget, key: string | undefined, now = Date.now()): OwnerDeletionAuthorization {
  const k = keyOrRefuse(key);
  if (!input || typeof input !== 'object') return refuse('authorization_required', 'A signed owner deletion authorization naming this account and post is required.');
  const { signature, ...value } = input as OwnerDeletionAuthorization;
  if (value.schema !== 1 || typeof value.nonce !== 'string' || !/^[a-f0-9]{32}$/.test(value.nonce)) return refuse('authorization_invalid', 'The deletion authorization is malformed.');
  if (!approvalSignatureMatches(signature, signApprovalDomain(DOMAIN, value, k))) return refuse('authorization_invalid', 'The deletion authorization signature does not match.');
  for (const field of ['publicationId', 'accountId', 'platform', 'platformPostId'] as const) {
    if (value[field] !== expected[field]) return refuse('authorization_mismatch', `The deletion authorization names a different ${field}; it cannot delete this post.`);
  }
  const issued = Date.parse(value.authorizedAt); const expires = Date.parse(value.expiresAt);
  if (!Number.isFinite(issued) || !Number.isFinite(expires) || expires <= issued || expires - issued > MAX_DELETION_AUTH_TTL_MS || issued > now + 30_000) {
    return refuse('authorization_invalid', 'The deletion authorization has an impossible lifetime.');
  }
  if (now >= expires) return refuse('authorization_expired', 'The deletion authorization has expired; issue a new one.');
  return { ...value, signature } as OwnerDeletionAuthorization;
}

/** The operator retypes the exact post id, or the account's handle (case and a leading "@" ignored). */
export function confirmationMatches(typed: unknown, target: { platformPostId: string; handle: string }): boolean {
  if (typeof typed !== 'string') return false;
  const t = typed.trim();
  if (!t) return false;
  if (t === target.platformPostId) return true;
  const handle = target.handle.trim().replace(/^@/, '').toLowerCase();
  return handle.length > 0 && t.replace(/^@/, '').toLowerCase() === handle;
}
