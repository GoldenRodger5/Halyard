# Release readiness, 2026-12-09 (read-only preparation)

Status: PREPARED, NOT EXECUTED. Written by Agent H (assignment 3) from the repository and the four named documents only. No production system was queried, no switch changed, no provider called, no token refreshed, nothing sent. Production facts in section 2 are the coordinator's 07:0x UTC read, not mine.

Sources: `docs/production/HALYARD_DEPLOYMENT_PACKET_20261208.md` (packet), `docs/production/HALYARD_QUALIFICATION_RECEIPT_20261208.md` (receipt), `docs/FIRST_PUBLICATION_CANARY_20261208.md` (canary), `docs/DISTRIBUTION_QUALIFICATION_20261208.md` (distribution), `FINAL_PRODUCT_CAMPAIGN_CLOSURE_20261209.md` H4.

## 1. The exact candidate, and what is NOT in it

| Item | Value (git, 2026-12-09) |
|---|---|
| Release candidate | PR #147 `integration/20261208` -> `main`, head `fda617d3779d114fe6bbca83dce9dd94b62f5c9e` ("Merge pull request #164 from GoldenRodger5/studio/providers-20261208"), `MERGEABLE` / `CLEAN`; 97 commits and 336 files ahead of `main` 5ffd2216 (`git diff --shortstat origin/main origin/integration/20261208`). `gh` reports no status checks on the PR (empty rollup), so there is no CI evidence on GitHub. |
| Database change in it | exactly two migrations: `20261208150000_halyard_metric_windows_and_families.sql`, `20261208170000_halyard_typed_publication_outcome.sql` (`git diff --name-only origin/main origin/integration/20261208 -- supabase/migrations`) |
| PR #165 | `creative-hybrid-proofs-20261208`, base `integration/20261208`, remote head 6e522063; 33 files, 2,513 insertions |

Separation evidence (all `git`, no checkout):

