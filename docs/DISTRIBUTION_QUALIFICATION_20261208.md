# Distribution qualification, 2026-12-08

Read-only code trace of the publish path for the seven adapters. Nothing was published, scheduled, uploaded, refreshed or written. No provider call was made. The only network call was one unauthenticated `GET /api/health` on the production web app (documented as unauthenticated and side-effect free in `apps/web/src/app/api/health/route.ts`). Runtime tests were not run (no `node_modules` in this worktree; a read-only trace was the brief).

Tags: VERIFIED = read in code at this commit. UNVERIFIED = needs a live call or a DB read that was out of scope.

Baseline (per STATUS/CANON, not re-checked): `generation_enabled=false`, `publishing_enabled=false`, `HALYARD_TOKEN_REFRESH=off` on the Railway worker, 53 drafts, 38 placements, 0 publications.
Health at trace time (VERIFIED, one GET): `oauth` = x, instagram, threads, youtube `primary`; tiktok `sandbox`; pinterest, bluesky `missing`. Release commit reported `694e32d42744`, which differs from the 097a80c pin in CANON (docs-only commits since, UNVERIFIED).

## 1. Where a placement becomes a post (VERIFIED)

Single choke point: `publishHandler` in `apps/worker/src/handlers/publish.ts`. The only enqueue sites of a `publish` job are:
- `apps/web/src/app/(studio)/gallery/actions.ts` lines ~322 and ~822 (approve when already due, retry),
- `apps/worker/src/handlers/reconcile.ts` ~85 (`publish_now` for any due item in approved/scheduled/pending_approval/draft),
- `scripts/first-contact.ts` (calls `publishHandler` directly, same handler).

Order of gates inside `publishHandler` (all before any provider byte leaves):
1. Kill switch: `select publishing_enabled from settings` then `throw PublishingDisabled` (line ~174). Default in schema is `false` (`supabase/migrations/0008_settings_and_health.sql`).
2. Item status must be `approved|scheduled|publishing`, else it logs and returns.
3. Studio imports need a typed owner qualification audit row (`studio_source_qualified`), else `PermanentJobFailure`.
4. Signed exact-bytes owner approval: `requireOwnerPublicationApproval` against the latest `publication_owner_approved` audit row, signed with `HALYARD_PUBLICATION_APPROVAL_KEY` (`packages/core/src/publicationApproval.ts`). Absent key or absent row means refusal. "Approved" status alone cannot publish.
5. Audio provenance (`audioIsPublishable`), duplicate pre-flight, account `disabled|error|pending_auth`, `draft_only` handover to `awaiting_manual_publish`, missing credential, routing scope equality (`RoutingViolation`), AI disclosure (`disclosureSatisfied`), link reachability (`publishableBaseUrl`).
6. Signed account identity readback (`social_accounts.rate_limit_config.publication_identity`) must match account, handle, provider id; media bytes re-read and SHA-256 compared to the approval snapshot (`requireUnchangedPublication`).
7. Studio imports additionally: public delivery bytes re-fetched and hashed, and the transport MUST be `unified` with a `provider_user` scoped identity and a live `fetchPublicationReadback` against Blotato (line ~614). A direct-OAuth account cannot publish a Studio import at all.
8. Claim row inserted into `publications` (unique `(content_item_id, account_id)`), then `adapter.publish`.

Consequence for the 53 drafts and 38 placements: they are Studio imports (`category 'studio_import'`, `apps/worker/src/importStudio.ts`). Their only possible route is Blotato (unified). The `oauth primary` health values describe direct apps and are irrelevant to them. What matters is the Blotato account map, the `provider_capabilities` row for `blotato`, and `BLOTATO_API_KEY` (presence not checked here).

Transport selection: `adapterForAccount` (`packages/core/src/adapters/index.ts`). Unified refuses unless `canPublish` finds a verified capability for that platform (`adapters/unified/capabilities.ts`); first-contact can bypass "unverified" only when `workerId === 'first-contact'`.

Media specs actually enforced at publish time are few. `aspectRatios`, `supportedFormats` and most `video`/`image` constraints are declarative metadata used by planners (`campaigns/planner.ts`, `channels/postTypes.ts`, `platform/capability.ts`); `publish.ts` does not call `runAllGates` or check format support. `checkFinish` (hook timing, link in caption) only records a warning in `qc_results`. Caption limits: `composeCaption` (`adapters/types.ts` ~428) truncates silently to `maxChars`; Bluesky and YouTube re-check.

## 2. Per platform: path, limits, behaviour for a 1080x1920 30 s MP4 and a 1080x1350 carousel

