# Pip Learns to Cook: 3D episode lane

Status: proposed December 22, 2026. Nothing here is built. Building starts when the owner accepts the look of the test shot. The wider plan is in [MARKETING_TEAM_PLAN_20261222.md](MARKETING_TEAM_PLAN_20261222.md).

## Goal

A repeating animated show for RecipeFix, 35 to 45 seconds an episode, made from reusable parts. Pip is the egg from `packages/marketing/video/characters/EggCharacter.tsx`: same headband, same nerve, now in 3D.

Each episode opens with one house rule ("In this kitchen, eggs aren't allowed near the stove"). Someone breaks it, a real cooking lesson explains why it mattered, and the last line loops to the first.

## Why Blender, driven by a plan file

| Option | Verdict |
|---|---|
| Keep the 2D SVG Pip | Rejected for the show. The shape is flat, and each episode needs its own drawn staging |
| Roblox Studio | Rejected. Manual work, and the look belongs to Roblox |
| AI video generators | Rejected for a series. Characters and props drift between shots, and every take costs money |
| Three.js inside Remotion | Fallback. It shares our renderer, but soft light and shadows need much more work |
| Blender, headless, from Python | Chosen. Free, repeatable, and lit properly by default |

The evaluation in `packages/marketing/experiments/video-tooling/EVALUATION.md` kept Blender for rare hero shots, because realistic phones and glass are hand work. A stylised egg is a different case: it is simple shapes, and one set serves every episode.

## The lane

```
script -> voice -> word timings -> scene plan -> Blender frames -> Remotion (captions, titles, sound) -> existing QA, review and approval
```

It lives in its own folder, `packages/marketing/scene3d/`, so it does not collide with PRs 147 and 165. It produces a silent clip that Remotion treats like any other footage. No new scheduler, queue, database or publisher.

### Scene plan

One JSON file per episode, checked before any render:

- `set`: which set, and the time of day.
- `shots[]`: spoken line id, lens (`wide`, `two`, `close`, `insert`), subject, camera move.
- `shots[].actors[]`: character, mark on the set, facing, and actions tied to a word index.
- `props[]`: prop, mark, state (flame on or off, pan empty or full).

The checker refuses unknown actions, a character off the counter, two characters on one mark, and any shot longer than its line plus one second.

### Reusable parts

| Part | First version |
|---|---|
| Characters | Pip, three carton eggs, later Whisk and Salt. Each has eyes, brows, mouth shapes, two arms, two legs |
| Set | One counter: stove, window, carton, sink, shelf, with named marks |
| Acting | hop, flinch, duck, look, point, sneak, celebrate, freeze, sag. Each has anticipation and settle |
| Mouth | Six shapes from Rhubarb, or an open/closed fallback from loudness |
| Camera | Four lenses with a slow drift. Cut on the word |

### Determinism

Pose is a function of the frame number, never of the previous frame, so frames can render in any order and on several machines. Seeds are fixed. The plan file and script version are recorded beside the output, as other films already do.

## Quality bar

- With the sound off, a viewer can tell what Pip wants and what goes wrong.
- No shot is only text.
- One physical joke per episode.
- Every cooking claim has a source in the existing fact format before the script is approved.
- An episode is accepted by a person at full speed with sound. Automatic checks do not count as acceptance.

## Cost and speed

Blender 5.3.1 installs from PyPI as `bpy`. Measured on a four-core cloud machine without a graphics chip: about 13 seconds a frame at 720x1280, 16 samples with denoising. A 40-second episode at 24 frames a second is 960 frames, so about 3.5 hours there. The owner's M4 Mac has not been measured.

Ways to cut that, in order: render on the Mac's graphics chip, animate held poses on twos, use Eevee.

## Milestones

1. Pip, the set, four actions, one 8-second scene with voice. Owner judges acting.
2. Episode 1 complete.
3. Episode 2 using only existing parts plus one new action. This proves the show repeats.
4. Episodes 3 to 6 in one batch.
