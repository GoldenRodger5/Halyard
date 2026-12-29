# Which tool for which job

Checked December 29, 2026. Prices and models change monthly: open the page again before quoting one, and put today's date on it. Nothing paid is used without a yes.

"Works here" means it ran on four processor cores with no graphics chip. "Ours" means it is already set up by `setup.sh`.

| Job | We use | How good | Free and worth trying | Paid, and what it would add | What nobody gives us |
|---|---|---|---|---|---|
| Script and ideas | The agent, `instructions/script.md`, five readers, `trend-scout` | Good when it starts from a true quarrel; stiff when it starts from a fact | – | – | Knowing whether it is funny. Ask a person |
| Narrator | Kokoro (`voice.py`), Apache licence | Clear and quick, a little even | VoxCPM2, see below | ElevenLabs: Starter $6 a month (30k credits), Creator $22 (121k). More warmth and range. The free plan has no licence to sell with | A voice judged by ear |
| Characters | Chatterbox (`perform.py`), MIT, hidden watermark | The best acting we have; very short lines go wrong | VoxCPM2; ZONOS3-Mini (Apache, runs on a laptop) | ElevenLabs v3 | Two actors who hear each other |
| Pictures drawn by us | Canvas and Blender code | Exact, consistent, ours; slow to design | – | – | – |
| Pictures from words | FLUX.2 klein 4B, tried below | Beautiful materials, slow without a graphics chip | Z-Image Turbo | Nano Banana 3 $0.034 a picture, Seedream 4.5 $0.04, Nano Banana 2 $0.08 | The same character twice without a reference |
| Movement, drawn | Canvas, 12 or 15 poses a second; Remotion for older films | Very good, minutes to draw | HyperFrames: tried, see below | Remotion's own licence: free up to three people, paid from four | – |
| Movement, 3D | Blender 5.3 through Python | Very good for things, wings, cloth, clay, felt; faces are simple | Blender on a machine with a graphics chip: the same film many times faster | A sculptor | Subtle acting |
| Movement from a picture | Nothing until now | | Wan 2.2 5B (Apache). LTX-2.5 (free under $10M revenue, wants 32 GB) | Per second: Wan 3.0 $0.05, H3 Max $0.05, Omni Flash $0.07, Kling 2.6 $0.07, FLUX 3 Max $0.085, Kling 3.0 $0.14, Veo 3.1 Fast $0.15 | Ten seconds in which nothing melts |
| Music | A shelf of 12 public-domain tracks, and recordings of real instruments (`band.py`) | Good for comedy and demos; thin for adventure | ACE-Step 1.5 (MIT, business use stated) | ElevenLabs music, about 900 credits a minute | Music written to the picture by someone who saw it |
| Sounds | Real recordings, all CC0, from the FSD50K set | Best we can do, and it sounds real | MOSS-SoundEffect (Apache, 11 GB); Stable Audio 3 small (free under $1M revenue) | ElevenLabs effects, 200 credits each | – |
| Editing | ffmpeg, `make.py`, `app-page` | Exact | – | – | A cutter's instinct: look at the sheet twice |
| Checks | `check_film.py`, `check_overlaps.py`, `job.py finish`, a fresh agent | Finds faults, cannot judge | – | – | Ears and laughter |
| Cutting something out of a photo | BiRefNet, below | Clean edges on food and objects; loses dark parts on a dark ground | – | – | Hair against a busy background |
| A thing in 3D from one picture | Nothing until now | | TRELLIS.2 (MIT; use the version inside ComfyUI, the original leans on parts closed to business use). Wants a graphics chip | Hosted free plans often forbid business use: read them | A shape an animator can bend |
| Stills | `app-post` | Good; food needs licensed photographs | FLUX.2 klein for textures and backgrounds, labelled as AI | as pictures above | – |

**Not allowed for us** (the licence forbids business use, or says nothing clear): XTTS v2, Fish Speech S2, phonon, Woosh, YuE2, Pixal3D. Sora's service closed in September 2026.

## Tried here, December 29, 2026

**Real things for free.** Poly Haven (bark, ground, light) and ambientCG (scanned leaves) are CC0 and need no account. Rebuilding the dragon with them, and with muscles under its skin (`sculpt.py`), beat every setting we had tried, at 19 s a picture.

