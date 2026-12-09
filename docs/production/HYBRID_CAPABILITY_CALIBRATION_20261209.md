# Hybrid capability calibration receipt, 2026-12-09

Evidence receipt, not a qualification. **No provider is qualified for unattended use**: every number below comes from one overnight, one producer, three finished or in-review films, and no independent human playback. Figures are read from the one ledger (`runs/ledger.jsonl`, symlinked into this worktree) and from existing receipts on `/Volumes/T9/Halyard-media/claude-20261208-hybrid-studio/`; nothing here was measured again with a paid call.

## Ledger (read 2026-12-09, before any further paid call)
- Total **$18.402** of the **$40.85** cap; **0 open reservations**; 60 reservations, 60 settlements (45 provider-billed, 15 estimate-billed, all `delivered_pending_review`).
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
- "Selected" is deliberate wording. Nothing here has been accepted by an independent reviewer; Gemini video review (19 calls, $0.127, about $0.0067 each) was a producer-side aid, not acceptance.
- Pictures: 47 OpenAI image calls in `hybrid-studio-20261208` (sunburst 23, flare 24) cost $2.53, i.e. about $0.054 each; they fed boards, keyframes, plates and the end-card picture.

## Narration: Gemini TTS versus ElevenLabs (B1, from `B1-onion-second-key/production/voice-compare.json`)
| Voice | Mean WER (Whisper) | Terms heard | Speech s | Loudness per line |
|---|---|---|---|---|
| ElevenLabs v4 "el-brand" | 0.128 | 3/4 | 33.4 | about -25 LUFS before normalising |
| Gemini Kore | 0.155 | 2/4 | 39.4 | about -17 LUFS |
| Gemini Charon | 0.155 | 3/4 | 39.5 | about -19 LUFS |
| macOS Samantha (reference) | 0.178 | 2/4 | 28.5 | about -16 LUFS |
- ElevenLabs v4 was chosen: lowest WER and the shortest speech. Cost: ElevenLabs v4 14 takes $0.243 in the proofs run; Gemini TTS 12 takes $0.019. Gemini is about 12 times cheaper per take and was not chosen on intelligibility of the technical terms.
- Open: "alliinase" is heard by ASR as "allionase" / "Alanis". ASR is not proof of mispronunciation and no human has listened. A model listen was not run: no `GEMINI_API_KEY` or `GOOGLE_API_KEY` is present in this agent's environment (the existing `geminiVideoReviewAdapter` needs it), so **H3 was skipped at $0**. Unblock: export the key in the agent's shell, then run one review of the l2 take (about $0.007, ledger-reserved), recorded as model evidence, never as human listening.

## Total film cost
| Film | Directly attributable | Shared |
|---|---|---|
| A1 The Note | Omni video $4.27 (12 takes) | OpenAI pictures $2.53 for both films |
| B1 The Onion's Second Key | ElevenLabs v4 narration $0.243 (Gemini TTS comparison $0.019); no video generation | same $2.53 |
The ledger has no per-film key, so the $2.53 of pictures cannot be split between the films from the ledger alone; the two proofs together cost about $7.1 of the hybrid runs' $7.55 (the rest is calibration and review).

## Reviewer scope and limits
- Preproduction (concept, storyboard, sampled animatic frames): `agent-c-independent`, ProductionReview gate, unchanged. Scope `sampled_frames`; no full playback, no audio.
- A1 v2: 8.7 on sampled frames, human look and listen (10.4 to 12.8 s chew/click sync) pending.
- B1: scores 7.4, 7.9, 8.3, 8.4 across v1 to v4, all FAIL against the 8.5 bar (each dimension at or over 1.5, total short). v5 is a candidate, scored by nobody; see `FIXPASS_V5.md`. No audio listened by any reviewer.
- Generated-shot acceptance (new, this overnight) and final five-dimension review and human publication approval are four separate records; this receipt proves none of the last three.

## Latest candidate hashes
- A1 v2: `245339482f80fe8820a2023e5fd618d5d9d411c3437f1ba8bb9a7830fafbf432`.
- B1 v4: `b40e1d231e324f90aa12eeadb530acc03f7280e254d6a7ccc152188ae89784a3`. B1 v5: `78a7d7780c65bc097cd7d77e01c0e66fc4d5d8864389c04f6ac463e7cee0a127` (unscored candidate; `FIXPASS_V5.md`). Proof C rough cut v1: `4f8b80a2a31be7860ae88ba2b9102dc1b62c56d53cce39ad6b375cfc2b653a14` (unapproved).
