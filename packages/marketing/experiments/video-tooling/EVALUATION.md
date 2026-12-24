# Programmatic video tools for Halyard: evaluation (2026-11-24)

Scope: which tools earn a place in `packages/marketing` for premium RecipeFix product films
made from REAL app footage, judged by test renders on this Mac (Apple M4 Pro, 14 cores, 24 GB,
macOS 27). Renders sit in `out/` (gitignored); the scripts that made them are committed here.

**Every timing was taken on a loaded machine.** Other projects' Playwright, vitest, Xcode and
simulator jobs held the load average at 145–340 for most of the session (after a reboot it was
about 40). Read the timings as relative, not as this Mac's best.

## Verdict

| Tool | Verdict | Why, in one line |
|---|---|---|
| **Remotion** 4.0.507 + `@remotion/transitions`, `paths`, `motion-blur`, `media-utils`, `rough-notation` | **Keep as the core.** | Already wired to studio QA; footage, type, easing, transitions and the red pen all work in one React tree; deterministic; agents write it well. |
| **Matter.js** 0.20 inside Remotion | **Adopt, narrowly.** | Deterministic when stepped from frame 0 with a fixed timestep (tested). For short playful beats only. |
| **Manim CE** 0.19.1 | **Optional, outside the studio.** | Good for a genuine diagram or maths explainer; glyph-morph transforms and Pango type look "maths channel", not editorial. |
| **Revideo** 0.11 (Motion Canvas fork) | **Do not adopt.** | Works headless and renders fast, but duplicates Remotion with a smaller ecosystem and needed two install fixes. |
| **Motion Canvas** 3.17 | **Do not adopt.** | Rendering is driven from its editor; no supported headless CLI. Revideo exists to fix that, and was tested instead. |
| **Blender** 5.2.2 (already installed) | **Only for a rare hero device shot.** | Real 3D and light, but a premium device model, glass and lighting are hand work; Cycles is ~15 s a frame. |

**December 23, 2026: three.js 0.188 (MIT) adopted** for phone shots, as `mk app-phone` (decision 640). It fills the gap in the
Blender row: soft light, focus and true screen colours, about 2 s a frame (1080x1920, 8 samples) on four cloud cores without a graphics chip. The
other names on the list the owner sent (GSAP, Motion, Anime.js, Theatre.js, PixiJS, React Three Fiber, Lottie, Rive) were
checked and left out: see the same decision.

## Remotion

- **What:** React components rendered frame by frame in headless Chrome, then encoded with ffmpeg.
- **Licence (checked 2026-11-24, remotion.dev/docs/license/pricing):** the Free License covers
  "individuals and companies of up to 3 people", with all features and unlimited commercial use.
  A Company License is "required if you do not qualify for the Free License": Creators $25 per
  seat per month; Automators $0.01 per render (minimum $100 a month); Enterprise from $500 a
  month. **Owner action:** confirm RecipeFix/Halyard headcount stays at 3 or fewer; above that,
  automated rendering (this pipeline) is the Automators tier.
- **Rendering model:** headless, deterministic given the same props (frames may render out of
  order in parallel tabs, so nothing may hold state across frames).
- **Easing and transitions:** `interpolate` with `Easing.bezier`, `spring`, and
  `@remotion/transitions` (fade, slide, wipe, iris, flip, clock-wipe and more, with linear or
  spring timing). Our presets: `video/premium/motion.ts`.
- **Text:** real browser typography (Instrument Serif, Inter, italic from `@fontsource`),
  measured layout, OCR-checkable.
- **Footage:** `OffthreadVideo` with `trimBefore`; frame-exact on a constant-frame-rate proxy.
  The simulator capture is variable frame rate, so `film.ts` makes a 30 fps CFR proxy once.
- **Device frames:** drawn in CSS (`Stage.tsx`), crisp at any zoom; not a photo of Apple hardware.
- **Agent fit:** best of the set. Official skill `remotion-best-practices` (remotion-dev/skills,
  vendored at a3f4098) covers markup, transitions, motion blur, text highlights, captions,
  rendering and licensing. It targets 4.0.547; this repo pins 4.0.507 (4.0.547 was published the
  day of this test), so the project skill `halyard-film` tells agents to check APIs against
  `node_modules`. Community skills found (davila7/claude-code-templates, digitalsamba
  claude-code-video-toolkit, wshuyi/remotion-video, affaan-m/everything-claude-code) mostly
  restate or defer to the official one; none was vendored.
- **Install:** already in the package; the add-ons added 5 packages at exactly 4.0.507.
  First render in a fresh worktree downloads Chrome Headless Shell (93.5 MB).
- **Test:** `remotion/render-test.ts` → `out/remotion-blocks-886x1920.mp4`, 4.1 s, 123 frames:
  the real capture with the eased camera, two hand-drawn pen circles and a serif caption,
  through `studio.renderVideo` (silent stereo master). 216 s wall clock, **including** the
  Chrome download and a cold webpack bundle. Warm figure: see the film render below.

