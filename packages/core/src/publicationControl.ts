import { validInstant } from './scoring/observations.js';
/**
 * Operator control over a publication AFTER the worker has claimed it.
 *
 * Server-only bookkeeping around the one unique claim row (`publications_item_account_uniq`, one
 * row per content item and account). Every entry point takes an `OperatorAuthority` (see
 * `operatorAuthority.ts`): a bare actor string, a default name or a development bypass is refused.
 *
 *  1. `reconcilePublication`: an ambiguous final submit leaves `outcome = 'unknown'` and
 *     `needs_reconciliation = true`; an ambiguous DELETE leaves `outcome = 'delete_unknown'` and the
 *     same flag. A person looks at the platform and records what they saw. A verified `published`
 *     also enters measurement, anchored to the VERIFIED publication time (never the time of the
 *     reconciliation); windows already over are recorded unavailable, never zero.
 *  2. `deletePublishedPost`: remove ONE post through an adapter that declares `deletePost` (X only).
 *     It needs a signed, single-use, short-lived owner deletion authorization naming the exact
 *     account and post, an operator who retypes the post id or handle, and it does NOT need
 *     `publishing_enabled`: a wrong post must be removable while publishing is off. One request may
 *     be in flight per publication (a claim row), and a timeout or 5xx is recorded `delete_unknown`
 *     and never retried automatically. There is no bulk or automatic deletion anywhere.
 *     `recordNativeDeletion` records a delete the owner made in the platform's own app.
 *  3. `linkReplacement`: an explicit operator action that records WHICH unknown or not_published
 *     placement a replacement content item replaces. Nothing creates a replacement automatically.
 *
 * What this module never does, on purpose:
 *  - release, delete or rewrite the claim row's identity. The row is the permanent record.
 *  - rewrite `raw_response` (only merge into it) or touch an existing `audit_log` row.
 *  - call a provider except `deletePublishedPost`, and only through an injected adapter.
 *
 * Typed columns (`outcome`, `submission_id`, `deleted_at`, `deleted_by`) are written alongside the
 * legacy `raw_response.outcome`. Readers tolerate null: a row written before the typed columns reads
 * its state from `raw_response`.
 */
import type { PlatformAdapter, PublishAccount } from './adapters/types.js';
import {
  authorityDetail, requireOperatorAuthority,
  type OperatorAuthority,
} from './operatorAuthority.js';
import {
  DeletionAuthorizationRefused, confirmationMatches, requireOwnerDeletionAuthorization,
  type OwnerDeletionAuthorization,
} from './publicationDeletionAuth.js';
import { PermalinkRefused, validatePermalink } from './publicationPermalink.js';
import { planMetricWindows } from './scoring/metricWindows.js';

export type ReconcileDecision = 'published' | 'not_published' | 'still_unknown';
/** The three decisions for an unknown PUBLISH outcome. */
export const RECONCILE_DECISIONS: readonly ReconcileDecision[] = ['published', 'not_published', 'still_unknown'];
/** For an unknown DELETE outcome: gone, still live (the delete did not happen), or still unknown. */
export type DeleteReconcileDecision = 'deleted' | 'published' | 'still_unknown';
export const DELETE_RECONCILE_DECISIONS: readonly DeleteReconcileDecision[] = ['deleted', 'published', 'still_unknown'];

export type PublicationOutcome = 'pending' | 'published' | 'unknown' | 'not_published' | 'deleted' | 'delete_unknown';
export const PUBLICATION_OUTCOMES: readonly PublicationOutcome[] = ['pending', 'published', 'unknown', 'not_published', 'deleted', 'delete_unknown'];

export type PublicationControlCode =
  | 'actor_required'
  | 'operator_authority_required'
  | 'unknown_decision'
  | 'decision_not_applicable'
  | 'publication_not_found'
  | 'not_awaiting_reconciliation'
  | 'evidence_required'
  | 'evidence_invalid'
  | 'post_id_in_use'
  | 'delete_unsupported'
  | 'publishing_disabled'
  | 'not_a_published_post'
  | 'already_deleted'
  | 'delete_failed'
  | 'delete_not_confirmed'
  | 'delete_unknown'
  | 'delete_in_flight'
  | 'authorization_required'
  | 'authorization_invalid'
  | 'authorization_expired'
  | 'authorization_mismatch'
  | 'authorization_already_used'
  | 'confirmation_required'
  | 'replacement_not_applicable'
  | 'replacement_invalid'
  | 'replacement_already_linked'
  | 'permalink_not_https'
  | 'permalink_platform_unsupported'
  | 'permalink_host_mismatch'
  | 'permalink_shape_unrecognized'
  | 'permalink_account_mismatch'
  | 'permalink_post_id_mismatch';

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
  /** The public URL the operator opened on the platform. Validated against the platform and account. */
  permalink?: string;
  /** The platform's own post id (not a provider submission id). Must equal the id in a permalink. */
  platformPostId?: string;
  /** What was checked and what was seen. Required for every decision but `published`. */
  note?: string;
  /** When the post went live, as the operator saw it on the platform. Required for it to enter metrics. */
  publishedAt?: string;
  /**
   * The operator confirms they saw the post under THIS account. Needed to enter metrics only where
   * the link itself does not name the account (a bare YouTube link, `instagram.com/p/<code>`).
   */
  accountConfirmed?: boolean;
  /** Optional provider readback result the operator obtained with the script's verify step. */
  providerReadback?: unknown;
}

