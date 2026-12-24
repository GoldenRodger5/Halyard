# Second brand proof (KinoLog), 2026-12-08

Question: is Halyard genuinely multi-brand? Method: code and config reading plus grep for RecipeFix coupling. Nothing was built, rendered or run. A config-only dry run was considered and not executed: the loader needs `node_modules` (not installed in this worktree) and the existing loader test already covers the KinoLog pack (see CANON: "Loader verified four claims, zero quotable, product posts paused").

Tags: VERIFIED = read in code; UNVERIFIED = needs DB or a run.

## Verdict

Halyard is two systems under one name, and only one of them is multi-brand.

1. **The studio/worker core is brand-parametric (VERIFIED).** Brand identity lives in rows, not code: `products` (id, name, `brand_tokens`, `content_rules`, `destinations`, `connector_type`, `connector_config`, timezone), `brand_voices` (persona, do/dont rules, mix targets), `social_accounts` (platform handle, `routing_scope`), `slots`, `onboarding_state`. A composite FK on `(account_id, routing_scope)` makes a brand post on another brand's account structurally impossible (`supabase/migrations/0014_accounts_destinations_campaigns.sql`), re-asserted in `publish.ts` (`RoutingViolation`). KinoLog is already seeded this way (`supabase/seeds/kinolog.sql`: palette, Bricolage Grotesque, banned phrases, forbidden claims, voice, Instagram and TikTok accounts as `draft_only`) and the product-creation screen is generic (`apps/web/src/app/(studio)/master/product/new/page.tsx`). Commit 888e46f ("a second product proves what one product hides") already fixed real leaks found by running KinoLog through the pipeline (per-product source domains in `apps/worker/src/formatWriter.ts`, `resolveBrand` accepting both snake and camel token keys in `packages/render/src/brand.ts`).
2. **The marketing lane that produced the 53 drafts and 38 placements is RecipeFix-only (VERIFIED).** `packages/marketing` is where the Pip films, carousels, quiz and "tie" lines come from. Its only brand parameter is a string `--brand` that selects a Blotato account (`BLOTATO_ACCOUNT_<BRAND>_<PLATFORM>`, fail-closed with a cross-brand clash check, `packages/marketing/src/publish.ts` ~69) and labels imports (`importCampaign.ts`). Everything that creates content reads RecipeFix directly.

So a second brand can be onboarded into the studio today; it cannot yet be produced by the lean lane without code changes.

## Where brand identity and config live

| What | Where | Multi-brand? |
|---|---|---|
| Product row, tokens, rules, destinations | DB `products` (seed: `supabase/seed.sql`, `supabase/seeds/kinolog.sql`) | Yes |
| Voice | DB `brand_voices`, applied by `packages/core/src/generation/copywriter.ts` and `qc/slopFilter.ts` | Yes |
| Accounts and routing | DB `social_accounts.routing_scope`, FK-enforced | Yes |
| Render tokens | `resolveBrand(products.brand_tokens)` in `packages/render/src/brand.ts`; falls back to `DEFAULT_BRAND` (RecipeFix terracotta `#C4714A`, cream, Instrument Serif) when tokens are missing | Yes, with a RecipeFix default |
| Product facts | Connector (`packages/core/src/connectors`), only an adapter for `recipefix` exists; KinoLog uses `connector_type 'none'` so no live artifacts | Partly |
| Marketing knowledge pack | Product repo at a pinned commit, five files (`claims.yaml`, `product.md`, `brand.md`, `learnings.md`, `state.json`), loader `packages/marketing/src/knowledge.ts` (product-agnostic). KinoLog candidate at `docs/marketing/second-brand-candidates/kinolog-4bedfa57/`: pinned to commit 4bedfa57, `canonical_product_owned: false`, `publication_enabled: false`, 4 claims, none quotable | Loader yes; pack is a candidate only |
| Lean-lane ideas | `packages/marketing/ideas/recipefix.yaml`, loaded by `loadIdeas()` with a hardcoded default path | No |

## What a second brand must supply

1. A `products` row: id, name, website, `brand_tokens` (primary, background, ink, muted, accent, headingFont, bodyFont), `content_rules` (banned phrases, forbidden claims), `destinations`, timezone.
2. A `brand_voices` row with do/dont rules, examples, mix targets.
3. `social_accounts` with handles and `routing_scope`; for the lean lane also `BLOTATO_ACCOUNT_<BRAND>_<PLATFORM>` ids and `BLOTATO_HANDLE_*` (names only here, values not read).
4. A product-owned five-file knowledge pack at a pinned commit with at least some claims at `live` or `live_receipt`. KinoLog has none quotable today, so any KinoLog product claim would be blocked by `productPostsPaused`/claim gating. This is the real blocker, not code.
5. An ideas file per product (`packages/marketing/ideas/<product>.yaml`) and a way to select it.
6. Own characters, series identity and art direction (the pack says: no RecipeFix food art, Pip, logos or customer captures), plus rights for any film imagery (no stills, posters or trailers transferred).
7. A connector adapter if live product artifacts are wanted (`MCP_ADAPTERS` and `ARTIFACT_REHYDRATORS` in `connectors/index.ts` are keyed by product id; adding one is a one-line registration plus an adapter).

Drift found: two different KinoLog palettes exist. The DB seed has primary `#e3b341`, background `#141210`, ink `#ede8e0` (from the live-site brain report, `docs/brain-kinolog.md`); the candidate `brand.md` has amber `#e7b24a`, background `#0f0d0b`, ink `#f2ece2` (from the pinned stylesheet at 4bedfa57). Pick one source of truth before any KinoLog render.

