/**
 * The operator's command line for a publication after the worker claimed it. Calls no model and
 * sends no post. Every subcommand is a DRY RUN unless it is given its explicit execute flag, and
 * every one needs a trusted operator authority: a named `--by <email>` AND the server's
 * HALYARD_PUBLICATION_APPROVAL_KEY in the environment (`cliOperatorAuthority`). A missing key, an
 * empty actor or a placeholder (`admin`, `system`, `human`) is refused before the database is touched.
 *
 *   reconcile <publicationId> --by <email> --decision published|not_published|still_unknown|deleted
 *       [--permalink <https url>] [--post-id <id>] [--note "<what you checked>"]
 *       [--published-at <iso>] [--account-confirmed]
 *       [--verify-provider --submission-id <id>]   (optional provider READ; needs publishing ON)
 *       [--apply]                                  (without it, nothing is written)
 *   authorize-delete <publicationId> --by <email> [--ttl-minutes <1-15>]
 *       Prints a signed, single-use, short-lived owner authorization naming the exact account and post.
 *   delete <publicationId> --by <email> --authorization <json | @file> --confirm <post id or handle> [--execute]
 *       X only. Needs the authorization above and the retyped post id or handle. Does NOT need
 *       publishing ON. A timeout or 5xx is recorded delete_unknown and never retried.
 *   delete <publicationId> --by <email> --native [--note "..."] [--execute]
 *       Records a delete the owner made in the platform's own app (no provider call).
 *   replace <publicationId> --by <email> --replacement <contentItemId> [--note "..."] [--apply]
 *       Records which unknown or not_published placement an approved replacement item replaces.
 *
 * Uses DATABASE_URL. The claim row is never deleted or released and nothing is re-published.
 */
import { readFileSync } from 'node:fs';
import type pg from 'pg';
import { getAdapter, openToken, type PlatformId, type PublishAccount } from '@halyard/core';
import { cliOperatorAuthority, OperatorAuthorityRefused } from '@halyard/core/operatorAuthority';
import {
  DELETE_RECONCILE_DECISIONS, PublicationControlRefused, RECONCILE_DECISIONS, deletePublishedPost, linkReplacement,
  reconcilePublication, recordNativeDeletion, type ReconcileEvidence, type ReconcileInput,
} from '@halyard/core/publicationControl';
import { createOwnerDeletionAuthorization, MAX_DELETION_AUTH_TTL_MS } from '@halyard/core/publicationDeletionAuth';
import { readbackSubmission } from '../apps/worker/src/publicationReadback.js';

export const COMMANDS = ['reconcile', 'authorize-delete', 'delete', 'replace'] as const;

export interface CliIo { log(message: string): void }