Direct adapters live in `packages/core/src/adapters/<platform>.ts`. For Studio items substitute the Unified adapter (`unified/blotato.ts`), which POSTs `mediaUrls` plus a `target` to Blotato `/posts` and returns a submission id settled by `reconcile_delivery`.

| Platform | Caption / media limits in code | 1080x1920 30 s MP4 | 1080x1350 carousel | Gaps |
|---|---|---|---|---|
| X | 280 chars, 2 tags, video 1 to 140 s, 512 MB; link goes in a first reply ($0.20 vs $0.015) | Direct: one `POST /2/media/upload` form upload with `media_category=tweet_video`, no chunked INIT/APPEND/FINALIZE, no processing poll. UNVERIFIED that this accepts a 30 s video. Unified: sent as `mediaUrls`; link-reply posts are refused on unified. | `supportedFormats` has no carousel, yet every attached asset is uploaded and all `media_ids` are sent. X caps at 4 images; no count check. | No real video rehearsal; alt-text lost on unified. |
| Instagram | 2200 chars, 8 tags; Reel 5 to 180 s; carousel 2 to 10 | Reel container, polls `status_code` to FINISHED (5 min ceiling), then `media_publish`. `is_ai_generated` set on Reels. Most complete path. | Child containers, `assertUniformAspectRatio`, parent container, publish. Parent/children are not polled before publish; AI label not sent for carousel or image; PNG vs JPEG not checked. | Meta App Review state unknown. Rehearsed for Reels only. |
| Threads | 500 chars, 3 tags; video up to 300 s; carousel 2 to 20 declared | Container `VIDEO` then `threads_publish` immediately; no wait for processing (Instagram has one, Threads does not). Likely transient failure or retry. | Direct adapter uses `assets[0]` only: a 5-card carousel would silently post one image. | Silent truncation is the worst gap in the set. |
| YouTube | 5000 char description, 100 char title, 5 tags; Shorts rule `height >= width && <= 180 s` | Resumable upload (8 MB chunks), classified as a Short, `#Shorts` appended, `validateYouTubeUpload` blocks bad specs. Direct is private unless `capability_state === 'live'`. Unified hard-codes `privacyStatus: 'public'` (`blotato.ts` ~143). | Not supported (video only); fails at validation. | Only platform with a real end-to-end proof: a private upload succeeded 2026-08-28 (`docs/PLATFORM_STATE.md`, now 3 months stale). |
| TikTok | 2200 chars, 5 tags, video 3 to 600 s, 9:16 only | Direct: `PULL_FROM_URL` from the verified `/media/<id>` origin; needs creator panel, privacy chosen, music confirmation; `validateTikTokPost` re-run; sandbox app forces SELF_ONLY. No code calls `fetchStatus`, so the worker records "published" the moment the request is accepted, with `platform_post_id = publish_id` (not a video id). Unified: defaults `privacyLevel` to `PUBLIC_TO_EVERYONE` when no options are set; capability `publishesPublicly=no` makes it a draft. | Direct adapter requires a video asset and throws for a carousel despite declaring carousel support. Unified sets `autoAddMusic` for carousels. | Status poll missing; `/status/fetch/` exists but is never called. Sponsored route below. |
| Pinterest | 500 chars, no tags; video 4 to 900 s; 2:3, 1:1, 9:16 | Video branch sends `source_type: video_id` with `media_id: asset.id` (a Halyard UUID, not a Pinterest media id; no media upload step). Treat as unimplemented. | Pins the first image only; 4:5 is outside the declared ratios but unchecked. | `oauth` is `missing`. Board id required. |
| Bluesky | 300 graphemes; images only, 1 MB per blob, max 4 | A video item posts as TEXT ONLY: video assets are filtered out and no error is raised. | First 4 images, rest dropped silently; a PNG over 1 MB fails permanently (no recompression). | `oauth` is `missing`; unified route also not connected. |

Items missing or untested across the set: no rehearsal exists for Pinterest, Bluesky, TikTok or any carousel (`apps/worker/src/rehearsals.test.ts`, `packages/core/src/adapters/rehearsal.test.ts` cover Reel, X, Threads, YouTube only); no test covers a multi-asset carousel through the Unified adapter; `collect_metrics` and `collect_comments` use `getAdapter` plus the account's own token, so unified-transport publications (no stored token) are skipped with "no stored credential" (`apps/worker/src/handlers/index.ts` ~100 to 150). The measurement loop would be blind for exactly the Studio items.

## 3. Do the OFF switches actually block publishing?

