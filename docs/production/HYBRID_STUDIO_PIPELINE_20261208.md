# Hybrid studio pipeline: budget, generation lifecycle, model routing, final gate (2026-12-08)

Scope: the engineering contract behind `docs/PAID_HYBRID_CREATIVE_STUDIO_20261208.md` section 3. Sections 1-4 were built with fakes; section 5 (real adapters, every paid entrypoint on the lifecycle, calibration) added real provider calls on 2026-12-08 for $0.3723 of new spend. No cap, key or global switch changed.

## 1. Budget reservation (`packages/marketing/src/ledger.ts`)

The spend ledger stays one JSONL file with one cap (`MK_SPEND_CAP_USD`, default 15, total to date).

- `reserve(estimate, {purpose, provider, model, operationKey})` checks the cap and appends a reservation under an exclusive lock file (`ledger.jsonl.lock`, opened with `wx`). Open reservations count against the cap, for `reserve` and for the legacy `assertCanSpend` alike, so two lanes cannot both spend the last dollars.
- `settle(id, actualUsd, 'provider' | 'estimate', {outcome})` records the actual charge next to the original estimate. Billed failures and rejected outputs settle.
- `release(id, reason)` is only for money that was never billed: nothing was sent, or the provider confirmed no charge.
- A lock whose holder process is dead (or, with no readable pid, older than 30 s) is moved aside atomically and re-checked before it is broken. The primitive is `packages/marketing/src/fileLock.ts`, shared with the job locks.
- The lock sits beside the ledger's REAL path. Every worktree's `runs/ledger.jsonl` is a symlink to one canonical file; before this fix each worktree locked `<its own path>.lock`, so two worktrees could both pass the cap check. Pinned by a test.
- `paidCall(ledger, estimate, meta, call)` is the synchronous form (text and vision completions): reserve, call, settle the actual (even above the estimate). A `NotBilledError` (HTTP error, no output) releases; any other failure settles at the estimate, because its billing is unknown.
- Backward compatible: lines without `kind` are spend as before; reservation and release lines carry `usd: 0`, so an older reader still sums correctly (it just does not see open reservations).

## 2. Generation lifecycle (`packages/marketing/src/generationJobs.ts`)

`estimated -> reserved -> dispatching -> dispatched -> polled -> downloaded -> verified -> provenanced -> accepted | rejected -> settled`

- One JSON file per job under `<store>/jobs/<key>.json`; assets under `<store>/assets/<sha256>.<ext>`. Writes are atomic renames.
- Every transition of a job runs under its own lock (`jobs/<key>.lock`, held across the provider call). The race this closes: a second process reading an `estimated` or `reserved` job used to reserve and dispatch it again. Now it waits, then reuses the first process's record.
- The key is the sha256 of the normalised request, which includes `brand` (required): the same prompt for recipefix and kinolog is two jobs and never shares an output. Key order and whitespace do not matter. An identical request returns the existing record and its asset with no new reservation and no provider call. To try again deliberately, change the request (for example `params.attempt`).
- `dispatching` is written before the send; the operation id is written before any poll is awaited.
- A send whose outcome is unknown (timeout, crash, no id) becomes `submit_unknown`. It is never retried automatically.
- Verification checks the sha256, the sniffed mime against the mode, PNG/JPEG dimensions against the requested aspect, and, through ffprobe (`ffprobeMedia`, the default probe), the codec, dimensions, duration (within 0.5 s of the request) and audio streams (`params.audio: true` requires at least one). A failure rejects the job and settles the charge.
- Crash recovery: an open reservation already held for the key (crash after reserving, before the job file) is adopted, never doubled. A settlement already in the ledger for the reservation (crash after settling, before the job file) is adopted, never written twice. A job left `accepted` or `rejected` is settled by resume. A `released` job (never billed) may run again with a fresh reservation.
- `settleGeneration` settles a synchronous job as soon as its bill is known; `reviewGeneration` then records the verdict without settling twice. `generateAndSettle` is the call for synchronous media.
- Provenance records provider, model, version, operation id, request key, prompt hash, reference hashes, rights note and the AI disclosure.
- `reviewGeneration` records an independent accept or reject; both settle.
- Providers are reached only through the `GenerationAdapter` interface (submit, poll, download). Tests use fakes.

### Resume and reconcile

