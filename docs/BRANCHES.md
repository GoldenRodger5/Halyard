# Branches

| Branch | What it is | How work gets in |
|---|---|---|
| `main` | Production. **Merging here deploys the live web app** | A pull request from `staging`, after `pnpm verify`, with Isaac's yes |
| `staging` | The next release, everything joined and tested together. Always fit to release | A pull request from a feature branch |
| `feature/<topic>` | One piece of work | Start from `staging`. Delete it after it merges |

- Agents that must use their own branch name (Claude's threads use `claude/...`, Codex often uses `codex/...`) can. Treat it as a feature branch: start from `staging`, merge into `staging`, delete.
- The worker on Railway is pinned to one commit. A merge to `main` does not move it.
- Work that needs a production database change stays on its own branch until that change is approved.
- One branch for one piece of work, not one for each film. Finished films, recordings and app kits do not go in Git: this repository is public.
- Before deleting a branch that was not merged, keep it as a tag: `git tag archive/2026-12-24/<branch> <commit>`, then push the tag. Get it back with `git switch -c <name> archive/2026-12-24/<branch>`.
- Never rewrite `main` or `staging`.
