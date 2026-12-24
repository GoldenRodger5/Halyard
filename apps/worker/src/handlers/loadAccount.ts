import { openToken, type PlatformId, type PublishAccount } from '@halyard/core';
import type { HandlerContext } from '../poller.js';

/**
 * Load an account for a job that is about to use its credential.
 *
 * Returns **null** when no credential is stored, and that is the whole point.
 * This used to hand back `accessToken: ''` — an empty string is a value, so the
 * request was built, sent, and refused by the platform with an empty bearer.
 * Every caller then spent a real API call, and its retries, to learn something
 * the row it had just read already said.
 *
 * It is reachable in ordinary ways: a seeded account marked `live` that never
 * had a token, and any account whose credential an operator erased with
 * Disconnect while collection jobs were still queued against its publications.
 * `capability_state` cannot answer this — `live` has never meant "connected".
 */
export async function loadAccount(
  ctx: HandlerContext,
  accountId: string,
): Promise<PublishAccount | null> {
  const { rows } = await ctx.pool.query<{
    id: string;
    platform: PlatformId;
    handle: string;
    platform_user_id: string | null;
    capability_state: PublishAccount['capabilityState'];
    access_token_enc: Buffer | null;
    refresh_token_enc: Buffer | null;
    scopes: string[];
  }>('select * from social_accounts where id = $1', [accountId]);

  const row = rows[0];
  if (!row) throw new Error(`account ${accountId} not found`);
  if (!row.access_token_enc) return null;

  return {
    id: row.id,
    platform: row.platform,
    handle: row.handle,
    platformUserId: row.platform_user_id,
    capabilityState: row.capability_state,
    tokens: {
      accessToken: openToken(row.access_token_enc),
      refreshToken: row.refresh_token_enc ? openToken(row.refresh_token_enc) : null,
      scopes: row.scopes,
    },
  };
}
