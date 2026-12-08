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

- Key: `halyard:publish:<contentItemId>:<accountId>:<first 16 of the approval snapshot sha256>`, stored on the claim row (`publications.raw_response.idempotencyKey`). Providers do not honour it (Blotato documents no idempotency key), so the unique `(content_item_id, account_id)` claim is the guard, and it is KEPT after an ambiguous response.
- Readback: unified path settles through `reconcile_delivery` (`GET /v2/posts/:id`), then the owner opens the permalink on their own device. If the outcome is `unknown` (audit action `publish_outcome_unknown`, `publications.needs_reconciliation = true`) the owner checks the account timeline BEFORE anything else; there is no automated reconciler for unknown outcomes yet.

## 6. Rollback

1. `publishing_enabled = false` on `/master/system` (blocks all later jobs; an in-flight job finishes).
2. Delete the post natively in X (the owner's own session). Halyard has no delete-post path today; nothing deletes through the API.
3. Leave the `publications` row as the record. Never delete drafts or placements. Re-approval is needed for any edit.

## 7. Owner approvals needed, in order (all explicit, none implied by this document)

1. Which account, which post, which UTC slot (section 1).
2. Authorise ONE provider verification of the Blotato X capability (live call), or authorise one armed first-contact publish instead.
3. Produce an owner review of the post in the critique ledger (`pnpm mk critique add`) and run `pnpm mk critique attest --asset <id> --version <sha> --copy-file <post.txt>` with the server key; save the printed JSON and record it with `pnpm tsx scripts/record-ledger-attestation.ts <contentItemId> <file>` (it validates against the item's signed approval first, writes one audit row, calls no provider). A reviewer score or a waived check will be refused by `attest`.
4. Exact-snapshot approval through the existing gallery action (`recordExactPublicationApproval`), time a few minutes ahead.
5. Turn `publishing_enabled` on for the duration of the canary only, then off.
6. Confirm the public permalink and say "keep" or "delete".

Do not execute until every blank in section 1 is filled by the owner.