export interface ReconcileInput {
  publicationId: string;
  decision: ReconcileDecision | DeleteReconcileDecision;
  authority: OperatorAuthority;
  evidence: ReconcileEvidence;
  now?: Date;
}

export interface MetricsEnrollment {
  enqueued: boolean;
  /** Windows scheduled, in hours. */
  scheduled: number[];
  /** Windows already over at reconcile time, recorded `window_passed_before_reconcile`. */
  unavailable: number[];
  /** Why nothing was scheduled, when `enqueued` is false. */
  reasons: string[];
}

export interface ReconcileResult {
  decision: ReconcileInput['decision'];
  publicationId: string;
  contentItemId: string;
  previous: PublicationState;
  next: PublicationState;
  metrics: MetricsEnrollment | null;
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
  created_at: Date | string;
  needs_reconciliation: boolean;
  raw_response: Record<string, unknown> | null;
  outcome: string | null;
  submission_id: string | null;
  deleted_at: Date | string | null;
  item_status: string;
  product_id: string;
  handle: string;
  platform_user_id: string | null;
  transport: string;
}

const LOAD = `select p.id, p.content_item_id, p.account_id, p.platform, p.platform_post_id, p.permalink, p.publish_mode,
                     p.published_at, p.created_at, p.needs_reconciliation, p.raw_response, p.outcome, p.submission_id, p.deleted_at,
                     ci.status as item_status, ci.product_id,
                     sa.handle, sa.platform_user_id, sa.transport
                from publications p
                join content_items ci on ci.id = p.content_item_id
                join social_accounts sa on sa.id = p.account_id
               where p.id = $1`;

const iso = (v: Date | string | null): string | null => (v === null ? null : new Date(v).toISOString());

/** The typed column when present, else what an older row recorded inside `raw_response`. */
export function outcomeOf(r: Pick<Row, 'outcome' | 'raw_response'>): string | null {
  if (r.outcome) return r.outcome;
  const legacy = r.raw_response?.outcome;
  return typeof legacy === 'string' ? legacy : null;
}
const stateOf = (r: Row): PublicationState => ({
  needsReconciliation: r.needs_reconciliation,
  outcome: outcomeOf(r),
  platformPostId: r.platform_post_id,
  publishedAt: iso(r.published_at),
  itemStatus: r.item_status,
});

function authorityOf(value: unknown): OperatorAuthority {
  try { return requireOperatorAuthority(value); } catch (error) {
    throw new PublicationControlRefused('operator_authority_required', (error as Error).message);
  }
}

