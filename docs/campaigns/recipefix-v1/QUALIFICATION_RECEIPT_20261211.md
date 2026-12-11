# RecipeFix campaign v1: qualification and attribution receipt, 2026-12-11

Branch `campaign/qualify-20261211` (off PR #165 head `5280e6c6`). Nothing here is approved, scheduled or published; every placement stays `humanApprovalStatus: pending`. Creative was not regenerated and no historical iteration was re-scored. Ledger spend is unchanged ($18.807023 of $40.85, 0 reservations).

## H-A: what "qualified" now means, and the counts

`qualified_pending_human_review` is a CLAIM derived from evidence on the same placement, and `campaignManifestProblems` refuses it unless: file hashes recomputed from disk match, copy hash matches, technical QC passed, the independent score is 8.5 or more AND hash-bound to the exact current bytes (`review.onCurrentBytes === true`), no defect-class major finding is open, no provenance hold. It is never "accepted": audio listening, rights approval, a live account identity readback and the signed publication approval stay open as `ownerGates` on every placement. Two new statuses: `review_required_current_bytes` (bytes and copy verified, but the score is on earlier bytes or not bound to these bytes) and `held` (weak score, unconfirmed provenance, no receipt). Regenerate with `tools/qualify_manifest.py` (re-derives everything; idempotent).

Placements (85 = 55 scheduled + 22 reserve + 8 optional):

| Bucket | qualified_pending_human_review | review_required_current_bytes | held |
|---|---|---|---|
| Scheduled (21 pieces) | 24 | 31 | 0 |
| Reserve (12 pieces) | 3 | 7 | 12 |
| Optional (2 carousels + A1/B1) | 0 | 2 | 6 |

- Qualified scheduled films (8 pieces x 3 platforms): product intro, before and after, pip board, plan your dinners, nut puzzle, popsicle, Cook with AI, pilot. Their review sha256 equals the current file sha256.
- Four films carry a score on EARLIER bytes (`SCORE_STALE`): half-egg v5 vs reviewed v3, berry v5 vs v2, three-minute-rest v4 vs v2, tomato-court v4 vs v2. Their `review.onCurrentBytes` is now `false`. They need an independent review of the exact current file; none was run (not a re-score of history).
- Scheduled images (4), the halve carousel and the four scheduled texts (x05, x10, x11, x12) have no score hash-bound to their exact bytes (`CURRENT_BYTES_UNVERIFIED`). File mtimes pre-date the reviews, but an mtime is not a hash, so it is not counted.
- Weak texts x04 (8.0), x06 (7.5), x08 (6.5), x09 (8.0) are reserve, `held`, `WEAK_SCORE`; none was scheduled. Stronger existing alternatives recorded where one exists: x04 -> x02 (9.0), x06 -> x07 (8.5, which has its own "confirm the 41 lines" hold); x08 and x09 have none (the privacy-scoped rewrite scored 7.0). No text was rewritten or generated.
- A1 (8.7) and B1 (8.6) stay `held` (`NO_INDEPENDENT_REVIEW_RECEIPT`, `NO_APPROVED_COPY`); their `onCurrentBytes` was a producer sampled-frame score and is now null.
- Product claims are pinned to the 2026-12-08 evidence pack. NOT re-reconciled against current RecipeFix main (recipe UX, tiers) in this pass.
- Gallery regenerated: `/Volumes/T9/Halyard-media/recipefix-campaign-v1-20261209/index.html` (status banner, blockers, owner gates and final link per card; counts table; an approval checklist, every box pending and disabled; A1/B1 playback notes; legacy-review and platform AI-disclosure items). `OWNER_CHECKLIST_20261209.md` and the calendar carry the same status words.

## H-B: attribution

The mismatch: production scoring (`scoring/attribution.ts`) stamps `utm_medium=social`, `utm_campaign=<category>`, `utm_content=<content item UUID>`, and PostHog is queried on `$initial_utm_medium = 'social'` grouped by `$initial_utm_content`. The manifest's own UTMs (`organic_social`, a slug) would be invisible to that query, and RecipeFix's first-party capture (`src/lib/attribution.ts` on main) classifies medium `social` as the social channel while `organic_social` is not in its list. Missing would read as zero.

Resolution (no public URL or account identity changed): the UUID join is kept. `packages/core/src/campaignImport.ts` mints, per placement, a deterministic UUIDv5 content item id (brand + campaign + placement) and the final link through the same `stampUtm`, and rewrites `{link}` or the manifest destination in the copy to that link, then hashes the copy AFTER the link exists (`finalCopySha256`). The stable campaign, content and placement ids stay the report keys (`joinAttributionToCampaign`); the UUID is only the join. The manifest carries each placement's `attributionJoin`; a test recomputes it with the importer, so the Python builder and the TypeScript importer cannot drift. `assertFrozenFinalLink` refuses any restamp, and the existing snapshot digest invalidates an owner approval if the link or copy changes. Scheduled link-bearing copy: only x10 (X and Threads); three reserve texts also carry a link.

Focused tests, all passing: `packages/core/src/campaignImport.test.ts` (14: UUIDv5 known vector; all 85 placements import with no problem and unique ids; manifest join equals importer; stamp medium/UUID; production query medium; determinism; link minted before copy hash; readback refusals; approval invalidation using the real `requireUnchangedSnapshot`; brand isolation; missing is not zero) and `campaignManifest.test.ts` (37, 11 of them new status mutation rejections). Five mutations of the importer each fail the suite (brand dropped from the id, copy not rewritten, manifest link kept, missing coerced to zero, foreign brand accepted). `scripts/brand-dry-run.ts` 13/13.

Not verified here: a live PostHog readback of a stamped link, and RecipeFix first-party capture of a real click (source read only). The importer is a pure library; nothing calls it from the worker or web yet, and it is not in PR #147.

## H-C gate result (appended 2026-12-11)

Clean exact-candidate gate for PR #147 at `fda617d3779d114fe6bbca83dce9dd94b62f5c9e`: all steps PASS (107/107 migrations from scratch, release-shaped 150000+170000, types, vitest 5,495/5,495, tsc and lint in 8 workspaces, web build 107 routes, worker 35 handlers). Detail, the invalid first attempt and the test-written untracked mp3 files that made the script print DIRTY: `docs/production/RELEASE_CANDIDATE_PR147_20261211.md` section 3.
