/**
 * Who may settle, delete or replace a publication, and how the server knows.
 *
 * Every control function in `publicationControl.ts` takes an `OperatorAuthority`, never a
 * bare string. An authority can only be built two ways, and both refuse a default or empty
 * actor:
 *
 *  - `webOperatorAuthority`: the caller passes the result of the web app's existing operator
 *    sign-in (`requireOperator`). A development bypass or a session with no email is refused.
 *  - `cliOperatorAuthority`: a script has no session, so it must present the server's
 *    publication approval key (the same secret that signs owner approvals, at least 32 bytes)
 *    AND a named actor. A key that is missing or too short is refused; an actor that is
 *    empty, not an email address, or a placeholder is refused.
 *
 * What this does and does not prove: possession of the approval key proves the caller runs
 * where the server's secrets are. The named actor is what the audit log records. Neither is a
 * second factor; what the brand adds is that a careless call (no actor, a placeholder, a
 * hand-built object) is refused rather than recorded under a default name.
 */
import { createHash } from 'node:crypto';

export type OperatorChannel = 'web_operator' | 'cli_approval_key';

export interface OperatorAuthority {
  readonly actor: string;
  readonly channel: OperatorChannel;
  /** First 12 hex characters of sha256(approval key); null for the web channel. Never the key. */
  readonly keyFingerprint: string | null;
}

export class OperatorAuthorityRefused extends Error {
  constructor(readonly code: 'actor_required' | 'operator_authority_required' | 'approval_key_required', message: string) {
    super(message);
    this.name = 'OperatorAuthorityRefused';
  }
}

/** Words that name a role or a default, not a person. Compared to the whole actor, lowercased. */
const PLACEHOLDER_ACTORS: readonly string[] = [
  'human', 'operator', 'admin', 'administrator', 'owner', 'system', 'worker', 'default', 'unknown', 'anonymous',
  'root', 'test', 'user', 'me', 'cli', 'script', 'null', 'undefined', 'none',
];
/** Local parts that only a default would produce (`system@host`, `unknown@host`). */
const DEFAULT_LOCAL_PARTS: readonly string[] = ['human', 'system', 'worker', 'default', 'unknown', 'anonymous', 'null', 'undefined', 'none', 'cli', 'script'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A named person: an email address that is not a placeholder. Returns the trimmed actor. */
export function requireNamedActor(actor: unknown): string {
  if (typeof actor !== 'string' || !actor.trim()) {
    throw new OperatorAuthorityRefused('actor_required', 'A named operator is required; an anonymous or default actor cannot record this.');
  }
  const named = actor.trim();
  const local = named.split('@')[0]!.toLowerCase();
  if (!EMAIL.test(named) || named.length > 254 || PLACEHOLDER_ACTORS.includes(named.toLowerCase()) || DEFAULT_LOCAL_PARTS.includes(local)) {
    throw new OperatorAuthorityRefused('actor_required', `"${named.slice(0, 80)}" is not a named operator. Use your own email address; a role or a default name cannot be recorded.`);
  }
  return named;
}

/** Brand: only the two constructors below can add to this set. */
const issued = new WeakSet<object>();

/** The web app's authenticated operator. A dev bypass or an identity with no email is refused. */
export function webOperatorAuthority(operator: { email?: string | null; id?: string | null; isDevBypass?: boolean } | null | undefined): OperatorAuthority {
  if (!operator || operator.isDevBypass) {
    throw new OperatorAuthorityRefused('operator_authority_required', 'An authenticated operator is required; a development bypass cannot record this.');
  }
  const authority: OperatorAuthority = Object.freeze({ actor: requireNamedActor(operator.email), channel: 'web_operator' as const, keyFingerprint: null });
  issued.add(authority);
  return authority;
}

/** A script's authority: the server's approval key plus a named actor. */
export function cliOperatorAuthority(input: { actor: unknown; approvalKey: string | undefined }): OperatorAuthority {
  const actor = requireNamedActor(input.actor);
  if (!input.approvalKey || Buffer.byteLength(input.approvalKey) < 32) {
    throw new OperatorAuthorityRefused('approval_key_required', 'HALYARD_PUBLICATION_APPROVAL_KEY (at least 32 bytes) is required for an operator script, so the server can tie the action to its own secret.');
  }
  const authority: OperatorAuthority = Object.freeze({
    actor, channel: 'cli_approval_key' as const,
    keyFingerprint: createHash('sha256').update(input.approvalKey).digest('hex').slice(0, 12),
  });
  issued.add(authority);
  return authority;
}

/** Throws unless `value` was issued by one of the two constructors above (a hand-built object is refused). */
export function requireOperatorAuthority(value: unknown): OperatorAuthority {
  if (!value || typeof value !== 'object' || !issued.has(value)) {
    throw new OperatorAuthorityRefused('operator_authority_required', 'A trusted operator authority is required (webOperatorAuthority or cliOperatorAuthority); a bare actor string is not accepted.');
  }
  return value as OperatorAuthority;
}

/** What an audit row records about the authority. */
export const authorityDetail = (a: OperatorAuthority): { by: string; channel: OperatorChannel; keyFingerprint: string | null } =>
  ({ by: a.actor, channel: a.channel, keyFingerprint: a.keyFingerprint });
