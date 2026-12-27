---
name: app-brand
description: Learn any app from its repository and turn it into a brand kit, then make its demo films. Use when asked to market, promote or make a demo for an app, or when a post needs a brand kit first, other than through the RecipeFix film commands.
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

Give the kit a `post` section too, so its still posts look like this app and no other: `post-studio`, section 3.

Kits for apps that are not public stay out of this repository, because it is public.

## 3. Choose ideas from the mechanic

A post is good when the format does what the app does:

| The app | The post |
|---|---|
| adds rules until few words fit | each swipe adds a rule and the count falls |
| knows what is in the fridge | the fridge empties as you swipe, in the order to eat it |
| rewrites a recipe | a red pen strikes only the lines that change |

Reject an idea if another app's logo would fit on it, if slide one does not ask or promise something, or if swiping only reveals the next bullet. A real product demo may show and name the app immediately when its actual mechanic is the hook; a logo-only opening is not that mechanic.

**December 27 — short product demos:** use `docs/PRODUCT_LED_VERTICAL_QA.md`. Begin with a relatable dilemma or actual game decision, show real actions and supported results, then one useful CTA. Reuse existing footage before requesting the exact missing action from the brand lead. Pantry ingredient trivia without real ingredient-to-meal value is rejected. Wordcrag rules, reveal and recovery must use actual game proof or clearly labelled engine-validated examples. Review narration and native overlays on the exact edit. Older long-form duration examples below are not requirements for this shorter brief.

Layouts in `video/app/AppSlides.tsx`: `climb`, `shelf`, `paper`, `poster`, `close`. When an app's mechanic fits none of them, add a layout. Do not bend the app to a layout.

## 4. Make it

- **Carousel, single picture or words-only post:** use the `post-studio` skill (`pnpm mk app-post`). The older `app-slides` layouts below still work when an app's mechanic is a climb, a shelf or a page: write a deck (`DeckScript` in `slides.ts`) with its `sources`, then `pnpm mk app-slides <deck.json> --out <dir>`.
- **Demo film:** write a walkthrough (`Walkthrough` in `record.ts`) and run `pnpm mk app-record`. Look at the frames. Then write the script (`DemoScript` in `demo.ts`), with every line hung on a mark, and run `pnpm mk app-demo`. The viewer should be able to play along. Leave the last step for them.
- **Play-along film:** write a script (`PlayScript` in `play.ts`), check it with `pnpm mk app-play <play.json> --out <dir> --stills`, then render without `--stills`. `wall` puts words up and lets rules knock them off until one is left. `climb` takes a traveller up a ladder, one fact or number a rung. Give the viewer something to do in the first line, time to do it (`think` counts down on screen), and the answer with its reason before the end. Direct the narration: see the `voice-editor` skill.
- **Hero demo film:** when the app stands for an object people know (a page, a map, a shelf), film that object in 3D and let it change as the app is tapped. For anything that edits text, write the page and its `edits`, draw a small preview (`PAGE_FILM=film.json python render.py page_film OUT --width 270 --samples 3 --step 3`), look at it, then render at 1080 with 4 samples (about 11 seconds a frame on 4 cores). Phone stills come from the same file with `PHONES=1`. Then `pnpm mk app-film <film.json> --out <dir> --stills 0,5,10` before the full cut. Set `CHROME` if Remotion cannot download its browser.
- **App on a 3D phone:** for the opening of a trailer or a demo, `pnpm mk app-phone <shot.json> --out <dir>` puts its real screens or a recording on a lit phone. See `video-studio`.
- **An app behind a sign-in or a paid model:** open it with the app's own test harness and stored real results, then call `filmPage`. Say on screen that the result is recorded.
- **Narrator:** each app gets its own voice (on its card in `scene3d/shows/`) and its own `band`, so the films do not sound like one another. RecipeFix is the ElevenLabs voice Matilda (`eleven_v3`): the owner found the free women's voices not good enough and wants normal-sounding people. The British `bm_george` is for apps it suits. Before a full recording, send two lines in three voices and let the owner pick by ear. ElevenLabs is for a final narration, not a draft: record the whole script in one request, two takes, and cut it into lines. Never read a line flat: lean on one word a phrase, put a silence before a reveal, let a real question rise, and say one line quietly after a bright one. Cut the picture to the voice, not the voice to the picture.
- **3D time:** four samples at 1080 look the same as twelve, and `scene3d/halves.py` fills most of every second frame. Run `scene3d/grade.py` on the frames before the join, or they look washed out.
- **Music:** no plucked strings (the owner's rule); `band: 'keys'` is RecipeFix's. Choose it per film: a band of its own, or a finished track from the licensed shelf (`scene3d/tracks.py`, see `video-studio`). Give it to films with action to play against, leave it out where the voice is the point, and drop it before the line that matters.
- **Real things:** use photographed 3D scans for food and props (`scans` in the page file, §606), and write the credit line beside the film. A finished recording under the voice is `band: 'track'` with `track` and `pieces`; only licences that allow ads.
- **Trailer or demo:** a demo shows one feature on one real job. A trailer explains why the app exists and shows most of it. Make the trailer as one web page with `window.seek(t)`: choose the track, find its beat, start every scene on a beat, look at one still per scene, then draw every frame (§607).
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

Run the checks in the `video-studio` skill on every film first, including the reviewer who has not seen the script.

For what to post, where and when, use the `app-strategist` skill.

Fix what they found, render again, and stop when a round finds nothing worth fixing. Nothing is posted from here. The owner watches it first.
