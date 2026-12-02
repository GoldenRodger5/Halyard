---
name: asset-research
description: Find, verify and record every asset a Halyard film uses (captures, fonts, icons, sound) with its rights. Use before a film is built and whenever a new image, clip or sound is proposed.
---

# Asset research

Nothing enters a film without a row in the run's `assets` list: id, provenance, licence, sha256.

## Allowed sources, in order
1. First-party product captures under `/Volumes/T9/RecipeFix-Launch/` (build 140 native captures, raw .mov takes). Reuse these; do not regenerate the 38 placements.
2. Original SVG or React illustration written in this repo.
3. Fonts already vendored (Inter, Instrument Serif, Lilita One; all SIL OFL).
4. Synthesised sound written in this repo.

## Not allowed
- Paid generation, paid TTS, stock purchases, any provider call that bills. Spend cap is $0 for this lane.
- Publisher hotlinked images (`saved_recipes.image_url`) and any third-party recipe photo, even inside a screenshot. Crop or mask, then say so.
- Music or sfx with an unclear licence.

## Acceptance rules
- Every capture used is checked frame by frame for photos, faces, other apps' marks and personal data (account emails, names) before use.
- A capture that is older than the product claim it supports is flagged, not used silently.
- Missing captures are listed in the report with the exact screen and state needed. Never substitute a mock-up.
- Cropping is lossless on the pixels that remain (no re-drawing UI text). Masks are plain neutral shapes and are recorded in the asset provenance.