VERIFIED blocks:
- Publishing OFF: `publishHandler` first statement, plus `PublishingDisabled` (`publish.ts` ~174). Tested in `apps/worker/src/approvalBoundary.test.ts` ("the kill switch is authoritative"). The studio readiness page and `/master/system` toggle the same row (`apps/web/src/lib/studio/readiness.ts`, `master/system/actions.ts`).
- Generation OFF: `generate.ts` ~781 and `editorialCycle.ts` ~222 read `generation_enabled` and stop.
- Token refresh OFF: `tokenRefreshDisabled(env)` returns early in `refreshDueTokens` (`packages/core/src/accounts/refresh.ts` ~173), before any query.
- Lean lane: `pnpm mk publish --live` throws "Lean live publication is disabled" (`packages/marketing/src/publish.ts` ~137); the non-live path only exports.

Paths that do NOT consult the switches (flag these):
1. `apps/web/src/app/api/internal/momentcircuit/v4/blotato-tiktok/route.ts`, action `publish`: calls Blotato `POST /posts` directly. Guard is only the `x-momentcircuit-render-secret` header plus request validation (sponsored flag required, schedule 1 min to 24 h out, https media URL). It never reads `settings.publishing_enabled` and writes no `publications` row. It belongs to the Moment Circuit lane, but it is a live post path that survives the global OFF. Reachable only with that secret.
2. Manual operator scripts that call `adapter.publish` directly: `apps/worker/scripts/tiktok-selfonly-test.mts`, `youtube-private-test.mts`, `youtube-variant-test.mts` (the second documents "calls the adapter directly rather than flipping `publishing_enabled`"). They need DB and token access on the machine running them, are SELF_ONLY / private by construction, and are not reachable from the worker or web.
3. Token refresh OFF is not honoured in `refreshAccountToken` (`publish.ts` ~930 to 960, the mid-publish 401 retry). It only runs after the publishing gate has already passed, so it matters only after activation, on direct-transport accounts.
4. The Vercel cron `/api/cron/refresh_tokens` (`apps/web/vercel.json`, daily 04:00, `CRON_SECRET`) calls the same `refreshDueTokens` with the WEB process env. The OFF setting is evidenced only for the Railway worker. UNVERIFIED whether `HALYARD_TOKEN_REFRESH=off` exists in the Vercel project env (name-only check by the owner); if absent, the cron can refresh and rotate tokens daily.
5. `reconcile_schedule` (`apps/worker/src/handlers/reconcile.ts`) runs regardless of the switches. With publishing OFF it only enqueues `publish` jobs that then fail on the gate; it can also `expire` or `reschedule` items whose `scheduled_at` has passed, changing draft state. Check no preserved draft has a past `scheduled_at` before the next reconcile tick (UNVERIFIED).

### Bypass paths closed on `security/bypass-gates-20261208`

- Path 1 (`blotato-tiktok` publish) was already gated by `publishingGate`; that gate now lives in `apps/web/src/lib/switchGates.ts` with a `generationGate` beside it.
- Path 2: `tiktok-selfonly-test.mts`, `youtube-private-test.mts`, `youtube-variant-test.mts` and `scripts/verify-provider.ts --publish / --verify-platform` call `assertPublishingOn` (`packages/core/src/accounts/switches.ts`, the query `publishHandler` runs, which now uses the same helper) and refuse when publishing is off. Read-only and rehearsal scripts are unchanged.
- Also gated by the switches: the nine MomentCircuit routes that call OpenAI directly (generation), Content Rewards cloud `submit` and the v2 bridge `join` / `submit` (publishing).
- The two bootstrap routes (`momentcircuit/bootstrap`, `content-rewards/bootstrap-once`) were unauthenticated; they now require `x-momentcircuit-render-secret`.
- `verify_feature` skips any replay whose steps would run a paid RecipeFix action (adapt, generate, refine, rescale) unless `HALYARD_VERIFY_PAID_ACTIONS=on` (default off). The claim keeps its status.
- Paths 3 and 4 were already closed in the base (`publish.ts` mid-publish refresh and `/api/cron/refresh_tokens` both honour `HALYARD_TOKEN_REFRESH=off`). Path 5, `reconcile_schedule`, is unchanged and still open.

## 4. Go / no-go for a future, owner-approved, bounded activation

| Platform | Call | Why |
|---|---|---|
| YouTube | CONDITIONAL GO, private only | Only proven path. Direct stays private unless `capability_state='live'`. Studio items cannot use direct, and unified forces public, so use only a non-Studio test item on direct, or add a private override first. |
| X | CONDITIONAL GO, text or single image only | Cheap, deletable, no review. Do not send video until a chunked upload is rehearsed. Needs the Blotato X account if the item is a Studio import. |
| Instagram | CONDITIONAL GO, one Reel or one carousel | Best-built adapter. Needs Meta review state confirmed and public delivery URL verified; on unified, IG capability must be verified. |
| Threads | CONDITIONAL GO for text or one image; NO-GO for video and carousel | No processing wait on video; direct carousel posts only the first image. |
| TikTok | NO-GO for public; GO only for unified draft mode | Sandbox app, no status poll, direct carousel unimplemented, unified defaults to PUBLIC unless options are set. |
| Pinterest | NO-GO | No credentials, video path wrong, board unknown. |
| Bluesky | NO-GO | No credentials; video silently becomes text; 1 MB blob cap. |

