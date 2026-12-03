import 'server-only';
import { createOwnerPublicationApproval, publicationDigest, type PublicationSnapshot } from '@halyard/core/publicationApproval';
import { requireOperator } from './auth';
import { one, query } from './db';
import { preparePublicationPreview } from './publicationPreview';

/** Existing approval action's server-side seal writer; no scheduler or provider mutation. */
export async function recordExactPublicationApproval(id: string, formData: FormData, opts: { dueNow?: boolean } = {}): Promise<PublicationSnapshot> {
  const operator = await requireOperator();
  const ownerEmail = operator.email;
  if (!ownerEmail || operator.isDevBypass) throw new Error('An authenticated owner identity is required for exact publication approval.');
  if(formData.get('confirmExactPublication')!=='yes'||!String(formData.get('publicationSnapshotSha256')??''))throw new Error('Prepare the exact publication snapshot and explicitly confirm its displayed digest first.');
  // Rehash the actual media and recheck current source/account evidence before
  // accepting the digest the human actually saw. A changed snapshot is rejected.
  await preparePublicationPreview(id);
  const row = await one<{ snapshot: PublicationSnapshot | null; readback: unknown; product_id: string; platform: string; account_id: string; scheduled_at: string | Date | null; body: string }>(
    `select ci.generation_meta->'publication_review_request' as snapshot,
            sa.rate_limit_config->'publication_identity' as readback,
            ci.product_id, ci.platform, ci.account_id, ci.scheduled_at, ci.body
       from content_items ci join social_accounts sa on sa.id = ci.account_id
      where ci.id = $1`,
    [id],
  );
  if (!row?.snapshot || row.snapshot.contentItemId !== id ||
      formData.get('confirmExactPublication') !== 'yes' ||
      formData.get('publicationSnapshotSha256') !== publicationDigest(row.snapshot)) {
    throw new Error('Exact owner publication approval is blocked: prepare and display verified media/target/time/disclosures, then explicitly confirm that snapshot.');
  }
  const reviewedItem = row.snapshot.payload.item as Record<string, unknown> | undefined;
  if (row.snapshot.brand !== row.product_id || row.snapshot.platform !== row.platform || row.snapshot.identity.accountId !== row.account_id ||
      row.snapshot.scheduledAt !== (row.scheduled_at ? new Date(row.scheduled_at).toISOString() : '') || reviewedItem?.body !== row.body) {
    throw new Error('The publication changed after review; prepare a fresh exact snapshot.');
  }
  if (opts.dueNow && Date.parse(row.snapshot.scheduledAt) > Date.now()) {
    throw new Error('Posting now changes the reviewed time. Prepare and explicitly confirm an immediate-publication snapshot first.');
  }
  const approval = createOwnerPublicationApproval(row.snapshot, ownerEmail, row.readback, process.env.HALYARD_PUBLICATION_APPROVAL_KEY);
  await query(
    `insert into audit_log (actor, action, entity_type, entity_id, detail)
     values ('human', 'publication_owner_approved', 'content_item', $1, $2)`,
    [id, { approval }],
  );
  return row.snapshot;
}
