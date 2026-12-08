# RecipeFix launch campaign v1: what to make, how much, in what order

Status: DECISION (root coordinator, 2026-12-08), pending owner approval of the finished media.
Nothing here authorizes publishing. Publishing, generation and token refresh stay OFF until the
owner approves a bounded activation (see `DISTRIBUTION_QUALIFICATION_20261208.md`).

## 1. Goal and shape

Four weeks. One job: get people who cook from recipes to try one free adaptation, and show enough
of Plan, Shop, Cook and Cook with AI that Plus makes sense later.

Mix: about two thirds useful or entertaining food content with no product in it, one third
product. A feed that is all product gets ignored; a feed with none never explains the product.

Claims: product pieces may use only the rows in the RecipeFix repo's
`docs/marketing/PRODUCT_EVIDENCE_PACK_v1_20261208.md`. Re-read it after any RecipeFix release.

## 2. The full set (the campaign is complete when every row is PASSED)

| # | Type | Count | Length or size | Where it runs |
|---|---|---|---|---|
| A | Vertical video, brand (Pip, trivia, food history or science) | 8 | 20 to 40 s; one pilot of 65 to 90 s | TikTok, Instagram Reels, YouTube Shorts |
| B | Vertical video, product | 5 | 15 to 20 s (2), 25 to 40 s (3) | TikTok, Instagram Reels, YouTube Shorts |
| C | Instagram carousel | 4 | 5 to 7 slides, 1080x1350 | Instagram; slide 1 doubles as an X or Threads image |
| D | Single image post | 4 | 1080x1350 and 1600x900 crops | Instagram, X, Threads |
| E | Text post | 12 | under 280 characters | X, then Threads |

Total: 13 videos, 4 carousels, 4 images, 12 text posts. All video is 1080x1920, 30 fps, captions
burned in and inside the safe zone, loudness about -14 LUFS, a complete readable frame 0 (it is
the cover), and at least 1 s of hold after the last spoken word.

## 3. Inventory against the set (2026-12-08, end of day)

All 33 pieces exist and all 33 passed independent review (8.5 or more, every dimension 1.5 or
more) on 2026-12-08. None is approved: the owner has not listened to any film. The owner gallery
(`/Volumes/T9/Halyard-media/claude-20261208-owner-gallery/index.html`, regenerate with
`critique gallery`) is the live inventory: scores, open findings and owner gates per piece.

| Row | Made | Notes |
|---|---|---|
| A brand video (8) | 8 | half egg, three-minute rest, tomato court, berry trivia, pilot, damp cloth under the board, true nut puzzle, popsicle story |
| B product video (5) | 5 | intro, before and after, Cook with AI story, Reel cut, plan your dinners |
| C carousel (4) | 4 | what changes; halve a recipe; one grocery list (slides 4 and 5 typeset and labelled); Cook with AI |
| D image (4) | 4 | two before and after cards, berry puzzle card, Pip halving card |
| E text (12) | 12 | x-posts-v2 |

The week 3 product video was first made as "one week, one list". It failed three review rounds
because no genuine capture of a four-dinner merged list exists (planning is gated to Plus and
the eval account has no Plus). The concept was replaced with "plan your dinners": four planned
dinners, tonight's dish, its own free list, Cook Mode. A genuine merged-list film needs a
capture from a Plus account and is an owner decision.

Capture rule learned here: a product screen is genuine only when the app's own taps produced the
data on it. Rows inserted by script, even with the product's helpers, are not (one such capture
was made and rejected; the shipped one came from Save, then Add to shopping list, on the eval
account, which was restored afterwards).

## 4. Order (three videos a week; product never two days running)

| Week | Mon | Wed | Fri | Also that week |
|---|---|---|---|---|
| 1 Meet it | Pip half egg (A) | Product intro (B) | Berry trivia (A) | Carousel: what changes; 3 text; 1 image |
| 2 See it work | Three-minute rest (A) | Before and after (B) | Tomato court (A) | Carousel: halve a recipe; 3 text; 1 image |
| 3 The week | Damp cloth under the board (A) | Plan your dinners (B) | True nut puzzle (A) | Carousel: one grocery list; 3 text; 1 image |
| 4 Cook with AI | Popsicle story (A) | Cook with AI story (B) | Pilot, 65 to 90 s (A) | Carousel: Cook with AI; Reel cut (B) as a mid-week extra; 3 text; 1 image |

Per platform, from the qualification: Instagram takes everything. YouTube Shorts takes all video,
private first. X takes text and single images now (video upload is unverified). Threads takes text
and one image. TikTok is manual upload or draft mode only until it leaves sandbox. Pinterest and
Bluesky are out of this campaign.

## 5. Quality gate (what PASSED means)

1. Automated checks pass: duration and size, audio present and running to the end, caption safe
   zone, loudness, motion floor, cover frame, final hold, no em or en dashes, no forbidden claims.
2. An independent reviewer who did not make the piece scores it on five dimensions (hook, story
   and payoff, craft, truth and sourcing, brand and platform fit), 0 to 2 each. Pass is a total of
   8.5 or more with every dimension at 1.5 or more.
3. Every finding is written to the critique ledger (section 6). A piece that fails gets a targeted
   fix of the named findings only, then a re-review of those findings. At most three rounds; after
   that the concept is replaced, not polished.
4. The owner listens to the audio and approves. Reviewers cannot hear; `audioListened` stays false
   until a person does.

## 6. The critique ledger (how this improves over time)

Every review finding becomes one record: asset, version, dimension, category (for example
`cover_frame_incomplete`, `ending_clipped`, `caption_overlap`, `overstated_claim`,
`thin_sourcing`, `empty_frame_area`, `text_too_small`), severity, timestamp in the video, the fix
asked for, and its state (open, fixed and verified, waived with a reason).

Two uses:
- **Targeted fixes.** A fix pass reads the open findings for one asset and changes only those.
- **Prevention.** When a category appears on two or more assets it becomes an automated check or
  a line in the production brief, so the next piece cannot fail the same way. The first reviews
  already show four repeat categories: incomplete cover frame, clipped or fragment ending, a
  subject cropped at the frame edge, and unused frame area.

After publishing, the existing performance loop (`learned_insights`, `learn.ts`) takes over. The
ledger covers what is wrong before a post goes out; the performance loop covers what worked after.
