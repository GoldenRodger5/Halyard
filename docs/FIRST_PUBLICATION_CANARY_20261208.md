# First publication canary packet, 2026-12-08

Status: PROPOSAL, NOT EXECUTED. Nothing here has been run. No provider was called to write it, no switch was changed, no token refreshed. Every owner decision below is blank on purpose. Written for branch `dist/adapter-fixes-20261208` (H5); read `docs/DISTRIBUTION_QUALIFICATION_20261208.md` first.

## 1. The placement (safest first publication)

One X text post, one account, no media.

| Field | Value |
|---|---|
| Platform / format | X, `text`, no assets, no link in the body (X puts links in a first reply; the unified transport refuses link posts, see `blotato.ts`) |
| Why this one | Cheapest (about $0.015), deletable by the owner in seconds, no review gate, no media hashing, no container flow. It exercises every H5 gate that does not need media: signed approval, ledger attestation, preflight, claim, readback. |
| Account | ONE RecipeFix X account. Owner names it: `______` (Halyard account id `______`, provider account id `______`). |
| Copy | Owner picks one post from the approved campaign set and pastes the exact text here: `______`. Under 280 weighted characters (preflight refuses longer; it never truncates). |
| Time slot | Owner chooses an exact UTC time: `______`. The signed snapshot carries it, so changing it invalidates the approval. |
| Transport | Studio imports are unified-only (Blotato). A direct X account may be used only for a non-Studio item. State which: `______`. |

## 2. What proves the provider can do it

