# Halyard qualification receipt, 2026-12-08 (branch `release/qualify-20261208`)

Script: `scripts/release/qualify-candidate.sh` (reusable; run it from a worktree checked out at
the final candidate). Disposable Postgres 17.10 via `initdb` under
`/Volumes/T9/Halyard-media/_tmp/agent4/pg`, private port 55438, trust auth, roles `anon`,
`authenticated`, `service_role bypassrls`; `TEST_DATABASE_URL` set, `HALYARD_REQUIRE_DB=1`.
Postgres stopped and its data directory deleted on exit. No hosted database, provider, deploy or
token call.

**Final candidate: `<FINAL SHA - coordinator fills after merge into integration/20261208>`;
receipt for it: `<rerun scripts/release/qualify-candidate.sh at that SHA and paste the summary here>`.**

## Run 1: full, at 68d261b8 (integration cbe4604a + both docs merges + vocabulary fix + types + script)

| Step | Result |
|---|---|
| mig-fresh | PASS, 107/107 migrations applied from scratch in order, `ON_ERROR_STOP` |
| mig-release | PASS. 105 migrations to marker 20261208003309; every `momentcircuit_*` table set to no-forced RLS (production state) plus three synthetic shapes (RLS + policy, RLS no policy, RLS off); 53 tables, 52 RLS-enabled, 0 forced; then 150000 and 170000. relrowsecurity, relforcerowsecurity and every policy (name, cmd, roles, using, check) identical before and after; marker `20261208170000`; `publications_outcome_check` present; `publication_delete_attempts` RLS enabled and forced, a policy present, no grant to anon or authenticated. Negative control: appending `select public.apply_admin_rls();` to 150000 fails the check ("changed on 106 rows"). |
| types | FAIL then fixed: `packages/db/src/types.gen.ts` was hand-edited (joined lines) and missed the columns of 150000 and 170000. Regenerated in 4c6bc57b (additive only). CI's "Generated types are current" step would have failed. |
| vitest (2 forks) | 466 files, 5,473 tests: 5,464 pass, 9 fail, 0 skipped |
| tsc --noEmit | PASS in all 8 workspaces |
| lint (per package; turbo needs pnpm install) | FAIL in apps/worker (3 errors), packages/core (1), packages/marketing (8 errors, 14 warnings) |
| build-web | PASS, `apps/web` next build, 107 routes |
| build-worker | PASS. No build script exists (the Dockerfile runs `tsx`), so the check loads the handler registry: 35 handlers |

The 9 vitest failures:

- `packages/db/src/__tests__/envDocumented.test.ts`: `DECK_WORK_DIR` (read by
  `packages/marketing/src/rfDecksRun.ts`) missing from `.env.example`. Real; fixed in 67c94c47.
- `apps/worker/src/verifyFeature.test.ts`, 8 tests: `browserType.launch: Executable doesn't exist
  ... chromium_headless_shell-1234`. Environment: the shared Playwright cache was being
  reinstalled by another process during the run; the same file passed 100% on the focused rerun
  with the browser present. Not a code defect.

## Run 2: after fixes, at 9ad2786b

- mig-fresh, mig-release, types: PASS (same numbers as above).
- tsc: PASS in all 8 workspaces. Lint: PASS in all 8 workspaces (`--max-warnings=0`).
- Focused vitest on every touched or failed file (12 files: envDocumented, verifyFeature,
  publicationControl (worker), publicationControlCli, legacyScoreReaders, handlerCoverage,
  ledgerReservation, knowledge, generationJobs, artImage, pourBeatSound, ownerAttestation):
  134/134 pass.
- The full suite was not repeated after the lint commits (imports, dead locals and `no-console`
  pragmas only; tsc clean). The final-candidate run replaces this.

## Known exception CI will see: root `eslint .`

CI's lint step is `pnpm exec eslint .` at the root, wider than the per-package `src` scripts. On
9ad2786b it reports **23 errors** (131 warnings), every error in
`packages/marketing/video/` Remotion compositions added by this integration (OnionCut, PipEgg,
PipPourEditorial, PopStory, RfNumberDeckV4, RfProduct, RfStills, RfWideImage, choreo/drop):
unused variables, `prefer-const`, `no-useless-assignment`, and six `no-irregular-whitespace` in
RfWideImage line 54 (likely intentional typographic spaces in on-screen text). Not changed here:
they are render code that needs a frame check after any edit. Owner of the creative compositions
fixes them, or CI's lint step stays red.

## Behaviour qualification (task 5): tests that cover each

| Behaviour | Tests (all ran in run 1 and passed) |
|---|---|
| Operator identity | `packages/core/src/operatorAuthority.test.ts` (named actor; CLI key + actor; web sign-in; unforgeable authority), `apps/worker/src/publicationControl.test.ts` "operator authority on both paths", `scripts/publicationControlCli.test.ts`, `apps/web/src/lib/serverActionAuth.test.ts`; worker identity read before claim: `apps/worker/src/identityRefresh.test.ts` |
| Typed publication outcomes | `publicationControl.test.ts` "worker writes the typed outcome" and "A: operator reconciliation of an unknown outcome"; `packages/db/src/__tests__/typedOutcomeMigration.test.ts` (backfill, idempotence, rollback) |
| Deletion authorization | `packages/core/src/publicationDeletionAuth.test.ts`; `publicationControl.test.ts` "B: signed, single-use deletion (X first)" incl. ambiguous outcome, and "no bulk or automatic deletion anywhere" |
| Replacement linkage | `publicationControl.test.ts` "C: replacement linkage" |
| Metrics scheduling | `apps/worker/src/metricsWindows.test.ts` (5 windows, dedupe keys, unavailable reasons, reconcile path, and now the capability row), `packages/core/src/scoring/metricWindowsPlan.test.ts` (anchored to verified time) |

Gaps: no test drives the web gallery reconcile/delete server actions end to end through a signed-in
browser; the X `DELETE` is exercised only against a faked adapter (rate limit and cost unknown);
Instagram/Threads reconciled posts stay metrics-unavailable (shortcode, no media id).
