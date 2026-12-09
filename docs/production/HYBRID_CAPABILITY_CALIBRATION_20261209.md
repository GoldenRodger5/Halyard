# Hybrid capability calibration receipt, 2026-12-09

Evidence receipt, not a qualification. **No provider is qualified for unattended use**: every number below comes from one overnight, one producer, three finished or in-review films, and no independent human playback. Figures are read from the one ledger (`runs/ledger.jsonl`, symlinked into this worktree) and from existing receipts on `/Volumes/T9/Halyard-media/claude-20261208-hybrid-studio/`; nothing here was measured again with a paid call.

**Reconciled 2026-12-09 (H1, after the first version of this file).** The first version said B1 v5 was unscored and the Gemini audio check was skipped; both were true when it was written and are not now. Current truth, each line checked against its source: B1 v5 scored **8.6 PASS** on sampled frames (`coordinator-review-20261209-b1-v5`, critique ledger, bound to sha256 `78a7d778…0a127`; a coordinator-authored review, no audio heard by a person); the Gemini `gemini-3.8-flash` prompted audio check **ran** on the 'alliinase' line (4.4 to 9.7 s) and heard "AL-ee-uh-nays", matching the standard pronunciation, at **$0.003**; that result is **model evidence, biased by a prompt that named the intended word, and is not human listening**. Spend is **$18.40502** of $40.85 with **0 open reservations** (60 reservations, 60 settlements; read from `runs/ledger.jsonl` again for this edit).

## Ledger (read 2026-12-09, before any further paid call)
- Total **$18.40502** of the **$40.85** cap; **0 open reservations**; 60 reservations, 60 settlements (45 provider-billed, 15 estimate-billed, all `delivered_pending_review`). The $18.402 first printed here was read before the $0.003 Gemini audio check was booked.
- Hybrid runs: `hybrid-studio-20261208` $2.532 (OpenAI images only), `hybrid-proofs-20261208` $4.585, `calibration-20261208` $0.372, `agent3-review-20261208` $0.063. The remaining ~$10.85 is earlier campaign work and is not part of the hybrid film cost.
- By model across the ledger: gpt-5.5 $5.177 (264 calls), Gemini Omni 1.2 flash $4.618 (13), gpt-image-2.5 $4.40 (88), gpt-image-2.6 sunburst $1.499 (23), ElevenLabs multilingual v2 $1.273 (42, earlier campaign), gpt-image-2.6 flare $1.033 (24), ElevenLabs v4 $0.256 (15), Gemini video review $0.127 (19), Gemini TTS $0.020 (13).

## Local animation versus Omni, the door swing (A1 shots 05+06)
- Local (`production/clips/local-swing.mp4`, 2.93 s): $0, keeps Pip's identity exactly, no arc (cuts, smear, shake).
- Omni 720p image-to-video: the continuous swing that carries Pip around the door, the one physical gag. $0.35 to $0.36 a take (12 takes in the proofs run, 1 calibration take). **Take 1 of 6 for shots 05+06 variants reached the producer's selection; five of six were rejected for drift, teleports or extra props** (`docs/production/HYBRID_STUDIO_PIPELINE_20261208.md`). Side by side: `compare-door-swing-local-vs-omni.mp4`.
- Choice: Omni for the three shots that need motion (05+06, 09, 10), local for the bridge. This was the **producer's selection** (`selection.json` says so in its own note). It has no independent acceptance; the new `hybrid_generated_shot_acceptance` record (`packages/marketing/src/hybridShotAcceptance.ts`) is what would supply it, and none exists for A1 yet.

## Cost per usable generated second and per selected asset
- 12 A1 takes (3 shots, 12 mp4 in `A1-the-note/production/takes`), about 3 s each, about $0.355 each: **$4.27** in the proofs run, **$4.62** with the one calibration take.
- Three takes were selected: 3.200 + 2.833 + 3.000 = **9.03 s** of clip, of which the windows in `selection.json` use 3.2 + 2.8 + 3.0 = 9.0 s.
- **Cost per selected generated second: about $0.47** ($4.27 / 9.03); about **$0.51** including the calibration take. Per selected asset (a shot): **$1.42 to $1.54** all-in, against about $0.355 for the take itself. Roughly **3 of 4 paid takes were not used.**
- "Selected" is deliberate wording: selected is not accepted. 9 of 12 takes (75%) were rejected, and the three that were kept have not been independently accepted. Nothing here has been accepted by an independent reviewer; Gemini video review (19 calls, $0.127, about $0.0067 each) was a producer-side aid, not acceptance.
- Pictures: 47 OpenAI image calls in `hybrid-studio-20261208` (sunburst 23, flare 24) cost $2.53, i.e. about $0.054 each; they fed boards, keyframes, plates and the end-card picture.

