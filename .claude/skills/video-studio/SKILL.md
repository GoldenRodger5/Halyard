---
name: video-studio
description: The film workshop behind social-media - how to draw, record, score, check and finish a video by each method, and how to fix how one looks, sounds or lands. For a new post from a plain request, start with social-media.
---

# Video studio

**A new post starts in `../social-media/SKILL.md`**, which holds the brief, the platforms, the shelf of looks and the rules for words. This is how films are made and checked once the idea is chosen. Where the two disagree, `social-media/instructions/` wins.

**December 27 — product-led short demos:** read `docs/PRODUCT_LED_VERTICAL_QA.md` for the controlling Pantry/Wordcrag edit and review contract. Generic ingredient slideshows without visible product action and result do not fulfill a product demo. Reuse existing brand-lead clips and authorized narration first; keep real-UI proof, readable native layouts, complete listening and exact approvals distinct. The brand lead owns production and publishing; shared studio direction creates no duplicate render or slot. This supplements, rather than resets, current campaigns and does not alter canonical Pip direction.

**Pip-specific override, December 27:** read `../pips-adventures/SKILL.md` and current `series.json` before the historical pivot notes. The original bold 2D cast is the selected production direction; Isaac approved the current three voice/motion proofs. Continue those performances into full review cuts with natural adult conflict and banter, established relationships and one verified food fix demonstrated through action. Do not reset the look, recast or impose joke quotas. Review actual queued movies to avoid reusing their premises/payoffs or treating a teaser as a full canon resolution. New full cuts and publication retain separate exact approval gates. Product UI Director art direction is not the animation engine.

Pip studio tooling and exact-export review: [studio contract](../pips-adventures/studio/studio_contract.md) and [creative tool audit](../pips-adventures/studio/creative_tool_audit.md). Preserve the selected cast, existing engines and source-bound review evidence.

One way in for every kind of video. It decides which method to use, says what "done" means, and holds the checks. The method itself is in the skill it sends you to.

First time on a machine: `packages/marketing/scene3d/setup.sh`. It installs Blender's Python, the voices and the listener, then proves them with one line and one frame. Add `--acting` for characters that act (another 3 GB). For the TypeScript commands: `pnpm install`. Run the Python scripts from `packages/marketing/scene3d` with `.venv/bin/python`.

## 1. Pick the method

| The video | Method | Read |
|---|---|---|
| Characters with a problem: an episode, a mascot, a joke, a history | An animation. Pick the look first: next section | `animated-series` for the story and acting |
| Shows a web app working | Record the real app, cut it with captions, voice and sound: `mk app-record`, `mk app-demo` | `app-brand` |
| The hero demo, where the app stands for a real object (a page, a map, a shelf) | 3D shots of the object cut with the recorded app: `mk app-film`. Set `band` in the film script so it does not share another app's music | `app-brand` |
| The app itself is the star: a hero shot, a trailer beat, the first two seconds | Its real screens on a 3D phone, lit and focused like a photograph: `mk app-phone` | below |
| The viewer plays along: a riddle, a wall of words, a ladder | `mk app-play` | `app-brand` |
| Mostly a camera through one picture, a phone screen, paper, fire, type | A page that draws itself for any second: `mk app-page` | below |
| Carousel, comic, single picture, or a post that is only words | `mk app-post` | `post-studio` |
| What to post, where and when | `mk app-strategy` | `app-strategist` |

### Pick the look

Seven looks with finished films behind them, truly different, not four finishes on the same models. Do not reach for glossy 3D because it was last. The whole shelf, with a stop-motion miniature look, is in `../social-media/catalog.json`, and a style that is on no shelf is made with `../social-media/instructions/new-look.md`.

