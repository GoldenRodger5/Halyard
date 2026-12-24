# Measurement contracts, 2026-12-08

What Halyard records today per draft, placement and post, what it can pull back from each platform, and a minimal contract for judging content and feeding results back into planning. Read-only code trace; nothing was run, written or fetched.

Tags: VERIFIED = exists in code at this commit. PROPOSED = does not exist yet. UNVERIFIED = needs a live call or DB read.

Vocabulary: a DRAFT is a `content_items` row. A PLACEMENT is one platform-specific post inside a campaign (the 38 originals carry a `stable_id`, `packages/marketing/src/importCampaign.ts` ~82), imported as a `content_items` row with `category 'studio_import'` and `generation_meta.studio_import` evidence (`apps/worker/src/importStudio.ts`). A POST is the resulting `publications` row. Currently 53 drafts, 38 placements, 0 publications, so no metric has ever been collected on Halyard's own accounts.

## 1. What is recorded today (VERIFIED)

| Stage | Record | Where | Key fields |
|---|---|---|---|
| Idea / concept | `ideas`, `concepts`, `creative_briefs`, `platform_variants`, `hooks`, `hook_variants`, `hook_experiments` | migrations 0004, 0012, concept migrations | hypothesis, status, controls, outcome (experiments); hook variants |
| Draft | `content_items` | `supabase/migrations/0004_ideas_and_content.sql` | platform, persona, format, category, body, title, alt_text, hashtags, link_url, final_link_url (UTM-stamped), render_ids, attached_asset_ids, status, scheduled_at, approved_at, `generation_meta` (model, prompt version, tokens, cost, `creative.type`), ai_components, disclosure_text, `qc_results` |
| Media | `assets`, `renders` | migration 0004 | kind, mime_type, width, height, duration_seconds, bytes, storage_path, public_url, tags; the Studio contract adds sha256, rights, origin (`packages/marketing/src/socialStudioContract.ts`) |
| Review and approval | `audit_log` (`actor, action, entity_type, entity_id, detail`) | migration 0006 | `studio_source_qualified`, `publication_owner_approved` (signed snapshot with media sha256, copy, target, time, disclosures), `approve`, `routing_violation`, `publish`, `publish_submitted`, `publish_settled` |
| Rejection | `rejection_clusters`, `reject_reason`, MomentCircuit rejection policy | handlers `clusterRejections.ts` | free-text reason clustered |
| Post | `publications` | `supabase/migrations/0006_publishing_and_metrics.sql` | content_item_id, account_id, platform, platform_post_id, permalink, publish_mode, published_at, error, raw_response, needs_reconciliation, link_reply_post_id |
| Metrics | `post_metrics` (append-only time series) | same migration | collected_at, impressions, reach, likes, comments, shares, saves, video_views, watch_time_seconds, profile_visits, link_clicks, follows, raw, purge_after |
| Comments | `comments`, `comment_replies` | migration 0007 | author, body, sentiment, is_support_question, reply_status; replies are human-sent only |
| Clicks | `link_clicks` via the `/r/[id]` redirect (`apps/web/src/app/r/[id]/route.ts`) | migration 0014 | content_item_id, campaign_id, device_class, platform, referrer, country, clicked_at |
| Attribution | `attribution` (PostHog pull, `collectAttribution` in `apps/worker/src/handlers/index.ts` ~321) | migration 0006 | sessions, signups, activated_users, adaptations, saves, cook_starts, paid_conversions per content item |
| Score | `performance_scores` | migration 0006 | score, reach/engagement/conversion scores, `low_confidence` (under 1,000 impressions), notes. Weights: reach 0.15, engagement 0.25, conversion 0.6; engagement weights like 1, comment 2, share 3, save 2.5, follow 5 (`packages/core/src/scoring/performance.ts`) |
| Learning | `learned_insights` | migration 0046, handler `learn.ts` | scope (global, platform, account), feature, feature_value, cohort vs baseline mean, lift, sample sizes, status observed/inferred/validated, supporting and contradicting ids, review_after. Read by `concepts.ts`, `generate.ts`, `editorialCycle.ts`, `packages/core/src/social/portfolio.ts` |
| Spend | `halyard_spend_reservations`, `agent_runs`, lean-lane `Ledger` JSONL (`packages/marketing/src/ledger.ts`) | various | provider, model, units, usd, basis |
| Lean-lane posts | `runs/<date>/.../publish.json` (ledger of submissions: status, publicUrl, errorMessage) via `pollAll` | `packages/marketing/src/publish.ts` | file only, not in the database |