## Narration: Gemini TTS versus ElevenLabs (B1, from `B1-onion-second-key/production/voice-compare.json`)
| Voice | Mean WER (Whisper) | Terms heard | Speech s | Loudness per line |
|---|---|---|---|---|
| ElevenLabs v4 "el-brand" | 0.128 | 3/4 | 33.4 | about -25 LUFS before normalising |
| Gemini Kore | 0.155 | 2/4 | 39.4 | about -17 LUFS |
| Gemini Charon | 0.155 | 3/4 | 39.5 | about -19 LUFS |
| macOS Samantha (reference) | 0.178 | 2/4 | 28.5 | about -16 LUFS |
- ElevenLabs v4 was chosen: lowest WER and the shortest speech. Cost: ElevenLabs v4 14 takes $0.243 in the proofs run; Gemini TTS 12 takes $0.019. Gemini is about 12 times cheaper per take and was not chosen on intelligibility of the technical terms.
- "alliinase" is heard by ASR (Whisper) as "allionase" / "Alanis"; ASR is not proof of mispronunciation. The model listen **was run** later the same morning (H3): `gemini-3.8-flash`, B1 v5 narration 4.4 to 9.7 s, sent with the intended sentence and the standard pronunciation (AL-ee-in-ayss). It heard "AL-ee-uh-nays", matches the standard: yes, a listener would understand: yes, confidence 0.95, **$0.003** (one earlier call hit a retired model name and was unbilled). Limits: model evidence only; the prompt told the model the intended word, which biases the answer; **no person has listened**. The l6 line ("In lab tests, a sharp blade threw fewer, slower droplets than a blunt one") was heard garbled by ASR on the full v5 file though a clip run in v2 got it whole; that was not model-checked. Both lines are on `OWNER_LISTENING_SHEET_20261209.md`.

## Total film cost
| Film | Directly attributable | Shared |
|---|---|---|
| A1 The Note | Omni video $4.27 (12 takes) | OpenAI pictures $2.53 for both films |
| B1 The Onion's Second Key | ElevenLabs v4 narration $0.243 (Gemini TTS comparison $0.019); no video generation | same $2.53 |
The ledger has no per-film key, so the $2.53 of pictures cannot be split between the films from the ledger alone; the two proofs together cost about $7.1 of the hybrid runs' $7.55 (the rest is calibration and review).

## Reviewer scope and limits
- Preproduction (concept, storyboard, sampled animatic frames): `agent-c-independent`, ProductionReview gate, unchanged. Scope `sampled_frames`; no full playback, no audio.
- A1 v2: 8.7 on sampled frames, human look and listen (10.4 to 12.8 s chew/click sync) pending.
- B1: scores 7.4, 7.9, 8.3, 8.4 across v1 to v4, all FAIL against the 8.5 bar (each dimension at or over 1.5, total short). **v5: 8.6 PASS** on sampled frames (hook 1.7, story 1.7, craft 1.7, truth 1.8, brand 1.7; `coordinator-review-20261209-b1-v5`), one open minor finding (caption blink 4.36 to 4.52 s). That score is not an acceptance: it is a coordinator's review of sampled frames, and no audio has been heard by a person (see `FIXPASS_V5.md`).
- Generated-shot acceptance (new, this overnight) and final five-dimension review and human publication approval are four separate records; this receipt proves none of the last three.
- **The shot-acceptance record is now structured (H1).** A new production asset needs an `independent_review_receipt` (reviewer kind, actor and run provenance, decision enum, time, scope, subject hash, every examined file by full hash) that is not the producer's, plus an accepted, settled generation record for every new generated take or narration take (exact model entry, version, capability, mode, product and bytes); only the 11 pinned historical files may be bound without one. The legacy `--legacy-shot-selection` path is closed to new work: it reproduces only A1 v2 and B1 v5 from their pinned inputs, burns "UNAPPROVED LEGACY CANDIDATE" on every frame, and never writes over archived bytes. A1 v1/v2 and B1 v1 to v5 (7 archived hashes) are refused by qualification and by the generated-production review that publication requires. A model becomes production-eligible only through an owner-signed `modelAcceptance` on its calibration receipt for that exact model, version, mode and asset; the old "humanReview starts with ACCEPTED" prefix test is gone and no receipt carries a signed acceptance, so **no model is production-eligible**. The owner HMAC publication approval is unchanged and separate.

## Latest candidate hashes
- A1 v2: `245339482f80fe8820a2023e5fd618d5d9d411c3437f1ba8bb9a7830fafbf432`.
- B1 v4: `b40e1d231e324f90aa12eeadb530acc03f7280e254d6a7ccc152188ae89784a3`. B1 v5: `78a7d7780c65bc097cd7d77e01c0e66fc4d5d8864389c04f6ac463e7cee0a127` (8.6 PASS on sampled frames, coordinator review; audio not heard by a person; `FIXPASS_V5.md`). Proof C rough cut v1: `4f8b80a2a31be7860ae88ba2b9102dc1b62c56d53cce39ad6b375cfc2b653a14` (unapproved).
