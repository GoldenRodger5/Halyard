## Verified recovery disposition — December 3 continuation

Actual current snapshot `/Volumes/T9/Halyard-archive/20261202-h0/ref-dispositions-20261203.json`: 72 local branches, 146 actual remote heads (147 tracking entries including HEAD), 11 worktrees, six locked. All four permanent roles main/develop/creative/distribution exist. Classification: four permanent, nine checked-out/locked nonpermanent, 17 archived-backup unique, 41 unique/patch-review, one contained-in-creative retained pending main/deployment review. No refs/worktrees/unique assets were removed or merged. Four-role intent is present; consolidation is partial.

Actual restore drill `/Volumes/T9/Developer/Builds/halyard-archive-restore-proof-zaw4nun5/result.json` restores the primary tracked patch against a855edd (reverse-check zero) and an independent untracked image with identical bytes, mode and mtime. Initial selector failure remains preserved. Prior full bundle/mirror/fsck receipts below remain valid for their pinned snapshot; they do not automatically archive later new commits. Current new-source remote verification is recorded in the final handoff after normal push.

> **2026-12-02 exact-source render exception:** temporary detached sparse worktree `/Volumes/T9/Developer/Worktrees/halyard-072eab0-review` is at literal `072eab0d6f5c6669f56e54e84d36ee82f4c29f0d`, with clean tracked source and 13 MiB checkout. Existing installed dependency store is reused through reconstructed links; workspace imports resolve within the checkpoint source, lockfile blob matches, no install. Worktrees increase **10→11**; local/remote branch counts remain **72/147 refs including remote HEAD**. Original already-relocated common Git `/Volumes/T9/Developer/Projects/Halyard/.git` is unchanged; T9 must stay mounted. This temporary exception supports the requested literal-source render; preserve until its source/media/receipt qualification is complete. No cleanup/deletion or merge.

# Halyard Git ref inventory — 2026-12-02 UTC

Read-only snapshot against `origin/main` `b0f0e65`. Contained means ancestor of main, not permission to delete: still check local dirty work, tags, deployment/recovery dependencies and open PRs. Unique-ancestry-review means not ancestor; patch equivalence or supersession may still apply. No refs deleted. Snapshot excludes remote HEAD symbolic ref.

