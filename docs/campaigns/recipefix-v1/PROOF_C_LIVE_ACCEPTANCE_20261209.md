# Proof C "Ready to Cook" v2: independent acceptance note for the LIVE recording (2026-12-09)

Verdict: **the recording is accepted as GENUINE evidence; the 19.5 s cut is an UNAPPROVED ROUGH CUT, not for posting.** Nothing was invented, composited or edited inside the screen. Product claims checked against recipe-fix `origin/main` e32bec4eb with `git show`, no checkout. Supersedes the v1 still-based cut only as the better candidate; v1 and v0 are untouched.

## The recording
- Live https://recipefix.app/what-can-i-make ("My kitchen"), one session, 2026-12-09, headless Chromium (Chrome for Testing, chromium-1255), 390x844 css px at 2x, Chrome DevTools screencast frames 780x1688 assembled at 30 fps. Signed in as the existing flagged QA evaluation account (`profiles`: `is_test_account` true, `is_pro` false, `is_admin` false: a FREE account). Session injected from a password-grant response; no credential was typed, shown, logged or recorded.
- File: `C2-product-story/live-capture-20261209/proofC-kitchen-live-20261209.mp4`, sha256 `2b8fe603b93f556a6c840cab4b4e3fbd4cd45838e6765810d5ba654dace31da3`, 44.27 s, 1328 frames. Source frames: `_frames-take4/` + `take4-frames.json`, `take4-concat.txt`, `take4-events.json`.
- What it shows in ONE session: foods typed (tortellini, marinara sauce) -> the account's one saved recipe "Cheese Tortellini with Marinara and Spinach" under **A short shop away** with "Have 2 of 4 . need organic girl baby spinach, low-fat cottage cheese" and the button **Add missing with Plus**; two more foods typed (baby spinach, cottage cheese) -> the SAME recipe under **Ready to cook** with "You have all 4 . assumes olive oil and salt and black pepper to taste". Both sections are therefore shown with a real recipe name and matching-ingredient information; they are sequential states of one recipe, not two recipes (the account has one saved recipe, and adding recipes was outside the authorisation).
- The saved recipe's photo was blocked at the network layer (provenance unknown, G10); the card shows its own placeholder icon. Nothing else was altered.

## Claims checked against current source
| On screen | Source (origin/main e32bec4eb) | Result |
|---|---|---|
| "Ready to cook" / "A short shop away" sections | `src/pages/Kitchen.tsx:934, :941` | match |
| "Have 2 of 4 . need ..." / "You have all N . assumes ..." | `Kitchen.tsx:717-718` | match |
| Free account sees the matches; no Plus needed to look | `src/lib/entitlements.ts:162` `"See what you can cook from your kitchen"` anonymous false, free true, pro true; matches are computed from the cookbook with no network and no model (`src/components/kitchen/localMatches.ts` header, `Kitchen.tsx:492-498`) | match |
| Adding the missing items to the list is Plus | `entitlements.ts:163` free false, pro true; button text `Kitchen.tsx:833` (`hasPlus ? "Add N to list" : "Add missing with Plus"`); `shopOrGate` `:556-575` | match |
| "My kitchen" page name | `AppShell title="My kitchen . RecipeFix"` `Kitchen.tsx:620, :950` | match |
| "604 cal . 32g protein" on the card | an estimate stored on the saved recipe; the figure's code path was not re-traced here | the cut labels it "Nutrition shown is estimated"; do not state it as a measurement |

## Cut: `C2-product-story/rough-cut/C2-ready-to-cook-live-rough-cut-v2.mp4`, sha256 `1c32a953ac00ce8cdcdc60e4532aab2eacac729fce590257983f818584434454`, 19.5 s, 1080x1920 h264, 30 fps
Made through the shared HybridFilm mechanism (`packages/marketing/src/formats/hybridProofC.ts`, `makeLiveReadyToCookRoughCut`, pinned by hash and by `hybridProofC.test.ts`, mutation-checked): four 1x spans of the recording (10.0, 17.0, 30.5, 39.0 s; 4.0 + 4.5 + 3.0 + 4.0 s), header and tab bar cropped (same aspect, nothing stretched), set in a frame on the paper ground; captions in a band above the screen and the label below it, so nothing overlaps the app; one red ring on "Add missing with Plus" only while the Plus caption is up; end card. Free and Plus wording is the source's: "Seeing what you can cook: free with an account", "Adding what is missing to your list: Plus". No outcome of the button is claimed. Label on every frame: "Example kitchen, recorded live on recipefix.app, 2026-12-09. Nutrition shown is estimated." Burned-in "UNAPPROVED ROUGH CUT" banner, no audio.

## Reversibility (pantry)
`pantry_items` for the account: 0 rows before, 4 rows during (tortellini, marinara sauce, baby spinach, cottage cheese), 0 rows after (deleted by id; read back identical): `live-capture-20261209/pantry-before.json`, `pantry-during.json`, `pantry-after.json`. Earlier exploratory takes (superseded, kept in `explore-superseded/`, `take1-lowres-superseded/`, `take2-lowres-superseded/`) each added foods and were each restored to 0 rows by `restore.mjs` read-backs (the exploration's own `pantry-before.json` is an error blob: the pre-state was confirmed 0 rows by a separate read at the start). No adaptation, model call, search, purchase, shopping-list write or other account was involved. One aborted take (screenshot loop) added nothing.

## Caveats (why this stays a rough cut)
- The card text names a third-party grocery brand ("organic girl baby spinach") because the saved recipe's own line does; consider whether that is acceptable before any final.
- One recipe, two states; the cut says so ("Add the missing foods to My kitchen") and never claims two recipes.
- 2x capture of a 390 px layout; 25-30 fps; typing is at a steady test speed.
- On the end card the RecipeFix mark sits at the very top, close to the draft banner (cosmetic; the banner disappears in a banner-free export).
- No audio, no independent score, no human approval. Not for posting.
