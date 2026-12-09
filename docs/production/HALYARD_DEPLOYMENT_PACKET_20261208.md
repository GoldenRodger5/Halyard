# Halyard deployment decision packet: integration/20261208

Prepared 2026-12-08 by the root coordinator. Status: OWNER APPROVAL PENDING. Nothing in this
packet has been executed. Publishing, generation and token refresh stay OFF through every step.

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

## 5. Rollback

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
- `provider_capabilities.method` allows `live_api`, `dry_run`, `manual`; `reconcileDelivery`
  writes `real_publication`. Decide the vocabulary before the first reconciliation.
- X API rate limits and per-call cost are not in the repo; document them before scheduled
  X publication or deletion is used.
- Instagram and Threads permalinks use shortcodes, so metrics for manually reconciled posts on
  those platforms stay `unavailable` until a media-id lookup exists. They are not recorded as zero.

## 7. Qualification receipt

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