- `git merge-base --is-ancestor origin/creative-hybrid-proofs-20261208 origin/integration/20261208` -> false: PR #165's head is NOT in #147. The reverse is true: #147's head is an ancestor of #165 (it is stacked on it).
- `git diff --stat origin/integration/20261208 origin/creative-hybrid-proofs-20261208`: 33 files, `3 docs`, `30 packages` (`packages/marketing`, `packages/core`). `git diff --name-only ... | grep -E '^(supabase/migrations|apps/worker|apps/web)'` -> empty. So #165 adds no migration, worker or web file.
- Local, unpushed commits on that branch (e3d1a216 .. this document's commit) add only `packages/core` (structured review receipt, campaign manifest), `packages/marketing` (Proof C format), `scripts/brand-dry-run.ts` and `docs/`. Same check on `HEAD` against `origin/integration/20261208`: no `supabase/migrations`, `apps/worker` or `apps/web` path.
- Caution, stated plainly: `apps/worker` imports `@halyard/core`. #165's `packages/core` changes (`reviewReceipt.ts`, `campaignManifest.ts`) would ride into a worker built from #165's head. They do not ride into a worker built from `fda617d3`. Deploy from the #147 SHA only; merge #165 later, on its own.

### Discrepancies found (resolve before the owner go)

1. **The packet and receipt are for an older SHA.** Packet names `cbe4604a` (66 commits, 295 files); the receipt ran at `68d261b8` / `9ad2786b`; both leave `<FINAL SHA>` blank. #147 is now `fda617d3`. `git diff --name-only cbe4604a origin/integration/20261208` shows 53 files changed since, including worker code: `apps/worker/src/handlers/index.ts`, `reconcileDelivery.ts`, `verifyCapability.ts`, `metricsWindows.test.ts`. **`scripts/release/qualify-candidate.sh` must be re-run at `fda617d3` and the packet's two blanks filled** (the receipt itself says the final-candidate run "replaces this").
2. **Old-worker fallback contradicts the closure doc.** Packet 4a and 5a say a failed new-worker deploy can be answered by redeploying `5ca3f97c` (old worker) because only `learn`'s upsert breaks and `learned_insights` is empty. H4 says the old worker is incompatible after the migrations and must not be blindly resumed. Follow H4: forward-fix only. Treat the packet's "redeploy 5ca3f97c" ladder rung as withdrawn.
3. **Production queue is not idle.** Coordinator read: 198 `generate` and 18 `build_product_brain` jobs queued. The packet's "zero in flight" gate is about `status = 'running'` only, so it is still passable, but those queued paid-kind jobs stay frozen only while `settings.generation_enabled` is false (packet 4a, migration `20261003033910`). Confirm that switch is false in the same readback.
4. **UTM scheme mismatch (matters before any link-bearing post, not for the canary).** `packages/core/src/scoring/attribution.ts:20-30` stamps `utm_medium=social`, `utm_campaign=<category>`, `utm_content=<content item UUID>` at schedule time. The campaign manifest (`docs/campaigns/recipefix-v1/CAMPAIGN_MANIFEST_20261209.json`) carries `organic_social`, `recipefix_v1`, `w2-x11`-style stable ids. Acquisition (sessions against the post's own UTM) cannot join both. Decide which one wins before the first link post; the canary text has no link.
5. **No command is documented for the approval key.** The only secure pattern in the repo is `docs/DEPLOY.md` lines 157-158 (generated secret piped to `vercel env add` / `railway variables set`), written for `TOKEN_ENCRYPTION_KEY`. Section 5 adapts it; confirm the CLI flags on the day.

## 2. Production state (coordinator read, 07:0x UTC; not re-queried)

Schema marker `20261208003309` (matches packet). Worker deployment `097a80c6` (packet: Railway deployment `5ca3f97c`, service `8119f081`, env `8a9df53d`). Web `main` 5ffd2216, `dpl_FW5cs5aJxDqBG6sBMbZqcy9g7BA5`. Queue: 198 `generate` + 18 `build_product_brain` queued. Publishing, generation and token refresh are OFF (packet section 3 step 4; to be re-read at go time).

## 3. Ordered release sequence (each step needs the owner's go; migration permission was declined on 2026-12-08 and is not assumed)

0. **Pre-flight (read-only).** Re-qualify at `fda617d3` (discrepancy 1). Read `schema_version` (expect `20261208003309`), `count(*)` of `publications` and `learned_insights` (expect 0; if not, stop and re-plan), every `publishing_enabled = false`, `HALYARD_TOKEN_REFRESH=off` on Railway and Vercel, `generation_enabled = false`. Record Moment Circuit fingerprints: for the 28 `momentcircuit_*` tables, `relrowsecurity`, `relforcerowsecurity` and every policy (name, cmd, roles, using, check). Packet section 3-4 and receipt `mig-release`.
1. **Verify zero running jobs:** `select count(*) from jobs where status = 'running'` = 0 (packet 4a.1). If not, wait; do not signal a mid-job worker.
2. **Suspend the worker** (packet 4a.2): remove the active Railway deployment of service `8119f081` (or `railway down --service 8119f081` from a linked shell). Service, variables and image stay. Verify `worker_heartbeats` has no row newer than the removal after 3 minutes and `running` is still 0.
3. **Migration `20261208150000`, then `20261208170000`**, through the approved hosted path, in that order. 150000 does not call `apply_admin_rls`; 170000 creates `publication_delete_attempts` with RLS enabled and forced.
4. **Verify:** marker = `20261208170000`; `publications_outcome_check` exists (`'pending','published','unknown','not_published','deleted','delete_unknown'`); `publication_delete_attempts` RLS enabled+forced; the Moment Circuit fingerprints from step 0 are byte-identical (compare, do not eyeball); `post_metric_unavailable` and `performance_family_scores` exist.
5. **Merge #147 to `main`.** This deploys the new worker (Railway, same service) and the web (Vercel). It is the first moment the new worker runs; the old worker is never resumed (discrepancy 2).
6. **Verify by behaviour:** heartbeat reports `schemaVersion = 20261208170000` and the candidate release; no job failures in the first 15 minutes; release-status panel expected = actual; a bootstrap route without the render secret answers 401/403; the gallery reconcile page loads.
7. **Disabled-switch checks:** every account `publishing_enabled = false`; `HALYARD_TOKEN_REFRESH=off`; `generation_enabled` as found; zero rows in `publications`; no outbound provider call in worker logs.
8. **Forward-fix only.** A defect after step 5 is answered by a reviewed forward fix from the deployed SHA, or a new forward migration (never editing 150000/170000). No web deployment rollback (it re-opens the #150 bootstrap gaps), no destructive DB rollback (`HALYARD_TYPED_OUTCOME_ROLLBACK_20261208.sql` only on an explicit owner decision after export). Packet 5a.

## 4. Owner step: `HALYARD_PUBLICATION_APPROVAL_KEY`

- **Exact name:** `HALYARD_PUBLICATION_APPROVAL_KEY`. Not set on Vercel production (packet section 6). Fail-closed: approval signing, operator CLI authority and X deletion authorization all refuse without it. At least 32 bytes (distribution doc line 221). Read by web (`apps/web/src/lib/publicationApproval.ts:37`, `publicationPreview.ts:31`), worker (`apps/worker/src/publicationSource.ts:15`) and the CLIs (`scripts/record-ledger-attestation.ts:18`, `packages/core/src/publicationControl.ts:519`).
- **Where:** the same value in BOTH the Vercel production project (`prj_6NKqOZjpRM7WxjJUgL5OnH7jQXnY`) and the Railway worker service (`8119f081`, env `8a9df53d`), plus the operator's shell for the CLI. A value that differs between web and worker makes every web-signed approval fail at the worker.
- **Secure pattern already in the repo** (`docs/DEPLOY.md:157-158`: "a secret is safest when no person has ever seen it"), adapted: generate once, pipe to both, never echo, then unset.
  ```
  KEY="$(openssl rand -hex 32)"
  printf %s "$KEY" | vercel env add HALYARD_PUBLICATION_APPROVAL_KEY production
  printf %s "$KEY" | railway variables set HALYARD_PUBLICATION_APPROVAL_KEY   # flags for service/env as DEPLOY.md
  unset KEY
  ```
  Set it AFTER the release sequence, as its own owner step (packet 6: "not as part of this deploy"); a Railway variable change redeploys the worker, so do it at a quiet moment.
- **Prove presence without printing it (names and a length only):** `vercel env ls production | grep -c '^ *HALYARD_PUBLICATION_APPROVAL_KEY'` (count 1); `railway variables --json | jq 'has("HALYARD_PUBLICATION_APPROVAL_KEY")'` (true) and `... | jq '.HALYARD_PUBLICATION_APPROVAL_KEY | length >= 32'` (true). Never `railway variables` without the `jq` filter. The match between web and worker is proven by behaviour: the canary's signed approval (step 4 of the canary order) must verify at the worker; a mismatch is a refusal, not a silent pass.

## 5. The one first canary (prepared, NOT sent)

| Field | Value |
|---|---|
| Account | X **@Recipe_Fix** (registry: `docs/PLATFORM_STATE.md` section A and `supabase/migrations/0041_expected_handles_per_platform.sql`; the manifest's own note says the live provider account map is not re-verified) |
| Placement | `rfv1-w2-x11:x:text` (week 2, Thu; not product-led; second-reviewer score 9.5, rewrite of x11 whose original scored 5.5; no holds; no link, no media) |
| Exact copy (258 characters, weighted length under 280) | `Double the width, quadruple the pan. A 12 in round pan has about four times the area of a 6 in round: 113 square inches against 28. The size printed on a pan is its diameter. Batter cares about area, so at the same depth it needs about four times the batter.` |
| Copy sha256 (UTF-8, no trailing newline; equals `copySha256` in the manifest) | `49e984b5f19da21e1f9a00baa22bc5f06b5ea53fc96b88c7a5ada1b5a71c95ba` |
| Why this one | strongest already-qualified text: highest score (9.5), non-product (so the first public act is not an ad), arithmetic checkable by anyone (pi x 36 = 113.1; pi x 9 = 28.3), no link so it needs no UTM decision (discrepancy 4), cheapest and deletable path (canary section 1). |
| Time slot | owner picks an exact UTC time at least 30 minutes after finishing the approval steps (canary section 7 step 1); not chosen here. |

Required steps (canary section 7, reordered there to the only order that can succeed): choose; authorise one provider verification or an armed first contact; owner ledger review then `pnpm mk critique attest --asset <id> --copy-file <post.txt>` where `<post.txt>` is the exact string above copied from the gallery's preview; exact-snapshot approval in the gallery with an identity readback under five minutes old; `pnpm tsx scripts/record-ledger-attestation.ts <contentItemId> <file>`; queue-isolation read; switch `publishing_enabled` on for this account only; watch; switch off.

- **Identity readback:** at approval, a fresh provider readback (under 5 minutes) is signed into the approval; just before submission the worker makes one read-only `GET /2/users/me`, compares account id, platform, handle, provider account id, platform user id and provider field by field with the signed identity, and proceeds only on a match. Mismatch -> `publication_identity_refresh_refused` (permanent). Read failure -> `publication_identity_refresh_unavailable` (retriable, never submits). `apps/worker/src/handlers/publish.ts:683-701`.
- **Duplicate protection:** unique `(content_item_id, account_id)` claim row written before submission and KEPT after an ambiguous response; key `halyard:publish:<contentItemId>:<accountId>:<first 16 of approval snapshot sha256>` (the provider does not honour it; the claim row is the guard). Any change to copy, account or slot withdraws the approval. One approved row only may be due (queue isolation, canary section 4).
- **Uncertain submission:** a 5xx or timeout is never retried. Outcome `unknown`, audit `publish_outcome_unknown` (`publish.ts:968`), `needs_reconciliation = true`, item left `publishing`. The owner first looks at the account's own timeline, then records exactly one answer with `pnpm tsx scripts/publication-control.ts reconcile <publicationId> --by <owner email> --decision published|not_published|still_unknown` (dry run unless `--apply`). `not_published` leaves the claim and the item `failed`; a retry is a NEW content item with its own approval.
- **Typed outcomes** (`publications.outcome`, `supabase/migrations/20261208170000...sql:27`; `PUBLICATION_OUTCOMES` in `packages/core/src/publicationControl.ts:51-52`): `pending`, `published`, `unknown`, `not_published`, `deleted`, `delete_unknown`.
- **Cost and delete:** about $0.015 (canary section 1); X delete needs `authorize-delete` (signed, single-use, 10 minutes) then `delete ... --execute`; delete cost and rate limit unknown in this repo.

## 6. Later canaries (each separately gated, none authorised)

Instagram (carousel or Reel), TikTok (sandbox: manual upload or draft only until the app leaves sandbox), YouTube Shorts. Each needs its own exact-snapshot approval covering every file hash and the copy, its own identity readback, per-platform preflight (distribution doc), the AI-label step for synthetic voice, and an explicit owner go after the X canary has been read back and kept or deleted. No cross-brand placement: the account's owner brand must equal the variant's brand (`validateVariant`, `scripts/brand-dry-run.ts`).

## 7. Metric windows (verified in code, cited)

- **Windows:** `METRIC_WINDOWS_HOURS = [1, 6, 24, 72, 168]` (1 h, 6 h, 24 h, 72 h, 7 d) `packages/core/src/scoring/metricWindows.ts:24`; planned per publication at `:61-63` (`planMetricWindows`); only `[24, 72, 168]` score and learn (`REPORT_WINDOWS_HOURS` `:26`, used `apps/worker/src/handlers/scoreFamilies.ts:41`); learning compares posts at one age, `LEARNING_WINDOW_HOURS = 72` (`:33`). One row per (publication, window): `unique (publication_id, window_hours)` in `supabase/migrations/20261208150000_halyard_metric_windows_and_families.sql:46`.
- **Three families, never added:** `METRIC_FAMILIES = ['attention','loyalty','acquisition']` `packages/core/src/scoring/families.ts:37`; header `:2-9` (attention = impressions/reach/views/watch time; loyalty = saves/shares/follows/comments; acquisition = link clicks/profile visits/attributed sessions), "offers no function that combines them" `:14-15`; each family is scored in its own cohort (`scoreFamilies.ts:90`, key `(content_item_id, family, window_hours)` in the migration `:64`). Acquisition feeds planning only from its own rows (`apps/worker/src/historicalConversion.ts:20`).
- **Unavailable is not zero:** `families.ts:19-26` ("Missing is not zero", a null is excluded from cohort and mean), `:68-69` (`null` = not reported, `0` = reported zero), `:128` (`no_exposure_to_rate_against`). A window that could not be read is recorded in `post_metric_unavailable` with a reason (`UnavailableReason`: `no_stored_credential`, `provider_not_verified`, `provider_no_analytics`, `provider_refused`, `window_passed_before_reconcile`, `metricWindows.ts:40-46`) by `apps/worker/src/handlers/collectMetrics.ts:58-76`, never replacing a measured window, and for a post reconciled after its window ended at `packages/core/src/publicationControl.ts:287-291`. Instagram and Threads reconciled posts stay unavailable (shortcode, no media id; packet section 6).
- **Conversion attribution:** see discrepancy 4; `attribution.ts:20-30` stamps UTMs at schedule time. No traffic or virality is promised anywhere in this plan.

## 8. What is NOT done here

Nothing in sections 3 to 6 was executed. Not verified: hosted schema, worker heartbeat, queue counts, switches, Vercel/Railway variable state, CI on #147. Owner decisions outstanding: migration permission, the approval-key step, the canary slot, the UTM scheme (discrepancy 4), and re-qualification at `fda617d3` (discrepancy 1).

## Coordinator note: what qualifies fda617d3 (2026-12-09)
A full `qualify-candidate.sh` run at fda617d3 exists, from 2026-12-08 at 20:28 ET. Logs are in `/Volumes/T9/Halyard-media/_tmp/agent4/logs-fda617d3`. It passed:
- every migration: 107 of 107 applied from scratch, and 150000 then 170000 on top of the 105 earlier ones
- the Moment Circuit check: all 53 `momentcircuit_*` tables unchanged
- types identical to the schema
- vitest: 5,495 of 5,495
- tsc and lint on every package
- the web and worker builds

**But the script recorded the working tree as DIRTY**, so the run does not prove the exact committed candidate. The receipt `HALYARD_QUALIFICATION_RECEIPT_20261208.md` still describes the earlier run at 68d261b8 / cbe4604a.

**Before release:** re-run `qualify-candidate.sh` on a clean checkout of the exact release SHA, then update the receipt.
