/**
 * Operator control over a publication AFTER the worker has claimed it.
 *
 * Two jobs, both server-only and both bookkeeping around the one unique claim row
 * (`publications_item_account_uniq`, one row per content item and account):
 *
 *  1. `reconcilePublication`: an ambiguous final submit leaves `needs_reconciliation = true`
 *     and an audit row `publish_outcome_unknown`. A person looks at the platform and records
 *     exactly one of `published`, `not_published` or `still_unknown`.
 *  2. `deletePublishedPost`: remove a post, only on a platform whose adapter declares delete
 *     support, only with publishing on. `recordNativeDeletion` records a delete the owner
 *     made in the platform's own app (no provider call).
 *
 * What this module never does, on purpose:
 *  - release, delete or rewrite the claim row's identity. The row is the permanent record.
 *  - enqueue a job. `not_published` does NOT re-publish. The old claim stays, so the SAME
 *    item and account can never post again; a retry is a NEW content item with its own fresh
 *    exact-snapshot approval and its own explicit approval click (docs/FIRST_PUBLICATION_CANARY).
 *  - call a provider except `deletePublishedPost`, and only through an injected adapter.
 *
 * Every decision writes one `audit_log` row: who, the previous state, the new state, the evidence.
 */
import { assertPublishingOn } from './accounts/switches.js';
import type { PlatformAdapter, PublishAccount } from './adapters/types.js';

export type ReconcileDecision = 'published' | 'not_published' | 'still_unknown';
export const RECONCILE_DECISIONS: readonly ReconcileDecision[] = ['published', 'not_published', 'still_unknown'];

export type PublicationControlCode =
  | 'actor_required'
  | 'unknown_decision'
  | 'publication_not_found'
  | 'not_awaiting_reconciliation'
  | 'evidence_required'
  | 'evidence_invalid'
  | 'post_id_in_use'
  | 'publishing_disabled'
  | 'delete_unsupported'
  | 'not_a_published_post'
  | 'already_deleted'
  | 'delete_failed'
  | 'delete_not_confirmed';

/** A named refusal. `code` is the stable contract; the message is for a person. */
export class PublicationControlRefused extends Error {
  constructor(readonly code: PublicationControlCode, message: string) {
    super(message);
    this.name = 'PublicationControlRefused';
  }
}

/** The smallest slice of a pg Pool client these functions need. */
export interface ControlClient {
  query(sql: string, params?: unknown[]): Promise<{ rows: any[] }>; // eslint-disable-line @typescript-eslint/no-explicit-any
  release?(): void;
}
/** A pg.Pool satisfies this. */
export interface ControlDb {
  connect(): Promise<ControlClient>;
}

export interface ReconcileEvidence {
  /** The public URL the operator opened on the platform. */
  permalink?: string;
  /** The platform's own post id (not a provider submission id). */
  platformPostId?: string;
  /** What was checked and what was seen. Required for `not_published` and `still_unknown`. */
  note?: string;
  /** When the post went live, if the operator can see it. Defaults to the time of this record. */
  publishedAt?: string;
  /** Optional provider readback result the operator obtained with the script's verify step. */
  providerReadback?: unknown;
}

export interface ReconcileInput {
  publicationId: string;
  decision: ReconcileDecision;
  /** The authenticated operator (an email). Never a default. */
  actor: string;
  evidence: ReconcileEvidence;
  now?: Date;
}

export interface ReconcileResult {
  decision: ReconcileDecision;
  publicationId: string;
  contentItemId: string;
  previous: PublicationState;
  next: PublicationState;
}

export interface PublicationState {
  needsReconciliation: boolean;
  outcome: string | null;
  platformPostId: string | null;
  publishedAt: string | null;
  itemStatus: string;
}

interface Row {
  id: string;
  content_item_id: string;
  account_id: string;
  platform: string;
  platform_post_id: string | null;
  permalink: string | null;
  publish_mode: string;
  published_at: Date | string | null;
  needs_reconciliation: boolean;
  raw_response: Record<string, unknown> | null;
  item_status: string;
}