CLI: `pnpm mk jobs list|resume|reconcile KEY --evidence ... (--found OP | --not-submitted | --lost-billed USD)|abandon KEY --reason ...` with `--store DIR` (default `runs/_generations`, beside the canonical ledger). `abandon` releases the reservation of a job that was never sent.

- After a restart call `resumeGenerations({store, ledger, adapters, rightsFor})`. It skips any job a live process holds. It polls every persisted operation id, finishes downloads and verification, and marks any job left in `dispatching` as `submit_unknown`. It never resubmits.
- For each `submit_unknown`, check the provider dashboard, then call `reconcileSubmitUnknown(deps, key, resolution)` with written evidence:
  - `{found: {operationId}}`: the job exists; it goes back to `dispatched` and the next resume polls it.
  - `{notSubmitted: true}`: the provider has no such job; the reservation is released.
  - `{lostButBilled: {usd}}`: charged but unrecoverable; the reservation settles at the billed amount.

## 3. Model routing table (`packages/core/src/production/models.ts`)

A sibling of the coarse provider router. Each entry: capability, the router capabilities it serves, billing provider, model id, version, modes (`t2i`, `i2i`, `reference`, `i2v`, `t2v`, `tts`, `sfx`, `video_review`), reference-input count, aspect ratios, max seconds, price basis with `priceSource` and `priceDate`, latency, commercial rights note, `calibrationEvidence` (path or null) and the credential variable names.

- `available` is derived at runtime from the presence of a credential variable, never its value. Seeded for the accounts in use today (available once their key variable is present): GPT Image 2.6 Sunburst and Flare and OpenAI TTS (`MK_OPENAI_API_KEY` or `OPENAI_API_KEY`), ElevenLabs v4 voice and sound effects (`ELEVENLABS_API_KEY`). Seeded but `available: false` until configured: Nano Banana 2.1, Omni 1.2 Flash and video understanding (Gemini), Seedance 2.5, Kling 4.0 and Gen-4.5 (Runway).
- Prices are list prices from the studio doc (accessed 2026-12-08) or `null` where no verified figure exists; a `null` price needs a quote for the exact request.
- `selectProductionModel` walks entries in quality-first order and refuses, with a reason per model: unconfigured provider; no calibration evidence when `purpose` is `production` (allowed for `calibration`, flagged for human review); unsupported aspect, duration or reference count; no price and no quote; an estimate above `Ledger.remaining()`.
- `routeProductionWithModels(requirements, context, {remainingBudgetUsd, perRequirement})` connects the table to the router: after `routeProduction` picks the provider kind, each step whose capability a table model serves (and that has an adapter) gets the exact model, adapter and estimate from `selectProductionModel`, with budget deducted step by step. A step with no eligible model becomes a refusal and the recipe is not ready.
- Each entry names its `adapter` (the `GenerationAdapter` provider). Model ids were corrected to what the APIs list: `gemini-omni-1.2-flash` (720p entry added at $0.0695/s, Gemini pricing page), `gemini-3.8-flash` for video review, `gemini-3.8-flash-tts` added, `gemini-nano-banana-2.1`, `gpt-4o-mini-tts`. ElevenLabs is priced at Halyard's plan rate ($0.22/1k characters), not the list price.
- `calibrationEvidence` now points at the four receipts in section 5 (Omni 720p, ElevenLabs v4, Gemini TTS, Gemini video review). Every receipt still says `humanReview: PENDING`; a person should look and listen before production depends on them.

## 4. Final production gate (`packages/marketing/src/productionReviewIntake.ts`)

`finalProductionGate(opts, subject)` is the first call in `makeEggComedy` and `makeGarlicComedy` (the CLI entrypoints). It reuses the existing four-stage review (`requireProductionReview`), so missing, stale or self-approved reviews are refused before any studio, still or video render starts. A stills-only run without a manifest is allowed and recorded as `disclosures.preproduction: 'unapproved_draft_preview'`; a gated run records `approved_for_final`.

Optional subject fields, bound into the existing hashes:

- `shots`: ordered shots with camera, narration, audio cues, reference asset files and generated media. They are hashed into the storyboard artifact, so reordering a shot, editing a cue or changing a reference file makes the review stale. Generated media must come from `shotMediaFromGeneration`, which accepts only an independently accepted, settled generation, and its bytes must still match the recorded sha256.
- `roughCut`: the animatic the reviewer watched. Its hash must match the manifest and is appended to the rendered-scene digest.