## 5. Smallest safe activation sequence

Pre-conditions (all read-only, owner or coordinator):
1. Owner chooses ONE placement, ONE platform, and a delete-able format (first choice: an X text post or an Instagram single image; second: a TikTok unified draft). Record the content item id.
2. Confirm by read-only SQL that exactly one `content_items` row is `approved|scheduled` with a `publication_owner_approved` audit row, and that no other row due now has one. Reconcile will publish anything due once the switch is on.
3. Confirm no pending `publish` jobs other than the target (`jobs` where `kind='publish'` and not finished). Cancel or let expire stale ones before the switch.
4. Confirm `HALYARD_PUBLICATION_APPROVAL_KEY` is set on both web and worker (presence only), the `social_accounts` identity readback is fresh, and `provider_capabilities` for `blotato` shows that platform verified.
5. Confirm `HALYARD_TOKEN_REFRESH=off` on the Vercel project as well as the worker (name-only check), because refresh cannot be rolled back.
6. Approve through the existing exact-snapshot flow (`recordExactPublicationApproval`), with `scheduled_at` a few minutes ahead so the approval time is the posting time.

Switch: `publishing_enabled = true` via `/master/system` (`setKillSwitch`). Do not touch generation or token refresh.

Verify: the target's `publications` row gets `platform_post_id`; status becomes `published` (direct) or `awaiting_manual_publish` (draft/private); the audit log shows `publish` or `publish_submitted` then `publish_settled`; open the permalink on the platform with the owner's own device; compare the delivered media hash (the worker already did before posting).

Roll back immediately after the first success or at the first anomaly:
1. Set `publishing_enabled = false` via `/master/system` (blocks all further jobs; in-flight job finishes).
2. Delete the post natively on the platform (X, Instagram, Threads, YouTube Studio; TikTok drafts in the inbox).
3. Leave the `publications` row as the record (the unique index prevents a second post of that item). Do not delete drafts or placements.
4. Any edit to media, copy, time or target invalidates the approval snapshot; re-approval is required, which is the intended brake.

Do not run first-contact, the manual scripts, or the Moment Circuit route during activation.

## 6. Not verified here

Unified capability rows and Blotato account map (DB), per-account `capability_state`, the Meta and TikTok review states, X video upload acceptance, whether any preserved draft has a past `scheduled_at`, Vercel env contents, and any behaviour that needs a live call. Test suites were not run.

## 7. H5 status (branch `dist/adapter-fixes-20261208`, 2026-12-08)

Code and tests only. No provider was called, no switch changed, no token refreshed, nothing deployed. Provider behaviour is tested against recorded fixtures built from the providers' own docs (URLs in `packages/core/src/adapters/preflight.ts` and the test file headers). Docs read 2026-12-08: Meta content publishing and media reference, TikTok direct post and get-status, X chunked media upload, Blotato publish-post. Mutation check: each fix was reverted and its test failed (23 of 23).

