# Halyard deployment decision packet: integration/20261208

## December12 09:33Z — narrow Content Rewards conflict diagnostic follow-through

Approved diagnostic scope only: canonical `halyard-ten.vercel.app` independently resolves to `aa3db6546b82d4db96f9f9094a15af8aa346f570`, Vercel `dpl_ETDHp37JWKWsFVwM9sLiWkWEJHoP` READY. Exactly four files over previous actual live `d66b2177`; existing `fix/cr-submit-diagnostic-20261211` reused, same patch preserved on `release/qualify-20261208` as `a835a7f7`. The broad integration packet remains unexecuted.

Actual MomentCircuit08:50IG retry returned409/CONFLICT_UNVERIFIED; exact lookup/account-bound review found no matching record. The earlier diagnostic excluded409 and returned before logging. Existing sanitized/bounded logger now runs before that branch and includes409;401/403/success/5xx stay excluded. Response statuses, lookup order, one native POST and retries remain unchanged. Two causal tests failed beforefix;50route/sanitizer tests pass on narrow and integration contexts, affected lint passes, independent review clear, Vercel build READY. Read-only canonical checks: unauthenticated401 and existingYT lookupFOUND native `6a136490-2ecc-4974-bfc7-77ec166660b2`. No submit action used to test this.

Owner already connected Instagram; do not repeat sign-in. Fresh09:26exactIG lookup remainsNOT_FOUND. Earlier409 explanation cannot be reconstructed; a future native conflict explanation awaits an ordinary authorized attempt. No acceptance/approval/payment inferred, no attempts reset/repost, no migration/worker/switch/secret/budget change. Existing Halyard generation/publishing/token-refresh restrictions remain.

> **Diagnostic acceptance verified Dec 12 04:05Z:** the ordinary MomentCircuit retry emitted `CONTENT_REWARDS_SUBMIT_REJECTED`
> on the canonical domain, HTTP 422 `VALIDATION_ERROR`: “This campaign requires your instagram account to be connected by
> signing in with instagram. Connect it with instagram in Settings, then submit again.” Campaign `89b88009-5202-4f0c-a071-ba4881a1578d`,
> existing reel `https://www.instagram.com/reel/Dg0n2GWtsAS/`. Owner connection in Content Rewards Settings is required;
> requested in the active session. No extra test submit, repost, credential handling or retry change. This closes the narrow
> diagnostic-release acceptance, not Instagram monetization, sponsor approval or payment.

> **Dec 11, 2026 diagnostic-only release (owner approved):** the live Content Rewards bridge on `halyard-ten.vercel.app` now runs
> **d66b2177a6450e086228f2ac0863d302e2cabd84**, Vercel deployment `dpl_GQvi1tiUE5wPESgeQUET5Vx9QfE9` READY. This is the four-file
> submission-diagnostic patch applied directly over the previous live `5ffd2216` baseline, on `fix/cr-submit-diagnostic-20261211`;
> the same changes are preserved on `release/qualify-20261208` through `cff5bb72`. No migration, worker release, switch or secret
> change was performed. The larger integration packet below is still unexecuted and keeps its own approval requirements.
> Seven focused tests and lint passed. The first diagnostic build caught a forbidden control-character regex; character-code
> sanitization fixed it and the next cloud build passed. The canonical alias was independently read back to the new deployment;
> unauthenticated bridge access still returns HTTP 401. Native 4xx submission errors now emit bounded internal
> `CONTENT_REWARDS_SUBMIT_REJECTED` logs with known credentials redacted; response statuses, retry decisions, duplicate guards
> and submit-call counts are unchanged. Await ordinary MomentCircuit retry for the actual Instagram 422 explanation; do not
> manually resubmit a post to exercise diagnostics. Read-only post-release native checks confirm YouTube `igegukWwNuU` is
> submission `6a136490-2ecc-4974-bfc7-77ec166660b2`, native `tracking` / `pending`, unflagged; both current Instagram URLs NOT_FOUND.