| Look | Feels like | Good for | Cost | Start from |
|---|---|---|---|---|
| **Bold cartoon** | big faces, thick outline, flat strong colour | comedy and character drama. Current selected Pip direction; use the approved performance method and natural dialogue | under two minutes for a whole 68 s film | `flat/pip/onion.js`, `animated-series` |
| **Glossy 3D** | a studio film | objects that must look real. Prior glossy treatment was rejected as old; new dimensional style must be tested, not assumed better | hours a minute of film | `scene3d/`, `new_show.py` |
| **Cut paper** | a picture book, stop motion | warm or sad jokes, history, how a thing works, night scenes | about half a minute to draw 8 s | `flat/broken_letters_paper.js` |
| **1930s ink** | an old cartoon, black, cream and one red | quick jokes, villains, songs, anything with a beat | about half a minute to draw 8 s | `flat/broken_letters_ink.js` |
| **Handmade clay** | thumbprints on a kitchen table | squashing, food, silly fights, softness | about 25 minutes to draw 8 s | `scene3d/broken_letters_clay.py` |
| **Fuzzy felt** | wool, thread and bead eyes in a tiny kitchen | food, cosy or sweet characters doing something slightly wrong | about 25 minutes to draw 8 s | `scene3d/butter_felt.py` |
| **Quick cartoon** | fat wobbly line, flat colour, a long stare | relatable jokes, two people arguing, anything needed today | under a minute to draw 11 s | `flat/fridge_doodle.js` |

What the numbers say (December 2026, articles and indexes, TikTok itself could not be opened): simple 2D and felt have some of the biggest animation followings; the most viewed videos of the year are mostly comedy and story, about 36 seconds at the median; glossy AI talking fruit is flooded and its typical video gets almost nothing. So the joke comes first, and nothing may look like that fruit.

**A cartoon or felt film from an idea, in two commands** (from `packages/marketing/flat`, with `P=../scene3d/.venv/bin/python`):

```
$P new_film.py NAME --look doodle --voices cook=am_michael:1.10,page=af_bella:0.92 --music "vibraphone waltz, a needle scratch"
$P make.py NAME OUT --stills 0.5,2,4      voices, timing, a sheet of pictures. Look, fix the drawing, again
$P make.py NAME OUT                       the film, every check, and the packet
```

The first writes the lines, card, band and a drawing that already runs; you replace the words, the characters and the joke. The second does only what changed. `--look felt` starts from the wool toolbox in `scene3d/felt.py`, `doodle` from `person()` and `face()` in `flat/doodle.js`. Samples to copy the craft from, never the characters: `butter_felt`, `fridge_doodle`, `life_story`. The same drawing can also be a comic: `post-studio`.

`packages/marketing/flat/README.md` has the files and the commands. When the owner has not chosen, draw the same four seconds in two looks and let him pick. A new look needs its own way of moving: paper swaps mouths and never bends, ink bounces on the beat and its line is redrawn, clay squashes and is dented again for every pose, felt sags and its fibres go with it, the quick cartoon barely moves and stares. They are posed twelve times a second, the cartoon fifteen. If the characters would work unchanged in another look, it is a finish, not a look.

`halyard-film`, `creative-director` and `motion-editor` belong to the older RecipeFix product films (`mk film`). Their truth rules still hold; their voice and look have been replaced by the methods above.

**App kits are private.** This repository is public. The owner's kits, scripts, voices and finished films are in `~/.halyard-models/studio/` on his Mac (`STUDIO.md` there is the index), or `/mnt/project-files/` in a Claude project. Read the app's kit before having an idea. If neither exists, make a kit with `app-brand`.

### A page that draws itself

The fastest method: minutes, not hours. One HTML file with a full-page 1080x1920 canvas, `window.seek(t)` that draws second `t` and remembers nothing, `window.END`, and `window.ready` if it loads pictures. Look first with `mk app-page film.html --out DIR --stills 0,2.5,6`, then add `--sound mix.wav` for the film. Take every start time from the recorded voice, never from a guess. When an app only runs on a phone, redraw its screens from real captures and say so on the end card.

### A phone in a photo studio

`mk app-phone shot.json --out DIR --stills 0.5,2,4 --samples 4` to look at the moves, then again without `--stills` for the film (12 samples). The phone, the lamp and the lens are made already, in `packages/marketing/live3d/`. The shot file says only what is this app's: which real screens or which stretch of an `app-record`, which color of the kit stands behind it, how it moves, what it says. `PhoneShot` in `src/appkit/phone.ts` lists every field.