Schedule of collection (VERIFIED): `collect_metrics` is enqueued 1 h after a confirmed publication and re-enqueued on a decaying ladder of 1, 6, 24, 72 and 168 h (`METRIC_POLL_HOURS`, `apps/worker/src/handlers/index.ts` ~97); `collect_comments` polls 15 times over 24 h; score and learn run daily (`scheduler.ts` ~222 to 243). Nothing is scored from posts with no `post_metrics` row ("unmeasured is not zero").

## 2. What can be pulled back, per platform (VERIFIED in adapters; UNVERIFIED against live APIs)

| Platform | Source in code | Metrics returned | Known gaps |
|---|---|---|---|
| X | `x.ts` `collectMetrics`, `GET /2/tweets/:id` with `public_metrics,non_public_metrics,organic_metrics` | impressions, likes, replies, retweets or quotes, url_link_clicks, profile clicks, video views | Own-post reads cost money (documented $0.001); non-public fields need user-context auth; quotes and retweets are merged into `shares` |
| Instagram | `instagram.ts`, `/{id}/insights?metric=impressions,reach,saved,likes,comments,shares,profile_visits,follows,video_views` | all of those | One request for a mixed metric list fails if any metric is invalid for the media type (Reel vs image vs carousel). UNVERIFIED which names Meta still accepts; treat `impressions`/`video_views` as likely drift. No Reel average watch time or completion |
| Threads | `threads.ts`, `/insights?metric=views,likes,replies,reposts,quotes,shares` | views as impressions, likes, replies, reposts plus quotes | `shares` as a metric is UNVERIFIED |
| YouTube | `youtube.ts`, Data API `videos?part=statistics` | views (also written to impressions), likes, comments | No watch time, retention, impressions or CTR: those need the YouTube Analytics API and a read scope that is not requested. `impressions = views` conflates two things in scoring |
| TikTok | `tiktok.ts`, `video/query` fields id, like, comment, share, view | views (also impressions), likes, comments, shares | Needs a real video id; the direct publish path stores `publish_id` as `platform_post_id` and never resolves it (no `fetchStatus` caller), so metrics would query the wrong id |
| Pinterest | `pinterest.ts`, `/pins/:id/analytics` | impressions, saves, pin clicks, outbound clicks | `purge_after` set because Pinterest terms bar long retention |
| Bluesky | `bluesky.ts`, `app.bsky.feed.getPosts` | likes, reposts plus quotes, replies | No impressions or views exist on the protocol |
| Blotato (unified) | `unified/blotato.ts`, `GET /v2/posts/:id/analytics` | impressionsCount, reachCount, likes, comments, shares, saves, views or plays, watch time (ms), profile visits, clicks, follows | Provider-delayed, needs a paid plan; returns a transient error until a snapshot exists |

Structural gap that matters most for the 53 drafts: `collect_metrics` and `collect_comments` call `getAdapter(platform)` with the account's own stored token (`loadAccount` returns null when `access_token_enc` is empty). Studio imports must publish through the unified transport, which stores no platform token, so those publications would hit "skipping metrics, account has no stored credential" and never be measured. The unified adapter has a working `collectMetrics`, but the handler never routes to it. Fix this before any activation or the first post is unmeasurable.

Second gap for learning: Studio imports have `category 'studio_import'`, no `generation_meta.creative.type`, and the duration bucket joins `renders` via `render_ids`, which imports do not use (`attached_asset_ids`). `learn.ts` cohorts by creative type, format, posting hour and duration, so all imported items collapse into one undifferentiated cohort and cannot teach which concept, hook, length or cast works.

Third gap: link attribution. UTM stamping (`stampUtm`, `utm_content = contentItemId`) only happens when `link_url` is set, and Instagram and TikTok are `bio_only`. Without a per-post link there is no per-post conversion signal; the conversion weight (0.6) is then empty for those platforms, and the capture side lives in the RecipeFix repo (`readiness.ts`: "this is the other half of the chain and it lives in the RecipeFix repo").

## 3. Proposed minimal contract (PROPOSED)

Principle: record the DECISION at creation, the OUTCOME from the platform, and one joined row per placement, so a result can be tied to a decision without reading prose. Keep it in existing tables where one fits.