Prepared 2026-12-08 by the root coordinator. Status: OWNER APPROVAL PENDING. Nothing in this
packet has been executed. Publishing, generation and token refresh stay OFF through every step.

**Final candidate SHA: `<FINAL SHA - to be named by the coordinator>`. Qualification receipt for
it: `<link/summary from scripts/release/qualify-candidate.sh at that SHA>`** (current branch receipt:
`HALYARD_QUALIFICATION_RECEIPT_20261208.md`). Until both are filled, this packet is not executable.

## 1. What would ship

| Surface | Production now | Candidate |
|---|---|---|
| Web (Vercel `prj_6NKqOZjpRM7WxjJUgL5OnH7jQXnY`) | `main` 5ffd2216, deployment `dpl_FW5cs5aJxDqBG6sBMbZqcy9g7BA5` | `integration/20261208` at cbe4604a, merged to `main` |
| Worker (Railway service `8119f081`, env `8a9df53d`) | 097a80c6, deployment `5ca3f97c` | same commit as web |
| Database (Supabase `aleiahgcxhglnsvaajzn`) | marker `20261208003309` | `20261208150000` then `20261208170000` |

Scope: 66 commits, 295 files. Merged PRs: #149 adapter preflight and TikTok settlement, #150
bypass gates, #151 canary order, #152 measurement windows and families, #153 publication
control, #154 premium pilot code, #155 control round 2 (identity refresh, X deletion, typed
outcome), #156 KinoLog brand isolation, #157 integration gates.

## 2. Why the order matters

- Migration `20261208150000` drops and recreates `learned_insights_unique_idx` with
  `product_id` and `family`. The current worker's `handlers/learn.ts:214` upserts with
  `on conflict (scope, coalesce(platform,''), ...)` on the OLD column list. After the migration,
  that statement fails ("no unique or exclusion constraint matching"). Today it would not
  run: `publications`, `post_metrics` and `learned_insights` hold 0 rows (read-only check,
  2026-12-08), so `learn` has nothing to upsert. Even so, roll the worker right after the
  migrations, not days later.
- The schema marker only feeds the release-status panel (`apps/web/src/lib/releaseStatus.ts`).
  No process refuses work on a mismatch, so a short window where the database is ahead of the
  worker is safe. The old code says so too: "ahead means a migration landed before the deploy,
  which is the safe order".
- The new code reads `publications.outcome`, `submission_id`, `post_metric_unavailable` and
  `performance_family_scores`. If it runs against the old schema, it errors. So the
  migrations go FIRST.

## 3. Pre-flight (read-only, no approval needed)

1. `git log -1 origin/integration/20261208`: record the exact SHA. Every later step uses it.
2. Qualification receipt for that SHA (section 7) is green.
3. Hosted DB read-only: `select version from schema_version` = `20261208003309`;
   `select count(*) from publications` and `from learned_insights` (expect 0; if not 0,
   stop and re-plan, because backfill of typed outcomes then matters).
4. Switches: every account `publishing_enabled = false`; Railway `HALYARD_TOKEN_REFRESH=off`;
   generation off. Record the readback.
5. Vercel production env holds `MOMENTCIRCUIT_RENDER_SECRET` (confirmed by name 2026-12-08;
   the bootstrap routes now refuse without it). No new required variable is introduced.

## 4. Steps (each needs the owner's go)

0. **Suspend the worker** (section 4a). Verify zero running jobs and no fresh heartbeat.
1. **Apply migrations** `20261208150000` and `20261208170000`, in that order, through the
   approved migration path for the hosted project. Verify: marker = `20261208170000`;
   `publications_outcome_check` exists; `publication_delete_attempts` exists with RLS
   enabled and forced; the 28 `momentcircuit_*` tables are unchanged (150000 no longer calls
   `apply_admin_rls`, so it must not touch them; compare `relforcerowsecurity` before and after).
2. **Roll the worker** to the candidate SHA on Railway. Verify: heartbeat reports
   `schemaVersion = 20261208170000` and the candidate release; no job failures in the first
   15 minutes; `HALYARD_TOKEN_REFRESH` still `off`.