| Ref | Tip | Commit date | Ancestry classification |
|---|---|---|---|
| `refs/heads/audit/codex-system-rebuild-20260929` | `1bd3789` | 2026-09-29 | contained |
| `refs/heads/backup/20261124/halyard-recipefix-acquisition-pilot-20261029` | `26a091e` | 2026-11-25 | unique-ancestry-review |
| `refs/heads/backup/20261124/halyard-recipefix-creative-breakthrough-20261029` | `cfa0ad6` | 2026-11-25 | unique-ancestry-review |
| `refs/heads/backup/20261124/halyard-recipefix-phase2-editorial-20261029` | `a0404a6` | 2026-11-25 | unique-ancestry-review |
| `refs/heads/backup/20261124/halyard-recipefix-phase2-food-20261029` | `96e1ead` | 2026-11-25 | unique-ancestry-review |
| `refs/heads/backup/20261124/halyard-recipefix-phase2-integration-20261029` | `548731d` | 2026-11-25 | unique-ancestry-review |
| `refs/heads/backup/20261124/halyard-recipefix-phase2-video-20261029` | `c73cf3d` | 2026-11-25 | unique-ancestry-review |
| `refs/heads/backup/20261124/halyard-recipefix-phase2b-audio-20261029` | `d30d572` | 2026-11-25 | unique-ancestry-review |
| `refs/heads/backup/20261124/halyard-recipefix-phase2b-edit-20261029` | `d3f79b4` | 2026-11-25 | unique-ancestry-review |
| `refs/heads/backup/20261124/halyard-recipefix-phase2b-editorial-20261029` | `239c1f6` | 2026-11-25 | unique-ancestry-review |
| `refs/heads/backup/20261124/halyard-recipefix-phase2b-integration-20261029` | `76ffe21` | 2026-11-25 | unique-ancestry-review |
| `refs/heads/backup/20261124/halyard-recipefix-phase2c-cohesive-20261029` | `cab8fed` | 2026-11-25 | unique-ancestry-review |
| `refs/heads/backup/20261124/halyard-recipefix-phase2d-action-20261029` | `2ecc99e` | 2026-11-25 | unique-ancestry-review |
| `refs/heads/backup/20261124/halyard-recipefix-product-cinema-20261028` | `fc0a9cc` | 2026-11-25 | unique-ancestry-review |
| `refs/heads/backup/20261124/halyard-recipefix-team-editorial-20261029` | `54c5aa4` | 2026-11-25 | unique-ancestry-review |
| `refs/heads/backup/20261124/halyard-recipefix-team-food-20261029` | `f04c9dc` | 2026-11-25 | unique-ancestry-review |
| `refs/heads/backup/20261124/halyard-recipefix-team-integration-20261029` | `ce79f14` | 2026-11-25 | unique-ancestry-review |
| `refs/heads/backup/20261124/halyard-recipefix-team-video-20261029` | `5fc4aa2` | 2026-11-25 | unique-ancestry-review |
| `refs/heads/codex/halyard-autonomy-hardening-2026-09-28` | `34e6197` | 2026-09-28 | contained |
| `refs/heads/codex/momentcircuit-native-clips-2026-09-28` | `0450d90` | 2026-09-28 | unique-ancestry-review |
| `refs/heads/docs/recipefix-cinematic-quality-reset-20261029` | `a0ea8bd` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/docs/recipefix-content-categories-growth-20261029` | `788a239` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/docs/recipefix-expanded-creative-toolbox-20261028` | `0fb8f1d` | 2026-10-28 | unique-ancestry-review |
| `refs/heads/docs/recipefix-first-team-production-20261029` | `b59dcd4` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/docs/recipefix-fortnightly-marketing-20261028` | `8b70ae2` | 2026-10-28 | unique-ancestry-review |
| `refs/heads/docs/recipefix-operating-model-pr100-20261028` | `a94b98c` | 2026-10-28 | unique-ancestry-review |
| `refs/heads/docs/recipefix-unified-social-film-20261029` | `a157080` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/feat/autonomous-social-v3-2026-09-28` | `7624ad1` | 2026-09-28 | contained |
| `refs/heads/feat/distribution-readiness-2026-09-26` | `a855edd` | 2026-09-28 | contained |
| `refs/heads/feat/marketing-lean-lane-poc-20261026` | `89d79db` | 2026-10-27 | unique-ancestry-review |
| `refs/heads/feat/marketing-video-tooling-20261125` | `fbd733b` | 2026-11-24 | unique-ancestry-review |
| `refs/heads/feat/mc-campaign-moment-intelligence-20261001` | `1b6afc6` | 2026-10-01 | contained |
| `refs/heads/feat/mc-directed-beat-frames-20261002` | `73004b1` | 2026-10-01 | contained |
| `refs/heads/feat/mc-growth-visual-verifier` | `8cc01e8` | 2026-10-01 | contained |
| `refs/heads/feat/mc-metricool-rest-provider` | `864f33c` | 2026-10-01 | contained |
| `refs/heads/feat/mc-source-resolver-vercel-20261002` | `2a0a500` | 2026-10-01 | contained |
| `refs/heads/feat/mc-v5-campaign-deep-read-cloud-20261002` | `ed7e1fd` | 2026-10-02 | contained |
| `refs/heads/feat/mc-v5-cloud-trend-research-20261002` | `37ff1e1` | 2026-10-02 | contained |
| `refs/heads/feat/mcv2-campaign-applications` | `04bd246` | 2026-10-06 | contained |
| `refs/heads/feat/mcv2-content-rewards-bridge` | `2f5ab33` | 2026-10-06 | contained |
| `refs/heads/feat/mk-fact-bank-60` | `ce6bcdf` | 2026-10-27 | unique-ancestry-review |
| `refs/heads/feat/mk-format-transform` | `e2f48a0` | 2026-10-27 | unique-ancestry-review |
| `refs/heads/feat/mk-formats-history-versus` | `301d995` | 2026-10-27 | unique-ancestry-review |
| `refs/heads/feat/mk-formats-slides` | `c06434e` | 2026-10-27 | unique-ancestry-review |
| `refs/heads/feat/momentcircuit-blotato-tiktok` | `046d3c2` | 2026-10-01 | contained |
| `refs/heads/feat/momentcircuit-durable-candidate-segments-20260929` | `f3ffd41` | 2026-09-29 | unique-ancestry-review |
| `refs/heads/feat/momentcircuit-v2-rewards-bridge` | `b3ca989` | 2026-10-06 | contained |
| `refs/heads/feat/recipefix-acquisition-pilot-phase1c-20261029` | `f9b1ca5` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/feat/recipefix-creative-breakthrough-phase1b-20261029` | `a5ee753` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/feat/recipefix-phase2-editorial-20261029` | `6751a80` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/feat/recipefix-phase2-food-20261029` | `96e315d` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/feat/recipefix-phase2-integration-20261029` | `fbcc2b1` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/feat/recipefix-phase2-video-20261029` | `12bf4a6` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/feat/recipefix-phase2b-audio-20261029` | `2fbfb25` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/feat/recipefix-phase2b-edit-20261029` | `5e5d611` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/feat/recipefix-phase2b-editorial-20261029` | `8b8abb9` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/feat/recipefix-phase2b-integration-20261029` | `5f4c79e` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/feat/recipefix-phase2c-cohesive-film-20261029` | `e4c2365` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/feat/recipefix-phase2d-final-action-20261029` | `0fa9e24` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/feat/recipefix-product-cinema-phase1a-20261028` | `8b27eb3` | 2026-10-28 | unique-ancestry-review |
| `refs/heads/feat/recipefix-reusable-social-studio-20261029` | `31b9d40` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/feat/recipefix-team-editorial-20261029` | `cebf428` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/feat/recipefix-team-food-20261029` | `52501eb` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/feat/recipefix-team-integration-20261029` | `dec9558` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/feat/recipefix-team-video-20261029` | `49eb316` | 2026-10-29 | unique-ancestry-review |
| `refs/heads/feat/v4-clip-director` | `c031c1e` | 2026-10-01 | contained |
| `refs/heads/feat/v4-provider-delivery` | `fe15093` | 2026-10-01 | contained |
| `refs/heads/fix/cr-read-independent-20261022` | `77782fb` | 2026-10-22 | unique-ancestry-review |
| `refs/heads/fix/cr-review-all-platforms-20261114` | `4e29a6a` | 2026-11-14 | unique-ancestry-review |
| `refs/heads/fix/deploy-budget-20260929` | `6a143c0` | 2026-09-29 | unique-ancestry-review |
| `refs/heads/fix/marketing-distribution-closeout-20261028` | `b6b463a` | 2026-10-28 | unique-ancestry-review |
| `refs/heads/fix/mc-blotato-account-routing` | `4ae4c2a` | 2026-10-01 | contained |
| `refs/heads/fix/mc-blotato-idempotency` | `5673d9b` | 2026-10-01 | contained |
| `refs/heads/fix/mc-blotato-schedule-id` | `b6c35e6` | 2026-10-01 | contained |
| `refs/heads/fix/mc-provider-media-3h-20261001` | `5fc4897` | 2026-10-01 | contained |
| `refs/heads/fix/mc-provider-media-3h-build` | `5563d7a` | 2026-10-01 | contained |
| `refs/heads/fix/mc-quality-build-20260929` | `8d19b12` | 2026-09-29 | unique-ancestry-review |
| `refs/heads/fix/mc-quality-proof-20260929` | `8d3d0c5` | 2026-09-29 | unique-ancestry-review |
| `refs/heads/fix/mc-scroll-stop-qc` | `8ed5c64` | 2026-10-01 | contained |
| `refs/heads/fix/mc-v5-deep-read-failclosed-flags-20261002` | `6219124` | 2026-10-02 | contained |
| `refs/heads/fix/mc-v5-deep-read-schema-20261002` | `bbdbf7a` | 2026-10-02 | contained |
| `refs/heads/fix/mc-v5-trend-citation-matching-20261002` | `66773b7` | 2026-10-02 | contained |
| `refs/heads/fix/mc-v5-trend-source-list-grounding-20261002` | `3bb975d` | 2026-10-02 | contained |
| `refs/heads/fix/mc-vnext-interview-geometry` | `d028b30` | 2026-09-29 | unique-ancestry-review |
| `refs/heads/fix/mcv2-exact-cr-readback-20261008` | `b4aea1a` | 2026-10-08 | contained |
| `refs/heads/fix/mcv2-join-capability-20261009` | `e413696` | 2026-10-10 | contained |
| `refs/heads/fix/mcv2-live-cr-contract-20261009` | `3d3c315` | 2026-10-08 | contained |
| `refs/heads/fix/momentcircuit-bounded-package-repair-20260929` | `78c8d19` | 2026-09-29 | unique-ancestry-review |
| `refs/heads/fix/momentcircuit-candidate-source-window-20260929` | `7d29480` | 2026-09-29 | contained |
| `refs/heads/fix/momentcircuit-layout-aware-captions-20260929` | `21eda76` | 2026-09-29 | unique-ancestry-review |
| `refs/heads/fix/momentcircuit-phase14-acceptance-20260929` | `9a8cc6b` | 2026-09-29 | unique-ancestry-review |
| `refs/heads/fix/momentcircuit-source-aware-speaker` | `6a1e6ec` | 2026-09-29 | contained |
| `refs/heads/fix/momentcircuit-two-shot-native-20260929` | `4de6afa` | 2026-09-29 | unique-ancestry-review |
| `refs/heads/fix/momentcircuit-verified-shot-intervals-20260929` | `6372962` | 2026-09-29 | unique-ancestry-review |
| `refs/heads/fix/momentcircuit-youtube-prepub-20260929` | `f7a8579` | 2026-09-29 | contained |
| `refs/heads/fix/v4-miner-candidate-schema` | `f1ff1d8` | 2026-09-30 | contained |
| `refs/heads/fix/v4-miner-frame-evidence-repair` | `b54496e` | 2026-09-30 | contained |
| `refs/heads/fix/v4-miner-word-boundary` | `f95f346` | 2026-09-30 | contained |
| `refs/heads/fix/v4-phaseb-caption-burnin-20260930` | `133c758` | 2026-09-30 | contained |
| `refs/heads/fix/v4-source-native-caption-mode` | `afdc641` | 2026-09-30 | unique-ancestry-review |
| `refs/heads/fix/v4-source-storage-normalization` | `fd62891` | 2026-09-30 | contained |
| `refs/heads/impl/momentcircuit-vnext-20260929` | `de0f255` | 2026-09-29 | contained |
| `refs/heads/main` | `e0ea169` | 2026-09-30 | contained |
| `refs/heads/p0-agent-operating-system` | `59c64f2` | 2026-08-17 | unique-ancestry-review |
| `refs/heads/p1-followup-evidence-fanout` | `0336a6c` | 2026-08-17 | unique-ancestry-review |
| `refs/heads/p1-product-intelligence` | `d138383` | 2026-08-17 | unique-ancestry-review |
| `refs/heads/p2-platform-intelligence` | `5743fc5` | 2026-08-18 | unique-ancestry-review |
| `refs/heads/plan/recipefix-social-studio-20261028` | `60f0206` | 2026-10-28 | unique-ancestry-review |
| `refs/heads/rebuild/phase3-brief-observer` | `4e8ade3` | 2026-09-30 | contained |
| `refs/heads/rebuild/phase3-moment-miner` | `8a4b63e` | 2026-09-29 | contained |
| `refs/heads/rebuild/phase4-editorial-exact-dedupe` | `4122b48` | 2026-09-30 | contained |
| `refs/heads/rebuild/phase4-editorial-worker` | `bcbc3ef` | 2026-09-30 | contained |
| `refs/heads/rebuild/phase4-visual-worker` | `fd017d9` | 2026-09-29 | contained |
| `refs/heads/rebuild/phase5-qc-worker` | `6ca7766` | 2026-09-30 | contained |
| `refs/heads/rebuild/phase5-render-throughput` | `9b3dc0b` | 2026-09-30 | contained |
| `refs/heads/rebuild/phase5-render-worker` | `892dddd` | 2026-09-30 | contained |
| `refs/heads/rebuild/phaseA-upstream-duration` | `dbd1497` | 2026-09-30 | contained |
| `refs/heads/rebuild/phaseB-caption-runtime` | `c3971cd` | 2026-09-30 | contained |
| `refs/remotes/origin/audit/codex-system-rebuild-20260929` | `1bd3789` | 2026-09-29 | contained |
| `refs/remotes/origin/audit/hyperframes-qa-20261101` | `d2e2166` | 2026-11-01 | unique-ancestry-review |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-acquisition-pilot-20261029` | `26a091e` | 2026-11-25 | unique-ancestry-review |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-creative-breakthrough-20261029` | `cfa0ad6` | 2026-11-25 | unique-ancestry-review |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-phase2-editorial-20261029` | `a0404a6` | 2026-11-25 | unique-ancestry-review |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-phase2-food-20261029` | `96e1ead` | 2026-11-25 | unique-ancestry-review |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-phase2-integration-20261029` | `548731d` | 2026-11-25 | unique-ancestry-review |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-phase2-video-20261029` | `c73cf3d` | 2026-11-25 | unique-ancestry-review |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-phase2b-audio-20261029` | `d30d572` | 2026-11-25 | unique-ancestry-review |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-phase2b-edit-20261029` | `d3f79b4` | 2026-11-25 | unique-ancestry-review |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-phase2b-editorial-20261029` | `239c1f6` | 2026-11-25 | unique-ancestry-review |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-phase2b-integration-20261029` | `76ffe21` | 2026-11-25 | unique-ancestry-review |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-phase2c-cohesive-20261029` | `cab8fed` | 2026-11-25 | unique-ancestry-review |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-phase2d-action-20261029` | `2ecc99e` | 2026-11-25 | unique-ancestry-review |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-product-cinema-20261028` | `fc0a9cc` | 2026-11-25 | unique-ancestry-review |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-team-editorial-20261029` | `54c5aa4` | 2026-11-25 | unique-ancestry-review |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-team-food-20261029` | `f04c9dc` | 2026-11-25 | unique-ancestry-review |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-team-integration-20261029` | `ce79f14` | 2026-11-25 | unique-ancestry-review |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-team-video-20261029` | `5fc4aa2` | 2026-11-25 | unique-ancestry-review |
| `refs/remotes/origin/codex/halyard-autonomy-hardening-2026-09-28` | `34e6197` | 2026-09-28 | contained |
| `refs/remotes/origin/codex/momentcircuit-native-clips-2026-09-28` | `0450d90` | 2026-09-28 | unique-ancestry-review |
| `refs/remotes/origin/docs/clipping-operator-market-2026-09-27` | `7f82552` | 2026-09-27 | contained |
| `refs/remotes/origin/docs/momentcircuit-account-growth-2026-09-27` | `fe624d2` | 2026-09-27 | contained |
| `refs/remotes/origin/docs/momentcircuit-cadence-templates-2026-09-27` | `776b41d` | 2026-09-27 | contained |
| `refs/remotes/origin/docs/momentcircuit-launch-automation-2026-09-27` | `9154375` | 2026-09-27 | contained |
| `refs/remotes/origin/docs/momentcircuit-niche-portfolio-2026-09-27` | `d71b0ba` | 2026-09-27 | contained |
| `refs/remotes/origin/docs/momentcircuit-simple-format-system-2026-09-27` | `8783c56` | 2026-09-27 | contained |
| `refs/remotes/origin/docs/portfolio-creative-production-20261202` | `356f352` | 2026-12-01 | unique-ancestry-review |
| `refs/remotes/origin/docs/recipefix-cinematic-quality-reset-20261029` | `a0ea8bd` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/docs/recipefix-content-categories-growth-20261029` | `788a239` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/docs/recipefix-expanded-creative-toolbox-20261028` | `0fb8f1d` | 2026-10-28 | unique-ancestry-review |
| `refs/remotes/origin/docs/recipefix-first-team-production-20261029` | `b59dcd4` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/docs/recipefix-fortnightly-marketing-20261028` | `8b70ae2` | 2026-10-28 | unique-ancestry-review |
| `refs/remotes/origin/docs/recipefix-operating-model-pr100-20261028` | `a94b98c` | 2026-10-28 | unique-ancestry-review |
| `refs/remotes/origin/docs/recipefix-unified-social-film-20261029` | `a157080` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/docs/viral-clipping-launch-2026-09-27` | `433f374` | 2026-09-27 | contained |
| `refs/remotes/origin/feat/autonomous-social-v3-2026-09-28` | `7624ad1` | 2026-09-28 | contained |
| `refs/remotes/origin/feat/distribution-readiness-2026-09-26` | `a855edd` | 2026-09-28 | contained |
| `refs/remotes/origin/feat/marketing-lean-lane-poc-20261026` | `2026ab2` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/feat/mc-growth-visual-verifier` | `8cc01e8` | 2026-10-01 | contained |
| `refs/remotes/origin/feat/mcv2-content-rewards-bridge` | `2f5ab33` | 2026-10-06 | contained |
| `refs/remotes/origin/feat/mk-fact-bank-60` | `ce6bcdf` | 2026-10-27 | unique-ancestry-review |
| `refs/remotes/origin/feat/mk-format-transform` | `e2f48a0` | 2026-10-27 | unique-ancestry-review |
| `refs/remotes/origin/feat/mk-formats-history-versus` | `301d995` | 2026-10-27 | unique-ancestry-review |
| `refs/remotes/origin/feat/mk-formats-slides` | `c06434e` | 2026-10-27 | unique-ancestry-review |
| `refs/remotes/origin/feat/momentcircuit-blotato-tiktok` | `046d3c2` | 2026-10-01 | contained |
| `refs/remotes/origin/feat/momentcircuit-content-rewards-cloud-submit` | `086f4d0` | 2026-09-28 | unique-ancestry-review |
| `refs/remotes/origin/feat/momentcircuit-durable-candidate-segments-20260929` | `f3ffd41` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/feat/momentcircuit-launch-console-2026-09-27` | `2f39cb3` | 2026-09-27 | contained |
| `refs/remotes/origin/feat/momentcircuit-v2-rewards-bridge` | `b3ca989` | 2026-10-06 | contained |
| `refs/remotes/origin/feat/recipefix-acquisition-pilot-phase1c-20261029` | `f9b1ca5` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/feat/recipefix-creative-breakthrough-phase1b-20261029` | `a5ee753` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/feat/recipefix-phase2-editorial-20261029` | `6751a80` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/feat/recipefix-phase2-food-20261029` | `96e315d` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/feat/recipefix-phase2-integration-20261029` | `fbcc2b1` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/feat/recipefix-phase2-video-20261029` | `12bf4a6` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/feat/recipefix-phase2b-audio-20261029` | `2fbfb25` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/feat/recipefix-phase2b-edit-20261029` | `5e5d611` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/feat/recipefix-phase2b-editorial-20261029` | `8b8abb9` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/feat/recipefix-phase2b-integration-20261029` | `5f4c79e` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/feat/recipefix-phase2c-cohesive-film-20261029` | `e4c2365` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/feat/recipefix-phase2d-final-action-20261029` | `0fa9e24` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/feat/recipefix-product-cinema-phase1a-20261028` | `8b27eb3` | 2026-10-28 | unique-ancestry-review |
| `refs/remotes/origin/feat/recipefix-reusable-social-studio-20261029` | `31b9d40` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/feat/recipefix-team-editorial-20261029` | `cebf428` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/feat/recipefix-team-food-20261029` | `52501eb` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/feat/recipefix-team-integration-20261029` | `dec9558` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/feat/recipefix-team-video-20261029` | `49eb316` | 2026-10-29 | unique-ancestry-review |
| `refs/remotes/origin/feat/v4-clip-director` | `c031c1e` | 2026-10-01 | contained |
| `refs/remotes/origin/feat/v4-provider-delivery` | `fe15093` | 2026-10-01 | contained |
| `refs/remotes/origin/feat/v4-source-intelligence-director-20261001` | `21bbf05` | 2026-10-01 | contained |
| `refs/remotes/origin/feat/vercel-source-resolver-20261003` | `43b2575` | 2026-10-03 | unique-ancestry-review |
| `refs/remotes/origin/fix/autonomy-calibration-deadlock-2026-09-28` | `3ca97b1` | 2026-09-28 | contained |
| `refs/remotes/origin/fix/breakout-selection-autonomy-20261003` | `60cc9f8` | 2026-10-03 | unique-ancestry-review |
| `refs/remotes/origin/fix/cr-read-independent-20261022` | `77782fb` | 2026-10-22 | unique-ancestry-review |
| `refs/remotes/origin/fix/cr-review-all-platforms-20261114` | `4e29a6a` | 2026-11-14 | unique-ancestry-review |
| `refs/remotes/origin/fix/deploy-budget-20260929` | `6a143c0` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/fix/global-spend-cap-20261002` | `38c6b19` | 2026-10-02 | unique-ancestry-review |
| `refs/remotes/origin/fix/interview-overscan-20260929` | `be88910` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/fix/main-ci-momentcircuit-0093` | `d2da146` | 2026-09-28 | contained |
| `refs/remotes/origin/fix/mc-av-qc-high-overlap-20260930` | `49e262b` | 2026-09-29 | contained |
| `refs/remotes/origin/fix/mc-blotato-account-routing` | `4ae4c2a` | 2026-10-01 | contained |
| `refs/remotes/origin/fix/mc-blotato-idempotency` | `5673d9b` | 2026-10-01 | contained |
| `refs/remotes/origin/fix/mc-cr-bootstrap-once` | `b9a125b` | 2026-09-28 | contained |
| `refs/remotes/origin/fix/mc-exact-artifact-qc-20260929-2005` | `21b45b0` | 2026-09-29 | contained |
| `refs/remotes/origin/fix/mc-provider-media-3h-20261001` | `5fc4897` | 2026-10-01 | contained |
| `refs/remotes/origin/fix/mc-provider-media-3h-build` | `5563d7a` | 2026-10-01 | contained |
| `refs/remotes/origin/fix/mc-quality-build-20260929` | `8d19b12` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/fix/mc-quality-proof-20260929` | `0ee9b52` | 2026-09-29 | contained |
| `refs/remotes/origin/fix/mc-vnext-interview-geometry` | `d028b30` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/fix/mcv2-exact-cr-readback-20261008` | `b4aea1a` | 2026-10-08 | contained |
| `refs/remotes/origin/fix/mcv2-join-capability-20261009` | `e413696` | 2026-10-10 | contained |
| `refs/remotes/origin/fix/mcv2-live-cr-contract-20261009` | `0dd9f78` | 2026-10-08 | contained |
| `refs/remotes/origin/fix/momentcircuit-auto-captions-2026-09-28` | `f52f006` | 2026-09-28 | contained |
| `refs/remotes/origin/fix/momentcircuit-av-payoff-window` | `f0e6742` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/fix/momentcircuit-av-qc-ordered-alignment-2026-09-29` | `8fdcb1c` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/fix/momentcircuit-av-semantic-adjudication-20260930` | `2c6b597` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/fix/momentcircuit-baked-caption-policy` | `7b4a71f` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/fix/momentcircuit-bounded-package-repair-20260929` | `78c8d19` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/fix/momentcircuit-candidate-source-window-20260929-gh` | `56beb2b` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/fix/momentcircuit-caption-safe-2026-09-29` | `28fa014` | 2026-09-29 | contained |
| `refs/remotes/origin/fix/momentcircuit-fullbleed-interview-2026-09-29` | `7effae8` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/fix/momentcircuit-layout-aware-captions` | `360753c` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/fix/momentcircuit-layout-aware-captions-20260929` | `21eda76` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/fix/momentcircuit-phase14-acceptance-20260929` | `9a8cc6b` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/fix/momentcircuit-portable-text-2026-09-28` | `a6136fb` | 2026-09-28 | unique-ancestry-review |
| `refs/remotes/origin/fix/momentcircuit-renderer-autonomous-v4` | `d69c27c` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/fix/momentcircuit-renderer-production-v4` | `5ad1cc2` | 2026-09-29 | contained |
| `refs/remotes/origin/fix/momentcircuit-resvg-trace-2026-09-28` | `7431ebf` | 2026-09-28 | unique-ancestry-review |
| `refs/remotes/origin/fix/momentcircuit-source-aware-panel-crop-20260929` | `4581d49` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/fix/momentcircuit-speaker-switch-20260929` | `186a4ec` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/fix/momentcircuit-two-shot-native-20260929` | `4de6afa` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/fix/momentcircuit-verified-shot-intervals-20260929` | `6372962` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/fix/paid-job-claim-freeze-20261002` | `0526bf9` | 2026-10-02 | unique-ancestry-review |
| `refs/remotes/origin/fix/source-browser-impersonation-20261003` | `58a8dc5` | 2026-10-03 | unique-ancestry-review |
| `refs/remotes/origin/fix/spend-cap-one-dollar-20261002` | `b48e92a` | 2026-10-02 | unique-ancestry-review |
| `refs/remotes/origin/fix/spend-cap-qc-import-20261002` | `b7da7f4` | 2026-10-02 | unique-ancestry-review |
| `refs/remotes/origin/fix/spend-cap-web-search-field-20261002` | `7103a7f` | 2026-10-02 | unique-ancestry-review |
| `refs/remotes/origin/fix/v4-miner-candidate-schema` | `f1ff1d8` | 2026-09-30 | contained |
| `refs/remotes/origin/fix/v4-miner-frame-evidence-repair` | `b54496e` | 2026-09-30 | contained |
| `refs/remotes/origin/fix/v4-phaseb-caption-burnin-20260930` | `133c758` | 2026-09-30 | contained |
| `refs/remotes/origin/fix/v4-source-native-caption-mode` | `afdc641` | 2026-09-30 | unique-ancestry-review |
| `refs/remotes/origin/fix/v4-source-storage-normalization` | `fd62891` | 2026-09-30 | contained |
| `refs/remotes/origin/impl/momentcircuit-vnext-20260929` | `345ae5b` | 2026-09-29 | unique-ancestry-review |
| `refs/remotes/origin/main` | `b0f0e65` | 2026-11-15 | contained |
| `refs/remotes/origin/mc-large-source-recovery` | `74cb914` | 2026-09-28 | contained |
| `refs/remotes/origin/momentcircuit-silent-render-fix` | `a2b515d` | 2026-09-28 | unique-ancestry-review |
| `refs/remotes/origin/ops/momentcircuit-launchpack-2026-09-27` | `90fcf42` | 2026-09-27 | contained |
| `refs/remotes/origin/p0-agent-operating-system` | `59c64f2` | 2026-08-17 | unique-ancestry-review |
| `refs/remotes/origin/p1-followup-evidence-fanout` | `0336a6c` | 2026-08-17 | unique-ancestry-review |
| `refs/remotes/origin/p1-product-intelligence` | `d138383` | 2026-08-17 | unique-ancestry-review |
| `refs/remotes/origin/p2-platform-intelligence` | `5743fc5` | 2026-08-18 | unique-ancestry-review |
| `refs/remotes/origin/plan/recipefix-social-studio-20261028` | `60f0206` | 2026-10-28 | unique-ancestry-review |
| `refs/remotes/origin/rebuild/phase3-brief-observer` | `4e8ade3` | 2026-09-30 | contained |
| `refs/remotes/origin/rebuild/phase3-moment-miner` | `8a4b63e` | 2026-09-29 | contained |
| `refs/remotes/origin/rebuild/phase4-editorial-exact-dedupe` | `4122b48` | 2026-09-30 | contained |
| `refs/remotes/origin/rebuild/phase4-editorial-worker` | `bcbc3ef` | 2026-09-30 | contained |
| `refs/remotes/origin/rebuild/phase4-visual-worker` | `fd017d9` | 2026-09-29 | contained |
| `refs/remotes/origin/rebuild/phase5-qc-worker` | `6ca7766` | 2026-09-30 | contained |
| `refs/remotes/origin/rebuild/phase5-render-throughput` | `9b3dc0b` | 2026-09-30 | contained |
| `refs/remotes/origin/rebuild/phase5-render-worker` | `892dddd` | 2026-09-30 | contained |
| `refs/remotes/origin/rebuild/phaseA-upstream-duration` | `dbd1497` | 2026-09-30 | contained |
| `refs/remotes/origin/test/momentcircuit-vercel-alias` | `fc5a4d5` | 2026-09-29 | unique-ancestry-review |

