# Hybrid studio pipeline: budget, generation lifecycle, model routing, final gate (2026-12-08)

Scope: the engineering contract behind `docs/PAID_HYBRID_CREATIVE_STUDIO_20261208.md` section 3. Code and tests only; no provider was called while building it, and no cap, key or global switch changed.

## 1. Budget reservation (`packages/marketing/src/ledger.ts`)

The spend ledger stays one JSONL file with one cap (`MK_SPEND_CAP_USD`, default 15, total to date).

- `reserve(estimate, {purpose, provider, model, operationKey})` checks the cap and appends a reservation under an exclusive lock file (`ledger.jsonl.lock`, opened with `wx`). Open reservations count against the cap, for `reserve` and for the legacy `assertCanSpend` alike, so two lanes cannot both spend the last dollars.
- `settle(id, actualUsd, 'provider' | 'estimate', {outcome})` records the actual charge next to the original estimate. Billed failures and rejected outputs settle.
- `release(id, reason)` is only for money that was never billed: nothing was sent, or the provider confirmed no charge.
- A lock whose holder process is dead (or older than 30 s) is moved aside atomically and re-checked before it is broken.
- Backward compatible: lines without `kind` are spend as before; reservation and release lines carry `usd: 0`, so an older reader still sums correctly (it just does not see open reservations).

## 2. Generation lifecycle (`packages/marketing/src/generationJobs.ts`)

`estimated -> reserved -> dispatching -> dispatched -> polled -> downloaded -> verified -> provenanced -> accepted | rejected -> settled`

- One JSON file per job under `<store>/jobs/<key>.json`; assets under `<store>/assets/<sha256>.<ext>`. Writes are atomic renames.
- The key is the sha256 of the normalised request (key order and whitespace do not matter). An identical request returns the existing record and its asset with no new reservation and no provider call. To try again deliberately, change the request (for example `params.attempt`).
- `dispatching` is written before the send; the operation id is written before any poll is awaited.
- A send whose outcome is unknown (timeout, crash, no id) becomes `submit_unknown`. It is never retried automatically.
- Verification checks sha256, sniffed mime against the mode, PNG/JPEG dimensions against the requested aspect, and audio/video duration through an injected probe. A failure rejects the job and settles the charge.
- Provenance records provider, model, version, operation id, request key, prompt hash, reference hashes, rights note and the AI disclosure.
- `reviewGeneration` records an independent accept or reject; both settle.
- Providers are reached only through the `GenerationAdapter` interface (submit, poll, download). Tests use fakes.

### Resume and reconcile

- After a restart call `resumeGenerations({store, ledger, adapters, rightsFor})`. It polls every persisted operation id, finishes downloads and verification, and marks any job left in `dispatching` as `submit_unknown`. It never resubmits.
- For each `submit_unknown`, check the provider dashboard, then call `reconcileSubmitUnknown(deps, key, resolution)` with written evidence:
  - `{found: {operationId}}`: the job exists; it goes back to `dispatched` and the next resume polls it.
  - `{notSubmitted: true}`: the provider has no such job; the reservation is released.
  - `{lostButBilled: {usd}}`: charged but unrecoverable; the reservation settles at the billed amount.

## 3. Model routing table (`packages/core/src/production/models.ts`)

A sibling of the coarse provider router. Each entry: capability, the router capabilities it serves, billing provider, model id, version, modes (`t2i`, `i2i`, `reference`, `i2v`, `t2v`, `tts`, `sfx`, `video_review`), reference-input count, aspect ratios, max seconds, price basis with `priceSource` and `priceDate`, latency, commercial rights note, `calibrationEvidence` (path or null) and the credential variable names.

- `available` is derived at runtime from the presence of a credential variable, never its value. Seeded for the accounts in use today (available once their key variable is present): GPT Image 2.6 Sunburst and Flare and OpenAI TTS (`MK_OPENAI_API_KEY` or `OPENAI_API_KEY`), ElevenLabs v4 voice and sound effects (`ELEVENLABS_API_KEY`). Seeded but `available: false` until configured: Nano Banana 2.1, Omni 1.2 Flash and video understanding (Gemini), Seedance 2.5, Kling 4.0 and Gen-4.5 (Runway).
- Prices are list prices from the studio doc (accessed 2026-12-08) or `null` where no verified figure exists; a `null` price needs a quote for the exact request.
- `selectProductionModel` walks entries in quality-first order and refuses, with a reason per model: unconfigured provider; no calibration evidence when `purpose` is `production` (allowed for `calibration`, flagged for human review); unsupported aspect, duration or reference count; no price and no quote; an estimate above `Ledger.remaining()`.
- Every `calibrationEvidence` is null today, so production selection refuses every generative model until a calibration receipt is committed and its path recorded.

## 4. Final production gate (`packages/marketing/src/productionReviewIntake.ts`)

`finalProductionGate(opts, subject)` is the first call in `makeEggComedy` and `makeGarlicComedy` (the CLI entrypoints). It reuses the existing four-stage review (`requireProductionReview`), so missing, stale or self-approved reviews are refused before any studio, still or video render starts. A stills-only run without a manifest is allowed and recorded as `disclosures.preproduction: 'unapproved_draft_preview'`; a gated run records `approved_for_final`.

Optional subject fields, bound into the existing hashes:

- `shots`: ordered shots with camera, narration, audio cues, reference asset files and generated media. They are hashed into the storyboard artifact, so reordering a shot, editing a cue or changing a reference file makes the review stale. Generated media must come from `shotMediaFromGeneration`, which accepts only an independently accepted, settled generation, and its bytes must still match the recorded sha256.
- `roughCut`: the animatic the reviewer watched. Its hash must match the manifest and is appended to the rendered-scene digest.

Subjects without these fields hash exactly as before. Changing `productionReviewIntake.ts` and the two format files does change the bound source hashes of the egg and garlic episodes, so any review manifest written before this change needs a fresh review.

## Not done here

- No real provider adapters (OpenAI images, ElevenLabs, Runway, Gemini) behind `GenerationAdapter`; no ffprobe-based probe wired into a caller.
- No calibration receipts, so no model is production-eligible yet.
- The router does not yet call `selectProductionModel`; callers use both.
- No CLI command for resume or reconcile; call the functions directly.
