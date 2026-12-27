# Creative tool audit — Halyard and Product UI Director
Date: December 26, 2026. All nine supplied references inspected (X posts directly; article and repository metadata checked). GitHub API canonical repository URLs/metadata confirmed for 34 distinct repos; selected README checks. SPDX is an initial screening aid, not complete license clearance. No third-party code downloaded/imported or installed. The following comparison uses the current Halyard/DesignUI code and repo manifests; estimates in social posts and demos are not verified benchmarks.

## Requested references and practical lessons
- [Opus 5.6 guidance](https://claude.dev/blog/getting-the-most-out-of-opus-5-6/): specify outcome, constraints and measurable evaluation, give actual visual references and let the agent solve. Not evidence a nicer video comes out one-shot.
- [Claude Code practices](https://claude.dev/blog/rethinking-claude-code-best-practices/): small durable instructions, deterministic verification and tight feedback, not sprawling prompts or default agent swarms.
- [Abdrazak motion-library post](https://x.com/abdraza33602160/status/2135136900558299576): reusable motion technique library indexed by timing/easing/parameters; claimed 637 techniques is a lead, not a verified download or reuse license. Build original small motion primitives first.
- [Seeco motion studio](https://x.com/seeconvm/status/2135858026498428935): [motion-studio demo](https://senyo-labs.xyz/motion-studio). Preview actual output, critique the frames, edit with clear aesthetic rules. Don't assume the demo implementation is licensable.
- [Carrera's creative repos](https://x.com/0xcarrera/status/2135873182556971112): candidate compositor, storyboard, Blender/world and original UI style tools; see registry.
- [Semichenko Blender workflow](https://x.com/semichenkko/status/2125607927939551327): reference proportions/orthographic views, structured parts, modular scene scripts, fixed camera renders, inspect geometry/contact/weights before animation. Compare MCP and headless; don't open remote code execution ports. Use Halyard's existing headless Blender path.
- [Wluha motion playbook](https://x.com/cryptowluha/status/2135663129220493540) and [game stack](https://x.com/cryptowluha/status/2135348319060631932): reusable timeline, styles and parameterized controls, cheap draft first, sharp final; test only relevant building blocks. Cost/performance claims are anecdotal.
- [Voxyz iterative workflow](https://x.com/voxyz_ai/status/2136507271966564771): same brief, render/inspect/repair, use a fresh critique and adjacent frames, time-box iteration, record remaining flaws.

## Current starting point
Halyard packages/marketing already uses Remotion and its motion/transition/path packages, React, Matter.js, Three.js, Sharp, headless Blender and HTML seek-time scenes. Existing styles include bold original cartoon, glossy 3D, paper, ink, clay, felt and quick cartoon. Its real-app capture path should remain the basis of app demos. Product UI Director (MobileUIDesign) already has reference-stack, visual DNA, motion and visual QA skills, screenshot-based evidence, a CLI and reduced motion expectations. One shared approach; not another full UI director.

### Adoption order
**Now:** original motion primitives, shot intent, evidence hashes, before/after critique, parameterized style presets and storyboard. Existing Halyard tools, one private pilot.
**Next isolated bake-offs:** EffectCraft and HyperFrames vs current Remotion for a 6-second title/transition; Shader Skills for stylized effects; Papercraft for folded props; Mesh2Motion for rig retarget test only; Excalidraw boards; Anatomy/Inkworks for engineering explainers; world-taste for original environments. No downloads until cost/storage/license gates and no new paid credits. Keep one winner per need, not every package.
**Product UI Director:** measure reference typography/spacing/color/shape/elevation/motion; extract principles, original synthesis, compare actual rendered before/after, critique push/kill/preserve, include reduced-motion and behavior evidence. Existing director remains authority. Never make an indistinguishable proprietary UI copy.
**Game-specific:** Phaser / Three.js only when needed, particles or physics under isolated benchmark; no new engines for shipped iOS games unless required. Treat existing native apps separately from marketing.

## Repository-to-use map

| Repo | License metadata | Decision | Concrete use / caveat |
|---|---|---|---|
| [Comfy-Org/ComfyUI](https://github.com/Comfy-Org/ComfyUI) | GPL-3.0 | lab | Separate local image/video asset experiment only; Mac M4 Pro/24GB, storage guard; model/checkpoint/license per asset; no new downloads. |
| [remotion-dev/remotion](https://github.com/remotion-dev/remotion) | NOASSERTION | existing | Already in Halyard marketing; reusable React timelines, transitions, app demos; verify current commercial license. |
| [storytold/effectcraft](https://github.com/storytold/effectcraft) | Apache-2.0 | trial | Isolated compositor bake-off for title, masks, shadows, effects; export only; young tool. |
| [wheresryan22/anatomy](https://github.com/wheresryan22/anatomy) | MIT | adopt-method | Use measured part hierarchy and exploded view for kitchen explanations and feature trailers; never reuse another example's art. |
| [mrdoob/three.js](https://github.com/mrdoob/three.js) | MIT | existing | Already Halyard Three.js; use actual 3D scenery and consistent camera/depth. |
| [excalidraw/excalidraw](https://github.com/excalidraw/excalidraw) | MIT | reference | Storyboard planning and annotation; no extra rendering engine needed. |
| [zanwei/design-dna](https://github.com/zanwei/design-dna) | MIT | adopt-method | DesignUI machine-readable reference observations, token dimensions, visual effects; original synthesis not UI cloning. |
| [StarKnightt/world-taste](https://github.com/StarKnightt/world-taste) | MIT | adopt-method | World style profiles, fixed cameras, reference-matched lighting and measured scene checks. |
| [Moh4696/inkworks-skill](https://github.com/Moh4696/inkworks-skill) | MIT | trial | Diagram/3D explanatory UI for Live Weigh and RecipeFix; single phase/driver timeline. |
| [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | MIT | adopt-method | DesignUI reference-first variants and browser inspection; no competing design director. |
| [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) | Apache-2.0 | trial | Apache code HTML-to-video competitor for Remotion, short app demo same source A/B, local only. |
| [feitangyuan/onetake](https://github.com/feitangyuan/onetake) | NOASSERTION | hold-license | Continuity oracle and match cuts as ideas; custom license not cleared; no code/assets imported. |
| [xikhar/papercraft](https://github.com/xikhar/papercraft) | MIT | trial | Distinct cut-paper style B-roll and playful explainers; original art; fold geometry and lighting. |
| [heydamir/unslop](https://github.com/heydamir/unslop) | CC-BY-4.0 | adopt-method | Reference critique/anti-generic passes; CC BY attribution if adapted, no wholesale skill installation. |
| [gokayfem/shader-skills](https://github.com/gokayfem/shader-skills) | MIT | trial | Procedural shader library, steam, light, water; check modules and asset licenses; don't import gallery art. |
| [Donchitos/Claude-Code-Game-Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) | MIT | adopt-method | Studio-role contract and handoff checks, not 49 concurrent agents. |
| [htdt/godogen](https://github.com/htdt/godogen) | MIT | defer | Game engine for future actual games; avoid new dependency for Pip. |
| [majidmanzarpour/threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills) | MIT | reference | Borrow playtest contracts, camera and interaction QA; use existing Three.js. |
| [phaserjs/phaser](https://github.com/phaserjs/phaser) | MIT | defer | Use for original interactive game projects only if engine fit; not needed for video. |
| [mapeditor/tiled](https://github.com/mapeditor/tiled) | NOASSERTION | defer | Tile-map authoring for actual games; license separately confirmed before distribution. |
| [dgreenheck/ez-tree](https://github.com/dgreenheck/ez-tree) | MIT | trial | Original procedural outdoor vegetation for worlds, irrelevant to indoor Pip. |
| [dimforge/rapier](https://github.com/dimforge/rapier) | Apache-2.0 | trial | Collision/physics for props and games if current Matter.js is insufficient; test contact first. |
| [jrouwe/JoltPhysics](https://github.com/jrouwe/JoltPhysics) | MIT | defer | Native-heavy physics redundancy; only if measured performance need. |
| [Alchemist0823/three.quarks](https://github.com/Alchemist0823/three.quarks) | MIT | trial | Particle/steam/fire for Three.js B-roll; cache/budget and accessibility QA. |
| [Mesh2Motion/mesh2motion-app](https://github.com/Mesh2Motion/mesh2motion-app) | NOASSERTION | trial | CC0 motion and MIT app according README; retarget only as isolated proof; food silhouettes custom. |
| [pixiv/three-vrm](https://github.com/pixiv/three-vrm) | MIT | defer | Humanoid VRM avatars unnecessary for food cast; asset-specific license. |
| [Mugen87/yuka](https://github.com/Mugen87/yuka) | MIT | defer | Game NPC behavior only if product needs it, not deterministic animation. |
| [Orama-Interactive/Pixelorama](https://github.com/Orama-Interactive/Pixelorama) | MIT | trial | Original pixel art alternate game/trailer look, not a Pip recast. |
| [ACE-Music/ACE-Step-1.5](https://github.com/ACE-Music/ACE-Step-1.5) | MIT | defer | Music model not selected; Sound plugin default for original music; no new model downloads. |
| [Tonejs/Tone.js](https://github.com/Tonejs/Tone.js) | MIT | defer | Web audio interaction for original app SFX; no song generation or soundtrack substitution. |
| [colyseus/colyseus](https://github.com/colyseus/colyseus) | MIT | defer | Multiplayer infrastructure only on actual game requirement, not creative stack. |
| [tauri-apps/tauri](https://github.com/tauri-apps/tauri) | Apache-2.0 | defer | Desktop packaging only if user needs desktop app. |
| [ionic-team/capacitor](https://github.com/ionic-team/capacitor) | MIT | defer | Mobile wrapper unnecessary for existing native Swift apps unless explicit platform need. |
| [itchio/butler](https://github.com/itchio/butler) | MIT | defer | itch.io distribution only for authorized game release; no deploy. |