3. **Merge `integration/20261208` to `main`** (PR #147 or a fresh PR from the same SHA), which
   deploys Vercel production. Verify by behaviour: the release-status panel shows expected =
   actual = `20261208170000`; a bootstrap route without the render secret returns 401/403;
   the gallery's reconcile panel renders for an `unknown` outcome fixture (none exist in
   production, so this check is read-only: the page loads).
4. **Post-deploy readback**: switches still off; no row in `publications`; no outbound
   provider call in worker logs.

## 4a. Suspend the worker before the migrations

The worker has no pause switch of its own: `apps/worker/src/index.ts` reads only `WORKER_ID`,
`DATABASE_URL`/`SUPABASE_DB_URL` and `PG_POOL_MAX`, and `claim_next_job()` freezes only the eight
paid kinds while `settings.generation_enabled` is false (migration `20261003033910`). Unpaid kinds
(`collect_metrics`, `score_performance`, `learn`, the scheduler's periodic enqueues) still run. So
the suspension is platform level. No DB pause migration is added for this release.

1. **Zero in flight (read-only):** `select count(*) from jobs where status = 'running'` must be 0.
   If not, wait for the job(s) to finish. `Poller.stop()` does not wait for an in-flight job: a
   SIGTERM mid-job leaves the row `running` with a stale lock.
2. **Remove the active deployment** of Railway service `8119f081` (env `8a9df53d`): dashboard,
   deployment `5ca3f97c` > Remove, or `railway down --service 8119f081` from a shell linked to that
   project and environment. This sends SIGTERM (the worker stops its scheduler and poller and ends
   its pool); the service, its variables (`HALYARD_TOKEN_REFRESH=off` included), its source pin and
   the image stay. `restartPolicyType: ALWAYS` restarts a crashed container, not a removed
   deployment. Do not scale replicas or edit variables to achieve this.
3. **Verify stopped (read-only):** `select worker_id, last_seen_at from worker_heartbeats order by
   last_seen_at desc limit 3`: no row newer than the removal after 3 minutes; `jobs` with
   `status = 'running'` still 0; Railway shows no active deployment for the service.
4. Apply the migrations (section 4, step 1).
5. **Resume = step 2 of section 4**: deploy the candidate SHA to the same service. That creates the
   new deployment; there is no separate un-suspend. Verify the heartbeat as in section 4.

If the new worker cannot be deployed within the window, redeploy `5ca3f97c` (Railway > deployment
> Redeploy) to restore the old worker against the new schema. Old code only fails in `learn`'s
upsert, which has no rows to process (section 2); every other old path ignores the new columns.

## 5a. Forward-fix rollback strategy (preferred over section 5)

Default response to a defect after this deploy is a reviewed forward fix from the candidate, not a
rollback, because:

- A web rollback to 5ffd2216 re-opens the bootstrap-route gaps fixed in #150 (secret-less
  bootstrap routes; generation gate ordering). Never use web rollback as the first move; if the web
  is broken, revert the offending commit on `integration` (or `main`) and redeploy, keeping #150.
- The DB rollback for 170000 discards typed outcomes, replacement links and delete-attempt
  history; 150000 has no rollback. Both are additive for every old reader, so the database never
  needs to go back for the old code to run (except `learn`, idle).

Ladder, smallest first:

1. **Stop the damage without code:** keep `publishing_enabled = false` and generation off (they
   are already off); suspend the worker as in 4a if the worker is the cause.
2. **Forward fix:** branch from the deployed SHA, fix, run
   `scripts/release/qualify-candidate.sh` (or the focused steps for the touched area), PR into
   `integration`, merge to `main`, redeploy worker and web. A schema defect is fixed by a NEW forward
   migration (never by editing 150000/170000), which also bumps `schema_version`.
3. **Worker-only revert:** redeploy `5ca3f97c` (safe against the new schema, section 2). Web stays.
4. **Web revert of a single commit** (not a deployment rollback), keeping #150's commits.
5. **Destructive DB rollback** (`HALYARD_TYPED_OUTCOME_ROLLBACK_20261208.sql`) only on an owner
   decision, after export, after the worker is on code that does not read the typed columns.