const LOAD = `select p.id, p.content_item_id, p.account_id, p.platform, p.platform_post_id, p.permalink, p.publish_mode,
                     p.published_at, p.needs_reconciliation, p.raw_response, ci.status as item_status
                from publications p join content_items ci on ci.id = p.content_item_id
               where p.id = $1`;

const iso = (v: Date | string | null): string | null => (v === null ? null : new Date(v).toISOString());
const stateOf = (r: Row): PublicationState => ({
  needsReconciliation: r.needs_reconciliation,
  outcome: typeof r.raw_response?.outcome === 'string' ? r.raw_response.outcome : null,
  platformPostId: r.platform_post_id,
  publishedAt: iso(r.published_at),
  itemStatus: r.item_status,
});

function requireActor(actor: unknown): string {
  if (typeof actor !== 'string' || !actor.trim()) throw new PublicationControlRefused('actor_required', 'A named operator is required; an anonymous or default actor cannot record this.');
  return actor.trim();
}

const NOTE_MIN = 10;
function cleanEvidence(decision: ReconcileDecision, e: ReconcileEvidence): ReconcileEvidence {
  const out: ReconcileEvidence = {};
  const note = e.note?.trim();
  if (note) out.note = note.slice(0, 2000);
  if (e.providerReadback !== undefined) out.providerReadback = e.providerReadback;
  if (decision === 'published') {
    const link = e.permalink?.trim();
    const id = e.platformPostId?.trim();
    if (!link && !id) throw new PublicationControlRefused('evidence_required', 'Recording "published" needs the permalink or the platform post id you verified on the platform.');
    if (link) {
      let url: URL | null = null;
      try { url = new URL(link); } catch { /* handled below */ }
      if (!url || url.protocol !== 'https:' || link.length > 2000) throw new PublicationControlRefused('evidence_invalid', `"${link.slice(0, 80)}" is not an https link to the post.`);
      out.permalink = link;
    }
    if (id) {
      if (!/^[A-Za-z0-9_:.\-]{1,200}$/.test(id)) throw new PublicationControlRefused('evidence_invalid', 'The platform post id has characters a post id never has.');
      out.platformPostId = id;
    }
    if (e.publishedAt) {
      if (!Number.isFinite(Date.parse(e.publishedAt))) throw new PublicationControlRefused('evidence_invalid', 'publishedAt is not a date.');
      out.publishedAt = new Date(e.publishedAt).toISOString();
    }
  } else if (!note || note.length < NOTE_MIN) {
    throw new PublicationControlRefused('evidence_required', `Recording "${decision}" needs a note of at least ${NOTE_MIN} characters saying what you checked on the platform and what you saw.`);
  }
  return out;
}

async function inTransaction<T>(db: ControlDb, fn: (c: ControlClient) => Promise<T>): Promise<T> {
  const client = await db.connect();
  try {
    await client.query('begin');
    const result = await fn(client);
    await client.query('commit');
    return result;
  } catch (error) {
    await client.query('rollback').catch(() => undefined);
    throw error;
  } finally {
    client.release?.();
  }
}

async function auditRow(c: ControlClient, action: string, contentItemId: string, detail: Record<string, unknown>): Promise<void> {
  await c.query(
    `insert into audit_log (actor, action, entity_type, entity_id, detail) values ('human', $1, 'content_item', $2, $3)`,
    [action, contentItemId, detail],
  );
}

/**
 * Record the operator's verified answer about an unknown outcome.
 *
 * Preconditions: the publication exists and `needs_reconciliation` is true. The row is locked
 * (`for update`) so two operators cannot both settle it. The claim row is only updated, never
 * deleted or re-created, and nothing is enqueued.
 */
