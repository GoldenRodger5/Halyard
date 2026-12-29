---
name: social-media
description: Make any social post for any app from one plain sentence - video, cartoon, stop motion, game, demo, trailer, carousel, picture or words, in any style, for TikTok, Instagram, YouTube, X, Threads or Pinterest. Use for "make me a...", brainstorming post ideas, inventing a new animation style, changing a post, or saving a prompt or look.
---

# Social media

Somebody says what they want in one sentence. You hand back something they would be proud to post, with a caption, and an honest list of what was checked. This is the way in; the other skills are the workshops behind it.

**The shelf is not a fence.** `catalog.json` lists looks and kinds that work. Any other style or post can be made: say it as materials and movement, draw two test pictures, look, go on (`instructions/new-look.md`). Do not reach for the last thing we made.

**Free only.** Free tools, free voices. What a paid tool would add goes in the plan with today's price, and waits for a yes.

## Do this

`J=.claude/skills/social-media/job.py`, run from the repository. One post is one folder, outside the repository, because the repository is public and apps' plans are not.

1. **Open the job.** `python3 $J brief DIR` for a folder that has a `request.json`, or make one: `python3 $J new DIR --words "their sentence" --platforms tiktok,youtube --app ID`. It prints which rules apply, where the app's private kit is, and each platform's size and safe area. Read the files it lists. If it shows an ANSWER, go on from there; the folder has everything.
2. **Have three ideas, keep one.** Three that differ in kind. Drop any that another app could post, and any that looks like the app's last ten. Nothing named "famous film" is copied: make an original and say so.
3. **Write `plan.json`**: `idea` (the sentence a stranger would repeat), `method`, `scenes` (`n`, `seconds`, `see`, `hear`, and later `picture`, a path such as `pictures/scene-2.jpg`), `time`, `cost`, `original` if it applies, `paid`. If `stop_after` is `plan`, ask and stop.
4. **Words, then voices, then pictures.** Script, five readers, record, take the timing from the recording. Without speech: list the moments and their sounds.
5. **Read the look's page** in `looks/`: where the style comes from, its light, backgrounds, movement and usual mistakes. A style with no page: search the web for how the originals were made, first. Then **stills of every shot** into `pictures/` as soon as they exist. Look at one full-size picture of every material with `instructions/texture.md` before any long render. Beside the look's sample, name the weakest thing, fix it, again. If `stop_after` is `look`, ask and stop.
6. **A rough of the whole film**, small. If anything in it is animated, review it as an animator, a lighting artist and a viewer (`instructions/review.md`), fix the three weakest things at the root, and keep the critique in `review.json`. If `stop_after` is `rough`, put it at `pictures/rough.mp4` (under 48 MB), ask and stop.
7. **The final**, one file for each platform that needs its own, in `out/`. Cover, caption.
8. **Check.** Write `result.json`, then `python3 $J finish DIR` and `python3 $J phone FILM pictures/phone.jpg --on tiktok`. Then somebody fresh (`instructions/checks.md`).
9. **Hand it over** in three lines: what it is, what was checked and what was not, what you would try next.

Say where you are as you go: `python3 $J status DIR film 60 "Drawing the second shot"`, with `--left 12` once frames are drawing and you know the minutes. Keep the percent truthful: somebody is watching it. Large working files go in `tmp/`, which is not kept.

## Which workshop

| To make | Go to |
|---|---|
| Cartoon, puppets, characters who act; story and acting | `animated-series` |
| How to draw, record, check and finish any film; music; the 3D phone | `video-studio` |
| Demo, trailer, play-along game; learning a new app | `app-brand` |
| Anything swiped or read | `post-studio` |
| A narrator | `voice-editor` |
| Pip | `pips-adventures`, whose rules win for Pip |
| What is working this week, when the last report is over ten days old | `trend-scout` |
| A month of posts instead of one; reading results | `app-strategist` |
| How a style is made well, on the shelf or not | `looks/` here |
| Which tool is best for a job, what is free, what costs what | `tools.md` here |

Where an older skill disagrees with a file in `instructions/`, the file in `instructions/` wins.

First time on a machine: `packages/marketing/scene3d/setup.sh`, and `--acting` for characters who act. Start it in the background as the very first thing, with its output in a file.

**Keep the bill down, never the film.** Whatever is read or printed is paid for again on every later step, so:

- In a conversation that already holds other things, open the job and hand its folder to the `film-maker` agent (`.claude/agents/film-maker.md`). It starts empty, which is about half the cost. If it could not start the `fresh-viewer` itself, you do, and send it the answer. Pass the owner's later words on to the same agent. If you are that agent, go on. If it is not in your list of agents, do the job yourself by the rules in its file. If it answers `WAIT <file>`, wait for that file with one quiet command at a time (nine minutes each at most) and hand the folder to a new `film-maker`: machine time then costs nothing.
- A drawn film: read `packages/marketing/flat/pip/CARD.md`, one page, and not the source of the tools. `grep` for what is missing.
- Long output goes to a file; read the end, or the failures. Never print a loudness meter, a progress bar or a recogniser's log.
- One sheet of stills, not a picture at a time. Write a scene file once, whole, then edit the lines that are wrong.
- Run by an API key, set `CLAUDE_CODE_PROMPT_CACHE_TTL=1h`: recording takes longer than the usual five minutes, and then everything is paid for at full price again.

## The folder

| File | Who writes it | What is in it |
|---|---|---|
| `request.json` | the site, or `new` | `id`, `version`, `app`, `platforms`, `words` and any of `kind`, `kind_words`, `seconds`, `look`, `look_words`, `look_pictures`, `new_look`, `look_card`, `files`, `characters`, `scenes`, `redo`, `template`, `stop_after`, `parent`, `changes` |
| `plan.json` | you | step 3 |
| `status.json` | `status`, `ask`, `finish`, `fail` | where it stands, or the one question |
| `answer.json` | the site | the choice they made |
| `look.json` | you | the card of a look you invented |
| `pictures/`, `out/`, `tmp/` | you | previews, finished files, scratch |
| `review.json` | you, the site's notes box | the critique and every note of the owner, each with what was done about it |
| `result.json` | you, then `finish` | `files` (`platform`, `path` or `slides` or `text`, `cover`, `caption`, `title`), `checks` (`name`, `result`, `says`), `not_checked`, `next` |

A line in `words` or `changes` that starts with "Narration" is the owner's choice of who tells it, and binds: a named voice, nobody, the characters themselves, or their own recording in `files/`, used as it is with the pictures timed to it. A change can name a moment ("At 0:07: the egg should blink"): fix that moment.

A change is a new folder with `parent` and `changes`: change what was asked, keep the rest. `scenes` in a request is followed as written. `redo` lists the scenes to touch. Never write that something is approved or posted; only the owner does that.

`python3 $J check DIR` says whether the files have the right shape. With no folder it checks this skill.

## What it cannot do yet

Say this plainly when it matters, with the nearest thing that works:

- Photographic people and live action. Paid video models do seconds of it; see `tools.md`.
- The finish of a studio with a hundred sculptors. A miniature look with real materials, yes.
- Speaking puppets with subtle faces. Cartoons act better than 3D here.
- Hearing. Programs measure loudness, words and pitch. A person has to listen.

## When the owner says something

A verdict becomes a rule in the file it concerns, the same day, in words somebody else could follow. A look they approve becomes `proven` and gets a page in `looks/`. A prompt they like goes to `templates/`, unless it holds something private; then it stays with the app's kit.
