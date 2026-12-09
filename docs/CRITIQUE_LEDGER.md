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
| `add <review.json>` | Append a review: scores and findings for one asset (or an `assets` array). Re-importing the same file adds nothing. Resolves the asset version the way `check` does (`folderKind` and `folderVersion`), so slide, image and post folders work as well as video folders. |
| `list [--asset X] [--open] [--all]` | Current findings. Superseded findings are hidden unless `--all`. |
| `resolve --id F... --state fixed_verified\|waived\|superseded\|open --reason "..."` | Append a state change. A reason is required to close. |
| `brief --asset X` | Plain-text targeted-fix brief: that asset's open findings, grouped (open on the current version, then open from an earlier version that no check has re-verified), blockers first, then major, minor, by time. Superseded findings are never printed, only counted. |
| `patterns` | Categories that are open, or were raised on 2 or more distinct assets, with counts, and whether a check already covers them. Superseded findings are not counted. |
| `status` | Per asset: latest independent scores, open defects, awaiting owner, checks state, readiness level (below). |
| `check <folder> [--file <name>] [--phrases <file>] [--dry]` | Run the prevention checks that fit the folder (video, slides or numbered posts, see "What `check` runs"); on failure append automated findings (once per version); supersede older-version findings (below). Exit code 2 on any failure. |
| `gallery [--out <dir>]` | Write `index.html` (default `/Volumes/T9/Halyard-media/claude-20261208-owner-gallery/`): the owner review gallery, every campaign slot in posting order with playable media, caption, scores, readiness, open findings, owner gates and the automated-check result, plus a summary against the plan totals (13 videos, 4 carousels, 4 images, 12 text posts). The slot list is `packages/marketing/src/critique/campaign-manifest.ts` (slot to asset folder, with the text-post assignment); readiness, scores and findings come from the same `status`, `latestReview`, `openFindings` and `latestCheckRun` code `status` uses. Media is referenced by file:// path, nothing is copied. Re-run it after any fix pass. |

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

Pure evaluators in `checks.ts` (the four that read an MP4) and `content-checks.ts` (the four that read what
a viewer reads), wrapped to read files through ffmpeg, ffprobe and OCR (niced).

