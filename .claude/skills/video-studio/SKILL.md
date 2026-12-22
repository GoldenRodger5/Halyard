---
name: video-studio
description: Start here to make any video - an animation, a Pip episode, an app demo, a trailer, a TikTok or Reel, a play-along - or to fix how one looks, sounds or lands. Picks the method, then runs the checks before the owner sees it.
---

# Video studio

One way in for every kind of video. It decides which method to use, says what "done" means, and holds the checks. The method itself is in the skill it sends you to.

First time on a machine: `packages/marketing/scene3d/setup.sh`. It installs Blender's Python, the voices and the listener, then proves them with one line and one frame. For the TypeScript commands: `pnpm install`. Run the Python scripts from `packages/marketing/scene3d` with `.venv/bin/python`.

## 1. Pick the method

| The video | Method | Read |
|---|---|---|
| Characters with a problem: an episode, a mascot, a joke, a history | 3D scenes from code | `animated-series` |
| Shows a web app working | Record the real app, cut it with captions, voice and sound: `mk app-record`, `mk app-demo` | `app-brand` |
| The hero demo, where the app stands for a real object (a page, a map, a shelf) | 3D shots of the object cut with the recorded app: `mk app-film`. Set `band` in the film script so it does not share another app's music | `app-brand` |
| The viewer plays along: a riddle, a wall of words, a ladder | `mk app-play` | `app-brand` |
| Mostly a camera through one picture, a phone screen, paper, fire, type | A page that draws itself for any second: `mk app-page` | below |
| Carousel or single picture | `mk app-slides` | `app-brand` |
| What to post, where and when | `mk app-strategy` | `app-strategist` |

`halyard-film`, `creative-director` and `motion-editor` belong to the older RecipeFix product films (`mk film`). Their truth rules still hold; their voice and look have been replaced by the methods above.

**App kits are private.** This repository is public. The owner's kits, scripts, voices and finished films are in `~/.halyard-models/studio/` on his Mac (`STUDIO.md` there is the index), or `/mnt/project-files/` in a Claude project. Read the app's kit before having an idea. If neither exists, make a kit with `app-brand`.

### A page that draws itself

The fastest method: minutes, not hours. One HTML file with a full-page 1080x1920 canvas, `window.seek(t)` that draws second `t` and remembers nothing, `window.END`, and `window.ready` if it loads pictures. Look first with `mk app-page film.html --out DIR --stills 0,2.5,6`, then add `--sound mix.wav` for the film. Take every start time from the recorded voice, never from a guess. When an app only runs on a phone, redraw its screens from real captures and say so on the end card.

## 2. Before building anything

Write these down. If one is weak, the film will be too.

1. **One sentence** a viewer would use to tell a friend about it.
2. **The first two seconds**: what is seen and said, and why a thumb stops.
3. **What a stranger must be able to say back** afterwards, two to four things. In an episode this is `UNDERSTAND`.
4. **What it assumes.** Every word, object or joke that needs an earlier video, an app or a kitchen. Set each one up on screen, or cut it. "I need a cloud" means nothing until we have seen what the cloud is for.
5. **The facts**, each with its source opened, in a facts file. Nothing goes in from memory.
6. **What similar videos do**, from looking at three. That is the floor, and what they all share is what to avoid.

## 3. Its own voice and its own sound

Every show and every app has a card in `packages/marketing/scene3d/shows/`: its voices and its music. No two share a voice at the same pitch, or music. A new one starts with:

```
.venv/bin/python new_show.py NAME --voices anna=af_nova:1.08,ben=am_eric:1.0 --music "upright bass and a stopped clock"
```

That writes the card, a world, a cast and a first episode that already draws. Replace the look at once: the outline of the character first, then the set. `broken_letters_world.py` and `broken_letters_01.py` were made this way.

Choose the voice for the app's feeling, not because it worked last time. Write the delivery into the lines as the `voice-editor` skill says, and set `LOUD` so a shout is louder than an aside.

**What the owner hears as flat:** every line at one speed, one loudness, the same pause after each, nobody interrupting. Fast is the normal speed. Slow is a special effect.

## 4. The order

Script, facts, voices, timing from the voices, stills of every shot, rough film, checks, fresh reviewer, fixes, owner, final render. Never render a final before the owner has seen the rough.

## 5. The checks

All of them, on the rough, every time.

```
.venv/bin/python check_overlaps.py EPISODE --every 0.5           things standing inside other things (3D only)
.venv/bin/python check_film.py EPISODE VOICE --film rough.mp4 --packet DIR/packet --ears ~/.halyard-models/sherpa-onnx-whisper-base.en
.venv/bin/python check_film.py film.json --lines lines.json --show APP --film rough.mp4 --packet DIR/packet      an app film
```

- **FAIL** gets fixed. **WARN** gets fixed, or a reason in one line. **look** needs eyes on that second.
- A limit is never loosened to make a film pass.
- They measure flatness, pace, gaps, shared voices, missing sources, loudness and frozen pictures. They cannot tell whether anything is funny.

### The fresh reviewer

Whoever made the film already knows what it means, so cannot tell whether it is clear. Hand the packet, and nothing else, to someone who has not seen the script:

- Claude Code: a new agent, told only "Read QUESTIONS.md in <folder> and answer it".
- Codex: `codex exec -C DIR/packet --skip-git-repo-check -s read-only -i sheet-1.jpg,sheet-2.jpg "Read QUESTIONS.md and heard.txt and answer the questions."`

Then hold the answers against the `must-understand.txt` written beside the packet. Anything the reviewer could not say back is a fault in the film, not in the reviewer. Fix the biggest three and run it again. Stop when a round finds nothing worth fixing, or after three.

## 6. Handing it over

Say what it is, what the checks said, what was fixed because of them, and that nobody has heard it yet. Attach the film. Nothing is posted without the owner's yes.

When the owner says something about a film, write it into the skill it concerns the same day, as a rule somebody else could follow, and add a check if it can be measured.
