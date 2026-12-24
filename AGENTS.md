# Halyard, for Codex and any other agent

**Making or changing a video, animation, demo, carousel or post plan?** Use the `video-studio` skill first. It picks the method and holds the checks. The skills are in `.claude/skills/`; `.agents/skills` points at the same folder, so there is one copy. Edit it there.

Codex may show you only the names of the skills, so here is what they are for. Open the file before you start.

| Job | Skill |
|---|---|
| What is trending, or "how do we go viral" | `trend-scout` |
| Any video, or "make this one look or sound better" | `video-studio`, then the one it names |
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

Always:

- This repository is public. App kits, unreleased features, scripts for private apps, account ids and keys stay out of it.
- Never print an environment or a secret, even filtered.
- Nothing is posted, published, merged to `main` or paid for without the owner's yes. Merging to `main` deploys the live web app.
- `docs/AGENTS.md` is about Halyard's own runtime agents. It is not instructions for you.
- Where a skill says "a new agent", start a separate run that has not seen your work, such as `codex exec`.
