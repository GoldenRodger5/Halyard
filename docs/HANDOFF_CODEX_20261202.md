# Halyard handoff — lead films and carousels (2026-12-02 ET, evening)

**Codex continuation:** Source `072eab0` advanced through qualified commits `8916851` (narrow H0 fixes + lean live-publication refusal/review export) and `00dec56` (bounded still stage + actual campaign intake). Read the current STATUS top receipt and BUILD-PLAN before repeating work. Publisher 20 tests, intake 3 tests, env 2/schema 13/schemaVersion 5 tests pass; marketing TypeScript passes. H0 database evidence remains shim-limited, full motion/audio and actual gallery browser approval remain outstanding. Nothing pushed, migrated, promoted or published at this checkpoint.

Saved WIP now has 18 half-scale stills and three contact sheets at `/Volumes/T9/Halyard-media/codex-20261202-checkpoint/`, with exact source/props/output receipts and preserved prior MP4 hashes. Full original WIP videos have not been rerendered. Campaign has now been imported once: `/Volumes/T9/Halyard-media/codex-20261202-commercial-intake/review/index.html`; 139 verified files/38 placements/6 conditional/0 approved. No regeneration. Existing scene/script/illustration unchanged; next is separate original character comedy, shorter introduction and an actual culinary story, not another polish of these cards. CUA host unavailable prevented gallery browser inspection.

For the next engineer or agent picking this up. Work only in the `halyard-consolidated` worktree on `creative`; never in the old dirty primary checkout.

## State

- `creative` carries the three RecipeFix lead films (intro, trivia, story) built on the shared `LeadFilm` Remotion engine in `packages/marketing/video/lead/`, with scripts in `packages/marketing/src/formats/lead.ts`.
- No film is approved. The bar is 8.5/10 on the five-dimension rubric in `CANON.md`, with no dimension below 1.5.
- The last commit on this branch is an unrendered work in progress. It typechecks; nobody has seen a frame of it.

## Renders and lead scores

| Source | Intro | Trivia | Story | Automated QA |
|---|---|---|---|---|
| `e058d97` | 7.5 | 7.5 | 6.5 | intro pass, trivia pass, story fail (caption contrast) |
| `072a570` (first photo-led pass) | 7.5 | 7.5 | 7.0 | trivia pass; intro and story each fail one caption-contrast check |
| work-in-progress commit after `072a570` | not rendered | not rendered | not rendered | none |

Deliveries from the `072a570` render are in `/Volumes/T9/Halyard-media/h2-20261202/{intro,trivia,story}/` (mp4, contact sheet, six key frames, `qa.json`, loudness, scripts). Local run folders under `runs/2026-12-02/` are untracked and about 475 MB; do not commit them.

## What the work-in-progress commit contains

It answers the lead review of `072a570`. All of it is unverified until rendered.

- Caption rewording for the two contrast failures: intro "Bring RecipeFix a website, a photo," and story "so the breading goes on light."
- Full-width dish photos (1200x900 originals at no more than 1.0x) for hooks and end cards, and blurred photo backdrops.
- Trivia rebuilt around Chicken Tikka Masala, which has a real photograph and whose RecipeFix original lists heavy cream. Creamy Tuscan Chicken is dropped because the shelf has no photograph of it.
- More dishes from the shelf (tikka masala, lemon herb roast chicken).

## Defects found in the `072a570` frames (check each in the next render)

1. The round plate thumbnail covered product UI in the intro (about 6–8 s and 24–26 s) and through most of the story Adapt and Cook beats. Nothing may occlude product UI.
2. Intro had a nearly empty logo-only frame at about 28 s.
3. Story held a static frame from about 4 to 6 s.
4. Between hook and end card the films were small product cards on flat beige. The owner called this plain and asked for real food imagery to carry the piece.

## Next steps, in order

1. Render all three once (`/tmp/heavy-shared.lock.d` lock, 1-minute load at or below 30). Read each `qa.json`, check durations (intro 30–40 s, trivia 30–45 s, story 65–90 s) and look at the contact sheets before scoring.
2. Verify the trivia claim against the RecipeFix original for tikka masala (coconut milk for heavy cream, added off the boil). The "For example" card must stay labelled as an example.
3. Carousels (not started): the existing 38-placement campaign is at `/Volumes/T9/RecipeFix-Launch/overnight-20261203/commercial/`; its sources are with the RecipeFix `rf-launch-a` handoff, not in this repo. Import the manifest and the sources for RF-01, RF-10, RF-14, RF-05 and the lead carousel. Do not regenerate the 38 placements. Lead each with a full-width real dish photo. RF-05 and RF-10 stay conditional.
4. Then the integrated pipeline and second-brand proof from `BUILD-PLAN.md`.

## Blockers that source changes cannot fix

- Six product captures, listed in `docs/lead-films-capture-requests.md`. RecipeFix had not produced them when this was written.
- Narration is synthetic (macOS `say`, Samantha). A human or licensed voice is needed, and the owner must listen: no agent has heard the audio.
- Owner sign-off on every claim and on publication. Nothing is posted; no RecipeFix accounts are connected in Blotato, and the connected Blotato workspace belongs to Moment Circuit — never publish RecipeFix content through it.

## Rules that apply to this work

- Photos come only from `packages/marketing/assets/photos/` (see `PROVENANCE.md`). A photo shows the named dish; it is never the user's result. No publisher photos, no hotlinks, no new downloads or paid generation without owner approval.
- The 54 remote branch deletions prepared in H0 were not run and need the owner.
- Do not merge `creative` into `develop` while the films are unapproved.