export async function reconcilePublication(db: ControlDb, input: ReconcileInput): Promise<ReconcileResult> {
  const actor = requireActor(input.actor);
  if (!RECONCILE_DECISIONS.includes(input.decision)) throw new PublicationControlRefused('unknown_decision', `"${String(input.decision)}" is not published, not_published or still_unknown.`);
  const evidence = cleanEvidence(input.decision, input.evidence ?? {});
  const at = (input.now ?? new Date()).toISOString();

  return inTransaction(db, async (c) => {
    const found = (await c.query(`${LOAD} for update of p`, [input.publicationId])).rows[0] as Row | undefined;
    if (!found) throw new PublicationControlRefused('publication_not_found', `No publication ${input.publicationId}.`);
    if (!found.needs_reconciliation) throw new PublicationControlRefused('not_awaiting_reconciliation', `Publication ${found.id} is not flagged needs_reconciliation (outcome ${stateOf(found).outcome ?? 'none'}); there is nothing to settle.`);
    const previous = stateOf(found);

    const note = { decision: input.decision, by: actor, at, evidence };
    if (input.decision === 'published') {
      const publishedAt = evidence.publishedAt ?? at;
      try {
        await c.query(
          `update publications
              set platform_post_id = coalesce($2, platform_post_id), permalink = coalesce($3, permalink),
                  published_at = coalesce(published_at, $4::timestamptz), needs_reconciliation = false,
                  raw_response = coalesce(raw_response, '{}'::jsonb) || $5::jsonb
            where id = $1`,
          [found.id, evidence.platformPostId ?? null, evidence.permalink ?? null, publishedAt,
            JSON.stringify({ outcome: 'published', reconciliation: note })],
        );
      } catch (error) {
        if ((error as { code?: string }).code === '23505') throw new PublicationControlRefused('post_id_in_use', 'That platform post id is already recorded on another publication for this account.');
        throw error;
      }
      await c.query(`update content_items set status = 'published', published_at = coalesce(published_at, $2::timestamptz) where id = $1`, [found.content_item_id, publishedAt]);
    } else if (input.decision === 'not_published') {
      await c.query(
        `update publications set needs_reconciliation = false, raw_response = coalesce(raw_response, '{}'::jsonb) || $2::jsonb where id = $1`,
        [found.id, JSON.stringify({ outcome: 'not_published', reconciliation: note })],
      );
      // 'failed' is the one existing state that is neither live nor queued. Nothing is enqueued.
      await c.query(`update content_items set status = 'failed' where id = $1 and status = 'publishing'`, [found.content_item_id]);
    } else {
      await c.query(
        `update publications set raw_response = coalesce(raw_response, '{}'::jsonb) || $2::jsonb where id = $1`,
        [found.id, JSON.stringify({ reconciliation: note })],
      );
    }

    const after = (await c.query(LOAD, [found.id])).rows[0] as Row;
    const next = stateOf(after);
    await auditRow(c, 'publication_reconciled', found.content_item_id, {
      publicationId: found.id, decision: input.decision, by: actor, previous, next, evidence,
      claimKept: true, enqueued: false,
    });
    return { decision: input.decision, publicationId: found.id, contentItemId: found.content_item_id, previous, next };
  });
}

// ── B. deletion ─────────────────────────────────────────────────────────────

export interface DeleteDeps {
  /** The adapter for this publication's account. Resolving it must not read a credential. */
  adapterFor(row: { platform: string; accountId: string }): PlatformAdapter;
  /** Loads the account and its credential. Called only AFTER support is proven. */
  accountFor(row: { platform: string; accountId: string }): Promise<PublishAccount>;
}

export interface DeleteInput {
  publicationId: string;
  actor: string;
  now?: Date;
}

export interface DeleteResult {
  publicationId: string;
  contentItemId: string;
  via: 'provider_api' | 'owner_native';
  previous: PublicationState;
  next: PublicationState;
}

export const adapterSupportsDelete = (adapter: PlatformAdapter): boolean => typeof adapter.deletePost === 'function';

async function loadForDelete(c: ControlClient, publicationId: string): Promise<Row> {
  const row = (await c.query(LOAD, [publicationId])).rows[0] as Row | undefined;
  if (!row) throw new PublicationControlRefused('publication_not_found', `No publication ${publicationId}.`);
  if (stateOf(row).outcome === 'deleted') throw new PublicationControlRefused('already_deleted', `Publication ${row.id} is already recorded as deleted.`);
  if (row.publish_mode !== 'direct' || !row.platform_post_id || row.published_at === null) {
    throw new PublicationControlRefused('not_a_published_post', 'Only a post recorded as published, with its platform post id, can be deleted. Settle an unknown outcome with reconcilePublication first.');
  }
  return row;
}

