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
`HALYARD_CRITIQUE_LEDGER`). Three line types: `review` (the five scores, total and pass flag),
`finding`, and `state` (a state change). A state change is a new line, never an edit; a reducer
replays the file to get each finding's current state.

A finding has: asset (the final folder name), version (the MP4 file name and its sha256), review
id, reviewer kind (independent, automated, owner), dimension (hook, story, craft, truth, brand),
category (closed list in `schema.ts`), severity (blocker, major, minor), optional timestamp,
detail, requested fix, state (open, fixed_verified, waived), reason and resolved time. A review
passes at a total of 8.5 or more with every dimension at 1.5 or more.

## Commands

`pnpm mk critique ...` (the older `pnpm mk critique <run-dir>` viewer review still works; the
ledger subcommands are matched by name first).

| Command | What it does |
|---|---|
| `add <review.json>` | Append a review: scores and findings for one asset (or an `assets` array). Re-importing the same file adds nothing. |
| `list [--asset X] [--open]` | Current findings. |
| `resolve --id F... --state fixed_verified\|waived\|open --reason "..."` | Append a state change. A reason is required to close. |
| `brief --asset X` | Plain-text targeted-fix brief: that asset's open findings, blockers first, then major, minor, by time. |
| `patterns` | Categories that are open, or were raised on 2 or more distinct assets, with counts, and whether a check already covers them. |
| `status` | Per asset: latest independent scores, pass or fail, open blockers and majors. Ready means passing scores and no open blocker or major. |
| `check <final-folder> [--dry]` | Run the four prevention checks; on failure append automated findings (once per file version; a re-run adds nothing). Exit code 2 on any failure. |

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
  Uses `caption-alignment.json` or `captions.json` beside the film if the pipeline wrote one, else
  silence detection on the audio tail. A film with no audio fails (end of speech unmeasurable).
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
