# Final worker production receipt — December 7

This supersedes the preflight HOLD below. PR131/132 promoted the reviewed capture fix normally, exact runtime097a80c6471e33bd259be254eb5515ccd80d22ec/tree5ce3938a8e769d5c57aa52b2aa5513d18c42dc7a. Verceldpl_E2hmGGKdqiL7PfbSsysijUC2zctM READY and actual HTTP/schema/auth checks pass.

The connected Railway API supports an exact Git commit pin, resolving unavailable CLI upload without changing account permissions. After independent root review and freshflags/zero-inflight guards, a single existing-production environment patchf03b86c7-45f9-4248-9bde-dd9cae944f54 staged sourceGoldenRodger5/Halyard@main097 and HALYARD_TOKEN_REFRESH=off. Readback had only four source leaves (repo/branch/commit and empty image normalization) plus that one variable, no destructive/shared/resource/other-environment change. One atomic accept triggered deployment5ca3f97c-ba8e-4959-99ea-ce56301dec60, now SUCCESS. Actual build loaded apps/worker/Dockerfile; actual fresh DB heartbeat reports097a80c6471e,RAILWAY_GIT_COMMIT_SHA,schema03309. Source commit pin disables ongoing branch-push deployments. No new service/domain/volume/automation. Existing railway.json still supplies Dockerfile settings; platform build/deploy/one-replica/volume/domain settings and prior variable-name set match exactly, only the off variable added. No pending patch remains.

Before/after runtime credential fingerprint86b198a5869c3f79ad9a97440e81fc80 matches, paid agent count417/spend reservation count33 unchanged,0publications. generation/publishing remainfalse, dailybudget1.00, no alert recipient, retentionnull. Existing scheduler may perform nonpaid observation/local bookkeeping; no manual queue mutation or paid/browser/posting canary was used. Natural token-refresh disabled readback is preserved in the finalreceipt. Old image e8b8ccf7-c281-480a-ad16-a754d5af84d8 remains available as an archive/platform rollback capability only. It is not a qualified hot rollback: that image lacks the new verifyOnly credit guard, and generation_enabled=false does not block capture jobs. Keep the safe current097 pin. If rollback is required, first stop/suspend worker claims and verify zero in-flight jobs, preserving HALYARD_TOKEN_REFRESH=off and generation/publishing false. Do not resume an older image until compatibility with schema03309 and no-credit verifyOnly protection are qualified, or use a reviewed forward fix based on097. Compatible forward schema remains; do not reverse migration history. Original web rollbackdpl_AMqvCSyEMDQGbxJ6Vmh7agdHyNhd and immediatepriordpl_C85rykvLVvivpD4BUYsMPyKMFbc3 preserved.

API/stage/guard/build/heartbeat/fingerprint/HTTP records: `/Volumes/T9/Developer/Builds/halyard-reconcile-20261207/railway-atomic-release-receipt.json`, `railway-final-runtime-receipt.json`, `web-capture-release-smoke.json` and `final-checkpoint.json`. Current docs-only checkpoint commits do not require a worker rebuild because the runtime pin is explicit. No new full-suite claim;28/28 focused capture checks and20/20 strict migration checks supplement the preserved earlier full attempt/recovery. Production release grants no human creative approval, social posting, spending or new account permissions.

---

# Worker release preflight — December 7

The web release PR130 merged normally asadeb27f493b7be3466925a047d1590abf1e2dd03 (treea4954215f2b4abfccb27166b8ac26d88ebe62865). Vercel productiondpl_C85rykvLVvivpD4BUYsMPyKMFbc3 is READY; actual health200 reports that commit, reachable DB/correct pooler. Signin200, anonymous / and /floor redirect307 tosignin, OAuth start307 without provider action. /studio and guessed API path404 were not auth proofs. Previousdpl_AMqvCSyEMDQGbxJ6Vmh7agdHyNhd remains rollback. Hosted marker03309/history582 verified; all581 predecessor history rows preserved.

**Worker replacement remains HOLD.** Railway last successfulNov18upload e8b8ccf7-c281-480a-ad16-a754d5af84d8 remains untouched. No source connection/automations. Installed CLI is unauthorized, so no tracked-source upload has occurred. Connecting Git would create ongoing deployment behavior and needs concrete separate review. No source/config/account/queue mutations are inferred from this preflight.