async function markDeleted(db: ControlDb, publicationId: string, via: DeleteResult['via'], actor: string, at: string, response: unknown): Promise<DeleteResult> {
  return inTransaction(db, async (c) => {
    const found = (await c.query(`${LOAD} for update of p`, [publicationId])).rows[0] as Row | undefined;
    if (!found) throw new PublicationControlRefused('publication_not_found', `No publication ${publicationId}.`);
    if (stateOf(found).outcome === 'deleted') throw new PublicationControlRefused('already_deleted', `Publication ${found.id} is already recorded as deleted.`);
    const previous = stateOf(found);
    // The row, its platform post id and its history stay. Deletion is a marker, not a removal.
    await c.query(
      `update publications set raw_response = coalesce(raw_response, '{}'::jsonb) || $2::jsonb where id = $1`,
      [found.id, JSON.stringify({ outcome: 'deleted', deletion: { by: actor, at, via, response: response ?? null } })],
    );
    const next = stateOf((await c.query(LOAD, [found.id])).rows[0] as Row);
    await auditRow(c, 'publication_deleted', found.content_item_id, { publicationId: found.id, by: actor, via, previous, next, claimKept: true });
    return { publicationId: found.id, contentItemId: found.content_item_id, via, previous, next };
  });
}

/**
 * Delete one published post through its adapter. Refused, with a named code and before a
 * credential is read, unless: an operator is named, publishing is ON, the post is recorded as
 * published, and the adapter declares `deletePost`. The `publications` row is KEPT.
 */
export async function deletePublishedPost(db: ControlDb, deps: DeleteDeps, input: DeleteInput): Promise<DeleteResult> {
  const actor = requireActor(input.actor);
  const at = (input.now ?? new Date()).toISOString();
  const client = await db.connect();
  let row: Row;
  try {
    try {
      await assertPublishingOn(client as unknown as { query(sql: string): Promise<{ rows: unknown[] }> });
    } catch (error) {
      throw new PublicationControlRefused('publishing_disabled', (error as Error).message);
    }
    row = await loadForDelete(client, input.publicationId);
  } finally {
    client.release?.();
  }

  const adapter = deps.adapterFor({ platform: row.platform, accountId: row.account_id });
  if (!adapterSupportsDelete(adapter)) {
    throw new PublicationControlRefused('delete_unsupported', `The ${row.platform} adapter does not declare delete support; nothing was sent. Delete it in the platform's own app, then record that with recordNativeDeletion.`);
  }
  const account = await deps.accountFor({ platform: row.platform, accountId: row.account_id });
  let response: { deleted: boolean; raw?: unknown };
  try {
    response = await adapter.deletePost!({ platformPostId: row.platform_post_id!, permalink: row.permalink }, account);
  } catch (error) {
    const message = (error as Error).message.slice(0, 500);
    await inTransaction(db, (c) => auditRow(c, 'publication_delete_failed', row.content_item_id, { publicationId: row.id, by: actor, reason: message, state: 'unchanged' }));
    throw new PublicationControlRefused('delete_failed', `The provider call failed (${message}). The post may or may not be gone; check the platform. Nothing was marked deleted.`);
  }
  if (response.deleted !== true) {
    await inTransaction(db, (c) => auditRow(c, 'publication_delete_failed', row.content_item_id, { publicationId: row.id, by: actor, reason: 'provider did not confirm deletion', state: 'unchanged' }));
    throw new PublicationControlRefused('delete_not_confirmed', 'The provider did not confirm the deletion. Nothing was marked deleted.');
  }
  return markDeleted(db, row.id, 'provider_api', actor, at, response.raw);
}

/**
 * Record that the owner deleted the post in the platform's own app. No provider call and no
 * switch: it only makes Halyard's record say what already happened. Same marker, same audit row.
 */
export async function recordNativeDeletion(db: ControlDb, input: DeleteInput): Promise<DeleteResult> {
  const actor = requireActor(input.actor);
  const client = await db.connect();
  try { await loadForDelete(client, input.publicationId); } finally { client.release?.(); }
  return markDeleted(db, input.publicationId, 'owner_native', actor, (input.now ?? new Date()).toISOString(), null);
}
