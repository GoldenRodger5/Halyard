# Critique ledger

Status: built 2026-12-08 for the RecipeFix launch campaign (quality gate, sections 5 and 6 of
`docs/RECIPEFIX_CAMPAIGN_V1_20261208.md`).

## What it is

A record of every finding a reviewer (or an automated check) raises on a finished film, kept
before anything is published. It exists for two jobs: a fix pass reads only the open findings for
one asset and changes only those, and a category that keeps coming back becomes a check, so the
next film cannot fail the same way.

Code: `packages/marketing/src/critique/`. Store: append-only JSONL, default
`/Volumes/T9/Halyard-media/critique-ledger/ledger.jsonl` (override with `--ledger <file>` or
`HALYARD_CRITIQUE_LEDGER`). Four line types: `review` (the five scores, total and pass flag),
`finding`, `check` (one run of the automated checks on one file version: which passed) and `state` (a state change). A state change is a new line, never an edit; a reducer
replays the file to get each finding's current state.

A finding has: asset (the final folder name), version (the MP4 file name and its sha256), review
id, reviewer kind (independent, automated, owner), dimension (hook, story, craft, truth, brand),
category (closed list in `schema.ts`), severity (blocker, major, minor), optional timestamp,
detail, requested fix, state (open, fixed_verified, waived, superseded), reason and resolved time. A review
passes at a total of 8.5 or more with every dimension at 1.5 or more.

`superseded` is not `fixed_verified`: it means a newer file version made the finding moot (the automated check
now passes, or fails again and the new finding replaces it). Nobody verified a fix by hand, so it is kept apart
in the record and never counted as a defect.

## Commands

`pnpm mk critique ...` (the older `pnpm mk critique <run-dir>` viewer review still works; the
ledger subcommands are matched by name first).

| Command | What it does |
|---|---|
| `add <review.json>` | Append a review: scores and findings for one asset (or an `assets` array). Re-importing the same file adds nothing. |
| `list [--asset X] [--open] [--all]` | Current findings. Superseded findings are hidden unless `--all`. |
| `resolve --id F... --state fixed_verified\|waived\|superseded\|open --reason "..."` | Append a state change. A reason is required to close. |
| `brief --asset X` | Plain-text targeted-fix brief: that asset's open findings, grouped (open on the current version, then open from an earlier version that no check has re-verified), blockers first, then major, minor, by time. Superseded findings are never printed, only counted. |
| `patterns` | Categories that are open, or were raised on 2 or more distinct assets, with counts, and whether a check already covers them. Superseded findings are not counted. |
| `status` | Per asset: latest independent scores, open defects, awaiting owner, checks state, readiness level (below). |
| `check <final-folder> [--file <name>] [--dry]` | Run the four prevention checks on the current final; on failure append automated findings (once per file version); supersede older-version findings (below). Exit code 2 on any failure. |

Review file shape: `{ assetId, reviewId, reviewerKind, scores: {hook, story, craft, truth, brand}, findings: [{dimension, category, severity, timestampSec?, detail, requestedFix}] }`.
The seed is `packages/marketing/src/critique/seed/independent-review-20261208.json`.

## The loop

1. Review the finished film (independent reviewer, scores plus findings).
2. `add` the review.
3. `brief --asset X` and hand it to whoever fixes the film. Change only what it lists.
4. Targeted fix, new render in a new folder.
5. `check <new folder>`: the automated checks must pass.
6. Re-review only the fixed findings, not the whole film again.
7. `resolve` each one as fixed_verified (say what was checked) or waived (say who accepted it and why).

At most three rounds. If findings are still open after the third, replace the concept; do not
keep polishing. After publishing, the performance loop (`learn.ts`) takes over.

## Prevention checks

Pure evaluators in `checks.ts`, wrapped to read an MP4 through ffmpeg and ffprobe (niced).

