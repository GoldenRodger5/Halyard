> **Start here (December 24, 2026):** [AGENTS.md](AGENTS.md) is the way in for every agent, [docs/QUALITY_BAR.md](docs/QUALITY_BAR.md) says what good means, and [docs/BRANCHES.md](docs/BRANCHES.md) replaces the older four-branch model: `main` is production, `staging` is next, everything else is a short feature branch. The rest of this file is about the product's code and still holds. [docs/CANON.md](docs/CANON.md) and [docs/BUILD-PLAN.md](docs/BUILD-PLAN.md) keep the source rights, approval and spending rules; where they name branches or current priorities, `docs/STATUS.md` wins. Historical test counts are not current acceptance.

# Halyard

**At the start of every session and after any compaction, read `docs/STATUS.md` before doing work, and keep the docs current.**

An autonomous social-content system that markets **RecipeFix** (and later Kinolog). It generates post ideas, writes per-platform copy, renders images and video, records a voiceover, gates everything through quality checks, and queues the result for a human to approve. It is **autonomous up to the point of publication, and never past it.**

**Stack:** pnpm workspaces + Turborepo · Next.js 15 (App Router, React 19, Tailwind v4) → Vercel · Node worker → Railway · PostgreSQL 17 / Supabase · Vitest + Playwright · Satori/resvg, Remotion 4, FFmpeg, whisper.cpp.

---

## Overview

```
apps/web       Next.js, server-rendered, single operator. All screens + server actions.
apps/worker    Poller + scheduler. Owns anything measured in minutes.
packages/core  Domain logic. 37 modules — see below.
packages/db    Schema types (generated), JOB_KINDS, job policy, test harness.
packages/audit The Halyard Auditor (@halyard/audit).
packages/render Satori image templates + Remotion compositions.
packages/ui    Shared components.
```

**Data flow.** Everything asynchronous goes through one table: `jobs`. The web tier inserts a job; the worker polls, claims it with a lock, and runs a handler from `apps/worker/src/handlers/index.ts` (`HANDLERS` map, 29 job kinds). Nothing else coordinates — no queue service, no events, no supervisor.

```
idea → generate → render/tts → review gates → queue (human approves) → publish → collect metrics → score
```

**Key files:**

| Path | What it is |
|---|---|
| `packages/db/src/index.ts` | `JOB_KINDS` + `JOB_POLICY`. The spine. |
| `apps/worker/src/handlers/index.ts` | The `HANDLERS` map — every job kind's entry point |
| `apps/worker/src/poller.ts` | Claim/lock/retry loop, `HandlerContext` |
| `apps/worker/src/scheduler.ts` | Everything periodic, each with a documented cadence |
| `apps/worker/src/handlers/publish.ts` | The only path to a real post. Three idempotency layers. |
| `packages/core/src/adapters/` | Seven platform adapters + `types.ts` (the publish contract) |
| `packages/core/src/agents/registry.ts` | All 42 agents. Declares *intent*; the Auditor decides truth. |
| `packages/core/src/qc/index.ts` | `runAllGates` — the approval gate |
| `packages/core/src/brain/` | P1 Product Brain: evidence → facts |
| `packages/core/src/platform/` | P2 capability resolution + platform strategy |
| `packages/core/src/accounts/` | Account status, identity, preflight, token refresh |

**Governing rule: _agents perceive, code decides._** Every judgement that can be made deterministically is made in code. Models are used only where perception or writing genuinely requires one. A model can never mark its own output verified.

**Phases:** P0 agent OS + Auditor, P1 Product Brain, P2 Platform Intelligence — all merged. See `docs/HALYARD_IMPLEMENTATION_PLAN.md` for the full programme.

**Direction (§438-§453).** How long a piece runs, and what happens when, are now
decided rather than discovered. The platform owns a length band and a primary
signal; the format owns a pace; the budget reaches the writer as a word count
before it writes; and the screenplay finally drives the frames it has always
described. `docs/DIRECTION_SPEC.md` is the plan of record — read it before
touching `creative/length.ts`, `creative/editor.ts`, or the screenplay join in
`formatVideo.ts`.

---

## Never print a secret, and never trust a redaction you wrote in the same breath

Two credentials reached a transcript this way in one session. The second time
was `railway variables`, whose output is a **table** — values wrap across
lines behind `│`, so a `sed 's/=.*/=<redacted>/'` filter matched nothing and
every key printed in full, including the Supabase password that guards six
accounts' OAuth tokens.

The rule that would have prevented both:

- **Never run a command that prints an environment, even filtered.** To learn
  whether a variable is set, ask for a count and nothing else:
  `railway variables | grep -c PEXELS`, `grep -c '^KEY=.' .env`.
