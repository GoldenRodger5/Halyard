---
name: post-studio
description: Make still posts for any app or show - carousels, photo posts, single pictures, text-only X and Threads posts, pins - each redrawn for its platform and checked. Use for anything the viewer swipes or reads instead of watches.
---

# Post studio

**December 27 — product-led photo stories:** native photos remain a first-class format, but generic ingredient cards without demonstrated product value fail the Pantry product-demo brief. Each swipe advances a useful decision, real result or product-specific story; an appended app endcard cannot supply missing proof. Read `docs/PRODUCT_LED_VERTICAL_QA.md` and reuse the brand lead's existing sources. Showing the real app early is valid when it carries the mechanic, rather than a logo-only introduction. A photo story does not substitute for the specifically requested narrated real-UI video or acquire publication approval.

A still post gets the same care as a film: one idea, a look of its own, checks, and a stranger's eyes before the owner's.

## 1. What to make

| Where | What does best there (medians, December 2026) | So |
|---|---|---|
| TikTok | Video gets about five times the views of pictures. Viral slideshows: 7 slides at the median, 13 words a slide, 11 on the first, 40% tell a story | Post pictures between videos: a comic, a story, something to save |
| Instagram | Carousels hold people best (6.9% engagement). Reels reach further | The useful carousel, and the comic |
| X | Plain words lead (3.6%), pictures close behind (3.4%), links last (2.3%) | One thought in words, or one picture with a punchline. A link goes in the first reply |
| Threads | Video, then pictures, then words (5.6, 4.6, 2.8%) | The picture, with a line somebody would answer |

Sources: Buffer's format study, Slidemill's count of 327 viral slideshows (it sells a slideshow tool). They age: read the `trend-scout` report first and trust it over this table.

**Kinds of post that work.** Pick by what the viewer does with it:

- **Send it:** a joke about a feeling they share. A comic, one shot a slide, the punchline alone on the last.
- **Save it:** something they will need again. Give all of it, name the app last or only in the caption, and make the last slide the whole thing on one page.
- **Answer it:** a puzzle or an opinion with two sides. Only when the question is worth answering.
- **Believe it:** one real before and after, or one number, counted.

**What marks a post as made by a template:** the app's name as the hook, tiny type, a collage cover, a bullet a slide, the same layout with new words, arrows saying "swipe". Reject it.

## 2. Find the idea

Read the kit (`app-brand` makes one). Take a fact, a feeling or a habit from the app's world and give it a **story or a character**: not "4 egg substitutes" but "The egg called in sick. Who can cover?". The facts stay exact, the frame makes people care. If another app could post it unchanged, look again.

Write down, as for a film: the sentence they would tell a friend, what makes the thumb stop on slide one, why they swipe at each step, what they must be able to say back.

## 3. Make it look like this app

A post must be recognisable as one app with its name covered. That lives in the kit's `post` section (`PostStyle` in `kit.ts`). If it is missing, write it before drawing:

| Field | Answer it from the app's real screens |
|---|---|
| `made` | The one thing its posts are made of: a sign, a page, a map, a body. An object from the app's world, never "clean cards" |
| `light` | Where the light comes from, and what time it is |
| `words` | What the words are printed, lit or written on, and in whose hand |
| `layout` | How a slide sits, and what a swipe does |
| `humour` | What it finds funny, and what it never jokes about |
| `never` | What would make it look like its rivals |
| `screens` | Four to six pictures of the app as it is today. Find the newest branch first |
| `world`, `fonts` | Its own drawing tools and extra typefaces, with their licences |

Put the kits side by side. If two answers for `made` could be swapped, change one.

What strangers preferred, when they were shown posts for seven apps at once:

- **The words are part of the object**: letters on the sign, ink on the card, type on the receipt. Words floating in a corner above a picture ranked last.
- One object, large. One thing changes on each swipe.
- Two apps that both used cream paper, a serif and a green thing read as one company, though every colour came from its own kit. Judge covers together, never one by one.

**Variety for one app:** keep the material, the light and the hand. Change the joke, the shape of the story and the cover. Do not post the same idea with new words.

## 4. Draw it

One script, `post.json`, and one drawing file. `PostScript` in `packages/marketing/src/appkit/post.ts` lists every field. The drawing says how many slides there are and draws one:

```js
window.COUNT = 6;
window.slide = (i, g, s) => { /* s.W, s.H, s.place, s.tall, s.box: where words are safe */ };
```

- `type(g, words, { x, y, w, size, ... })` sets words as large as fit, in even lines, `*stars*` in the second colour. `bubble()` is somebody speaking. `fill()` places a picture. `prop()` wraps words that belong to a thing in the scene (a label, a clock) so they are not counted.
- `spell(word, () => ...)` wraps letters placed one at a time, so they are measured as one word. A no-break space holds two words on one line.
- Fonts from the kit are `KitDisplay`, `KitText`, `KitAccent`.
- `"look": "doodle"` (or `paper`, `ink`) loads that film look's own tools: people, faces, boxes. A 3D look: render stills with `render.py NAME OUT --width 1080 --samples 14 --at 0.5,3` and name them under `images`.
- **Lay out from `s.box`, never from fixed numbers.** Every place gets its own drawing: TikTok 1080x1920, Instagram, Threads and Facebook 1080x1350, X 1200x900, Pinterest 1000x1500. X shows one to four, so choose its `slides`; often only the punchline.
- **One drawing can be a film and a comic.** `flat/life_story.js` holds both: the same characters, `window.seek` for the film, `window.slide` for the post. When a cartoon is good, make its comic the same day.
- For words only, leave out `page`.

Kits, facts and scripts for real apps stay out of this public repository: `~/.halyard-models/studio/`, or `/mnt/project-files/app-kits/APP/posts/`.

## 5. Make it and check it

```
pnpm mk app-post post.json --out DIR             every place it names
pnpm mk app-post post.json --out DIR --for x     one place
```

It writes a folder a place, a sheet a place, `words.md` with the captions to paste, and a packet. It fails small, faint, hidden, overlapping words and words under the app's buttons, a missing description for blind readers, a number with no source, words the app never says, and captions over the limit. It also compares the cover with the app's own screens and with every post in the folder beside it, so keep all posts in one parent folder. It fails a cover that has the colours and the layout of another app's, and warns when an app repeats its own cover, uses none of its fonts, or sits closer to another app's screens. It warns about too many words, a slide that looks like the last one, and an app named on slide one.

Then look at every sheet at full size, on every place. The checks cannot see a sign over somebody's face, a thermometer that looks like a cigarette, or a hat that changed colour. All three happened on the first posts made here. Then put the covers of the last ten posts in one picture and look at them as a page: does each app stay itself, and is any post there twice?

Last, the fresh reviewer: give `packet` and nothing else to somebody who has not seen the script, as `video-studio` section 5 describes, and hold the answers against `must-understand.txt`. Look up every fact again. "Real fault" gets fixed.

## 6. Words around it

- The caption adds something. It never repeats slide one.
- Each place gets its own words. No hashtag walls.
- X: lower stakes, one thought, no link, no "thread". Say it the way a person would in a group chat.
- No emoji rows, no "Did you know", no "Here's the thing".

Finish as in `video-studio` section 6: attach the sheets, say what the checks and the reviewer found. Nothing is posted without the owner's yes.

## Source-linked experiment pilot

For the bounded two-slide experiment workflow and honest observation exchange, read `docs/SOCIAL_EXPERIMENT_WORKFLOW.md`. Use current dated primary audience questions and distinguish a niche reference's structure from verified outcomes. Keep product copy and kits private. Existing `app-post` renders original native-photo JPEG candidates with a separate useful answer and unobstructive product connection; its `experiment-review.json` records actual ordered media hashes and review holds, never publication authority. Preserve existing signed four-stage review, human review and exact owner consent. Use `app-results` to report source-pinned per-brand/window reach, engagement, acquisition, activation and retention with separate missing/unavailable/stale/measured-zero coverage. Scheduled slots are operations, not acquisition. No global view cutoff, guessed cohorts or queue changes.

Actual carousel QA: never leave an empty product/caption rail on a cover. Place decorative rules after the measured headline height, including TikTok wraps; typography metrics alone can miss a thin rule crossing letters. Inspect original exports for every platform. Keep notebook rules clear of qualifiers. Label dates by their meaning (for example frozen versus cooked) separately from food state; an illustrative date is not a storage-duration or safety claim. Independent readability fixes do not raise a draft above the creative rubric automatically.