| # | Defect (section 2 to 3) | Status | Test | Where fixed |
|---|---|---|---|---|
| 1 | X silently truncated text, accepted any asset count and any video | fixed with test | `h5Transport.test.ts` defect 1 | `preflight.ts` `preflightX`, `x.ts` (video marked `x_video_unqualified`; 5th image, GIF, over 5 MB, over 280 weighted chars refused with a named code) |
| 2 | Instagram carousel children and parent not polled; AI label only on Reels; no ratio/format/duration/count checks | fixed with test | `h5Transport.test.ts` defect 2 | `instagram.ts` (children, then parent, each polled to FINISHED; ERROR/EXPIRED fail before publish; `is_ai_generated` on Reel, image and carousel parent only; video children sent as VIDEO), `preflight.ts` (2 to 20 children, JPEG only, 4:5 to 1.91:1 images, Reels 3 s to 15 min and 0.01:1 to 10:1, size caps) |
| 3 | TikTok accepted submission recorded as published, `publish_id` stored as a post id, unified defaulted to PUBLIC, no draft/direct choice | fixed with test (adapter); worker settlement untested without a database | `h5Transport.test.ts` defect 3, `unified.test.ts` | `tiktok.ts` (returns `pending`; `fetchDeliveryStatus` stores a post id only if `publicaly_available_post_id` is reported, read from text so an int64 is not rounded; draft uses the inbox endpoint and needs `video.upload`), `preflight.ts` (`TIKTOK_APP_AUDITED = false` refuses any non-SELF_ONLY direct post), `blotato.ts` (no privacy default; `isDraft` from the explicit `deliveryMode`), `reconcileDelivery.ts` (settles direct TikTok, treats draft/private as delivered not published), web TikTok panel and action carry `deliveryMode` |
| 4 | Unified YouTube hard-coded `public`; Threads posted only the first of several assets | fixed with test | `h5Transport.test.ts` defect 4, `unified.test.ts` | `preflight.ts` `youtubePrivacyFor` (default private; public only if explicit AND the provider is verified public), `threads_multi_asset_unsupported` on both transports |
| 5 | Pinterest video sent a Halyard id as a Pinterest media id; Bluesky video became text, images beyond four dropped | fixed with test (reject only, no new feature) | `h5Transport.test.ts` defect 5 | `preflight.ts`, `pinterest.ts`, `bluesky.ts` |
| 6 | 5xx or timeout after submit released the claim and retried, so a live post could be posted twice | fixed with test (pure); handler path needs a database to run | `h5Transport.test.ts` "across all"; `apps/worker/src/h5PublishGates.test.ts` (DB, skipped here) | `types.ts` `submitStep` marks the final-submit call ambiguous (X, Instagram, Threads, TikTok, Pinterest, Bluesky, Blotato), `publish.ts` records `unknown`, keeps the claim, sets `needs_reconciliation`, throws a permanent failure. 120 s timeout on every provider call. X link-reply failure no longer throws after the post is live |
| 7 | No idempotency key | fixed (key + claim); providers do not honour it | `h5Transport.test.ts` key test, DB test | `placementIdempotencyKey`, stored in `publications.raw_response` at claim time |
| 8 | Brand/account isolation only by routing scope | fixed with test | `ledgerGate.test.ts` | `placementIsolation.ts`, called in `publish.ts` against the signed approval (brand, account id, persona, product) |
| 9 | Ledger readiness not part of the approval path | fixed with test | `ledgerGate.test.ts`, `ownerAttestation.test.ts` | `publicationApproval.ts` `requireLedgerOwnerApproval` (same key, same module), `publish.ts`, `critique/ownerAttestation.ts` + `pnpm mk critique attest`, `scripts/record-ledger-attestation.ts` |
| 10 | Studio PNG slides are refused by Instagram direct and unified | still open, owner action | `h5Transport.test.ts` | Meta documents JPEG only. Export carousel slides as JPEG and re-approve before an Instagram carousel is attempted |
| 11 | No way to settle `unknown` outcomes; no delete-post path | operator path built (branch `control/reconcile-approval-20261208`), automated reconciler still absent | `publicationControl.test.ts` | `reconcilePublication` (published / not_published / still_unknown, claim kept, audit row), `deletePublishedPost` (refused `delete_unsupported` today: no adapter declares `deletePost`), `recordNativeDeletion`. Section 8 below. An automated reconciler would need a readback by account timeline, which no adapter has |
| 12 | Unified `platform_post_id` is the submission id; real post id not stored | still open | n/a | Needs a column or a readback; analytics currently key on the submission id |
| 13 | Blotato Instagram has no AI-label field; X video chunked upload; Pinterest video; Bluesky video | still open (documented unsupported, refused) | refusal tests | Not features to add in H5 |
| 14 | Section 3 bypass paths (Moment Circuit route, manual scripts, Vercel refresh cron, reconcile_schedule) | still open, owner/coordinator | n/a | Not touched by H5 (scoped to adapters and the publish path) |
| 15 | Live Blotato capability rows, Meta/TikTok review state, X video | owner action | n/a | Requires live calls the brief forbids |

### Capability matrix as now enforced in code

Refusals happen before any network call, with a named code on `PublishError.code`.