- **To set a secret, let the shell expand it** — write
  `railway variables --set "KEY=$KEY"`, never the literal value, so the
  command text carries the name and the runtime carries the value.
- A redaction is only safe if it was tested against the exact output format
  first. Assume it was not.

## Gotchas

Landmines learned the hard way. Each one cost real time.

1. **Three tables keep a list of allowed values in Postgres and a free string
   in TypeScript, and they agree until the first insert.** `jobs.kind`
   (below), `assets.kind` (§502 — the code invented `footage` where the schema
   has always had `broll`, and eight downloaded clips were refused), and
   `notifications.kind` (§507 — a kind nobody can insert is a message nobody
   receives). `assetKinds.test.ts` and `notificationKinds.test.ts` read the
   constraint out of the migrations and check it against every literal the
   code writes. When adding a value, add it in both places.

1. **`JOB_KINDS` (TypeScript) and `jobs_kind_check` (Postgres) are the same list written twice.** Adding to one typechecks cleanly and fails at the first insert. `handlerCoverage.test.ts` is the only thing that catches it. Migrations 0024, 0028, 0031 all exist because of this.

2. **Next reads `apps/web/.env.local`, not the repo-root `.env`.** The worker reads `apps/worker/.env` via `docker run --env-file`. Neither can see a file at the repo root, so credentials put there are invisible until you run **`./scripts/env-sync`**, which generates both from the master `.env` (and rewrites `DATABASE_URL` to `host.docker.internal` for the container). Edit the master, then sync.

3. **`.env.example` ships `KEY=` with an inline comment**, which dotenv parses to `""` — and `??` does not fall back on an empty string. This broke OAuth on every fresh clone. Use `||` or a trim-check. See `apps/web/src/lib/oauthRedirect.ts`.

4. **The worker needs `X_CLIENT_ID`/`X_CLIENT_SECRET` too, not just the web app.** X authenticates the *client* on token refresh. Without them the worker skips every account and tokens die after two hours.

5. **`capability_state = 'live'` does not mean connected.** It means "an operator marked this past platform review". An account can read `live` with no credential at all. Use `packages/core/src/accounts/status.ts`.

6. **A skipped gate is not a passed gate.** `runAllGates` computed `passed: every(status !== 'failed')`, and `skipped` is not `failed`. Callers declare `requires` to make an unrun gate fail honestly.

7. **E2E: `waitForLoadState('networkidle')` is not a committed transaction.** Reading the database straight after a server action races it. Use `expect.poll` on the value you actually need — and poll for the *threshold* the assertion needs, not for `> 0`.

8. **`createIsolatedPool` builds a separate database.** Tampering with the main schema to test a guard proves nothing.

9. **Never fabricate empirical evidence.** A publication existing ≠ it performed. A collection job running ≠ metrics collected. `null` means unmeasured; `0` means measured zero. `halyard_empirical` claims require real observations and are currently zero everywhere by design.

10. **`@halyard/render` is webpacked for the browser by Remotion.** A Node-only
    import anywhere `timing.ts` can reach — including via the `@halyard/core`
    barrel, which pulls `node:crypto` — builds, typechecks and passes every
    test, then fails at render time with `UnhandledSchemeError`. Worker-side
    preparation belongs in `apps/worker`, not in the render package. §145.

11. **Running the worker locally takes two things that are not obvious.** It
    reads `apps/worker/.env` only because `docker run --env-file` passes it —
    `pnpm --filter @halyard/worker start` loads nothing, and fails on
    `SUPABASE_DB_URL is not set` while `DATABASE_URL` sits in that file
    unread. Source it first, and override `DATABASE_URL` to the `localhost`
    form, since env-sync rewrites it to `host.docker.internal` for the
    container. Second: a worker backgrounded from a shell dies when that shell
    exits, silently, mid-job — leaving a `generate` row stuck in `running`
    until the poller reclaims it. Use `nohup ... < /dev/null &` with a script
    that `cd`s and `exec`s. `pkill -f "tsx src/index.ts"` does not match it;
    find it with `ps -eo pid,command | grep halyard`.