---

## H0 disposition (executed 2026-12-02, Agent B)

Supersedes the "No refs deleted" line above. Actual starting state was 265 refs (120 local heads, 144 remote branch refs, 1 stash ref) and 14 worktrees, not 261/13. Every ref was compared with `develop` a1b6558 by `git cherry` and by a stricter proof (`git merge-tree --write-tree develop <sha>` equal to `develop^{tree}`, meaning a merge would change nothing). Only ancestors and no-op-merge refs were treated as deletable.

**Archive before any deletion** (outside the repo): `/Volumes/T9/Halyard-archive/20261202-h0/halyard-all-refs.bundle` (about 929 MB, `git bundle verify` reports complete history; a mirror restore reproduced all 265 refs and `git fsck` was clean), `refs-snapshot.txt`, `stash-list.txt`, `deleted-local-branches.txt` (name and sha of every deleted branch, for restore), and `dirty-state/` (status, tracked patch and untracked tarball for the primary, closeout, video-tooling, lean-lane, mk-formats-a/b and mk-transform worktrees). Nothing was force-deleted; `git branch -d` only.

**Counts.** Local heads 120 to 72 (49 deleted; creative and distribution added). Worktrees 14 to 10 (4 stale entries for missing paths pruned with `git worktree prune`; no worktree removed). Remote branch refs 144 to 146 (creative and distribution added; no remote deletion run). Of 263 branch refs: 49 deleted, 54 prepared for remote deletion, 4 protected, 156 kept (categories below).

