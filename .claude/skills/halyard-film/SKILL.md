---
name: halyard-film
description: Make or edit a premium RecipeFix product film (App Store preview 886x1920, 16:9 social or Product Hunt cut) from REAL app footage with Halyard's marketing package. Use when asked for a product film, app preview, device mock-up video, red-pen annotation, eased zoom or pan onto app footage, a title or end card, or a Matter.js physics beat in Remotion. Covers the building blocks in packages/marketing/video/premium, `pnpm mk film`, the truth rules, and QA.
---

# Halyard product films

Remotion is the renderer. The general Remotion skill is `remotion-best-practices` (vendored
from remotion-dev/skills at a3f4098, 2026-11-24, unmodified; that repo has no LICENSE file, and Remotion's
own installer `npx remotion skills add` copies it into projects the same way; written for Remotion 4.0.547). **This repo pins Remotion 4.0.507.**
Before using an API the skill teaches, check that it exists in
`packages/marketing/node_modules/remotion/dist/cjs/*.d.ts`. All `@remotion/*` packages must
stay on exactly the same version as `remotion`.

## Run

```sh
pnpm mk film                                # both cuts, into runs/<date>/film-*
pnpm mk film --cut appstore --out <dir>     # one cut, mp4 written to <dir>
npx vitest run packages/marketing/src/film.test.ts
(cd packages/marketing && npx tsc --noEmit -p .)
```

Silent master with a stereo AAC track, $0 (no model calls). Footage defaults to the agent B
capture on the T9 drive (`MK_FILM_FOOTAGE` or `--footage` to change it); it is transcoded once to a
30 fps CFR proxy cached in `runs/_cache/footage/` by its sha256.

## Blocks (`packages/marketing/video/premium/`)

| File | Use it for |
|---|---|
| `motion.ts` | `EASE` curves (settle, camera, inOut, pen, exit), `SPRING` presets, `transitionPreset('dissolve'|'slide'|'wipe'|'cut')`, `seeded()` PRNG. Never use CSS transitions or `Math.random`. |
| `Stage.tsx` | `<ScreenStage>`: real footage on paper with an eased camera. Children are in FOOTAGE pixels, so a pen mark stays on its line through camera moves. `frame="device"` draws a generic phone rim; `clip` keeps the camera inside the resting screen (App Store). |
| `RedPen.tsx` | `PenStrike`, `PenUnderline`, `PenCircle`, `PenTick` (footage space), `PenArrow` (canvas to a footage point) and `MarginNote` (Instrument Serif Italic, the hand the app writes its own replacements in; `tag` puts it on paper). Ink `#A3492A` is sampled from the app. |
| `Cards.tsx` | `FilmCaption` (word-by-word settle, `*emphasis*` in the pen), `EndCard`, `Wordmark`, `TrimMark` (says a shortened wait out loud), `readSeconds()`. |
| `Physics.tsx`, `IngredientSettle.tsx` | Matter.js stepped per frame from frame 0 (deterministic across parallel tabs). Decoration around real lines only. |
| `RecipeFixFilm.tsx`, `types.ts` | The film: shots in a `TransitionSeries`, then an end card. All data, JSON-safe. |

The storyboard lives in `src/formats/film.ts` (`BOARD`): seconds into the capture, camera keys
with an App Store zoom and a wide zoom, pens, notes and captions. Read coordinates off gridded
stills of the capture (`ffmpeg ... drawgrid=w=200:h=200`) and find holds with `freezedetect`.

## Truth rules (tests enforce them; never weaken a test to pass)

1. One recipe, one revision: every shot from one continuous capture, in recorded order.
2. The original's photo is labelled as the source dish.
3. Nutrition is called an estimate wherever it appears.
4. Nothing drawn imitates UI. The camera and the pen only point.
5. A shortened wait is said on screen (`TrimMark`), with the real seconds; every source range is
   in the record's edit decision list.
6. Silent with captions until a licensed score exists; record the licence in the run record.
7. App Store cut: dissolves only, zoom at most 1.12 and only inside the screen (Apple asks for
   native UI, simple transitions, and a disclosure when features need a subscription).

## QA (runs in `makeFilm`)

Delivery spec (size, 30 fps, h264 yuv420p, stereo audio), duration window, `continuityChecks`
(black frames, freezes over 2 s), OCR read-back of every caption in the cut's safe box with
contrast, copy rules plus the knowledge pack's forbidden claims, and `truthChecks`. Then look at
`contact.png` yourself before trusting any score.
