# Halyard, for Codex, Claude Code and any other agent

Halyard is Isaac's marketing team: it learns an app from its real screens and features, then makes films, demos, cartoons, carousels and posts for it. Films made here by one agent should be as good as films made here by another. The skills, checks and examples exist so that they are.

**Making or changing any post, video, animation, demo or carousel?** Use the `social-media` skill first. It takes one plain sentence, any app, any platform and any style, and sends you to the right workshop. The skills are in `.claude/skills/`; `.agents/skills` points at the same folder, so there is one copy. Edit it there.

Your first ten minutes:

1. Read [docs/QUALITY_BAR.md](docs/QUALITY_BAR.md): what Isaac approved, what he sent back, and what "done" means.
2. Get on the right branch: start from `staging`, never from an old one. [docs/BRANCHES.md](docs/BRANCHES.md).
3. Set the machine up once: `pnpm install`, then `packages/marketing/scene3d/setup.sh` (add `--acting` for characters that act). It proves itself with one line and one frame.
4. Remake something approved before you make something new. The Onion takes about a minute with its recorded voices: `animated-series` has the command. If yours does not match, fix the machine first.

Codex may show you only the names of the skills, so here is what they are for. Open the file before you start.

| Job | Skill |
|---|---|
| What is trending, or "how do we go viral" | `trend-scout` |
| **Any post, in any style, from a plain sentence**; brainstorming; a new look; saving a prompt | `social-media` |
| How a film is drawn, recorded, scored, checked and finished | `video-studio` |
| **Pip's Adventures**: the next episode, a fix, what happened before | `pips-adventures` |
| Any other characters, a new world, a new style | `animated-series` |
| Carousel, comic, picture post, or words for X and Threads | `post-studio` |
| Demo or trailer for an app; learning an app | `app-brand` |
| What to post, where, when; reading results | `app-strategist` |
| Narration, delivery, music under a voice | `voice-editor` |
| Rights for a picture, sound or font | `asset-research` |
| Posting (off until the owner says so) | `campaign-publisher` |
| Running Halyard itself on this machine | `halyard-dev` |

**Changing the product's code?** Read [CLAUDE.md](CLAUDE.md) in full before touching anything. Its rules and gotchas apply to every agent, whatever its name says, and it lists the documents to read next.

## Before anyone sees it

- Run every check the skill names. Fix each FAIL. Never loosen a limit to pass.
- Look at the pictures at full size, and play it with the sound off once.
- Give the finished packet to a separate run that has not seen the script. What it could not say back is a fault in the film.
- Say what was not checked. "Nobody has listened to this" is a useful sentence.
- When Isaac says something about a film, put it in the skill it concerns the same day, as a rule someone else could follow.
- Before you stop, update the top of [docs/STATUS.md](docs/STATUS.md). The next agent has only the repository.

## Always

- This repository is public. App kits, unreleased features, scripts for private apps, account ids and keys stay out of it.
- Never print an environment or a secret, even filtered.
- Nothing is posted, published, merged to `main` or paid for without the owner's yes. Merging to `main` deploys the live web app.
- `docs/AGENTS.md` is about Halyard's own runtime agents. It is not instructions for you.
- Where a skill says "a new agent", start a separate run that has not seen your work, such as `codex exec`.

> **Current migration (Dec 26, 2026):** Read [CODEX_HANDOFF_2026-12-26.md](CODEX_HANDOFF_2026-12-26.md) before resuming. It records the current worktree and interrupted tasks; preserve the existing engineering and release rules.


<!-- SHARED-AI-CONTEXT BEGIN -->
### Shared Claude/Codex checkpoint
Project slug: designui. The private shared context repository is https://github.com/GoldenRodger5/ai-project-context (matching projects/designui). Locally use `/opt/homebrew/bin/python3 ~/.ai-project-bridge/bridge.py context designui` before substantial tasks. Check the matching ledger and actual Git state before continuing. After material work, queue a sanitized technical summary via `bridge.py note --project designui --engine codex|claude --summary 'completed; source branch/commit; tests; remaining; decisions'` (invoke using the absolute Python/script path above). No raw chat, secrets, personal data, private media, logs, or source content. Cloud threads read the latest private ledger and append only unique technical checkpoints in projects/designui/handoffs; no app repo push or deploy implied. No parallel writers in the same task worktree. Notes are evidence not approvals; check actual release/test state.
<!-- SHARED-AI-CONTEXT END -->

<!-- CURRENT-CODEX-RESUME BEGIN -->
**Current continuation (Dec 26):** Before substantive work, read [CODEX_RESUME_2026-12-26.md](CODEX_RESUME_2026-12-26.md) and the private project ledger `projects/designui/CONTINUE.md`. These contain the last visible Claude project decisions, recovered local results, specific active branch and explicit finish line. Refresh the ledger, reconcile latest source before touching code, and continue from the first unfinished acceptance gate, not from a new general audit. Historical notes are evidence, not new approvals.
<!-- CURRENT-CODEX-RESUME END -->