| Count | Disposition |
|---|---|
| 49 | Deleted locally (ancestor of develop, or no-op-merge proven, bundle archived) |
| 54 | Remote deletion PREPARED, NOT RUN (list below) |
| 53 | Per-video / per-experiment RecipeFix branches carrying media: archive-only, mine in H1 |
| 43 | Worker / Moment Circuit / CR / spend branches whose patches are on neither develop nor main: deferred to the worker/DB owner |
| 22 | Heads of open PRs |
| 16 | Docs branches (content present in the PR100 lineage; root `docs/` not imported) |
| 8 | Patch-equivalent by `git cherry` but a merge would still change the tree: kept, unproven |
| 8 + 1 | PR100 lineage (contained in the recovered source; locked worktrees) and the PR100 head itself |
| 4 | main, develop, creative, distribution (protected) |
| 5 | Specials: the primary dirty worktree branch, closeout (1 doc/test patch b6b463a), video-tooling (premium commits, only copy, dirty), `impl/momentcircuit-vnext-20260929` (`git branch -d` refused, upstream holds unique patches), Hyperframes QA doc |

**Worktrees remaining (10):** primary (dirty, a855edd lineage), `halyard-consolidated` (this work), closeout (dirty), video-tooling (dirty), and 6 deliberately locked recovery worktrees. None removed.

