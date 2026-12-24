/**
 * Optional provider readback for an unknown publication outcome.
 *
 * The operator who is settling an unknown outcome (`reconcilePublication`) may ask the provider
 * what became of a SUBMISSION ID they already hold. This is a provider READ, so it is held to the
 * same switch as a publish: it runs only when `settings.publishing_enabled` is on, and only when
 * the caller passes `confirm: true` (the script's explicit `--verify-provider` flag). Without the
 * flag it returns a plan and calls nothing. It never writes: the result is evidence the operator
 * attaches to the decision they record.
 *
 * Only an adapter that declares `fetchDeliveryStatus` can be read back. An unknown outcome has no
 * submission id of its own (the provider never answered), so the id must come from the operator.
 */
import { adapterForAccount, type DeliveryStatus, type PlatformAdapter, type PlatformId, type ProviderCapabilities, type PublishAccount } from '@halyard/core';
import { assertPublishingOn } from '@halyard/core/accounts';
import { PublicationControlRefused } from '@halyard/core/publicationControl';
import type pg from 'pg';

export interface ReadbackDeps {
  adapterFor?(row: { platform: PlatformId; provider_account_id: string | null }, capabilities: ProviderCapabilities): PlatformAdapter;
}

export type ReadbackOutcome =
  | { ran: false; plan: string }
  | { ran: true; status: Pick<DeliveryStatus, 'state' | 'publicUrl' | 'platformPostId' | 'errorMessage'> };

export async function readbackSubmission(
  pool: pg.Pool,
  input: { publicationId: string; submissionId: string; confirm: boolean },
  deps: ReadbackDeps = {},
): Promise<ReadbackOutcome> {
  const submissionId = input.submissionId.trim();
  if (!submissionId) throw new PublicationControlRefused('evidence_required', 'A provider submission id is required to read a delivery back.');
  const plan = `would read delivery status of submission ${submissionId} for publication ${input.publicationId} (one provider read)`;
  if (!input.confirm) return { ran: false, plan: `dry run: ${plan}. Re-run with --verify-provider (and publishing on) to do it.` };

  try {
    await assertPublishingOn(pool);
  } catch (error) {
    throw new PublicationControlRefused('publishing_disabled', (error as Error).message);
  }
  const { rows } = await pool.query<{ platform: PlatformId; account_id: string; handle: string; transport: 'direct' | 'unified'; provider_account_id: string | null }>(
    `select p.platform, p.account_id, sa.handle, sa.transport, sa.provider_account_id
       from publications p join social_accounts sa on sa.id = p.account_id where p.id = $1`,
    [input.publicationId],
  );
  const row = rows[0];
  if (!row) throw new PublicationControlRefused('publication_not_found', `No publication ${input.publicationId}.`);
  if (row.transport !== 'unified') throw new PublicationControlRefused('evidence_invalid', 'Only the unified (Blotato) transport has a delivery readback here; check the platform by hand.');
  const caps = (await pool.query<{ capabilities: ProviderCapabilities }>(`select capabilities from provider_capabilities where provider = 'blotato'`)).rows[0]?.capabilities;
  if (!caps) throw new PublicationControlRefused('evidence_invalid', 'No provider capability record exists; nothing to read back with.');
  const adapter = (deps.adapterFor ?? ((r, c) => adapterForAccount({ platform: r.platform, transport: 'unified', provider_account_id: r.provider_account_id }, c)))(row, caps);
  if (typeof adapter.fetchDeliveryStatus !== 'function') throw new PublicationControlRefused('evidence_invalid', `The ${row.platform} adapter has no delivery readback; check the platform by hand.`);
  const account: PublishAccount = {
    id: row.account_id, platform: row.platform, handle: row.handle, capabilityState: 'live',
    tokens: { accessToken: 'managed-by-unified-provider', scopes: [] }, meta: { providerAccountId: row.provider_account_id },
  };
  const status = await adapter.fetchDeliveryStatus(submissionId, account);
  return { ran: true, status: { state: status.state, publicUrl: status.publicUrl ?? null, platformPostId: status.platformPostId ?? null, errorMessage: status.errorMessage ?? null } };
}