Fresh aggregate proof: generation_enabled=false, publishing_enabled=false, dailybudget1.00; zero running jobs, queued198generate/18build_product_brain/1verifyOnlycapture (not yet due), zero publications,4 activeproducts. These hosted counts are separate from the preserved local53 creative drafts. Actual hosted claim_next_job excludes eight paid kinds when generation_enabled=false, including generate/brain. Actual source poller invokes that claim before handler and reserves paid work atomically before providers. Existing scheduled refresh_tokens can rotate stored accounts despite those flags;5 access-token/3 refresh-token presence counts, no values read. OAuth variable-name-only preflight (valuesRedactedtrue) has38 names and **no HALYARD_TOKEN_REFRESH override**. Existing supported HALYARD_TOKEN_REFRESH=off would stop refresh before DB reads, but has not been set. No publication approval key present, so exact owner publication defaults deny.

## Bounded capture fix

Actual queued verifyOnly/adapt_and_reveal formerly launched the browser/runFlowChain before the later verifyOnly return. That flow declares consumesCredittrue, so verification could spend a product credit. New owning-handler guard checks root, its prerequisite and direct dependent stages (the actual runner sequence) before reading credentials/browser/site access. A credit-consuming verification explicitly logs skipped and returns without a verification record. Ordinary real capture remains unchanged; no new permission is introduced. Meaningful real-handler tests assert no credential query/browser/flow runner for the actual job, prerequisite and dependent credit cases, and preserve ordinary capture/noncredit browser boundaries. Combined existing retry/setup tests28/28 pass,0skip; worker typecheck/changed lint/diffcheck pass. Initial test fixture type error was corrected with a complete Job fixture, raw output preserved. Source fix is not yet deployed.

## Actual immediate scheduler behavior

Startup invokes scheduler immediately and each60seconds. It can enqueue jobs even while generation/publishing are false. No global supported no-claim startup mode exists. The table describes code paths, not live execution approval.

| Scheduled kinds | Current boundary and side effect |
| --- | --- |
| refresh_tokens | **HOLD:** real account-token rotation; existing off override absent. No account mutation authorized. |
| capture | New verifyOnly guard skips credit-consuming chain before browser; explicit real captures still require their existing authorization. |
| detect_release | Plain homepage/GitHub read; local version/stale metadata; queues verifyOnly capture, now guarded. |
| plan_editorial | Reads generation_enabled and returns early whilefalse; delegated generate also frozen at claim. |
| collect_attribution, collect_app_store | Apple reports/API reads or no-op without credentials; local observation storage, no purchase/publication. |
| digest_email | daily_digest_enabledtrue but alert_recipient_presentfalse; transport cannot send, records local notification. Never add recipient/provider implicitly. |
| purge_logs | log_retention_daysnull: no deletion. |
| mark_stale_assets | Local stale-asset metadata, no media deletion. |
| collect_watch_terms, collect_signals, collect_reviews | Configured Pinterest/Reddit/RSS/AppStore reads plus local observations; no model generation/social post. External collection is not human publication acceptance. |
| draft_newsletter | Deterministic existing-post composition, pending approval only; sending is separate, not scheduled. |
| reconcile_schedule | Local reschedule/expiry/orphan reconciliation; may enqueue publish, whose false kill switch/exact owner gate blocks provider side effects. No scheduled/approved content in current aggregate. |
| verify_feature | Current dueclaims0; future stored replay uses heuristic checkFlowSafety, not proof of no product credit for arbitrary future steps. Do not manufacture a replay qualification. |
| score_performance, learn_from_performance, build_account_intelligence, cluster_rejections | Stored data/arithmetic/upserts; no model/provider calls. |
| collect_product_evidence | Existing configured HTTP/Git/connector evidence reads; local evidence storage; chained paid brain remains frozen at claim. No new connector/provider qualification inferred. |

No paid capture canary, real token refresh, email, posting, queue cleanup, account/config flag change or worker deploy was run. Exact raw aggregate/name-only evidence, actual claim body, capture patch/tests, hosted receipts and web smoke live in `/Volumes/T9/Developer/Builds/halyard-reconcile-20261207/`. Next: review the bounded source fix and exact existing token-refresh isolation before any worker source replacement; retain all data/queued jobs.