| Platform | Allowed | Refused (code) |
|---|---|---|
| X | text, 1 to 4 JPEG/PNG/WebP images of at most 5 MB, at most 280 weighted chars | video `x_video_unqualified`; 5+ images `x_too_many_images`; GIF/other `x_image_format_unsupported`; `x_image_too_large`; `x_text_too_long` |
| Instagram | one JPEG (4:5 to 1.91:1, 8 MB); one Reel (3 s to 15 min, 300 MB); carousel of 2 to 20 children, uniform ratio | `instagram_carousel_too_few` / `_too_many` / `_mixed_aspect`; `instagram_image_format_unsupported` (PNG); `instagram_reel_duration`; `instagram_duration_unknown`; aspect and size codes |
| Threads | text, one image or one video | `threads_multi_asset_unsupported` |
| TikTok | one video, explicit `deliveryMode` draft or direct, explicit privacy; direct posts SELF_ONLY only while `TIKTOK_APP_AUDITED` is false | `tiktok_delivery_mode_missing`, `tiktok_privacy_missing`, `tiktok_public_unaudited`, `tiktok_inbox_scope_missing`, `tiktok_direct_carousel_unimplemented` |
| YouTube | one video; unified is private unless explicitly public and verified public | `youtube_public_unqualified`, `youtube_single_video_required` |
| Pinterest | one image | `pinterest_video_unsupported`, `pinterest_multi_asset_unsupported` |
| Bluesky | up to 4 images of at most 1 MB | `bluesky_video_unsupported`, `bluesky_too_many_images`, `bluesky_image_too_large` |

Publication also now requires, in addition to the signed exact-bytes owner approval: a signed `critique_ledger_owner_attested` row covering every media sha256 and the exact copy, issued only when the OWNER's review cleared the current version with no automated waiver.

## 8. Control layer and qualification findings (branch `control/reconcile-approval-20261208`, 2026-12-08)

Built and tested, nothing run against a provider. Generation, publishing and token refresh stay off.

- **Unknown outcomes.** An operator settles one with `reconcileUnknownOutcome` (gallery piece page, operator-only) or `scripts/publication-control.ts reconcile`. Exactly one of `published` (needs a verified https permalink or platform post id), `not_published` (needs a note of what was checked), `still_unknown`. The unique `(content_item_id, account_id)` claim is never released or rewritten, nothing is enqueued, and every decision writes a `publication_reconciled` audit row (actor, previous state, new state, evidence). `not_published` leaves the item `failed`; the same item cannot post again because the old claim stays and the worker aborts on it (`DuplicatePublishAbort`), and the approve and publish-now actions now refuse an item that already has a claim. A retry is a NEW content item with its own exact-snapshot approval.
- **Optional provider readback.** `readbackSubmission` reads a Blotato delivery status for a submission id the operator already holds. It is a dry run unless `--verify-provider` is passed AND `publishing_enabled` is on. It writes nothing; its result is attached to the decision as evidence. An unknown outcome has no submission id of its own, so this only helps when Blotato gave one out of band.
- **Deletion.** `deletePublishedPost` refuses with a named code unless publishing is on, the post is recorded as published and the adapter declares `deletePost`. No adapter does today, so every provider delete is refused `delete_unsupported` before a credential is read. `recordNativeDeletion` records a delete the owner made in the platform's own app. Either way the `publications` row stays and carries `raw_response.outcome = 'deleted'` plus who, when and how; the metrics collector skips a deleted post.
- **Attestation binding (D1).** `pnpm mk critique attest` no longer accepts hashes. It computes them from the asset folder: the reviewed version's own files, each Instagram JPEG in `ig-jpeg/derivation.json` only if its `sourceSha256` is a reviewed file and its real bytes hash to `jpegSha256`, and the exact copy file. A listed derivative that fails refuses the whole attestation. `--sha` is refused. Verified read-only against all 8 real RecipeFix manifests on the T9 drive (4 carousels, 4 images): every derivative passes.

### Finding D3: the five-minute identity readback has no refresher (OPEN, needs an owner decision)

`verifiedPublicationIdentity` runs at approval time AND again in `publishHandler` just before the claim, each with the same five-minute window. Nothing in the repo writes `accounts.rate_limit_config.publication_identity` on a schedule. So a post scheduled even an hour after approval is blocked at its slot (`PermanentJobFailure`, "provider identity needs fresh readback"), unless a person refreshes the readback within the five minutes before it. That cannot scale past a canary.

| Option | What changes | Risk |
|---|---|---|
| A. Worker refreshes the readback itself just before submit | New provider READ per post, in the publish path, signed with the same key | It turns a gate into self-attestation: the identity the owner approved and the identity re-read are compared, so a changed account still fails, but the freshness proof now comes from the same process that posts. Adds one more provider call (cost, rate limit, outage) to every publish, and a failed read blocks a post that was otherwise fine. Needs the readback producer in the worker, which does not exist. |
| B. Longer window bound to the approval | Sign an `identityValidUntil` into the approval snapshot (for example 24 h after the slot) and accept a readback no older than that | Weaker freshness: an account could be disconnected or swapped inside the window. Mitigated because the worker still compares the signed identity against the account row (handle, platform user id, provider account id) and because tokens are per-account and revocable. No new provider call. |
| C. Status quo, refresh by hand | Operator refreshes within five minutes of every slot | Safe, and acceptable for ONE canary post; unusable for a schedule. |