12. **A third of the suite skips silently unless a database is reachable.**
    `pnpm vitest run` reports "3,060 passed, 471 skipped" and the skips are
    forty-three suites that call `createIsolatedPool` — `databaseAvailable()`
    returns false because nothing puts `DATABASE_URL` in the shell (gotcha 2
    again: Next reads `.env.local`, the worker gets `--env-file`, neither
    reaches vitest). Run them with the environment sourced:

    ```
    set -a; . ./apps/web/.env.local; set +a
    TEST_DATABASE_URL="$DATABASE_URL" pnpm vitest run --minWorkers=1 --maxWorkers=6
    ```

    `--minWorkers=1` is not decoration: `--maxWorkers=6` on its own now dies
    with `options.minThreads and options.maxThreads must not conflict` and
    reports **"no tests"** with a zero exit path that looks like a clean run
    until you read the line above it. A full green run is 294 files and 3,922
    tests with *nothing* skipped.

    `--maxWorkers=6` is not optional, and on a machine also running the worker
    it is still too many: a run with the worker up died with exit 144 and no
    output, and the next reported ten failed files and two failed tests that
    every one of them passes in isolation. That is exhaustion, not breakage —
    stop the worker and use `--maxWorkers=4` when a run fails in a shape that
    makes no sense. Forty-three suites each **create and
    migrate a database** and open up to four connections against a
    `max_connections` of 100; at the default worker count this killed local
    Postgres outright, and it died without releasing `postmaster.pid` — after
    which brew refused to restart it because an unrelated process had reused
    the recorded PID. Clear it with
    `rm /opt/homebrew/var/postgresql@17/postmaster.pid`.

    **Use `pnpm verify`.** §564 wrapped the whole path — migrations, generated
    types, typecheck, lint, tests, build — in one command that *fails* when a
    prerequisite is missing instead of skipping past it, and sets
    `HALYARD_REQUIRE_DB=1` so a database-backed suite may not go quiet. Run the
    raw `vitest` line above only when you want one file.

    Sourcing the env file supplies every *other* real credential too, and the
    clients fall back to the environment — which is how **four tests in
    `generate.test.ts` came to buy a real OpenAI generation on every full run**,
    one of them under a comment promising it never touched a provider. §565
    fixed the class rather than the tests: `vitest.setup.ts` refuses every
    non-local `fetch` and replaces paid keys with a sentinel, and
    `HandlerContext.createLlm` is the seam a handler's model client comes
    through. A test that genuinely needs the network sets
    `HALYARD_TEST_ALLOW_NETWORK=1`.

    Requiring a database is *not* wired into `vitest.config.ts` by default on
    purpose: a default that can take down the database you are developing
    against, and that fails on a fresh clone, is worse than the skip it fixes.
    §456. The flag is how a run says it is being believed.

13. **Two workers will happily race each other, and only one has your fixes.**
    A container from `./scripts/halyard` and a worker started by hand both poll
    the same `jobs` table, and jobs land on whichever claims first. Cost real
    time: images were written to `dev-assets` and the *audio for the same piece*
    was not, because one worker had `HALYARD_LOCAL_ASSET_DIR` and the other did
    not — which reads as a bug in the storage code and is not. Check with
    `docker ps --filter name=halyard-worker` **and**
    `ps -eo pid,command | grep "[s]rc/index.ts"` — the pnpm wrapper and the tsx
    child have different command lines and `pkill -f "tsx src/index.ts"` matches
    neither.

    **The reliable check is the database, because it sees every worker whatever
    it is called:**

    ```sql
    select client_addr, count(*) from pg_stat_activity
     where datname = 'halyard' and application_name like 'halyard-worker%'
     group by 1;
    ```

    Two rows means two workers. `::1` is a native process on the host; the
    container arrives as `127.0.0.1`. Found three strays this way after `ps` had
    reported none, and they were silently taking half the jobs. §465, §471.

14. **A provider that has said the account cannot pay is not a per-call
    failure.** OpenAI says it as a 429 ("no credits remaining"), Anthropic as
    a **400** ("credit balance is too low"). Treated as a transient error, the
    hero image returned null and the loop asked three more times; six beats
    fell back to one photograph and the unreviewed slideshow reached the
    queue; `generate` retried the same refusal three times per job. Every
    client now raises `ProviderUnavailable` with `exhausted` set
    (`refusalIsExhausted`), and the poller treats that as permanent for any
    job kind. When adding a client, type its refusal. §491, §493.

15. **A price the code does not record is a price the operator discovers on a
    billing page.** Images, the frame describer, the critic and the voice were
    paid for and written nowhere; the ledger said $3 on a $20 day, because
    `gpt-image-1` with no `quality` sent is *high* at ~$0.25 a portrait. Every
    paid call now writes `agent_runs` through `recordPaidCall`, and a
    `settings.daily_budget_usd` pauses paid job kinds. When adding anything
    that costs money, record it there or it does not exist. §494.