```
{ "kit": "kit.json", "seconds": 5, "ground": "velvet",
  "phones": [{ "body": "#8d7a63", "shows": [{ "at": 0, "screen": "screens/home.jpg" }, { "at": 3, "recording": "walk", "from": "opens" }],
               "moves": { "turn": [[0, -62], [1.3, -24, "out"], [5, -14]] } }],
  "camera": { "far": [[0, 17.5], [5, 16]], "above": 5, "y": 4.5, "lens": 50 },
  "words": [{ "at": 0.5, "to": 3, "text": "TWO LINES\nAT MOST", "y": 250 }] }
```

- The app's colors come out exactly as they are. A test holds that.
- Cut on a key with `"cut"`: wide, then close (`far` 8 to 10, `blur` 0.16), then wide. One slow move a shot. A phone spinning on a flat gradient is what every mock-up tool makes.
- The words have to be true of the screen behind them at that second.
- In the cloud there is no graphics chip: about 2 seconds a frame on four cores, so a 7 second shot takes about 6 minutes. Use it for shots, not for a whole minute.
- It is a phone and nobody's in particular. Do not add a maker's logo.
- For the object an app stands for, or anything with skin or cloth, `mk app-film` in Blender still looks better.

## 2. Before building anything

Write these down. If one is weak, the film will be too.

1. **One sentence** a viewer would use to tell a friend about it.
2. **The first two seconds**: what is seen and said, and why a thumb stops.
3. **What a stranger must be able to say back** afterwards, two to four things. In an episode this is `UNDERSTAND`.
4. **What it assumes.** Every word, object or joke that needs an earlier video, an app or a kitchen. Set each one up on screen, or cut it. "I need a cloud" means nothing until we have seen what the cloud is for.
5. **The facts**, each with its source opened, in a facts file. Nothing goes in from memory.
6. **What is working now.** `python packages/marketing/trends.py --for SHOW` prints it. No report, or one older than ten days: use `trend-scout` first. Take the shape of a trend, never its joke or its song.
7. **What similar videos do**, from looking at three. That is the floor, and what they all share is what to avoid.

## 3. Its own voice and its own sound

Every show and every app has a card in `packages/marketing/scene3d/shows/`: its voices and its music. No two share a voice at the same pitch, or music. A new one starts with:

```
.venv/bin/python new_show.py NAME --voices anna=af_nova:1.08,ben=am_eric:1.0 --music "vibraphone and a stopped clock"
```

That writes the card, a world, a cast and a first episode that already draws. Replace the look at once: the outline of the character first, then the set. `broken_letters_world.py` and `broken_letters_01.py` were made this way.

**Characters are acted, narrators are read.** Characters use `perform.py` (`.venv-acting/bin/python perform.py EPISODE VOICE`): each line has `who`, `say`, `heat`, `wpm` and `db`, and `docs/PIP_VOICES.md` has the table of settings. A new character also needs a line in `voices/cast.json` and a sample from `voices/make_refs.py`. Narrators and app films use `voice.py`.

**Music is played, not synthesised.** `scene3d/band.py` plays recordings of real instruments (harmonica, tenor sax, upright piano, bass recorder, ocarina, pipe organ, drums, slapstick, flexatone), all public domain. The first films all used a few plucked and chimed sounds made in code, and the owner heard one soundtrack everywhere. Give each show a band nobody else has, and let it stay quiet until an important word has been heard. More instruments are in the same library: add the pattern to `setup.sh` and a line to `INSTRUMENTS`.

**Or finished music.** The owner asked for better background music than ours. `scene3d/tracks.py` has a shelf of finished tracks whose licence was read on the artist's own page: all CC0, so adverts and app films are fine with no credit.

```
.venv/bin/python tracks.py                                    what is there, with tempo and feel
.venv/bin/python tracks.py bed sunglasses VOICE.wav bed.wav   cut to the voice, in on a strong beat, 15 dB under it
```

