/**
 * The pre-submission identity refresh (owner decision 2026-12-08).
 *
 * Called by `publishHandler` once per job attempt, AFTER every local gate has passed and BEFORE the
 * claim row is written and the adapter is asked to publish. It re-reads which account the credential
 * acts as (a provider READ; nothing is sent or created), compares every identity field with the one
 * inside the owner's signed approval snapshot, and only then signs a fresh readback that the existing
 * five-minute gate (`requireUnchangedPublication`) accepts.
 *
 *  - read fails (timeout, 5xx, 401, malformed): `IdentityRefreshUnavailable`, a plain retriable error.
 *    The job is retried by the poller; nothing was submitted and no claim exists.
 *  - read succeeds and any field differs: `IdentityRefreshRefused`, which the caller makes permanent.
 *
 * Unified transport reuses the one provider readback the imported-Studio gate already made in this
 * attempt (`prefetched`), so the provider is read exactly once.
 */
import {
  IdentityRefreshRefused, IdentityRefreshUnavailable, freshReadbackFromObservation, observationDigest,
  type LiveIdentityObservation,
} from '@halyard/core/publicationIdentityRefresh';
import type { PublicationIdentity, PublicationIdentityReadback } from '@halyard/core/publicationApproval';
import type { PlatformAdapter, PublishAccount } from '@halyard/core';

/** The longest the worker waits for the identity read before treating it as unavailable. */
export const IDENTITY_REFRESH_TIMEOUT_MS = 20_000;

/** What a unified adapter's `fetchPublicationReadback` returns. */
export interface UnifiedReadback {
  providerUserId: string;
  providerAccountId: string;
  handle: string;
  platform: string;
}

export interface RefreshArgs {
  adapter: PlatformAdapter;
  account: PublishAccount;
  approved: PublicationIdentity;
  accountRow: { id: string };
  platform: string;
  usingUnified: boolean;
  /** A unified provider readback already made in THIS attempt; the refresh reuses it rather than reading again. */
  prefetched?: UnifiedReadback;
  key: string | undefined;
  timeoutMs?: number;
  now?: () => number;
}

export interface RefreshOutcome {
  readback: PublicationIdentityReadback;
  observation: LiveIdentityObservation;
  observationSha256: string;
  providerReads: number;
}

function withTimeout<T>(work: Promise<T>, ms: number, what: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error(`${what} timed out after ${ms} ms`)), ms); });
  return Promise.race([work, limit]).finally(() => clearTimeout(timer));
}

/** Read, compare, sign. Throws `IdentityRefreshUnavailable` or `IdentityRefreshRefused`. */
export async function refreshPublicationIdentity(args: RefreshArgs): Promise<RefreshOutcome> {
  const { adapter, account, approved, platform } = args;
  const ms = args.timeoutMs ?? IDENTITY_REFRESH_TIMEOUT_MS;
  let observation: LiveIdentityObservation;
  let providerReads = 0;
  try {
    if (args.usingUnified) {
      let readback = args.prefetched;
      if (!readback) {
        if (!('fetchPublicationReadback' in adapter) || typeof adapter.fetchPublicationReadback !== 'function') {
          throw new Error(`the ${platform} unified adapter has no provider readback`);
        }
        providerReads = 1;
        readback = await withTimeout(adapter.fetchPublicationReadback(account, approved.workspaceId), ms, 'provider identity read') as UnifiedReadback;
      }
      observation = {
        accountId: args.accountRow.id, platform: readback.platform, handle: readback.handle,
        providerAccountId: readback.providerAccountId, platformUserId: readback.providerAccountId,
        provider: 'blotato', workspaceId: readback.providerUserId,
      };
    } else {
      const read = typeof adapter.readLiveIdentity === 'function'
        ? adapter.readLiveIdentity.bind(adapter)
        : async (a: PublishAccount) => { const i = await adapter.fetchIdentity(a); return { platformUserId: i.platformUserId, handle: i.handle }; };
      providerReads = 1;
      const live = await withTimeout(read(account), ms, 'provider identity read');
      observation = {
        accountId: args.accountRow.id, platform, handle: live.handle,
        providerAccountId: live.platformUserId, platformUserId: live.platformUserId, provider: `direct:${platform}`,
      };
    }
  } catch (error) {
    // The unified adapter reports a different provider user as a thrown permanent error. That is a
    // finding about WHO the account is, not a failure to read it, so it is a refusal and not a retry.
    if (args.usingUnified && error instanceof Error && error.name === 'PublishError' && (error as { kind?: string }).kind === 'permanent' && /Provider user scope differs/.test(error.message)) {
      throw new IdentityRefreshRefused(['workspaceId']);
    }
    throw new IdentityRefreshUnavailable(platform, error);
  }
  const observationSha256 = observationDigest(observation);
  // Throws IdentityRefreshRefused, naming every field that differs, when anything does.
  const readback = freshReadbackFromObservation(approved, observation, observationSha256, args.key, (args.now ?? Date.now)());
  return { readback, observation, observationSha256, providerReads };
}
