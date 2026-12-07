---
name: media-review
description: Produce the evidence a reviewer needs to critique a Halyard film from frames and data, without scoring it yourself. Use at the end of every film build and before any hand-off.
---

# Media review

The builder never scores the film. The builder ships evidence; someone else judges.

## Deliverables per film, in `/Volumes/T9/Halyard-media/<run>/<film>/`
- the mp4 (1080x1920, 30 fps, h264, stereo AAC)
- `contact.png`: one frame about every 2 s, each tile stamped with its timestamp
- six full-resolution key frames (PNG): the hook frame, two product frames, the reveal or key change, a caption frame, the end card
- the narration script, the local ASR transcript of the final audio, and the ffmpeg loudness numbers (integrated LUFS, true peak)
- `qa.json`: every gate check with pass/fail and detail

## Gates (all must pass or be reported as failing, never hidden)
- delivery: size, fps, codec, audio stream, duration window
- continuity: no black run, no freeze over 2.0 s
- caption read-back: OCR, safe box, minimum word height, contrast 4.5:1
- audio: loudness numbers, ASR word error rate
- truth: copy scanned against the knowledge pack's forbidden claims; humanTextProblems (no em dashes, no AI-tell phrases)
- rights: asset list complete, no photo from a third party on any frame (a human looks at the key frames for this)

## Report format
Paths; what is real capture and what is illustration; missing captures; anything not verified. No adjectives about quality.