const NOTE_MIN = 10;
/** Shape checks that need no database row. Permalink-versus-account checks happen once the row is locked. */
function cleanEvidence(decision: string, e: ReconcileEvidence): ReconcileEvidence {
  const out: ReconcileEvidence = {};
  const note = e.note?.trim();
  if (note) out.note = note.slice(0, 2000);
  if (e.providerReadback !== undefined) out.providerReadback = e.providerReadback;
  if (decision === 'published') {
    const link = e.permalink?.trim();
    const id = e.platformPostId?.trim();
    // Whether a link or id is REQUIRED depends on what is being settled (a publish needs one, a
    // delete that did not happen does not), which is known only once the row is locked. Shapes are checked here.
    if (link) {
      let url: URL | null = null;
      try { url = new URL(link); } catch { /* handled below */ }
      if (!url || url.protocol !== 'https:' || link.length > 2000) throw new PublicationControlRefused('evidence_invalid', `"${link.slice(0, 80)}" is not an https link to the post.`);
      out.permalink = link;
    }
    if (id) {
      if (!/^[A-Za-z0-9_:.-]{1,200}$/.test(id)) throw new PublicationControlRefused('evidence_invalid', 'The platform post id has characters a post id never has.');
      out.platformPostId = id;
    }
    if (e.publishedAt) {
      if (!Number.isFinite(Date.parse(e.publishedAt))) throw new PublicationControlRefused('evidence_invalid', 'publishedAt is not a date.');
      out.publishedAt = new Date(e.publishedAt).toISOString();
    }
    if (e.accountConfirmed === true) out.accountConfirmed = true;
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

async function withClient<T>(db: ControlDb, fn: (c: ControlClient) => Promise<T>): Promise<T> {
  const client = await db.connect();
  try { return await fn(client); } finally { client.release?.(); }
}

async function auditRow(c: ControlClient, action: string, contentItemId: string, detail: Record<string, unknown>): Promise<void> {
  await c.query(
    `insert into audit_log (actor, action, entity_type, entity_id, detail) values ('human', $1, 'content_item', $2, $3)`,
    [action, contentItemId, detail],
  );
}

/** Must equal JOB_POLICY.collect_metrics.maxAttempts in @halyard/db (core cannot import it; a worker test pins them equal). */
export const COLLECT_METRICS_MAX_ATTEMPTS = 3;

async function enrollMetrics(c: ControlClient, row: Row, verifiedPublishedAt: Date, now: Date): Promise<MetricsEnrollment> {
  const plan = planMetricWindows(row.id, verifiedPublishedAt, now);
  for (const w of plan.due) {
    // The same statement and the same dedupe key the worker's own enqueue uses; a duplicate is a no-op.
    await c.query(
      `insert into jobs (kind, payload, priority, run_after, dedupe_key, max_attempts)
       values ('collect_metrics', $1, 100, $2, $3, $4)
       on conflict do nothing`,
      [{ publicationId: row.id, windowHours: w.windowHours }, w.runAfter, w.dedupeKey, COLLECT_METRICS_MAX_ATTEMPTS],
    );
  }
  for (const windowHours of plan.passed) {
    await c.query(
      `insert into post_metric_unavailable (publication_id, window_hours, reason_code, detail, source)
       select $1, $2, 'window_passed_before_reconcile', $3, $4
        where not exists (select 1 from post_metrics where publication_id = $1 and window_hours = $2)
       on conflict (publication_id, window_hours) do nothing`,
      [row.id, windowHours,
        `The ${windowHours}h window ended ${verifiedPublishedAt.toISOString()} + ${windowHours}h, before the post was recorded as published; it cannot be measured at that age.`,
        row.transport === 'unified' ? 'unified' : 'direct'],
    );
  }
  return { enqueued: true, scheduled: plan.due.map((w) => w.windowHours), unavailable: plan.passed, reasons: [] };
}

function permalinkRefusal(error: unknown): never {
  if (error instanceof PermalinkRefused) throw new PublicationControlRefused(error.code, error.message);
  throw error;
}

/**
 * Record the operator's verified answer about an unknown outcome.
 *
 * Preconditions: the publication exists and `needs_reconciliation` is true. The row is locked
 * (`for update`) so two operators cannot both settle it. The claim row is only updated, never
 * deleted or re-created, and nothing is re-published. A verified `published` schedules the metrics
 * windows (see `enrollMetrics`); nothing else enqueues anything.
 */
export async function reconcilePublication(db: ControlDb, input: ReconcileInput): Promise<ReconcileResult> {
  const authority = authorityOf(input.authority);
  const decision = input.decision;
  if (![...RECONCILE_DECISIONS, ...DELETE_RECONCILE_DECISIONS].includes(decision as never)) {
    throw new PublicationControlRefused('unknown_decision', `"${String(decision)}" is not published, not_published, still_unknown or deleted.`);
  }
  const evidence = cleanEvidence(decision, input.evidence ?? {});
  const nowDate = input.now ?? new Date();
  const at = nowDate.toISOString();

  return inTransaction(db, async (c) => {
    const found = (await c.query(`${LOAD} for update of p`, [input.publicationId])).rows[0] as Row | undefined;
    if (!found) throw new PublicationControlRefused('publication_not_found', `No publication ${input.publicationId}.`);
    const currentOutcome = outcomeOf(found);
    if (!found.needs_reconciliation) throw new PublicationControlRefused('not_awaiting_reconciliation', `Publication ${found.id} is not flagged needs_reconciliation (outcome ${currentOutcome ?? 'none'}); there is nothing to settle.`);
    const deleteCase = currentOutcome === 'delete_unknown';
    const allowed: readonly string[] = deleteCase ? DELETE_RECONCILE_DECISIONS : RECONCILE_DECISIONS;
    if (!allowed.includes(decision)) {
      throw new PublicationControlRefused('decision_not_applicable', deleteCase
        ? `This publication is waiting on an unknown DELETE outcome; record deleted, published (still live) or still_unknown, not "${decision}".`
        : `This publication is waiting on an unknown PUBLISH outcome; record published, not_published or still_unknown, not "${decision}".`);
    }
    if (decision === 'published') {
      if (!deleteCase && !evidence.permalink && !evidence.platformPostId) {
        throw new PublicationControlRefused('evidence_required', 'Recording "published" needs the permalink or the platform post id you verified on the platform.');
      }
      if (deleteCase && (evidence.note?.length ?? 0) < NOTE_MIN) {
        throw new PublicationControlRefused('evidence_required', `Recording that the post is still live needs a note of at least ${NOTE_MIN} characters saying what you checked and what you saw.`);
      }
    }
    const previous = stateOf(found);
    const note = { decision, ...authorityDetail(authority), at, evidence };
    let metrics: MetricsEnrollment | null = null;

    if (decision === 'published' && !deleteCase) {
      // The link must be on this platform, under this account, and name the post id typed beside it.
      let postId = evidence.platformPostId ?? null;
      let linkVerified = false;
      let accountVerified = evidence.accountConfirmed === true;
      if (evidence.permalink) {
        try {
          const checked = validatePermalink({ platform: found.platform, permalink: evidence.permalink, handle: found.handle, platformUserId: found.platform_user_id, suppliedPostId: evidence.platformPostId });
          postId = checked.postId; linkVerified = true; accountVerified = accountVerified || checked.accountVerified;
        } catch (error) { permalinkRefusal(error); }
      }
      let verifiedPublishedAt: Date | null = null;
      if (evidence.publishedAt) {
        if (!validInstant(evidence.publishedAt)) throw new PublicationControlRefused('evidence_invalid', 'publishedAt requires an explicit timezone.');
        const t = Date.parse(evidence.publishedAt);
        const claimed = new Date(found.created_at).getTime();
        if (t < claimed - 120_000 || t > nowDate.getTime() + 120_000) {
          throw new PublicationControlRefused('evidence_invalid', 'publishedAt is before the claim was made or in the future; a post cannot have gone live outside that range.');
        }
        verifiedPublishedAt = new Date(t);
      }
      const publishedAt = evidence.publishedAt ?? at;
      try {
        await c.query(
          `update publications
              set platform_post_id = coalesce($2, platform_post_id), permalink = coalesce($3, permalink),
                  published_at = case when $6::boolean then $4::timestamptz else published_at end, needs_reconciliation = false,
                  outcome = 'published',
                  raw_response = coalesce(raw_response, '{}'::jsonb) || $5::jsonb
            where id = $1`,
          [found.id, postId, evidence.permalink ?? null, publishedAt,
            JSON.stringify({ outcome: 'published', reconciliation: note, ...(verifiedPublishedAt && found.published_at ? { priorPublicationTime: iso(found.published_at) } : {}) }), Boolean(verifiedPublishedAt)],
        );
      } catch (error) {
        if ((error as { code?: string }).code === '23505') throw new PublicationControlRefused('post_id_in_use', 'That platform post id is already recorded on another publication for this account.');
        throw error;
      }
      await c.query(`update content_items set status = 'published', published_at = case when $3::boolean then $2::timestamptz else published_at end where id = $1`, [found.content_item_id, publishedAt, Boolean(verifiedPublishedAt)]);

      const reasons: string[] = [];
      if (!postId || !linkVerified) reasons.push('post_id_not_verified_by_permalink');
      if (!accountVerified) reasons.push('account_not_verified');
      if (!verifiedPublishedAt) reasons.push('publication_time_not_verified');
      metrics = reasons.length === 0
        ? await enrollMetrics(c, found, verifiedPublishedAt!, nowDate)
        : { enqueued: false, scheduled: [], unavailable: [], reasons };
    } else if (decision === 'published') {
      // An unknown DELETE settled as "still live": the delete did not happen. Back to published.
      await c.query(
        `update publications set needs_reconciliation = false, outcome = 'published',
                raw_response = coalesce(raw_response, '{}'::jsonb) || $2::jsonb where id = $1`,
        [found.id, JSON.stringify({ outcome: 'published', reconciliation: note })],
      );
      await c.query(`update publication_delete_attempts set state = 'failed', settled_at = $2::timestamptz where publication_id = $1 and state = 'unknown'`, [found.id, at]);
    } else if (decision === 'deleted') {
      await c.query(
        `update publications set needs_reconciliation = false, outcome = 'deleted', deleted_at = $2::timestamptz, deleted_by = $3,
                raw_response = coalesce(raw_response, '{}'::jsonb) || $4::jsonb where id = $1`,
        [found.id, at, authority.actor, JSON.stringify({ outcome: 'deleted', deletion: { by: authority.actor, at, via: 'reconciled', evidence } })],
      );
      await c.query(`update publication_delete_attempts set state = 'succeeded', settled_at = $2::timestamptz where publication_id = $1 and state = 'unknown'`, [found.id, at]);
    } else if (decision === 'not_published') {
      await c.query(
        `update publications set needs_reconciliation = false, outcome = 'not_published',
                raw_response = coalesce(raw_response, '{}'::jsonb) || $2::jsonb where id = $1`,
        [found.id, JSON.stringify({ outcome: 'not_published', reconciliation: note })],
      );
      // 'failed' is the one existing state that is neither live nor queued. Nothing is enqueued.
      await c.query(`update content_items set status = 'failed' where id = $1 and status = 'publishing'`, [found.content_item_id]);
    } else {
      // still_unknown: the typed state is what it was (null on an old row is filled from raw_response).
      await c.query(
        `update publications set outcome = coalesce(outcome, $3), raw_response = coalesce(raw_response, '{}'::jsonb) || $2::jsonb where id = $1`,
        [found.id, JSON.stringify({ reconciliation: note }), currentOutcome && PUBLICATION_OUTCOMES.includes(currentOutcome as PublicationOutcome) ? currentOutcome : 'unknown'],
      );
    }

    const after = (await c.query(LOAD, [found.id])).rows[0] as Row;
    const next = stateOf(after);
    await auditRow(c, 'publication_reconciled', found.content_item_id, {
      publicationId: found.id, decision, ...authorityDetail(authority), previous, next, evidence,
      claimKept: true, republished: false, metrics,
    });
    return { decision, publicationId: found.id, contentItemId: found.content_item_id, previous, next, metrics };
  });
}

// ── B. deletion ─────────────────────────────────────────────────────────────

export interface DeleteDeps {
  /** The adapter for this publication's account. Resolving it must not read a credential. */
  adapterFor(row: { platform: string; accountId: string }): PlatformAdapter;
  /** Loads the account and its credential. Called only AFTER support, authorization and the claim. */
  accountFor(row: { platform: string; accountId: string }): Promise<PublishAccount>;
  /** The server approval key that signed the authorization. Defaults to HALYARD_PUBLICATION_APPROVAL_KEY. */
  approvalKey?: string;
}

export interface DeleteInput {
  publicationId: string;
  authority: OperatorAuthority;
  /** The signed owner authorization (`createOwnerDeletionAuthorization`) naming this account and post. */
  authorization: OwnerDeletionAuthorization | unknown;
  /** What the operator retyped: the post id, or the account handle. */
  confirmation: string;
  now?: Date;
}

export interface NativeDeleteInput {
  publicationId: string;
  authority: OperatorAuthority;
  note?: string;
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

/** An in-flight delete with no answer for this long is treated as unknown rather than left blocking the post. */
export const STALE_DELETE_CLAIM_MS = 30 * 60_000;

function requireDeletable(row: Row): void {
  const outcome = outcomeOf(row);
  if (outcome === 'deleted') throw new PublicationControlRefused('already_deleted', `Publication ${row.id} is already recorded as deleted.`);
  if (outcome === 'delete_unknown') throw new PublicationControlRefused('delete_unknown', `A previous delete of publication ${row.id} got no usable answer. Look at the platform and record the result with reconcile; a delete is never retried automatically.`);
  const looksPublished = outcome === 'published' || (outcome === null && row.publish_mode === 'direct' && row.published_at !== null);
  if (!looksPublished || row.publish_mode !== 'direct' || !row.platform_post_id || row.published_at === null) {
    throw new PublicationControlRefused('not_a_published_post', 'Only a post recorded as published, with its platform post id, can be deleted. Settle an unknown outcome with reconcilePublication first.');
  }
}

function authorizationRefusal(error: unknown): never {
  if (error instanceof DeletionAuthorizationRefused) throw new PublicationControlRefused(error.code, error.message);
  throw error;
}

/**
 * Delete one published post through its adapter.
 *
 * Order, and what each step may cost: the operator authority; the row is read; the signed owner
 * authorization is checked against THIS account and post; the retyped confirmation is checked; the
 * adapter must declare `deletePost` (all before a credential is read or a claim is made). Then one
 * transaction locks the row, spends the authorization's nonce and takes the in-flight claim, and
 * writes the `publication_delete_requested` audit row. Only then is the credential read and the one
 * provider call made. The result is recorded in a second transaction: deleted, failed (post
 * unchanged) or, for a timeout or 5xx, `delete_unknown`. It does not require `publishing_enabled`.
 */
export async function deletePublishedPost(db: ControlDb, deps: DeleteDeps, input: DeleteInput): Promise<DeleteResult> {
  const authority = authorityOf(input.authority);
  const nowDate = input.now ?? new Date();
  const at = nowDate.toISOString();
  const row = await withClient(db, async (c) => {
    const found = (await c.query(LOAD, [input.publicationId])).rows[0] as Row | undefined;
    if (!found) throw new PublicationControlRefused('publication_not_found', `No publication ${input.publicationId}.`);
    return found;
  });
  requireDeletable(row);
  if (row.transport === 'unified') {
    throw new PublicationControlRefused('delete_unsupported', 'This post went through the unified provider, which holds the platform credential and exposes no delete here; nothing was sent. Delete it in the platform\'s own app, then record that with recordNativeDeletion.');
  }

  let auth: OwnerDeletionAuthorization;
  try {
    auth = requireOwnerDeletionAuthorization(
      input.authorization,
      { publicationId: row.id, accountId: row.account_id, platform: row.platform, platformPostId: row.platform_post_id! },
      deps.approvalKey ?? process.env.HALYARD_PUBLICATION_APPROVAL_KEY, nowDate.getTime(),
    );
  } catch (error) { authorizationRefusal(error); }
  if (!confirmationMatches(input.confirmation, { platformPostId: row.platform_post_id!, handle: row.handle })) {
    throw new PublicationControlRefused('confirmation_required', 'Retype the exact platform post id or the account handle to confirm which post will be deleted.');
  }

  const adapter = deps.adapterFor({ platform: row.platform, accountId: row.account_id });
  if (!adapterSupportsDelete(adapter)) {
    throw new PublicationControlRefused('delete_unsupported', `The ${row.platform} adapter does not declare delete support; nothing was sent. Delete it in the platform's own app, then record that with recordNativeDeletion.`);
  }

  // The claim: spend the nonce, take the one in-flight slot, and say so in the audit log.
  const previous = await inTransaction(db, async (c) => {
    const locked = (await c.query(`${LOAD} for update of p`, [row.id])).rows[0] as Row;
    requireDeletable(locked);
    const stale = await c.query(
      `update publication_delete_attempts set state = 'unknown', settled_at = $2::timestamptz,
              detail = coalesce(detail, '{}'::jsonb) || '{"reason":"in flight with no answer past the stale limit"}'::jsonb
        where publication_id = $1 and state = 'requested' and requested_at < $2::timestamptz - ($3 || ' milliseconds')::interval
        returning id`,
      [locked.id, at, String(STALE_DELETE_CLAIM_MS)],
    );
    if (stale.rows.length > 0) {
      await c.query(`update publications set outcome = 'delete_unknown', needs_reconciliation = true,
              raw_response = coalesce(raw_response, '{}'::jsonb) || $2::jsonb where id = $1`,
        [locked.id, JSON.stringify({ outcome: 'delete_unknown', deletion_attempt: { reason: 'stale in-flight delete', at } })]);
      await auditRow(c, 'publication_delete_unknown', locked.content_item_id, { publicationId: locked.id, ...authorityDetail(authority), reason: 'a previous delete was in flight with no answer past the stale limit' });
      return 'stale' as const;
    }
    try {
      await c.query(
        `insert into publication_delete_attempts (publication_id, nonce, account_id, platform, platform_post_id, state, authorized_by, requested_by, authorization_expires_at, requested_at)
         values ($1, $2, $3, $4, $5, 'requested', $6, $7, $8::timestamptz, $9::timestamptz)`,
        [locked.id, auth.nonce, locked.account_id, locked.platform, locked.platform_post_id, auth.authorizedBy, authority.actor, auth.expiresAt, at],
      );
    } catch (error) {
      const e = error as { code?: string; constraint?: string };
      if (e.code === '23505' && e.constraint === 'publication_delete_one_in_flight') throw new PublicationControlRefused('delete_in_flight', 'A delete of this post is already in flight; only one may be sent at a time.');
      if (e.code === '23505') throw new PublicationControlRefused('authorization_already_used', 'This deletion authorization has already been used. Issue a new one.');
      throw error;
    }
    await auditRow(c, 'publication_delete_requested', locked.content_item_id, {
      publicationId: locked.id, ...authorityDetail(authority), authorizedBy: auth.authorizedBy, nonce: auth.nonce,
      accountId: locked.account_id, platformPostId: locked.platform_post_id, authorizationExpiresAt: auth.expiresAt,
    });
    return stateOf(locked);
  });
  if (previous === 'stale') throw new PublicationControlRefused('delete_unknown', 'A previous delete of this post was in flight with no answer. It is now recorded as delete_unknown; look at the platform and reconcile. Nothing was sent.');

  const settle = (state: 'succeeded' | 'failed' | 'unknown', detail: Record<string, unknown>) => inTransaction(db, async (c) => {
    const found = (await c.query(`${LOAD} for update of p`, [row.id])).rows[0] as Row;
    await c.query(`update publication_delete_attempts set state = $2, settled_at = $3::timestamptz, detail = $4::jsonb where nonce = $1`, [auth.nonce, state, at, JSON.stringify(detail)]);
    return found;
  });

  let response: { deleted: boolean; raw?: unknown };
  try {
    const account = await deps.accountFor({ platform: row.platform, accountId: row.account_id });
    response = await adapter.deletePost!({ platformPostId: row.platform_post_id!, permalink: row.permalink }, account);
  } catch (error) {
    const message = ((error as Error).message ?? String(error)).slice(0, 500);
    const ambiguous = (error as { ambiguous?: boolean }).ambiguous === true;
    if (ambiguous) {
      await inTransaction(db, async (c) => {
        const found = (await c.query(`${LOAD} for update of p`, [row.id])).rows[0] as Row;
        await c.query(`update publication_delete_attempts set state = 'unknown', settled_at = $2::timestamptz, detail = $3::jsonb where nonce = $1`, [auth.nonce, at, JSON.stringify({ reason: message })]);
        await c.query(
          `update publications set outcome = 'delete_unknown', needs_reconciliation = true,
                  raw_response = coalesce(raw_response, '{}'::jsonb) || $2::jsonb where id = $1`,
          [row.id, JSON.stringify({ outcome: 'delete_unknown', deletion_attempt: { by: authority.actor, at, reason: message } })],
        );
        await auditRow(c, 'publication_delete_unknown', row.content_item_id, { publicationId: row.id, ...authorityDetail(authority), reason: message, previous: stateOf(found), retried: false });
      });
      throw new PublicationControlRefused('delete_unknown', `The delete got no usable answer (${message}). The post may or may not be gone and the delete will NOT be retried. Look at the platform, then record what you saw with reconcile.`);
    }
    const found = await settle('failed', { reason: message });
    await inTransaction(db, (c) => auditRow(c, 'publication_delete_failed', row.content_item_id, { publicationId: row.id, ...authorityDetail(authority), reason: message, state: 'unchanged', previous: stateOf(found) }));
    throw new PublicationControlRefused('delete_failed', `The provider refused the delete (${message}). The post is unchanged and nothing was marked deleted.`);
  }
  if (response.deleted !== true) {
    const found = await settle('failed', { reason: 'provider did not confirm deletion' });
    await inTransaction(db, (c) => auditRow(c, 'publication_delete_failed', row.content_item_id, { publicationId: row.id, ...authorityDetail(authority), reason: 'provider did not confirm deletion', state: 'unchanged', previous: stateOf(found) }));
    throw new PublicationControlRefused('delete_not_confirmed', 'The provider did not confirm the deletion. Nothing was marked deleted.');
  }
  return markDeleted(db, row.id, 'provider_api', authority, at, response.raw, auth.nonce);
}

async function markDeleted(db: ControlDb, publicationId: string, via: DeleteResult['via'], authority: OperatorAuthority, at: string, response: unknown, nonce: string | null, note?: string): Promise<DeleteResult> {
  return inTransaction(db, async (c) => {
    const found = (await c.query(`${LOAD} for update of p`, [publicationId])).rows[0] as Row | undefined;
    if (!found) throw new PublicationControlRefused('publication_not_found', `No publication ${publicationId}.`);
    if (outcomeOf(found) === 'deleted') throw new PublicationControlRefused('already_deleted', `Publication ${found.id} is already recorded as deleted.`);
    const previous = stateOf(found);
    // The row, its platform post id and its history stay. Deletion is a marker, not a removal.
    await c.query(
      `update publications set outcome = 'deleted', deleted_at = $2::timestamptz, deleted_by = $3, needs_reconciliation = false,
              raw_response = coalesce(raw_response, '{}'::jsonb) || $4::jsonb where id = $1`,
      [found.id, at, authority.actor, JSON.stringify({ outcome: 'deleted', deletion: { by: authority.actor, at, via, response: response ?? null, ...(note ? { note } : {}) } })],
    );
    if (nonce) await c.query(`update publication_delete_attempts set state = 'succeeded', settled_at = $2::timestamptz, detail = $3::jsonb where nonce = $1`, [nonce, at, JSON.stringify({ response: response ?? null })]);
    const next = stateOf((await c.query(LOAD, [found.id])).rows[0] as Row);
    await auditRow(c, 'publication_deleted', found.content_item_id, { publicationId: found.id, ...authorityDetail(authority), via, previous, next, claimKept: true });
    return { publicationId: found.id, contentItemId: found.content_item_id, via, previous, next };
  });
}

/**
 * Record that the owner deleted the post in the platform's own app. No provider call, no switch,
 * no authorization to spend: it only makes Halyard's record say what already happened. Same
 * marker, same audit row. Accepted for a published post or one whose delete outcome was unknown.
 */
export async function recordNativeDeletion(db: ControlDb, input: NativeDeleteInput): Promise<DeleteResult> {
  const authority = authorityOf(input.authority);
  const row = await withClient(db, async (c) => {
    const found = (await c.query(LOAD, [input.publicationId])).rows[0] as Row | undefined;
    if (!found) throw new PublicationControlRefused('publication_not_found', `No publication ${input.publicationId}.`);
    return found;
  });
  if (outcomeOf(row) !== 'delete_unknown') requireDeletable(row);
  return markDeleted(db, input.publicationId, 'owner_native', authority, (input.now ?? new Date()).toISOString(), null, null, input.note);
}

// ── C. replacement linkage ──────────────────────────────────────────────────

export interface LinkReplacementInput {
  /** The unknown or not_published placement being replaced. */
  publicationId: string;
  /** The new content item the owner approved to replace it. */
  replacementContentItemId: string;
  authority: OperatorAuthority;
  note?: string;
  now?: Date;
}

export interface LinkReplacementResult { publicationId: string; originalContentItemId: string; replacementContentItemId: string }

/**
 * Record which placement a replacement content item replaces. An explicit operator action, never
 * automatic: reconciling `not_published` still creates nothing. The replacement must already carry
 * the owner's exact publication approval, belong to the same brand and account, have no claim of
 * its own, and not already replace something. Both items get an audit row.
 */
export async function linkReplacement(db: ControlDb, input: LinkReplacementInput): Promise<LinkReplacementResult> {
  const authority = authorityOf(input.authority);
  return inTransaction(db, async (c) => {
    const found = (await c.query(`${LOAD} for update of p`, [input.publicationId])).rows[0] as Row | undefined;
    if (!found) throw new PublicationControlRefused('publication_not_found', `No publication ${input.publicationId}.`);
    const outcome = outcomeOf(found);
    if (outcome !== 'unknown' && outcome !== 'not_published') {
      throw new PublicationControlRefused('replacement_not_applicable', `Only a placement recorded unknown or not_published can be replaced; this one is ${outcome ?? 'unrecorded'}. A live post is deleted, not replaced.`);
    }
    if (found.content_item_id === input.replacementContentItemId) throw new PublicationControlRefused('replacement_invalid', 'A placement cannot replace itself; the replacement is a new content item.');
    const replacement = (await c.query(
      `select id, product_id, account_id, platform, status, replaces_publication_id from content_items where id = $1 for update`,
      [input.replacementContentItemId])).rows[0] as { id: string; product_id: string; account_id: string; platform: string; status: string; replaces_publication_id: string | null } | undefined;
    if (!replacement) throw new PublicationControlRefused('replacement_invalid', `No content item ${input.replacementContentItemId}.`);
    if (replacement.product_id !== found.product_id || replacement.account_id !== found.account_id || replacement.platform !== found.platform) {
      throw new PublicationControlRefused('replacement_invalid', 'The replacement must be the same brand, platform and account as the placement it replaces.');
    }
    if (replacement.replaces_publication_id) throw new PublicationControlRefused('replacement_already_linked', 'That content item already replaces a placement.');
    const taken = (await c.query('select 1 from content_items where replaces_publication_id = $1', [found.id])).rows.length > 0;
    if (taken) throw new PublicationControlRefused('replacement_already_linked', 'That placement already has a replacement; a replacement chain does not fork.');
    if ((await c.query('select 1 from publications where content_item_id = $1', [replacement.id])).rows.length > 0) {
      throw new PublicationControlRefused('replacement_invalid', 'The replacement already has a publication claim of its own.');
    }
    const approved = (await c.query(
      `select 1 from audit_log where actor = 'human' and action = 'publication_owner_approved' and entity_type = 'content_item' and entity_id = $1 limit 1`,
      [replacement.id])).rows.length > 0;
    if (!approved) throw new PublicationControlRefused('replacement_invalid', 'The replacement has no owner publication approval yet; approve the exact replacement first, then link it.');
    await c.query('update content_items set replaces_publication_id = $2 where id = $1', [replacement.id, found.id]);
    const detail = {
      publicationId: found.id, originalContentItemId: found.content_item_id, replacementContentItemId: replacement.id,
      placementOutcome: outcome, ...authorityDetail(authority), note: input.note?.trim().slice(0, 2000) ?? null,
      automatic: false, at: (input.now ?? new Date()).toISOString(),
    };
    await auditRow(c, 'publication_replacement_linked', replacement.id, { ...detail, role: 'replacement' });
    await auditRow(c, 'publication_replacement_linked', found.content_item_id, { ...detail, role: 'original' });
    return { publicationId: found.id, originalContentItemId: found.content_item_id, replacementContentItemId: replacement.id };
  });
}
