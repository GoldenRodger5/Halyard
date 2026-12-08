/**
 * Operator control over a publication after the worker claimed it. Calls no model and sends no
 * post. Two subcommands, both dry-run by default:
 *
 *   pnpm tsx scripts/publication-control.ts reconcile <publicationId> --by <email> \
 *       --decision published|not_published|still_unknown \
 *       [--permalink <https url>] [--post-id <id>] [--note "<what you checked>"] [--published-at <iso>] \
 *       [--verify-provider --submission-id <id>]   (optional provider READ; needs publishing ON)
 *       [--apply]                                  (without it, nothing is written)
 *
 *   pnpm tsx scripts/publication-control.ts delete <publicationId> --by <email> [--native] [--execute]
 *       Provider delete only for an adapter that declares it (none does today: refused
 *       `delete_unsupported`), and only with publishing ON. --native records a delete the owner
 *       made in the platform's own app (no provider call).
 *
 * Uses DATABASE_URL. The claim row is never deleted or released and nothing is enqueued.
 */
import pg from 'pg';
import { getAdapter, openToken, type PlatformId, type PublishAccount } from '@halyard/core';
import {
  PublicationControlRefused, RECONCILE_DECISIONS, deletePublishedPost, reconcilePublication, recordNativeDeletion,
  type ReconcileDecision, type ReconcileEvidence,
} from '@halyard/core/publicationControl';
import { readbackSubmission } from '../apps/worker/src/publicationReadback.js';

const [command, publicationId, ...rest] = process.argv.slice(2);
const flag = (name: string): string | undefined => {
  const joined = rest.find((a) => a.startsWith(`${name}=`));
  if (joined) return joined.slice(name.length + 1) || undefined;
  const i = rest.indexOf(name);
  const next = i >= 0 ? rest[i + 1] : undefined;
  return next && !next.startsWith('--') ? next : undefined;
};
const has = (name: string): boolean => rest.includes(name);

async function main(): Promise<void> {
  if (!['reconcile', 'delete'].includes(command ?? '') || !publicationId) throw new Error('usage: publication-control <reconcile|delete> <publicationId> --by <email> ... (see the file header)');
  const by = flag('--by');
  if (!by) throw new Error('--by <operator email> is required: every decision is recorded against a named person.');
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
  try {
    if (command === 'reconcile') {
      const decision = flag('--decision') as ReconcileDecision | undefined;
      if (!decision || !RECONCILE_DECISIONS.includes(decision)) throw new Error(`--decision must be one of ${RECONCILE_DECISIONS.join(', ')}`);
      const evidence: ReconcileEvidence = { permalink: flag('--permalink'), platformPostId: flag('--post-id'), note: flag('--note'), publishedAt: flag('--published-at') };
      if (has('--verify-provider') || flag('--submission-id')) {
        const readback = await readbackSubmission(pool, { publicationId, submissionId: flag('--submission-id') ?? '', confirm: has('--verify-provider') });
        console.log(readback.ran ? `provider readback: ${JSON.stringify(readback.status)}` : readback.plan);
        if (readback.ran) evidence.providerReadback = readback.status;
      }
      if (!has('--apply')) {
        // Validate and show; write nothing. The refusal codes are the same ones --apply would raise.
        console.log(`dry run: would record "${decision}" for ${publicationId} by ${by}. Evidence: ${JSON.stringify(evidence)}. Re-run with --apply.`);
        return;
      }
      const result = await reconcilePublication(pool, { publicationId, decision, actor: by, evidence });
      console.log(`recorded ${result.decision}: ${JSON.stringify(result.previous)} -> ${JSON.stringify(result.next)}`);
      return;
    }
    if (has('--native')) {
      if (!has('--execute')) { console.log(`dry run: would record a native deletion of ${publicationId} by ${by}. Re-run with --execute.`); return; }
      const r = await recordNativeDeletion(pool, { publicationId, actor: by });
      console.log(`recorded native deletion: ${JSON.stringify(r.next)}`);
      return;
    }
    if (!has('--execute')) { console.log(`dry run: would ask the adapter to delete ${publicationId} (refused unless it declares delete and publishing is on). Re-run with --execute.`); return; }
    const r = await deletePublishedPost(pool, {
      adapterFor: (row) => getAdapter(row.platform as PlatformId),
      accountFor: async (row) => {
        const { rows } = await pool.query<{ id: string; handle: string; platform_user_id: string | null; access_token_enc: Buffer | null }>(
          'select id, handle, platform_user_id, access_token_enc from social_accounts where id = $1', [row.accountId]);
        if (!rows[0]?.access_token_enc) throw new PublicationControlRefused('delete_failed', 'The account has no stored credential.');
        const account: PublishAccount = { id: rows[0].id, platform: row.platform as PlatformId, handle: rows[0].handle, platformUserId: rows[0].platform_user_id, capabilityState: 'live', tokens: { accessToken: openToken(rows[0].access_token_enc) } };
        return account;
      },
    }, { publicationId, actor: by });
    console.log(`deleted via ${r.via}: ${JSON.stringify(r.next)}`);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof PublicationControlRefused ? `refused [${error.code}]: ${error.message}` : error);
  process.exit(1);
});