| Claim | Proven by |
|---|---|
| X refuses video, more than 4 images, bad format or size, over-limit text before any call | `packages/core/src/adapters/h5Transport.test.ts` (defect 1 block), recorded responses, `calls` stays empty |
| A text post is one `POST /2/tweets` with no upload | same file, "posts a text-only item" |
| A 5xx or timeout on the create call is ambiguous and not retried | same file, "X: a 503 ..." and the DB test `apps/worker/src/h5PublishGates.test.ts` |
| Unified X text post body shape | `packages/core/src/adapters/unified/unified.test.ts` (recorded Blotato shape; reference https://help.blotato.com/api/publish-post) |
| Blotato X capability is verified for this account | NOT proven by any test. Needs a live `pnpm verify-provider` (a provider call) or the armed first-contact path. Owner decision, section 7. |

## 3. Media delivery and hash check

Text only: no media. The hash check is on the COPY. The ledger attestation must cover `sha256(exact copy)` (`copySha256` in `packages/core/src/publicationApproval.ts`); the worker recomputes it from the snapshot at publish time, so one changed character is refused. (For a media canary later: the snapshot's per-file sha256 must each be covered, and the publish path already re-reads the bytes and compares.)

## 4. Queue isolation

Before the switch, read-only SQL by the owner or coordinator, and stop on any surprise:
1. Exactly one `content_items` row is `approved|scheduled` with a `publication_owner_approved` row AND a `critique_ledger_owner_attested` row; no other row due now has either.
2. No unfinished `publish` job other than the target.
3. `HALYARD_PUBLICATION_APPROVAL_KEY` present on web and worker (name only), `HALYARD_TOKEN_REFRESH=off` on the Railway worker AND the Vercel project.
4. The account's signed identity readback is fresh (under five minutes).

## 5. Idempotency and readback

- Key: `halyard:publish:<contentItemId>:<accountId>:<first 16 of the approval snapshot sha256>`, stored on the claim row (`publications.raw_response.idempotencyKey`). Providers do not honour it (Blotato documents no idempotency key), so the unique `(content_item_id, account_id)` claim is the guard, and it is KEPT after an ambiguous response. Nothing in the control layer ever releases, deletes or rewrites it.
- Readback: unified path settles through `reconcile_delivery` (`GET /v2/posts/:id`), then the owner opens the permalink on their own device.
- An `unknown` outcome (audit action `publish_outcome_unknown`, `publications.needs_reconciliation = true`, item left `publishing`) is settled by the owner, by hand, before anything else happens. Look at the account's own timeline first, then record exactly one answer, either on the gallery piece page ("Outcome unknown", operator-only) or by script (dry run by default, `--apply` writes):
  - `pnpm tsx scripts/publication-control.ts reconcile <publicationId> --by <owner email> --decision published --permalink <https url> [--post-id <id>] --apply`. Needs the permalink or post id you verified. Marks the same claim row published and the item `published`.
  - `... --decision not_published --note "<what you checked and saw>" --apply`. Nothing went out. The claim row STAYS and nothing is queued. The item becomes `failed` and can never post again: the worker aborts on the old claim, and the approve and publish-now actions refuse an item that has a claim. To try again, make a NEW content item and give it its own exact-snapshot approval, ledger attestation and explicit approve click.
  - `... --decision still_unknown --note "<why you could not tell>" --apply`. Changes no state, keeps the flag, records who looked. Settle it later.
  - Optional provider read: add `--verify-provider --submission-id <id>`. It runs only if `publishing_enabled` is on and only with that flag (otherwise it prints what it would do). It needs a Blotato submission id you already hold, writes nothing, and its result is attached to the decision as evidence. It is a provider read, so it counts against the authorisation in section 7 step 2.
  - Every decision writes a `publication_reconciled` audit row: who, previous state, new state, evidence.

## 6. Rollback

1. `publishing_enabled = false` on `/master/system` (blocks all later jobs; an in-flight job finishes).
2. Delete the post. No adapter declares delete support today, so `pnpm tsx scripts/publication-control.ts delete <publicationId> --by <owner email> --execute` is refused with `delete_unsupported` before any credential is read, and nothing is sent. Delete it natively in X with your own session, then record that: `... delete <publicationId> --by <owner email> --native --execute`. That makes no provider call, needs no switch, and marks the row `deleted` with who and when. (When an adapter later declares `deletePost`, the same command without `--native` calls it, only with publishing ON.) Both paths are dry runs without `--execute`.
3. The `publications` row stays as the record: it keeps its post id, claim and audit history and gains `raw_response.outcome = 'deleted'` plus a `publication_deleted` audit row. The metrics collector skips it. Never delete drafts or placements. Re-approval is needed for any edit.

## 7. Owner approvals needed, in order (all explicit, none implied by this document)

Corrected 2026-12-08 (root coordinator). The first draft listed the ledger record before the exact-snapshot
approval, but `scripts/record-ledger-attestation.ts` validates the attestation against the item's CURRENT
`publication_owner_approved` row, so in that order step 3 could only be refused. The order below is the
only one in which every step can succeed, checked against the code:

1. **Choose** the account, the post and a UTC slot (section 1). Pick a slot at least 30 minutes after you
   expect to finish step 6. Reason: `approveItem` in `apps/web/src/app/(studio)/gallery/actions.ts` enqueues
   the publish job at once when the slot has already passed, and with publishing off the worker throws
   `PublishingDisabled`, an ordinary error that is retried and spends attempts. A slot in the future means
   no job exists until the switch is on.
2. **Authorise** ONE provider verification of the Blotato X capability (live call), or one armed
   first-contact publish instead.
3. **Owner ledger review, then attest** (needs no approval yet). Write your review in the critique ledger
   (`pnpm mk critique add`, reviewer = owner) and run
   `pnpm mk critique attest --asset <id> --copy-file <post.txt>` with the server key (`--version <sha>` only asserts the version you expect; every approved hash is computed from the asset folder, its proven Instagram JPEG derivatives and the copy file, and `--sha` is refused). Save the
   printed JSON. A reviewer score or a waived automated check is refused here. The copy file must be byte
   for byte the adapter body (`payload.item.body` in the snapshot): copy it from the gallery's exact preview,
   not from a document, because a changed space or newline is a different hash and step 5 refuses it.
4. **Exact-snapshot approval** in the gallery (`recordExactPublicationApproval`, called by the Approve action).
   The account's provider identity readback must be under five minutes old at this moment
   (`publicationApproval.ts`), so refresh the readback first. This records `publication_owner_approved` and
   sets the item `approved`. Do not edit the copy, media, account or slot afterwards: any change withdraws
   the approval (item back to `pending_approval`) and steps 3 to 5 must be redone.
5. **Record the attestation**: `pnpm tsx scripts/record-ledger-attestation.ts <contentItemId> <file>`. It
   checks the file against the approval from step 4 (same key, same media and copy hashes) and writes one
   `critique_ledger_owner_attested` audit row. It calls no provider. If it refuses, stop: the copy or the
   media differs from what was approved.
6. **Queue isolation check** (section 4), read-only, then switch `publishing_enabled` on for the canary only.
   Both rows from steps 4 and 5 must exist before the slot: the worker checks the attestation at publish
   time and a missing one is a permanent failure for that item.
7. **Within five minutes before the slot**, refresh the account's signed provider identity readback
   (`accounts.rate_limit_config.publication_identity`). The worker re-checks it at publish time with the
   same five-minute rule (`verifiedPublicationIdentity`, `apps/worker/src/handlers/publish.ts`), so a
   readback taken at step 4 has expired by a slot 30 minutes later and the publish is blocked. This is a
   provider read, so it counts against the authorisation in step 2. If the job starts more than five minutes
   after the refresh (a busy poller), it is blocked, not posted: refresh again and re-queue. Then watch the
   job and switch `publishing_enabled` off.
8. **Confirm** the public permalink yourself and say "keep" or "delete". An `unknown` outcome
   (`publish_outcome_unknown`) means check the account timeline before anything else and then settle it with the reconcile command in section 5; nothing is retried. To remove the post, see section 6.

Do not execute until every blank in section 1 is filled by the owner.