## Matter.js in Remotion

- **What:** a 2D rigid-body engine (MIT). `video/premium/Physics.tsx`.
- **Determinism:** each frame rebuilds the world from the same inputs and steps it from frame 0
  at a fixed 1/60 s (two substeps per frame), seeding Matter's PRNG and its body-id counter
  (solver pair order follows ids). Snapshots are memoised per tab. `film.test.ts` asserts two
  fresh worlds give byte-identical trajectories and that bodies come to rest in the tray.
- **Fit:** good for one playful beat (ingredient lines dropping into a list, the two struck
  lines arriving struck). It is decoration around real lines from a real result, never a
  stand-in for app UI. Not used in the App Store cut (Apple wants in-app content).
- **Test:** `IngredientSettle` (the real result's lines, the two replaced ones struck) at
  1080×1920 and 1920×1080, 4 s each: `out/matter-settle-*.mp4`, 264 s and 215 s wall clock
  while the full film rendered beside them (load ~310). A second independent render put every
  chip in the same place (difference image is flat; PSNR 44.7 dB, i.e. encoder noise only); the
  unit test proves the trajectories byte-identical. Physics costs nothing measurable next to
  the browser screenshot of each frame.

## Manim Community Edition

- **What:** Python maths animation (MIT), Cairo/Pango renderer, deterministic.
- **Install:** `uv venv && uv pip install manim==0.19.1`, 26 s, **252 MB** venv; cairo, pango and
  pkgconf were already in Homebrew. (`~/.cache/uv` points at a missing T9 folder; set
  `UV_CACHE_DIR`.)
- **Test:** `manim/scaling.py` → `out/manim-scaling-1080x1920.mp4`, 4.0 s at 30 fps, **20 s** to
  render. "4 → 6 servings", ½ cup flour struck in the pen, × 1.5, ¾ cup gluten-free blend.
- **Quality:** vector-crisp; easing via rate functions. But `ReplacementTransform` scrambles
  glyphs mid-move (the signature Manim look), portrait layout needs manual unit maths, and the
  Instrument Serif hyphen renders with a gap through Pango. No footage compositing to speak of.
- **Use:** only for an explainer that really is a diagram (how a nutrition estimate is built
  from ingredient lines). The same "4 → 6" beat is easier and more on-brand with the Remotion
  blocks.

## Revideo (and Motion Canvas)

- **What:** Revideo is an MIT fork of Motion Canvas with a headless renderer
  (`@revideo/renderer`, puppeteer + Vite). Generator-based timelines (`yield* all(...)`) are
  pleasant to write. Motion Canvas (MIT, 20k stars, last release 3.17.2 in Feb 2025) renders
  from its editor; there is no supported headless CLI, which is why Revideo was tested instead.
- **Install:** 6 packages at 0.11.0 → **315 MB** `node_modules`, 1.5 min. Needed two fixes:
  `@revideo/ui` is an undeclared requirement of the Vite plugin, and puppeteer's default launch
  dropped its DevTools socket until `headless: 'shell'` and `--no-sandbox` were passed.
- **Test:** `revideo/` → `out/revideo-fit-886x1920.mp4`, same beat as the Remotion test, 4.03 s,
  **41 s** with one worker (canvas rendering is cheaper per frame than DOM screenshots).
- **Why not:** it would be a second renderer beside one already integrated with QA, voice,
  loudness and records; no equivalent of `@remotion/transitions` or rough-notation; smaller
  community (4.2k stars), and the maintainers now centre a hosted product (Midrender).

## Blender

- **What:** full 3D (GPL; output is yours). Already installed: Homebrew cask 5.2.2,
  **907 MB** in /Applications. No new install was needed.
- **Scriptability:** `blender -b -P phone_hero.py -- <footage> <out> <EEVEE|CYCLES> <frames> <w> <h>`,
  deterministic (fixed seed and samples, no simulation).
- **Test:** a generic bevelled phone whose screen plays the real capture as an emissive movie
  texture, a paper sweep, an eased camera arc. 1920×1080: **Eevee ~0.8 s a frame** (60 frames
  rendered before the reboot: `out/blender-eevee-1920x1080-partial.mp4`); **Cycles on Metal
  ~13–15 s a frame** at 64 samples with denoise (`out/blender-cycles/`). A 6 s Cycles hero ≈ 45 min.
- **Quality:** the screen stays true only with the Standard view transform (AgX washed the UI
  out), and Standard then blew the paper to white: the lighting needs art direction. Square
  screen corners, no glass, plastic rim: a premium device takes a modelled phone and a lighting
  pass, i.e. hours of hand work per look. Worth it only for one hero shot per launch; product
  films get the same "phone on paper" read from the CSS device in Remotion at a fraction of the cost.