One subject for all of them: a child on a leaf-winged dragon. Four processor cores, no graphics chip, other work running beside it.

| Tool | What happened | Verdict |
|---|---|---|
| Blender, our `miniature` look | 13 s at 720 by 1280 in 65 minutes, 8 to 28 s a picture. The camera, light and movement are ours to change | Use it for anything that moves |
| FLUX.2 klein 4B through stable-diffusion.cpp | One 576 by 1024 picture in 25 minutes; about 8 GB of downloads. Bark, leaf, wool and light like a photographed puppet set, better surfaces than our models | Use it for one hero picture, a cover or a target to match. Label it as AI. Not yet in `setup.sh` |
| ACE-Step 1.5 turbo through acestep.cpp | 45 s of music in about 10 minutes, any tempo asked for. Nobody has heard it yet | Promising for adventure and trailers. A person has to listen first |
| Wan 2.2 5B, picture to film | 33 small pictures (384 by 672): 9 minutes to imagine them, then about 50 more to turn them into a film, on a machine without a graphics chip. Stopped there, so nobody has seen its movement | Not on this machine. Try it on the Mac, or not at all |
| VoxCPM2 voices | Runs with PyTorch 2.6, 12 GB of memory, 40 to 60 s a line. A speaker is written in words ("a woman, hurt, trying not to shout"). Three lines against Kokoro: every word right, the angry line moved in pitch by 4.7 semitones against 3.3, but it put a stray word before one line | Worth it for characters nobody else has, with several takes and the word check. Kokoro stays for quick narration |
| Shadow puppets, invented from two words by an agent that had never seen this studio | A 25 s film with three acted voices | The look is now on the shelf (`flat/shadow.js`) |
| BiRefNet, small version, through `rembg` (both MIT) | A plate of food off its plate at 1600 by 1600 in 16 s, with crumbs and leaves kept. Took so much memory that two large pictures in one run were stopped while a film was drawing beside them | Use it: `uvx --python 3.12 "rembg[cpu,cli]" i -m birefnet-general-lite IN.jpg OUT.png`. One picture at a time, never beside a render |
| HyperFrames 0.10 (HeyGen, Apache 2.0) | 26 s of a phone conversation drawn in 30 s here. 452 ready parts: maps, charts that race, handwriting, torn paper, captions, message threads | Use its parts for data, maps, type and phone screens, below |

**HyperFrames, how.** `npx hyperframes init DIR --non-interactive --example blank`, `npx hyperframes catalog --json` to search, `add NAME`, then `render -o OUT.mp4`, with `HYPERFRAMES_NO_TELEMETRY=1` and `HYPERFRAMES_BROWSER_PATH` set to our Chromium. Three rules: a part arrives with HeyGen's own words, logo and made-up numbers ("12,000+ creators", five stars), so replace every one with something true; restyle it, or the post looks like everybody's; do not use its `share`, `publish` or `cloud` commands, which send the film to HeyGen. Its `beats` and `audio` commands, which find beats and hits in a track, are worth trying when cutting to music.

## Worth trying next

- **Keymesh**, a free Blender extension that swaps sculpted shapes picture by picture, which is how clay is really animated. Check that it supports our Blender first ([extensions.blender.org](https://extensions.blender.org/tag/animation/)). Stop Motion Animator, from the same shelf, stops at Blender 5.1.
- **Blender 5.2 and later** can simulate hair and cloth inside Geometry Nodes ([notes](https://osarch.org/2026/07/15/blender-5-2-lts-released/)): fur, scarves and felt that move by themselves.
- **Motion Canvas** and **Manim** (both MIT) for explaining with moving diagrams, when `app-page` is not enough.
- **Textures, skies and scanned things:** [Poly Haven](https://polyhaven.com/license) and [ambientCG](https://docs.ambientcg.com/license/), both CC0, business use allowed, no credit needed.
- **LTX-2.5** now has a desktop app that runs on a Mac with Apple's chip. On paper the most likely way to get moving pictures from a picture for free, if the Mac has enough memory. Articles about the licence of each Wan version contradict one another: open the model's own page before using one.

How each style is made well is not here but in `looks/`.
