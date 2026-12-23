---
name: app-brand
description: Learn any app from its repository and turn it into a brand kit, then make its demo films, carousels and single posts. Use when asked to market, promote, post about, or make a demo or carousel for an app other than through the RecipeFix film commands.
---

# App brand

The app is the brief. Read it before having an idea about it, and make things only that app could post.

## 1. Learn it

`pnpm mk app-learn <repo> --out <dir>` writes `evidence.json` and `artwork.jpg`.

Look at `artwork.jpg`. Read every file listed under `reading` and the store copy. Open the app if it runs. Then answer, in writing:

- What does a person do in it, over and over? That action is the **mechanic**.
- What place or object does it live in?
- What should someone feel a second after closing it?
- What would its fans argue about in the comments?
- What do three comparable apps post, and what do all three do the same? That sameness is what to avoid.

## 2. Write the kit

`kit.json` follows `AppKit` in `packages/marketing/src/appkit/kit.ts`. Every feature cites the file that shows it. Colours, type, logos and pictures come from the app. Then `pnpm mk app-check <kit.json>` must pass. If a check fails, the kit is wrong, not the check.

Kits for apps that are not public stay out of this repository, because it is public.

## 3. Choose ideas from the mechanic

A post is good when the format does what the app does:

| The app | The post |
|---|---|
| adds rules until few words fit | each swipe adds a rule and the count falls |
| knows what is in the fridge | the fridge empties as you swipe, in the order to eat it |
| rewrites a recipe | a red pen strikes only the lines that change |

Reject an idea if another app's logo would fit on it, if slide one does not ask or promise something, if swiping only reveals the next bullet, or if the app is named before the last slide.

Layouts in `video/app/AppSlides.tsx`: `climb`, `shelf`, `paper`, `poster`, `close`. When an app's mechanic fits none of them, add a layout. Do not bend the app to a layout.

## 4. Make it

- **Carousel or single post:** write a deck (`DeckScript` in `slides.ts`) with its `sources`, then `pnpm mk app-slides <deck.json> --out <dir>`.
- **Demo film:** write a walkthrough (`Walkthrough` in `record.ts`) and run `pnpm mk app-record`. Look at the frames. Then write the script (`DemoScript` in `demo.ts`), with every line hung on a mark, and run `pnpm mk app-demo`. The viewer should be able to play along. Leave the last step for them.
- **Play-along film:** write a script (`PlayScript` in `play.ts`), check it with `pnpm mk app-play <play.json> --out <dir> --stills`, then render without `--stills`. `wall` puts words up and lets rules knock them off until one is left. `climb` takes a traveller up a ladder, one fact or number a rung. Give the viewer something to do in the first line, time to do it (`think` counts down on screen), and the answer with its reason before the end. Direct the narration: see the `voice-editor` skill.
- **Story:** see `docs/PIP_3D_SPEC.md` and `packages/marketing/scene3d/`.

Numbers are counted or cited, never estimated. Say in `sources` how each was obtained.

### A trailer and a feature demo

- Trailer: 40 to 50 seconds. Find the beats in the music first, then start every scene on one. Give each big feature its own look, and leave one silence before the last hit.
- Feature demo: about 70 seconds. Give it a character and a running joke, then let the recorded words time the picture (word times from a speech recogniser). Stop the music under each punchline.
- A character the camera gets close to is built in Blender (knit, hair curves, simulated cloth) and laid over the page as transparent pictures. A web-drawn figure of plain shapes looks cheap beside real app footage. Check feet, hands and props face the right way, and that nothing is cut off at the frame edge.
- The first frame needs readable words and light. No screen recording may show a loading blank: jump over it.
- Mark a paid feature as paid on screen, in both films.
- An Expo app can be filmed from its web export: replace the page's clock, move it 1/30 of a second, take one picture, repeat.

## 5. Criticise it as other people

Make a contact sheet and open three images full size. Go through it as each of these, and write down one thing each would complain about:

1. Someone scrolling with the sound off and a thumb already moving.
2. A fan of this kind of app who knows more than you.
3. The expert who will correct you in the comments (cook, dietitian, linguist).
4. An art director who asks what is cropped, crowded, soft or left over.
5. The founder, who asks whether it is still their app.

For what to post, where and when, use the `app-strategist` skill.

Fix what they found, render again, and stop when a round finds nothing worth fixing. Nothing is posted from here. The owner watches it first.