In a `NAME.score.py` it is `s.song('sunglasses')`. Put `"track": "sunglasses"` on the show card: `check_film.py` fails a track that is not on the shelf, or that another show already uses. A finished track suits a trailer, a demo or a montage. Jokes and characters still do better with a band that can stop dead. The tags on the shelf come from a classifier: listen, or ask the owner to.

Adding a track: open its own page, read the licence there, put the page, date and file hash in `music/shelf.json`.

Taken: `gameshow-brazz` and `sunglasses`, both by RecipeFix films, and Komiku's `sexy-time` by Pip's The Onion (it lives in `scene3d/real/`, with its licence in `sources.json`). Add a line here when a film takes one, because `check_film.py` sees only the shows on your own branch.

**Real objects in 3D.** When something ordinary looks fake (a banana did), use a scan of a real one. Objaverse on Hugging Face (`allenai/objaverse`) has many. Read the licence of each: leave non-commercial ones, and credit CC BY ones in the post's caption.

| Source | Adverts and app films | Catch |
|---|---|---|
| Free Music Archive, tracks marked CC0 | yes, no credit | every track differs. NC and ND are out. A few CC0 tracks still draw automatic claims on YouTube |
| Mixkit, free licence | its site says social marketing and online ads, no credit | not for TV, radio or games |
| Pixabay Music | yes, no credit | some are registered with YouTube Content ID, so a claim is possible. Skip the ones with a shield icon and keep the download page |
| Incompetech | yes, with a credit line in the description | CC BY 4.0 |
| Uppbeat free, Bensound free | no | credit, few tracks, ads need a paid plan |
| TikTok's sound library | only the Commercial Music Library, added inside TikTok | a business account may not use the general library, and do not reuse its tracks elsewhere |

**No plucked strings.** The owner is tired of them: no pizzicato, guitar, ukulele, harp, strumstick or harpsichord, recorded or made in code. Use wind, brass, keys, bells, drums, or silence. `check_film.py` fails a show whose card or script has them. Only when he asks for strings by name does the card get `"strings_ok": "what he said, and when"`.

`check_sound.py SHOW music.wav` listens to the music itself and fails it when it is the same band as another show, whatever the card says. Add `--keep` once the owner likes a film, so the next show is compared with it.

Choose the voice for the app's feeling, not because it worked last time. For a narrator, write the delivery into the lines as the `voice-editor` skill says. Give a shout more decibels than an aside: `db` in an acted line, `LOUD` in the episode otherwise.

**What the owner hears as flat:** every line at one speed, one loudness, the same pause after each, nobody interrupting. Fast is the normal speed. Slow is a special effect, three held lines a film at most. Aim for 150 to 180 words a minute over the whole film, silences counted, with the next line starting within 0.1 s unless the pause is the joke. `kit.Cut` paces a 3D film without redrawing it.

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
- They measure flatness, pace, gaps, shared voices, shared music, missing sources, loudness and frozen pictures. They cannot tell whether anything is funny.

### The fresh reviewer

Whoever made the film already knows what it means, so cannot tell whether it is clear. Hand the packet, and nothing else, to someone who has not seen the script:

- Claude Code: a new agent, told only "Read QUESTIONS.md in <folder> and answer it".
- Codex: `codex exec -C DIR/packet --skip-git-repo-check -s read-only -i sheet-1.jpg,sheet-2.jpg "Read QUESTIONS.md and heard.txt and answer the questions."`

Every round of fixing works the same way: put the frame next to the picture it should live up to, name the one weakest thing, fix only that, look again. A thing is not better because work went into it: if the frame did not change, neither did the verdict. Say what was skipped or made simpler.

Then hold the answers against the `must-understand.txt` written beside the packet. Anything the reviewer could not say back is a fault in the film, not in the reviewer. Fix the biggest three and run it again. Stop when a round finds nothing worth fixing, or after three.

## 6. Handing it over

Say what it is, what the checks said, what was fixed because of them, and that nobody has heard it yet. Attach the film. Nothing is posted without the owner's yes.

When the owner says something about a film, write it into the skill it concerns the same day, as a rule somebody else could follow, and add a check if it can be measured.
