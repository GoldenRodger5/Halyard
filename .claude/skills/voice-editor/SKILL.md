---
name: voice-editor
description: Write, record and verify Halyard narration with local, free tools. Use when producing or revising a voice-over, its captions, timing or loudness.
---

# Voice editor

**December 27 — natural product narration:** Isaac rejected Pantry's flat ingredient-list delivery. A demo voice must connect the visible dilemma, actual result and useful check, rather than merely enumerate ingredients. Audition a result line and a real question, vary phrase length and emphasis, and keep room for the viewer to read the result. Use existing authorized local voices/models without downloads or spending; no automatic recasting, speed/pitch tricks or shared voice across brands. A new take is provisional until heard. ASR, loudness and decoded sound do not establish naturalness; owner approval of one proof does not approve every later line or full mix.

## Pipeline (all local, $0)
1. Script lines, one idea per line, written to be heard: contractions, short sentences, numbers as spoken. No em dashes. No claim the picture does not show.
2. Synthesis: `packages/marketing/scene3d/voice.py` (Kokoro, Apache 2.0, commercial use allowed). `scene3d/setup.sh` installs it and its voices. No paid TTS without the owner's yes. The macOS `say` voice in older films is retired. The delivery notes state that the voice is synthetic.
3. Timing: each line's measured duration plus a fixed gap sets its scene length; the caption window equals the line window. Never stretch audio to fit a picture.
4. Mix: lines placed on a single track at their scene starts; ffmpeg `loudnorm=I=-14:TP=-2:LRA=11`.
5. Verification: `check_film.py --ears` (or `whisper-cli`, ggml-base.en) transcript of the FINAL mp4 audio, compared to the script (brand name written "RecipeFix" in the script is heard "recipe fix"; normalise before comparing). Word error rate must be at most 8 percent.

## Direct it

Read flat, a script sounds like a list. The owner heard that at once and called it monotone. `packages/marketing/scene3d/voice.py` takes directions inside the text (its docstring lists them): `*lean on this*`, `_throw this away_`, `[0.6]` silence, `{pitch -2, pace 0.9, range 1.3, end up}`.

- One word matters in each phrase. Lean on that one and no other.
- Put silence before anything the viewer has to do, guess or laugh at: 0.3 s for a comma, 0.6 s before a turn, 0.9 s or more to think.
- A dry line after a bright one goes lower and slower, not louder.
- `end up` is for a real question or a tease. Used on every line it becomes a tic.
- Two lines in a row should not have the same shape. If they do, cut words from one.
- A word alone on a line comes out mumbled. Give it neighbours: "The lie is, [0.9] *posh*."
- Run with `--listen` and fix every word the recogniser gets wrong. It finds mumbling, not dullness. A person has to hear the take, so say so when nobody has.

## Which voice

Each show and app has its own, on its card in `scene3d/shows/`. `new_show.py` and `check_film.py` refuse one that is taken. Kokoro's names say what they are: `a` American, `b` British, then `f` or `m`. Pitch 0.88 makes a speaker bigger, 1.13 smaller. Try three on the hardest line in the script, not on the first.

## Measure it

`check_voice.py VOICE lines.json` prints each line's speed, melody and loudness. Takes the owner called monotone swung 8 to 9 semitones in a line, directed ones 10.6 to 13. The mixer levels every line, so loud and quiet come from `LOUD` in the episode: +4 dB or more for a shout, -4 or less for an aside.

## Music under a voice

- A riddle: a held chord and a soft tick. A beat hurries people who are trying to think (`music: "quiet"`).
- A game or a race: a pulse that climbs (`music: "full"`).
- Any film: the music stops under the punchline (`hush: true` on that beat).

## Acceptance rules
- Integrated loudness -14 LUFS, within 1.0 LU; true peak at most -1.5 dBTP. Both numbers are reported with the film, measured on the export.
- No clipped words, and no silent gap over 0.9 s that the script did not ask for.
- Speech rate at most 3.2 words per second including pauses; captions never need more than 2.5 words per second plus a beat to read.
- The script file ships beside the mp4 and matches the audio.
