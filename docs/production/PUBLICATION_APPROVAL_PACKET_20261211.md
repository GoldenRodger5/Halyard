# Consolidated publication approval packet, 2026-12-11

Everything below is OWNER-ONLY. This packet prepares the decisions; it approves, schedules, publishes and migrates nothing. Authority and detail: `RELEASE_CANDIDATE_PR147_20261211.md` (infrastructure candidate `fda617d3`, clean gate passed), `RELEASE_READINESS_20261209.md` (ordered sequence), `../FIRST_PUBLICATION_CANARY_20261208.md` (canary mechanics), `../MEASUREMENT_CONTRACTS_20261208.md` (metrics), `../campaigns/recipefix-v1/` (campaign, starter week, claims pack). Gallery: `/Volumes/T9/Halyard-media/recipefix-campaign-v1-20261209/index.html` (starter week first; every box disabled).

State at writing: spend $18.807023 of $40.85, no open reservation; no switch changed; no secret changed; no hosted migration applied; no post, schedule or draft exists on any platform. The campaign importer is wired (`pnpm campaign:import`, dry run by default) but has only ever run against a throwaway local database.

## A. Infrastructure (PR #147 `fda617d3`), in this order, each a separate yes

1. [ ] **Migration authorization.** Permission to apply, in order, `20261208150000_halyard_metric_windows_and_families.sql` then `20261208170000_halyard_typed_publication_outcome.sql` to the hosted database, through the approved hosted path. Declined on 2026-12-08; not assumed. Forward-fix only afterwards.
2. [ ] **Deploy go.** Fresh read-only runtime check first, then: zero running jobs, suspend the old worker, migrations (item 1), merge #147, compatible worker plus web, recheck every switch (all `publishing_enabled = false`, `HALYARD_TOKEN_REFRESH=off`, zero `publications` rows). The old worker is never resumed.
3. [ ] **Approval key, secure entry.** `HALYARD_PUBLICATION_APPROVAL_KEY` (same value on web and worker, at least 32 bytes). You enter it yourself in the Vercel and Railway dashboards; no agent generates, sees or stores it.
4. [ ] **Campaign migration, if any.** The importer needs none: identity is the content item primary key, and it writes only existing tables. Nothing is pending here.

## B. Campaign content (starter week), per placement

Each row needs: you listen (AI voice) or look, then approve the EXACT file hashes, caption hash and final link shown in the gallery. A signed approval binds those fields; changing any of them invalidates it (the importer returns an edited item to `draft` and logs why).

| # | Placement | Review | Notes for you |
|---|---|---|---|
| 1 | `rfv1-w2-x11:x:text` (X @Recipe_Fix) | 8.5 | Educational pan-area fact, no link, no product claim. The canary candidate. |
| 2 | `rfv1-optional-carousel-pan-areas:instagram:carousel_jpeg_1080x1350` | 8.5 | Utility carousel; RecipeFix mark on slide 6 only; caption names no product. |
| 3 | `rfv1-w2-before-after:instagram:reel_9x16` | 8.5 | One recorded adaptation (Nov 13, native build capture; the button reads "Adapt recipe", current web says "Make it fit"). AI voice: confirm the label. |
| 4 | `rfv1-w2-before-after:youtube:short_9x16` | 8.5 | Same file; title "Gluten-free chicken parmesan, scaled to six". |
| 5 | `rfv1-w4-pilot:instagram:reel_9x16` | 8.5 | Pip entertainment, 69 s; no RecipeFix mark in the film (reviewer minor). AI voice. |
| 6 | `rfv1-w4-pilot:youtube:short_9x16` | 8.5 | Same file; title "Pip reads the whole recipe". The reviewer's hook score was a judgment call (2 vs 1.5). |

- [ ] I listened to both films with sound (reviewers could not hear audio) and approve or request changes per row.
- [ ] Rights: Kokoro voice (Apache-2.0; eSpeak GPL-3.0 runtime retained locally), original Pip art, recorded product capture. Human rights approval is still `pending` in the manifest.
- [ ] Platform AI labels will be turned on at upload (TikTok, Instagram, YouTube); you confirm each.
- [ ] Held, not offered: Cook with AI film and carousel (old product name on screen), pip-board (no RecipeFix presence, 7.0/7.5), A1/B1 (no legacy independent receipt), the four weak texts.
- [ ] The Pip knife-safety film (pip-board) names NSW Health in its caption; that PDF host could not be reached from the review environment, so its citation is unconfirmed. It is reserve and not in the starter week.

## C. First X canary (nothing is queued)

- [ ] **Account**: X `@Recipe_Fix` from the August registry (not a live readback).
- [ ] **Exact copy** (276 characters, no link), reviewed as sha256 `e2d8ef55897e9b34d8a886a4fee2e2c852b6998886af9fb5a29c1243b9d363aa`: see gallery card 1.
- [ ] **UTC slot**: you choose a time at least 30 minutes after the approval and after the identity refresh.
- [ ] **Provider verification**: one live capability check of the Blotato X path, authorized by you.
- [ ] **Identity readback**: the worker re-reads the account identity just before submission (automatic since 2026-12-08); a mismatch stops the post. You confirm the readback names `@Recipe_Fix`.
- [ ] **Isolation**: exactly one approved or scheduled item; no other publish job; `publishing_enabled` on for this account only, off again after.
- [ ] **After**: you open the permalink and say keep or delete (deletion is authorized separately and audited).

## D. Metrics windows (read, do not invent)

- [ ] Accept the windows in `MEASUREMENT_CONTRACTS_20261208.md` (platform metrics at the recorded checkpoints; link clicks and PostHog attribution join on `utm_medium=social`, `utm_content=<content item UUID>`). A placement with no returned row is `no_data`, never zero. No claim of reach, growth or revenue until real readbacks exist.

## E. What I did not and will not do

No publish, schedule or draft on a platform; no switch activation; no secret entry; no hosted migration; no spend; no new model or provider; no claim that the pipeline is complete or publish-ready.
