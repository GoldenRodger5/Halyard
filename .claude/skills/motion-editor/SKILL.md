---
name: motion-editor
description: Build and review Remotion motion for Halyard films (1080x1920, 30 fps). Use when composing scenes, pans, zooms, draw-ons, captions and transitions, or when motion looks decorative.
---

# Motion editor

Remotion is the renderer; ffmpeg assembles and normalises. See `remotion-best-practices` for API; check every API against the pinned Remotion 4.0.507 typings.

## Rules
- Motion explains. Every move answers "where do I look?" (zoom to the changed line, draw a pen mark under it, strike the old amount, reveal the answer). No decoration, no looping wobble.
- Easing is settle or ease-out; no bounce. Entrances 8 to 14 frames, exits shorter.
- One idea per shot; a shot is 1.5 to 7 s. Cuts land on a narration word boundary, not mid-word.
- Never animate `transform` on a page-level wrapper (it breaks `position: fixed` children; the Cook Mode black-screen bug). Animate inner layers.
- Captions: burned in, on a solid plate, light text on near-black, weight 600 or heavier, at least 54 px, entire plate inside the safe box (x 120 to 900, y 270 to 1250 at 1080x1920). Contrast is computed by the QA gate (4.5:1); fix the caption, never loosen the gate.
- A caption appears with its spoken words and leaves when they end; it is never on screen longer than the audio needs plus 0.4 s.
- Product UI is shown from real captures only, scaled by pan/zoom; no re-typed UI text.
- Reduce visible work: pre-crop images with sharp instead of decoding video in the render; one render at a time under `nice -n 10`.

## Acceptance
- Frame size and fps exact; h264 yuv420p; stereo AAC.
- No black run and no freeze over 2.0 s (`continuityChecks`).
- Every intended caption passes OCR read-back, safe box, minimum word height and contrast.
