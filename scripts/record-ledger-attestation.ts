/**
 * Record the critique-ledger OWNER attestation for one content item.
 *
 *   pnpm tsx scripts/record-ledger-attestation.ts <contentItemId> <attestation.json>
 *
 * The attestation is what `pnpm mk critique attest` printed. It is validated here
 * against the item's CURRENT signed owner approval (same key, same snapshot) before
 * a single row is written, so a stale or mismatched file is refused rather than
 * stored. This writes one `audit_log` row and calls no provider. It does not
 * publish, schedule, or change any switch.
 */
import { readFileSync } from 'node:fs';
import pg from 'pg';
import { requireLedgerOwnerApproval, requireOwnerPublicationApproval } from '@halyard/core/publicationApproval';

const [contentItemId, file] = process.argv.slice(2);
if (!contentItemId || !file) throw new Error('usage: record-ledger-attestation <contentItemId> <attestation.json>');
const key = process.env.HALYARD_PUBLICATION_APPROVAL_KEY;
const attestation = JSON.parse(readFileSync(file, 'utf8')) as unknown;

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const { rows } = await client.query<{ detail: { approval?: unknown } }>(
    `select detail from audit_log where actor = 'human' and action = 'publication_owner_approved'
       and entity_type = 'content_item' and entity_id = $1 order by created_at desc, id desc limit 1`,
    [contentItemId],
  );
  const approval = requireOwnerPublicationApproval(rows[0]?.detail?.approval, contentItemId, key);
  requireLedgerOwnerApproval([attestation], approval.snapshot, key);
  await client.query(
    `insert into audit_log (actor, action, entity_type, entity_id, detail)
     values ('human', 'critique_ledger_owner_attested', 'content_item', $1, $2)`,
    [contentItemId, { attestation }],
  );
  console.log(`recorded owner ledger attestation for ${contentItemId}`);
} finally {
  await client.end();
}