- `finalHold`: the last narration or caption must end at least 1.0 s before the end of the file.
  Uses caption timing if the pipeline wrote one, else silence detection on the audio tail (see "finalHold: which
  method decided"). A film with no audio and no timing fails (end of speech unmeasurable).
- `coverFrame`: frame 0 must have detail (grayscale standard deviation 12 or more) and must not
  differ from the 0.5 s frame by more than 40 on a 0 to 255 scale.
- `frameUse`: samples 1 frame per second; a frame counts as empty when over 40 percent of its
  lower half is flat background; the film fails when more than half the frames are empty.
- `dashes`: no em or en dash in `post.txt`, `narration-script.txt`, caption files, or the
  record's visible copy, script and post text.

Thresholds are starting points calibrated on the 2026-12-08 films, not measured limits. Look at the
frame before arguing with a failure, and adjust the constant (`COVER`, `FRAME_USE`) with a test.

## How a repeated category becomes a check or a brief line

Run `patterns`. A category on 2 or more assets with "no automated check yet" is a candidate. If a
machine can see it (pixels, timing, text), write a pure evaluator in `checks.ts`, add it to
`runChecks`, add its category to `CATEGORY_CHECK` in `ops.ts`, and test it on a small synthetic
film, mutating the threshold to confirm the test fails. If only a person can see it (overstated
claim, weak hook, thin sourcing), add one line to the production brief that names the failure and
the rule, so the maker meets it before the reviewer does.

## Which file is checked

`check` takes the folder's CURRENT final: `--file <name>` if given, else the file named by `record.json`
`final.file` (base name only), else the folder's only `.mp4`. A folder with several `.mp4` files and neither
fails with the list; it never guesses. `--file` naming something other than `record.json` `final.file` is allowed
with `--dry` only, so an old version can be looked at without writing to the ledger.

## Versions: superseded, not double counted

Every automated finding carries the file name and sha256 it was found on. `check` also records one `check`
line (which checks passed on that sha256; a repeat with the same outcome adds nothing). Then, for every
OPEN automated finding on the same asset, of the same check (its detail starts `[finalHold]`, `[coverFrame]`,
...), on an older sha256: if the new run passes that check the finding becomes `superseded` ("check X passes on
file"); if it fails again the finding becomes `superseded` ("replaced by <new id>") and the new one is the only
open one. `list`, `patterns`, `status` and `brief` therefore count one defect once. Human (independent or owner)
findings are never superseded by a machine run; resolve them by hand after re-review. The asset's current
version is the file of its most recent review, finding or check run.

## Readiness: ready_for_owner and approved

Owner gates (`audio_unverified`, `missing_disclosure`) are not defects in the film: only a person can clear
them (listen to the audio, rule on a disclosure). `status` reports them in their own column, "awaiting owner",
and they never count as an open blocker or major.

- `ready_for_owner`: the latest independent or owner scores pass, the latest check run on the current version
  passed every check, and no blocker or major is open apart from owner gates. Hand it to the owner.
- `approved`: ready_for_owner and no owner gate is open either. It means no gate is OPEN; it does not prove the
  owner looked, so raise `audio_unverified` for any film whose audio nobody has heard.
- Otherwise `not_ready`. The `checks` column says `not run` (no check run on the current version), `pass` or `fail`.

## finalHold: which method decided

In order: caption/narration timing the pipeline wrote, then silence detection. Timing is authoritative when
present because a music bed or foley after the last word counts as speech to a silence detector. Sources, all
in seconds: `record.json` `final.lastCaptionEnd` (or `captionEnd`, `narrationEnd`), the same keys at the top of
`render-receipt.json`, `caption-alignment.json` `{aligned:[{end}]}`, `captions.json` `{cues:[{end}]}`, or an
`.srt`/`.vtt` named for the final (or the only one). A value outside the file is ignored with a note. The
output and the finding detail say `method caption timing, <source>` or `method silence detection`. As of
2026-12-08 no film folder writes any of these, so every check still falls back to silence; the renderer
should write `final.lastCaptionEnd` into `record.json`.

## Not built: subjectCropped

`subject_cropped` stays a human category. Pixel analysis cannot tell a clipped subject from a full-bleed
background, a card that bleeds by design, or a caption near the edge, so a check would either never fail or
guess. A render-side check on the layout (element boxes against the frame) is the honest version; it needs the
renderer's scene data, not the MP4.