**Remote deletions, prepared only.** The 54 refs are in `/Volumes/T9/Halyard-archive/20261202-h0/remote-delete-prepared.sh` as `git push origin --delete <name>` lines (merged ancestors plus 4 no-op-merge refs; open-PR heads, develop, main, creative, distribution excluded). Recheck against the new develop and the open PR list before running; the owner runs it, not an agent.

### Per-ref table (263 branch refs)

| Ref | Tip | Versus develop a1b6558 | Disposition |
|---|---|---|---|
| `refs/heads/audit/codex-system-rebuild-20260929` | `1bd3789` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/backup/20261124/halyard-recipefix-acquisition-pilot-20261029` | `26a091e` | 58 ahead, 55 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/backup/20261124/halyard-recipefix-creative-breakthrough-20261029` | `cfa0ad6` | 58 ahead, 55 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/backup/20261124/halyard-recipefix-phase2-editorial-20261029` | `a0404a6` | 73 ahead, 70 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/backup/20261124/halyard-recipefix-phase2-food-20261029` | `96e1ead` | 69 ahead, 66 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/backup/20261124/halyard-recipefix-phase2-integration-20261029` | `548731d` | 85 ahead, 82 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/backup/20261124/halyard-recipefix-phase2-video-20261029` | `c73cf3d` | 69 ahead, 66 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/backup/20261124/halyard-recipefix-phase2b-audio-20261029` | `d30d572` | 87 ahead, 84 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/backup/20261124/halyard-recipefix-phase2b-edit-20261029` | `d3f79b4` | 87 ahead, 84 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/backup/20261124/halyard-recipefix-phase2b-editorial-20261029` | `239c1f6` | 89 ahead, 86 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/backup/20261124/halyard-recipefix-phase2b-integration-20261029` | `76ffe21` | 96 ahead, 93 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/backup/20261124/halyard-recipefix-phase2c-cohesive-20261029` | `cab8fed` | 98 ahead, 95 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/backup/20261124/halyard-recipefix-phase2d-action-20261029` | `2ecc99e` | 100 ahead, 97 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/backup/20261124/halyard-recipefix-product-cinema-20261028` | `fc0a9cc` | 56 ahead, 53 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/backup/20261124/halyard-recipefix-team-editorial-20261029` | `54c5aa4` | 59 ahead, 56 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/backup/20261124/halyard-recipefix-team-food-20261029` | `f04c9dc` | 58 ahead, 55 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/backup/20261124/halyard-recipefix-team-integration-20261029` | `ce79f14` | 65 ahead, 62 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/backup/20261124/halyard-recipefix-team-video-20261029` | `5fc4aa2` | 59 ahead, 56 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/codex/halyard-autonomy-hardening-2026-09-28` | `34e6197` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/codex/momentcircuit-native-clips-2026-09-28` | `0450d90` | patch-equivalent, merge is a no-op | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/develop` | `a1b6558` | merged (ancestor) | protected |
| `refs/heads/docs/recipefix-cinematic-quality-reset-20261029` | `a0ea8bd` | 57 ahead, 54 not on develop | KEPT: Docs branch; content is in the PR #100 lineage, root docs/ not imported; archive-only |
| `refs/heads/docs/recipefix-content-categories-growth-20261029` | `788a239` | 54 ahead, 51 not on develop | KEPT: Docs branch; content is in the PR #100 lineage, root docs/ not imported; archive-only |
| `refs/heads/docs/recipefix-expanded-creative-toolbox-20261028` | `0fb8f1d` | 52 ahead, 49 not on develop | KEPT: Docs branch; content is in the PR #100 lineage, root docs/ not imported; archive-only |
| `refs/heads/docs/recipefix-first-team-production-20261029` | `b59dcd4` | 56 ahead, 53 not on develop | KEPT: Docs branch; content is in the PR #100 lineage, root docs/ not imported; archive-only |
| `refs/heads/docs/recipefix-fortnightly-marketing-20261028` | `8b70ae2` | 52 ahead, 49 not on develop | KEPT: Docs branch; content is in the PR #100 lineage, root docs/ not imported; archive-only |
| `refs/heads/docs/recipefix-operating-model-pr100-20261028` | `a94b98c` | 51 ahead, 48 not on develop | KEPT: Docs branch; content is in the PR #100 lineage, root docs/ not imported; archive-only |
| `refs/heads/docs/recipefix-unified-social-film-20261029` | `a157080` | 58 ahead, 55 not on develop | KEPT: Docs branch; content is in the PR #100 lineage, root docs/ not imported; archive-only |
| `refs/heads/feat/autonomous-social-v3-2026-09-28` | `7624ad1` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/feat/distribution-readiness-2026-09-26` | `a855edd` | merged (ancestor) | KEPT: checked out in a dirty/primary worktree |
| `refs/heads/feat/marketing-lean-lane-poc-20261026` | `89d79db` | 50 ahead, 47 not on develop | KEPT: PR #100 head. Source recovered into develop (h0 commit 3a2afce); runs/ media, ffmpeg binary and docs/ not imported [worktree] |
| `refs/heads/feat/marketing-video-tooling-20261125` | `fbd733b` | 62 ahead, 59 not on develop | KEPT: Premium blocks recovered by cherry-pick; this ref is the only origin-less copy and has a dirty worktree [worktree] |
| `refs/heads/feat/mc-campaign-moment-intelligence-20261001` | `1b6afc6` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/feat/mc-directed-beat-frames-20261002` | `73004b1` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/feat/mc-growth-visual-verifier` | `8cc01e8` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/feat/mc-metricool-rest-provider` | `864f33c` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/feat/mc-source-resolver-vercel-20261002` | `2a0a500` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/feat/mc-v5-campaign-deep-read-cloud-20261002` | `ed7e1fd` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/feat/mc-v5-cloud-trend-research-20261002` | `37ff1e1` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/feat/mcv2-campaign-applications` | `04bd246` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/feat/mcv2-content-rewards-bridge` | `2f5ab33` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/feat/mk-fact-bank-60` | `ce6bcdf` | 17 ahead, 16 not on develop | KEPT: Contained in PR #100 lineage (recovered); locked recovery worktree [worktree] |
| `refs/heads/feat/mk-format-transform` | `e2f48a0` | 12 ahead, 12 not on develop | KEPT: Contained in PR #100 lineage (recovered); locked recovery worktree [worktree] |
| `refs/heads/feat/mk-formats-history-versus` | `301d995` | 46 ahead, 41 not on develop | KEPT: Contained in PR #100 lineage (recovered); locked recovery worktree [worktree] |
| `refs/heads/feat/mk-formats-slides` | `c06434e` | 10 ahead, 10 not on develop | KEPT: Contained in PR #100 lineage (recovered); locked recovery worktree [worktree] |
| `refs/heads/feat/momentcircuit-blotato-tiktok` | `046d3c2` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/feat/momentcircuit-durable-candidate-segments-20260929` | `f3ffd41` | 3 ahead, 3 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/heads/feat/momentcircuit-v2-rewards-bridge` | `b3ca989` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/feat/recipefix-acquisition-pilot-phase1c-20261029` | `f9b1ca5` | 57 ahead, 54 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/feat/recipefix-creative-breakthrough-phase1b-20261029` | `a5ee753` | 57 ahead, 54 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/feat/recipefix-phase2-editorial-20261029` | `6751a80` | 72 ahead, 69 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/feat/recipefix-phase2-food-20261029` | `96e315d` | 68 ahead, 65 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/feat/recipefix-phase2-integration-20261029` | `fbcc2b1` | 84 ahead, 81 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/feat/recipefix-phase2-video-20261029` | `12bf4a6` | 68 ahead, 65 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/feat/recipefix-phase2b-audio-20261029` | `2fbfb25` | 86 ahead, 83 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 [worktree] |
| `refs/heads/feat/recipefix-phase2b-edit-20261029` | `5e5d611` | 86 ahead, 83 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/feat/recipefix-phase2b-editorial-20261029` | `8b8abb9` | 88 ahead, 85 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/feat/recipefix-phase2b-integration-20261029` | `5f4c79e` | 95 ahead, 92 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 [worktree] |
| `refs/heads/feat/recipefix-phase2c-cohesive-film-20261029` | `e4c2365` | 97 ahead, 94 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 [worktree] |
| `refs/heads/feat/recipefix-phase2d-final-action-20261029` | `0fa9e24` | 99 ahead, 96 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/feat/recipefix-product-cinema-phase1a-20261028` | `8b27eb3` | 55 ahead, 52 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/feat/recipefix-reusable-social-studio-20261029` | `31b9d40` | 55 ahead, 52 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/feat/recipefix-team-editorial-20261029` | `cebf428` | 58 ahead, 55 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/feat/recipefix-team-food-20261029` | `52501eb` | 57 ahead, 54 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 [worktree] |
| `refs/heads/feat/recipefix-team-integration-20261029` | `dec9558` | 64 ahead, 61 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/feat/recipefix-team-video-20261029` | `49eb316` | 58 ahead, 55 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/heads/feat/v4-clip-director` | `c031c1e` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/feat/v4-provider-delivery` | `fe15093` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/cr-read-independent-20261022` | `77782fb` | 1 ahead, 1 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner [worktree] |
| `refs/heads/fix/cr-review-all-platforms-20261114` | `4e29a6a` | patch-equivalent by cherry, merge changes tree | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/heads/fix/deploy-budget-20260929` | `6a143c0` | patch-equivalent by cherry, merge changes tree | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/heads/fix/marketing-distribution-closeout-20261028` | `b6b463a` | 51 ahead, 48 not on develop | KEPT: Dirty closeout worktree; 1 doc/test patch (b6b463a) deferred [worktree] |
| `refs/heads/fix/mc-blotato-account-routing` | `4ae4c2a` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/mc-blotato-idempotency` | `5673d9b` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/mc-blotato-schedule-id` | `b6c35e6` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/mc-provider-media-3h-20261001` | `5fc4897` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/mc-provider-media-3h-build` | `5563d7a` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/mc-quality-build-20260929` | `8d19b12` | 2 ahead, 2 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/heads/fix/mc-quality-proof-20260929` | `8d3d0c5` | 1 ahead, 1 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/heads/fix/mc-scroll-stop-qc` | `8ed5c64` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/mc-v5-deep-read-failclosed-flags-20261002` | `6219124` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/mc-v5-deep-read-schema-20261002` | `bbdbf7a` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/mc-v5-trend-citation-matching-20261002` | `66773b7` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/mc-v5-trend-source-list-grounding-20261002` | `3bb975d` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/mc-vnext-interview-geometry` | `d028b30` | patch-equivalent by cherry, merge changes tree | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/heads/fix/mcv2-exact-cr-readback-20261008` | `b4aea1a` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/mcv2-join-capability-20261009` | `e413696` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/mcv2-live-cr-contract-20261009` | `3d3c315` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/momentcircuit-bounded-package-repair-20260929` | `78c8d19` | patch-equivalent by cherry, merge changes tree | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/heads/fix/momentcircuit-candidate-source-window-20260929` | `7d29480` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/momentcircuit-layout-aware-captions-20260929` | `21eda76` | patch-equivalent, merge is a no-op | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/momentcircuit-phase14-acceptance-20260929` | `9a8cc6b` | patch-equivalent by cherry, merge changes tree | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/heads/fix/momentcircuit-source-aware-speaker` | `6a1e6ec` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/momentcircuit-two-shot-native-20260929` | `4de6afa` | patch-equivalent by cherry, merge changes tree | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/heads/fix/momentcircuit-verified-shot-intervals-20260929` | `6372962` | patch-equivalent by cherry, merge changes tree | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/heads/fix/momentcircuit-youtube-prepub-20260929` | `f7a8579` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/v4-miner-candidate-schema` | `f1ff1d8` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/v4-miner-frame-evidence-repair` | `b54496e` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/v4-miner-word-boundary` | `f95f346` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/v4-phaseb-caption-burnin-20260930` | `133c758` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/fix/v4-source-native-caption-mode` | `afdc641` | 1 ahead, 1 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/heads/fix/v4-source-storage-normalization` | `fd62891` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/impl/momentcircuit-vnext-20260929` | `de0f255` | merged (ancestor) | KEPT: ancestor of develop but git branch -d refused (upstream has 8 unique patches) |
| `refs/heads/main` | `e0ea169` | merged (ancestor) | protected |
| `refs/heads/p0-agent-operating-system` | `59c64f2` | patch-equivalent by cherry, merge changes tree | KEPT: Patch-equivalent by git cherry, but a merge would still change the tree. Not proven, kept |
| `refs/heads/p1-followup-evidence-fanout` | `0336a6c` | patch-equivalent by cherry, merge changes tree | KEPT: Patch-equivalent by git cherry, but a merge would still change the tree. Not proven, kept |
| `refs/heads/p1-product-intelligence` | `d138383` | patch-equivalent by cherry, merge changes tree | KEPT: Patch-equivalent by git cherry, but a merge would still change the tree. Not proven, kept |
| `refs/heads/p2-platform-intelligence` | `5743fc5` | patch-equivalent by cherry, merge changes tree | KEPT: Patch-equivalent by git cherry, but a merge would still change the tree. Not proven, kept |
| `refs/heads/plan/recipefix-social-studio-20261028` | `60f0206` | 53 ahead, 50 not on develop | KEPT: Docs branch; content is in the PR #100 lineage, root docs/ not imported; archive-only |
| `refs/heads/rebuild/phase3-brief-observer` | `4e8ade3` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/rebuild/phase3-moment-miner` | `8a4b63e` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/rebuild/phase4-editorial-exact-dedupe` | `4122b48` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/rebuild/phase4-editorial-worker` | `bcbc3ef` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/rebuild/phase4-visual-worker` | `fd017d9` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/rebuild/phase5-qc-worker` | `6ca7766` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/rebuild/phase5-render-throughput` | `9b3dc0b` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/rebuild/phase5-render-worker` | `892dddd` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/rebuild/phaseA-upstream-duration` | `dbd1497` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/heads/rebuild/phaseB-caption-runtime` | `c3971cd` | merged (ancestor) | DELETED locally 2026-12-02 (bundle + manifest) |
| `refs/remotes/origin/audit/codex-system-rebuild-20260929` | `1bd3789` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/audit/hyperframes-qa-20261101` | `d2e2166` | 58 ahead, 55 not on develop | KEPT: Hyperframes QA doc; archive-only |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-acquisition-pilot-20261029` | `26a091e` | 58 ahead, 55 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-creative-breakthrough-20261029` | `cfa0ad6` | 58 ahead, 55 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-phase2-editorial-20261029` | `a0404a6` | 73 ahead, 70 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-phase2-food-20261029` | `96e1ead` | 69 ahead, 66 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-phase2-integration-20261029` | `548731d` | 85 ahead, 82 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-phase2-video-20261029` | `c73cf3d` | 69 ahead, 66 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-phase2b-audio-20261029` | `d30d572` | 87 ahead, 84 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-phase2b-edit-20261029` | `d3f79b4` | 87 ahead, 84 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-phase2b-editorial-20261029` | `239c1f6` | 89 ahead, 86 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-phase2b-integration-20261029` | `76ffe21` | 96 ahead, 93 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-phase2c-cohesive-20261029` | `cab8fed` | 98 ahead, 95 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-phase2d-action-20261029` | `2ecc99e` | 100 ahead, 97 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-product-cinema-20261028` | `fc0a9cc` | 56 ahead, 53 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-team-editorial-20261029` | `54c5aa4` | 59 ahead, 56 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-team-food-20261029` | `f04c9dc` | 58 ahead, 55 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-team-integration-20261029` | `ce79f14` | 65 ahead, 62 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/remotes/origin/backup/20261124/halyard-recipefix-team-video-20261029` | `5fc4aa2` | 59 ahead, 56 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/remotes/origin/codex/halyard-autonomy-hardening-2026-09-28` | `34e6197` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/codex/momentcircuit-native-clips-2026-09-28` | `0450d90` | patch-equivalent, merge is a no-op | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/develop` | `a1b6558` | merged (ancestor) | protected |
| `refs/remotes/origin/docs/clipping-operator-market-2026-09-27` | `7f82552` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/docs/momentcircuit-account-growth-2026-09-27` | `fe624d2` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/docs/momentcircuit-cadence-templates-2026-09-27` | `776b41d` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/docs/momentcircuit-launch-automation-2026-09-27` | `9154375` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/docs/momentcircuit-niche-portfolio-2026-09-27` | `d71b0ba` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/docs/momentcircuit-simple-format-system-2026-09-27` | `8783c56` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/docs/portfolio-creative-production-20261202` | `2d895fe` | merged (ancestor) | KEPT: head of an open PR |
| `refs/remotes/origin/docs/recipefix-cinematic-quality-reset-20261029` | `a0ea8bd` | 57 ahead, 54 not on develop | KEPT: Docs branch; content is in the PR #100 lineage, root docs/ not imported; archive-only |
| `refs/remotes/origin/docs/recipefix-content-categories-growth-20261029` | `788a239` | 54 ahead, 51 not on develop | KEPT: Docs branch; content is in the PR #100 lineage, root docs/ not imported; archive-only |
| `refs/remotes/origin/docs/recipefix-expanded-creative-toolbox-20261028` | `0fb8f1d` | 52 ahead, 49 not on develop | KEPT: Docs branch; content is in the PR #100 lineage, root docs/ not imported; archive-only |
| `refs/remotes/origin/docs/recipefix-first-team-production-20261029` | `b59dcd4` | 56 ahead, 53 not on develop | KEPT: Docs branch; content is in the PR #100 lineage, root docs/ not imported; archive-only |
| `refs/remotes/origin/docs/recipefix-fortnightly-marketing-20261028` | `8b70ae2` | 52 ahead, 49 not on develop | KEPT: Docs branch; content is in the PR #100 lineage, root docs/ not imported; archive-only |
| `refs/remotes/origin/docs/recipefix-operating-model-pr100-20261028` | `a94b98c` | 51 ahead, 48 not on develop | KEPT: Docs branch; content is in the PR #100 lineage, root docs/ not imported; archive-only |
| `refs/remotes/origin/docs/recipefix-unified-social-film-20261029` | `a157080` | 58 ahead, 55 not on develop | KEPT: Docs branch; content is in the PR #100 lineage, root docs/ not imported; archive-only |
| `refs/remotes/origin/docs/viral-clipping-launch-2026-09-27` | `433f374` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/feat/autonomous-social-v3-2026-09-28` | `7624ad1` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/feat/distribution-readiness-2026-09-26` | `a855edd` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/feat/marketing-lean-lane-poc-20261026` | `2026ab2` | 58 ahead, 55 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/feat/mc-growth-visual-verifier` | `8cc01e8` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/feat/mcv2-content-rewards-bridge` | `2f5ab33` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/feat/mk-fact-bank-60` | `ce6bcdf` | 17 ahead, 16 not on develop | KEPT: Contained in PR #100 lineage (recovered); locked recovery worktree |
| `refs/remotes/origin/feat/mk-format-transform` | `e2f48a0` | 12 ahead, 12 not on develop | KEPT: Contained in PR #100 lineage (recovered); locked recovery worktree |
| `refs/remotes/origin/feat/mk-formats-history-versus` | `301d995` | 46 ahead, 41 not on develop | KEPT: Contained in PR #100 lineage (recovered); locked recovery worktree |
| `refs/remotes/origin/feat/mk-formats-slides` | `c06434e` | 10 ahead, 10 not on develop | KEPT: Contained in PR #100 lineage (recovered); locked recovery worktree |
| `refs/remotes/origin/feat/momentcircuit-blotato-tiktok` | `046d3c2` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/feat/momentcircuit-content-rewards-cloud-submit` | `086f4d0` | 2 ahead, 2 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/feat/momentcircuit-durable-candidate-segments-20260929` | `f3ffd41` | 3 ahead, 3 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/feat/momentcircuit-launch-console-2026-09-27` | `2f39cb3` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/feat/momentcircuit-v2-rewards-bridge` | `b3ca989` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/feat/recipefix-acquisition-pilot-phase1c-20261029` | `f9b1ca5` | 57 ahead, 54 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/feat/recipefix-creative-breakthrough-phase1b-20261029` | `a5ee753` | 57 ahead, 54 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/feat/recipefix-phase2-editorial-20261029` | `6751a80` | 72 ahead, 69 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/feat/recipefix-phase2-food-20261029` | `96e315d` | 68 ahead, 65 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/feat/recipefix-phase2-integration-20261029` | `fbcc2b1` | 84 ahead, 81 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/feat/recipefix-phase2-video-20261029` | `12bf4a6` | 68 ahead, 65 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/feat/recipefix-phase2b-audio-20261029` | `2fbfb25` | 86 ahead, 83 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/feat/recipefix-phase2b-edit-20261029` | `5e5d611` | 86 ahead, 83 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/feat/recipefix-phase2b-editorial-20261029` | `8b8abb9` | 88 ahead, 85 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/feat/recipefix-phase2b-integration-20261029` | `5f4c79e` | 95 ahead, 92 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/feat/recipefix-phase2c-cohesive-film-20261029` | `e4c2365` | 97 ahead, 94 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/feat/recipefix-phase2d-final-action-20261029` | `0fa9e24` | 99 ahead, 96 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/feat/recipefix-product-cinema-phase1a-20261028` | `8b27eb3` | 55 ahead, 52 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/feat/recipefix-reusable-social-studio-20261029` | `31b9d40` | 55 ahead, 52 not on develop | KEPT: Per-video/per-experiment RecipeFix branch with media; archive-only, mine in H1 |
| `refs/remotes/origin/feat/recipefix-team-editorial-20261029` | `cebf428` | 58 ahead, 55 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/feat/recipefix-team-food-20261029` | `52501eb` | 57 ahead, 54 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/feat/recipefix-team-integration-20261029` | `dec9558` | 64 ahead, 61 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/feat/recipefix-team-video-20261029` | `49eb316` | 58 ahead, 55 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/feat/v4-clip-director` | `c031c1e` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/feat/v4-provider-delivery` | `fe15093` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/feat/v4-source-intelligence-director-20261001` | `21bbf05` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/feat/vercel-source-resolver-20261003` | `43b2575` | 7 ahead, 7 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/autonomy-calibration-deadlock-2026-09-28` | `3ca97b1` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/breakout-selection-autonomy-20261003` | `60cc9f8` | 15 ahead, 15 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/cr-read-independent-20261022` | `77782fb` | 1 ahead, 1 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/cr-review-all-platforms-20261114` | `4e29a6a` | patch-equivalent by cherry, merge changes tree | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/deploy-budget-20260929` | `6a143c0` | patch-equivalent by cherry, merge changes tree | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/global-spend-cap-20261002` | `38c6b19` | 13 ahead, 13 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/interview-overscan-20260929` | `be88910` | 2 ahead, 2 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/main-ci-momentcircuit-0093` | `d2da146` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/mc-av-qc-high-overlap-20260930` | `49e262b` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/mc-blotato-account-routing` | `4ae4c2a` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/mc-blotato-idempotency` | `5673d9b` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/mc-cr-bootstrap-once` | `b9a125b` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/mc-exact-artifact-qc-20260929-2005` | `21b45b0` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/mc-provider-media-3h-20261001` | `5fc4897` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/mc-provider-media-3h-build` | `5563d7a` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/mc-quality-build-20260929` | `8d19b12` | 2 ahead, 2 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/mc-quality-proof-20260929` | `0ee9b52` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/mc-vnext-interview-geometry` | `d028b30` | patch-equivalent by cherry, merge changes tree | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/mcv2-exact-cr-readback-20261008` | `b4aea1a` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/mcv2-join-capability-20261009` | `e413696` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/mcv2-live-cr-contract-20261009` | `0dd9f78` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/momentcircuit-auto-captions-2026-09-28` | `f52f006` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/momentcircuit-av-payoff-window` | `f0e6742` | 1 ahead, 1 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/momentcircuit-av-qc-ordered-alignment-2026-09-29` | `8fdcb1c` | 2 ahead, 2 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/momentcircuit-av-semantic-adjudication-20260930` | `2c6b597` | 3 ahead, 2 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/momentcircuit-baked-caption-policy` | `7b4a71f` | 2 ahead, 2 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/momentcircuit-bounded-package-repair-20260929` | `78c8d19` | patch-equivalent by cherry, merge changes tree | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/momentcircuit-candidate-source-window-20260929-gh` | `56beb2b` | 6 ahead, 6 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/momentcircuit-caption-safe-2026-09-29` | `28fa014` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/momentcircuit-fullbleed-interview-2026-09-29` | `7effae8` | 3 ahead, 3 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/momentcircuit-layout-aware-captions` | `360753c` | 4 ahead, 4 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/fix/momentcircuit-layout-aware-captions-20260929` | `21eda76` | patch-equivalent, merge is a no-op | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/momentcircuit-phase14-acceptance-20260929` | `9a8cc6b` | patch-equivalent by cherry, merge changes tree | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/momentcircuit-portable-text-2026-09-28` | `a6136fb` | patch-equivalent by cherry, merge changes tree | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/momentcircuit-renderer-autonomous-v4` | `d69c27c` | 9 ahead, 8 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/momentcircuit-renderer-production-v4` | `5ad1cc2` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/momentcircuit-resvg-trace-2026-09-28` | `7431ebf` | 7 ahead, 6 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/momentcircuit-source-aware-panel-crop-20260929` | `4581d49` | 3 ahead, 3 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/momentcircuit-speaker-switch-20260929` | `186a4ec` | 2 ahead, 2 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/fix/momentcircuit-two-shot-native-20260929` | `4de6afa` | patch-equivalent by cherry, merge changes tree | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/momentcircuit-verified-shot-intervals-20260929` | `6372962` | patch-equivalent by cherry, merge changes tree | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/paid-job-claim-freeze-20261002` | `0526bf9` | patch-equivalent, merge is a no-op | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/source-browser-impersonation-20261003` | `58a8dc5` | patch-equivalent, merge is a no-op | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/spend-cap-one-dollar-20261002` | `b48e92a` | 1 ahead, 1 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/spend-cap-qc-import-20261002` | `b7da7f4` | 18 ahead, 18 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/spend-cap-web-search-field-20261002` | `7103a7f` | 2 ahead, 2 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/fix/v4-miner-candidate-schema` | `f1ff1d8` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/v4-miner-frame-evidence-repair` | `b54496e` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/v4-phaseb-caption-burnin-20260930` | `133c758` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/fix/v4-source-native-caption-mode` | `afdc641` | 1 ahead, 1 not on develop | KEPT: head of an open PR |
| `refs/remotes/origin/fix/v4-source-storage-normalization` | `fd62891` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/impl/momentcircuit-vnext-20260929` | `345ae5b` | 8 ahead, 8 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/main` | `b0f0e65` | merged (ancestor) | protected |
| `refs/remotes/origin/mc-large-source-recovery` | `74cb914` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/momentcircuit-silent-render-fix` | `a2b515d` | 1 ahead, 1 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
| `refs/remotes/origin/ops/momentcircuit-launchpack-2026-09-27` | `90fcf42` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/p0-agent-operating-system` | `59c64f2` | patch-equivalent by cherry, merge changes tree | KEPT: Patch-equivalent by git cherry, but a merge would still change the tree. Not proven, kept |
| `refs/remotes/origin/p1-followup-evidence-fanout` | `0336a6c` | patch-equivalent by cherry, merge changes tree | KEPT: Patch-equivalent by git cherry, but a merge would still change the tree. Not proven, kept |
| `refs/remotes/origin/p1-product-intelligence` | `d138383` | patch-equivalent by cherry, merge changes tree | KEPT: Patch-equivalent by git cherry, but a merge would still change the tree. Not proven, kept |
| `refs/remotes/origin/p2-platform-intelligence` | `5743fc5` | patch-equivalent by cherry, merge changes tree | KEPT: Patch-equivalent by git cherry, but a merge would still change the tree. Not proven, kept |
| `refs/remotes/origin/plan/recipefix-social-studio-20261028` | `60f0206` | 53 ahead, 50 not on develop | KEPT: Docs branch; content is in the PR #100 lineage, root docs/ not imported; archive-only |
| `refs/remotes/origin/rebuild/phase3-brief-observer` | `4e8ade3` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/rebuild/phase3-moment-miner` | `8a4b63e` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/rebuild/phase4-editorial-exact-dedupe` | `4122b48` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/rebuild/phase4-editorial-worker` | `bcbc3ef` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/rebuild/phase4-visual-worker` | `fd017d9` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/rebuild/phase5-qc-worker` | `6ca7766` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/rebuild/phase5-render-throughput` | `9b3dc0b` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/rebuild/phase5-render-worker` | `892dddd` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/rebuild/phaseA-upstream-duration` | `dbd1497` | merged (ancestor) | REMOTE DELETE PREPARED, not run |
| `refs/remotes/origin/test/momentcircuit-vercel-alias` | `fc5a4d5` | 1 ahead, 1 not on develop | KEPT: Worker/Moment Circuit/CR/spend branch: patches not on develop or main, not proven superseded. Deferred to the worker/DB owner |