### 3.1 Placement record (immutable, written when the draft is created or imported)

Store in `content_items.generation_meta.measurement` (jsonb), also exported with the Studio record.

| Field | Type | Captured | Source |
|---|---|---|---|
| placement_id | string | at import | existing `stable_id` |
| brand | string | at import | `products.id` |
| concept_id / idea_id | string | at creation | idea file or `concepts.id` |
| format_family | enum (film, carousel, text, poster, quiz...) | at creation | the format module that made it |
| series / cast | string | at creation | e.g. Pip, none |
| hook_id and hook_type | string | at creation | `hooks` or the opening line classification |
| hypothesis | string | at creation | one sentence: what this post is meant to prove |
| length_bucket | enum under_15s, 15_30s, 30_60s, over_60s | at creation | asset duration (same buckets as `learn.ts`) |
| cta_kind | enum none, bio, link | at creation | copy |
| link_id | string or null | at creation | `/r/[id]` or UTM `utm_content` |
| asset_sha256 list | strings | at approval | approval snapshot |
| owner_scores | five-dimension numbers or null | at review | owner verdict |

### 3.2 Publication record (written by the worker)

Existing `publications` row, plus PROPOSED fields: `account_id`, `transport` (direct or unified), `provider_submission_id`, `delivered_asset_sha256` (already computed before posting, just persist it), `posted_at_actual`, `planned_at` and `delay_seconds`. Any publish by a path that bypasses the handler (see DISTRIBUTION_QUALIFICATION_20261208.md section 3) must still write one row here.

### 3.3 Outcome snapshots (existing `post_metrics`, with two additions)

Keep the 1, 6, 24, 72, 168 h ladder. PROPOSED additions: a `source` column (`direct_api`, `blotato`, `manual`) so mixed provenance is visible; a `manual` path where the owner types views, saves and follows from the native app for platforms with no API access (TikTok sandbox, Instagram before review). For video add `avg_watch_seconds` and `completion_rate` where the platform offers them (Blotato `watchTimeMsAvg`; YouTube Analytics API if its scope is added). Do not put YouTube views into `impressions`.

### 3.4 Outcome label (derived daily, never typed)

A single row per publication at 72 h and 7 d: `lift_vs_account_baseline` = the post's weighted engagement rate divided by the trailing median for the same account and format, `n_baseline`, `confidence` (low until the post has at least 1,000 impressions or the baseline has at least 5 posts). This is what `performance_scores` and `learn.ts` already compute at cohort level; the change is to key it by the placement's own concept, hook type, format family and length bucket instead of `creative.type`.

### 3.5 Feedback into planning

1. `learn_from_performance` writes `learned_insights` using the 3.1 fields as features (VERIFIED consumers exist: `concepts.ts`, `generate.ts`, `editorialCycle.ts`, `social/portfolio.ts`).
2. A weekly review row per brand: top and bottom three placements with hypothesis, outcome label and one line of owner interpretation; the owner decision (keep, kill, iterate) is stored in `audit_log` so the next plan reads decisions, not impressions.
3. Hypotheses are evaluated, not just recorded: `hook_experiments.outcome` already exists; require every placement hypothesis to resolve to confirmed, refuted or inconclusive after 7 d.
4. Never learn from `low_confidence` rows (already enforced in `learn.ts`) and never from external benchmarks as if they were our results (CANON: H6 needs the owner's own real account activity).

## 4. Order of work (PROPOSED, smallest first)

1. Route `collect_metrics` and `collect_comments` to the unified adapter when `social_accounts.transport = 'unified'` (blocks measuring every Studio post).
2. Write the 3.1 fields at import so `learn.ts` has features; backfill the 53 drafts from the existing studio record without touching their bytes.
3. Persist `delivered_asset_sha256` and `transport` on `publications`.
4. Split YouTube `impressions` from `video_views`, and fix TikTok to resolve `publish_id` to a video id before metrics.
5. Add the manual-entry path for platforms without API metrics.
6. Per-post link plan for bio-only platforms (a unique `/r/[id]` per placement in the bio rotation, or a promo code) to give the conversion weight a signal.

## 5. Not verified

No DB read (row counts, whether `performance_scores` or `learned_insights` have any rows), no live metric call, no check that PostHog is configured for the worker, and no test run. The platform metric names are what the adapters request, not what the platforms still accept today.