Subjects without these fields hash exactly as before. Changing `productionReviewIntake.ts` and the two format files does change the bound source hashes of the egg and garlic episodes, so any review manifest written before this change needs a fresh review.

## 5. Real adapters and the paid-entrypoint audit (`packages/marketing/src/providerAdapters.ts`)

| Adapter (`provider`) | Shape | Request (checked against the official docs, 2026-12-08) | Charge settled |
|---|---|---|---|
| `openai-images` | synchronous | `/v1/images/generations`, or `/v1/images/edits` with reference images | usage tokens x list price; the estimate if no usage |
| `elevenlabs-tts` | synchronous | `/v1/text-to-speech/{voice}/with-timestamps`, `model_id` as requested (`eleven_v4` is listed by `GET /v1/models`); voice id hashed into the key, never stored | `x-character-count` x $0.22/1k (plan rate, `source: estimate`) |
| `gemini-tts` | synchronous | `POST /v1beta/interactions`, `response_format {type: audio}`, `generation_config.speech_config [{voice}]`, `store: false`; WAV 24 kHz mono | usage at $0.50 in / $9 out per 1M |
| `gemini-omni` | asynchronous | `POST /v1beta/interactions` with `background: true`, `store: true`, input `[image (base64), text]`, `generation_config.video_config.task: image_to_video`, `response_format {type: video, aspect_ratio, resolution, duration: "Ns"}`; poll `GET /v1beta/interactions/{id}` (`in_progress` to `completed`/`failed`/`cancelled`); video in `steps[model_output].content[type=video]` | usage: $1.50 in, $12 video out, $9 other output per 1M |
| `gemini-video-review` | synchronous | resumable Files API upload, wait for `ACTIVE`, `POST /v1beta/interactions` with `{type: video, uri, processing: {type: static, fps, content_layers: [frames, audio]}}`, then delete the upload | usage at $0.75 in / $3.75 out per 1M |

A synchronous adapter writes the provider's answer to `<store>/responses/<key>.json` before `submit` returns, so poll and download after a crash read the file and never call again. An HTTP error (no output) is `NotSubmittedError`: released. A timeout or dropped connection is an unknown outcome: `submit_unknown`.

Paid entrypoints (marketing lane), all now on reserve, dispatch, verify, settle or release:

| Entrypoint | Before | Now |
|---|---|---|
| `artImage.ts` art images | check, call, record after | `generateAndSettle` + `openai-images`; run ceiling counts open reservations; identical request reused |
| `studio.ts` `generatedPhoto` | check, call, record a flat $0.05 | `generateAndSettle` + `openai-images`, settles at usage; the existing JPEG cache still hits first |
| `makeShort.ts` `synthWithTimestamps` (used by `makeShort` voiceover and `studio.ts` `voice`) | check, call, record estimate | `generateAndSettle` + `elevenlabs-tts`, ffprobe-verified, settles billed characters |
| `copywriter.ts` `writeCopy` | check, call, record | `paidCall` per attempt |
| `critique.ts` viewer critique | one check for n samples, record each | `paidCall` per sample; HTTP error releases, unparseable answer settles |
| `narratedFilm.ts` | no paid call: narration is local (`prepareLocalNarration`) | unchanged |
| `scripts/preview-beat-photographs.ts` | direct OpenAI images call, no ledger | NOT migrated (a one-off preview script outside the package) |
| `packages/core/src/generation/*`, `core/src/imagery/openai.ts`, `apps/web` momentcircuit routes | the product pipeline, governed by `core/src/cost/budget.ts`, not the marketing ledger | out of scope; not changed |

### Calibration (2026-12-08, through the lifecycle and the canonical ledger)

Receipts, outputs and job files: `/Volumes/T9/Halyard-media/claude-20261208-hybrid-studio/calibration/` (`tools/calibrate-providers.ts` reproduces them; identical requests are reused, so rerunning costs nothing).

| Call | Model | Estimate | Actual | Output |
|---|---|---|---|---|
| Image-to-video, 5 s, 720p, 9:16, Pip reference `pip/ref/pip-ref-front-happy.png` | `gemini-omni-1.2-flash` | $0.60 | $0.3534 (usage) | 720x1280 h264 + AAC, 5.03 s, -22.8 LUFS |
| Video + audio review, fps 2, frames + audio | `gemini-3.8-flash` | $0.05 | $0.0048 (usage) | timestamped JSON review |
| TTS, B1 line 1 (60 characters) | `eleven_v4` | $0.02 | $0.0132 (plan rate) | MP3, 4.05 s, -25.2 LUFS |
| TTS, same line, voice Kore | `gemini-3.8-flash-tts` | $0.02 | $0.0009 (usage) | WAV 24 kHz, 4.00 s, -17.2 LUFS, -1.3 dBFS peak |