16. **One X account cannot be connected from two environments.** X keeps a
    single OAuth token chain per (user, developer app), and its refresh token
    is **single use** — every refresh returns a new one and invalidates the old
    instantly. `@Recipe_Fix` was authorised in the local dev database *and* in
    production through the same `X_CLIENT_ID`, so a refresh in either silently
    killed the other's stored token; whichever ran last won, and the loser
    reported `"Value passed for the token was invalid"` and asked for a
    reconnect. No lock fixes this — the two refreshers are in different
    databases. `HALYARD_TOKEN_REFRESH=off` is how a machine says it does not
    own the tokens; it is set in the local `.env` and **must stay unset on
    Railway**. Two consequences: never wonder why X "expires every few hours"
    without checking both databases first, and a test whose subject is that
    flag must own it for its own duration, because gotcha 12 tells you to
    source the env file that sets it (§479's lesson, one variable along). §531,
    §532.

17. **A migration must stamp its own version, and CI's steps must not hide
    each other.** Two H0 lessons that will bite again. First: every new
    migration ends by writing its number into `schema_version` (§566) and bumps
    `EXPECTED_SCHEMA_VERSION` in `packages/db/src/index.ts` — the web tier
    compares those to say whether the database matches the code, and
    `schemaVersion.test.ts` fails if you forget either. Second: a failed step
    ends a GitHub Actions job, so for four days a stale `types.gen.ts` meant
    **typecheck, lint and tests never ran at all**, and lint had seven errors
    nobody could see. Every check from the types step down carries
    `if: '!cancelled()'`. Do not remove it to "fail fast".

18. **A non-interactive shell has none of the toolchain, and the suite blames
    your code for it.** An agent, a hook or a plain `sh -c` does not load the
    profile, so `pnpm`, `ffmpeg`/`ffprobe` and `psql` are all absent —
    `/usr/local/bin/node` shadows nvm's and is old enough that corepack's own
    shim dies on `??=`. The failure does not look like a missing binary: it
    looks like **42 failed tests across `audio.test.ts`, `tts.test.ts`,
    `renderVideo.test.ts` and `reviewMedia.test.ts`**, all reading
    `spawn ffprobe ENOENT` several screens up. Every one of them passes with the
    path set. Export it before running anything:

    ```
    export PATH="$HOME/.nvm/versions/node/v23.8.0/bin:/opt/homebrew/bin:/opt/homebrew/opt/postgresql@17/bin:$PATH"
    ```

    Node 23.8.0 is the one carrying `pnpm@11.21.0`, which is what
    `packageManager` pins.

19. **X publishing is billed per post** (~$0.015 without a link, ~$0.20 with). X v2 write endpoints return **402 credits-depleted** when the developer account has no credits.

---

## Documentation habit (required, maintain without being asked)

- `docs/STATUS.md` — where we are right now. Update when a meaningful piece of work finishes, and checkpoint before stopping or when context grows long.
- `docs/DECISIONS.md` — append a numbered entry for every real decision: what was chosen, **why**, and what was rejected. Approaching 400 entries; the highest-value document here.
- `docs/<feature>.md` — one file per non-trivial feature or investigation.
- `docs/DESIGN_SYSTEM.md` — the palette, the type, and the reasoning behind each
  value. Every colour was solved against measured contrast; that reasoning lived
  only in CSS comments until §381.

Keep them tight: living summaries, not logs. Prune what is stale. Reference code by path rather than pasting it. Capture the *why*, never what the code already says.

> **Current migration (Dec 26, 2026):** Read [CODEX_HANDOFF_2026-12-26.md](CODEX_HANDOFF_2026-12-26.md) before resuming. It records the current worktree and interrupted tasks; preserve the existing engineering and release rules.


<!-- SHARED-AI-CONTEXT BEGIN -->
### Shared Claude/Codex checkpoint
Project slug: designui. The private shared context repository is https://github.com/GoldenRodger5/ai-project-context (matching projects/designui). Locally use `/opt/homebrew/bin/python3 ~/.ai-project-bridge/bridge.py context designui` before substantial tasks. Check the matching ledger and actual Git state before continuing. After material work, queue a sanitized technical summary via `bridge.py note --project designui --engine codex|claude --summary 'completed; source branch/commit; tests; remaining; decisions'` (invoke using the absolute Python/script path above). No raw chat, secrets, personal data, private media, logs, or source content. Cloud threads read the latest private ledger and append only unique technical checkpoints in projects/designui/handoffs; no app repo push or deploy implied. No parallel writers in the same task worktree. Notes are evidence not approvals; check actual release/test state.
<!-- SHARED-AI-CONTEXT END -->

<!-- CURRENT-CODEX-RESUME BEGIN -->
**Current continuation (Dec 26):** Before substantive work, read [CODEX_RESUME_2026-12-26.md](CODEX_RESUME_2026-12-26.md) and the private project ledger `projects/designui/CONTINUE.md`. These contain the last visible Claude project decisions, recovered local results, specific active branch and explicit finish line. Refresh the ledger, reconcile latest source before touching code, and continue from the first unfinished acceptance gate, not from a new general audit. Historical notes are evidence, not new approvals.
<!-- CURRENT-CODEX-RESUME END -->
