---
name: animated-series
description: Make an animated character story or series (like Pip's Adventures) for any app, with any character, in any of seven styles - bold cartoon, handmade clay, comic book, real food with a drawn face, anime, glossy 3D, pebbled 3D. Use when asked for an animation, a cartoon, a mascot, a character story, another episode, or a different animation style.
---

# Animated series

This is how Pip was made, written so it works for a different character, world and app. Everything is free, local and built from code: no model files, no AI video, no paid tool. Drawn styles are in `packages/marketing/flat/pip/`, 3D ones and all the sound in `packages/marketing/scene3d/`. **The reference is The Onion, `flat/pip/onion.js` with the words in `scene3d/star_01.py`.** Read `reference-the-onion.md` beside this file before writing or drawing a new one. The owner called it a perfect cartoon and story, and the baseline for animation, voices, comedy and story.

## 0. Pick the style

**Pip's Adventures is now piloting a social-first dimensional animated sitcom** (owner request December 26, 2026); see `../pips-adventures/social-first-pivot.md`. Bold cartoon was the December 23 approved historical baseline, not an ongoing mandate. Every other show may use any of these, and two shows for the same owner should not look alike. If the owner has not said, show the same ten seconds in two or three styles before building a whole film.

| Style | Good for | Watch out | How to draw it |
|---|---|---|---|
| **Bold cartoon** | Comedy, shouting, fast talk. Biggest faces, clearest on a phone | Needs strong poses: a stiff cartoon looks cheap | `flat/pip/cartoon.js` |
| **Bold cartoon with depth** (The Pan: "incredible", December 23, 2026; use it when it lifts the film, not by default) | One big moment, chases, a camera that flies, seamless loops | Slower to write than a drawn film: keep it for specials | `toon3d/README.md` |
| **Handmade clay** | Warm, charming, crafted. Slow jokes | Slowest: about 12 s a picture | `render.py EPISODE OUT --look clay`. It holds each pose for two pictures on purpose |
| **Comic book** | Action, a big CHOP!, heroes and villains | Eyes go muddy. Keep faces large in the frame | `render.py EPISODE IN --look comic --lines`, then `comic.py IN OUT --chop SECONDS` |
| **Real food, drawn-on face** | Odd, deadpan, very funny. Needs few props | Needs a photo or scan of each thing, with a licence. CC BY needs a credit in the post | `flat/pip/photo.js`, pictures from `scene3d/plates.py` |
| **Dramatic anime** | Crying, longing, rivalry, mock-serious stories | One joke. Tiring for a whole series | `flat/pip/anime.js` |
| **Glossy 3D** | Product shots, objects that must look real | The owner found it "old" for Pip, and it looks like the AI fruit dramas | `render.py EPISODE OUT --look glossy` |
| **Pebbled 3D** | A softer, matte version of the same | As above | `render.py EPISODE OUT --look pebbled` |

Drawn styles share one performance. `rig.js` holds bodies, poses and lips, a scene file (`onion-opening.js`) holds the acting, and a style file holds only how things are drawn, so one scene can be filmed in any of the three (`PLATES` is only for `photo`):

```
PLATES=DIR node flat/pip/shoot.mjs onion-opening cartoon flat/pip/onion-opening.json OUT [--at 1.2,4.9]
```

**Read `packages/marketing/flat/pip/CARD.md` first**: every tool on one page and a small film to copy. Don't read `rig.js`, `cartoon.js` or an older film to learn them.

**A whole drawn film** is a scene file, `flat/pip/NAME.js`, with `scene3d/toon_NAME.lines.json` and `toon_NAME.py` (words, song, sounds). `flat/pip/props.js` has the regulars, shapes, notes and the fridge, and loads by itself when a scene file names it. **For Pip, use the `pips-adventures` skill: it starts the files for you.** The Onion is written out longer in `onion.js`. Poses hang off lines (`L(4)`).

**Shake only on a big hit.** One short, small knock, gone in about a third of a second, a few times a film. `camera()` ignores a shake under 8 for this reason. The owner enjoyed the series and still found it "too long and too much", so do not raise it to add energy: use a pose, a cut or a face.

**Balance the script.** A film has to make the viewer care: people get to know Pip and the cast, something is at stake, it is funny, and a food fact comes out of the characters’ problem when it earns its place. No forced lecture. The audience is adults and late teens. No look, costume or line may read as a joke about race, including skin-like colors on characters from different countries.

One command makes the film, from `packages/marketing`:

```
P=scene3d/.venv/bin/python
$P flat/pip/make.py onion star_01 OUT --stills 1,9,20    a sheet of pictures. Look, fix the drawing, again
$P flat/pip/make.py onion star_01 OUT                    the film, every check, and a packet for a fresh reviewer
```

The first run acts the lines (`setup.sh --acting` once) and keeps them in `OUT/voice`. `--voices DIR` uses recorded ones: The Onion's are in `~/.halyard-models/studio/pip-the-onion/voices`, so it can be remade in about a minute. Do that first on a new machine and compare it with the finished film: it proves the tools before you draw anything. A new episode declares `FACTS`, `UNDERSTAND`, `TRACK` and `cues`, as `star_01.py` does.

Lessons from it: brows use `ba` above zero for sad and below zero for angry. Keep hands off the eyes. A caption never outlives its picture. Give abstract things a face (the gas, the cells). Two characters who argue need voices far apart in pitch.

**Compare before you show it.** Put a contact sheet of the new film beside The Onion's and answer the seven questions at the end of `reference-the-onion.md`. A no is fixed first.

A drawn film takes minutes and a 3D one takes hours, so draft in a drawn style. `join.py` puts captions on 3D pictures; drawn styles letter their own.

## 1. Find the engine of the show

Learn the app first (`app-brand` skill). Then answer in one sentence each, before any 3D work:

- **Who is in trouble, and why can they not just leave?** Pip is an egg in a kitchen. Being next on the menu is the whole show.
- **Why is the app's real knowledge their way out?** Every escape is a true cooking fix. *The stakes are silly, the fix is true.* If the lesson can be cut and the story still works, the engine is wrong.
- **Why would there be a tenth episode?** Each ending has to cause the next problem.

A mascot that explains features is not a show. Name the app in about one episode in seven.

## 2. Write it

- As long as it stays interesting: so far 23 to 55 seconds, one new shot every two to three seconds.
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
| A different style | Section 0 | Same story, different drawing |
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

## 5. Pace it

The owner's first note on five finished cuts was that everything moved and talked at one slow speed. They measured 83 to 133 words a minute with one interruption between them. These rules fixed it:

- **Whole film 150 to 180 words a minute**, counting silences. Arguments 230 to 270, explaining 205 to 245, deadpan 105 to 165.
- **Contrast is the point.** A fast film at one speed is as flat as a slow one. Every shouted line needs a quiet one near it, and at most three beats are held.
- **The next line starts within 0.1 s**, or on top of the last one. Save 0.4 s and up for a look, and 0.6 s and up for the joke that needs it.
- **No talking shot over about 5 seconds**, unless it is the one slow scene. Break an explanation into: idea, close-up, somebody doubts it, big movement, answer, reaction.
- **Someone argues.** A fact lands better as the reply to a wrong objection than as a lecture.
- **Entrances have speed.** Slide in and hit something, throw it, jump over it. Nobody walks to a mark.
- **Name why before what.** A stranger must know why a thing is tried ("It worked for a whole egg") and what is needed ("something that turns into a cloud") before it appears. If a joke needs information, show it: the vote joke works because there is a ballot sheet.

`kit.Cut` does this without redrawing anything. Shots stay on a story clock; you give the silence before each line, pin the grabs and landings, and movement speeds up or slows down to fit the voices.

```python
cut = Cut(say, start=0.7, beats={7.65: 0.25}, gaps=[0.0, 0.02, -0.15, ...])   # below zero talks over the last line
LINES, SHOTS, NOTES, END = cut.apply(LINES, SHOTS, NOTES, END)
def score(m, a): m = cut.mix(m)    # music keeps a steady beat, effects follow the picture
```

## 6. What the tools already do, so you do not key it

- `Egg.act` leans into a run, stretches in a fall and lets the hands trail. A hand placed with `reach` stays on its prop.
- Talking lifts the brows and the body on loud syllables. Give loud lines `open=0.44 * say(...)`, quiet ones 0.32.
- `Kitchen.light` puts window sun on the wall. The wall is dark on purpose, so faces are the brightest thing.
- Focus is shallow. If two characters matter, keep them at the same depth.
- `finish.py` adds color and a crisp edge, nothing else. No glow, tint or dark corners: the owner called that washed and old. Judge quality on a rough at `--width 540 --samples 4`, not smaller.
- `acting.py` moves every body with its recorded voice: do not key nods, bounces or gestures. Hold it back with `calm=` in a pose. List talk scenes in `COVER` and the camera cuts to whoever speaks; check that nothing stands in front of them.
- `kit.photo(name, texture)` lays a photographed surface on anything. Keep the wall well behind the cast so it blurs.
- Sound is recorded, never made in code (owner, 23 December 2026). Give the film a `TRACK` (one finished CC0 song, licence page read, one per film) and `cues(real)` with recordings from `real/fx` where the thing is seen; `foley.py` mixes them, `real/sources.json` keeps the licences. Stop the song dead for a joke. No plucked strings. `BAND`, `grooves.py` and the synthesized effects in `sound.py` are the old way.
- Two characters who look alike get a sign, a color or a prop the moment it matters which is which. If a mix-up is the joke, the audience must know first.
- Finish the thought out loud: not only "air gets in" but "so he floats".
- `render.py --blur 3` averages three moments a frame, for finals. Rough cuts use every frame (`--width 360 --samples 3`); half the frames makes good movement look jerky.

## 7. The order of work

```
python perform.py episode_NN VOICE                                            acted voices, and the lips
python render.py episode_NN OUT --width 360 --samples 8 --at 0.5,3.2,7      stills of every shot
python render.py episode_NN ROUGH --width 360 --samples 3                   the whole film, rough
python sound.py  episode_NN VOICE sound.wav
python finish.py episode_NN ROUGH VOICE sound.wav rough.mp4
python render.py episode_NN FINAL --width 720 --samples 4 --blur 3          hours; it stops and resumes
python finish.py episode_NN FINAL VOICE sound.wav episode.mp4
```

1. **Stills before motion.** Render one or two frames of every shot, put them side by side, fix, repeat. Expect three rounds. This is where the quality comes from, and it costs a minute a round.
2. **Rough film.** Watch for a cut-off prop, a hidden character, a caption running into the next shot.
3. **Voices, then timing, then sound.** Move shot lengths to fit the voices, not the other way round. Different voices per character go in the lines file.
4. **Final render last**, because it is the only slow step. Eight samples looked the same as sixteen and flickered no more.

Voices: `docs/PIP_VOICES.md` has the install, the licences and how to direct a line. The cast is in `scene3d/voices/cast.json`.

Narrators are directed inside their lines file: see "Direct it" in the `voice-editor` skill.

Setup for the pictures is in `docs/PIP_3D_SPEC.md`.

## 8. Criticise it as other people

First the measured checks and the reviewer who has not seen the script: section 5 of the `video-studio` skill. Start a new show with `new_show.py`, which gives it its own voices and music.

Look at a contact sheet of the whole film, two frames a second, as each of these, and write down one complaint from each:

1. A stranger with the sound off, thumb already moving. Do they know the problem by second three?
2. A cook, or whoever knows the subject. What is wrong, or too simple?
3. An animator. What is stiff, copied, sliding or floating?
4. A ten-year-old. Where did they stop caring?
5. The owner. Would they send it to a friend?

Things this caught before: foam that looked like shark teeth, a sack that looked like a jar, an egg hidden behind the hero, a bowl that did not read as a bowl, hands coming off a prop halfway through a turn.

You cannot hear the result. Say so when handing it over. The owner watches it before anything is posted.
