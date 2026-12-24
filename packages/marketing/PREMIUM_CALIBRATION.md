# Premium animation calibration (2026-12-08)

One original story beat, three treatments, one shared choreography. Calibration only; nothing here is a publication candidate.

**The beat (9.6 s, 1080x1920, 30 fps):** Pip is about to pour a whole measuring cup into a bowl, glances at the recipe card, sees "1/2",
freezes, the cup tips anyway, he lunges and catches most of it, and looks at the camera.

| Proof | Renderer | Command |
|---|---|---|
| A. Refined 2D/2.5D | Remotion composition `PipPour` (existing Pip SVG rig, perspective camera, parallax, smear, on-twos lunge) | `tsx src/pourProofs.ts a <outDir>` |
| B. Dimensional 3D | Blender 5.2 + EEVEE, driven by a baked JSON of the choreography | `tsx src/pourBeatBake.ts bake.json`, then `blender -b -P tools/blender/pourScene.py -- --bake bake.json --out frames --font InstrumentSerif-Regular.ttf`, then `tsx src/pourProofs.ts b-encode <outDir> --framesDir frames` |
| C. Editorial breakdown | Remotion composition `PipPourEditorial` (kinetic type, flat physics diagram, gauge, eyes in a porthole) | `tsx src/pourProofs.ts c <outDir>` |

Run through `/tmp/heavy-recipefix.lock` and `nice -n 10`; keep `TMPDIR` and outputs off the internal disk.

## Reusable primitives (`video/choreo/`, pure math, no renderer import)

- `posePath.ts`: named easings, `track` (keys with eases and holds), `anticipatedMove` (wind-up, strike, overshoot, settle), `springStep`, `blendPose`, `onSteps` (drawings held on twos).
- `squash.ts`: area-preserving `squashStretch`, `stretchAlongVelocity`, `impactSquash`.
- `cameraRig.ts`: `project`, `orbitCamera`, `parallaxShift`, `blurRadiusPx` (thin lens), `focusPull`.
- `contactShadow.ts`: a shadow that widens, softens and fades with height; `castOffset`.
- `smear.ts`: `smearGhosts`, `isSmearFrame`.
- `pour.ts`: liquid in a tilted cylinder (`volumeBelow`, `levelForFill`, `capacityFraction`, `spillStep`, `liquidCrossSection`) and the ballistic `streamPoints`.
- `kineticType.ts`: `typeReveal` (per-glyph spring entrance), `slamScale`.
- `pourBeat.ts`: the beat itself as per-frame channels (Pip's body, face, gaze, hands, cup, liquid, flow, camera). Three renderers read it, so they cannot disagree about timing.

Foley gained `pour`, `splash`, `slosh`, `gasp`, `squeak`, `glug`, `room` (`src/foley.ts`); `src/pourBeatSound.ts` keys them to the beat and normalises the mix to -14 LUFS.

## Known limits

- Blender motion blur is off: the scene is driven by a frame-change handler, which gives EEVEE no valid motion vectors. Fast moves are carried by the animation (and in A by smear ghosts), not by blur.
- B has no armature; arms are rubber-hose tubes, the face is eyeballs, brows and a mouth curve. It is a toy-scale rig, not a production rig.
- The liquid is a height-field in the cup and a tube stream; there is no fluid simulation. Droplets are ballistic spheres.
