# RecipeFix claims pack, reconciled to current main (2026-12-11)

Reconciles the Halyard campaign's claim source against RecipeFix `main` at **f8306be6d** (read with `git -C recipe-fix show f8306be6d:<path>`, read-only). It supersedes the **current** column of `PRODUCT_EVIDENCE_PACK_v1_20261208.md` (sha256 `a81c91ae0b86446187507182818a93444a0557c8ebe44cdbb8bc6342ee62c986`, source commit `2d95b60e3`, kept unedited in the `rf-landing-20261207` worktree as **history**). Where this file and the old pack disagree, this file wins; where either disagrees with the product file it names, the file wins. Re-verify after any RecipeFix release.

## What changed between 2d95b60e3 and f8306be6d (claim-relevant only)

| Topic | Old pack (history) | Current main f8306be6d | Effect on campaign copy |
|---|---|---|---|
| Assistant name | "Cook with AI" (`COOK_WITH_AI.name`) | **"Ask RecipeFix"** (`src/lib/cookAssistant/claims.ts` `name`; `entitlements.ts` row, `PLUS_VALUE_ROWS`). The exported constant is still `COOK_WITH_AI`. Tagline unchanged: "Ask about a recipe while you cook, or have it changed." Still Plus only. | Copy names **Ask RecipeFix**. Media whose on-screen text or narration says "Cook with AI" is **held**, not captioned around. |
| Plan promise | "Plan your week in a minute" (already retired 2026-12-08) | `PLUS_OUTCOMES.plan` = "Plan a week of dinners" | Never write a duration. |
| Find | listed as a beat | **Find is a web tab** (`navigation.ts` key `find`, path `/what-should-i-eat`, `nativeRole: "none"`, owner 2026-12-10). The iOS app reaches it from Home until its bar adds it. | "Find" is a web claim. Native-capture media (five tabs: Discover, Plan, Home, Grocery, Cookbook) must not be described as having a Find tab. |
| How an adaptation starts | "Adapt" as a verb from Home, any recipe, Discover, extension, share sheet | Recipe-first: **"Open a recipe, choose your changes, Make it fit"** (`AdaptStartBand.tsx`; cards and sheets say "Make it fit", `CandidateResults.tsx`, `FixSheet.tsx`). | Prefer "make a recipe fit how you eat". Do not tell a viewer to "tap Adapt". |
| Prices, trial, free limits | $3.99/month, $27.99/year; 2 + 3 adaptations, 5 saves | **Unchanged** (`pricing.ts` PLANS; `policy/limits.ts` has no diff since 2d95b60e3; `FREE_TIER_STORY` unchanged). | Do not quote prices in social copy anyway; read `pricing.ts` first if one is ever needed. |
| Search | `WEB_SEARCH_PAUSED` flag | Flag still exists (`webSearchState.ts`). Find relevance/paging was reworked by Lovable after the last full run. | Say "search RecipeFix recipes and picks"; do not describe ranking quality. |

Not independently qualified: main after the Mac gate run (the release checkpoint says so). Every statement above is a **repository** fact, not a production observation.

## Approved claim wording (current)

C1 "Ingredients and steps, rewritten." · C2 "Adapt a recipe for your diet, servings and substitutions." · C3 "Nutrition estimates" (always "estimate") · C5 "A shopping list comes with every recipe." · C6 "Plan a week of dinners and turn it into one grocery list." (Plus) · C7 "Cook Mode, step by step." · **C8 "Ask RecipeFix: ask about a recipe while you cook, or have it changed." (Plus only)** · C9 "See what you can cook from what you have." · C16 "Free, no account to start." Everything in section 4 (Forbidden claims) of the history pack still applies unchanged.

## Privacy and absolutes (new rule for campaign copy)

The app's own sentences ("RecipeFix never saves [photos]", "visible only to you") are product copy with tests behind them. **Do not repeat an absolute in social copy**: no "never", "always", "only you", "100% private", "deleted forever". If privacy is the subject, say what the app says in its own words and point to the privacy page. Claims C11 and C12 of the history pack are therefore **not approved for social use**.

## Media reconciliation (exact on-screen UI)

| Media (current bytes) | On-screen UI | Verdict |
|---|---|---|
| `recipefix-before-after-v3.mp4` (Nov 13 recorded result, native build 140 capture) | five-tab native bar, button reads "Adapt recipe", end card dated "Recorded gluten-free result, Nov 13, 2026" | No renamed label. Button wording predates "Make it fit" on the web; the caption makes no claim about labels and the end card dates the recording. Usable, flagged. |
| `recipefix-product-intro-v3.mp4`, `recipefix-one-week-one-list-v3.mp4` | same capture family; no assistant label | Usable, flagged the same way. |
| `recipefix-cook-with-ai-v7.mp4` (`rfv1-w4-cook-with-ai-story`) and the Cook with AI carousel | says "Cook with AI" | **Held: stale product name.** No re-render (default). Substitute from qualified reserve. |
| `x08`, `x09` texts (no media) | n/a | Caption renamed to "Ask RecipeFix" by `CLAIM_REVISIONS` in `tools/qualify_manifest.py`; hash recomputed, prior hash kept as history. |
| Pip films, pan-area carousel, x11 | no product UI | Unaffected. |

Copy revisions are applied by `tools/qualify_manifest.py` (`CLAIM_REVISIONS`), never by hand-editing the manifest, so they survive a rebuild and carry `copyRevision.priorCopySha256`.