- `finalHold`: the last narration or caption must end at least 1.0 s before the end of the file.
  Uses caption timing if the pipeline wrote one, else silence detection on the audio tail (see "finalHold: which
  method decided"). A film with no audio and no timing fails (end of speech unmeasurable).
- `coverFrame`: frame 0 must have detail (grayscale standard deviation 12 or more) and must not
  differ from the 0.5 s frame by more than 40 on a 0 to 255 scale.
- `frameUse`: samples 1 frame per second; a frame counts as empty when over 40 percent of its
  lower half is flat background; the film fails when more than half the frames are empty. On a slide
  folder it is the still-image form: every slide is judged alone and the check fails when ANY slide leaves over
  40 percent of its lower half as flat background (a carousel has no "most of the film"), naming the slides.
- `dashes`: no em or en dash in `post.txt`, `narration-script.txt`, caption files, or the
  record's visible copy, script and post text. It reads TEXT FILES only; it cannot see the screen.
- `visibleText` (OCR): reads the pixels. For a video, one frame per second from 0 plus the last frame; for a
  slide folder, every PNG. Fails on (a) an em or en dash on screen, (b) a broken mixed fraction (a whole number run
  straight into a slash fraction with no space: `11/2` for "1 1/2", `21/4`, `13/4`; real fractions, spaced mixed
  numbers and unicode fractions pass), (c) any phrase in `forbidden-phrases.json` (whole words, case-insensitive,
  a space also matches a hyphen; seeded with "calories remaining", "guaranteed", "5 stars", "rated", "doctor",
  "allergy safe"; edit the file or pass `--phrases <file>` or set `HALYARD_FORBIDDEN_PHRASES`). A broken fraction
  is filed as a blocker (truth), a dash as major (brand), a phrase alone as major `overstated_claim`.
- `disclosureSize` (OCR, video only): OCRs three frames of the last second (0.9, 0.5 and 0.1 s before the end),
  finds the line containing "synthetic" or "recorded", and fails when no such line is read or when its estimated
  height is under 34 px on a 1080-wide frame (the estimate is the median over every recognised disclosure line of every OCR pass and frame, because one pass can merge two boxes and read tall). Filed as `text_too_small` (not `missing_disclosure`, which is an owner
  gate that never blocks readiness: a disclosure nobody can read is a defect in the film).
- `xPosts` (folders of numbered posts): per post in `post.txt` (`[x01] text`): under 280 characters (`{link}` counts as
  the 23 a URL costs on X), at most one `{link}`, no em or en dash, at most one hashtag, and a `claimMap` entry in
  `record.json` naming at least one claim id (`C1`...). The detail lists every post, ok or failing. A claim-only
  failure is `thin_sourcing` (truth); anything else is `other` (brand).

### What `check` runs

| Folder holds | Checks |
|---|---|
| an `.mp4` (or `--file`) | `finalHold`, `coverFrame`, `frameUse`, `dashes`, `visibleText`, `disclosureSize` (video behaviour of the first four is unchanged) |
| `.png` slides, no `.mp4` | `dashes`, `visibleText`, still-image `frameUse` |
| no `.mp4`, no `.png`, a `post.txt` with `[x01]` markers | `xPosts` |

A slide folder has no single file, so its version is `slide-01.png..slide-0N.png (N slides)` with sha256 =
sha256 of the slides' own sha256 hex strings concatenated in name order; a posts folder's version is the sha256 of the
`post.txt` and `record.json` hashes. Changing any slide changes the version, so the older automated findings are
superseded exactly as for a re-rendered film.

### How the OCR is done, and what it cannot tell you

`ocr.ts` reuses the caption QA's helpers in `qa/image.ts` and adds no dependency: Apple Vision
(`tools/vision-ocr`, built from `vision-ocr.swift`) when it is built and working, else Tesseract, plus a
Tesseract pass on a copy with strike-through rules painted out (`removeRulesRaw`, the pixel half of `withoutRules`,
made synchronous). The rules pass matters: the reviewed `11/2` sits under a strike-through and the plain pass reads
nothing there. Tesseract is limited to one thread. Identical frames (a held shot) are read once.

OCR is noisy and the findings say so ("OCR, verify by eye") and print the matched text, the pass, the confidence
and the raw OCR line. Things worth knowing:

- Tesseract reads an en dash as "-" and a middle dot as "-". A lone dash glyph counts only when its box is flat
  (3 times wider than tall, so a dot or an icon does not count), it has a real word or number on both sides, all
  three tokens are read at confidence 50 or more, and the line has no stepper "+" (a minus button). A "23 - 29"
  hit is reported as a "spaced dash" because that is what OCR can see; an en dash inside a word (`23-29` with the real
  character) is exact.
- A trailing or leading dash stuck to one word ("4-" for the arrow in "serves 4 to 6") is NOT counted: arrows and icons read that way. Only a dash with a letter or digit on both sides, or a flat lone glyph, counts.
- A date such as `12/4` matches the fraction rule. That is the price of catching `13/4`; a person looks.
- A pass is not proof: it means nothing was read, not that the text is clean.
- Disclosure height is the height of the recognised word boxes (ascender to descender), a proxy for type size, not the
  CSS size. The independent review's "about 22 px" and this check's number agree to a few pixels on the same card.
- On a machine where Apple Vision fails to start the check still runs on Tesseract alone (it prints one warning).
  The unit tests set `MK_VISION_OCR=0` so they read the same on every machine.

Thresholds are starting points calibrated on the 2026-12-08 films, not measured limits. Look at the
frame before arguing with a failure, and adjust the constant (`COVER`, `FRAME_USE`, `VISIBLE_TEXT`, `DISCLOSURE`,
`X_POSTS`) with a test.

## How a repeated category becomes a check or a brief line

Run `patterns`. A category on 2 or more assets with "no automated check yet" is a candidate. If a
machine can see it (pixels, timing, text), write a pure evaluator in `checks.ts`, add it to
`runFolderChecks` (`folder.ts`), add its category to `CATEGORY_CHECK` in `ops.ts`, and test it on a small synthetic
film, mutating the threshold to confirm the test fails. If only a person can see it (overstated
claim, weak hook, thin sourcing), add one line to the production brief that names the failure and
the rule, so the maker meets it before the reviewer does.

## Which file is checked

`check` takes the folder's CURRENT final: `--file <name>` if given, else the file named by `record.json`
`final.file` (base name only), else the folder's only `.mp4`. A folder with several `.mp4` files and neither
fails with the list; it never guesses. `--file` naming something other than `record.json` `final.file` is allowed
with `--dry` only, so an old version can be looked at without writing to the ledger.

For still images the same idea is `record.json` `final.slides`, an array of slide base names (`slide-v2-01`, with or
without `.png`). When present, only those slides are checked and hashed, so a `-v2` slide set can sit beside the `v1`
files in one folder. Without it, every top-level `.png` is a slide. A listed slide missing on disk is dropped from the set.

## Versions: superseded, not double counted

Every automated finding carries the file name and sha256 it was found on. `check` also records one `check`
line (which checks passed on that sha256; a repeat with the same outcome adds nothing). Then, for every
OPEN automated finding on the same asset, of the same check (its detail starts `[finalHold]`, `[coverFrame]`,
...), on an older sha256: if the new run passes that check the finding becomes `superseded` ("check X passes on
file"); if it fails again the finding becomes `superseded` ("replaced by <new id>") and the new one is the only
open one. `list`, `patterns`, `status` and `brief` therefore count one defect once. Human (independent or owner)
findings are never superseded by a machine run; resolve them by hand after re-review. The asset's current
version is the file of its most recent review, finding or check run.

## Waived automated findings: a false positive stays waived for that version only

OCR is noisy (`visibleText` once read a dash between two words off a frame that has no dash in it). When a reviewer
resolves an automated finding as `waived`, `check` treats that check as passing on the SAME asset, the SAME
version (sha256) and the SAME check name, and says so on the line (`PASS visibleText: waived by F658783f5 for
this version: <original detail>`), so `check` and `status` stop failing on a defect a person has already looked
at. Nothing new is filed for it. The match is exact: another check on the same file still fails, another asset
is unaffected, and a NEW version (any new sha256) is checked afresh, so a waiver never covers a changed film.
Only `waived` counts: an open, fixed_verified or superseded finding does not suppress anything. The rule is
`applyWaivers` in `src/critique/ops.ts`; its tests are in `src/critique/cli.test.ts`.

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