/** Run one command. Throws `PublicationControlRefused` / `OperatorAuthorityRefused` for a named refusal. */
export async function runPublicationControl(argv: string[], env: NodeJS.ProcessEnv, pool: pg.Pool, io: CliIo = { log: console.log }): Promise<void> {
  const [command, publicationId, ...rest] = argv;
  const flag = (name: string): string | undefined => {
    const joined = rest.find((a) => a.startsWith(`${name}=`));
    if (joined) return joined.slice(name.length + 1) || undefined;
    const i = rest.indexOf(name);
    const next = i >= 0 ? rest[i + 1] : undefined;
    return next && !next.startsWith('--') ? next : undefined;
  };
  const has = (name: string): boolean => rest.includes(name);

  if (!(COMMANDS as readonly string[]).includes(command ?? '') || !publicationId) throw new Error(`usage: publication-control <${COMMANDS.join('|')}> <publicationId> --by <email> ... (see the file header)`);
  // Before anything else: who is asking, and can the server tie it to its own secret.
  const authority = cliOperatorAuthority({ actor: flag('--by'), approvalKey: env.HALYARD_PUBLICATION_APPROVAL_KEY });
  const approvalKey = env.HALYARD_PUBLICATION_APPROVAL_KEY;

  if (command === 'reconcile') {
    const decision = flag('--decision') as ReconcileInput['decision'] | undefined;
    const valid = [...RECONCILE_DECISIONS, ...DELETE_RECONCILE_DECISIONS];
    if (!decision || !valid.includes(decision as never)) throw new Error(`--decision must be one of ${[...new Set(valid)].join(', ')}`);
    const evidence: ReconcileEvidence = {
      permalink: flag('--permalink'), platformPostId: flag('--post-id'), note: flag('--note'), publishedAt: flag('--published-at'),
      accountConfirmed: has('--account-confirmed') ? true : undefined,
    };
    if (has('--verify-provider') || flag('--submission-id')) {
      const readback = await readbackSubmission(pool, { publicationId, submissionId: flag('--submission-id') ?? '', confirm: has('--verify-provider') });
      io.log(readback.ran ? `provider readback: ${JSON.stringify(readback.status)}` : readback.plan);
      if (readback.ran) evidence.providerReadback = readback.status;
    }
    if (!has('--apply')) {
      io.log(`dry run: would record "${decision}" for ${publicationId} by ${authority.actor}. Evidence: ${JSON.stringify(evidence)}. Re-run with --apply.`);
      return;
    }
    const result = await reconcilePublication(pool, { publicationId, decision, authority, evidence });
    io.log(`recorded ${result.decision}: ${JSON.stringify(result.previous)} -> ${JSON.stringify(result.next)}; metrics ${JSON.stringify(result.metrics)}`);
    return;
  }

  if (command === 'replace') {
    const replacementContentItemId = flag('--replacement');
    if (!replacementContentItemId) throw new Error('--replacement <contentItemId> is required.');
    if (!has('--apply')) { io.log(`dry run: would record that ${replacementContentItemId} replaces ${publicationId} by ${authority.actor}. Re-run with --apply.`); return; }
    const r = await linkReplacement(pool, { publicationId, replacementContentItemId, authority, note: flag('--note') });
    io.log(`recorded: ${r.replacementContentItemId} replaces the placement ${r.publicationId} (item ${r.originalContentItemId})`);
    return;
  }

  if (command === 'authorize-delete') {
    const { rows } = await pool.query<{ id: string; account_id: string; platform: string; platform_post_id: string | null }>(
      'select id, account_id, platform, platform_post_id from publications where id = $1', [publicationId]);
    const row = rows[0];
    if (!row) throw new PublicationControlRefused('publication_not_found', `No publication ${publicationId}.`);
    if (!row.platform_post_id) throw new PublicationControlRefused('not_a_published_post', 'This publication has no platform post id, so there is nothing to authorize deleting.');
    const ttl = Number(flag('--ttl-minutes') ?? 10) * 60_000;
    if (!Number.isFinite(ttl) || ttl <= 0 || ttl > MAX_DELETION_AUTH_TTL_MS) throw new Error('--ttl-minutes must be between 1 and 15.');
    const authorization = createOwnerDeletionAuthorization({ publicationId: row.id, accountId: row.account_id, platform: row.platform, platformPostId: row.platform_post_id }, authority.actor, approvalKey, Date.now(), ttl);
    io.log(JSON.stringify(authorization));
    return;
  }

  // delete
  if (has('--native')) {
    if (!has('--execute')) { io.log(`dry run: would record a native deletion of ${publicationId} by ${authority.actor}. Re-run with --execute.`); return; }
    const r = await recordNativeDeletion(pool, { publicationId, authority, note: flag('--note') });
    io.log(`recorded native deletion: ${JSON.stringify(r.next)}`);
    return;
  }
  const rawAuthorization = flag('--authorization');
  const authorization = rawAuthorization ? JSON.parse(rawAuthorization.startsWith('@') ? readFileSync(rawAuthorization.slice(1), 'utf8') : rawAuthorization) : undefined;
  const confirmation = flag('--confirm') ?? '';
  if (!has('--execute')) { io.log(`dry run: would send one delete request for ${publicationId} (needs --authorization and --confirm; X only; publishing need not be on). Re-run with --execute.`); return; }
  const r = await deletePublishedPost(pool, {
    approvalKey,
    adapterFor: (row) => getAdapter(row.platform as PlatformId),
    accountFor: async (row) => {
      const { rows } = await pool.query<{ id: string; handle: string; platform_user_id: string | null; access_token_enc: Buffer | null }>(
        'select id, handle, platform_user_id, access_token_enc from social_accounts where id = $1', [row.accountId]);
      if (!rows[0]?.access_token_enc) throw new PublicationControlRefused('delete_failed', 'The account has no stored credential.');
      const account: PublishAccount = { id: rows[0].id, platform: row.platform as PlatformId, handle: rows[0].handle, platformUserId: rows[0].platform_user_id, capabilityState: 'live', tokens: { accessToken: openToken(rows[0].access_token_enc) } };
      return account;
    },
  }, { publicationId, authority, authorization, confirmation });
  io.log(`deleted via ${r.via}: ${JSON.stringify(r.next)}`);
}

export const describeRefusal = (error: unknown): string | null =>
  error instanceof PublicationControlRefused || error instanceof OperatorAuthorityRefused ? `refused [${error.code}]: ${error.message}` : null;