## 5. Rollback (last resort; see 5a first)

| Layer | How | Notes |
|---|---|---|
| Web | Vercel instant rollback to `dpl_FW5cs5aJxDqBG6sBMbZqcy9g7BA5` | Old web ignores the new columns. |
| Worker | Railway redeploy of `5ca3f97c` | Do this BEFORE any DB rollback. Old `learn` upsert breaks against 150000's index; harmless while `learned_insights` has no work. |
| DB 170000 | `docs/production/HALYARD_TYPED_OUTCOME_ROLLBACK_20261208.sql` | Discards typed outcome columns, replacement links and delete-attempt history; export first (commands in the file). Marker returns to 150000. |
| DB 150000 | No rollback script. Forward-only. | Its changes are additive except the index swap. If a full revert is ever needed, recreate the old index without `product_id`/`family`; that is only safe while `learned_insights` has no rows that differ by product or family. |

Rollback never re-opens a fixed vulnerability: the bypass gates (#150) are in web code, so a
web rollback to 5ffd2216 restores the old bootstrap route behaviour. If that matters, roll
forward instead.

## 6. Owner steps outside this deploy (not blockers for it)

- `HALYARD_PUBLICATION_APPROVAL_KEY` is not set on Vercel production. Approval signing,
  operator CLI authority and X deletion authorization all refuse without it (fail-closed).
  It must be entered by the owner before the first canary, not as part of this deploy.
- RESOLVED in `release/qualify-20261208` (2b7e890f): `reconcileDelivery` now writes
  `provider_capabilities.method = 'live_api'` (a publication observed through the provider's live
  API), which the existing check allows. No migration; tested against the real constraint.
- X API rate limits and per-call cost are not in the repo; document them before scheduled
  X publication or deletion is used.
- Instagram and Threads permalinks use shortcodes, so metrics for manually reconciled posts on
  those platforms stay `unavailable` until a media-id lookup exists. They are not recorded as zero.

## 7. Qualification receipt

Superseded for the final candidate by `HALYARD_QUALIFICATION_RECEIPT_20261208.md` and its rerun at
the final SHA (`scripts/release/qualify-candidate.sh`). Kept below as the record for cbe4604a.

Candidate SHA: **cbe4604a** (`integration/20261208` after #158, #160 and #161). 66a7c1da differs from
ee42bd6d only in five test files; cbe4604a adds the hybrid studio pipeline (#160: ledger reservation,
generation lifecycle, model table, final production gate) and the pilot media fixes (#161). Both
are marketing and core code; no migration, worker handler or web route changed.

| Check | Result |
|---|---|
| Full vitest suite on ee42bd6d, throwaway Postgres 16 with every migration applied from scratch, `HALYARD_REQUIRE_DB=1` (database suites cannot report green without a database) | 460 files, 5,427 tests: 5,422 pass, 5 fail |
| The 5 failures | v4 MomentCircuit boundary tests expected 400 for a malformed request; #150's generation gate answers 503 first when the switch is off. Route behaviour is the intended fail-closed design; the tests now hold the switch on (#158), and `killSwitches.test.ts` still pins the off path for all five routes. Rerun on 66a7c1da: 13 files, 85/85. |
| Typecheck, `tsc --noEmit` in each of 8 workspaces (web, worker, audit, core, db, marketing, render, ui) | all exit 0 |
| `npm run typecheck` (turbo) | could not run in a linked worktree: turbo invokes `pnpm install`, which refuses a `node_modules` symlinked from another checkout. Environment, not code; CI runs it on a clean checkout. |

| cbe4604a: `tsc --noEmit` in all 8 workspaces; vitest `packages/marketing` and `packages/core` | all exit 0; 236 files, 3,437 pass, 5 skipped. Tree verified identical to the tested merge. |

Not covered by this receipt: the hosted database (read-only checks only, section 3), any
provider call, Vercel and Railway builds, and the turbo pipeline on a clean checkout.