## Hardcoded RecipeFix couplings, ranked by blast radius

1. **`loadIdeas()` default path and 10 format modules** (`packages/marketing/src/runContext.ts:67`; callers in `formats/{history,recipe,slides,lead,app,transform,versus,quiz,film,list}.ts`, `cli.ts`). No `--product` flag exists. Every format is bound to `ideas/recipefix.yaml`, the RecipeFix repo path (`product_repo: /Users/isaacmineo/PROJECT_2025/recipe-fix`), proof commit and knowledge ref. This is the gate that makes the lean lane single-brand.
2. **Pip and the food-puzzle series** (`packages/marketing/video/Pip*.tsx`, `video/sets`, `video/props`, `src/formats/{pipEgg,pipPilot,pipRest,tomatoCourt,garlic,foodPuzzle}.ts`; 13 TypeScript files use "Pip"). Character, set pieces and food physics are not parameterised. KinoLog needs a different cast; none of this is reusable except the pipeline mechanics.
3. **Content taxonomy `P01..P06, E01..E05, C01..C04`** (`packages/marketing/src/socialStudioContract.ts`): categories are literally RecipeFix ("RecipeFix introduction", "Recipe rescue", "Ingredient swap"). `CORE_PLATFORMS` there is X, Instagram, TikTok, YouTube only (no Threads, Pinterest, Bluesky).
4. **Visual identity baked into compositions and review pages**: terracotta `#C4714A`, cream `#FAF8F3`, ink `#2A2320` and Instrument Serif appear in 19 files under `packages/marketing/{src,video}` (for example `src/studio.ts`, `src/reviewPage.ts`, `formats/{history,recipeNugget,productIntro,carousel}.ts`, `video/{VersusShort,RecipeShort}.tsx`) plus `packages/render/src/brand.ts` DEFAULT_BRAND and `packages/render/src/video/root.tsx` (9 compositions with `wordmark: 'recipefix'` defaults). A missing token silently renders as RecipeFix (the failure `resolveBrand` documents).
5. **Outbound URLs and handles in generated copy**: `https://recipefix.app` is appended by `formats/{history,versus,transform}.ts`, `slides.ts`, in `video/*` (7 files) and `scripts/` (2 files). Handles `@recipe.fix`, `@recipefix`, `@Recipe_Fix` are documented in `packages/core/src/setup/kit.ts` and `apps/web/src/lib/connections.ts` (expected-handle logic). A KinoLog post from these formats would link to RecipeFix.
6. **`'recipefix'` as the default product id** (44 occurrences across 26 non-test files): worker handlers `newsletter`, `clusterRejections`, `watch`, `detectRelease`, `reviews`, `capture`, `digest` use `job.payload.productId ?? 'recipefix'`; web routes `compose/queue`, `wires/finds`, `rundown/campaigns`, `gallery/stock/*`, `api/oauth/[platform]/start`. A job without a product id silently becomes a RecipeFix job. Low risk when a product id is always supplied, high impact when it is not.
7. **Capture and release detection**: `apps/worker/src/handlers/capture.ts` (fallback `https://recipefix.app`, alt text "in RecipeFix", `RECIPEFIX_WEB_URL`), `detectRelease.ts` (Vite bundle-hash fingerprint written for recipefix.app), and the capture flow `adapt_and_reveal`.
8. **Connector and evidence**: only `RecipeFixConnector` exists (`packages/core/src/connectors/recipefix.ts`, MCP tool names); the scheduled `scheduler.ts` job text, `agents/registry.ts` and `readiness/readiness.ts` messages mention RecipeFix and Lovable specifically; migration `0059_recipefix_signal_sources.sql` seeds RecipeFix-only signal sources.
9. **Food vocabulary in generic modules**: `packages/core/src/creative/longform.ts`, `generation/hooks.ts`, `generation/hookCraft.ts`, `qc/*` reference recipes and ingredients in examples and checks. Mostly prompt wording, but QC checks that assume food will mis-grade film copy.
10. **Operator UI**: Halyard's own studio uses the RecipeFix terracotta and Instrument Serif (`apps/web/src/app`, `packages/ui`) and `layout.tsx` says "content system for RecipeFix". Cosmetic.

Test fixtures (`qc/__fixtures__`) and comments are excluded from the ranking.

## What is NOT a coupling (credit where due)

Account routing and publishing identity are brand-safe by construction (FK, `RoutingViolation`, signed identity readback, fail-closed `accountFor` with a clash refusal). The knowledge-pack loader, claim statuses and `productPostsPaused` are product-agnostic. The render token resolver accepts any brand's tokens.

## Smallest honest path to a second brand in the lean lane (not started)

1. Add `--product` to `loadIdeas` and thread it through the ten formats; add `ideas/kinolog.yaml` pointing at the KinoLog repo and a product-owned pack.
2. Replace literal brand constants in `studio.ts`, `reviewPage.ts` and the compositions with `resolveBrand(product)`; remove the `DEFAULT_BRAND` silent fallback for non-RecipeFix runs (throw instead).
3. Replace appended `https://recipefix.app` with `destinations.web` from the product row.
4. Get a product-owned canonical pack with at least one `live_receipt` claim, and reconcile the two palettes.
5. Define a KinoLog cast and format set (no Pip reuse).

## Not verified

Live `products` rows (only the seed was read), whether KinoLog exists in production, the Blotato accounts mapped to KinoLog, and the loader result against the candidate pack in this commit (not re-run).
