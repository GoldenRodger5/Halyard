---
name: animated-series
description: Make a 3D animated character story or series (like Pip Learns to Cook) for any app, with any character, set or finish. Use when asked for an animation, a cartoon, a mascot, a character story, or another episode.
---

# Animated series

This is how Pip was made, written so it works for a different character, world and app. Everything is free, local and built from code: no model files, no AI video, no paid tool. The code is in `packages/marketing/scene3d/`. The finished example is `episode_01.py` (what the owner liked: "cute" and "actually funny"). Read it before writing a new one.

## 1. Find the engine of the show

Learn the app first (`app-brand` skill). Then answer in one sentence each, before any 3D work:

- **Who is in trouble, and why can they not just leave?** Pip is an egg in a kitchen. Being next on the menu is the whole show.
- **Why is the app's real knowledge their way out?** Every escape is a true cooking fix. *The stakes are silly, the fix is true.* If the lesson can be cut and the story still works, the engine is wrong.
- **Why would there be a tenth episode?** Each ending has to cause the next problem.

A mascot that explains features is not a show. Name the app in about one episode in seven.

## 2. Write it

- 35 to 45 seconds for a story, 20 to 25 for a short. Eight to sixteen shots.
- **The first sentence carries the whole problem to a stranger.** "Meringue. Four egg whites. There are five of us." Nobody has seen the last episode.
- Lines are short, dry and said by someone who wants something. The joke is that everybody takes it seriously. No puns, no winking, no greeting.
- One physical idea per shot, that could only happen to this character at this size.
- Keep a ledger of every gesture, gag and camera idea used, in the series document. Nothing on it is used twice.
- At least one shot has no words, and one beat is held a little too long. That is where people laugh.
- Every fact is opened at its source and quoted in `facts/<episode>.md`. A legend is called a legend.
- Rotate the kinds: **fix** (learn something you can do tonight), **history**, **settle it** (trivia people argue about), **trouble** (only a story).

## 3. Build the world

| Need | Where | How |
|---|---|---|
| A new character | `cast.py`, `sample_ledge.py` | Subclass `Egg`: give `radius(z)` (its outline) and `_shell` (what it is made of). The face, lids, brows, mouth, arms and legs come with it. A tin took 20 lines, a flour sack 30, a lantern 15 |
| A new set | `sample_ledge.py` is the one to copy | Its own class with its own lights. Do not import the kitchen |
| A different finish | `render.py --look glossy`, `clay` or `pebbled` | Same story, different skin. Eyes stay wet in all of them |
| Props | `kit.py` | `lathe`, `ball`, `box`, `tube`, `text` cover nearly everything |

Scale the set to the character: a pencil as tall as the hero is a story by itself. One bold wall colour, one warm light, one cool light, and a rim light behind the head.

## 4. Act it

A shot is a function of its own clock and keeps no state, so any frame can be drawn alone.

- `track(t, (when, value, how), ...)` is the main tool. Use `'back'` for anything with weight arriving, `'in'` for falls and grabs, and `settle` after every landing or stop.
- Eyes move first, then the head, then the body, about 0.1 s apart. The blink goes on the thought, not on a timer.
- Anticipate: a crouch before a jump, a lean before a throw.
- Give each background character a different reaction, at a different time. Five eggs doing one thing look like one egg copied.
- Nothing is ever perfectly still, and nothing loops.
- Lips follow the recording: `say = Mouths('episode_02', LINES, SPEAKERS)`, then `open=0.1 + 0.32 * say(shot_start + t, 'pip')`.

## 5. The order of work

```
python voice.py episode_NN.lines.json VOICE --model kokoro.onnx --voices voices.bin --voice af_heart --pitch 1.13
cp VOICE/mouth.json episode_NN.mouth.json
python render.py episode_NN OUT --width 360 --samples 8 --at 0.5,3.2,7      stills of every shot
python render.py episode_NN ROUGH --width 450 --samples 8 --step 3          the whole film, rough
python sound.py  episode_NN VOICE sound.wav
python finish.py episode_NN ROUGH VOICE sound.wav rough.mp4 --step 3
python render.py episode_NN FINAL --width 720 --samples 8                   hours; it stops and resumes
python finish.py episode_NN FINAL VOICE sound.wav episode.mp4
```

1. **Stills before motion.** Render one or two frames of every shot, put them side by side, fix, repeat. Expect three rounds. This is where the quality comes from, and it costs a minute a round.
2. **Rough film.** Watch for a cut-off prop, a hidden character, a caption running into the next shot.
3. **Voices, then timing, then sound.** Move shot lengths to fit the voices, not the other way round. Different voices per character go in the lines file.
4. **Final render last**, because it is the only slow step. Eight samples looked the same as sixteen and flickered no more.

Voices for the current cast: Pip `af_heart` pitch 1.13; tin `bm_fable` 1.08; sack `am_onyx` 0.88. A narrator the owner likes: `am_michael` at speed 0.95.

Direct the delivery inside the lines file: see "Direct it" in the `voice-editor` skill.

Setup is in `docs/PIP_3D_SPEC.md`.

## 6. Criticise it as other people

First the measured checks and the reviewer who has not seen the script: section 5 of the `video-studio` skill. Start a new show with `new_show.py`, which gives it its own voices and music.

Look at a contact sheet of the whole film, two frames a second, as each of these, and write down one complaint from each:

1. A stranger with the sound off, thumb already moving. Do they know the problem by second three?
2. A cook, or whoever knows the subject. What is wrong, or too simple?
3. An animator. What is stiff, copied, sliding or floating?
4. A ten-year-old. Where did they stop caring?
5. The owner. Would they send it to a friend?

Things this caught before: foam that looked like shark teeth, a sack that looked like a jar, an egg hidden behind the hero, a bowl that did not read as a bowl, hands coming off a prop halfway through a turn.

You cannot hear the result. Say so when handing it over. The owner watches it before anything is posted.
