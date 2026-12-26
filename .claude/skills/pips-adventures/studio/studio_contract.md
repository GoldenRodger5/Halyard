# Pip Studio v2 — executable production ledger

**Owner reset (December 26, 2026; supersedes all prior pivots):** Isaac rejected the R14 cuts and prefers the actual originally posted Pip's Adventures films, voices and acting. Restore the episode-specific original 2D bold-cartoon workflow in `packages/marketing/flat/pip/` (Onion and Breakfast are approved benchmarks, not the experimental generic scene), original cast designs, expressive body poses and comic camera/shot staging. Restore `scene3d/perform.py` with original fictional Chatterbox 0.1.7 references and pinned model as documented in `docs/PIP_VOICES.md`; Qwen, new recasts, generic rig redesign and dimensional tests are R&D only. A new take needs listening/word/identity QA; no routing blocked speech through another provider. Change writing, not the show's identity: more adult relationship, coworker, family and money conflicts, with organic banter, pauses, character goals and one verified cooking fix visually integral to the plot. Preserve original season continuity and running jokes. Let the story earn the duration; original episodes run approximately 55–92 seconds, not a mandatory short-form cap. The two-per-day goal is a production target, never permission to release incomplete films. Preserve the verified original queue; only add/replace exact owner-approved exports in separate release action. See [original-style-reset.md](original-style-reset.md).

**Current decision (2026-12-26):** keep the original bold cartoon and its established cast, with story-first adult drama and one useful, verifiable food fix. Version A Avocado is Isaac's preferred comparison, not a permanent cast lock. The separate local Qwen audition benchmark completed 172/172 technical outputs across 43 character voices; this is not listening approval. Read revision11_voice_qc.md and revision12_social_edit.md before making a new cut. Never route blocked speech through another engine; do not use creator voices as references.

This extends the existing mini-studio instead of replacing the canon, renderer, publishing skill, check_episode.py or metrics. Drafts and all source/reference/audio/media must live in Isaac's **private** media workspace, outside this public repository. No model download, credit spend, queue edits or publication automatically.

## Run the studio
From this directory, with Python 3.10+ and Node 20+:
```sh
python3 -m unittest test_studio.py
node --test motion_primitives.test.mjs
python3 studio.py init /path/to/private/workspace episode-slug "Episode title"
python3 studio.py validate /path/to/private/workspace/episode-slug/manifest.json
python3 studio.py status /path/to/private/workspace/episode-slug/manifest.json
python3 studio.py board /path/to/private/workspace/episode-slug/manifest.json --out /path/to/private/board.html
python3 studio.py review /path/to/private/workspace/episode-slug/manifest.json
python3 studio.py artifact /path/to/private/workspace/episode-slug evidence.md
```
Fill premise, builder, share reason, canonical cast ids, 4–10 beats (want and change), source-backed food fix, contiguous shots and script. Validate checks structure; status emits explicit holds; review exits 1 while any hold remains. Each gate records result, reviewer, revision, draft_sha256 from status, evidence path/hash. For audio/export/independent/owner additionally record export_sha256. Casting/audio requires human_listened true. Owner requires Isaac by name and explicit recorded decision on the exact file. Approved voice locks require Isaac's actual audition decision, reference hash, exact model/settings and human listening. Changing even a story field invalidates old hashes. New revisions invalidate prior gates. No cryptographic identity/authentication: these are local assertions backed by actual human evidence, not a security boundary, and never authorize publication. Never invent a gate result. Keep the same approved voice reference/settings across a role.

## Small studio, repeatable
1. Writers room: 10 original premise cards, pitch three, write one. Give the two actors competing wants, specific adult stakes, first-frame conflict, escalation, a silent reaction, and a payoff that changes the situation. Avoid generic insults, forced lessons, repeated jokes, or speed as a substitute for timing.
2. Fact check: one sourced actionable fix, scoped accurately and demonstrated visually. Keep RecipeFix lightly associated rather than replacing the joke with a commercial.
3. Table read: draft a conversation with specific speech rhythms, separate actors, beats/pauses. Independent story critique before render. Cast identity test at three emotions; owner listens rather than accepting waveform metrics.
4. Board: 6–10 shots with camera/licensing, body and prop action, silent listener, continuity. Inspect first frame and story silent. Plan audio from measured line durations, not estimated transcript length.
5. Motion lab: use established 2D rig, contact/anticipation/settle and deliberate silhouette poses. `motion_primitives.mjs` gives deterministic seek-safe curves for prototypes; integrate into approved renderer on a controlled shot, not a new engine. Make a 4–8 second rough motion proof and visually compare to existing approved work.
6. Edit: review cheap draft at native aspect ratio; render at production resolution only when motion confirmed. Review dense adjacent frames and actual sound, actor identity, readable captions, safe zones, factual visual. A fresh reviewer states what to push, kill and preserve. Set one bounded repair pass with explicit blockers; no endless loops or blind auto-approval.
7. Show Isaac exactly one episode. All gates including independent review and owner approval must be recorded on that export. Separate explicit approval for any Blotato changes, no automatic schedule mutation.
8. Observe at 24/72 hours: equal-age mean watch seconds/ratio, completion, shares, follows and relevant RecipeFix actions. Compare to own baseline; avoid claiming viral guarantees or buying views.

## Creative tools
Read [creative_tool_audit.md](creative_tool_audit.md) and [tool_registry.json](tool_registry.json). Use existing tools first. New engines run only in isolated labs with pinned versions, provenance, storage and license checks. Do not install a swarm of external skills. Separate reusable motion principles from copied or unlicensed footage, art, voices, code and UI. For cross-product UI review use the existing Product UI Director core, not a competing director.

## Two videos per day

Use batch_slate.py to validate staggered private proposals, then independently review each exact export and request owner release approval. Scripts are not rendered masters; the studio gate is unchanged. Tool lab installs are isolated and version-pinned, reference code is not enabled just by inspecting it.
