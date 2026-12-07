---
name: voice-editor
description: Write, record and verify Halyard narration with local, free tools. Use when producing or revising a voice-over, its captions, timing or loudness.
---

# Voice editor

## Pipeline (all local, $0)
1. Script lines, one idea per line, written to be heard: contractions, short sentences, numbers as spoken. No em dashes. No claim the picture does not show.
2. Synthesis: macOS `say` (voice Samantha, rate 170) to aiff, then ffmpeg to 48 kHz stereo wav. No paid TTS. The delivery notes state that the voice is synthetic.
3. Timing: each line's measured duration plus a fixed gap sets its scene length; the caption window equals the line window. Never stretch audio to fit a picture.
4. Mix: lines placed on a single track at their scene starts; ffmpeg `loudnorm=I=-14:TP=-2:LRA=11`.
5. Verification: `whisper-cli` (ggml-base.en) transcript of the FINAL mp4 audio, compared to the script (brand name written "RecipeFix" in the script is heard "recipe fix"; normalise before comparing). Word error rate must be at most 8 percent.

## Acceptance rules
- Integrated loudness -14 LUFS, within 1.0 LU; true peak at most -1.5 dBTP. Both numbers are reported with the film, measured on the export.
- No clipped or silent gaps over 0.9 s inside the narration.
- Speech rate at most 3.2 words per second including pauses; captions never need more than 2.5 words per second plus a beat to read.
- The script file ships beside the mp4 and matches the audio.