Recommendation: C for the first canary, then B for a bounded schedule (a window of at most the approval's own lifetime, signed into the snapshot so changing it forces reapproval), with the account-row comparison kept. Do not do A until the owner wants the worker to make provider reads in the publish path; it is the larger change and it needs its own authorisation. No code was changed for D3.

## 9. Owner decisions of 2026-12-08, implemented (branch `control/round2-20261208`)

Built and tested against mocks. Nothing was run against a provider, no hosted database was touched, and generation, publishing and token refresh stay off.

### D3 is resolved: Option A (identity refresh inside the worker)

The owner chose Option A. The five-minute rule is unchanged and the window is not widened. What changed is who supplies a fresh readback: `publishHandler` now performs ONE bounded, READ-ONLY identity read per job attempt, after every local gate has passed and before the claim row is written (`apps/worker/src/publicationIdentity.ts`).

- It compares the live identity field by field with the identity inside the signed owner approval snapshot: account id, platform, handle (case and a leading "@" ignored), provider account id, platform user id, provider (and the Blotato workspace user where one is reported).
- Any difference is a permanent refusal (`publication_identity_refresh_refused` audit row, then `PermanentJobFailure`). The audit row names the fields, never the values of a credential.
- A read that fails (timeout after 20 s, 5xx, 401, malformed answer) is `IdentityRefreshUnavailable`: a plain retriable error, audited as `publication_identity_refresh_unavailable`. No claim exists and nothing was submitted.
- Only when every field agrees does the worker sign a fresh readback of the APPROVED identity, and the existing `requireUnchangedPublication` (including its five-minute window) then runs against it. So the gate is not self-attestation: a changed account fails the comparison, and a stale approval fails the unchanged-snapshot check, which runs first.
- Unified (Blotato) reuses the single provider readback that the imported-Studio gate already makes in the same attempt, so the provider is read once.
- Cost to the owner: one extra provider read per publish attempt. A retry after an unavailable read reads again (once per attempt, not once per retry loop).

Per platform, the read the refresh makes, and what this repo can and cannot say about its limit and cost:

| Platform | Read (as coded in the adapter) | Rate limit | Cost |
|---|---|---|---|
| X | `GET https://api.x.com/2/users/me` (`readLiveIdentity`, no optional fields) | Unknown in this repo; not documented in any file here. Check the X developer portal before activation. | About $0.005 per call, measured once for the X capability probe (`docs/CREATIVE_ITERATION_LOG.md` line 176). Treat as indicative. |
| Instagram | Facebook Login: `GET /me/accounts?fields=...instagram_business_account{...}`; Instagram Login: `/me` (`fetchIdentity`) | Unknown here. | Unknown here; the Graph API is not billed per call in anything this repo cites. |
| Threads | `GET https://graph.threads.net/v1.0/me?fields=id,username,name,...` (`fetchIdentity`) | Unknown here. | Unknown here. |
| TikTok | `GET https://open.tiktokapis.com/v2/user/info/?fields=open_id,...,username` (`fetchIdentity`) | Unknown here. | Unknown here. |
| YouTube | `GET https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true` (`fetchIdentity`) | Daily quota bucket; the adapter header notes the June 2026 split into an upload bucket (about 100 calls) and a shared 10,000-unit bucket. The unit price of `channels.list` is not stated in this repo. | Unknown here. |
| Blotato (unified) | `GET /v2/users/me/accounts` via `fetchPublicationReadback` (`packages/core/src/adapters/unified/blotato.ts`) | Only post creation is documented: 30 requests a minute (`docs/UNIFIED_PROVIDER.md`). Reads: unknown. | Unknown here. |

Only the X adapter has a dedicated `readLiveIdentity`; the others reuse `fetchIdentity`, which may return extra profile fields the refresh ignores.

### X deletion, behind its own authorization

`deletePost` for X sends `DELETE https://api.x.com/2/tweets/:id` (digits-only id enforced). Every other platform stays `delete_unsupported`; unified (Blotato) posts are refused because the platform credential belongs to the provider. Deletion does NOT require `publishing_enabled`, because a wrong post must be removable while publishing is off. Its own gates:

- A signed, single-use, short-lived `owner-deletion-v1` authorization (`packages/core/src/publicationDeletionAuth.ts`), signed with the approval key, naming the exact publication, account id, platform and platform post id. Lifetime at most 15 minutes (default 10). Refused codes: `authorization_required`, `authorization_invalid`, `authorization_expired`, `authorization_mismatch`.
- Single use is enforced by the database: `publication_delete_attempts.nonce` is unique, so a replay is `authorization_already_used`.
- Concurrency: the partial unique index `publication_delete_one_in_flight` allows one `requested` attempt per publication; a second is `delete_in_flight`. A claim abandoned by a crash is swept to `delete_unknown` after 30 minutes.
- Confirmation: the operator must retype the platform post id or the account handle (`--confirm`).
- Audit rows: `publication_delete_requested`, then exactly one of `publication_deleted`, `publication_delete_failed`, `publication_delete_unknown`.
- An ambiguous result (timeout or 5xx) records outcome `delete_unknown` with `needs_reconciliation`, is never retried automatically, and is settled by the same reconcile path (`deleted`, `published` meaning still live, or `still_unknown`).
- No bulk or automatic deletion exists; a source scan test enforces that `deletePublishedPost` has no caller other than the operator paths.
- The X delete rate limit and cost are unknown in this repo.

### Typed outcome state (migration `20261208170000`)

`publications` gains `outcome` (pending, published, unknown, not_published, deleted, delete_unknown, with a check constraint), `submission_id` (separate from `platform_post_id`), `deleted_at`, `deleted_by`; `content_items` gains `replaces_publication_id`; new table `publication_delete_attempts`. `raw_response` and `audit_log` are never rewritten; the backfill reads `raw_response`. Readers tolerate a null outcome by falling back to `raw_response.outcome`. Rollback: `docs/production/HALYARD_TYPED_OUTCOME_ROLLBACK_20261208.sql`, tested on a throwaway database.

Hosted-database safety: neither this migration nor `20261208150000` calls `public.apply_admin_rls()`. That function forces RLS and adds `admin_all` on EVERY public table lacking forced RLS, which would have hit the 28 `momentcircuit_*` tables on the hosted database. Both now enable and force RLS on their own tables only, and a test fails if any migration after `20261208003309` calls the function.

### Reconcile, permalinks, operators, replacement

- Reconcile `published` with a verified permalink, verified account and verified publication time enqueues the same windowed metrics jobs (same dedupe keys `metrics:<publicationId>:<window>h`), anchored to the VERIFIED time. Windows already past are recorded in `post_metric_unavailable` with reason `window_passed_before_reconcile`, never as zero.
- Permalink validation refuses with `permalink_not_https`, `permalink_platform_unsupported`, `permalink_host_mismatch`, `permalink_shape_unrecognized`, `permalink_account_mismatch`, `permalink_post_id_mismatch`. Limits: Instagram and Threads links carry a shortcode, not the Graph media id, so such a post is recorded but its metrics are recorded unavailable; a YouTube link carries no account, so it needs `--account-confirmed` (or the web checkbox) to enter metrics.
- Operator authority: web actions require the existing operator sign-in (a development bypass or an email-less session is refused). The CLI requires `HALYARD_PUBLICATION_APPROVAL_KEY` (at least 32 bytes) AND a named actor (an email, not a role or default such as `admin` or `system@...`). Library functions take an authority object only the two constructors can create; a bare actor string is refused.
- Replacement linkage: `linkReplacement` (CLI `replace`) records `content_items.replaces_publication_id` and two audit rows, only for a placement whose outcome is unknown or not_published, the same brand, platform and account, and a replacement the owner has already approved. Never automatic.

### Legacy blended-score readers (`performance_scores.score`)

| Reader | Decision |
|---|---|
| `apps/worker/src/handlers/newsletter.ts` (ranking) | Switched to the attention family at 72 h (`performance_family_scores`). |
| `apps/worker/src/handlers/concepts.ts` (`hasMeasuredHistory`) | Switched to family rows that are not low confidence. |
| `apps/worker/src/handlers/generate.ts` (conversion history) | Switched to the acquisition family at 72 h via `historicalConversion.ts`. |
| `apps/web/src/lib/queries.ts` `getLibrary` | Switched to the three family scores (the function has no caller today). |
| `apps/worker/src/handlers/learn.ts` | Already read family scores. |
| Repost cooldown | Not a table reader, but the cooldown LENGTH is the blended score: `handlers/index.ts` passes the freshly computed blended `score.score` to `repostEligibleAt` (45/60/90 days) and writes `content_items.eligible_for_repost_at`. Nothing reads that column today (no repost scheduler; only the index exists), so it decides nothing yet. Left as is and documented (review 2026-12-08, `release/qualify-20261208`): before any repost path reads `eligible_for_repost_at`, switch the input to a family score, which needs the owner's family choice (`CREATIVE_LEARNING_FAMILY`). |
| Explorer, dashboards | No explorer or web dashboard reads `performance_scores`; `legacyScoreReaders.test.ts` pins that the only code naming the table is the scoring INSERT. |
| `handlers/index.ts` writer | Kept. `performance_scores` is not deleted. |
