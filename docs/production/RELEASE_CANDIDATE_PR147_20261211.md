# Release candidate: PR #147 (`fda617d3`), reconciled and gated, 2026-12-11

Status: PREPARED, NOT EXECUTED for production. No migration, deploy, secret change, switch change, publication or provider call was made. The clean full gate for `fda617d3` has PASSED (section 3). Nothing here is owner approval; each step in section 4 still needs the owner's explicit go.

Supersedes for SHA and ordering: `HALYARD_DEPLOYMENT_PACKET_20261208.md` (names `cbe4604a`), `HALYARD_QUALIFICATION_RECEIPT_20261208.md` (ran at `68d261b8`, final SHA blank), and the "Coordinator note" in `RELEASE_READINESS_20261209.md`. Those stay as history; where they disagree with this file, this file wins.

## 1. The exact candidate, separate from PR #165

| Item | Value (git, read 2026-12-11) |
|---|---|
| Candidate (PR #147) | `integration/20261208` head `fda617d3779d114fe6bbca83dce9dd94b62f5c9e`, base `main` `5ffd2216`; 336 files, +29,630 / -754 |
| Database change | exactly `20261208150000_halyard_metric_windows_and_families.sql` and `20261208170000_halyard_typed_publication_outcome.sql` |
| PR #165 | `creative-hybrid-proofs-20261208` head `5280e6c6` (stacked: `fda617d3` is its ancestor, 24 commits ahead) |
| #165 beyond #147 | `packages/marketing` (32 files), `docs/campaigns` (11), `packages/core` (9), `docs/production` (3), `scripts/brand-dry-run.ts`, `docs/STATUS.md`. **No `supabase/migrations`, `apps/web` or `apps/worker` file** (`git diff --name-only fda617d3 5280e6c6`). |
| This pass's code (`campaign/qualify-20261211`, off #165) | `packages/core/src/campaignImport.ts` and `campaignManifest.ts`; creative lane only. `apps/worker` imports `@halyard/core`, so a worker built from #165 would carry it. **Build and deploy from `fda617d3`, never from #165.** |

Consequence to state plainly: the importer in section 5 is NOT in the candidate. The first X canary (no link) does not need it. Any link-bearing placement does, so it must ride a later, separately qualified merge.

## 2. Reconciliation of the packet and the receipt

| Claim in the older documents | Reconciled |
|---|---|
| Packet pins `cbe4604a`; receipt ran `68d261b8` | Both stale. Candidate is `fda617d3`; 53 files differ from `cbe4604a`, including worker code. Only a gate run on `fda617d3` counts (section 3). |
| Packet 4a/5a: old worker `5ca3f97c` is a safe fallback | Withdrawn. After the migrations the old worker's `learn` upsert (`handlers/learn.ts`) breaks on `learned_insights_unique_idx`. **Forward-fix only; never resume the old worker.** |
| Packet: "28 `momentcircuit_*` tables unchanged" | Receipt run measured 53 `momentcircuit_*` tables (52 RLS-enabled, 0 forced). Compare the SET of names plus `relrowsecurity` / `relforcerowsecurity` before and after, not a count. |
| Packet step 3: "merge deploys Vercel" and implies the worker follows | Do not assume a merge deploys both. Section 4 deploys the worker and the web as two explicit, separately verified deployments, then merges. |
| Receipt run 2 (2026-12-08, 20:28 ET): 107/107 migrations, 53 tables unchanged, types identical, 5,495/5,495, tsc, lint, builds | Real and useful, but the script recorded the tree as **DIRTY**, so it does not prove the committed candidate. Treat as a rehearsal, not a qualification; superseded by section 3. |
| Coordinator read 2026-12-09 07:0x UTC: schema `20261208003309`, worker `097a80c6`, 198 `generate` + 18 `build_product_brain` queued | Not re-read in this pass (no runtime read was authorised). Re-read in step 0 before anything else. Queued paid-kind jobs stay frozen only while `settings.generation_enabled` is false. |
| Approval key | `HALYARD_PUBLICATION_APPROVAL_KEY` must be the SAME value in Vercel production and the Railway worker; a mismatch makes every web-signed approval fail at the worker. Prove presence and length, never the value (section 4, step 9). |

## 3. The clean gate: PASSED on `fda617d3` (2026-12-11)

Run from a fresh detached worktree at exactly `fda617d3779d114fe6bbca83dce9dd94b62f5c9e` (0 dirty files at start; tracked tree identical at the end: `git diff` empty), `scripts/release/qualify-candidate.sh`, nice 10, under `/tmp/heavy-halyard.lock` and the script's own shared lock, started when the 5-minute load was 19.8 and no RecipeFix lock existed. Logs: `/Volumes/T9/Halyard-media/_tmp/agent4/logs-fda617d3/` (`summary.txt`). Exit 0.

| Step | Result |
|---|---|
| postgres | PASS 17.10, disposable, private port |
| mig-fresh | PASS 107/107 from scratch |
| mig-release | PASS 105 pre-release migrations, then 150000 + 170000; 53 `momentcircuit_*` tables (52 RLS-enabled, 0 forced) unchanged; marker `20261208170000`; outcome check present; `publication_delete_attempts` RLS enabled and forced, policy present, no anon/authenticated grant |
| types | PASS `types.gen.ts` identical to the from-scratch schema |
| vitest | PASS 5,495 tests / 468 files / 1,592 suites: 5,495 pass, 0 fail, 0 skipped |
| tsc | PASS in all 8 workspaces |
| lint | PASS in all 8 workspaces (`--max-warnings=0`) |
| build-web | PASS `next build`, 107 routes |
| build-worker | PASS handler registry loads, 35 handlers |

Two honest notes. (1) The script printed `DIRTY tree`: it checks at the END, and the suite itself writes two untracked, hash-named files `apps/web/public/dev-assets/audio-5b0aff1db94f1661.mp3` and `audio-70c5be5aef8a47b5.mp3`. Both are byte-identical (same sha256) to the two untracked files already sitting in the `halyard-bypass-20261208` worktree, so they are deterministic test output, not a source change; no tracked file differs. This very likely also explains the "DIRTY" label on the 2026-12-08 run. (2) A first attempt the same day was INVALID and is not counted: the fresh worktree had no root `node_modules` link, so types, vitest, tsc and lint failed to start (Cannot find module). Its logs are kept at `.../agent4/logs-fda617d3.run1-invalid-no-root-node_modules`. The passing run is the second.

This qualifies the committed candidate for the code and migrations only. It does not touch production: nothing was deployed, migrated or published, and the production state in section 2 is still the coordinator's 2026-12-09 read.

## 4. Exact safe deploy sequence (after the gate is green and the owner says go; migration permission was declined 2026-12-08 and is not assumed)

0. **Read-only pre-flight.** `git rev-parse origin/integration/20261208` equals the gated SHA. Hosted: `schema_version = 20261208003309`; `publications` and `learned_insights` row counts (expect 0, else stop and re-plan); every account `publishing_enabled = false`; `generation_enabled` as found; Railway and Vercel `HALYARD_TOKEN_REFRESH=off`; record the `momentcircuit_*` fingerprint (names, RLS, forced RLS, policies) and any unrelated Moment Circuit fingerprint.
1. **Authorise** (owner, in writing, naming the SHA and the two migrations).
2. **Zero running jobs:** `select count(*) from jobs where status = 'running'` = 0. Otherwise wait; never signal a mid-job worker.
3. **Suspend the worker** (remove the active Railway deployment of service `8119f081`); after 3 minutes no `worker_heartbeats` row is newer than the removal and `running` is still 0.
4. **Migrations, scoped and in order:** `20261208150000`, then `20261208170000`, through the owner-approved hosted path only (no SQL tool or connector bypass). Verify: marker `20261208170000`; `publications_outcome_check` exists with the six outcomes; `publication_delete_attempts` has RLS enabled and forced; the Moment Circuit fingerprints from step 0 are byte-identical.
5. **Deploy the new worker explicitly from the gated SHA** (Railway deployment from that commit). Verify by behaviour: heartbeat `schemaVersion = 20261208170000` and the candidate release; no job failures for 15 minutes; `HALYARD_TOKEN_REFRESH` still `off`.
6. **Deploy the web explicitly from the same SHA** (Vercel production). Verify: release-status panel expected = actual; a bootstrap route without the render secret answers 401/403; the reconcile page loads.
7. **Merge PR #147** only after 5 and 6 are verified, so `main` equals what runs. (If the merge produces a different tree than `fda617d3` for any non-docs file, stop: that is a different candidate.)
8. **Disabled-switch checks:** all `publishing_enabled = false`, token refresh off, `generation_enabled` as found, zero `publications` rows, no outbound provider call in worker logs.
9. **Approval key as its own later owner step** (not part of this deploy; a Railway variable change redeploys the worker, so pick a quiet moment): the same 32-byte-or-longer value into Vercel production and the Railway worker via the pattern in `docs/DEPLOY.md:157-158` (generated, piped, never echoed, then unset). Prove presence and length by name only.
10. **Failure handling:** forward-fix from the deployed SHA or a new forward migration; never edit `150000`/`170000`, never roll the web back (it reopens the bootstrap gaps), never resume the old worker; `HALYARD_TYPED_OUTCOME_ROLLBACK_20261208.sql` only on an explicit owner decision.

Generation, publication and token refresh stay OFF throughout.

## 5. First X text canary (prepared, NOT sent; only after explicit publication approval)

| Field | Value |
|---|---|
| Account | X `@Recipe_Fix` from the August 2026 registry. **Not live-verified**: a fresh signed identity readback (under 5 minutes) is part of the approval, and the worker re-reads `GET /2/users/me` immediately before submission and compares account id, platform, handle, provider account id, platform user id field by field. |
| Placement | `rfv1-w2-x11:x:text` (no link, no media, not product-led; second-reviewer 9.5 on a rewrite whose original scored 5.5) |
| Copy (258 chars) | `Double the width, quadruple the pan. A 12 in round pan has about four times the area of a 6 in round: 113 square inches against 28. The size printed on a pan is its diameter. Batter cares about area, so at the same depth it needs about four times the batter.` |
| Copy sha256 | `49e984b5f19da21e1f9a00baa22bc5f06b5ea53fc96b88c7a5ada1b5a71c95ba` |
| Qualification (changed 2026-12-11) | **`review_required_current_bytes`** (blocker `CURRENT_BYTES_UNVERIFIED`): the 9.5 is a second-reviewer text score that is not hash-bound to this exact string. Before the canary, either an independent reviewer scores THIS exact string and the result is recorded against its sha256, or the owner states in writing that they accept the unbound score. The earlier wording "already qualified" no longer holds. |
| Slot | one exact UTC time, chosen by the owner, at least 30 minutes after the approval steps; not chosen here |
| Link / attribution | none, so no UTM decision is needed |

Rules, all enforced in code: one exact account, copy and UTC slot in one owner-signed snapshot (`publicationApproval.ts`); any change to copy, account or time invalidates the approval; a unique `(content_item_id, account_id)` claim row is written before submission and KEPT after an ambiguous answer; a 5xx or timeout is never retried (outcome `unknown`, `needs_reconciliation`, item left `publishing`); the owner looks at the account's own timeline and records exactly one typed outcome (`published` with the real permalink, or `not_published`) via `scripts/publication-control.ts`; then re-disable `publishing_enabled`. Deleting needs the single-use signed `authorize-delete` (10 minutes). Cost about $0.015; X delete cost and rate limit are unknown in this repo.

## 6. Later platform canaries (each separately approved; none authorised)

Instagram (carousel or Reel), YouTube Shorts and TikTok each need: their own exact-snapshot approval over every file hash and the copy, a fresh identity readback, the per-platform preflight in `DISTRIBUTION_QUALIFICATION_20261208.md`, the platform's AI-generated label set for synthetic voice (listening gate cleared by the owner), a qualification of `qualified_pending_human_review` on the exact bytes, and a verified public media URL whose bytes hash-match. **TikTok stays manual upload or sandbox draft only** until the app leaves sandbox. Link-bearing placements additionally need the importer from `campaign/qualify-20261211` deployed first, so the final link is minted before the snapshot (`packages/core/src/campaignImport.ts`).

## 7. Metric windows (read from code)

- Windows: 1 h, 6 h, 24 h, 72 h, 7 d (`METRIC_WINDOWS_HOURS = [1, 6, 24, 72, 168]`, `scoring/metricWindows.ts`); only 24 h, 72 h and 7 d score and learn.
- Three families, never summed: attention (impressions, reach, views, watch time), loyalty (saves, shares, follows, comments), acquisition (link clicks, profile visits, attributed sessions) (`scoring/families.ts`).
- **Unavailable is not zero.** A window that could not be read is recorded in `post_metric_unavailable` with a reason; `null` is "not reported", `0` is "reported zero". The importer's join returns `no_data` with a null row for a placement PostHog returned nothing for (`joinAttributionToCampaign`).
- No claim of actual social distribution, autonomous model qualification or customer acquisition until real post-publication evidence exists.

## 8. Not done here

Any runtime read, any migration, deploy, secret, switch or publication step; the independent review of the x11 string; live account identity readback. Owner-only: migration permission, deploy go, the approval-key step, the canary slot and publication approval, the legacy acceptance review for hybrids A1/B1, listening to the audio.