New spend $0.3723 of the $4.00 calibration allowance; ledger total $13.7539 of $40.85. Observed: Omni kept Pip's style and headband and made a readable hop, but added a paintbrush that is not in the reference and an unrequested vocal grunt despite "No speech". The Gemini review caught both, with timestamps. Nobody has looked or listened yet: each receipt says `humanReview: PENDING`.

## 6. Foley

`hum` now holds for the requested length: it fades in over 0.4 s and out over the last 0.4 s. Before, it faded out by 0.5 s whatever length was asked. A test renders 6 s and checks its duration and level.

## 7. Hybrid proofs A1 and B1 (`src/formats/hybridProofs.ts`, `video/HybridFilm.tsx`, `tools/hybrid/`)

`pnpm mk hybrid-note|hybrid-onion --out <dir> --review-manifest <json>` call `finalProductionGate` before anything is staged. The preproduction subject binds what Agent C reviewed (concept doc, `SCRIPT_AND_SHOTS-v2.md`, the v2 animatic receipt and the v2 animatic). `pnpm mk hybrid-review-manifest --proof a1|b1` transcribes C's `REVIEW_C_PREPRODUCTION.md` and `REVIEW_C_ROUGHCUT_R3.md`; it refuses unless round 3 says PROCEED and names the animatic hash, and it checks every board against the receipt. Reviewer `agent-c-independent`, producer `agent2-creative-director`. `src/hybridProofs.test.ts` proves a missing, stale (script or animatic) or self-approved review stops both entrypoints before `openStudio`. A final-media review is still required: the films are not accepted.

- **A1**: locked boards (`board916.py`), the cut-in slice alone and stocked 05/06 starts (`a1_frames.py`), three paid Omni 720p shots (05+06, 09, 10) windowed by `a1_clips.py`, and a local bridge in which M's shadow pulls the door (F3f2049a3). The note is a blank card in every picture and is lettered in Remotion: statically on the boards, and along a colour-tracked quad inside the paid swing and the bridge. Foley only. 1080p was skipped because a 1080p call is a new sample, not an upscale of the chosen take.
- **Local vs Omni, door swing** (`production/clips/compare-door-swing-local-vs-omni.mp4`): local animation (cuts, smear, shake) keeps identity exactly and costs nothing, but has no arc. Omni shows the continuous swing that reaches Pip, the one physical gag, at $0.36 a take with five of six takes rejected for drift, teleports or extra props.
- **B1**: no video generation. `b1_plates.py` derives every relay state from one keyframe (hidden, key 2, plume, silenced and dashed, drop), and the onion is the CC0 photograph. Narration is the ElevenLabs brand voice, chosen on ASR WER, terms and timing against Gemini Kore and Charon and the `say` baseline (`production/voice-compare.json`). The cut is timed to the measured takes, and the entrypoint refuses if a take's length changes.
- Receipts: `tools/hybrid/receipts.py` writes `final/production-receipt.json`, which lists every paid take (accepted or not) with model, request, estimated and actual cost, rights and disclosure.

## Not done here

- Pip vector touch-ups (`tools/hybrid/pip_touchup.py`): the band correction worked on the k6 reveal frame, which was used as the shot-09 start. It failed on the tilted k3 frame and on the k7v2 close-up (the cream breaks detection, and the needed 68 px shift would squash the mouth), so those were left uncorrected. The automatic v3 sheet run (`pip_sheets_v3.py`) smeared the 3/4 and side figures and failed the side-arm redraw. Those sheets are NOT acceptable. Redo with hand seeds per figure and bbox compositing.

- `scripts/preview-beat-photographs.ts` still calls OpenAI directly; move it onto `artImage` before it is used again.
- No adapters for Nano Banana, OpenAI TTS, ElevenLabs sound effects or music (Lyria); they stay in the table with `adapter: null`.
- No human review of the calibration outputs.
- Each recipe's foley fade timings other than `hum` still assume the default length.
