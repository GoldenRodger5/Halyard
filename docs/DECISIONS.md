# Decisions

Where the build departs from the specs, and why. Each entry names the doc it
diverges from, so a reader can tell a deliberate choice from a mistake.

---

## 1. Token encryption is application-level AES-256-GCM, not pgsodium

**v1 §7 says** "encrypt with pgsodium at rest."
**Build pack §5 lists** a `TOKEN_ENCRYPTION_KEY` env var, which implies
application-level sealing. The two documents disagree; we followed the build pack.

Three reasons:

1. pgsodium and Supabase Vault are deprecated for new Supabase projects. A
   pgsodium design would be built on a retiring primitive.
2. Sealing in the application means the ciphertext is opaque to PostgREST, so a
   mis-scoped RLS policy leaks bytes rather than credentials.
3. It keeps migrations portable to plain Postgres, which is what CI runs — and
   CI running the real migrations is worth more than matching one sentence.

`packages/core/src/crypto/tokenCrypto.ts`. Layout is `version ‖ iv ‖ tag ‖
ciphertext`; the version byte exists so a key rotation can be staged rather than
flag-dayed. Migration `0010_rls.sql` additionally revokes the ciphertext columns
from the PostgREST roles, so both layers have to fail before a token escapes.

---

## 2. Novelty uses stored float arrays and TypeScript cosine distance, not pgvector

**v2 G.3 says** "check novelty against the last 60 days by embedding distance."

`ideas.embedding` is `jsonb` and the comparison happens in
`packages/core/src/generation/ideaEngine.ts`. The working set is a few hundred
rows; an index would be slower than the scan. It also keeps the schema
applicable to a vanilla Postgres, which is what the integration tests use.

Revisit if the idea corpus reaches tens of thousands of rows. It will not soon.

---

## 3. The web tier queries Postgres directly, not through PostgREST

Halyard's web tier is entirely server-rendered and single-operator. Every page is
a server component; the browser never holds a database credential and there is no
client-side query surface. Going through PostgREST would add a hop and a second
authorisation model for no gain.

RLS is still enabled and forced on all thirty tables, because the anon key is the
credential most likely to leak, and PostgREST is what it would reach.
`packages/db/src/__tests__/schema.test.ts` asserts that a role outside
`admin_users` reads every table as empty.

---

## 4. `HALYARD_DEV_UNAUTHENTICATED` exists

Not in any spec. Without it, the app cannot be run, reviewed, or screenshotted
without provisioning a Supabase project. It is refused when
`NODE_ENV === 'production'`, and the dashboard renders a standing warning banner
whenever it is active.

---

## 5. TikTok direct publish is behind a second explicit flag

**v2 A.4 recommends** planning for audit rejection and using inbox upload.

`TikTokAdapter.publish()` uses inbox upload unless *three* conditions hold:
`contentPostingAuditPassed`, `allowDirectPublish`, and `capabilityState === 'live'`.
Even with the audit passed, `verifyCapabilities()` still reports `draft_only` and
explains why: the API cannot attach trending audio, and sound is a large share of
TikTok distribution (v2 E.4). Assisted, not automated — deliberately.

---

## 6. Two slop-filter rules extend beyond v2 F.1

- **`structure.sentence_too_long`** — v2 F.1 specifies an *average* sentence
  ceiling. A single 40-word sentence behind a three-word hook never moves the
  mean, so a per-sentence ceiling was added. Reported as its own rule so the two
  failures read differently in the queue.
- **`structure.rule_of_three`** — the doc lists rule-of-three lists as banned.
  One tricolon is ordinary human writing; two in one short post is a tic. One is
  a warning, two or more is an error.

Hashtag ceilings for Threads and YouTube are not in the doc either. They are
marked `inferred: true` in `HASHTAG_LIMITS` so the source of every number is
unambiguous.

---

## 7. `docs/recipefix_overview.md` is missing

The kickoff prompt lists four documents to read; only three are in the repo. The
product brief is therefore **not** baked into any prompt as a literal. Instead:

- `products.brief_markdown` holds it, pasted through `/products/recipefix`
- `brief_summary` is derived from it and rides in every generation prompt
- the first-run wizard blocks on that step, so generation cannot run against an
  empty brief and quietly produce generic copy

This is arguably better than the original design, but it was forced rather than
chosen. If the overview document exists elsewhere, paste it in.

---

## 8. Automated conversation discovery on X was not built

**v2 A.2 recommends** dropping it: reading is $0.005 per third-party post, which
puts reply-hunting at $30 to $75 a month before writing anything.

`XAdapter.collectMetrics()` reads only its own posts, at $0.001. `listComments()`
searches by `conversation_id` on posts Halyard published — that is answering
replies to your own content, not hunting for conversations. There is no watch-term
search anywhere.

---

## 9. Idea generation runs through the worker, not the web tier

Both the daily cron and the calibration batch enqueue a `generate` job rather
than calling a model inline. Vercel route handlers cap well below a generation
run that retries through three QC failures across four platforms.

---

## 10. Rendered assets go to a public Storage bucket

Meta cURLs media at publish time, and signed URLs with a short expiry fail
(v2 A.3). `assertPublicUrl()` in the Instagram adapter refuses anything that
looks signed, rather than letting the container hang in `IN_PROGRESS` until the
poll times out. The bucket holds rendered output only.

---

# Round 2 (milestones 21 to 32)

## 11. RLS is applied by a function, not a list

Migration 0010 enumerated thirty tables by hand. The first round-2 migration
added three more and they shipped unprotected until a test caught it. 0011
replaces the list with `apply_admin_rls()`, which finds any public table without
RLS and applies the standard policy. Every later migration ends with one line:

```sql
select public.apply_admin_rls();
```

A hand-maintained list of tables to protect is a list that will be wrong.

## 12. Migrations never depend on seed data

0012 seeded `format_cadence` for `recipefix` and broke CI, which applies
migrations to an empty database. Seeds inside migrations are now guarded on the
row existing. The rule: a migration must apply to an empty database, and seed
data belongs in `seed.sql`.

## 13. The founder is a `products` row, and that has a cost

Milestone 23 asks for a persona that is not a product. Reusing the `products`
table gives it a voice, a mix, its own signals and its own cadence for free — but
it also means "the first product" silently became a persona with no accounts, and
every product-scoped page went blank.

`products.kind` plus kind-aware ordering fixes it, and `getCurrentProduct()` is
now the only correct way to ask which product the UI is about. Personas are never
the default context; they are selected deliberately.

## 14. Bluesky is in the adapter registry despite not being in any spec

It has no review gate, no per-post cost, and — the actual reason — no native
scheduling at all, so a third-party tool is the only way to schedule there. It
cost about 250 lines against an existing interface.

It is not OAuth: the operator makes an app password and pastes it, so
`getAuthUrl()` returns the settings page and carries no state. The adapter
contract test excludes it from the state-carrying assertion, explicitly and with
a reason, rather than the assertion being quietly loosened.

## 15. Retention rules measure motion, not content

"Open on content, no logo bumper" needs a definition a machine can check.
Rather than trying to recognise a logo, `retentionQC` measures the length of the
*static run* a video opens with: a bumper, an intro card and a title slide all
share the property that nothing moves. A video already changing at frame 0 opened
on content.

The same measurement gives pattern-interrupt detection for free.

## 16. Engagement is weighted, and the weights are stated

Saves are worth two to three times a like to the algorithm, so
`engagementRate()` weights them (`ENGAGEMENT_WEIGHTS`) rather than counting
interactions equally. `rawEngagementRate()` is kept alongside it for display, so
the weighting is visible rather than baked invisibly into a score.

## 17. The Daily Take fact-checks before drafting, and can refuse to draft

The order is the design. Fact-checking after drafting produces a false post with
a footnote; fact-checking before it produces a revised opinion. `runTakeLoop`
returns `needs_revision` and writes nothing when the check contradicts the
central claim.

`opinionPreserved()` measures vocabulary overlap between the raw input and the
draft, because the failure mode here is not a hallucination — it is a strong
claim quietly sanded into a balanced non-statement.

## 18. Transcription for spoken takes uses a hosted API, not the local whisper

The container has whisper.cpp, but the microphone is in the browser and the take
screen runs on Vercel where the container is not. `/api/take/transcribe` calls a
hosted model and degrades to "type it instead" on every failure path, because a
broken microphone must not block the only input-gated workflow in the system.

## 19. The adaptation is 26 seconds, not 60 to 75, and everything sized against that moved

The 60-to-75-second figure came from a July 2026 audit and was wrong by the time
round 3 measured it. A cold adaptation of a fresh URL completed in **26 seconds**
against the live server; a repeat of the same URL and diet returned in **under 10**,
because RecipeFix caches upstream.

Everything derived from the old number was recalibrated:

- **Connector timeout: 150s → 90s.** The old value was quietly dangerous. Two
  attempts at 150s consume 300s, which is exactly the generate job's timeout, so
  a hung adaptation killed the job on a timeout instead of failing with a reason.
  At 90s, two attempts fit inside the budget with room for the rest of generation.
- **Capture wait: 150s → 90s**, matching the connector. A capture that waits past
  the point the product itself would have given up is waiting on something broken.
- **The rate limit did not move.** Twenty an hour was never a throughput ceiling
  derived from duration; it is a spend ceiling, and adaptations got cheaper in
  seconds, not in credits.

## 20. The speed ramp became a cut, and the progress overlay was removed as artifice

Milestone 41 specified "ramp the wait to ~2s under a progress overlay". Two things
killed that design once the timing was measured.

A fixed ramp is wrong at both ends: at 2.3s (cached) there is nothing to compress,
and compressing it to 2s and captioning it is worse footage than leaving it alone.
The overlay was the real problem though — RecipeFix already shows its own
"Adapting…" state, so drawing a synthetic progress bar over it invents product UI
that does not exist. That is the rule the slop filter applies to copy, applied to
footage.

What replaced it: a plain cut, taken only above `ELIDE_THRESHOLD_MS` (4s), captioned
with the **measured** elapsed time. The compression is an ordinary edit and the
number is a fact. `26 seconds later` is also the more impressive claim, so honesty
costs nothing here.

## 21. Negative modulo, in Postgres and in JavaScript

`hashtext()` returns a *signed* int4, so `hashtext(x) % n` is negative for about
half of all inputs. The demo seed used exactly that, and `/analytics` rendered
"−3,449 impressions per post" without complaint for two rounds.

Three responses, because one was not enough:

1. The seed uses `abs(hashtext(x)::bigint) % n`. The bigint cast is not optional
   either — `abs(-2147483648)` overflows int4.
2. `post_metrics` and `attribution` now **refuse** negative counts. A constraint
   turns this class of mistake into a failed insert rather than a plausible chart.
3. The same family exists in JavaScript, where `%` keeps the sign of its left
   operand. `deterministicJitterMinutes` was already safe — the `>>> 0` is
   load-bearing — and is now tested across 2,000 ids. `bestTime.pad()` was latent
   and is now `((h % 24) + 24) % 24`.

## 22. Release detection watches the deployed build, not GitHub

Milestone 41's verification gate depends on live strings like
`aria-label="Choose your swap"`. RecipeFix ships through Lovable: no CI, no release
notes, no GitHub releases. A GitHub-triggered verification would therefore have
fired **never** for the one product this system serves.

The signal that does exist is the deployed build itself. recipefix.app is a Vite
single-page app whose entry bundle carries a content hash
(`/assets/index-DYhSuiDJ.js`) that changes on every deploy. One GET of the homepage
detects a release nobody announced. GitHub releases remain wired in as the
secondary signal for products that actually publish them.

## 23. Periodic work is scheduled by the worker, not by an absent cron

Every recurring job used to depend on something calling `/api/cron/[task]`, and
nothing was configured to call it. "Runs weekly" meant "exists, and has never run",
which is worse than no gate at all because it reads as coverage.

The worker now enqueues its own periodic jobs on a one-minute tick, with dedupe
keys bucketed to each job's interval so several workers converge on exactly one
copy. Only the jobs that genuinely need the web app's environment — token refresh
needs the OAuth client secrets — remain in `vercel.json`.

## 24. A verification pass proves the selectors resolved, not that the page painted

So captures are checked for blank frames before anything is filed. PNG is
losslessly compressed, so a flat image collapses to almost nothing: real UI lands
around 0.2 bytes per pixel, a uniform fill under 0.005. `looksBlank()` rejects
anything under 0.02 and the capture is discarded with a notification rather than
filed as an asset. A broken flow is also shown as **broken** on `/settings/health`,
with "never verified" as its own state rather than being counted as a pass.

## 25. Migrations backfill; seed.sql is the source of truth

Migrations run before `seed.sql`, so a product-scoped
`insert ... select from products` inside a migration matches **nothing** on a
fresh database. It fails silently, and the symptom is an empty screen weeks
later rather than an error at install time.

This has now happened three times:

| Round | What went missing | Symptom |
|---|---|---|
| 2 | `format_cadence` for RecipeFix | The video ceiling — the number the research says matters most — was absent from every fresh database |
| 3 | `products.destinations` | The link router had no destination to route to |
| 3 | `review_submissions` | `/submissions` was an empty checklist |

Round 2's fix for the first one made CI green by guarding the insert on the
product existing, which on a fresh database makes it a no-op — trading a loud
failure for a silent one. The rows only ever existed on the developer's machine,
where the product had been created by an earlier run.

The rule, now enforced rather than remembered: **a migration may backfill rows
for products that already exist; `seed.sql` owns the rows a new database needs.**
`packages/db/src/__tests__/seed.test.ts` applies migrations *and* the seed to an
isolated database and asserts that every product-scoped configuration table has
rows, so the next occurrence fails in CI instead of in the UI.

---

## 26. Unknown is not permission

**Milestone 49** asked for a unified publishing provider. The obvious shape is a
capability table listing what the provider supports, defaulting to "supported"
because the vendor says so.

`packages/core/src/adapters/unified/capabilities.ts` defaults every capability to
`unknown` instead, and `canPublish()` treats `unknown` as a refusal. A platform
cannot be switched to the unified transport, and a job cannot be carried by it,
until `scripts/verify-provider.ts` has watched it work against a real account.

The reason is specific rather than general caution. The single claim the provider
recommendation rests on — that their TikTok connection posts publicly without our
own Content Posting audit — is one that only their own marketing asserts. Nothing
neutral confirms it. Building on that assumption and finding out later would mean
a fortnight of posts that went somewhere unexpected.

This is the same rule `verify-flows` established for capture and the QC gates now
follow for empty input. **Never verified is not the same as passed.**

---

## 27. The metrics gap is named per platform, never rendered as a zero

Blotato's analytics response has no `savesCount`. Saves are weighted two to three
times a like in `engagementRate()`, and they matter most on exactly the two
platforms where they are missing.

A zero would have been arithmetically defensible and completely misleading:
"nobody saved this" and "this transport cannot see saves" are different facts and
only one of them is a reason to change what gets posted. `describeGap()` produces
the sentence and `/analytics` renders it per platform.

The general form, applied throughout milestone 51 as well: **an absent
measurement and a measured zero must never render the same way.**

---

## 28. Profile limits live in code, conservative where sources disagreed

**Milestone 50** needed per-platform bio limits, avatar sizes and banner
dimensions. Nothing in the repository knew any of it — `PlatformConstraints`
describes what a *post* may contain, which is a different question.

`PROFILE_SPECS` records them, checked against each platform's own documentation
and **rounded down wherever two sources disagreed**. Copy generated to fit a
conservative limit fits the real one; the reverse is not true, and a bio the
platform truncates mid-sentence is worse than a shorter one written deliberately.

The UI shows the character count against the limit for the same reason: when a
platform disagrees with this file, the operator sees the disagreement rather than
discovering it in a paste box.

---

## 29. A handle that cannot be checked is unknown, not free

Only Bluesky has a real availability API. Everywhere else the only unauthenticated
signal is whether a public profile page 404s, and that signal is corrupted by bot
walls, consent interstitials, login redirects and soft-404s that return 200.

So each platform declares its method and how far it can be trusted, an ambiguous
response resolves to `unknown`, and X and TikTok — which cannot be checked at all
without logging in — say so rather than guessing. Telling somebody a handle is
free when it is not costs a rebrand across seven profiles. Telling them to spend
fifteen seconds checking by hand costs fifteen seconds.

---

## 30. The launch batch was the first caller of the scheduler

`planSchedule`, `checkCadence` and `cadenceDebt` were built in earlier rounds and
had **no call sites outside their own tests**. Daily generation never set
`scheduled_at` at all, so no slot window, stagger rule or per-format cadence
ceiling had ever run in production.

Milestone 51's launch batch is their first caller, and wiring them up immediately
found a defect none of their unit tests had: `deterministicJitterMinutes` returned
a value in `[-n, +n]` **including zero**, and since a slot midpoint is usually a
round hour and the placer walks in five-minute steps, a post could land on exactly
`hh:00:00` — the automation fingerprint the jitter exists to remove. The range now
excludes zero.

The lesson is about coverage rather than about jitter: a module with thorough unit
tests and no callers is not tested, it is rehearsed.

---

## 31. `docs/halyard_first_run.md` does not exist

Milestone 51 asks for a first-30-days view "drawn from `halyard_first_run.md`".
That document is cited by the spec and was never written.

Rather than invent a citation or skip the deliverable, the content lives in
`packages/core/src/readiness/firstThirtyDays.ts` and is drawn from what the system
actually does. Every threshold on the page is imported from the module that
enforces it — `LEARNING_MIN_POSTS_PER_CATEGORY`, `MIN_POSTS_FOR_TIMING`,
`HOOK_PATTERN_COOLDOWN_DAYS` — so a constant that changes cannot leave the page
quietly describing the old one. That is also why it is code rather than markdown.

---

## 32. OpenAI is a fallback, and the seam is what made that cheap

Anthropic is the intended provider and the model names in `llm.ts` still say so.
But nothing should be unable to generate because one vendor's key is missing
while another's is present, so `createLlmClient()` picks by what is configured —
explicit `LLM_PROVIDER` first, then whichever key is real, Anthropic preferred.

The `LlmClient` interface was built in milestone 4 so a provider change would be
one file. It was: one new class, one factory, six call sites swapped from a
constructor to a function. Nothing in the copywriter, the idea engine, the QC
retry loop or the co-pilot changed.

`describeLlmProvider()` says which is in use *and which role it is playing* —
"openai (fallback — ANTHROPIC_API_KEY is not set)". Output quality moving is the
first thing anybody notices, and "which model wrote this" is the first question.

### Everything about the OpenAI API was verified, not recalled

Four things were true of the real API and not of my memory of it:

1. **`max_tokens` is rejected** by the gpt-5 family. It is `max_completion_tokens`.
2. **`temperature` is rejected by some models and not others.** `gpt-5.5` allows
   only the default; `gpt-5.4-mini` takes 0.7. No stable documentation says which.
3. **`response_format: json_object` requires the word "json" in the messages**,
   or the request 400s.
4. **`gpt-5.5-pro` is not a chat model at all** and answers only on the responses
   endpoint.

Rather than a table of which model tolerates what — wrong the moment a model
ships — the client drops a parameter the API names in its error and retries once.

### The draft model is the *expensive* one, on purpose

The instinct is a cheap model on the high-frequency path. Benchmarked on one
draft through the real copywriter:

| model | attempts | time | cost |
|---|---|---|---|
| gpt-5.4-mini | 2 | 2.4s | $0.00087 |
| gpt-5.4 | 2 | 2.0s | $0.00084 |
| gpt-5.5 | **1** | **1.6s** | **$0.00051** |

The smaller models failed QC on the first pass and were regenerated, so they were
slower *and* dearer than the better one. Retries dominate at this size, and the
copy was plainly worse. This is the copy that gets published.

### Reasoning tokens are counted against the output budget

`maxTokens` means "text I want back" on Anthropic. On a gpt-5 model the same
number must also cover reasoning tokens, which are invisible and spent *before*
any text. The copywriter asks for 1500 because that is a sensible Claude number,
and the first real generation returned `finish_reason: length` with an empty
string — not truncated output, none at all.

The headroom lives in the OpenAI client rather than in every caller, with one
retry at a much larger budget if a future model thinks harder still.

---

## 33. A gate whose input is optional is a gate that never runs

Three subsystems were found designed-and-unwired in a single afternoon, and they
shared one shape. Recording it because the shape is the lesson, not the
instances.

| Subsystem | How it looked | What was true |
|---|---|---|
| Visual and audio QC | Two of six gates in every stored verdict | `runAllGates` takes their probes as **optional** inputs and no production path ever supplied one. Unable to run since written |
| `visionScore` rubric | A scored vision check with tests | Never populated by anything |
| `collect_signals` | On the schedule every six hours since day one | **No handler registered.** The poller claimed each job, put it back, repeated. 13 accumulated over 75 hours in production |
| `tts` | A job kind, a voice lexicon, an audio gate, `writeVoScript` | **No ElevenLabs integration exists anywhere.** Voiceover is not implemented |

In every case the failure is silent *by construction*:

- An optional input nobody provides produces a gate that never objects, which
  renders identically to a gate that examined the media and approved it.
- A job with no handler is put back rather than failed — which is correct, since
  a rolling deploy produces exactly that — and so never errors, never
  dead-letters, never alerts.

**The structural fixes, which matter more than the individual repairs:**

- `handlerCoverage.test.ts` fails if a scheduled kind has no handler, if a
  handler has no timeout policy, or if a declared kind is unhandled *without a
  written reason*. `tts`, `digest_email` and `send_newsletter` are now
  documented as knowingly unimplemented, which is the difference between a
  decision and an oversight.
- The poller raises a notification, once per kind per process, when it meets a
  job it cannot run.

## 34. "It drains" is not "it works"

The first fix for `collect_signals` was a correct handler that never ran.

All eight RSS sources belong to `founder`, which is `kind = 'personal'`. The
scheduler's `perProduct` option enqueues one job per `kind = 'product'` row, so
the job arrived with `productId: 'recipefix'`, found no sources, logged "no rss
sources configured", and returned successfully. Thirteen stuck jobs drained from
`queued` to `done` on deploy and **zero stories were stored**. `last_polled_at`
stayed null on every feed.

Every dashboard would have shown that as fixed.

The handler now follows the data rather than the payload — it collects for
whichever products actually have enabled feeds. And the tests assert the
*effect* rather than the completion: one checks a story lands under `founder`
when the payload carries no product at all, the other checks `last_polled_at` is
set, which is proof the feeds were reached rather than proof the function
returned.

**The general rule: assert on the side effect, never on the absence of an
error.** Four of this week's bugs would have been caught by that alone.

## 35. A story's age belongs to the story, not to when we fetched it

`collect_signals` finally reached the feeds, and stored 2,118 stories.

The number going up read as the feature working. It was not. Expiry was written
as `now() + 48 hours` — measured from the moment of fetch — while several of
these sources serve a deep archive rather than a recent window. So every item
arrived `new` regardless of when it was published: **1,135 were more than a year
old, and the oldest was from 2015**. The take screen ranks by convergence and
shows the top five, so the founder's "what happened today" could have been a
decade-old post that three feeds happened to carry.

Nothing errored, nothing was in a dead letter, and the count looked healthy.

Freshness is now anchored to `published_at`, and stale items are refused at
ingest rather than stored and expired in the same pass — writing 1,135 rows in
order to immediately retire them would have taught the health screen to expect
churn that means nothing. An item with **no** date is still kept: fetch time is
the only clock available for it, and dropping every undated item would blind the
take screen to whole sources without saying so.

## 36. A skipped test is an unrun test, and the suite reports it as green

Chasing the story-age bug turned up something worse in the harness.

The same commit reported "47 passed, 1 skipped" and "42 passed, 6 skipped"
depending on which shell invoked it, and both looked fine. Two causes:

- Five cron tests guard on `test.skip(!process.env.CRON_SECRET)`. Playwright's
  process never loaded an env file, so they ran only if the operator happened to
  have exported the secret by hand. **Those are the tests that catch the
  GET/POST mismatch that would have made every scheduled task 405 in
  production** — the exact bug they exist for, unrun by default.
- One safety test skipped when no unexpired story happened to be in the
  database, which made its coverage a function of when the feeds last ran. It
  skipped for real the day expiry was corrected, because the whole local table
  aged out at once.

Both are now unconditional: the config loads `apps/web/.env.local`, and the
safety test seeds the story it needs instead of excusing itself. The suite runs
**48 of 48** from a clean shell.

A conditional skip is only honest when the condition is a real capability the
environment cannot have. "The secret was not exported" and "the data happened to
be absent" are not that — they are the test quietly declining to check, in
exactly the environments where checking mattered.

## 37. Source weight had a `why` for every row and no effect on anything

With story ages fixed, the take screen showed five arXiv preprints. Every day.

Each source carries a `weight` and a written `why`: Hacker News 1.4, Anthropic
and OpenAI 1.3, arXiv deliberately lowest at 0.6 *because* it publishes hundreds
of preprints daily. That column was read in exactly one place — `order by weight
desc` on the polling loop, deciding which feed gets fetched first, which affects
nothing at all.

So relevance was convergence alone, every single-outlet story tied at 0.33, the
tie broke on recency, and the highest-volume lowest-rated source took all five
slots. The seeded editorial judgment was decoration.

Relevance now scales convergence by the highest contributing outlet's weight.
Convergence still leads — three outlets on the same morning beats one trusted
one — but a Hacker News story alone (0.47) now outranks a preprint nobody else
picked up (0.20).

This is the third bug this week of the same shape as §33: a field that exists,
is populated with care, reads as if it does something, and is wired to nothing.
Worth asking of every column that looks like a knob — **who reads this?**

## 38. TikTok has been getting image drafts since generation was written

Generation chose format with `platform === 'pinterest' ? 'pin' : 'image'`.

TikTok's adapter declares `supportedFormats: ['video']`. YouTube's declares
`['video']`. Both were therefore issued image drafts for every post — a format
neither can accept. Nothing caught it because nothing has published yet, so the
first symptom would have been the launch batch failing at the publish step on
two platforms simultaneously.

The capability was already recorded, per platform, by the adapter that knows it.
`chooseFormat` reads it, and **throws rather than defaulting** when nothing
matches: a fallback that is always *a* valid value is indistinguishable from a
correct one right up until something tries to publish it, which is exactly how
this survived.

The same commit joined up the rest of the video path, which had never run: four
Remotion templates marked `enabled` and unreachable, `renderVideo` called only
by a demo script, `writeVoScript` called by nothing, `tts` declared with a
timeout policy and no handler, and `runAudioQC` — a complete gate — with no
input in its life.

## 39. A list of known gaps has to be exact, or it becomes a place gaps hide

`handlerCoverage.test.ts` was written to catch a scheduled job with no handler.
Its `knowinglyUnhandled` map was checked as a *superset*: fail if a kind is
unregistered **and** undocumented.

That is one-directional, and it rotted immediately. The entry for `tts` read
"there is no ElevenLabs integration anywhere in the codebase" while sitting in
the same repository as a working ElevenLabs integration. Nothing failed, because
a kind documented as missing that actually exists still satisfies a check for
kinds that are missing and undocumented.

Worse than stale: if the handler were ever unregistered, this file would have
called it a deliberate decision and gone green.

Now asserted in both directions — which immediately caught `send_newsletter`,
documented as "sending is not implemented" while being fully implemented, with
an approval gate and a Resend integration, for who knows how long.

**A file whose job is to record what is missing needs a test that it is still
right about what is present.**

## 40. The gate built to catch unreachable checks had three of its own

Phase 2 added `runCoherenceQC` specifically to catch the pattern in §33 — a
check that exists, reads as coverage, and never runs. Building it found
`runAllGates` taking `visual` and `audio` as optional inputs that no production
path had ever supplied.

It shipped with the same defect. `runCoherenceQC` accepts an optional `audio`,
and `reviewMedia` called it as `runCoherenceQC({ intent, frames })`. So
`silent_open_says_nothing`, `narration_shows_nothing` and
`opening_line_buries_it` were unreachable from the day they were written.

`intent.script` was passed as `null` in the same call, while `vo_script` sat on
the row being read. Every rule comparing what was said against what was scripted
compared against nothing.

There was a reason available at the time — no voiceover existed, so there was
genuinely no audio to observe. That is an argument for the code failing to be
written, not for it appearing to be complete. The gate reported `passed` on
posts it had not fully examined.

Now supplied from the tts handler's transcript, which it had to produce for the
audio gate anyway, and reported as `not_measured` when there is no voiceover.

**An optional parameter is a promise that something will pass it. Three times
now the caller has not, and every time the result read as a pass.** The pattern
is worth distrusting on sight: if a gate takes an optional input, find the
caller before believing the gate runs.

## 41. The caption was gated. The narration was not.

`writeDraft` runs the slop filter and the claim verifier over the post body, on
a retry loop, and refuses to return copy that fails. `writeVoScript` called the
model once and returned whatever came back.

So the words beside a video were held to the standard and **the words in it were
not** — not for banned phrasing, not against the product's own forbidden-claims
list. A script could state a health claim nobody can support and the only gate
downstream measured whether it was *pronounced* correctly.

A voiceover script also has failure modes a caption does not. A hashtag is read
aloud as "hash tag". A URL is spelled out. A fraction reaches the synthesiser as
a symbol. A parenthetical has no spoken form at all, and a sentence a reader can
re-scan is one a listener has already lost. Those are now `spoken` rules in the
slop filter, and hashtag-count rules are skipped there, because counting
hashtags in something nobody can say is meaningless.

The script is gated before synthesis and the **transcript** is gated after. The
second pass is not redundant: it catches the synthesis rather than the writing —
narration that never existed as text, which no earlier gate could have seen.

## 42. No licence means no music, not a cheaper imitation of music

ElevenLabs Music is off: their terms carve advertising out of the standard
commercial grant, and Halyard's entire output is product marketing.

The tempting workaround is to synthesise a bed with FFmpeg. A drone is
unambiguously ours and needs no licence from anybody. It is also, plainly, a
drone — and worse, it would be indistinguishable *inside the pipeline* from a
real bed. Every gate would pass it, the mix would report `hadMusic: true`, and
nobody would ever discover which one shipped.

Beds come from the asset library instead: licensed audio the operator owns,
tagged `music_bed`, rotated least-recently-used because sixty posts a month over
a handful of beds collides constantly and the same bed twice running is the
first thing a viewer notices.

With no library, videos ship with narration alone, normalised — a normal
short-form style rather than a degraded one — and the reason is recorded on the
item rather than inferred from silence.

**Where a licence is the blocker, the honest output is the unlicensed feature
switched off and labelled, not a lookalike that clears the same checks.**

## 43. Coherence is not the same question as quality

The coherence gate asks whether a video is *about* the right thing. A video can
answer that perfectly and still be a static card with thirty words on it, which
is the clearest signature there is of content nobody made by hand.

`visual_slop` rules are separate for that reason, and deterministic over what
the describer reported — no judgement is delegated to a model. The describer
says what it saw; the rules decide what that means.

`entirely_static` matters most because `static_open` only compares the first two
frames. A video that holds one card for its entire length passes the hook check
at worst as a warning, because its opening is exactly as static as the rest of
it, and being uniformly motionless was never the thing being measured.

## 44. Approving a post and sending it are two decisions

`approveItem` enqueued a publish job only if the slot had already passed. So
approving something scheduled for Thursday meant waiting until Thursday, with no
way to say "this is fine, send it".

Those are different judgements. Approval says the post is good; posting says it
should go out. Fusing them makes the queue reviewable only at the moment you
also want to publish, which is not how anyone reviews a fortnight of drafts.

`publishNow` still enqueues rather than publishing inline. The publish handler
owns the idempotency guard, the kill switch and the cross-product routing check,
and a second path around it would be a second path around all three. It refuses
anything not already in `approved` or `scheduled`, because publishing straight
from `pending_approval` would route around the review the screen exists for.

## 45. An account with no API is a handover, not a failure

`draft_only` and `awaiting_manual_publish` were designed together. The
capability state, the item state, both schema constraints, `publications.publish_mode`,
`publications.manual_publish_url`, the demo seed and the architecture doc all
describe this path in detail.

**Neither end was ever built.** The publish handler refused only `disabled` and
`error`, so a `draft_only` account fell through to the adapter and failed there
— which reads as a broken integration rather than as a post waiting for a
person. Nothing in the UI ever showed `awaiting_manual_publish` either, so an
item in that state was invisible.

This is not an edge case. Facebook is not in the platform check constraint at
all, so it cannot even be represented; any account whose platform review has not
landed sits in `draft_only` indefinitely.

The handover is designed so posting by hand costs one visit: the caption is one
click from the clipboard *already joined to its hashtags* — assembling it by
hand is where the posted version drifts from the reviewed one — the media is one
click from disk, and the platform's composer is one click away.

The URL back is **required**. Without it there is nothing to collect metrics
against and nothing to prove the post exists, and the item would claim
`published` on an assertion alone. That is the shape of every "it looked done"
bug in this codebase, so it is refused rather than defaulted.

## 46. The Explorer's unit of discovery is a claim plus a way to re-perform it

Phase 3 says build verification before the crawler. The reason is worth stating
in full: a list of forty features a model believed it saw would immediately
become the ground truth every prompt draws on, and **nothing downstream would
ever question it**. An inventory nobody can check is worse than no inventory,
because it reads as knowledge.

So `feature_claims` rows carry `replay` — the steps that demonstrate the
feature and the things that must be observable when they run. `status` is
decided by running them, never by asserting them.

Four statuses, and the fourth is the one that matters:

- `unverified` — not run yet, or the last run broke part-way
- `verified` — ran, and every required expectation held
- `refuted` — ran to the end and something promised was absent
- `unverifiable` — **ran cleanly and asserted nothing**

That last one is the most likely way this system starts lying. Nine navigation
steps with no expectation complete cleanly every time, including on a page that
has lost the feature entirely, and "no failures" reads exactly like "confirmed".
`verdictFor` has no path to `verified` without a satisfied required expectation.

A flow that broke part-way stays `unverified` rather than `refuted`, because a
moved selector and a removed feature look identical from here, and refuting on
ambiguity would delete real features from the inventory on a flaky run.

Verification also expires. RecipeFix ships through Lovable with no release
notes, so a check from a month ago is a guess — `canMarket` reads status *and*
recency, and `verified_at` moves only on a pass.

## 47. The model proposes, the denylist decides

The capture flows in `capture/flows.ts` are hand-written and were read by a
person before they ever ran. The Explorer's flows are proposed by a model from
what it saw, and then driven through a real browser against a real signed-in
account. Identical-looking data structure, completely different risk.

No prompt instruction is a control here. "Please don't click delete" is a
request, subject to every failure mode prompts have, and the thing on the other
side of the click is someone's account. `checkFlowSafety` is deterministic code:
allowed action vocabulary, destructive/transactional/identity term matching on
both label *and* selector, no typing into credential or payment fields, and
origin scoping that compares hosts rather than string suffixes — because
`'evil-recipefix.app'.endsWith('recipefix.app')` is true, and that is how an
authenticated browser gets handed to someone else.

Two decisions inside it worth keeping:

- **A flow with one refused step is refused entirely.** Dropping step 4 of 9
  and running the rest produces a sequence nobody designed, against live state.
- **Safety is re-checked on every run**, not once at discovery. `replay` is a
  mutable jsonb column; checking once would mean the property holds only for as
  long as nothing edits the row.

The denylist is a heuristic and text matching has gaps — a button labelled "Tidy
up" that deletes everything passes it. It is therefore one layer, and the other
is that exploration is meant to run against a dedicated account with no payment
method and nothing worth losing. That control does not depend on guessing what
a button means.

## 48. The model proposes claims; it cannot propose that they are true

The discovering half of the Explorer is arranged so the model can only ever
suggest. It cannot mark anything verified — `status` is not read from its reply
at all — it cannot widen the action vocabulary, and it cannot get a claim stored
that has nothing observable in it.

That last rule is what makes this an inventory rather than a list of
impressions. The obvious prompt is "list the features you can see", which
produces prose; prose becomes the brief, the brief becomes every prompt, and
nothing downstream can tell an observed feature from an imagined one. So the
schema demands the demonstration — the steps, and what must be true when they
finish. **A model that cannot say how it would prove a feature has not found
one**, and `validateClaims` rejects it with that as the reason.

Rejections are returned rather than filtered away. What a model *tried* to
propose is the signal for whether the prompt is working, and a run that
repeatedly proposes destructive flows is something to know about.

The model is shown an accessibility-style outline — roles, names, visible text —
not raw HTML. Markup is mostly framework noise, it is enormous, and it invites
invented CSS selectors that happen to parse. Names are what a person navigating
the page would use, and they survive a redeploy far better than a hashed class.

Signing in is code, using credentials from the environment, and runs before any
discovered flow. That is *why* the denylist refuses a proposed `fill` into a
password field outright: there is no legitimate reason for a discovered flow to
type a credential, because signing in has already happened.

Exploration is deliberately **not scheduled**. It costs model calls and may
spend product credits, so it stays a deliberate act. Re-verification *is*
scheduled, one stale claim every six hours, because verification expires and
without a sweep the inventory decays into uselessness — a decay that looks
identical to an empty inventory from the outside.

## 49. Two lists of the same thing, in two languages

`JOB_KINDS` in TypeScript and `jobs_kind_check` in Postgres are the same list
written twice. Adding the Explorer's kinds to one and not the other typechecked
cleanly and then failed at the first insert.

It surfaced only because the scheduler tests enqueue against a real database. A
unit test over the TypeScript constant would have passed happily, and the
failure would have been the scheduler dying in production on its first tick
after deploy — every periodic job, not just the new ones.

The two lists are now compared directly against `pg_constraint`. The general
form of this is worth watching for: **any constant duplicated across a language
boundary needs a test that reads both copies**, because the compiler only ever
sees one of them.

## 50. Nobody had looked at a rendered card

Every gate measures something real — contrast, aspect ratio, whether the claimed
term appears, whether the frames match the copy. None of them answers "would a
person stop scrolling for this", and until now nothing put the actual pixels
anywhere a human could see them without running the whole pipeline first.

`pnpm render-templates` renders all seven image templates to disk. Looking at
the output found, in the first five minutes, things no gate could have caught:

- **`substitution_ratio` rendered a heading over nothing.** "WHAT GOES WRONG IF
  YOU IGNORE IT" with empty space beneath it, because the caller passed `note`
  where the template wanted `failureMode` and `text(undefined)` renders as blank
  rather than throwing. Contrast fine, ratio fine, claimed term present — every
  gate passed a card that promised an explanation and delivered nothing.
- **`pinterest_tall` crashed outright** on `.slice` of undefined. It had never
  been rendered by anything but its own unit test.
- **All of them carry a great deal of dead space** — content occupying roughly
  the middle half of the frame, on surfaces where vertical space is the scarcest
  thing there is. That is a judgement, not a defect, and it is the sort of
  judgement only looking produces.

`renderTemplate` now validates required props and refuses rather than rendering
a partial card, because a blank area on a finished-looking card is worse than a
failed render: the failed render is visible in the queue.

## 51. A hand-written list about code is wrong the moment the code moves

`TEMPLATE_REQUIRED_PROPS` was wrong on the day it was written — `pinterest_tall`
declared as needing `headline`/`before`/`after` when it takes
`title`/`subtitle`/`bullets`. So validation passed a call that then crashed
inside the template.

The fix is not care. It is a test that gives each template exactly what it
declares it needs and nothing else: if it cannot render from that, the
declaration is incomplete. Seven templates, checked both ways — renders from its
declared props, refuses without one of them.

Writing that test then caught the *validation itself* being wrong. It treated an
empty array as missing, which failed a caller that was correct: `carouselProps`
deliberately emits `bodyLines: []` for a slide carrying a screenshot instead of
copy. Whether emptiness is a defect depends on the template, so the validator
no longer decides it.

**Three layers, three bugs, each found by the layer above it.** The list was
wrong, the test caught it; the validator was wrong, the test caught that too.

## 52. The loop that compounds was recording its results and never acting on them

`hooks.ts` opens by saying it is "the highest-leverage three seconds in the
product" and "the loop that compounds: everything else in Halyard makes
production faster, this makes the output better over time."

`surfaceBestVariants` had no caller.

Generation *recorded* a hook after the fact — classifying whichever first line
the copywriter happened to write — and the half that generates eight variants,
filters them against a typed taxonomy, checks for near-duplicates and clickbait,
scores them on recency-weighted history and predicts a stop rate never ran. Three
tables behind it, reachable only from tests.

This is the largest quality change available before anything publishes, and it
was found by enumerating every exported agent function and counting its real
callers rather than by reading the architecture docs, which describe it as
working.

Two decisions in the joining-up:

- **Five surfaced, the top one applied.** The scoring leans on measured stop
  rates that do not exist yet, so ranking is a suggestion; applying the top one
  means an unattended run still produces a complete post, and swapping is the
  operator's.
- **The payoff check runs on the applied hook only.** Checking all five costs
  five model calls to reject four hooks nobody chose.

Writing the test then proved the filter is real: a fixture whose `spoken_hook`
was the on-screen text plus a full stop had **all eight variants rejected** for
`hook.layers_identical` — two channels saying one thing wastes one of them. The
filter was right; the fixture was the bad hook.

## 53. Counting callers is how you find out what runs

The agent audit was done by enumerating every LLM call site, then every exported
agent function, then counting real callers of each — excluding tests and build
output. Not by reading `social_engine_architecture.md`, which describes all of
it as working.

Three of thirteen agents had no caller. One of them, the hook system, was the
highest-leverage component in the product by its own documentation.

It also caught me being wrong in the other direction: I reported `factCheckTake`
as orphaned because I had grepped for `factCheck(`, which does not match
`factCheckTake(`. It is wired, inside `runTakeLoop`, and runs on every founder
take. **An audit is only worth the precision of its query**, and a grep that
silently matches nothing looks exactly like a grep that found nothing.

## 54. Delivery is measured, not judged

The one thing no gate covered was whether a read *sounds* like a person. The
obvious fix is to hand the audio to a model and ask. That is a vibe, it is
unfalsifiable, and it is the kind of judgement this project has spent weeks
moving out of models and into code.

The things that make synthetic speech sound synthetic are visible in data
already produced. Whisper returns per-word timings for the finished mix, and the
script says where the sentences are. From those: pace variation (a flat read
holds one rate; a person speeds through a familiar clause and slows on the
point), whether there are audible pauses at all, word-duration outliers that are
usually mispronunciations, and whether the opening is rushed.

**Every finding is a warning, and stays one.** No ElevenLabs key exists on this
deployment, so no real synthesised speech has ever been measured by this module
— the thresholds come from the pacing band the audio gate already used, not from
observed output. A gate that blocks publishing on an invented number is worse
than no gate, because the number acquires authority it never earned.

## 55. Eleven per-platform prompts, and nothing chose between them

`FORMAT_SPECS` declares eleven craft prompts — X insights and threads, Instagram
carousels, singles and reel scripts, TikTok scripts, Pinterest pins, YouTube
shorts, Threads posts — each with its own craft notes, shape rules and extra
output fields.

`selectFormatSpec` did not exist. The copywriter used one generic prompt with a
per-platform brief appended, so **a carousel and a single image were written
identically**, and the slide structure a carousel declares it returns was never
asked for.

Selection is on the platform *and* format pair, not the platform alone: a
carousel is not a longer single post and a reel script is not a caption. Where
no spec exists — Bluesky — it returns null and the post gets the shared caption
architecture rather than a near-match. Handing Bluesky the Threads prompt
because they look similar is how a platform quietly acquires someone else's
voice.

## 56. maxChars was declared on every adapter and checked nowhere

Every platform adapter carries `maxChars`. Nothing read it. A 400-character X
post passed every gate, sat in the queue looking finished, and would have been
rejected by the platform at publish — the first symptom a failed post rather
than a flagged draft.

Now enforced in the slop filter, counting hashtags against the same ceiling
because they are posted together, with a warning band at 90% because feeds
truncate well before the limit and a caption that only reads correctly when
expanded is one most people read wrong.

The limits live in `qc` rather than being imported from `adapters`, because a
cycle between them is worse than a second copy — and the second copy is only
safe because a test compares it against every adapter. That is the same lesson
as §49: **a constant duplicated across a boundary needs a test that reads both
copies**, because the compiler only ever sees one.

## 57. A fact cites its evidence, or the database refuses it

The Product Brain could have been a table of things a model said about a
product. That version works on the first run and is indefensible by the
hundredth: nothing downstream can tell an observed fact from an invented one,
and everything downstream — every prompt, every claim check — treats both the
same.

So `product_facts.evidence_ids` is checked by a trigger. A fact with no evidence
raises rather than inserting. The rule lives in the database rather than in the
writer because a check in the handler holds only for as long as every future
writer remembers it, and this is the one rule the whole design rests on.

**Two independent sources make a fact verified.** Never one — one source means
"observed", which is what `unverified` already says. And evidence is keyed on a
hash of its content, so re-collecting an unchanged page collides with the row
already there. Without that, the weekly collector would have corroborated every
fact in the Brain with itself, and the entire thing would have read `verified`
inside a month. Corroboration by repetition is the failure mode a knowledge
store is most naturally shaped to produce.

## 58. Features stay in feature_claims; prohibited claims stay in content_rules

The architecture lists both among the Product Brain's categories. Neither is
there, for opposite reasons.

**Features** already have a stronger home. A `feature_claims` row becomes
`verified` by *replaying its steps in a real browser* and observing the result —
far better evidence than two pages agreeing. Adding a `features` fact category
would have given one question two answers, and the weaker one would have won
arguments by being easier to write to.

**Prohibited claims** are not an observation at all. They are the operator
telling Halyard what it must never say, they live in
`products.content_rules.forbidden_claims`, and the slop filter and copywriter
enforce them. Copying them into a table that agents propose into would create a
second home for a safety rule *and* put a model in a position to write to it.

Both are departures from the architecture's category list, taken on §21: do not
rewrite a working subsystem to make its name match the document.

## 59. The contradiction table could not hold a contradiction

`product_facts` was first keyed unique on `(product_id, category, key)` — one
row per slot, which reads as obviously correct. It made the entire
contradictions feature impossible.

Two agents proposing different values for one slot collide on that index, and
the upsert overwrites the first with the second. `findContradictions` groups by
slot and looks for two values; it would have found one, always. The screen, the
reconciler agent and the rule behind them were all wired to something that could
never happen.

The key is now `(product_id, category, key, value)`. A slot holds every distinct
value observed for it, re-observing the same value still collides and updates,
and disagreement is representable.

Found by a test asserting two rows and getting one. It would not have been found
by reading the code, and it would never have been found in production — an
absence of contradictions looks exactly like a consistent product.

## 60. A verdict, not a third capability word

Two capability vocabularies already existed and both were correct.
`CapabilityState` (`pending_auth`/`draft_only`/`live`/`error`/`disabled`) is
where one account sits in authentication and review. `Capability`
(`yes`/`no`/`unknown`) is what a probe watched a transport do. Neither answers
the question a caller actually has, which is whether *this account* can do
*this thing* right now.

P2 added `resolveCapability` rather than a third word. It is a pure function
over five dimensions kept deliberately separate — platform, transport, account,
policy, verification — and it owns no state. A resolver with a store would
become a fourth opinion able to drift from the three it exists to reconcile,
which is exactly what happened to capability in the first place.

The verdict separates **`declared`** from **`verified`**, and only `verified` is
actionable. An adapter declaring it supports carousels is a statement by whoever
wrote the adapter; a probe is an observation. A system that renders those the
same way will eventually publish on the strength of a sentence in a vendor's
documentation.

## 61. A probe that could not run is a result

`capability_probes.outcome` has four values, and the important pair is
`unavailable` versus `refuted`. A probe that ran and found the capability
missing is a finding. A probe that could not run — no API key, provider
unreachable — proves nothing at all.

Collapsing them is how an absent credential hardens into a permanent "not
supported", which downstream is indistinguishable from a platform that genuinely
cannot do the thing. So the handler records `unavailable` and writes **no**
capability row, and a failed probe never downgrades a belief an earlier
successful probe established.

Verified against the live provider during P2's acceptance review: the probe ran,
Blotato returned `401 Unauthorized`, and the handler recorded `unavailable`,
wrote **no** capability row and did not throw. A rejected credential is exactly
the case where a lesser implementation would have written an all-`no` capability
that read like a thorough probe finding a limited provider.

This also gave `verify-provider` the ignition it never had. The script has
existed since milestone 49 and `provider_capabilities` had never held a row,
because running it was something an operator had to remember — the same shape
`explore_product` had before P1.

## 62. A skipped gate is not a passed gate

`runAllGates` computed `passed: gates.every(g => g.status !== 'failed')`, and
`skipped` is not `failed`. So an item whose gates never ran reported `passed:
true` — the "never verified ≠ passed" violation this codebase is built around,
arriving through the one function meant to enforce it.

Callers can now declare `requires`, and a required gate that did not run fails
honestly with a summary saying so. Declaring nothing keeps the old behaviour,
which is correct for the six copy-time callers: `runAllGates` runs before any
media exists, so it could never have supplied `visual` or `audio`.

**No production caller declares a requirement yet, and that is stated rather
than glossed.** The mechanism is tested and changes no current behaviour. It
shipped untested in P2's first commit and the gap was found in acceptance
review — which is late, but is what the review is for. Wiring a real caller
means deciding *which* items must have media QC before approval, and that is a
change to the quality system rather than to the capability model P2 exists to
build. Those are
measured by `runVisualQC` in `review_media` and `runAudioQC` in `tts`, each at
the only moment its input exists.

The Auditor's `gate.input_never_supplied` therefore remains, and remains
accurate: no production caller supplies those inputs. Fixing it properly means
unifying the two stages, which is a change to the quality system rather than to
P2, and P0 explicitly declined to make it. What P2 changed is that an unmeasured
dimension can no longer contribute to a pass.

## 63. FeatureDemo is disabled, not deleted

The Auditor reported `feature.enabled_unreachable` on it and was right: the only
non-test code that inserts into `renders` is `generate.ts`, which writes
`satori` and `remotion` and never a `playwright` render. An enabled template no
code path can reach is a capability that exists on a screen and nowhere else.

Disabled rather than deleted, because the template and its capture flow are real
work and the day something inserts a playwright render this is a one-line
change. Leaving it enabled would have kept claiming a capability the system does
not have.

## 64. Disconnect erases the credential; disable does not, and never did

Halyard's strongest "off" was `setCapabilityState(… 'disabled')`, which writes
one text column. A "switched off" account still held a live, decryptable
platform token, and `/privacy` and `/data-deletion` had to be written to say
Halyard could not erase a credential on request — the honest sentence at the
time, and a poor answer for a system asking Meta for permissions.

`packages/core/src/accounts/disconnect.ts` erases it: access and refresh tokens,
expiry, scopes, supported formats, identity confirmation, last verification and
the self-test result — everything that is a credential or was observed by
holding one. It also deletes any sealed copy staged in `pending_connections`,
which an erasure that only touched `social_accounts` would have missed.

**It reads the erasure back and throws if anything survived.** This is the one
operation whose entire purpose is to destroy data, so reporting an unobserved
success is itself the harm.

**It does not delete the account row.** Publications reference it, and a
publication that cannot say which account it went out from is worse than a
retained handle. Identity fields stay for the same reason.

**It does not revoke at the platform, and says so** — in the outcome, in the UI
message, and on both legal pages. Erasing Halyard's copy does not invalidate the
token. Provider-side revocation (X `/2/oauth2/revoke`, Meta
`DELETE /me/permissions`) is a real follow-on: it needs a method on all seven
adapters, must run *before* erasure or the token needed to revoke is already
gone, and cannot be verified without spending a live credential. Rejected for
this slice rather than half-built.

Guarded by typing the handle rather than a confirm dialog, because the cards sit
in a grid and "Disable" and "Disconnect" are one word apart.

## 65. Capability observations are scoped to an account, not just a transport

`read_comments` and `read_mentions` were in `CAPABILITY_ACTIONS` and had no
entry in `TRANSPORT_FIELD`, so they could never rise above `declared` however
much evidence existed. P2 recorded this as a real architectural hole and
deliberately did not fix it, because fixing it looked like it needed new
vocabulary.

It did not. What it needed was a **scope**. `PlatformCapability` describes a
transport — a fact about a provider, equally true for everyone using it. Whether
Halyard can read the comments on a post is a fact about one connected account:
it depends on which permissions that account granted, whether its token still
carries them, and whether the platform approved this app for it. @recipe.fix
succeeding proves nothing about @isaacmineo.

So `capability_probes` gained `account_id` (0032) and `CapabilityInputs` gained
`observation`. No new words: `outcome` is the same four the table already stored,
and the verdict is still computed rather than stored.

**Matching is strict on platform, action and account.** An observation carrying a
different account id, or none when one was asked about, is discarded rather than
generalised. The widening it would otherwise perform — "one account could, so the
platform can" — fails silently in the direction of permission, which is the one
direction that matters.

**`on delete cascade`, not `set null`.** A null `account_id` means "about the
transport", so letting an orphaned row fall back to null would promote an
account-scoped confirmation into a platform-wide one. Nothing in Halyard deletes
an account row — disconnect keeps it (§64) — so this guards a future path.

**The collector is the probe.** An engagement read cannot be verified by a
background job: it needs a real account, a real publication and a real call,
which is exactly what `collect_comments` already does fifteen times in a
publication's first day. A separate probe job would spend API calls to learn
what this one learns for free.

**No failure is ever recorded as `refuted`.** A deleted post, an expired token
and a rate limit all surface as a thrown error, and none proves the account
cannot read comments. Failures record `unavailable` or `error`, which the
resolver ignores in *both* directions — a failed probe can neither promote a
capability nor harden into "not supported". The reader also selects only
informative outcomes, so this morning's rate limit does not erase last week's
confirmation; it simply adds nothing, and staleness handles the ageing.

**Recording is rate-limited to one unchanged observation every six hours, and a
changed outcome is always recorded immediately.** Append-only evidence is only
useful while it can still be read.

## 66. An empty string is a credential the platform has to refuse

`loadAccount` and `publishHandler` both read the stored token as
`access_token_enc ? openToken(…) : ''`. An empty string is a *value*: with
nothing stored, the request was still composed, still sent, and refused by the
platform with an empty bearer — a real API call, plus its retries, to learn what
the row already said. On X that is a billed call.

It was never an exotic state. Every seeded account is `capability_state = 'live'`
with no token, because `live` has never meant "connected" (`accounts/status.ts`
exists because of that confusion), and §64's Disconnect now erases a credential
while leaving whatever state the account was in. `publish` refused `disabled` and
`error` and diverted `draft_only`, and `pending_auth` fell straight through.

All three call sites fail closed before any network call. `loadAccount` returns
`null` rather than a fabricated token, so the type forces each caller to decide;
the collectors log and return **without rescheduling**, because a missing
credential is not transient and the decay schedule would otherwise re-enqueue
forever.

The publish guard sits **after** the `draft_only` handover, not before. A post
being handed to a person to publish by hand does not need a credential, and
checking first would turn a working handover into a broken integration — the
same defect the handover branch was built to fix. Both orderings are asserted.

## 67. The declaration table is now checked against the adapters

`ADAPTER_DECLARED` opens by warning that "`unknown` for something we built is as
wrong as `declared` for something we did not", and then did exactly that: it was
hand-written against Instagram and Threads, while X, YouTube and Bluesky all
implement `listComments` and were missing entirely. `read_comments` resolved to
`unknown` on three platforms that plainly have the code.

A test in `platform.test.ts` had `expect(adapterDeclares('x','read_comments')).toBe(false)`
— a snapshot of the omission, not an invariant, and the reason nobody noticed.
The test was wrong and the production code was right; it now asserts `true` and
says why it changed.

The structural fix is a test that derives the truth from the adapter objects:
`read_comments` is declared exactly when `listComments` is a function, for every
platform. Only actions that map to a method can be checked this way — `carousel`
and `alt_text` live inside `publish` and are invisible from outside — but
`read_comments` is the one the whole observation model (§65) rests on.

Redundant entries were dropped rather than added. `publish`, `carousel` and
`video` are already answered by `PlatformConstraints`, and repeating them here
would create a second place for them to disagree.

## 68. A score is a claim, so an unmeasured post gets none

`scorePerformance` joins `content_items` to `post_metrics` with a `left join
lateral` and read the result as `Number(row.impressions ?? 0)`. A published post
whose metrics had never been collected therefore arrived at the scorer as a
*measured zero*: it got a real score, a real percentile, and a row in
`performance_scores` indistinguishable from a post the platform had genuinely
reported nothing for. This is gotcha 9 — "a collection job running ≠ metrics
collected" — reached from the far end.

The damage is not one wrong score. `percentileRank` is computed over the cohort,
so **every fabricated zero moved the score of every measured post beside it**. One
uncollected post silently inflated every genuine score in the same run.

`ScoreInput.impressions` is now `number | null`, where null means unmeasured, and
`scorePosts` **excludes** those posts from the population and from its output.
Returning fewer rows than it was given is the correct shape of "nothing is
known": the caller writes no row, and the post has no score rather than a wrong
one. `performance_scores.score` is `not null`, so this needed no migration.

`unmeasured()` names what was dropped and the handler logs the count, because
"nothing published" and "published but never collected" produce an identical
empty table and only one of them is a broken collector.

A measured zero is still scored. `0` is an observation; `null` is not.

The engagement counts keep `?? 0`. They are only ever a numerator over measured
impressions, and a transport that reports impressions but not saves is a gap
`missingMetrics()` already names rather than a null/zero confusion.

## 69. A test that waits for a condition instead of creating it

`e2e/agents.spec.ts` asserted that *some* check on `/system` read `unknown`, to
hold the rule that an unmeasurable dimension is never reported as ok. It passed
on a fresh database and started failing the moment anything real had happened:
running the worker once left two heartbeat rows and thirteen finished jobs
behind, and from then on every check had a measurement.

The rule was intact; the test was red anyway — the least useful way for a test to
fail, and it had been red since the previous session's worker run rather than
because of any change.

It now creates the condition it asserts: it removes `worker_heartbeats` (a
last-seen cache the worker rewrites on its next tick), asserts the Worker check
reports `unknown` with the detail line that only the unknown branch emits, and
restores the rows in a `finally`. It also anchors on that detail rather than on a
DOM shape, so it names *which* check is unmeasured instead of hoping one is.

## 70. The only feedback loop in Halyard had never run

`loadHookHistory` supplies the one input by which an *observed outcome* changes a
*future generation decision*: measured performance per hook type, which
`scoreVariant` and `predictStopRate` read. Its query selected
`post_metrics.stop_rate` and joined on `post_metrics.content_item_id`.

**Neither column has ever existed.** `post_metrics` is keyed by `publication_id`
and has no stop-rate column. The query could not plan, let alone run — and
`.catch(() => ({ rows: [] }))` turned that into an empty array. The comment
directly above it explained the emptiness as "almost always empty today, because
nothing has published", which is exactly what a *working* query would also have
produced. The test covering it asserted `performance` was `[]` and passed.

Three separate things made a dead code path look healthy: a silent catch, a
plausible explanation for the symptom, and a test that asserted the symptom.

**What it measures now.** `video_views / impressions` — a **view-through rate**,
named as itself. Halyard collects no three-second retention because no platform
reports one to it, and `predictionBasis` used to tell the operator "average 3s
retention", which was a measurement claim nothing supported.

**Scoped by platform**, because platforms do not agree on what a view is:
Instagram counts at roughly three seconds, TikTok at almost none, YouTube at
thirty. One average across them is true nowhere. The scorer now refuses to use
any measurement when the platform is unknown, rather than taking the first row it
finds.

**One sample per publication**, taken from the latest metric row, because
`collect_metrics` polls a fresh publication five times on its decay schedule and
counting rows would have made one post look like five.

**Failures are logged.** A query that cannot run and an account with no history
produce the same empty array, and the test now asserts the *absence of a logged
failure* alongside the empty result. That distinction is the whole fix; without
it the same bug returns invisibly.

## 71. Gate 3 has never seen a frame

`sampleLuminance` runs `ffmpeg -vf "…,signalstats,metadata=print:file=-"` and read
the result from **stderr**. `file=-` means **stdout**. The regex ran over
ffmpeg's banner and matched nothing, on every platform, for the life of this
codebase — so `VideoProbe.frameLuminance` has always been `[]`.

The function's own comment says it is "how a composition that renders a black
gap gets caught". Every luminance rule in `runVisualQC` has therefore never run
on any render Halyard has produced, and `review_media` stored the visual gate as
`passed` with `examined: 0` beside it. A check that never happened, shown as one
that succeeded.

The mistake is understandable and worth naming: `measureLoudness`, twenty lines
below, genuinely does read stderr, because `loudnorm`'s JSON goes there. The
pattern was copied; the filter's output destination was not.

Both streams are searched now rather than swapping one guess for another — the
payload (`lavfi.signalstats.YAVG=`) is unambiguous and has nothing to collide
with. Separately, `review_media` now stores the visual gate as **`skipped`** when
no frames were sampled, which is the guard that would have made this visible
instead of green.

## 72. The retention gate had no caller, and could not answer its own question

`runRetentionQC` — 310 lines, 171 lines of tests — was reachable only from its
own test file. The same shape as `canStatePublicly` and `markOutputConsumed`
before it. Every video Halyard has rendered skipped it.

`review_media` is the right home and always was: retention is measured from the
finished file, and the inputs its opening and pattern-interrupt rules need are
already probed there for `visual`.

Two things had to be true before wiring it was worth anything.

**The rules it cannot run must be visible.** `review_media` has no OCR of frame 1
and no first-to-last similarity, so the thumbnail and loop rules cannot run.
`RetentionQCResult.unmeasured` names them, the summary says how many, and the
gate is stored as `warning` rather than `passed` while any are outstanding — the
rule `runAllGates` already learned: a skipped check is not a passed check.

**It must not answer a question its sampling cannot resolve.** `review_media`
samples twelve frames per sixty seconds; on a 32-second render that is one every
6.4 seconds, and a rule about the first *three* seconds cannot be answered from
it. Wired naively, the gate failed the real fixture render on a sampling
artefact. It now reports `retention.no_content_in_opening` as **unmeasured** when
the sample interval is coarser than the window, and answers it when it is not.

A gate that fails everything is worse than one that passes everything, because
the first is the one that gets switched off.

`probeVideo` also reports `fps` now, read from ffprobe's `r_frame_rate` rather
than defaulted to 30 — the opening window is defined in frames, so a 24fps render
was being judged against 3.75 seconds while the comment said three.

## 73. The retention opening rule cannot see Halyard's own content

§72 wired the retention gate up and reported `retention.no_content_in_opening` as
unmeasured, because `review_media` samples one frame every ~6 seconds and the
rule is about the first three. The obvious follow-up — sample the opening densely
and switch the rule on — was measured before being recommended, and it is wrong.

> **Corrected by §74.** The measurements in this entry were taken with
> `ffmpeg -t 6 -vf fps=2` and presented as the whole-video series `probeVideo`
> actually produces. They are not comparable, and the "every render would be
> rejected" conclusion below is false — one of four is affected. The
> *direction* of the finding survives (the mean is a poor signal for this
> content, and the range is better); the magnitude does not. Read §74 with it.

All four fixture renders are flat in mean luminance across their first six
seconds. The largest consecutive delta anywhere is **0.0039** normalised against a
`STATIC_DELTA_THRESHOLD` of `0.01`; most are exactly zero. Densely sampled, every
render Halyard produces would raise the rule, which is an **error**, and
`review_media` fails a content item on an errored gate. The pipeline would begin
rejecting its own output.

And the verdict would be false. `firstSubstantiveSecond` uses mean-frame
luminance as its proxy for motion, and Halyard's visual style is a light card
with a small region of changing text — swapping every word barely moves the frame
mean. The videos may open on content and change throughout; the metric cannot
tell.

**So the deficiency is the signal, not the sample rate.** Reporting the rule as
unmeasured is correct for a second and stronger reason than the one §72 recorded,
and it is recorded here so the "cheap win" is not attempted again.

What would actually work: regional frame differencing, or the per-frame
`visibleText` the vision describer already returns into `media_observations` —
which answers "did the words change" directly, and costs nothing extra because
the frames are already described.

Measuring the consequence of a change before recommending it took one ffmpeg pass
over four files. It reversed the recommendation.

## 74. Measuring the wrong thing, and what it cost

§73 concluded that mean-frame luminance cannot see Halyard's content and used a
table of measurements to prove it. **The table was measured wrong.** It came from
`ffmpeg -t 6 -vf fps=2` — the first six seconds at two frames a second — and was
presented as the whole-video series that `probeVideo` actually produces
(`fps=12/60`, roughly one sample every five seconds). Re-measured through
`probeVideo` itself, the real series is different, and the conclusion drawn from
the bad one — "every render over twenty seconds was about to be rejected" — is
false.

The real verdicts, all four fixture renders, through the production path:

| Render | mean signal | tonal-range signal |
|---|---|---|
| ChefNoteCard (16s) | clean | clean |
| ScalingMath (24s) | `no_pattern_interrupt` | `no_pattern_interrupt` |
| SubstitutionExplainer (32s) | clean | clean |
| TransformationDiff (28s) | clean | clean |

Three corrections follow.

**The range signal is still the right one, for a smaller reason than claimed.**
It does not change any verdict here. What it changes is the margin: on
SubstitutionExplainer the mean clears the 0.01 threshold by 0.0108 and 0.0051,
while the range clears it by 0.284 and 0.355. The mean is passing by luck on a
card design one shade away from tipping it. `frameContentRange` is parsed from
YMIN/YMAX in the *same* `signalstats` output already being read for YAVG, so the
better signal costs nothing.

**`ScalingMath` genuinely is static for twenty-four seconds.** Range deltas
`[0.0000 0.0039 0.0000 0.0000]`. The rule is right; the template is the problem.

**§72 did introduce a regression, narrower than the bad measurement suggested and
real all the same.** `retention.no_pattern_interrupt` is an error,
`review_media` fails a content item on an errored gate, and this gate had no
caller at all before §72 — so one real template began failing QC on a rule
nothing had ever run. The gate now records its findings at `warning` and never
`failed`. That is not a softened rule: the finding, its severity and its detail
are all stored. What is deferred is whether it *blocks*, which `DECISIONS.md` §62
already declined to decide for exactly these media gates.

The lesson is narrower than "measure first", which §73 already said and which I
did. It is: **measure through the path the code actually takes.** An ad-hoc
command that looks like the production one is a different experiment, and it will
answer confidently.

## 75. Parseable is not well-formed

`extractJson<T>` is an unchecked cast. It proves a model's reply is JSON; it
proves nothing about the shape. Every caller then reads it as though the type
were real, and the pattern `(parsed.things ?? []).map(...)` throws
`map is not a function` the moment a model answers with a bare string where a
list was asked for.

In `copywriter.writeDraft` that was live: `{"hashtags": "glutenfree"}` parses
cleanly, then throws **outside** the `try` that wraps the parse — so the one
malformed answer the retry loop could not see took the whole generate job down
instead of converging. A tamper test reproduces it exactly.

Two answers, because the right one depends on the caller:

- **Where a retry loop exists, converge.** `describeShapeProblem` names the
  offending field and the loop asks again with that as feedback — the same path
  invalid JSON already took. A model that returned the wrong shape probably got
  other things wrong too, so retrying beats coercing.
- **Where there is none, degrade.** `asArray` / `asString` in `generation/llm.ts`,
  for auxiliary fields where losing the caveats beats losing the response.

`asString` also fixed a guard that was wrong in a quieter way: `if (!parsed.body)
throw` is false for every non-zero number, so `{"body": 42}` cleared it and threw
on `.trim()` one line later.

**Deliberately not zod**, which is a dependency of `packages/core` and is used by
nothing. Introducing it here would add a second validation idiom for a one-line
problem, and the callers that need real validation — `parseProposals` in the
Product Brain, the QC gates after the copywriter — already do it
deterministically at the point of use, which is stronger than a schema because it
encodes what the value is *for*.

Provider responses were checked too and left alone: the adapters cast
`response.data ?? []` the same way, but they sit behind `platformFetch` and, for
comments, inside the observation-recording try that already normalises a failure.
The distinction is that a provider has a contract and a model does not.

## 76. An RLS test that could not run, and one that could not fail

The only RLS assertion exercised through a real unprivileged connection —
`set role halyard_rls_probe` — has been failing on every local run against
Supabase, whose `postgres` role has `CREATEROLE` but may not `SET ROLE` into a
role it just created. Reproducible with plain `psql`; no Halyard code involved.
CI uses a stock Postgres image where it passes.

A suite that is permanently red is a suite nobody reads, and that is its own
hazard. The probe now checks whether the database permits `SET ROLE` at all and
says so out loud when it does not — but it **fails rather than skips** wherever
it can run, so a genuine permission regression is still caught.

Skipping is only tolerable because the same invariant is asserted from the
catalog by a second test that runs everywhere. Which raised the more interesting
problem: **that test could not fail for the right reason.** It selected only
violating tables and asserted the result was empty, so a broken join, a renamed
schema or an unmigrated database all returned `[]` and passed. Examining nothing
is not a pass — the same rule the QC gates follow — so it now counts the tables
first and requires more than fifty before the emptiness means anything.

Worth recording that the first attempt at this added a *third* RLS test that
duplicated the catalog one outright. The tamper check caught it: disabling
`force row level security` on `jobs` failed two tests with identical messages.
Duplicated coverage reads as thoroughness and is the opposite — two places to
update, and neither one obviously canonical.

## 77. Ask Postgres whether the query is real

`loadHookHistory` (§70) selected two columns that have never existed. It could
not plan, let alone run. A `.catch()` made the failure look like an empty
result, a plausible comment explained the emptiness, and a test asserted it. The
query was wrong from the day it was written and nothing in the repository could
see it.

Nothing in the repository *could*: a unit test never exercises the path without a
database, and a schema test passes because the schema is fine. The only thing
that can tell you is Postgres.

`sqlValid.test.ts` extracts every SQL string literal in `apps/`, `packages/core`
and `scripts` and runs `PREPARE` on each against a freshly migrated database.
`PREPARE` parses, resolves every identifier and plans the statement **without
executing it** — so a missing column is a hard error and a `delete from` is
still harmless. 394 statements, planned in under a second.

Verified two ways rather than asserted. The suite contains the historical query
verbatim and requires it to fail with `42703 undefined_column`; and
reintroducing the bug into `apps/worker/src/hooks.ts` makes the check report
`apps/worker/src/hooks.ts:105 [42703] column m.stop_rate does not exist`.

**What it does not cover, stated rather than implied.** Ten statements are built
with `${}` interpolation and cannot be planned without inventing the missing
text — inventing it would validate a statement nothing runs. They are in
`queries.ts`, `brainQueries.ts`, two server actions, `attribution.ts` and
`verify-hosted.ts`. It also proves only that a statement *can* run, never that it
returns the right thing, which is the same distinction the capability model draws
between declared and verified.

The count is asserted before anything else — an extractor whose regex stopped
matching would otherwise report a clean sweep of zero statements, which is the
trap §76 was about.

## 78. The adaptation cache and its spend ceiling were never built

`connectors/artifactCache.ts` is a complete, carefully-reasoned module: a request
cache keyed by a canonicalised spec, a 14-day TTL, a `RateLimitExceeded` error,
and a documented ceiling of "twenty adaptations an hour, hard. This is the
operator's money."

None of it is in force. `withArtifactCache` has **no caller** — the only
reference in the repository is the barrel export. `ArtifactStore` has **no
implementation**. There is **no `artifact_cache` table** in any migration. And
both real call sites, `generate.ts:309` and `campaignSlot.ts:145`, call
`connector.generateSample()` directly.

So a RecipeFix adaptation — 26 seconds and one real credit — is uncached and
unbounded by anything in this file.

**The exposure, measured rather than alarmed about.** One credit per selected
idea per generate attempt. Normal operation is bounded by the cadence ceilings
(`DEFAULT_CADENCE`: 5 video, 5 carousel, 7 image a week), so the steady-state
cost is tens of credits a week, not the hundreds an unbounded loop implies. The
sharp edge is narrower and real: `JOB_POLICY.generate` allows **two attempts**,
nothing dedupes between them, so a generate job that fails after adapting
re-spends the credit for the same idea on retry.

**Not wired tonight, and that is a decision rather than an omission.** Finishing
it needs three things that are not engineering judgement: a table (schema), an
`ArtifactStore` implementation, and switching on a hard limit that would begin
*blocking* generation at a ceiling. The last is the same class of question as
§74's retention severity — a live behavioural change with product consequences.
Recorded under "Needs a human" instead.

Worth noting how it was found. The Auditor tracks orphaned **agents** and would
never have seen this, because a cache is not an agent. A scan of every exported
function in `packages/core` against its non-test callers surfaced it, alongside
26 others — most of them legitimate internal helpers exported for testability.
The signal is not "no caller" on its own; it is "no caller" on something
capability-sized. `runRetentionQC` (§72) was the same shape.

## 79. The queue could not hear "do not retry"

`publishFailurePolicy` has decided this since milestone 40. It returns
`retry: false` for an auth failure ("do not retry blindly against a dead
token"), for a duplicate abort, and for a malformed response whose own note
reads **"never retried — that double-posts"**.

`publish.ts` read that policy, acted on it for the content item and the account,
and then threw a plain `Error`. `Poller.fail()` had no way to hear it, so it
retried the job on backoff regardless. For `malformed_response` — where the post
may already be live — the only thing preventing the second write its policy
warns about was the idempotency index.

`PermanentJobFailure` is the channel that was missing. The decision stays where
it already lived; this is how it reaches the queue. Deliberately a marker on the
error rather than a return value: a handler signals permanence by *how* it
fails, which is how it signals everything else, and every existing handler keeps
working untouched.

Applied only where the policy already said so — the three `retry: false` cases
and the missing-credential guard from §66, where no number of retries stores a
credential. `DuplicatePublishAbort` now extends it and is still its own type, so
existing catches are unaffected. An ordinary error still takes its full
allowance, and a test pins that: the guard against this becoming a shortcut for
a flaky provider is that opting out requires knowing repetition cannot help.

## 80. Webhook ownership was never a decision to make

`PLATFORM_COVERAGE.md` §9 recorded "choosing between web-tier and worker
ingestion is a real architectural decision rather than an implementation
detail". It is not. **The worker has no HTTP surface at all** — no `listen`, no
`createServer`, no framework; it is a poller and a scheduler process. Only the
web tier is reachable over HTTPS, so only the web tier can receive a callback.
Reading the code answered a question that had been recorded as needing a person.

`/api/webhooks/meta` follows the pattern `/api/cron/[task]` already established:
authenticate, enqueue, return quickly.

**The webhook is a trigger, not a source of truth.** It writes no comments,
metrics or anything else from the payload. It resolves which publication a
notification concerns and enqueues `collect_comments`, which reads through the
adapter — the path that already records an account-scoped observation (§65) and
dedupes on `(publication_id, platform_comment_id)`. A payload asserts that
something happened; Halyard's evidence model requires that it went and looked.
Trusting the payload would put provider-shaped rows into `comments` with no
verified read behind them.

**No new job kind, so no migration.** `collect_comments` already exists, is
already scheduled on a decay curve, and already does exactly this work.

**Fail closed on both verbs.** No `META_WEBHOOK_VERIFY_TOKEN` and the handshake
is refused — completing it would attach a subscription to an endpoint that can
verify nothing afterwards. No `META_APP_SECRET` and POST is refused; an
unverified POST is an unauthenticated write path into the job queue. Only
publications this install actually made are matched, so a notification about
foreign media cannot drive an unbounded read.

**What is verified and what is not.** The handshake, the HMAC over the raw bytes
(read with `request.text()`, because parsing and re-serialising changes them),
the payload parsing against thirteen malformed shapes, and the refusal paths
through the real HTTP route — all tested. That Meta actually calls it is a portal
action and remains **externally blocked**; nothing here claims otherwise.

## 81. A table nothing writes, and a cron that purges nothing

`platform_requests` has one reference in the entire codebase:

    apps/web/src/app/api/cron/[task]/route.ts:98
    delete from platform_requests where purge_after < now() returning id

Nothing writes it. Nothing else reads it. It has two indexes, an RLS policy, a
seven-day `purge_after` default, and a scheduled cron that has been deleting
from an always-empty table and reporting `{ purged: 0 }` — an
empty-state-as-success at the infrastructure layer. `REQUEST_LOG_RETENTION_DAYS`
in `adapters/dryRun.ts` encodes the same seven days and is likewise unused.

**Not implemented, and the reason is not effort.** `request_body` and
`response_body` are `jsonb` columns on a table designed to record every platform
call — which includes OAuth token exchanges. What may be written there is a
secret-handling decision, not an engineering one, and the module that would do
the redacting (`redactHeaders`) currently only ever sees dry-run traffic. Wiring
a live request log without settling redaction first would be the worst possible
order.

Recorded under "Needs a human" with that framing: the question is *what may be
logged*, not whether to log.

**A correction to how this was found.** The scan that surfaced §78 also flagged
`createDryRunFetch` and `redactHeaders` as callerless. They are not — both are
used inside `dryRun.ts` by `dryRunPublish`, which `scripts/first-contact.ts`
calls. The scan excluded same-file references, so every internal helper looked
like an orphan. Of 27 flagged, most were that. The signal was never "no caller";
it was "no caller **and** capability-sized", and only a human read separates
them. Worth knowing before the list is trusted again.

## 82. A third platform list, already wrong

`packages/db` exported `PLATFORMS` and `Platform`, listing six platforms. Both
`PlatformId` in `@halyard/core` and `social_accounts_platform_check` in the
database list **seven** — `bluesky` has an adapter, a constraint entry, metric
mappings and a connect flow. Anything reaching for "the platforms" from
`@halyard/db` would have been handed a list that silently omitted a connected
platform.

Nothing imported them, which is the only reason the drift cost nothing yet.

Deleted rather than corrected. Gotcha 1 in `CLAUDE.md` is about exactly this
shape — `JOB_KINDS` and `jobs_kind_check` are one list written twice, and it cost
three migrations — and the fix for a list written twice is not to write it a
third time. `PlatformId` is canonical; `packages/db` cannot import it without
inverting the dependency.

`apps/worker/src/platformParity.test.ts` is what was missing: it asserts the
adapters and the constraint hold the same set, in both directions, and does it by
**inserting** rather than by comparing constraint text — a constraint that parses
correctly and is not enforced would satisfy a text comparison and nothing else.
It lives beside `handlerCoverage.test.ts` for the same reason, and needs both
`packages/core` and the schema, which is why it cannot live in `packages/db`.

## 83. The observation layer observes almost nothing, and could not be switched on

The Social Intelligence architecture's OBSERVE layer calls for posts, replies,
mentions, profiles, relationships, engagement, topics, search, trends and
competitor activity. Traced through the code, here is what exists:

| Source | Reads | Rows |
|---|---|---|
| `watch_hits` | reddit, rss, pinterest | 0 |
| `comments` | own publications only — keyed by `publication_id` | 0 |
| `signals` | derived from `watch_hits` recurrence | 0 |
| `finds` | **human paste**, not discovery | 0 |

**No adapter reads third-party content on any social platform.** Every adapter's
only read is `listComments`, scoped to Halyard's own publications, and `comments`
is keyed by `publication_id` — it structurally cannot hold a comment on someone
else's post. There is no mention, search, profile, relationship or trend read
anywhere. Bluesky's "mentions" is a comment about rich-text facets.

**The binding constraint is not the sources.** `watch_terms` had **no UI, no
server action and no API route** — nothing in the product could create one. The
`collect_watch_terms` job has been scheduled daily per product since milestone
41, reading an empty table every day. The same missing-ignition shape as
`explore_product` before P1 and `verify-provider` before P2.

That is now fixed on the Finds page: create a term, choose its sources, set the
recurrence threshold, disable it, or collect on demand. Disabling rather than
deleting, because `watch_hits` references the term and thirty days of recurrence
is the only thing that makes a signal mean anything.

**`watch_hits` already is the normalized observation model** the architecture
asks for — source, url, author, engagement, `posted_at`, dedupe, product scope,
promotion to `signals`. It does not need a new table; it needs social sources,
and those are blocked per platform rather than uniformly:

| Platform | Third-party read | Status |
|---|---|---|
| Reddit / RSS / Pinterest | implemented | reachable now |
| X | search needs a paid tier | **blocked_external** — credits |
| Instagram / Threads | hashtag search needs App Review | **blocked_external** |
| Bluesky | free public search API | **actionable, not built** |

Bluesky is the only social platform where observation is achievable today. It is
recorded rather than built: RecipeFix has no Bluesky account, so a source feeding
a pipeline for an unconnected platform would be built on speculation.

## 84. RECOMMEND was not the missing link — nothing produced ideas at all

The previous checkpoint concluded that RECOMMEND/opportunity modelling was "the
first genuinely unbuilt link". Tracing execution paths rather than trusting that,
the break is two steps earlier and much larger.

| Table | Written by | Read by | Rows |
|---|---|---|---|
| `signals` | `collect_watch_terms` | **nothing** | 0 |
| `ideas` | **`supabase/seed-demo.sql`** | `generate` | 0 |

`ideas` is the entry point of the entire generation pipeline. Its only writer in
the repository was a **demo seed file** — not a handler, not a route, not a
server action. So `generate` ran on its schedule, found nothing proposed, logged
"no proposed ideas to draft" and returned. Every day. The agent registry had said
so all along: *"Ideas are currently scored but never generated by a model."*

Building opportunity modelling on top of that would have been roofing a house
with no walls. Answering the audit questions directly: there is no opportunity
model, no opportunity scoring, no recommendation model, and no agent for either —
they are documentation only. `scoreIdeas` scores *ideas*, not opportunities.

**What was built instead.** `proposeIdeas` in `generation/ideaGenerator.ts` — the
caller `buildIdeaGeneratorPrompt` never had. It reads unconsumed `signals`, the
product brief, the voice, the real `brand_voices.mix_targets` and recent titles;
it proposes; and `proposeFromSignals` in `generate.ts` writes them as
`status = 'proposed'` with `ideas.source_signals` carrying the signal ids. That
column already existed, designed for exactly this.

**A model here, deliberately.** Turning "asked nine times" into "here is an angle
worth writing" is *writing*. The deciding stays deterministic: `scoreIdeas`
weighs mix debt and novelty, `selectIdeas` applies hard caps, the QC gates judge
the draft. A template that manufactured angles would be a second, worse idea
pipeline.

**Provenance is what was in the prompt, not what the model claims.** Asking a
model which of its inputs it used yields a confident answer and no evidence, so
the recorded ids are the ones that were actually in front of it — asserted by a
test that feeds a model claiming a different signal.

**No proposal without a signal, and therefore no spend.** The first version
called the model whenever no ideas were proposed, which is the *normal* state of
an idle product — a strategy-model call every day forever, reasoning about a
content mix with no new observation behind it. An existing calibration test
caught it by failing with a live `OpenAI 429`. It now returns having spent
nothing when there is no unconsumed signal. Signals are marked `consumed_at`
either way, so one unusable signal cannot re-spend on every future run.

**`topPerformers` is empty and says so.** `performance_scores` has no rows
because nothing has published. Supplying a fabricated top performer would put an
invented claim into the prompt that writes the next sixty days of content.

**Status: `implemented_partial`, not exercised.** No live model call has ever
been made — there are no credits. The registry entry was updated, and the Auditor
caught the divergence before anyone did: it reported `idea-generator` had left
the orphan list while the declaration still said `implemented_no_caller`. That is
the Auditor doing the job it exists for.

## 85. Operator evidence is `editorial` with a marked collector, not a new source

`signals` had one writer. An operator's find could become a single post through
`draftFind` and could never become *evidence*, so the idea generator (§84) only
ever saw recurring questions from watch terms.

`promoteFindToSignal` closes that. A find with the operator's reason becomes a
signal; a bare URL does not — the same gate `draftFind` already applies, because
without the reason there is nothing to say and a bare link would reach the idea
generator as though somebody had vouched for it.

**Two dead things were removed on the way.** `addFind` enqueued
`collect_signals` carrying `{ summariseFindUrl }`, and **nothing has ever read
that payload** — `collect_signals` fetches RSS feeds, which is why `finds.title`
and `finds.summary` are null on every row. The job did unrelated work on a
schedule that already runs every six hours. Separately, the insert used
`on conflict do nothing`, so pasting a URL and adding the reason afterwards —
the normal way this gets used — silently discarded the reason, leaving a find
that could never be drafted from.

**The source vocabulary is closed, and a real-database test is what found that.**
`signals_source_check` allows exactly `product_activity`, `changelog`,
`editorial`, `seasonal`, `trend`, `performance`, `submission`. The first draft
wrote `source = 'operator_find'` and was rejected on insert. A mocked test would
have accepted it and shipped.

So the source is `editorial` and the distinction lives in `raw.collectedBy =
'operator'`, where it is explicit and queryable. `watch.ts` writes no
`collectedBy`, so its absence reads as "not operator-supplied" rather than as a
missing field.

**Alternative considered:** extend `signals_source_check` with a new value. That
is a migration plus a vocabulary written in TypeScript and SQL at once — gotcha
1's exact shape — for a distinction `raw` already expresses. Rejected. If a
consumer ever needs to filter by collection method at the *source* level rather
than inside the payload, that is when the migration earns itself.

**Relevance is null, not a number.** `watch.ts` derives relevance from how often
a question recurred. A find has recurred once by definition, and inventing a
score would be a measurement claim with nothing behind it.

**Deduplication reuses the existing semantic**: a `not exists` guard on
`raw ->> 'findId'` over thirty days, exactly as `watch.ts` guards on
`raw ->> 'questionKey'`.

**The query is injected**, like `refreshDueTokens` and `disconnectAccount`, so
the test drives the real statement against a real Postgres. An earlier draft
re-typed the SQL into the test, which proves the copy works and nothing about
what runs.

## 86. The learning edge existed as a type and was never connected

`IdeaCandidate.historicalConversion` — "mean conversion of similar past
content" — has been part of the scorer since it was written, and `generate`
built its candidates without it. Every idea therefore scored on
`historicalConversion ?? 0.5`, whose comment reads "at cold start there is no
learning; 0.5 is the honest neutral".

It is the honest neutral, and it was going to stay 0.5 forever. Nothing would
have supplied it after the first publication either — the difference between a
cold start and an edge that never connects is invisible from inside the scorer,
because both look like 0.5.

`generate` now reads mean `conversion_score` per category from
`performance_scores` joined to `content_items`, and supplies it. **This changes
nothing today**: no rows, empty map, `undefined` on every candidate, neutral
still applied. That is the point — the edge is connected before the data
arrives, rather than being remembered afterwards.

Per category, not per idea, because that is the grain the field asks for and a
single post's score is noise at these volumes. `undefined` rather than `0` for
an unmeasured category: a zero is a *measured* failure and would bury every
category that has not published yet.

## 87. Paying twice for the same evidence, and the order that prevents it

`proposeFromSignals` ran: call the model → insert the ideas → mark the signals
consumed. If the insert threw — a constraint, a dropped connection — the signals
stayed unconsumed, `JOB_POLICY.generate` retried the job, and **the same signals
went to the model again and were paid for twice.**

That is exactly the duplicate-spend case an artifact cache was proposed for
(§78), and it needs no cache and no schema. It needs the right order: signals are
consumed the moment the money is spent, before anything is persisted.

**The trade is deliberate and asymmetric.** If persistence now fails, the
proposals are lost and the signals are still consumed. Losing an idea is
recoverable — a question that genuinely matters recurs, and
`collect_watch_terms` raises it again, which is what measuring recurrence over
thirty days is *for*. A spent credit does not come back.

Verified by fault injection at the real boundary: `proposeFromSignals` is given a
pool whose `insert into ideas` fails, and the test asserts the signals are
consumed, the model was called once, and a retry calls it zero more times.
Restoring the old ordering fails that test.

**This does not close §78.** The RecipeFix adaptation cache and its hourly spend
ceiling are still unbuilt, and still need a table and a policy decision. What is
closed is the one duplicate-spend path that existed in the new code, using
ordering rather than infrastructure.

## 88. Prompt input Halyard did not write

`buildIdeaGeneratorPrompt` interpolated signal summaries and past titles at full
length. A signal summary is assembled from a Reddit post title, or from the
sentence an operator typed into `/finds` — **neither is length-bounded at the
source**, and both land verbatim in a prompt paid for by the token. Twenty
signals of unbounded length is an input-cost explosion driven by whatever
somebody else wrote.

Capped at 300 characters per signal and 160 per title, the same reasoning that
already capped `productBrief` at 2,500. Truncated rather than dropped: a long
signal is still a real signal, and the first 300 characters of a question carry
the question. A test drives the builder with 20 signals of 2,000 characters each
and asserts the result stays under 30,000.

## 89. The execution proof, written before the run that proves it

X credits are unavailable, so the first genuine publication has not happened.
When it does it will be **one controlled post**, and it has to yield the whole
evidence chain in that single run — there is no second cheap attempt.

Rehearsal 6 is that chain, as an executable specification against the real
handler and a real database. One publication must leave behind: the provider's
post id, a `published_at`, the provider's reply kept verbatim in `raw_response`,
`needs_reconciliation` false, `publish_mode = 'direct'`, the account it was
routed to, a `content_items` row that agrees, and — the link that matters most —
a queued `collect_metrics` and `collect_comments` keyed on the publication id.

Without those last two the first real post produces no metrics and no comments,
and the entire learning half of the system stays empty **while looking like it
published successfully**. Disabling the enqueue fails the rehearsal.

The paired case is the 402 that actually happened on 2026-08-19: a refused
publication must enqueue nothing. Otherwise Halyard polls for metrics on a post
that does not exist, and an empty result there is indistinguishable from a post
nobody engaged with.

**This is a fixture, and it is not provider evidence.** Nothing here promotes X
publishing past `implemented`. What it buys is that every link is pinned now, so
a live run that deviates is immediately legible instead of being interpreted
after the fact.

An earlier draft of this rehearsal asserted the dedupe keys against a helper that
returned `''`, and `includes('')` is true of every string. It now asserts the
real publication id and that the id looks like one.

## 90. Approval did not survive an edit — it just didn't know that

`editItem` updated the body and **never touched `status`**. So an operator could
approve an item, edit the words, and the publish job already sitting in the queue
would send text **nobody approved**. The approval gate was never bypassed; it was
simply answered about a different post.

An edit now withdraws the approval: `approved` and `scheduled` demote to
`pending_approval` and `approved_at` is cleared. That also neutralises the queued
job without hunting for it — `publishHandler` returns at
`if (!['approved','scheduled','publishing'].includes(item.status))` before any
account lookup or network call — so re-approval is what re-arms it, which is the
correct sequence.

Editing a `publishing` or `published` item is refused outright. `publishing`
means a worker holds the claim and already read the body it is sending;
`published` means the platform has it. An edit in either case desynchronises
Halyard's record from what exists, which is worse than refusing.

**No versioning mechanism.** The existing status machine already expresses "a
human has not signed off on this", and a generalised approval-version system
would be a second way to say the same thing.

## 91. `pending_auth` published if it happened to hold a token

`publishHandler` refused `disabled` and `error`, diverted `draft_only`, and
checked for a missing credential. **`pending_auth` with a token fell straight
through and published.**

That is not hypothetical. `confirmConnection` writes the account as
`pending_auth` **with the sealed token** and only then runs `verifyCapabilities`
to move it on — so there is a real window in which an account holds a working
credential and has been verified for nothing.

Every other part of the system already said so: `resolveCapability` returns
`auth_required` for this state, and `accountStatus` reports it as not connected.
The publisher was the only component that disagreed, and it is the only one whose
disagreement reaches a platform. It now refuses, permanently — no retry resolves
an unauthenticated account.

Found by the adversarial suite, not by the individual gate tests, which is the
argument for having one: each gate was correct in isolation and the boundary had
a hole between them.

## 92. The adversarial approval-boundary suite

`apps/worker/src/approvalBoundary.test.ts` — nineteen tests that drive the real
`publishHandler` against a real Postgres and count outbound requests. A publish
that happens is the failure.

It attacks: five unapproved statuses; withdrawn approval; `pending_auth`,
`error`, `disabled`; `draft_only` escalation; an account degrading between
approval and execution; the kill switch before and during; routing redirection
via the job payload; cross-persona routing at the database constraint; permanent
failure on a missing credential; duplicate protection under manual re-enqueue and
under concurrency.

Two of those found real defects (§90, §91). The rest passed, which is worth
recording: the individual gates were right, and the value of the suite is that it
asks whether any *combination* of a valid token, a granted scope, a working
adapter and a QC-passed item can reach a provider without a human. It cannot.

## 93. Stills reached a platform with no gate having looked at them

Slice 5 asked whether the media path had §90's stale-verdict shape. It does not,
and what it has instead is worse.

`review_media` selected assets **through `renders` only**, examined the video,
and returned early when it found none — behind this comment:

> Images are covered by the existing visual gate at draft time.

**They are not.** No caller supplies `visual` to `runAllGates` — all four pass
`copy` and sometimes `claims` — which is precisely what the Auditor's
`gate.input_never_supplied` has been reporting all along. The comment pointed at
a gate that has never run.

Meanwhile `publish` sends `render_ids` **and** `attached_asset_ids`. So an image
the operator attached from the library reached a platform with **no gate of any
kind having examined it**, and an image-only item got no `visual` row at all —
which reads as "nothing wrong" rather than "nothing looked at".

`reviewStills` closes it. It builds a `MediaProbe` from `assets.width`/`height`
— already stored, no file downloaded — and runs the existing `runVisualQC`
against the platform's aspect ratio, passing the other stills as
`carouselSiblings` so the consistency rule can compare. An asset with no
recorded dimensions is reported as **unexamined**, never as passed, and drops
the gate to `warning`; the same rule §72 applied to retention.

**And the verdict is now recomputed when the media changes.** `attachAsset` and
`detachAsset` re-enqueue `review_media`. This *is* the §90 shape — the gate was
never bypassed, it was answered about a different set of files — but the repair
is re-examination rather than demotion, because the stills gate is cheap: it
reads two integers off a row. The dedupe key is only unique while a job is
queued or running, so a second attachment after the first review completes
enqueues a fresh one.

**Severity is unchanged and remains an operator decision** (§62, §74). A failing
still fails the item exactly as a failing render already did; nothing new blocks,
and nothing previously blocking was loosened.

## 94. The same gap, one branch over

§93 examined attached stills only in the **no-video** branch. `attached` was
loaded and then ignored when a render existed — so an item with a rendered video
*and* an operator-attached image examined the video and published the image with
no gate having looked at it. Exactly the defect §93 closed, reintroduced by the
shape of the fix.

`examineStills` is now shared by both paths, and the video branch folds the
result into the same `visual` gate: `examined` counts frames **plus** measured
stills, an unexamined still downgrades the gate to `warning` even when the video
passes cleanly, and a still with an error fails it.

Worth recording as a pattern rather than an incident. Both §93 and this were the
same mistake — a check placed on one side of a branch that both sides need — and
the second was made while fixing the first. The tell is a value loaded before a
branch and used inside only one of them.

## 95. PENDING OPERATOR DECISION — `visual`/`audio` on `runAllGates`

The Auditor's one remaining error, `gate.input_never_supplied`, is unchanged and
is **not** being resolved unilaterally. §62 decided to keep these inputs; that
decision stands until the operator revisits it.

**What has changed since §62.** §93/§94 established that the media measurements
genuinely happen where their inputs exist — `review_media` for renders and
attached stills, `tts` for audio — and that the comment claiming stills were
"covered by the existing visual gate at draft time" was false. So the inputs on
`runAllGates` are not a placeholder for an unbuilt measurement; the measurement
exists elsewhere.

**Option A — remove `visual`/`audio` from `runAllGates`.** `runAllGates` runs at
copy time, when no media exists, so no caller *can* supply them. Removing them
stops the aggregate from implying media coverage it cannot have. Reverses §62.

**Option B — retain them and require callers to declare `requires`.** The
mechanism already exists and is tested; an undeclared, unprovided input then
produces an honest non-pass instead of a silent pass. Preserves §62's future
unification. Costs a decision about *which* items must carry media QC before
approval, which is the quality-system policy question §62 declined.

**Recommendation: A**, because the second stage now demonstrably measures these
dimensions and a second place to express the same verdict is what allows them to
disagree. **Not taken.** Either option is safe today: media QC failures already
fail the item in `review_media`, so nothing currently publishes on the strength
of this gap.

## 96. A credential the redactor could not see

Auditing the logging paths before proposing any policy, as instructed. The
finding is not about `platform_requests` — that table still has no writer (§81).

**What actually persists text that could carry a credential:** `jobs.last_error`
(2,000 chars), `social_accounts.last_error` (500, rendered on `/accounts`),
`publications.error`, `notifications.body`, and every Sentry event. `agent_runs`
stores `input_ref`/`output_ref` — references, not payloads — which is a
deliberately narrow design and holds up.

**The gap.** `scrubEvent`/`scrubString` is a real primitive and is live in
Sentry's `beforeSend`. But `SENSITIVE_KEY` inspects **object keys**, and the
value patterns match credentials with a recognisable shape — `Bearer …`, a JWT,
`sk-…`, a Postgres URL. **None of them sees `?access_token=EAAGm0PX…`**, and the
Instagram adapter puts exactly that in the URL of every GET it makes, because
Meta's Graph API takes the token as a query parameter rather than a header. A
Meta token is a long opaque string with no prefix, so nothing matched it.

Reachable via any error whose message or cause quotes the URL — undici does this
— which then goes to Sentry in the clear and, before this change, into
`jobs.last_error` too.

**Two fixes, both reusing the existing primitive rather than adding another.**
`scrubString` now redacts credential-bearing **query parameters by name**
(`access_token`, `client_secret`, `code`, `code_verifier`, `signature`, …),
because the value is by definition unrecognisable. And `scrubString` is now
applied at the **database** boundary — `Poller.fail`, the account error write,
the publication error write — not only on the way to Sentry.

The parameter name is kept (`access_token=[redacted]`) so the row stays
diagnostic, and `state=` is deliberately left alone: over-redacting a log costs
debuggability, under-redacting it costs a credential.

**Nothing had leaked.** Nine stored job errors, zero matching a credential shape.
This closes the boundary before it mattered rather than after.

**No policy invented.** Retention (7 days for `platform_requests`, indefinite for
`jobs.last_error`) and whether request/response bodies may ever be persisted
remain open and are recorded as operator decisions — this slice changed what may
appear in a log, not how long logs are kept.

## 97. A flake that was gotcha 7, again

`daily-path.spec.ts` — "rejecting with a reason stores it as a negative
example" — failed once in a full run and passed in isolation. Not caused by the
redaction work; a pre-existing race.

`rejectItem` writes `status = 'rejected'` first and appends to
`brand_voices.anti_examples` in a **later statement of the same server action**.
The test polled until the status changed, then read `anti_examples` immediately —
so it read while the append was still in flight. It passed on an idle machine and
failed under load.

This is gotcha 7 in `CLAUDE.md` verbatim: poll for the value the assertion
actually needs, not for an earlier one that happens to arrive first. The poll now
targets the anti-example.

Recorded because the gotcha has now cost time three times, and each instance
looked like a different problem — a flaky test, a slow machine, an unrelated
change. The tell is a poll on one value followed by a bare read of another
written by the same action.

## 98. PENDING OPERATOR DECISION — two Meta scopes reach no code, not one

The permission-to-code-path audit mapped every Graph endpoint
`instagram.ts` calls to the scope it exercises. Ten endpoints, five scopes
covered. Full table in `PLATFORM_COVERAGE.md` §9.

**`pages_read_engagement` has exactly the same status as `business_management`**
— requested at `oauth.ts:129`, granted on 2026-08-19, and referenced by nothing
else in the repository. It had never been flagged; the previous version of §9
named only `business_management`. Two scopes, one noticed.

**What the successful live connection proves, and does not.** Connection,
identity resolution and the self-test succeeded with **all seven scopes
granted**. That demonstrates the flow works and isolates nothing about which
scopes were necessary, because none was withheld. This is `granted` being
mistaken for `exercised` — the distinction the whole capability model exists to
hold — and the earlier §9 wording ("succeeded without any code path exercising
it") was right about `business_management` and silently incomplete.

**What this repository cannot establish.** Whether Meta's `/me/accounts` requires
`pages_read_engagement` in practice is a provider fact. Meta has moved Page-read
requirements between API versions, and no amount of reading this codebase settles
it.

**The experiment that would.** Reconnect `@recipe.fix` with the scope withheld
and observe whether `/me/accounts` still returns the `instagram_business_account`
edge. That is one OAuth round trip, costs nothing, and needs no App Review — but
it is an operator action against a live account, and a failed reconnect leaves
the account needing another.

**Recommendation: remove both**, on the evidence that no code path reaches
either. **Neither removed.** Changing a requested scope has App Review
consequences and is not a decision to infer.

**Made durable rather than only written down.** `metaScopes.test.ts` asserts every
requested scope either maps to a call site that still exists in `instagram.ts`,
or is named in `KNOWN_UNEXERCISED` with a reason. Adding an eighth scope fails the
suite; deleting a call site while keeping its scope fails it too. Both directions
are tamper-verified. The next scope cannot arrive unnoticed the way this one did.

## 99. The agent registry is accurate — and both orphan scans are not

All 22 agents traced against actual callers. **No drift found.** The registry's
declared statuses match the code, including the two that look wrong from a naive
scan.

**Two false positives, both §81's lesson again.**

`take-drafter` and `take-strengthener` have no caller outside their own file and
are declared `implemented_partial`. That looks like drift and is not:
`runTakeLoop` calls both from inside `dailyTake.ts`, and `runTakeLoop` is called
by `take/actions.ts`. An internal caller with a reachable outer function is a
real caller.

`rejection-clusterer` is declared `implemented_no_caller`, and a symbol scan
finds a hit — in `packages/audit/src/fixtures/phantom.ts`, which is a fixture the
Auditor uses to test itself. A fixture is not a caller.

So a symbol scan must exclude the defining file's own module graph, test files,
**and** fixtures, and must still be read by a person. Recorded because this is
the third time a scan of this shape has produced a confident wrong answer (§78's
27 flagged, §81's correction, and now this). The Auditor's own
`audit.test.ts` already pins the orphan list; that remains the durable check, not
an ad-hoc scan.

## 100. Producer/consumer map, table by table

A systematic pass over all 65 tables, separating `insert` from `update` — because
a table that is only ever updated has no producer, which a combined "writes"
count hides. Findings verified individually, not taken from the scan.

**Consumer and mutators, no producer.** `rejection_clusters` is `SELECT`ed by the
dashboard and `UPDATE`d by accept/dismiss actions, and **never inserted** — its
only writer would be `clusterRejections`, the declared orphan. The dashboard
renders the section behind `clusters.length > 0`, so an operator sees nothing
rather than an empty promise. Correct as it stands; the prerequisite (a body of
rejections) genuinely does not exist yet.

**Producer, no consumer.** `comment_replies` is inserted by `inbox/actions.ts`
and read by nothing. Its columns — `was_ai_drafted`, `was_edited`,
`latency_seconds` — are learning substrate: did the operator use the draft or
rewrite it, and how fast did they answer. It is being collected correctly and
consumed by nothing, which is consistent with LEARN being unexercised rather than
a defect.

**Read paths for data that cannot exist.** `compose_sessions`, `subscribers`,
`voice_lexicon` are each `SELECT`ed in exactly one place and never written.

**No code at all.** `product_artifacts`, `shipped_features`, `submissions`,
`connector_calls`, `format_cadence`, `hook_experiments`. Note that `submissions`
is *not* the table behind `/submissions` — that page uses `review_submissions`,
which is live. The bare `submissions` table is unreferenced.

None of these is fixed here. Each is either a genuine prerequisite gap (a
producer whose inputs do not exist), or dead schema whose removal is a migration
and a decision. Recorded as a map so the next slice can pick from evidence rather
than from a table listing.

## 101. A learning signal that recorded the opposite of what happened

`comment_replies` is written on every reply and, per §100, read by nothing. Its
columns are the only record of whether the reply drafter earns its place:
`was_ai_drafted`, `was_edited`, `latency_seconds`.

`was_edited` was `comment?.suggested_reply !== body`. For any comment the drafter
has never run on, `suggested_reply` is **null** — so `null !== body` is true, and
**every hand-written reply was stored as an edit of a draft that never
existed.** Editing is only meaningful relative to something; no draft, no edit.

Fixed to `suggestion !== null && suggestion !== body`.

**The read path is the other half.** `getReplyHistory` aggregates the three
columns and the inbox renders them — replies sent, how many had a draft, how many
of *those* were changed, and the median latency. The ratio is measured against
drafts rather than against all replies, because mixing those denominators is how
"the drafter is useless" gets concluded from two replies typed from scratch.
Median rather than mean, so one reply sent a week late cannot move it. Null
rather than zero when nothing carries a latency.

**Worth recording how nearly this was mis-tested.** The first tamper — reverting
`was_edited` to the buggy expression — **passed**. The aggregate counts
`was_ai_drafted and was_edited`, so a hand-written reply flagged as edited never
reached the ratio anyway. The read side was already immune; the *stored column*
was still wrong, and any consumer reading `was_edited` on its own — the obvious
thing to do with a column called that — would conclude the operator rewrites
everything.

So the tests now assert the stored column directly as well as the aggregate, and
the tamper fails. A test that only exercises the reading of a value cannot prove
the writing of it.

## 102. The three read-only tables, classified

§100 flagged `voice_lexicon`, `compose_sessions` and `subscribers` as read in
one place and written nowhere. Traced individually, they are three different
things, and only one needed a change.

**`voice_lexicon` — working as designed.** It has 8 rows: `supabase/seed.sql` is
the producer, which the scan missed because it only walked TypeScript. `tts.ts`
reads it to normalise a script before synthesis, and an empty lexicon means "no
custom pronunciations", not a broken assumption — the normaliser simply
substitutes nothing. What *is* deferred is the feedback half its own comment
describes: "a mispronunciation caught by the gate can be corrected on the next
synthesis". Nothing writes an entry from the audio gate, and `hit_count` is
never incremented. Category **C**, deferred, not a defect.

**`subscribers` — an entire deferred feature, correctly guarded.** There is no
signup path anywhere, so it can never be non-empty. The important question was
whether `send_newsletter` degrades safely, and it does: `sendNewsletter` throws
`No confirmed subscribers to send to.` before any provider call, so the
newsletter is recorded `failed` rather than `sent`. A newsletter delivered to
nobody is **not** marked sent — the empty-state-as-success trap this codebase
keeps finding is already closed here.

Worth stating plainly: `draft_newsletter` is scheduled weekly, `newsletters` has
no UI at all, nothing references `send_newsletter` from the web tier, and there
is no audience-acquisition path. The whole newsletter capability is server-side
and unreachable by an operator. It spends **no** model credits — the drafter uses
no LLM — so it is dormant rather than costly. Category **C**. Not built out here:
that is a product decision about whether Halyard runs a newsletter at all.

**`compose_sessions` — a UI implying a control that does not exist.** The compose
page renders "Saved conversations" and, when empty, said *"Nothing saved yet."*
That tells the operator they have not saved one. Nothing *can* save one: the page
is the only reader and there is no writer anywhere. The list is empty by
construction, not by circumstance.

Fixed at the surface rather than by inventing a writer: it now says conversations
are not saved yet and that queued drafts survive while the conversation does not.
The same rule the legal pages follow (§64, §93) — a surface must not imply a
control the product does not have — and `e2e/compose.spec.ts` pins it, including
that the old wording is gone.

**Method note.** The §100 scan walked only TypeScript, so a table whose producer
is `seed.sql` looked producerless. Any future producer/consumer scan has to
include SQL seeds and migrations before a table is called orphaned.

## 103. The scheduled-job audit — no new defects

All 13 scheduled kinds traced as execution paths: `refresh_tokens`,
`detect_release`, `capture`, `mark_stale_assets`, `collect_app_store`,
`collect_watch_terms`, `collect_signals`, `collect_reviews`, `draft_newsletter`,
`reconcile_schedule`, `verify_feature`, `score_performance`,
`collect_product_evidence`.

**The expensive-no-op case does not exist.** The two jobs that can open a browser
both guard first. `verify_feature` selects the due claim and returns —
`feature_claims` is empty, so every six-hourly run is one query — before any
`chromium.launch()`. `capture` resolves the flow and the product first, and its
weekly `verifyOnly` run launching a browser *is* the work: proving the selectors
still resolve is the point, not a side effect.

**The LLM-spend case does not exist either.** `collect_product_evidence` is plain
HTTP and chains `build_product_brain` — five model calls — **only when something
was actually collected**, which migration 0028 already established and the
handler honours. `draft_newsletter` uses no model at all (§102).

**"Enqueue work nobody handles" is already structurally impossible.**
`handlerCoverage.test.ts` asserts all four directions: every scheduled kind has a
handler, every handler has a policy, every handler is in `JOB_KINDS`, and every
declared kind is either handled or on an **exact** knowingly-unhandled list
(`digest_email` alone). It exists because `collect_signals` sat on the schedule
with no handler for the life of the system, accumulating thirteen jobs over
seventy-five hours without erroring. Nothing further is needed here.

**Currently-empty inputs, each with a legitimate producer.** `feature_claims`
(produced by `explore_product`), `watch_terms` (by the `/finds` UI since §83),
`assets` (by `render`), `content_items` (by `generate`). A job waking against an
empty source is the correct behaviour when the source can legitimately fill.

**Result: no defects found, and nothing changed.** Recorded because an audit that
finds nothing is a result, and because the next person to ask "are the scheduled
jobs safe?" should not have to re-derive it. The two known dormant cases
(`draft_newsletter` §102, `purge_request_logs` §81) remain documented and
harmless — neither spends anything.

**What is not covered by any test**, and is the honest limit here: nothing
asserts that a scheduled job's input *can* become non-empty. That is a semantic
question about product intent, not a structural one, and §83/§100/§102 show it
takes a human read — twice producing a confidently wrong answer from a scan.

## 104. A workflow that dead-ended at its last step

A reachability scan of all 77 server actions against every `.tsx`, `.ts` and
E2E file found three with **zero references anywhere**. Two of them are the end
of the founder-take workflow.

`approveTake` and `discardTake` are complete, correct server actions —
`approveTake` inserts a `content_items` row with the founder persona, the `take`
subtype and `pending_approval` status, routed to the founder account. Neither was
referenced by a page, a component or a test.

So an operator could speak a reaction, watch it fact-checked, read the draft
Halyard wrote from it — and then had nothing to click. The draft rendered with no
controls beneath it. The whole `/take` feature produced output that could not
leave the screen.

Wired to the existing actions; no new behaviour invented, because both actions
already defined it. `e2e/take.spec.ts` covers both ends, and the assertion that
matters most is that **approving a take does not publish it**: it arrives in the
queue as `pending_approval` and every gate from §90/§92 still applies. "Send to
queue" is exactly the phrase an operator would read as "post it", so the copy
says otherwise directly.

Tamper-verified: removing the controls fails all three tests.

**The third orphan is not a dead feature.** `shareTokenFor` is a two-line server
action wrapping `extractShareToken`, which is called directly in
`queue/[id]/page.tsx` and `destinations/router.ts`. The wrapper is redundant, not
the capability. Left in place — deleting it is a trivial cleanup with no
evidence-backed benefit, and category D deletions need better reasons than tidiness.

**Method note.** The scan checked `.tsx` first and found three candidates; two of
them survived a wider check across `.ts` and the E2E suite. §99 and §102 each
produced a wrong answer from a scan that was too narrow, so the wider pass ran
before anything was touched — and this time it changed nothing, which is how a
methodology fix is supposed to look.

## 105. Every newsletter would carry an unsubscribe link that cannot work

The reverse reachability audit traced all 14 API routes and both public page
groups. Every internal route has a real caller; the external-entry routes —
`/api/oauth/[platform]/callback`, `/api/auth/callback`, `/api/webhooks/meta`,
`/api/cron/[task]`, `/r/[id]`, `/l/[slug]` — are called by providers, the
scheduler or a browser, and correctly have no repository caller.

**One referenced route does not exist.** `send_newsletter` builds
`${newsletter.web}/u/${newsletterId}` and `renderNewsletter` embeds it in every
email, HTML and plain text: `Unsubscribe: …`. There is no `/u/` route in
`apps/web/src/app`. Every newsletter Halyard sent would carry a dead unsubscribe
link.

**And the URL could not work even with a route.** It is built from the
**newsletter** id, not the subscriber's. The link identifies which issue was
sent, not who to unsubscribe — so the endpoint would have no way to know whose
`subscribers.unsubscribed_at` to set. This is not a missing file; it is a link
that cannot do its job by construction.

**Currently unreachable, and that matters.** Per §102 the newsletter is dormant:
no signup path, so `subscribers` is always empty; `sendNewsletter` throws before
any provider call; nothing in the web tier triggers `send_newsletter`; there is
no newsletter UI. No email can be sent, so no broken link can reach anyone. **No
legal page claims an unsubscribe capability**, so nothing published is untrue.

**Not built.** Making the link work needs a subscriber-scoped token — a design
decision — and building it would be activating a dormant feature, which the
operating rules forbid.

**What this changes is the newsletter decision.** §102 recommended leaving it
dormant on the grounds that it is harmless. That recommendation now has teeth:
activating it without first building subscriber-scoped unsubscribe would ship
bulk email with a non-functional opt-out, which is a legal exposure rather than a
bug. Recorded against the pending newsletter decision as a hard prerequisite.

**Clean on the other axes.** No always-disabled controls (the one conditional
`disabled` is `placed.length === 0`, which is correct), no `href="#"` dead links,
no UI invoking a stale action name — §104's scan already covered the reverse
direction.

## 106. A percentile computed over nothing, fed into learning

The learning loop traced as one graph: `post_metrics` → `scorePosts` →
`performance_scores` → `historicalConversion` → `scoreIdeas`, alongside
`hook_variants` → `loadHookHistory` → `scoreVariant`, and
`comments` → `comment_replies`.

**The provenance links hold.** `content_items.idea_id` is populated by
`generate`, so published content traces back to the idea that caused it.
`comments.publication_id` traces a comment to its post and onward to the item and
the idea. The hook a post used is derivable through
`hook_variants.content_item_id` where `selected = true`, which is exactly the
join `loadHookHistory` makes.

`content_items.hook_variant_id` is written and read by nothing — but it is a
redundant denormalisation of that same link, not a broken path. Left alone;
category D deletions need better reasons than tidiness (§104).

**The defect is in what `conversion_score` stores.** With no attribution
anywhere, `activatedPerThousand` is 0 for every post and
`percentileRank(0, [0,0,0])` is **0.5** — ranking zeros against zeros produces a
confident-looking middle. That was written to `performance_scores.conversion_score`.

It is harmless *today*: the weight redistributes to zero, every value is
identical, and §86's average of 0.5s equals the `?? 0.5` neutral. It stops being
harmless the moment attribution is **partial** — §86 averages `conversion_score`
per category into the idea scorer, and an average mixing real percentiles with
synthetic 0.5s is a number with no meaning being treated as evidence. That is the
failure this codebase keeps finding, one step before it happens.

Now null, which §68 established for exactly this: unmeasured is not zero, and it
is not the median either. The read side already filtered
`where conversion_score is not null`, so it was waiting for this.

An existing test asserted `conversionScore === 0.5` — documenting the synthetic
value rather than an invariant, the same shape as §84's stale assertion. It now
asserts null and says why it changed.

Tamper-verified at both levels: the in-memory score and the persisted column,
with the marker checked before and after restoration (§104's process lesson).

## 107. The approval gate was a public endpoint

**Ten server actions had no `requireOperator()`**, among them `approveItem` and
`publishNow` — the approval gate and the direct publish trigger. Also
`markManuallyPublished`, `rejectItem`, `editItem`, `regenerateItem`,
`rescheduleItem`, `retryRender`, `buildLaunchPlan`, `shareTokenFor`.

**Why the existing guards did not cover it.** A server action is a public POST
endpoint. `(dashboard)/layout.tsx` calls `getOperator()` and redirects to
`/signin`, but a layout guards **rendering** — it does not run for an action
invocation. `middleware.ts` sets a pathname header and does no auth. So the
protection an operator would reasonably assume from "it is behind the dashboard"
did not exist for the actions themselves.

This is the boundary §90 and §92 exist to hold, bypassed **at the transport layer
rather than the logic layer** — which is precisely why the adversarial suite could
not see it. Every test there attacks `publishHandler` and the state machine, and
all of them were right. The hole was one layer up, in who is allowed to ask.

Exploitation needs the action's build-time id, which is not published — but that
is obscurity, and the ids are present in the served client bundle and flight
payloads. Halyard's own claim is that nothing publishes without an explicit human
action, "enforced in code rather than policy". This was policy.

Fixed by adding `await requireOperator()` as the first statement of each, the
pattern the other 67 actions already followed.

**Made durable.** `serverActionAuth.test.ts` reads every file marked
`'use server'` and asserts three things: that it finds more than sixty actions
(non-vacuity — a regex that stopped matching would report a clean sweep of zero,
the §76 trap), that every action contains `requireOperator`, and that the check
appears **before** the first statement touching state. Position matters: a check
after the write has happened is not a check.

Tamper-verified by removing the guard from `approveItem` — the marker was
confirmed present before the run and absent after restoration, per §104's
process lesson.

## 108. Two runs, one set of signals — and a safety net that cried wolf

§87 closed the double-spend window for **retries** by consuming signals before
persistence. **Concurrency was still open.** `generate` is not worker-scheduled —
it runs from the web cron and from `regenerateItem` — so two runs for one product
can overlap, and a plain `select … where consumed_at is null` lets both read the
same rows and both send them to the model.

The claim is now the read: an `update … where id in (select … for update skip
locked) returning`. Postgres evaluates the predicate and writes atomically, so a
second run in flight sees them consumed and takes none — the same
claim-by-writing the job poller already uses for jobs.

**Released when the model call never completes.** Claiming without releasing
would drain every signal on the first run while there are no LLM credits, and
they would be gone by the time credits arrived — which is exactly the state
Halyard is in. So the `catch` restores `consumed_at = null`, and only that case.

The two failures want opposite orderings — a retry must not resend, a concurrent
run must not read — and claiming in the select satisfies both. Tamper-verified:
reverting to a plain select fails four tests, including one that runs two
proposals simultaneously and asserts the model was called once.

### The SQL validator produced a false positive

Adding this surfaced a flaw in §77's net. The extractor matches backtick
template literals, and a **doc comment** quoting SQL in backticks looks
identical — it reported `apps/worker/src/handlers/generate.ts:718 [42703] column
"…" does not exist` for a sentence of prose.

Fixed in the extractor rather than the comment: comments are blanked before
scanning, preserving line numbers so `file:line` still points at the real line.
A false positive in a safety net is worse than a gap — it trains the next person
to disbelieve the net, and this one would have recurred on any comment that
quotes a query.

## 109. A feed's description element is not always a description

The Daily Take rendered a paragraph under every Hacker News headline reading
`Article URL: https://… Comments URL: https://… Points: 180 # Comments: 82`.
Found by looking at a screenshot, not by reading code — every layer was behaving
correctly and the result was still wrong.

HN has no summary to give. Its `<description>` is a block of link markup, and
`stripHtml` faithfully turned that into text. Nothing was broken; the field was
simply being presented as something it is not.

**Discarded in the parser, not hidden in the page.** `summary` is nullable, the
Daily Take already renders nothing for null, and the idea generator prompt and
signal clustering read the same column — a page-level fix would have left the
noise in the two places nobody would look at.

**Two conditions, both required.** URLs must exceed half the text *and* what
remains must contain no run of four consecutive words. Either alone is wrong:
the clause test by itself discards `Tooling for evaluation`, and the URL test by
itself discards a real one-line summary that cites a long link. Together they
match a metadata block and nothing else — the three existing fixtures, including
two summaries of three words, were left untouched deliberately as the proof.

Rows already ingested keep their old summary (`on conflict … do nothing`, which
is right — re-polling must not overwrite `relevance` or `status`). No migration:
`rss_items` carry `expires_at` and the page already filters on it, so they age
out. Tamper-verified: relaxing the gate fails exactly the new assertion.

## 110. Every published link pointed at localhost

`HALYARD_PUBLIC_URL` appeared **once in the entire repository** — as the
left-hand side of `process.env.HALYARD_PUBLIC_URL ?? 'http://localhost:3200'`.
It was in no `.env.example`, no deployment config, and no document, so in
production it is unset by construction.

That value is not a preview. `generate` writes it to `content_items.link_url`,
which is the link that goes out in a real post. No QC gate reads `link_url`, so
it would have passed all four. On X it is also the expensive shape: a post
carrying a link bills ~$0.20 against ~$0.015, so a misconfigured deploy pays
thirteen times over to publish a link no reader can open.

**Generation fails rather than attaches a dead link.** The alternative — drop
the link and publish anyway — changes what goes out, and that is Isaac's call,
not a handler's. A `PermanentJobFailure` names the variable, stops before
anything is drafted, and costs nothing. In development the localhost default
stands, gated on `NODE_ENV !== 'production'`, matching `devBypassAllowed`.

Empty is treated as unset, not as a value: `.env.example` ships `KEY=` with a
trailing comment, dotenv parses that to `""`, and `??` does not fall back on an
empty string — gotcha 3, which broke OAuth on every fresh clone, applies here
verbatim. The variable is now defined in `.env.example` as well.

`publicOrigin` in the web tier had this right all along and said so in a
comment. The worker did the opposite. Two answers to one question, and the
wrong one was on the path that publishes.

## 111. The container healthcheck could not fail

    HEALTHCHECK … CMD node -e "process.exit(0)"

with a comment above it reading "this healthcheck is the container's own view of
the same fact" — the fact being the sixty-second heartbeat. It read no heartbeat.
It exits zero for as long as the image can start node, which a worker whose loop
wedged an hour ago does perfectly well.

Railway honours neither Docker `HEALTHCHECK` nor any `healthcheckPath` we set,
so nothing was relying on it. That makes it worse, not better: an inert check
that claims to detect a dead worker is a false assurance sitting in the file
where someone would go to add a real one.

**Made true rather than deleted.** The poller now touches
`HALYARD_LIVENESS_FILE` on the same beat, and the check reads its mtime with a
three-missed-beat threshold matching `--retries=3`. Written *after* the database
insert, so a worker that has lost the database goes unhealthy too — liveness
that ignores the dependency the worker exists to use is the same lie in a
smaller font.

Opt-in by environment variable, set only in the Dockerfile, so tests and local
runs touch no disk. The command itself was exercised in all three states before
being committed to the file — fresh exits 0, stale exits 1, missing exits 1 —
because the thing being replaced was never run even once.

## 112. Three colour tokens that did not exist

`text-bad` was used for agent-run error text in two places and a Brain nav
state in a third. There is no `--color-bad`, so Tailwind emitted no rule and the
error rendered in body ink — proven in the browser, not inferred: the computed
colour of `p.text-bad` was `rgb(42,35,32)`, identical to `body`.

`bg-accent` was worse. It sat on two buttons that also carry `text-white`, one
of them **"Post it now"** — the publish trigger. No background plus white text
is an invisible label on the most consequential control in the product.

`bg-paper` was used 45 times, on inputs and selects, and rendered transparent
everywhere.

None of this could fail: an undefined utility typechecks (it is a string),
lints, builds, and leaves the element in the DOM, so every selector-based test
passes. Only a screenshot or a computed-style read can see it.

**Fixed by naming the intent, not by deleting the classes.** `bad` → `danger`
and `info` → `primary` (the failed/running cards on `/brain` had left borders
that drew nothing, so a failed card looked exactly like a healthy one);
`accent` → `primary`, matching the `bg-primary … hover:bg-primary-dark`
convention used by every other primary button; `paper` declared as `#fdfbf7`,
which is what those controls already looked like on a card, so declaring it
changes nothing there and gives controls on `canvas` and `sunk` the lift the
class was asking for.

**The guard matters more than the fix.** `apps/web/src/lib/designTokens.test.ts`
scans source for colour utilities and asserts the colour half names a declared
token. It found `accent` and `paper` on its first run — after `bad` had already
been fixed by hand, which is exactly the argument for having it. Tamper-verified
with a `text-nonexistent`.

## 113. The palette missed AA almost everywhere, by a little

An axe pass over 45 routes at two widths reported 846 contrast violations on
desktop and 614 on phone. The instinct is to reach for an exemption; the numbers
say otherwise. Measured through axe rather than assumed, every token was a *near*
miss: muted 4.09–4.45 against 4.5, good 4.23, warn-ink 4.36.

Darkened by the smallest amount that clears 4.5 against the worst background
each one appears on — muted `#7a6e66`→`#736760`, good `#4f7a52`→`#4c754f`,
warn-ink `#8a6512`→`#876312`. All three are invisible side by side and carry no
design tradeoff. `danger` already passed at 5.37 and was left alone.

Two usages were fixed rather than tokens. `text-muted/70` on the nav group
labels measured 2.73 — opacity applied to a colour that was already at the
limit. And `/templates` dimmed the whole card of a disabled template to
`opacity-60`, which dropped its `disabled_reason` to 2.23: the one thing an
operator needs to read was what the styling hid. The card already carries a
`disabled` badge, so the dimming was a redundant second cue that cost the first.

Result: 846 → 231 and 614 → 119.

**What is left is one decision, not a hundred defects.** Every remaining
violation involves `--color-primary` `#c4714a` — 3.13:1 as text on its own tint,
3.49 on surface, 3.61 behind white on a button. Fixing it means darkening the
brand orange to roughly `#9e5b3c`, which is a visible change to how Halyard
looks, so it is Isaac's call and not one to make quietly at 3am. The one-line
change is `--color-primary` in `globals.css`; nothing else needs to move,
because a single darker value satisfies both the text and the button case.

`e2e/accessibility.spec.ts` allows contrast violations **only** where the
measured colour is that exact hex. Any other pair that starts failing is a new
defect and fails the suite. That is a bounded exception, not a suppressed rule.

## 114. A table you can only scroll with a mouse

Four wide tables — accounts, analytics, brain evidence, hooks — sat in
`overflow-x-auto` containers that were not focusable. A mouse drags them
sideways; a keyboard has nothing to put the caret on, so every column past the
fold simply does not exist. It only appears at narrow widths, which is why a
desktop pass never saw it.

Encoded once in `Card` as a `scrollLabel` prop rather than sprinkled across nine
call sites, so the next wide table gets it by asking for it. The label is
required rather than optional: `role="region"` without an accessible name is
announced as an unnamed landmark, which is worse than no landmark.

Also on this pass: `/signin` had no `main` landmark, `/submissions` had five
`<select>`s and two inputs labelled only by placeholder, and `/agents/runs`
scrolled horizontally on a phone because a long run error had nothing to break
on. `e2e/accessibility.spec.ts` asserts all of it across 13 routes at two
widths; tamper-verified by removing one `aria-label`.

## 115. The rejection loop had a consumer and no producer

The dashboard reads the top three surfaced rows of `rejection_clusters`.
`acceptCluster` promotes one into `products.content_rules.operator_rules` and
writes an audit entry. `dismissCluster` suppresses it for thirty days. All of
that works.

**Nothing had ever inserted a row.** An operator could reject the same thing
thirty times and Halyard would keep writing it, and the screen would keep saying
there was nothing to learn.

And the far end was broken too: `operator_rules` was written by exactly one
statement and read by *nothing*. Generation reads `content_rules` for
`forbidden_claims` and `banned_phrases` and never for the rules the operator
accepted. So even a hand-inserted cluster would have changed no output —
accepting a pattern moved a row's status and nothing else.

**Both ends built.** A `cluster_rejections` job kind (added to `JOB_KINDS` and
`jobs_kind_check` together, per gotcha 1), a handler, and a daily per-product
schedule. `copywriterDontRules` merges accepted operator rules into the
copywriter's DO NOT list, de-duplicated, voice rules first.

**Deterministic, and deliberately not a model call.** `clusterRejections`
matches rejection reasons against known complaint vocabulary; that is the whole
judgement and it belongs in code. `inferRejectionPattern` exists for groups
matching no known pattern and is *not* called — wiring it in would make the one
loop that closes depend on credits Halyard does not have, and a named pattern
with no rule attached still tells the operator what they keep rejecting.

**Re-running must not undo a decision.** Clusters are a view over current
rejections, so a run replaces the surfaced set — but the rejections behind a
decided cluster are still in the table, so a naive recompute would re-ask
tomorrow, forever. A pattern is skipped while a decision stands: `accepted`
permanently, `dismissed` until `dismissed_until`, which honours `dismissCluster`'s
own stated intent that a pattern dismissed once may be worth acting on after
another ten rejections. Done as `insert … select … where not exists` so the
check and the write are one statement.

Nine database tests, tamper-verified. The Auditor independently agreed: the
orphan list, which read `['rejection-clusterer']`, is now empty.

## 116. "Blocked" was doing the work of "untested"

`auto-clip` is registered `blocked` because Halyard ingests no long-form
footage, so nothing can call it. That is a real prerequisite and ingestion is a
product decision, not missing plumbing — it stays blocked.

But it had `acceptanceTests: []`, and the status note was quietly covering for
that. Almost none of the agent is the model: the duration bounds, the strength
floor, the overlap resolution and the ffmpeg arguments are all deterministic
code, and all of it was unasserted. Sixteen tests now cover it with fixtures and
a stub model — including that a clip running past the end of the recording is
clamped rather than discarded as too long, which would have silently lost usable
clips the first time anyone did feed it footage.

No live model call has been made and none is claimed. The registry says so.

## 117. The newsletter's opt-out was a 404 that identified nobody

Two independent failures in one link. The send handler built
`${web}/u/${newsletterId}` — the *newsletter* id, identical for every recipient,
so a click could not have said who to unsubscribe even if it had resolved. And
there was no `/u/` route at all, so it resolved to nothing.

The design had been right once. `draft_newsletter` renders the footer as
`/u/{{unsubscribe}}`, a placeholder plainly waiting for per-recipient
substitution. The send path ignored it and re-rendered with an id instead.

**Sending stays dormant**, as instructed: `send_newsletter` is on no schedule,
nothing enqueues it, and it refuses without an approved newsletter and both
`RESEND_API_KEY` and `NEWSLETTER_FROM`. This is the subsystem being finished,
not switched on.

### What the token had to be

Per-subscriber, unguessable, and **not derivable from the email address** — a
derived token would let anyone unsubscribe anyone. 32 random bytes, hex,
generated in the column default so a subscriber cannot exist without one, and
uniquely indexed because the whole scheme rests on no two sharing one.

### The batching had to go

The transport BCC'd a hundred addresses per call. That is efficient, and it
cannot carry a working opt-out: one body cannot hold a different link per
recipient. The batching is what gives way, because the link is what makes bulk
mail lawful rather than merely possible.

BCC also existed to stop the subscriber list becoming visible to every
subscriber. Sending individually keeps that property for a better reason — each
message has exactly one recipient and no `bcc` at all.

`List-Unsubscribe` and `List-Unsubscribe-Post` are now set per message
(RFC 8058), which is what puts the native one-click control in Gmail and Apple
Mail. A recipient with a blank unsubscribe URL is **refused rather than sent to**:
a message with no way out is the one failure that cannot be corrected after the
fact. One bad address no longer aborts the run, but `recipientCount` counts what
the provider accepted and `failures` carries the rest, so a mostly-failed send
cannot read as a clean one.

### GET does not unsubscribe

Mail clients, security scanners and link previewers fetch every URL in a
message. An unsubscribe that happens on fetch removes people for opening their
mail. So GET asks and the button posts — except for a provider's one-click POST,
which is already a person acting on their client's own control.

Both verbs answer at one URI because RFC 8058 requires it, which is why this is
a route handler rather than a page. Tamper-verified: making GET perform the
unsubscribe fails exactly the test that says it must not.

### Still required before a single mail goes out

A Resend account and verified sending domain, `NEWSLETTER_FROM`, and Isaac's
decision that the newsletter should exist at all. None of that is engineering.

## 118. A scanner that stopped seeing the file it was written for

While narrowing §112's token scan to avoid a false positive on CSS, the scan
quietly stopped matching anything in the file that motivated it. Caught only
because the tamper was repeated after the change — reintroducing `text-bad` into
`BrainNav.tsx` produced a **pass**.

Two causes, both worth recording. Restricting the scan to `className=`
attributes missed the original defect outright: `text-bad` was in a ternary,
`? 'text-bad'`. And scanning every string literal instead broke on prose — an
apostrophe in a comment ("doesn't") opens a string match that runs to the next
apostrophe and swallows every real literal between them. §108 is the same trap
in the SQL validator, three weeks earlier, and it was not remembered.

Now: comments are blanked first, then every literal is read, and CSS is told
apart from a class list by punctuation a class list never contains — `;`, a
brace, or a tag — checked after `${...}` interpolations are removed.

The lesson is about method rather than regexes. **A tamper test proves a
scanner only at the moment it is run.** Any change to what a scanner looks at
invalidates the last tamper, and re-running it is not optional — a narrowed
scanner that passes is indistinguishable from a clean codebase.

## 119. §95 resolved — the inputs go, the slots stay, and the audio verdict finally counts

§95 left this to the operator with two options. Both turn out to be wrong, and
the evidence that settles it also uncovered a hole neither option addressed.

### The measurements

`runAllGates` has six production callers. Not one supplies `visual` or `audio`,
and none *can*: the aggregate runs at copy time, before any media exists. The
Auditor's `gate.input_never_supplied` has been correct about this the whole
time — re-confirmed by running the real scan rather than trusting §95's summary.

`coherence` was dead for the same reason and was not being audited at all,
because the Auditor's `GATE_SPECS` never listed it.

### Why both §95 options were wrong

**Option B — require callers to declare `requires`** — is incoherent. No caller
could satisfy a `visual` requirement at copy time, so `requires: ['visual']`
does not mean "fail honestly", it means "fail always".

**Option A — remove `visual`/`audio` from `runAllGates`** — over-reaches, and
§95 could not see why because it never looked at the merge. `review_media`
finishes with `previous.filter(g => g.gate !== 'coherence' && ...)` and pushes
its own entries into **this function's own `gates` array**. The gate *entries*
are not decoration; they are slots a later stage fills.

**So: the inputs go, the entries stay.** `visual`, `audio` and `coherence` are
now always emitted as `skipped`, naming the stage that measures them. This is
narrower than either option, resolves the Auditor error honestly, and preserves
§62's substance — the aggregate still carries a media verdict, written by the
stage that can actually measure it rather than by a parameter nothing can fill.

Coverage did not move: `runVisualQC` and `runAudioQC` already had 13 and 9
direct tests, and exactly one `runAllGates` call supplied `visual` — to colour a
status in a test whose real subject was gate *order*. The four coherence tests
that ran through the aggregate now call `runCoherenceQC`, which is what
`review_media` calls.

### The hole underneath

Chasing the merge turned up something worse than a dead parameter. `tts` wrote
its verdict to `qc_results.audio` — a **top-level key, not into `gates`** — and
then took no action on failure, by an explicit and reasonable decision: the
audio exists, retrying synthesis would reach the same verdict, and "the queue is
where opinions get acted on".

Except the queue renders `qc_results.gates`. So an item whose voiceover had just
failed its gate displayed `audio: skipped — no voiceover here`, and `passed` was
computed over a list the verdict was not in. **A failed voiceover blocked
nothing and was shown to nobody.**

And it did not even survive. `review_media` ends with `set qc_results = $2`,
replacing the whole object with `{passed, gates, ranAt}` — so for any item with
both a voiceover and a render, which is every video, the top-level `audio` key
was **destroyed** minutes later. It read the key first, for coherence, and then
overwrote it.

`tts` now merges an `audio` entry into `gates` and recomputes `passed`. The
documented intent is preserved exactly — the job still does not throw, synthesis
is not retried — but the verdict now reaches the list the queue displays and the
aggregate counts. A consequence worth stating plainly rather than burying: since
`review_media` fails an item on any failed gate, a genuinely failed voiceover
will now fail the item. That is the correct completion. A recorded failure that
blocks nothing is not a lenient policy, it is a broken one.

Tamper-verified in both directions: dropping the merge fails the two new tests,
and after the `GATE_SPECS` change the audit rule was re-tampered — removing
`proof` from its one caller — to prove it can still fire. §118's lesson applied
rather than merely written down.

Media mutation invalidation was checked and needed nothing: `attachAsset` and
`detachAsset` both re-enqueue `review_media`, which is the right repair.

## 120. §78 answered — the cache is not needed, the ordering was

§78 recorded the artifact cache as unbuilt and left it under "Needs a human",
because finishing it needs a table, a store, and a decision to start *blocking*
generation at a hard ceiling. Re-examined now, on the question asked: is the
exposure it was meant to cover still real?

**The exposure §78 named is real, and it was an ordering bug rather than a
missing cache.** `generateSample` is one RecipeFix credit. The idea was marked
`selected` twenty lines *after* that call, so a generate attempt that died in
between left the idea `proposed` — and `JOB_POLICY.generate` allows a second
attempt, which re-selected it (`where status = 'proposed'`) and bought the same
adaptation again.

Fixed by claiming first: an atomic, status-conditional
`update ideas set status = 'selected' where id = $1 and status = 'proposed'`
before anything is spent, skipping the idea if the claim takes no row. The same
claim-by-writing the poller uses for jobs and `proposeFromSignals` uses for
signals.

**The claim is deliberately never released.** `ConnectorUnavailableError` is
raised only after the adapt call has been attempted and timed out, and a timeout
does not prove nothing was spent — the request may have reached RecipeFix and
consumed a credit while the response never came back. Releasing would let the
retry buy it again, which is precisely what this is for. One idea is consumed
per outage and the handler returns rather than continuing, so the loss is one
idea, not the batch. Ideas are regenerated; credits are the operator's money.

**And the cache itself is not needed for correctness.** Three measurements, not
assertions:

- *Retry double-spend* — the only sharp edge §78 identified — is now closed by
  ordering, with no table and no TTL.
- *Cross-run duplicate specs*, which a cache would deduplicate, cannot arise for
  the same idea: an idea is claimed on selection and set `used` after drafting,
  so it is never adapted twice. Two distinct ideas yielding an identical intent
  string is what `scoreIdeas`' embedding novelty check exists to prevent.
- *The hourly ceiling* ("twenty adaptations an hour, hard") could not bind.
  `generate` is enqueued only by three operator actions — the launch batch, a
  queue action, and campaigns — at `limit` ideas each, default 3. There is no
  loop that could approach twenty in an hour.

So `artifactCache.ts` stays unwired, and this is now a proven answer rather than
a deferral. If a future caller ever adapts on a timer, the ceiling becomes a
real question again and this entry is the thing to re-read.

Tamper-verified: neutering the claim to a no-op update fails both new tests.
The tests use a GitHub-backed product, whose `generateSample` throws
immediately and without a network call, so they exercise the real failure path
for free and never touch a provider — an earlier draft reached the copywriter
and hit OpenAI, which would have spent money the moment credits existed.

## 121. Three scheduled jobs that are on no schedule

Found while bounding §78's exposure, by asking what actually triggers
`generate`. The answer needed three sources cross-referenced, and cross-
referencing them showed more than was being looked for.

- `apps/worker/src/scheduler.ts` runs **14** job kinds.
- `apps/web/vercel.json` schedules **3** cron paths.
- `apps/web/src/app/api/cron/[task]/route.ts` accepts **12** task names.

Most of the cron route's tasks are also driven by the worker scheduler, so the
route is a manual entry point for them rather than dead. Three are not driven by
anything at all — no cron entry, no scheduler entry, and no code anywhere that
enqueues them:

| Task | Consequence of it never running |
|---|---|
| `collect_attribution` | Install attribution is never collected, so no post can ever be tied to a download. |
| `digest_email` | The daily operator digest is never sent. |
| `verify_flows` | The weekly proof that capture selectors still resolve never runs, so selector rot is silent. |

**Not switched on, and that is the decision.** Each is blocked on something that
is not engineering: `collect_attribution` needs App Store credentials and would
otherwise enqueue failing jobs; `digest_email` sends real mail; `verify_flows`
starts real browser work. Turning any of them on is a live behavioural change of
the kind §78's ceiling and §74's severity both are. Recorded under "Needs a
human" with the exact one-line schedule each would take.

**`generate` is reachable, and the queue's copy about it is wrong.** It is
enqueued by the launch batch, a queue action and campaigns — operator-driven,
which is coherent. But `queue/page.tsx` tells an operator staring at an empty
screen that "the daily generation job produces drafts and holds them here."
There is no daily generation job. Whether the fix is a schedule (which starts
automatic spend) or honest copy (which concedes the loop is operator-driven) is
a product decision, not a typo, so both options are recorded rather than one
being chosen.

## 122. Notifications were the one error column nobody scrubbed

`jobs.last_error`, `publications.error` and `social_accounts.last_error` are all
scrubbed at the moment they are written. `notifications.body` was not, and
callers put raw error text into it — `generate` sends
`${err.message} Generation is paused…`, `appStore` sends `err.message` straight
through.

An error message is whatever threw, and for an HTTP client that routinely
includes the request URL. **Meta's Graph API takes the access token as a query
parameter**, so a failed Instagram call produces a message with a live
credential in it. That message would land in `notifications.body`, render on the
dashboard, and stay there for ever — notifications have no purge.

Scrubbed inside `notify()` rather than at each call site, for §96's reason: a
boundary every caller must pass is the only place a rule like this holds. Nine
call sites exist today and the tenth would not have known. `title` is scrubbed
too, being equally caller-supplied.

Tamper-verified, including the negative: an ordinary message must come back
untouched, because over-redaction costs a debugging detail and a scrub that
mangles everything is one people route around.

## 123. A purge capability, deliberately without a policy

Five tables grow without limit: `jobs`, `notifications`, `agent_runs`,
`capability_probes` and `audit_log`. Only `platform_requests` (seven days, with
a cron) and `post_metrics` (`purge_after`) were bounded at all.

**The window is an argument, not a constant.** `purge_operational_logs(interval)`
takes the retention period from its caller and no schedule invokes it. How long
Halyard keeps an operator's data is a product and legal question, and inventing
a number here would have answered it in the schema where nobody would look for
it. The capability exists; the policy is Isaac's.

**Only finished rows are eligible.** A `queued` or `running` job is live state
rather than history, and deleting one loses work instead of a record. An unread
notification has not done its job yet, so it survives regardless of age. Both
are asserted with tests that fail if the predicate widens — tamper-verified by
relaxing it to every status, which fails exactly those two.

**`audit_log` is never deleted.** It records what a *human* decided — approvals,
disconnections, accepted rules — which is the one table whose retention is a
compliance question rather than housekeeping. The function counts its old rows
and reports them under a name that says so, so growth stays visible without the
schema quietly assuming an answer. Tamper-verified by making it delete, which
fails.

Partial indexes match each purge predicate; without them the function
table-scans on exactly the tables that are big enough to need purging.

What this does **not** do: pick a number, add a schedule, or touch
`platform_requests`, which already had both halves.

## 124. The RECOMMEND gap is not real yet, and building it now would duplicate the scorer

Asked to reassess whether an opportunity/recommendation layer should sit between
signals and ideas now that `OBSERVE → signals → ideas → drafts` exists. The
instruction was to prove the gap before building anything, and the proof runs
the other way.

**The stage the spec describes already exists, under another name.** The P3 test
criterion in `HALYARD_IMPLEMENTATION_PLAN.md` is "synthetic signals → agent
analysis → deterministic ranking → opportunity UI", with the rule that "no
opportunity is allowed to enter an action queue merely because an LLM
recommended it." That is a description of the path Halyard already runs:

| Spec calls it | Halyard has it as |
|---|---|
| agent analysis of signals | `proposeFromSignals` → `ideas` |
| evidence behind the recommendation | `ideas.source_signals` |
| why it matters | `ideas.rationale` |
| deterministic ranking | `scoreIdeas` — mix debt, novelty, seasonal, historical conversion |
| approval before action | `selectIdeas` hard caps, then the queue |

The governing rule is already enforced at exactly the point the spec cares
about: the model proposes, `scoreIdeas` and `selectIdeas` decide, and nothing
reaches the queue on a model's say-so. A second layer expressing the same
judgement is what §119 has just finished removing from the QC gates — two places
holding one verdict is how they come to disagree.

**What P3 genuinely adds is social discovery** — other accounts, competitors,
conversations, creators — and that is blocked on first-party data rather than on
engineering. There are zero publications and zero metric observations, so an
opportunity ranker would today be ranking an empty set with a conversion signal
that has never been measured. `STATUS.md` has said this since P2 merged, and
`PLATFORM_COVERAGE.md` §7 and §12 hold the evidence.

**Nothing built.** The redundant-architecture risk is concrete here, and the
prerequisite is the same X credit that blocks the rest of the measurement chain.

One note for whoever picks this up: `docs/Halyard_Social_Intelligence_Architecture.md`
is marked *"Status: Architecture / product direction"*. It is a statement of
intent, not a description of what exists, and its checklists are unticked on
purpose. It should not be read as a gap list.

## 125. The scope audit covered one Meta product out of two

§98 built `metaScopes.test.ts` after finding `pages_read_engagement` sitting
beside `business_management` with identical status — requested, granted,
reachable from no code — after months in which only one had been noticed.

The same file had the same blind spot one level up. It read
`PLATFORM_SCOPES.instagram` and stopped. **Threads is a Meta product, reviewed
through the same App Review, and its four scopes had no audit at all.**

All four turn out to have call sites — `/me?fields=id,username`,
`/{user}/threads_publish`, `/{post}/replies`, `/{post}/insights` — so there is no
Threads equivalent of the `business_management` question. That is the good
outcome, and it is not the point: nothing would have noticed if one of those
call sites disappeared, which is exactly the condition that produced §98.

Now pinned the same way, tamper-verified by renaming the replies endpoint, which
fails `threads_manage_replies has a live call site` and nothing else.

**The experiment is now stated per scope rather than generically.** §98 said
"reconnect with the scope withheld", which reads as one test. It is two:
`pages_read_engagement` is settled by whether `/me/accounts` still returns the
`instagram_business_account` edge, `business_management` by whether the connect
and self-test complete at all. Both are one OAuth round trip, cost nothing, and
need no App Review — and both remain unrun, because a failed reconnect leaves a
live account needing another.

Neither scope removed. That has not changed and is not this file's call.

## 126. Visual baselines that refuse to pass without one

Playwright writes a missing snapshot and reports a **pass**. That is the whole
problem with snapshot suites in a codebase built around "never verified is not
passed" — the first run of a new baseline is a check that did not happen,
reported green.

So `e2e/visual.spec.ts` is gated behind `HALYARD_VISUAL=1`, is not in the
default suite, and **throws when a baseline is missing** rather than creating
one. Writing requires a second explicit flag. Tamper-verified twice: once when
written, and again after `testInfo.snapshotPath` replaced a hand-built path,
because §118's lesson is that changing what a check looks at invalidates the
last tamper — and it did, the first version reported every baseline missing.

**Six images, three pages, and that is deliberate.** Only `/privacy`, `/terms`
and `/data-deletion` qualify: static prose with no dates, counts or provider
data, verified by reading the sources rather than assumed. Everything else needs
seeded fixtures and a frozen clock — the Daily Take renders live Hacker News,
the sidebar carries a badge count, sources say "polled 20h ago". A suite that
fails for those reasons is one people learn to ignore.

`/signin` was captured, reviewed, and **removed**. Looking at the image showed it
had recorded "Supabase Auth is not configured on this deployment" — a fact about
this laptop, not about the page, and one that would fail on any real deployment.
It was only caught by opening the file, which is the argument for this entry.

**They are candidates, not baselines, and the docs say so.** Opening one also
showed the Next.js dev indicator sitting in the middle of the page; a `mask` on
`nextjs-portal` did not remove it, because the control mounts late and outside
the normal element tree. Combined with platform-specific font rendering and
capture against `next dev` rather than a production build, that is three reasons
these images are not yet trustworthy. `docs/VISUAL_BASELINES.md` lists all three
and what would fix them.

Claiming these as verified would have been the easiest lie available this run: a
green suite, six committed images, and nothing behind them.

## 127. The reachability sweep, with SQL included this time

65 tables, cross-referenced against every writer and reader in `apps`,
`packages` and `scripts`, and separately against `supabase/` so a seed counts as
a producer. That last part is what previous sweeps missed, and it changes two
answers.

### Dead: created, never used

| Table | Created | Status |
|---|---|---|
| `submissions` | 0007 | **Superseded** by `review_submissions` (0016) and never dropped. The newer table is the one every screen uses. |
| `product_artifacts` | 0011 | No writer, no reader, referenced only by generated types. |
| `connector_calls` | 0011 | Same. |
| `hook_experiments` | 0012 | Same. |
| `format_cadence` | 0012 | Seeded with three rows and read by **nothing**. The cadence that actually governs is `DEFAULT_CADENCE` in `scheduling/cadence.ts`; the table duplicates it in a place no code looks. |

**None dropped.** A migration that drops a table is irreversible against
production data, and "no reference in this repository" is the beginning of that
argument rather than the end of it. Recorded for a deliberate decision.

### Producerless consumers — read by real screens, written by nothing

**`series`.** `/series` renders it and `/api/export` exports it. The only
`insert` anywhere is `supabase/seed.sql:198`. So the Series feature shows demo
rows and offers no way to create one — the same shape as `ideas` before
`proposeFromSignals` was wired, and invisible to a scan that does not read SQL.

**`voice_lexicon`.** `tts.ts:108` reads it before every synthesis, and the only
writer in the repository is a *test*. That would be a quiet gap except that
`deliveryQC.ts:199` tells the operator, in a finding they will actually see:
*"Add the term to voice_lexicon with a phonetic spelling and the next synthesis
gets it right."* There is no screen, action or script that lets them. The gate
diagnoses a mispronunciation correctly and then prescribes something impossible.

**Reported, not built.** Both need a product surface — where a series is created,
where a lexicon term is added — and inventing one is the thing this run is not
for. The minimal honest alternative for `voice_lexicon`, if the UI is not
wanted, is to change the fix text to name the real remedy.

### Known and unchanged

`compose_sessions` (read by `/compose`, written by nothing) is already stated in
that page's own comment. `platform_requests` has a reader and a purge and no
writer — §81, unchanged and deliberate. `shipped_features` is empty because its
agent is blocked on a repository RecipeFix does not have — §125's neighbour.

## 128. The brand colour, solved twice wrong before it was solved

The proposed fix for the palette was `#9e5b3c`. It is not sufficient, and the
way that was established matters more than the value.

Calculated against surface and white-on-fill it clears 4.5:1 comfortably. Run
through axe it still failed on `sunk` (4.33) and on the product chip's own 10%
tint (4.45) — the chip that renders in the sidebar on every screen, and the
single largest source of violations. The second candidate, `#98583a`, cleared
those and axe *still* found one pair at 4.37: the chip composited over `canvas`,
a background no hand calculation had thought to list.

`#8c5035` was solved against the backgrounds axe actually measured and then
confirmed by re-running it. `--color-primary-dark` moved to `#824b31` because
the old hover value was *lighter* than the new primary and would have inverted
the interaction.

**The exemption is gone.** `e2e/accessibility.spec.ts` allowed contrast
violations whose measured colour was the old brand hex; there is nothing to
allow now, so the rule is absolute. Tamper-verified by reverting the token,
which fails with the original 3.13:1 on the chip.

Two more defects surfaced when a 45-route sweep was run rather than the spec's
13: `/brain/evidence` used `text-warn` as body text — a badge colour at 2.49:1,
when `--color-warn-ink` exists for exactly this at 4.51 — and `/products/new`
dimmed unreached wizard steps to 2.35:1, the same redundant-opacity mistake §113
found on templates. Both routes joined the durable spec, and the tamper was
re-run there too.

**Zero accessibility violations across all 45 routes at both widths.**

## 129. Three jobs that were never scheduled, and one that was already running

§121 reported `generate`, `collect_attribution`, `digest_email` and
`verify_flows` as driven by nothing. One of those was wrong, and the correction
is the useful part: `verify_flows` enqueues a `capture` job in verify mode, and
`scheduler.ts` **already runs exactly that weekly**. The capability was never
unscheduled; only the duplicate cron name is unused. A finding that names a
working system as broken is worse than no finding, and it came from comparing
three lists by name instead of by what they do.

The other three were real.

**`generate` is now daily.** Every description of Halyard says drafts arrive
daily and the queue's own empty state promises it, but the job was enqueued only
by the launch batch, a queue action and campaigns. Scheduling it is safe because
the operator already owns the switch: `generate` reads
`settings.generation_enabled` and returns when it is off, `/settings` toggles
it, the onboarding gate refuses to run before the wizard is finished, and §120's
claim-before-spend means a retry cannot buy the same adaptation twice. A first
pass through the greps suggested that setting was read by nothing but the page
that renders it — a truncated result, corrected by looking again.

**`collect_attribution` is now daily.** It no-ops cleanly without App Store
credentials rather than failing, so scheduling it costs nothing today and starts
working the day credentials exist.

**`digest_email` was a declared kind, a cron task, and two settings columns with
no handler at all.** `handlerCoverage.test.ts` recorded it as knowingly
unhandled, which was honest bookkeeping for a hole that stayed open. Now built:
counts an operator would act on, read from tables rather than narrated; skipped
entirely on a quiet day, because a message that says "nothing needs you" every
morning trains someone to ignore the one that matters; and recorded as a
notification when no email provider is configured, so the absence of Resend
costs the delivery rather than the content.

The exemption list it lived in is gone, replaced by the invariant it was
standing in for: nothing the scheduler enqueues may lack a handler, derived from
`HANDLERS` rather than hardcoded. Tamper-verified by unregistering the digest.

## 130. Pronunciation, and a unique constraint that was not unique

`voice_lexicon` was read before every synthesis and written by nothing but a
test, while the delivery gate told the operator — in a finding they see — to
*"add the term to voice_lexicon"*. The gate diagnosed correctly and prescribed
something impossible.

Built: `/settings/pronunciation`, with add, correct, remove and the hit count,
plus the audit entries. The gate's fix text now names the screen instead of the
table.

**And building it found a real schema defect.** The table carries
`unique (product_id, term)` and `product_id` is nullable so a term can be
global. Postgres treats NULLs as distinct, so `(null, 'tamari')` does not
conflict with `(null, 'tamari')` — the constraint that looks like it prevents
duplicates prevents them only for product-scoped rows. Two rows for one term are
the same length, and `tts` substitutes longest-first, so which spelling won was
whatever order the planner returned: the voiceover would say one thing today and
another tomorrow with nothing to explain it.

Found because an `on conflict (product_id, term) do update` silently inserted a
second row instead of correcting the first. Migration 0036 adds a unique index
on `(coalesce(product_id, ''), term)` and collapses the duplicates it found.

## 131. Retention: a mechanism, still with no number

0035 built `purge_operational_logs(interval)` with no schedule and no default,
because the window is a product and legal question. That left a capability
nobody could reach without opening psql.

`settings.log_retention_days` is that window, and **null — the default — means
keep everything**. That is the absence of a policy rather than a policy, and it
is the correct state until someone chooses. A `purge_logs` job applies whatever
is set, daily, and does nothing at all while it is null. `/settings` has the
control, and setting it writes an audit entry.

The three retentions stay separate, as asked:

- **Operational** — jobs, notifications, agent runs, capability probes. Bounded
  by the setting above. Live state is never eligible: a queued job and an unread
  notification survive any window.
- **Audit log** — never purged by this mechanism at all. What a human decided is
  a compliance record, and the schema should not answer that question quietly.
- **Sentry** — set in the Sentry project, not reachable from this codebase.
  Named here so it is not assumed to be covered.

## 132. Series is superseded, and the screen now says so

`/series` renders rows only `supabase/seed.sql` creates. Nothing sets
`content_items.series_id`, so the numbering, cadence and `next_sequence` in a
carefully designed schema drive nothing.

**Not built, deliberately.** Campaigns are the same idea, finished: a named run
over a window, a creation surface, slots that enqueue `generate`, a worker
handler, and a product-ceiling override for the window. Building series would
duplicate that to satisfy a checklist.

The screen now says it plainly — series cannot be created, what is listed came
with the starter data, and a campaign does the job today. The open decision is
whether open-ended numbering is worth having *on top of* campaigns, which is a
product question rather than missing work.

## 133. The newsletter drafts for an audience of nobody

`draft_newsletter` runs weekly. `subscribers` has no signup surface at all — the
only writer in the repository is the unsubscribe route — so the audience is zero
and every run produced an issue in `pending_approval` that could not be sent to
anyone.

Guarded: no confirmed subscribers, no issue. An unconfirmed row does not count,
because `send_newsletter` filters on `confirmed_at` and could not send to one
either. The drafter resumes on its own the moment a subscriber exists.

Cheap rather than free — `composeNewsletter` is deterministic and spends no
model credits — so this is about not filling the operator's approval queue, not
about money. Its first tests came with the guard; it had none before.

**Whether Halyard runs a newsletter is untouched.** The schema anticipates
signup via the link-in-bio page (`source` defaults to `link_in_bio`), and
building that means email capture plus double opt-in, which needs Resend. No UI
promises a newsletter today, so there is no stale claim to remove — the feature
is coherently dormant, and the decision is a business one.

## 134. The one public surface could be made to throw

`/r/[id]` is the only unauthenticated route in Halyard, and its own comment says
it "never fails closed" — a missing item, an unconfigured product or a malformed
id all land on a homepage rather than an error.

One path did fail closed. `routeClick`'s bot branch passes
`webBase ?? destinations.web ?? ''` into `withParams`, which calls `new URL('')`
— and that throws. A preview crawler is exactly who reaches it: every link
shared on X or Facebook is fetched by one, and any `utm_*` parameter is enough
to enter the branch. A product with no web destination configured would answer
a link-preview fetch with a 500.

`withParams` now returns the base unchanged when it is not a URL, which lets the
route's existing "no destination" answer handle it — a 404 naming what to
configure rather than a stack trace shown to whoever clicked.

Also checked while there, and clean: the destination always comes from the
database, incoming parameters are only ever *added* to it and never replace the
host, and the id is validated before the query. There is no open redirect.

## 135. My own retention purge could never delete a notification

§123 made only *read* notifications eligible, on the reasoning that an operator
who has not looked yet is owed the message. The reasoning is sound. The
predicate was inert: **nothing in Halyard has ever set `read_at`**. There is no
dismiss control and no code writes the column — the health screen simply renders
the twenty most recent.

So `read_at is not null` matched nothing at any window, and notification
retention was a setting that did nothing. A protection that cannot fire is worse
than none, because it reads as coverage — and this one was written, tested and
documented three passes ago by me.

Migration 0038 purges by age. The operator's guard against losing something they
have not seen is the *length* of the window they chose, which is a real control
on `/settings`, rather than a flag nothing sets. Live rows elsewhere are still
protected and `audit_log` is still never purged.

The alternative — marking notifications read when displayed — was rejected: it
would make "read" mean "was briefly in a list of twenty" and invent an inbox
this product does not have.

## 136. Forty-eight tests passed while a live refresh token stayed in the database

`disconnect.test.ts` drives `disconnectAccount` with a **stubbed** query
function. Its `ERASED` constant is what the stub returns, so the suite proves
the read-back logic reacts correctly to a row that is already erased — and never
runs the UPDATE that does the erasing.

Deleting `refresh_token_enc = null` from that statement left all 48 tests green.

This is the most consequential vacuous test found so far, because `/data-deletion`
is a **public page** that tells a platform reviewer Disconnect "removes the
encrypted access and refresh tokens, the recorded permissions, the identity
confirmation, and discards any credential staged mid-reconnect". Nothing
verified the sentence.

`disconnectDb.test.ts` now runs the real statement against a real Postgres and
asserts each clause of that promise, including that no ciphertext survives
anywhere in the row and that the staged copy in `pending_connections` is gone.
The read-back guard is exercised with a trigger that quietly restores the token,
which is the failure it exists for — a policy or rule leaving the credential in
place while the call returns cleanly.

Re-running the original tamper now fails four tests instead of none.

The lesson generalises: a stub proves the caller's logic, never the SQL. Only
two test files in the repository stub a query function, and the other one stubs
a *model*, which is correct.

## 137. A column the screen displayed and nothing ever wrote

Building the pronunciation surface (§130) added a "used" column from
`voice_lexicon.hit_count`. Looking at the rendered page showed every row at
zero — and nothing in the repository had ever incremented it, since 0007.

It is the only signal for whether a pronunciation earns its place or was added
once for a word that never recurs, so `tts` now counts the terms a script
actually used. `lexiconTermsUsed` is a separate pure function rather than a
change to `normaliseForSpeech`, which has a settled signature and its own tests,
and it matches exactly the way the substitution matches — same escaping, same
case-insensitivity, longest-first — so the count cannot claim a hit the
substitution did not make.

Counting never fails the synthesis: the audio is the job, the tally is
bookkeeping.

Found by opening the screenshot of a page I had built the same night. Neither
typecheck, lint, nor any test would ever have reported it.

## 138. Twenty environment variables the code read and nothing documented

A two-way diff of `process.env.X` against `.env.example` found twenty variables
read by shipped code and listed nowhere — including
**`META_WEBHOOK_VERIFY_TOKEN`**, which is a step in the activation runbook and
which the webhook route refuses the handshake without. A fresh clone or a new
deployment had no way to learn it existed except by reading the route.

Also missing: `NEWSLETTER_FROM` (digest and newsletter both refuse to send
without it), the Explorer's sign-in credentials, the App Store attribution set,
and `HALYARD_DEV_UNAUTHENTICATED` itself.

The reverse direction was mostly false positives — OAuth client ids and secrets
are read as `process.env[env.id]`, dynamically, and are documented. One was
genuinely stale: `ALERT_EMAIL`, superseded by `settings.alert_email`, which is
what the digest reads.

`envDocumented.test.ts` now asserts both directions and is tamper-verified.
Commented entries count as documented — `# FOO=` is a deliberate statement that
FOO exists and is optional.

## 139. A server action that existed for a caller that never needed it

`shareTokenFor` was exported from a `'use server'` file "so the detail screen
can say whether a share link is even possible". The detail screen calls
`extractShareToken` directly — it is a server component, and a pure function
needs no round trip.

So the export was an unused **POST endpoint**. Every export from a `'use server'`
file is callable by anyone who can reach the app, which is why the 82-action
auth audit exists at all. Removing it removes a surface rather than a
capability, and the file records why so it is not re-added for the same reason.

The only orphan among 82 server actions, found by checking each export for a
caller outside its own file.

## 140. Novelty was claimed for ideas nobody measured

`noveltyScore` collapsed two different situations into one answer:

```ts
if (!candidate || recent.length === 0) return 1;
```

Only one of them deserves a 1. **Nothing to compare against** is a real
measurement with a real answer — the first idea in a corpus is genuinely novel.
**No embedding** is not a measurement at all, and returning 1 claimed maximum
novelty for something nobody looked at.

Three lines below, `historicalConversion` states the rule the same file was
breaking: `?? 0.5`, *"the honest neutral"*.

### Why it mattered twice

**Ranking.** Nothing writes `ideas.embedding` — the column exists, `scoreIdeas`
reads it, and no producer was ever built. So every idea took the unmeasured
branch and the constant cancelled out. It stops cancelling the moment one idea
has an embedding: an unmeasured idea would score a perfect 1 against a measured
one scoring 0.7, and **unmeasured would outrank measured** — the failure this
codebase is built around, latent and waiting for the day someone adds
embeddings.

**Explanation, and this one was live.** `explanation` is rendered on `/ideas` as
the reason an idea was chosen. At cold-start weights novelty contributed a flat
`1.0 × 0.20 = 0.20` — frequently the single largest term — so the screen told
the operator **"novelty 20%"** about an idea whose novelty nothing had compared.
A neutral is an honest number to score with and a dishonest one to cite as a
reason.

Fixed on both counts: the unmeasured branch returns `NOVELTY_UNMEASURED` (0.5,
matching the neighbouring convention), and `scoreIdeas` excludes unmeasured
factors from the explanation.

### The test asserted the defect

`expect(noveltyScore(undefined, [[1, 0, 0]])).toBe(1)` pinned the wrong answer
in place. Corrected rather than deleted, with the reasoning recorded next to it,
and joined by the case it was missing — an empty corpus, which really is a 1.

### The first tamper passed, and that was the point

Neutering the explanation filter left all 48 tests green. The fixture used the
default candidate, where lowering novelty from 1.0 to 0.5 had *already* pushed
it out of the top two — so the test was measuring the score change, not the
filter. Rebuilt against an over-served category with no renderable template,
where the 0.10 novelty term is the largest one left and the filter is the only
thing keeping it out of the explanation. The tamper then failed correctly.

§118 says to re-run a tamper after changing what a check looks at. This is the
same lesson arriving from the other direction: a tamper that passes is
information, not a clean bill.

### What was deliberately not built

An embedding producer. `ideas.embedding` has no writer, which makes the cross-run
semantic novelty check inert — but three other defences do work: exact-title
dedup within a response, `recentTitles` passed into the generator prompt, and
category cooldowns in `selectIdeas`. Adding embeddings means adding a provider
capability and a recurring per-idea cost for a 0.2-weight ranking factor, which
is an operator decision rather than a missing piece. Recorded as such.

## 141. Model lock, and the parameter that would have 400'd every request

The models are chosen. `claude-opus-5` for the eight workloads that either
propose facts which get published or gate a public claim; `claude-sonnet-5` for
the eleven drafting workloads; `claude-haiku-4-5` for the one that is
classification rather than writing.

### The blocker was a parameter nobody asked for

`AnthropicLlmClient` sent `temperature: request.temperature ?? 1` on every call.
Two things were wrong with that, and the second is why nothing would have run:

- The `?? 1` supplies the API's own default, so twenty of the twenty-one agents
  were sending a parameter that changed nothing.
- **Claude Opus 5 and Sonnet 5 removed sampling parameters.** Sending one is a
  hard 400. Every request to the models above would have failed, on a value no
  caller had asked for.

`temperature` is now sent only when a caller asked for one *and* the model takes
it. `supportsSampling` is a list of models that **do** accept sampling rather
than models that reject it, so the fail-safe direction is "omit": a model
released after this line was written loses a non-default temperature instead of
failing every request.

One caller does ask — `generateProfileCopy` wants 0.8, and it now runs on Sonnet
5, which cannot honour it. The parameter is dropped rather than sent, so the
request succeeds at the model's default. The call site keeps expressing the
intent, so it applies again if that work ever moves to a sampling-capable model.

### Four agents were on the wrong tier and nothing said so

Routing is by call site: a caller that omits `model` silently inherits the draft
tier. That is how these ended up there.

- **`take-drafter`** wrote the founder's opinion, published under their name, on
  the volume model — while the fact-check gating it and the strengthener
  following it both ran on strategy.
- **`product-discovery`, `store-listing`, `code-intelligence`** propose facts the
  Brain publishes as true. All three shared `propose()`'s default, which is
  draft. `propose()` now takes a model and they name strategy; `visual-brand`
  stays on draft, because a design language is description rather than a claim.
- **`product-reconciler`** adjudicates which of two conflicting facts survives.
  Three hundred tokens, and the last word — strategy.

`payoff-verifier` moved the other way, to Haiku: "does this hook pay off in the
body" is a verdict behind a gate, with no prose to get worse. Generation stays on
Sonnet, because `openai.ts`'s benchmark shows a weaker model there fails QC and
costs *more* after the retry.

### The first tamper passed, again

Neutering the sampling guard left all 11 tests green: they asserted
`supportsSampling()` returned the right answers, not that the client consulted
it. The predicate was tested; the behaviour was not.

`buildMessageParams` is now a pure exported function returning the exact body
sent to `messages.create`, so the question that matters — *is `temperature` in
the outgoing request* — is assertable without a network call or an injected SDK.
Re-tampered afterwards, per §118, and it fails correctly.

### Untouched on purpose

Vision stays on `gpt-5.5`: `vision.ts` describes only what is in the frame, and
the coherence gate depends on the describer *disagreeing* with the script.
Putting both on one provider would correlate them. TTS, music, Whisper,
whisper.cpp, provider fallback, prompts, agent architecture, media architecture,
and every approval and publishing boundary are unchanged.

Pricing metadata covers all three models so `agent_runs.cost_usd` stays honest.
Sonnet 5's introductory $2/$10 runs to 2026-08-31; the standard $3/$15 is used
deliberately, because an over-estimate is the safer error in a spend report.

## 142. One unconfigured account must not stop the others

The first live generation run failed the whole job. The log said `instagram
reports no supported formats`, and the `x` account — the only one that could
have produced a publishable draft — was never reached, because Instagram sorts
first and `NoUsableFormatError` was rethrown out of the per-account loop.

With `JOB_POLICY.generate.maxAttempts = 2` that is not a bad day, it is a dead
letter: daily generation stops for the product until somebody reconnects an
account the error does not name.

An account whose capabilities are unknown is a fact about **that account**. It
is now logged and skipped. The guard itself is unchanged — that account still
gets nothing generated for it, which is the point of it.

Rejected: defaulting the format. A guess about what a platform accepts is what
the guard exists to prevent, and a draft in a format the account cannot publish
fails later, further from the cause.

## 143. A hook that changes the post must be gated against the post it changed

Two defects, both visible only once a real draft existed.

`applyHookToBody` replaced the body's first *line*. X copy is one paragraph, so
a 267-character post is a single line, and "replace the first line" replaced the
entire post with its 35-character hook. The payoff — the half that carries the
value and the half the gates measured — was deleted between QC and the queue.
The opening of a single-paragraph post is its first *sentence*; a post that is
one sentence has no payoff to keep, so the hook is refused rather than swapped.

Then: the hook stage rewrites the body **after** `writeDraft` gates it, and
generation stored the new text over the old one while leaving `qc_results`
untouched. The approval screen showed a green QC computed on copy that no longer
existed — gotcha 6 in a different hat. The live draft made the exposure concrete:
the copy gate had already warned at 267 of 280 characters, so any hook longer
than the sentence it replaced took the post past X's ceiling with the stored
verdict still reading "passed".

`regateHookedBody` now runs the gates on the hooked post and returns `null` when
it fails, and the caller keeps the copywriter's opening. A better opening that
cannot be published is not better.

## 144. Whisper was returning tokens, and the audio gate was measuring them

The first real voiceover scored a 29.4% word error rate against speech that was,
on listening, word-perfect. Two causes, neither in the audio.

`--max-len 1` bounds a segment to one *token*, and whisper's tokens are sub-word
pieces: the transcript read `Your g ummy bread isn 't under cooked` and
`sh ag gy`. `--split-on-word` is the documented flag for what both callers
already assumed. The audio gate was one reader; the caption cues were the other,
and they would have put "g" and "ummy" on screen as separate cards.

The rest was orthography. `normaliseForSpeech` spells the script's numerals out
before synthesis and whisper writes them straight back as digits, so "four
hundred fifty degrees" was scored against "450 degrees" as three substitutions.
WER compares what was *said*; `tokenise` now spells numerals out on both sides.
A mispronunciation still scores, because the words still have to match.

Live result on the same audio: **29.41% → 1.18%**, under the 2% limit. What
remained was a genuine finding the gate should make — 178 words per minute,
outside the 140–175 band — which is the gate doing its job.

`whisperArgs` is exported so the flag is assertable: `transcribeWords` is mocked
everywhere it is used, so nothing in 1,600 tests could have caught this.

## 145. Captions say what the script says, at the times whisper heard

A frame at 9.56 seconds read **"Keep the rice short, 60 to 90 minutes."** The
script says "Keep the rise short, sixty to ninety minutes." Caption text was
taken verbatim from the transcript, so a mishearing was burned into the picture,
and whisper's digits with it — and digits are not even an error, they are just
how it writes.

The script is ground truth; the transcript is not. Whisper is here for *timing*,
which is the one thing the script cannot supply. `alignToScript` aligns the two
and keeps each side's contribution: the script's spelling, whisper's clock.
Words whisper never heard inherit the neighbouring span rather than vanishing.

It anchors to `vo_script` and not to the normalised script: the latter carries
lexicon terms swapped for phonetic respellings. "ZAN-thun" is the correct thing
to say and the wrong thing to print. The gates still read the transcript,
because measuring what was heard is the entire point of them.

Placed in `apps/worker/src/captions.ts` rather than in `@halyard/render`.
Remotion webpacks `timing.ts` for the browser, and the numeral speller comes
from `@halyard/core`, whose barrel reaches `node:crypto`. That import builds,
typechecks, and passes every test — then fails at render time with
`UnhandledSchemeError`. See gotcha 11.

## 146. Product Understanding is source-agnostic; MCP is one optional source

Halyard has one customer so far, and it had leaked into the architecture.
`createConnector` branched on `product.id === 'recipefix'`, so a product with
`connector_type: 'mcp'` and a perfectly good configuration fell out of the
bottom of the function as `null` — and `null` is also what "no connector
configured" returns, so the failure was indistinguishable from a choice.

**MCP is now generic.** An MCP server is the one product surface that describes
*itself*: a tool list, written by the people who built the product, is
implementation truth in a way a landing page is not. Reading it requires no
knowledge of the product, so `McpProductConnector` works for any of them.
Product-specific artifact adapters are resolved by `connector_config.adapter`,
falling back to the product id so existing rows keep working without a
migration. RecipeFix is one entry in that registry rather than a branch.

The split that makes this work: **evidence is generic, artifacts are
product-specific.** `generateSample` on the generic connector throws, because
knowing which tool produces the product's characteristic output and how to read
it is exactly the knowledge a tool list does not contain. A product with an MCP
server and no adapter still gets Halyard's richest evidence source; it just
cannot yet build posts around its own output.

**Source discovery** (`packages/core/src/brain/sources.ts`) replaces a chain of
`if`s that told nobody what it concluded. Six sources — website, App Store,
MCP, repository, screenshots, operator brief — each reporting whether it is
configured and why. Every one is optional and none is privileged: a product with
only a website is fully supported, and a second source is corroboration, which
is what moves a fact from believed to verified.

It answers *configured*, never *reachable*. That is gotcha 5 in a different
table, so the UI pairs each source with what was last **observed** from it — the
interesting case being a source that is configured and has produced nothing,
which is what a wrong URL looks like and is invisible if you show only one of
the two.

Rejected: a `product_sources` table. Availability is a pure function of the
product row and the environment, and storing a derived value creates a record
that can disagree with the configuration it describes. Rejected too: a new
onboarding step column — the evidence-sources step derives its state, so there
is nothing to mark done and nothing to get out of sync.

The agent team is unchanged. `code-intelligence` already read
`connector_surface`; it simply never had any to read.

## 147. Model calls are streamed, because one hung for eighteen minutes

`store-listing` sat in `agent_runs` as `running` for eighteen minutes on a
single call during the MCP activation run, holding a worker slot, until the
process was killed. Nothing was wrong with the prompt or the model.

A non-streamed request holds one HTTP response open for the entire generation,
and §141 raised `max_tokens` to at least 16,000 on the thinking models — long
enough that the connection is what fails. Anthropic's guidance is explicit:
stream anything with long input, long output, or a high `max_tokens`.
`finalMessage()` returns exactly the `Message` that `create` would have, so
nothing downstream changed.

Live result: the Product Brain build that hung now completes in **120 seconds**,
ten agent runs, $0.29. An explicit five-minute client timeout was added with it,
so a stall fails instead of occupying a slot indefinitely.

## 148. A malformed call the tests could not see

The first live generation against the real MCP server refused: `adapt_recipe`
requires `dietary` to be an array of at least one string, and `generate` passes
`params: sampleParams ?? {}` while nothing anywhere supplies `sampleParams`.
Every real call had been sending `dietary: undefined`. The stubbed tests passed
because a stub accepts whatever it is given.

Inventing a recipe and a diet would be fabrication. RecipeFix already publishes
the pairing: the Discover catalogue is a curated pool where each entry carries a
real `source_url` **and** the `suggested_diet` the product itself pairs with it.
The sample is chosen from that, and an explicit `url`/`text` plus `dietary`
still wins. Selection is a stable hash of the intent, not a random pick, so two
ideas get two recipes and a retry re-adapts the same one.

The retry advances to the *next* candidate. Some catalogue entries cannot be
scraped and the server answers non-2xx for them every time, so a second attempt
at the same URL spends a second credit to learn what the first already proved.

This is product-specific knowledge and it lives in the product-specific adapter,
which is the boundary §146 exists to draw.

## 149. Every real adaptation produced an empty artifact

The live server returns `{ persisted, adaptation: {…} }`. The fixture every test
was written against is the bare adaptation. `toArtifact` read `recipeName` and
`ingredients` off the envelope, found neither, and built an artifact with **no
highlights at all**.

Nothing failed. The job succeeded, the item was queued, and the artifact behind
it was empty — so no video composition could ever be chosen, and the claim
verifier had no `sourcePath` to resolve against. Both the empty video path and
the unverifiable claims had been read as separate problems for weeks.

`unwrapAdaptation` accepts both shapes. Live result on the next run: the first
video items Halyard has ever put in `pending_approval` — a real 1080×1920 render
at −14.3 LUFS built from a real adaptation — and a claims gate reporting
**5 of 6 verified against artifact** with paths like `steps[1].updated_note`.

## 150. An unreachable source must not report itself as reachable

Introduced and caught in the same session. `collectConnectorSurface` swallows a
failed tool list and returns `[]`, which is correct for the collector — an
unreachable server is not evidence about the product — but it left the handler
unable to tell "answered with nothing" from "did not answer", and it logged a
closed port as `reachable, advertised no tools`.

The tool list is now fetched by the handler, so a failure reaches the `catch`
and is reported as `unavailable — <reason>`. Verified against a closed port:
the MCP source reports unavailable while website collection is unaffected, which
is the requirement — a source that failed is not a product that lacks the
capability.

## 151. The media review stopped destroying what the voiceover measured

`review_media` finished with `set qc_results = $2`, replacing the whole object
with `{passed, gates, ranAt}`. `tts` stores the transcript, the delivery
measurements and **the caption cues** under a sibling `audio` key, and every one
of them was destroyed a few minutes after being measured.

§119 fixed the *gate list* this way and left the object around it still being
overwritten. The sharp end is captions: `loadVoiceover` reads
`qc_results.audio.captions`, so any render after this point — a retry, a
regenerate, a second platform — would burn a video with no captions onto an
asset nothing else flags. It also cost this pass its evidence: the transcript
behind a failing WER score was gone by the time anyone looked.

Both write sites now merge. The first tamper of the guard *passed*, because the
test reached a path that returns before writing; the test was rewritten to
attach a still so a write actually happens, and the re-tamper fails correctly.

## 152. The audio gate was measuring the transcriber, not the speaker

A real video failed at **WER 2.3%** against a 2% ceiling, and the brief was to
decide whether the ceiling was right rather than to move it.

Five real voiceovers were measured. Four scored 0–1.08%; one failed at 2.94%.
The diff, word by word, showed what the failures were made of: the script said
`tradeoff`, the narration said "tradeoff", and whisper wrote `trade off`. Two
errors against sixty-eight words, for a word that was pronounced correctly. The
other run's only finding was a spurious `the`. Numerals were already reconciled
by §144. And the same script that scored 2.3% scored **0%** on re-synthesis, so
the number was never stable enough to move a threshold from.

None of it is meaningful to a viewer. It is inaudible, it cannot reach the
captions — those are anchored to the script since §145 — and it touches no
product claim.

So **the 2% ceiling is unchanged**, and what it measures is what changed.
`reconcileWordBoundaries` fuses a token on one side that equals a run of tokens
on the other, because that is the same utterance written two ways. A genuine
mispronunciation still scores 40%, a wrong number still scores 25%, and a real
inserted word still scores — measured, not forgiven. The failing video re-ran
through the production path and its audio gate now reads **WER 0.0%**.

Rejected: raising the ceiling. The evidence said the measurement was wrong, not
the standard. Rejected too: replacing WER with a bag of separate rules — the
aggregate is fine once it stops counting orthography.

## 153. A link is not attached until it is known to be reachable

§111 made *generation* refuse to build a link from an unset
`HALYARD_PUBLIC_URL` and stopped there. An item drafted on a developer's machine
carries `http://localhost:3200/r/…`, and nothing between that row and the
platform looked at it again: no QC gate reads `link_url`, and the adapters treat
it as opaque. The first real publication candidate carried exactly that.

On X it is not only a dead link. The adapter's `linkStrategy` is `first_reply`,
so the link buys a **second billed post** to carry it — the run would have been
two posts, one of them a URL no reader can open.

`publish` now refuses. Refused rather than silently dropped, for the reason §111
gives: publishing the same post without its link changes what goes out, and that
is the operator's call. Clearing `link_url` is how an operator makes it, and
that is what was done for this pass, recorded in `audit_log`.

## 154. The only destructive command could publish something nobody chose

`first-contact --publish` is documented as refusing "to run without an explicit
item id". It did not. `--platform=x` parsed with `=` while `--item` expected a
following token, so `--item=<uuid>` — the spelling the sibling flag teaches —
matched nothing and was dropped. `pickItem` then fell back to whatever sorted
first.

Observed, not theorised: a dry run naming one item printed a different one, an
old 35-character post from the §143 hook defect. Neither confirmation would have
caught it — one asks for the account handle, the other for the word PUBLISH.

Both spellings are now accepted, and `--publish` refuses without an explicit id,
which is what the header always claimed. The parsing moved to `scripts/args.ts`
so it can be tested without the script's `pg` import, and `vitest.config.ts` now
includes `scripts/**` — these are shipped code, and one of them spends money.

## 155. A malformed job payload is a permanent failure, not a database error

`collect_metrics` read `String(job.payload.publicationId)`, and `String(undefined)`
is `'undefined'`, which reaches Postgres as a uuid and returns
`invalid input syntax for type uuid: "undefined"` — a message about the database
rather than about the job. It was then **retried**, spending the budget
rediscovering a row that cannot become valid.

Every sibling handler already had this guard. Now this one does too.

## 156. Halyard's draft is authoritative; a platform's is a delivery outcome

Three things get called "draft" and they ask an operator for three different
things, so they are now three different states rather than one word.

- A **native draft** is an object the *creator* sees in their own app and
  finishes there. TikTok's inbox upload is the only one among these seven
  platforms, and Halyard cannot publish it afterwards.
- A **private upload** is real content on the platform, unpublished, which
  **Halyard can still publish** over the API. YouTube's `privacyStatus: private`
  is this, and `status.publishAt` even schedules it.
- A **media container** — Instagram, Threads — is neither. The creator never
  sees it, it expires after 24 hours, and it exists to be published seconds
  later. Recording it as an unpublished upload would invent a capability.

**The conflation was live.** YouTube returned `mode: 'draft'` for a private
upload, so the queue told an operator to open Studio and finish a video that
needed no finishing — while hiding that Halyard could have published it. It is
`mode: 'private'` now, `publications.publish_mode` gained the value (migration
0039), and `readDelivery` gives each outcome its own sentence.

The dangerous half was one line in `publish`:
`mode === 'draft' ? awaiting_manual_publish : published`. The moment a third
outcome existed it would have been recorded as **published** — `published_at`
stamped, the 90-day repost clock started, metrics collected against a private
video. `statusAfterDelivery` inverts the polarity: only `direct` publishes, so a
delivery capability added later fails closed instead of claiming a post that
does not exist.

`PlatformConstraints.delivery` is the registry, deterministic and per-adapter,
with each flag carrying the documentation that justifies it. Every value is a
claim about the **API**: a platform whose web UI offers drafts by hand is
`false`. The matrix and its sources are in `PLATFORM_COVERAGE.md` §13.

Rejected: a `native_deliveries` table. `publications` already stores
`publish_mode`, `platform_post_id`, `permalink` and `manual_publish_url`, and a
second home for the same facts is how two records of one delivery start
disagreeing. Rejected too: a `native_draft` item status. Halyard's lifecycle
answers "has a human approved this"; the platform's answers "what is over
there". Collapsing them would let a native draft look like progress toward
publication, which is exactly backwards — nothing publishes because a draft
exists.

## 157. An edit re-runs what can be re-run and un-verifies what cannot

`qc_results.gates` is what the queue renders, and `editItem` left every entry
untouched. So an operator could rewrite a post and the screen went on showing
`copy: passed (0 flags)` and `claims: 2/2 verified against artifact` for words
nothing had examined — §143 again, with the operator doing the rewriting.

The two gates get different treatment because only one can be settled at edit
time. The copy gate *is* the slop filter, which is deterministic and already
runs on the new text, so it is **re-run**. The claims gate cannot be: the claims
were extracted from the old wording and checked against the artifact, and
whether they survive an edit is a question only a re-verification answers. It is
marked `not re-verified since a human edit` rather than left green.

Every other gate is returned untouched. Editing a caption does not un-measure a
render, and blanking the visual verdict would mean re-rendering to get it back.

`gatesAfterEdit` is pure and lives beside `runAllGates`, so the rule is
assertable without a server action, a database or a session.

## 158. Caption legibility is measured, not chosen

Captions were `color: brand.ink` with a `brand.background` outline, fixed,
whatever the composition put behind them. On a cream card that is legible — the
frames prove it. Over a screen recording of a product, which is exactly what the
capture path produces, it is black text with a pale halo on arbitrary pixels,
and there is no value of "brand ink" that is readable on all of them.

`captionStyle` decides from what is actually behind the words, and the rule is
not a taste: **the result is guaranteed to clear WCAG AA at 4.5:1**. A test
sweeps the colour cube and asserts it. Which brand colour is used, whether a
plate appears and how heavy the type is all follow from that measurement.

Two backdrops, because they are genuinely different problems. A **surface** has
one known colour, so the brand's own ink and paper are measured against it and
the better one wins; a plate appears only when neither clears the bar, which
happens on mid-tones where an outline cannot rescue legibility either. **Media**
has no single colour — it changes thirty times a second — so a plate is not
optional there, and it inverts on dark footage so a caption over a dark UI does
not become a bright slab.

The palette is never left. A caption may change treatment; it may not become a
colour the product does not own. An unparseable token resolves to mid-grey,
which contrasts with nothing and therefore forces a plate — guessing white would
produce a style that looks fine in the object and is invisible on the frame.

Deterministic on purpose. The visual gate already has an independent critic, and
a generator that graded its own contrast would be marking its own homework.

Rejected: picking a new font and a brighter colour. The complaint was that
captions looked poor, and the fix for that is not a nicer hardcoded style — it
is a style that is correct for each backdrop, which is the thing the old one
could not be.

## 159. A moved attribute degrades a capture rather than ending it

`aria-label="Choose your swap"` was, per the file's own header, "the one
genuinely good hook" RecipeFix offered. It moved. Production then lost three
capture jobs a day to `Selector [aria-label="Choose your swap"] did not
resolve` — three attempts each, then dead, on a page that was working fine for
humans.

The answer is not a better guess at the markup, because markup moves. A step now
carries `fallbackSelectors`: the same intent said several ways, ordered most
durable first — a test id, then role and accessible name, then visible text,
then structural CSS — and `resolveSelector` reports **which one answered**.

That last part is the point. A flow running entirely on its last candidates is
still producing footage *and* is a warning, and `selectorHealth` separates
`drifted` from `broken` so the operator learns before the day it stops.

Non-final candidates get a 2.5s probe rather than the step's full timeout.
Trying four selectors at thirty seconds each is how a capture job hits the
five-minute ceiling and dies for a reason that has nothing to do with the page.
The final candidate keeps the real timeout: if everything else has drifted, that
one *is* the step and deserves the full wait before it is called broken.

The `data-testid` candidates lead the chains deliberately. They cost nothing
while absent and become the durable hook the day RecipeFix adds them — which
remains the right fix on that side, and is now an improvement rather than a
prerequisite.

## 160. The creative plan: how a story is told, decided before anything renders

Halyard could already choose *what* to make — a format from `chooseFormat`, a
composition from `chooseVideoComposition`. It could not decide *how the story
should be shown*: which moment is the before, which is the change, what deserves
to be held on.

**Above `chooseVideoComposition`, not instead of it.** Composition selection asks
which template can carry an artifact; the plan asks what the beats are and how
long each one is. The plan's beats become `Scene[]` — the shape `layoutScenes`
has always taken — so it drives the existing timing engine rather than a second
one. A second timing system would be a second set of rounding bugs.

**No agent, and that is the decision, not an omission.** Every judgement here is
a fact about the artifact or arithmetic over it: a `swap` highlight carrying both
a `before` and an `after` **is** a transformation. Beat order, weights and
durations are structure. A model that chose its own emphasis and then rendered it
would be grading its own work, which is precisely what `review_media` stays on a
different provider to prevent.

**Product-agnostic by construction.** The planner reads `Highlight` and nothing
else — no product vocabulary, and a test asserts a non-RecipeFix artifact plans
identically. Anything that needs to know what a swap *means* stays behind the
adapter, per §146.

`planBeforeAfter` returns `null` when the artifact contains no transformation.
That refusal is the important part: an artifact with nothing that changed cannot
be told as a before/after, and the composition falls back to its old flat layout
rather than rendering an empty stage.

Live result on a real MCP adaptation: five beats — a quick hook, the
best-explained change **held** at three times the hook's weight, two more changes
as corroboration, then a `proof` beat carrying the change's own reason. Evidence
resolves to real artifact paths (`ingredients[3].changeReason`). The `proof`
scene did not exist before; it is the plan visibly changing the render.

Extension is a planner function and a `CreativeType` case, not a new
architecture. Platform differences already work through the same seam — the
number of changes shown is capped per platform, because a 9:16 frame fits about
three pairs before the bottom lands under the platform's own UI.

## 161. An item that has a voiceover and cannot read it fails loudly

This looked like a defect worth fixing: captions vanished whenever the audio
bytes could not be fetched, because `loadVoiceover` returned `null` and the
caller reads `audio?.captions`. A silent caption-led cut is something this
file's own header calls "a legitimate state", so the coupling appeared to make a
legitimate outcome unreachable.

It is the wrong reading, and the code already said so. `readAssetBytes` throws on
the Supabase path for exactly this case, with its reason written down:
*rendering would otherwise produce a silent video from an item that has audio*.
The local fallback returned `null` instead — so the same broken state failed
loudly in production and degraded quietly on a laptop.

The defect was the **inconsistency**, not the coupling. `loadVoiceover` now
throws when a voiceover asset exists and cannot be read, naming the asset. The
legitimate silent cut is unaffected: an item with no `vo_asset_id` returns `null`
before any of this and renders silently, as designed.

Not changed: `readAssetBytes` itself, which the music-bed path also uses and
where `null` correctly means "no bed available".

## 162. A creative type is a map from role to treatment, not a branch

`TransformationDiffVideo` drew beats through `if (beat.role === …)` inside
itself, so a second creative type meant either editing that file or copying its
sequencing, timing and caption wiring into a new one. The first makes one
composition the home of every creative type; the second forks the timing engine.

The seam is a **treatment set** — `Record<role, React.FC>`. Sequencing, the
`Scene[]` layout and the captions live once in `PlannedBeats`; a composition
supplies only the mapping. A future `tutorial` maps `step` to a numbered
instruction and `result` to the existing transformation card, and the
transformation file is never opened. A test asserts exactly that, by building a
tutorial-shaped set without importing anything from `compositions.tsx`.

A role with no treatment renders **nothing**. A beat drawn by a component that
was not written for it is worse than a beat omitted.

What deliberately stays out: which beats exist, in what order, and for how long.
That is `CreativePlan` (§160), decided from artifact facts before anything
renders. This file only knows how to draw a beat it is handed.

### Emphasis became visible

`hold` and `quick` were spent entirely on duration, and on a muted phone a
merely-longer scene is close to imperceptible — so the hero transformation was
not perceptibly the hero. `scaleFor` derives a type scale from the same value,
so size and duration cannot drift apart. Bounded to 0.92–1.18: a hierarchy cue,
not a licence to overflow the safe area.

### Two layout defects, both found by looking at frames

**Percentage padding resolves against width.** `paddingBottom: '28%'` on a
1080×1920 frame reserves 302px, not the 538px it reads as — so the first render
through this seam put the caption straight through the reason text. The band is
now computed from `useVideoConfig().height`. This is the kind of defect no test
asserting "the composition rendered" can catch.

**The opening was bottom-anchored like everything else**, leaving more than half
the canvas empty above the only line a scrolling viewer reads. `anchorFor`
centres the hook and bottom-anchors the rest, so ordinary beats sit directly
above the captions and the eye travels down one block. Role-driven, so a future
type inherits it.

### Remaining, and not hidden

The composition is still type on a flat brand ground, and a short beat leaves
real empty space above it. The honest fix is product media in that band — a
capture-backed treatment setting `captionBackdrop: 'media'`, which §158 already
supports — not decoration. Inventing UI to fill the frame is the thing the slop
filter exists to prevent, applied to pixels.

## §163 — Real product footage in the frame

§162 ended with the honest note that the composition was still type on a flat
ground, and that the fix was product media rather than decoration. This is that
media: a `demo` beat playing a real recording of RecipeFix adapting a recipe,
cut from a live capture, wired through the existing plan → treatment → timing →
caption path. Nothing about the visual story is drawn; every frame in the band
is a frame that was recorded.

### A recording is not footage

The first capture ran fifty seconds, of which roughly ten were the product doing
anything — the rest was a sibling flow stalled on a selector that no longer
exists. `footageSpansFor` decides deterministically which parts are worth
watching, from measured step offsets rather than step names, and `cutFootage`
trims and joins them. Cutting rather than speeding up is deliberate: a speed
ramp over a spinner is still a spinner, and §159 rejected a synthetic progress
overlay for the same reason.

Three rules came out of cutting real footage rather than reasoning about it:

**Spans are plural.** The result card appears *during* the adaptation wait, so a
single span either shows three seconds of spinner or cuts away before the result
exists. An elision is two spans joined.

**Filter by action, not by name.** `let the result settle` reads nothing like a
wait; its action is exactly that. Names are prose an author chose; actions are
the flow contract.

**The wait after an elision is the payoff.** Dropping every wait meant the
adapted result was never on screen — the piece showed the setup and then a
400ms flash of an ingredient expanding. A wait following an elided step is held.

### The refusals

- No capture produced footage → no `demo` beat. The planner never goes looking
  for a file, never falls back to a previous capture, and never names one.
- A `demo` beat whose `media` is missing renders **nothing**. Not a placeholder,
  not a mock interface, not a drawn approximation of a state nobody recorded.
- A `footage:` tag that does not parse is not footage. Nothing fills in a
  default length or points at the bundle root.
- Footage older than 30 days is not evidence. A capture is a claim about what
  the product looks like, and the failure mode is silent — stale footage renders
  perfectly.

### Product knowledge stayed in configuration

The whole product interface scaled to 1080 wide is unreadable on a phone, so the
cut crops to a `focusRegion` before scaling — crop-then-scale, because scaling
first leaves the interface at desktop size shrunk onto a phone. The *mechanism*
is generic and lives on `CaptureFlow`; RecipeFix's numbers live in that flow's
configuration, alongside its selectors. The label is `In the product`, which is
true of every product; anything more specific would be product vocabulary inside
the generic creative layer.

### Three defects the tests could not have found

**Remotion caches bundles by code and copies `publicDir` into them.** Footage
written after a bundle exists is therefore never served: the code has not
changed, the cache hits, and the render is handed the previous copy. The first
footage render 404'd on a file that had been sitting on disk for ten minutes.
The bundle now re-copies `public/` over the cached result, and `publicFingerprint`
covers size and mtime — a recapture writes the same filename, so a names-only
check would silently serve last week's product.

**`minSeconds` is a floor, not a ceiling.** A held demo beat took 8.7s of a
27.9s piece over 3.8s of footage, and Remotion froze the last frame for the
difference — four and a half seconds of stillness presented as a demo. Scenes
now accept `maxSeconds`, and the time a capped scene gives up is redistributed
to the scenes that can use it. Emphasis says how *important* a beat is, which is
right for a card, whose length is a choice, and wrong for footage, whose length
is a fact.

**The cap reached the render row and stopped there.** `PlannedBeats` mapped
beats to scenes field by field and dropped `maxSeconds` silently. The re-render
came back byte-identical — nothing threw, nothing logged. The mapping is now
`beatScenes`, a function with tests, rather than an object literal inside a
component.

### Captions are decided once for the piece

Only one beat is footage, so a per-beat caption backdrop would switch styles
mid-video, which reads as two videos spliced together. A plan carrying footage
uses §158's media plate throughout. Over a flat surface that is merely a
stronger caption, and stronger is the safe direction to be wrong in.

### What the render actually measured

`visual` passed. `retention` warns at a 16.7s static stretch — which *begins
where the footage ends*, so the capture beat is registering as the pattern
interrupt it was meant to be, and the transformation cards that follow are not.
`audio` fails on this item for reasons that predate footage: 5.5% WER and 195
wpm. Those are properties of the voiceover, not of the creative.


## §164 — Positioning is product-centric, and lives in one file

Halyard is positioned as an **autonomous product-marketing system for builders**,
not as a scheduler, an AI copywriter or a generic content generator. Those are
components; treating any of them as the identity is what produces a product
indistinguishable from a crowded market.

The substantive choice is where the system *starts*. Most social tools start with
a person describing their business, and that description becomes the brief, the
brief becomes every prompt, and nothing downstream can tell a real capability
from a remembered sentence. Halyard starts with the product — website, code, UI,
artifacts, MCP — and the operator brief is one evidence source among six. That is
not a marketing frame laid over the architecture; it is the architecture, already
enforced by `product_facts` citing `product_evidence` under a trigger, by
`deriveFactStatus` deciding status from evidence alone, and by §146's split
between generic product intelligence and product-specific artifact adapters.

**Rejected: positioning around the feature list.** Post generation, scheduling,
trend discovery, repurposing, analytics, approval workflows and autonomous
posting are all table stakes now. Claiming differentiation from having them
invites a feature comparison Halyard does not need to win.

**Rejected: absolute claims** — "the only", "the first", "no competitor does
this". No competitive research exists in this repository to support one, and an
unverifiable absolute makes every verifiable claim read as marketing too.

`docs/POSITIONING.md` is the canonical source, and it carries a four-level claim
ledger so the marketing and the code cannot drift apart silently: **Today**
(exercised against real providers), **Established** (built, unexercised or
partial), **Direction** (decided, unbuilt), **Not yet** (must not be implied).
The most consequential entries are that Halyard does not learn from performance
today, does not read third-party social content, and has published nothing —
each a deliberate sequencing decision recorded here, and each far cheaper to
state plainly than to have discovered in a demo.

## §165 — Bounded self-correction: the loop that fixes its own work

Halyard ran its gates and stopped there. A failing verdict set
`content_items.status = 'failed'` and waited for a person — so the system could
tell you precisely what was wrong with a video and could not do anything about
it. This is the loop that tries first.

```
generate → tts → render → review_media → [correct_content] ⤴
                                       └→ pending_approval
```

The controller orchestrates the pipeline that already exists. It synthesises
nothing, renders nothing and reviews nothing: it decides what the smallest
useful change is, applies it, invalidates exactly the gates that change can
reach, and re-enters the chain at the earliest stage that has to run again.
`tts` already releases the renders it gates and `render` already enqueues
`review_media`, so re-entering at the right point is enough — including
enqueuing the controller again with the new verdict.

### The rule is a table, not a judgement

The obvious design is to hand a failing artifact to a model and ask what to do.
That produces a plausible answer every time, **including for defects that cannot
be corrected by generation at all** — missing evidence, absent testimonial
consent, a measurement that never ran.

Five of the eight gates already emit `{ rule, severity, message }`, and that
rule string is a stable identifier chosen by whoever wrote the check. So the
mapping from "what failed" to "what to change" is a table keyed on it, written
before any artifact fails. No model is consulted anywhere in the decision path.
`policyCoverage.test.ts` reads the gate sources and fails if a rule has no
entry — the technique `handlerCoverage.test.ts` uses on `JOB_KINDS`, and it
immediately found four uncovered `delivery.*` rules.

A model writes in exactly two places — revising copy and rewriting a narration
script — and neither is asked whether a gate was right. Whatever comes back goes
through the same deterministic gates, because `writeDraft` and `writeVoScript`
already run the slop filter and the claim verifier over their own output and
refuse to return copy that fails.

**Worth naming: the copy half of self-correction already existed.** `writeDraft`
has always generated, gated, called `buildFeedback` and retried. What it could
never see is anything measured *after* copy time — audio, frames, retention,
coherence — because those live in different jobs. That gap is what this fills.

### Two corrections that look obvious and are wrong

**Word-error is a script fix, not a re-synthesis.** The tempting answer is "say
it again", but synthesis of the same script is near-deterministic: the second
attempt reproduces the same mispronunciation and the loop has paid a provider
call to learn nothing. The lexicon is worse — `voice_lexicon` requires a
`phonetic`, and a machine inventing one is fabricating evidence about how a word
sounds. What can be corrected is the script: spell the numeral, hyphenate the
compound.

**Pacing is not fixed by writing fewer words.** `audio.pacing` is
`scriptWords / measuredDuration`, and a synthesiser reads at roughly its own
rate — so cutting words shortens the audio proportionally and the ratio barely
moves. What moves it is sentence structure: full stops become pauses, pauses
lengthen the audio without adding words. And a read that is too *slow* is not
correctable at all, because the gate's own remedy is a higher synthesis speed
and `SynthesisOptions` has no speed control. It escalates rather than pretending.

### Invalidation is computed from what was written, not what was allowed

Three places already answered a version of "what does this change invalidate" —
`gatesAfterEdit` (§157), `regateHookedBody` (§143), and `review_media`'s merge —
each correct for exactly one change. This is the general form, and the three
remain, because they encode caller knowledge the table does not have.

The governing rule is that **correctness beats economy**: the question each entry
answers is not "did this probably change the gate's input" but "can I *prove* it
did not". A copy revision that left the narration alone keeps its audio verdict;
one that rewrote the script does not — and which of those happened is read from
the components the applier reports actually writing, not from the ones its action
permits. An invalidated gate becomes `skipped` with a reason, never dropped and
never left green, so a required gate that is not re-established still blocks.

`ACTION_SCOPE` states what each action may and must not touch, and `assertScope`
checks it against what really changed. A `resynthesise_voiceover` that rewrote
the copy is a bug, and it is caught at the seam rather than found later in a diff.

### Stopping

- **All required gates pass** → back to `pending_approval`, and no further.
- **Budget spent** → three corrections or $2, whichever binds first; the best
  iteration is preserved and the operator is told what was attempted.
- **Uncorrectable** → missing evidence, absent consent, an unknown rule, a
  correction already tried twice without clearing its target, or a provider that
  will not answer. Each escalates with a sentence saying why.

A later iteration is never assumed better. Among iterations with no blocking
gates, fewer warnings wins, then **the earliest** — the anti-churn rule, because
two passing versions are both publishable and "the model liked it more" is not a
measurable reason to prefer the more expensive one.

### The history is append-only, and enforced

`content_iterations` refuses UPDATE and DELETE by trigger. The operator-facing
promise is a readable history — version 0 failed because X, version 1 attempted
Y, version 2 passed — and a history that can be rewritten is not evidence of
anything. §151 is why that is a trigger and not a convention. Each row is written
once, complete: the correction chosen *in response to* an iteration is stored on
that iteration's own row, which is what makes every row final at insert time.

Cost reuses `agent_runs.cost_usd`, summed over the window between iterations. It
is a window attribution rather than a per-item ledger — `trigger_ref` holds a job
id — and the column comment says so, because a number that looks exact and is
not is worse than one that admits its method.

### What real execution found that the tests could not

**A false regression.** The first live run cleared the voiceover so `tts` would
produce a new one, the controller ran again before `tts` had, and the regression
check saw `hasAudio` go true → false and called it a regression. It is the
correction's own mechanism, observed halfway through. The fix is not a softer
check but a refusal to judge an unfinished rebuild: while any invalidated gate is
still `skipped`, there is nothing worth judging.

**A rebuild that rebuilt nothing.** `tts` releases renders whose status is
`queued`; after a successful render those rows read `done`. So a voiceover
correction produced new audio, released nothing, and left the old video in place
with the media gates never re-running — reported as `rendersReleased: 0` in a log
line that otherwise looked like success.

**A provider failure burning the retry budget.** Anthropic credits ran out
mid-correction, `writeVoScript` threw, and the job died after three attempts with
no iteration recorded and nobody told. Every attempt bought the same 400. It now
escalates on the first occurrence, and says explicitly that this is a failure of
the loop rather than of the content.

**Nothing could rehydrate a stored artifact.** `content_items.product_artifact`
holds the provider's raw JSON; the generic `highlights` wrapper every downstream
component reads is derived and was never stored. That was fine while only
generation used it, because generation had just built it. `rehydrateArtifact`
closes it, keyed by `connector_config.adapter` like connectors are.

### Two guards that were not guarding what they claimed

**The append-only trigger blocked its own cascade.** §165 said the
`on delete cascade` from `content_items` was "deliberately still allowed —
the trigger guards edits to history, not the removal of an item that no longer
exists". It was not allowed: the trigger refused every DELETE, cascades
included, so any item with correction history could never be removed and a
retention purge or an erasure request would fail on a foreign key nothing was
permitted to clear. The fix reads the one signal that cannot be forged —
Postgres deletes the parent before the cascading children, so an absent parent
*is* the cascade, and a direct delete still finds the item present.

**And the test that proved it proved nothing.** Every test in
`contentIterations.test.ts` opened `select id from content_items limit 1` and
bailed with `if (!itemId) return`. An isolated database is built from the
migrations alone and seeds nothing, so `itemId` was always empty and all seven
tests returned before their first assertion — including the one asserting the
cascade worked, and the one asserting the trigger was doing the work. The file
reported green while exercising nothing, which is §143 and §70 again in code
written to prevent exactly that. It now builds its own fixtures and asserts
`itemId` is a real uuid before anything else runs.

**The correction claim protects spend, not rows.** Two controllers on one item
would both read the same history, both decide the same correction, and both
act — and the unique `(content_item_id, iteration)` key would hide the loser's
*row* while its ElevenLabs synthesis and its render had already been paid for.
The queue is the first line: `review_media` now enqueues with a **stable**
dedupe key, and `jobs_dedupe_idx` is unique while a job is queued *or running*,
so the `Date.now()` that used to be in that key was defeating the protection the
index already provided. A session advisory lock is the second line, for a job
inserted by a path that skipped the key.

The first version of the concurrency test counted iteration *rows* and passed
with the claim removed — because the unique key already guaranteed one row. It
counts side effects now, and the tamper produces
`['review_media', 'review_media']`.

### `skipped` means two different things

Found by looking at the *rendered operator view* rather than the database, which
is the only reason it was found at all. Every version of a real item's history
listed `destination.unspecified — no link` and `proof.unspecified — no quoted
testimonial` as defects it had failed on. Both gates were `skipped` because they
genuinely had nothing to examine: the post has no link and quotes nobody.

A **required** gate that did not run is the "never verified is not passed" rule
this codebase is built on, and it is a real defect. An **unrequired** one is a
check with nothing to look at, and recording it as a defect is noise in the one
screen that exists to explain what went wrong. `defectsFrom` now takes the
required set and only manufactures a defect for the first kind.

It never affected a decision — `blocking()` has always ignored unrequired gates
— which is exactly why the database looked fine and the screen did not.

### Implemented, and not

**Implemented:** bounded self-correction — detection, diagnosis, a deterministic
correction policy, dependency-aware revalidation, regression protection, stop
conditions, cost bounds, an append-only history, and an operator view of it.

**Proven live:** `accepted`, `corrected`, `rejected_regression` and `escalated`
— the last twice, including against a genuinely unavailable provider.

**Not yet proven:** a correction that clears its targeted defect and is accepted
on the following pass. That is the loop closing, and it is blocked on Anthropic
credit rather than on anything in this design. The honest reading of §165 today
is that every mechanism is verified and the end-to-end success case is not.

**Not implemented, and must not be read as such:** performance-driven learning
from published results. That remains exactly where `POSITIONING.md` §11 puts it —
zero publications, zero metrics, zero scores. This loop makes Halyard better at
the artifact in front of it. It learns nothing across artifacts.

## §166 — Setup footage is executed, not shown

The first capture-backed render spent roughly half its hero beat on work no
viewer wants: it opened on a **blank white page**, dismissed a promo bar, and
sat on a spinner. The product's actual output — the adapted recipe — arrived in
the last moments of a 3.8-second beat that existed to show it.

A flow step can now say `setup: true`.

### Why this is not `elide`

The two look similar and mean opposite things, and collapsing them would lose
the more valuable one.

`elide` is a **claim about the product**: real work happened, here is how long
it took, and the edit cuts it with that measured duration as a caption. It is
the honest replacement for the speed ramp and synthetic progress overlay §159
rejected. The adaptation wait is elided and must stay that way.

`setup` says **there is nothing to tell the viewer**. A page loading, a banner
closing, a placeholder disappearing. No caption, because no claim.

A test asserts no step carries both.

### Not shown is not not-run

The distinction the whole design rests on. A setup step executes exactly as
before: it is verified, its selector health is recorded, its offsets are
measured, its failure still fails the flow. The artifact depends on it — without
the page load there is no adaptation to film. `setup` is read in exactly one
place, `shows()` inside `footageSpansFor`, and it withholds screen time and
nothing else.

It is checked *before* the payoff rule, so a setup step cannot be promoted back
in by happening to follow an elision.

### Where the knowledge lives

In the flow configuration, beside that flow's selectors and focus region —
because which steps are setup is knowledge about *this product's* flow. The
footage engine stays product-agnostic and guesses nothing (§146, §163). Nothing
in `packages/render` or the selection engine knows what a "recipe" is.

### What was classified, and what deliberately was not

**Setup:** `open the converter` (navigation to a blank page), `dismiss the App
Store banner` (chrome, zero product information), `wait for the demo card to
clear` (a placeholder disappearing — the spinner that was on screen at five
seconds in the previous render).

**Kept, deliberately:** `switch to the Link tab` and `paste the recipe URL`.
Both were on the list of suspected waste and both survived inspection: together
they are the product's central claim made concrete — *any recipe URL on the
internet* — and the author had already marked the first with narration saying
so. A rule that "early steps are setup" would have cut them. Judgement about
what a viewer wants to watch is the reason this is configuration rather than a
heuristic.

`choose gluten-free`, `submit`, the settle and the reason reveal are the story.

### Measured, on real captures

A live capture through the production path, and a real render:

| | before | after |
|---|---|---|
| cut length | 3.80s | 3.05s |
| first frame | blank white page | rendered product UI |
| payoff reached, within the cut | ~2.0s (53% pre-payoff) | ~1.0s (33%) |
| payoff reached, within the video | ~6.5s | ~4.0s |
| demo beat | 2.93→6.73s | 3.03→6.10s |

The time a viewer waits to see the transformation fell by roughly two and a half
seconds. Each transformation card gained about 0.2s from the freed budget, via
the existing timing engine — no scene arithmetic was written for this.

The transition needed nothing new: the `Rise` treatment already fades a beat in,
and the span join is the same plain concat cut §163 established.

### Not fixed here

The transformation cards still leave about half the frame empty above them.
`anchorFor` is the right seam, but the fix is not the one-line change it looks
like — centring reintroduces a gap above the caption, and filling the band is a
type-scale decision affecting every non-hook beat. It is the next visual task,
not a rider on this one.

## §167 — A transformation should be the largest thing on screen

The transformation cards used about a fifth of the frame they were given.
Measured on a real render: 242px of ink in a 1152px band, with 905px empty
above it.

The obvious reading is dead space, and the obvious fix is to move the card. Both
are wrong, and §166 already said so without knowing why.

### The cause was type size, not position

Every size in the card was a fixed constant — before 44px, after 66px, reason
32px — chosen once for a dense transformation and then used for every one.
A short change like *2 large eggs → 1 flax egg* draws roughly 330px of type
whatever band it is placed in. Moving that block up, down or to the middle
changes where the emptiness sits and nothing else.

The sharper version of the same finding: the **hook headline was 96px and the
transformation was 66px**. The line that orients the viewer was typographically
louder than the thing the piece exists to show.

### Density selects the scale; emphasis selects the target

Two inputs, kept separate, exactly as §160 requires:

- The **planner** decides which change is the hero. That is `emphasis`, and it
  now maps to how much of the band the beat should command — `hold` 0.74,
  `normal` 0.62, `quick` 0.54.
- The **treatment** decides what type size reaches that target for *these*
  words. That is density, and it is a search rather than a formula.

Neither recomputes the other's judgement, and no model is involved.

**Emphasis as a target, not a multiplier.** The first attempt multiplied an
emphasis factor onto a fitted scale, which pushes a held card past the band it
was just fitted to. Selecting a larger target instead keeps every outcome under
the ceiling by construction.

**A search, because height is not linear in scale.** Bigger type wraps sooner,
so a card at 2× can be more than twice as tall. Dividing a target by the height
at scale 1 overshot badly — a real transformation aimed at 62% of the band and
landed at 85%, because three lines had become five. Stepping down from the cap
and taking the first scale that genuinely fits accounts for rewrapping.

Bounds are explicit: 0.8–2.0, with a hard 92% band ceiling underneath and a
floor below that for pathological content. Text does not grow until it fills the
screen — a two-word card is capped, and it is capped by width anyway.

Hierarchy survives every scale because all three sizes scale together: the
ratios *are* the hierarchy. A missing reason contributes nothing to the
measurement and reserves no space — reserving it would be §160's refusal to
invent a reason, expressed as layout.

### Measured, on real renders

| | before | after |
|---|---|---|
| ink in the 1152px band | 242px (**21%**) | 586px (**51%**) |
| empty above the content | 905px (79%) | 557px (48%) |
| `after` type, real card | 66px | 109px |
| held card | — | 55% of band |
| card with no reason | — | 42% of band, no reserved gap |

The hook is 96px; the transformation is now 109px at normal emphasis. The thing
being introduced is finally larger than its introduction.

The residual upper band is intentional. Two-thirds is the target because a card
pressed against both edges reads as cramped, and the caption needs the eye to
arrive at it rather than collide with it.

### A defect the larger type exposed

The strike on the before was a single absolutely-positioned rule at `top: 50%`
of the block. That is a strikethrough only when the before is one line; at two
lines it sits *between* them and reads as an underline of the first. Invisible
at 44px, obvious at 88px. It is now a `line-through` copy of the text stacked
over the plain one and clipped horizontally, which strikes every line and keeps
the left-to-right draw that makes the change something the viewer watches.

### Not built

No layout engine, no second caption system, no per-platform branch, no model.
Captions still come from `captionStyle` and were not touched; card typography
and caption typography remain separate systems, which is why the caption band
could be excluded from the measurement cleanly.

## §168 — Capture the product at the shape it is published in

The demo beat left about a third of its band unused, and the product UI inside
it was too small to read on a phone. Both had one cause.

### The cause was the capture's aspect ratio

`adapt_and_reveal` recorded a **1280×900 desktop window**. Cropped by its focus
region and scaled, the cut was 1080×900 — **1.20:1** against a band of
**0.81:1**. Fitting that by width gives a 936×780 video in a 1152px band, so
328px (28%) of slack remains no matter where it is placed. Unlike the
transformation cards (§167), no scale removes it: a recording's aspect ratio is
a property of the file.

The second symptom came from the same place. A desktop layout renders at ~998
CSS pixels and is then squeezed into 936 device pixels, so the product's own
type arrives at roughly 0.94× — the ingredient rows measured a handful of pixels
tall in a 1080-wide frame.

### Cropping harder was the obvious answer and the wrong one

A portrait crop of a desktop layout cuts the second ingredient column, and those
columns are the transformation evidence. §163's rule — never crop out the thing
being demonstrated — rules it out.

### The lever is the viewport, not the crop

A phone viewport needs no crop, because the product's own responsive layout
already answers the question: at 430px the ingredients stack, the type is set
for a hand, and the recording is the shape a social viewer actually sees.
`cook_mode_timer` has captured at 430×932 since it was written. This flow was
the outlier.

Every selector the flow depends on was verified to resolve at the new viewport
**before** the change, by loading the page and walking the steps up to but not
including submit — so the check cost no adaptation credit.

The old `focusRegion` described where a result panel sat *in a desktop window*.
That window no longer exists, so it was removed rather than re-guessed: a region
describing a layout the capture no longer produces is worse than none.

### Fitted, not stretched

`BeatStage` sets `overflow: hidden`, so a recording taller than its band lost
its bottom edge silently — and a portrait capture is exactly that shape. The
footage is now bounded in both dimensions with automatic sizing, which fits it
at its own aspect ratio: no distortion, no letterbox bars, no clipping. The
browser reads the intrinsic aspect from the file, so nothing has to be told the
footage's dimensions or kept in sync with them.

The band arithmetic is now computed once by `PlannedBeats` and threaded to the
treatments, replacing three independent derivations. As a side effect the
treatments need no Remotion context for geometry, which is what lets the
"no footage renders nothing" refusal be asserted directly.

### Measured, on real renders

| | before | after |
|---|---|---|
| capture viewport | 1280×900 | 430×932 |
| cut aspect | 1.20:1 | 0.46:1 |
| band occupancy | 65% | **100%** |
| product CSS width → device px | 998 → 936 (0.94×) | 430 → 485 (1.13×) |
| ingredient rows | unreadable at a glance | legible |
| evidence cropped | — | none |

The progression now measures HOOK 20% · DEMO 100% · CARD 56% · CARD 60% ·
PROOF 21%.

### What this does not fix

The demo occupies **45% of the frame width**. A portrait phone screen inside a
portrait frame leaves horizontal margin, and that is inherent rather than
accidental — it reads as framing, but it is not free space that has been won
back. Filling the frame edge-to-edge would mean cropping the phone capture
vertically to the band's aspect, and the meaningful region moves during the
demo (input at the top early, result later), so a fixed window would cut the
payoff. Doing it properly needs **per-step focus regions**, which is a camera
abstraction this pass deliberately did not build.

A defect found along the way: the media container was full-width, so the
hairline border traced a box around 55% empty ground rather than the footage.
`alignSelf` did not fix it — `Rise` renders a plain block, not a flex parent.
It is shrink-wrapped and left-aligned now, sharing an edge with the label above
and the cards that follow.

## §169 — Evidence carries its weight, and provenance survives the render

Three things, found by auditing rather than by looking at one more frame.

### Provenance died at a boundary nobody was watching

`planBeforeAfter` has set `sourcePath` on every beat drawn from the artifact
since §160, and `creative.test.ts` asserts it — **on the plan**. The mapping into
`renders.input_props` was an object literal inside the generate handler and did
not copy it, so the thing that actually ships could not say which artifact path
any of its beats came from.

Nothing failed, because nothing looked. The guarantee held exactly as far as the
test's reach and stopped at the moment it started mattering.

The mapping is now `beatsForRender`, extracted so the boundary is testable, and
a tamper that drops the field fails two tests.

Provenance is **carried, not drawn**. A viewer has no use for
`steps[3].updated_note`, and printing an internal path on a social post would be
noise imitating rigour. It travels for the operator surface and for anything
auditing a render after the fact.

### The evidence beat was the thinnest moment in the piece

21% of its band against 56–60% for the transformation cards beside it — §167's
defect in a different treatment, with the same cause: fixed type sizes.

It now measures 50%. It also refuses to render at all when the artifact carried
no reason: the planner only emits this beat when a change explains itself, so a
lone "WHY" over blank ground would be inventing evidence expressed as layout.

**Quoted evidence is deliberately not special-cased.** The proof gate verifies
testimonials against stored rows with recorded consent, but no planner path
builds a proof beat from one — the only producer is a change's own `reason`.
Styling a quotation nothing can emit would be architecture for a content shape
that does not exist.

### The search is shared; the measurement is not

The first attempt reused `cardDensityScale` directly, which measures against a
transformation's 66px heading — and then drew the note at its own 54px. It aimed
at 62% of the band and landed at 35%.

`fitScale` now holds the search and each treatment supplies its own `heightAt`.
Sharing the *search* is one rule in one place; sharing the *measurement* is a
silent miss whenever the bases differ.

### Audits that changed nothing, and why that is the result

**Creative-type selection — verified.** Across seven artifact shapes it refuses
on an empty artifact, a null artifact and a note without text, and an artifact
with no transformations correctly selects `ChefNoteCard` rather than being
forced into before_after. `SubstitutionExplainer` is unreachable while
`TransformationDiff` is enabled, because its condition is a strict subset and
selection is fixed-priority — reachable only through per-account composition
enablement. Documented, not changed: fit-based scoring with one built planner
would be speculative.

**QC → correction coverage — verified.** 92 gate rules resolve to 11 distinct
correction paths with nothing unmapped. Five escalate by design.

**The per-flow capture gate — verified in production, with numbers.** 13 capture
jobs died of `swap_toggle` selector drift before §163's per-flow gate deployed;
**0 have died since, and 10 have succeeded.** `swap_toggle` itself remains
drifted: all five declared candidates return zero on the live page, and the idle
`/adapt` carries no swap UI at all, so it cannot be re-derived without spending
an adaptation. That is product drift, not a Halyard defect, and the system
already degrades the way it was designed to — the root flow records and the
operator is told.

### Correction appliers had no tests

The controller's decisions have been tested since §165. The code that carries
them out — the code that clears a voiceover, requeues renders and spends
provider calls — had none. A wrong decision produces a bad correction; a wrong
applier spends money and writes an iteration row claiming it did something else.

18 tests, all on deterministic paths that need no provider, which is precisely
why the gap mattered while Anthropic is unavailable.

## §170 — The correction loop closed, and two defects only success could reveal

The one disposition that had never executed — a correction that **clears its
targeted defect and is accepted on the following pass** — ran for real against
item `0685510a`: `remeasure` → `rewrite_vo_script` → **accepted**. The narration
went from 183 words per minute to 172, inside the 140–175 window, with word
error at 1.6%.

It ran on **OpenAI**, through the provider seam that already existed. Anthropic
is credit-blocked and was not called.

### No fallback was added, deliberately

`resolveLlmProvider`, `modelsFor` and `createLlmClient` already make the provider
a runtime choice, and `LLM_PROVIDER=openai` is an explicit override that wins
over key presence. `describeLlmProvider` reports *"chosen explicitly"* and
`agent_runs` records the model that actually served each call, so which vendor
produced a given artifact is already answerable.

Automatic failover was considered and rejected for now. A credit-exhausted key
still *looks* real, so the resolver keeps choosing Anthropic — which is a
configuration problem with a configuration answer. Silently retrying a second
vendor on failure would double the cost of every genuine outage and hide the
condition that caused it. Explicit selection is the safer default; if failover
is ever wanted it belongs in `createLlmClient`, recording requested vs actual.

### An accepted item never reached the approval queue

`review_media` sets a failing item to `failed`. The *correct* branch moves it to
`draft` while a rebuild is in flight. The accept branch promoted only
`where status = 'failed'` — so an item that was corrected and then accepted
stayed in `draft`: out of the queue a human works, carrying a full history that
said it had passed.

Unreachable until a correction actually succeeded, which is why fifteen passes
of architecture work never found it and the first real success did.

The promotion now covers `draft` as well, narrowed to drafts **this loop
created** — a prior `corrected` iteration is the evidence. An operator's own
work in progress must not be pushed into the approval queue behind their back.

### A malformed snapshot could brick an item's controller

`snapshot` is jsonb, and the regression check reads `snapshot.gates.map(...)`.
A row written by an earlier version — or by hand during an incident — crashes
the controller for that item **permanently**. The coercion existed in
`toRecord`; the regression check built its `previous` record inline and bypassed
it. One conversion, one place, and a missing snapshot now compares as "nothing
known" rather than throwing.

### Verified without changes

**The empirical chain is complete.** `publish` → `publications` →
`collect_metrics` at +1h on a decay schedule → `post_metrics` →
`score_performance` → `performance_scores`, with `historicalConversion` feeding
idea scoring and the scorer excluding posts it never measured (§68). There is no
missing link: the first real publication becomes the first empirical
observation.

**X is verified live**, by one `GET /users/me` — a read, not a publish. Formats
text, image, video.

**Production has no connected accounts.** Every production row is `pending_auth`
with no credential, so the deployed worker cannot publish at all. Every working
credential is local. This is the single largest gap between the current system
and production operation, and it is an operator action rather than an
engineering one.

## §171 — swap_toggle was never a selector problem

Thirteen production capture jobs died on *"find the swap control"*. The
diagnosis was wrong twice, and both wrong diagnoses were reasonable.

**First it looked like selector drift.** §159 built a five-candidate fallback
chain, which was the right response to the evidence available. Then all five
candidates failed, which looked like the product having removed the feature —
and §170 probed the idle `/adapt` page, found no swap UI at all, and recorded it
as external product drift needing an operator capture to diagnose.

It was neither. Three facts, each cheap to establish and none established until
now:

1. **The control is exactly where the flow always said it was.**
   `[aria-label="Choose your swap"]` is present and visible — on **`/`**, not
   `/adapt`. Its two options carry `aria-pressed`, so the flow's compound click
   selector was correct too.
2. **It does real work.** Clicking the unpressed option rewrote the ingredient
   from *"1 can (400g) jackfruit, drained"* to *"150g soy curls, rehydrated in
   warm broth"*, with the reason line beneath it. Verified before changing
   anything, because filming a marketing still and calling it product behaviour
   is the failure this codebase exists to prevent.
3. **`flow.path` does not navigate.** It is metadata for `sourceUrl`. This flow
   had no `goto` step because it was written to inherit the page
   `adapt_and_reveal` left behind — and `runFlowChain` opens a fresh blank page.
   Run as a root flow it was looking for the control on `about:blank`.

That third fact is why the earlier diagnoses failed: the failure screenshot was
a **blank white frame**, and a blank frame reads as "the page changed" rather
than "the page was never opened".

### The fix

`path: '/'`, a portrait viewport matching §168, its own `goto` marked
`setup: true` (§166 — a page load is not story), the verified `aria-label` as
the primary selector with the `data-testid` leading the fallbacks so the flow
moves back to it automatically if the product ever ships one, and `dependsOn`
removed.

Dropping the dependency matters as much as the selector: it is the coupling that
let one drifting flow take down the other, and the homepage card is always
present, so this flow needs no prior adaptation and spends no credit.

Verified by a real capture: 1.29s of footage at 1080×2340 showing the swap and
its reason. **Zero credits** — `consumesCredit: false`, and every diagnostic
probe stopped short of submitting.

### The invariant that would have caught it

A flow that can run as a root must navigate itself. Tested for every flow, with
the navigation required to be marked `setup`.

### Known quality issue, not fixed

A sign-in modal ("Continue with Google / Continue with Apple") overlays the
lower third of the recovered footage. The swap, its badge and its reason are all
above it and fully legible, so the capture is usable. Dismissing it wants the
same treatment `adapt_and_reveal` gives the App Store banner — an optional
`setup` step — but the selector has not been verified and this pass does not
guess at selectors.

---

## 172. The navigation is organised by the operator's questions, not by ours

Twenty-nine sidebar links over three groups named *Today*, *Plan* and *Configure*.
Every group named a piece of Halyard's own machinery — Swipe file, Hooks, Series,
Readiness, Pronunciation, Agents, System — and none of them named something a
person arrives wanting. The list had no ceiling: each feature added a row, until
the sidebar was a table of contents for the repository.

**Chosen:** seven primary destinations, each answering exactly one question —
Home, Create, Content, Calendar, Inbox, Analytics, Accounts — with everything
else under a collapsed **More**, grouped by purpose.

**Rejected:** deleting anything. 29 destinations went in and 29 came out; the
count is asserted by a test against a frozen baseline, not remembered. A
navigation that is smaller because it does less is not the goal.

**Rejected:** a search-driven command palette as the primary answer. It works
only for someone who already knows the name of what they want, which is exactly
the operator this navigation was failing.

`<details>` rather than `useState`, so the shell stays a server component. The
disclosure opens itself when the current page is inside it.

### Three bugs, one cause

The three problems reported from a real session were all **reachability**, not
missing capability:

- Switching products did nothing. The chip wrote `?product=<id>` and the layout
  called `getCurrentProduct()` with **no argument** — a parameter that had
  accepted a `requested` id since it was written, and never once received one.
  The same shape as every other orphaned parameter this codebase has found, and
  invisible for the same reason: a query string nobody reads is not an error.
- Clicking a `NOT CONNECTED` account did nothing. The rows were plain `<div>`s.
  They reported a problem and linked nowhere.
- Products could not be found. `/products`, `/products/new` and `/products/[id]`
  all existed, filed under *Plan*, never referenced from the product switcher the
  operator was actually clicking.

**Capability is not reachability.** All three features worked perfectly. None
could be operated from where the operator was standing. The lesson generalises:
a feature that ships without an affordance pointing at it has not shipped.

**Chosen for the switcher:** a cookie, set by `GET /api/product`, which validates
the id against the real product list and refuses off-origin redirects.
**Rejected:** the query parameter it already had — in the App Router a **layout
does not receive `searchParams`**, only pages do, and the switcher lives in the
shell that the layout renders. The parameter could never have worked.

**Chosen for the rows:** a link to `/accounts#<platform>`, landing on the one
card that can fix it rather than the top of a page holding seven.

### `next build` is part of verification

`PRODUCT_COOKIE` exported from a route handler typechecks cleanly, passes every
test, and fails the production build: *"not a valid Route export field."* A route
file may export only route fields. The constant moved to `lib/product.ts`.

Another entry in the long list of failures whose symptom is a green result.

### Connection exhaustion, mitigated and not cured

`EMAXCONNSESSION` under load: the web tier runs against the **session-mode**
pooler (port 5432, one Postgres connection per client) at `max: 5` per lambda,
and the real ceiling is `max × concurrent instances`. Lowered to 2 with idle and
connection timeouts.

That is mitigation. The cure is moving the **web tier** to the **transaction**
pooler on port 6543, which is safe: the web tier holds no session-scoped SQL.
The **worker must stay on session mode** — §165's correction claim is a
`pg_try_advisory_lock`, which is session-scoped and becomes silently useless
behind a transaction pooler. Silently is the dangerous part: the lock would
appear to be taken and would guard nothing.

This is an operator action. Vercel returns `DATABASE_URL` as `[SENSITIVE]`.

### X, Instagram and Threads

Diagnosed by constructing and inspecting the real authorize URLs. Redirect URIs,
scopes and PKCE parameters are all correct. Each fails at the provider because
the deployed origin is not registered in that provider's dashboard. No code
change would fix any of them, and none was made.

---

## 173. Three connection bugs the type system was happy with

Every account-connection failure in this pass was a **configuration** failure that
compiled, typechecked and passed the suite. None was catchable by "does it build" —
only by asserting the shape of what we send against what the provider documents.

### Threads is not the Meta app

`PLATFORM_CLIENT_ENV.threads` mapped to `META_APP_ID`, and a test asserted that
Instagram and Threads shared credentials — encoding the bug as the requirement.

Meta's documentation is explicit: *"For Threads API implementation purposes, use
the Threads app ID and its corresponding app secret,"* and the authorization
reference names `client_id` as *"Your Threads App ID."* Adding the Threads use
case to a Meta app mints a separate id.

**Chosen:** `THREADS_APP_ID` / `THREADS_APP_SECRET`, with `resolvePlatformClient`
falling back to the Meta app and **reporting that it did**. Some apps genuinely
report the same value, and an operator who has not split them yet should get the
behaviour they had — but never silently. **Rejected:** a hard switch, which would
have broken the running deployment on deploy.

The resolver also refuses to satisfy one platform from another platform's
credentials, which would connect an account with the wrong app entirely.

### The Instagram dialog was unversioned

`GRAPH_VERSION` is pinned to `v23.0` for every Graph call, but the login dialog was
`https://www.facebook.com/dialog/oauth`. An unversioned dialog resolves to the
*oldest* version Meta still serves — by definition the one closest to removal. It
would have started failing on Meta's deprecation schedule rather than on any change
here, while the pinned constant sat there looking correct.

### `requireOperator` throws, and a route handler turns that into a 500

`GET /api/oauth/x/start` answered an expired session with a bare 500. A page turns
that throw into an error boundary; a **route handler** turns it into an opaque
error page. The operator clicks Connect and gets a blank failure that reads exactly
like a broken integration rather than "sign in again."

`operatorOrSignIn` returns the operator or the redirect, preserving the intended
destination.

### The values a provider needs are now computed, not remembered

Every provider validates the redirect URI by **exact string match** and none of them
names the mismatch in the error, so a nearly-right URL fails identically to a
completely wrong one. Telling an operator the right value in a chat message fixes it
once; showing it on the card, derived from the same `callbackUrl` helper the OAuth
route uses, fixes it for every future deploy and origin change. A test asserts the
displayed value equals the sent value for all six OAuth platforms.

### The two tiers need opposite poolers

Web wants **transaction** (6543); worker needs **session** (5432). The failure modes
are not symmetric:

- Web on session mode fails **loudly** — `EMAXCONNSESSION`.
- Worker on transaction mode fails **silently**. `pg_try_advisory_lock` is
  session-scoped; behind a transaction pooler it is taken and dropped around one
  statement and guards nothing. Two workers would both believe they held the
  correction claim, and the only symptom would be duplicated spend.

**Chosen:** `assertPoolerFor` **refuses to start** the worker on a transaction
pooler. A silent correctness failure is worth crashing over; the web tier only
warns, because session mode there is survivable with a small pool.

### What was not a bug

X's authorize request is correct against X's current documentation — endpoint,
every required parameter, `S256`, space-separated scopes, `offline.access` for a
refresh token. *"Something went wrong — You weren't able to give access to the App"*
is raised **before consent**, so it is never a scope-grant problem: it is the
callback URI, the app type, or OAuth 2.0 being off. Halyard sends a client secret on
token exchange, which makes it a confidential client, so the X app type must be
**Web App, Automated App or Bot** — a Native App or SPA is a public client and the
exchange is refused.

Bluesky's app-password path is correct and unchanged. It remains the one manual
credential step, and the form on Accounts is the only correct place for it.

---

## 174. A dead test suite, and the bugs it was hiding

`HALYARD_DEV_UNAUTHENTICATED=1` did nothing.

The check sat inside `if (!supabaseConfigured())`, so on any machine with Supabase
keys in `.env.local` — every real development setup — the flag was read, ignored,
and the app kept redirecting to `/signin`. Nothing said why.

It took the browser suite with it. Playwright cannot sign in to Supabase, so every
spec that opens a protected page had been failing: `e2e/accounts.spec.ts` was five
of six, and a full run was **2 passed**. After moving the check ahead of the
Supabase branch — `NODE_ENV !== 'production'` was always the guard that mattered,
and is now asserted directly — the same run is **128 passed**.

A dead E2E suite is worse than no E2E suite. It is green when skipped, ignored
when red, and it silently stops being evidence. What it had stopped reporting:

### 158 contrast failures

`text-muted/60` composited to `#a79f98` on the card behind it — **2.33:1**, half
of what a person needs — once per skipped gate on every queue item. Dimming the
one state an operator most needs to notice until it cannot be read.

`--color-muted` itself cleared 4.5 on `surface` and `canvas` and failed on the
tinted backgrounds it is actually used over: 4.31 on `primary/25`, 4.28 on
`danger/10`. Darkened to `#6e635c`, the lightest value clearing 4.5 on every
background axe measured — solved against those, not against white.

### A post editor with no name

The `<textarea>` that edits what gets published had no label. Thirty-five of them
on a full queue; the largest critical finding in the product.

### Previews no keyboard could reach

The preview strip scrolls horizontally and could not be focused, so every image
past the fold did not exist for a keyboard. The same defect `Card.scrollLabel`
was built for, on a plain `div` that never went through `Card`.

**Both spec reports now name the element.** "Contrast failed" is not actionable,
and a composited colour like `#a79f98` appears in no stylesheet — grepping for it
finds nothing.

### Tests that only ever passed on a small database

Three specs asserted against unscoped text: the seeded fact, the watch term, the
contradiction. Each resolved to many elements once real data existed. One of them
would have clicked "Stop watching" on **somebody else's watch term** and then
asserted, correctly, that its own term was disabled.

Facts and account cards gained stable ids so a test can name the row it means —
and so anything citing a fact can link to it.

### Connect was a dead button

It rendered for every platform. TikTok, Pinterest and YouTube have no developer
app, so it reached the OAuth route and came back **428 with a raw JSON body**.
Those cards now say what is missing and name the variables — names, never values.
Threads says out loud when it has fallen back to the Meta app id, because a silent
fallback fails at consent with an error naming neither id.

### Card ids collided

Every platform renders twice, once per persona, and both got `id={platform}` —
two elements with the same id, and §172's deep link landed on whichever rendered
first. Scoped to `{persona}-{platform}`.

### The web tier is on the transaction pooler

Verified rather than argued: connecting on 6543 with the same credentials, the
**same advisory lock was granted twice in a row**. That is the hazard §173
described, observed. The web tier moved to 6543 and `/api/health` reports
`{"pooler":"transaction","database":"reachable"}` in production.

---

## 175. The expectation was wrong, not the comparison

A real, correct authorisation of **@Recipe_Fix** was reported as the wrong
account. The obvious reading — "the check is case-sensitive" — is wrong twice
over, and acting on it would have been harmful.

`normaliseHandle` has always folded case. `@Recipe_Fix` and `@recipefix`
normalise to `recipe_fix` and `recipefix`, which differ by an **underscore**, not
by capitalisation. Making them match requires folding `_`, and `@recipefix`,
`@recipe_fix` and `@recipe.fix` are three usernames three different people can
own. Folding them would leave the identity check unable to tell the product's
account from a lookalike — the exact failure the module exists to prevent.

### Where `@recipefix` came from

`products.expected_handles`, a JSONB column, seeded by **migration 0014**:

```sql
set expected_handles = jsonb_build_object('brand', 'recipefix')
```

A guess written before any account existed, keyed by **persona alone**. But a
brand's handle is per *platform*: the same product is `@Recipe_Fix` on X,
`@recipe.fix` on Instagram and Threads, `@recipefix` on TikTok and Pinterest. One
string cannot be right for all of them, and it was wrong for three — X was simply
the first to be connected.

**Chosen:** keys of `"<persona>"` with an optional `"<persona>:<platform>"`
override, resolved by `expectedHandleFor`. The general value keeps applying
wherever it is still correct; a platform overrides it only where the handle
genuinely differs. **Rejected:** widening the comparison, and dropping the
expectation for X — an unset expectation is not a satisfied one, it is no check.

**Rejected:** deriving the expectation from `social_accounts.handle`. That row is
what a connection *writes*; checking a connection against it would be circular
and would approve whatever arrived.

The founder row is deliberately untouched: `expected_handles.founder` reads
`isaacmineo` while the seeded X row reads `@IsaacMBuilds`. Only the operator can
say which is meant, and guessing would either wave through the wrong account or
block the right one.

### The message named a spelling that exists nowhere

It printed the expected handle **lower-cased** — "You expected @recipefix" — so an
operator comparing it against their own configuration saw a third spelling in the
one message that has to be read carefully. Both handles are now printed exactly
as written.

### Two clock and PATH defects found alongside

`explorer.test.ts` pinned `now` to a fixed date while `canMarket` read the real
clock, so "verified one day ago" quietly became "verified fourteen days ago" and
the test failed having changed nothing. A fixed `now` is only safe when it is
*given* to the code under test.

Ten further failures were `ffmpeg` missing from the shell's PATH, not code.
Worth recording because they looked exactly like a regression.

---

## 176. A first connection has nothing to be checked against

Halyard could not connect an account it had never seen. The identity check
required knowing the answer in advance: a `social_accounts` row is seeded for
every platform so the Accounts screen can list them, and `expected_handles` was
seeded alongside it with handles written *before anything was connected*. The
first correct authorisation of @Recipe_Fix was therefore reported, severely, as
the wrong account.

That design cannot serve a second tenant. A new Halyard user has no handles to
seed, so any rule that depends on them being present is a rule that only ever
worked for the first customer. §175 corrected the seeded values, which fixed the
symptom for one account on one platform and left the shape wrong.

**The platform is the authority.**

- A connection is **first** when the slot has no confirmed identity — no
  `platform_user_id` and no `identity_confirmed_at`. A row existing proves
  nothing; a person having confirmed who it is proves everything.
- On a first connection the returned identity *becomes* canonical.
  `confirmConnection` already wrote it; nothing now contradicts it.
- On a **reconnection** continuity is checked against the stored
  `platform_user_id`. It is stable across renames and cannot be mistyped, so a
  handle never outranks it: renaming @Recipe_Fix to @RecipeFixHQ is a rename, and
  reporting it as a stranger would only train the operator to click through the
  warning that matters.
- Where a provider returns no id, the confirmed handle is the only continuity
  signal there is, so it is used — compared exactly.

**Rejected:** widening the handle comparison. @recipefix, @recipe_fix and
@recipe.fix are three usernames three different people can own; folding `_` or
`.` would make a lookalike indistinguishable from the real account.

**Rejected:** deleting the expectation outright. An operator may still declare
one deliberately, and it now shows as a **non-severe** advisory on a first
connection — "Halyard had @x noted; you authorised @y" — and is dropped entirely
once an identity exists, because the platform's id has superseded it.

Migration 0043 empties the seeded values in both databases. The column stays for
deliberate use; it is simply never seeded, and it never blocks.

### What still protects a first connection

The mechanism that always did, and the reason this module exists: the identity is
fetched from the provider, **shown to a person**, and written only after they
confirm it. The seeded handle was a second, weaker guess layered on top — and the
one that fired.

Ownership is untouched: `duplicate_identity` still refuses an identity already
connected to another persona or product, and product/persona routing is unchanged.

---

## 177. Threads cannot borrow the Meta app id

§173 gave Threads a fallback to `META_APP_ID`, reasoning that an operator who had
not yet split the two should keep working. Production disproved it: the Threads
authorisation returns

> Authorization Failed: No App ID was sent with the request.

which is Meta's way of saying the id it received is not a *Threads* app id. The
fallback never bought anything.

What it cost was the diagnosis. A clear, fixable Halyard state — "Threads needs
its own app id, set `THREADS_APP_ID`" — was converted into a provider error that
names no variable, on a page Halyard does not control, after a redirect. The
operator's only clue was a sentence that sounds like a bug in the request.

**Chosen:** no fallback at all. `PLATFORM_CLIENT_FALLBACK` is empty, and a
platform with no credentials of its own reports `missing`, which the Accounts card
renders as "Needs developer setup" naming the exact variables. **Rejected:**
keeping the fallback with a louder warning — the connection still fails, just with
two explanations instead of one.

A fallback is only worth having when the thing it falls back to can work.

---

## 184. Instagram moves from Facebook Login to Instagram Login

Halyard implemented Meta's *other* Instagram product. **Instagram API with
Facebook Login** authorises against `facebook.com`, calls `graph.facebook.com`,
and finds the account by walking `/me/accounts` to a Page carrying a linked
`instagram_business_account`. It works, and it requires the creator to own a
Facebook Page and to have linked it — an obstacle for the many people who only
have Instagram, and a step Halyard cannot perform for them.

**Instagram API with Instagram Login** authorises against `instagram.com`, calls
`graph.instagram.com`, and the token *is* the account: `/me` returns it, no Page
anywhere. It issues its own app id and secret, distinct from the Meta app's —
the same split §173 found for Threads, and the reason `META_APP_ID` was
authorising against the wrong app entirely.

The portal was already configured for Instagram Login. The code was not, so a
connection would have redirected correctly and then failed at token exchange
against endpoints that do not serve this flow.

### What changed

| | Facebook Login | Instagram Login |
|---|---|---|
| Authorize | `facebook.com/v23.0/dialog/oauth` | `instagram.com/oauth/authorize` |
| Exchange | `GET graph.facebook.com/oauth/access_token` | `POST api.instagram.com/oauth/access_token` |
| Long-lived | `fb_exchange_token` | `ig_exchange_token` |
| Refresh | `fb_exchange_token` + secret | `ig_refresh_token`, token only |
| Identity | `/me/accounts` → Page → IG account | `/me` |
| Credentials | `META_APP_ID` | `INSTAGRAM_APP_ID` |

Publishing, metrics and comments were untouched: they route through `this.get` /
`this.post` against a `GRAPH` constant, so changing the host moved all three.

### Granted scopes arrive earlier, and the passengers are gone

Facebook Login returns no `scope`, so the adapter made a second call to
`/me/permissions` to learn what was granted. Instagram Login returns
`permissions` on the code exchange itself — but **only on the short-lived
response**, not the long-lived upgrade, so they are carried across. That is the
same bug §180 fixed for Threads, in the flow next door, caught this time before
it shipped.

The scope list dropped from seven to four, and `KNOWN_UNEXERCISED` is empty for
the first time. `pages_show_list` and `pages_read_engagement` existed only to
walk to a Page; `business_management` never had a call site at all and the audit
had been naming it as unexercised for months. Meta's setup page also offers
`instagram_business_manage_messages`, which is **not** requested — Halyard
implements no messaging, and asking review to approve a permission nothing calls
is a rejection risk.

### What was lost, and why that is right

`fetchIdentity` no longer returns `alternatives`. Under Facebook Login one token
commonly reached several Pages, each with its own Instagram account, and picking
wrong was silent until a post appeared on a business account the operator had
forgotten they administered — so all of them were listed and a human chose.
Instagram Login has no such ambiguity: the authorisation is for one account.
Offering a choice would mean inventing one.

The protection is unchanged and lives where it always did: the identity is
fetched, shown to a person, and written only after they confirm it (§176).

## 199. YouTube is two products, and the adapter only knew one

`YOUTUBE_CONSTRAINTS.video.maxSeconds` was `60`. That was the Shorts cap until
15 October 2024, and it was never the YouTube cap. Stated platform-wide it did
two things at once: rejected a legitimate 90-second Short, and made long-form
video *inexpressible* — one constraint capped the entire platform at a minute.

### Who decides what a Short is

Not Halyard. YouTube classifies at ingest: square-or-taller and ≤ 3 minutes is a
Short, and no API field overrides it. `#Shorts` stopped being a classifier on
the same date and survives only as a discovery signal.

That makes intent and outcome two different facts, so `resolveVariant` returns
both. A `long_form` intent on a 45-second vertical render is not a setting to be
honoured — it is a mistake, and previously one that surfaced only after
publication when the video turned up in the Shorts feed. It is now a warning at
validation time, not a block: the upload is still legal, it is just not what was
asked for.

`format_subtype` already existed on `content_items` and already had a
`FormatSubtype` union with `'short'` in it. Long-form is a new member of that
union with its own `FORMAT_SPECS` entry, not a new system — a long-form video is
a *search* object where a Short is a *feed* object, so it gets its own craft
notes rather than a longer version of the Short's.

### Two capability claims, one implemented and one withdrawn

The delivery contract has advertised `apiScheduling: true` since §156, and the
note explained that a private upload could later be published "via
`videos.update`". Both halves were checked against Google's documentation.

**`status.publishAt` is real and was never implemented.** `videos.insert`
accepts it on the `youtube.upload` scope alone. It is implemented now, and a
scheduled upload no longer offers a `manualPublishUrl` — sending an operator to
Studio to finish something YouTube will finish itself is the same error §156
fixed in the other direction.

**`videos.update` is not reachable.** It requires `youtube`, `youtube.force-ssl`
or `youtubepartner`; Halyard holds `youtube.upload`, `youtube.readonly` and
`yt-analytics.readonly`. A private video cannot be made public over the API. The
claim is withdrawn and the scope requirement recorded in
`youtube/variant.ts#canModifyExistingVideo`, so the next person to want
thumbnails or playlists finds the reason rather than the symptom.

The scope was **not** added. Enlarging the requested set enlarges the Google
verification surface, and there is no feature waiting on it — the compliance
audit blocks public uploads anyway. It should be added deliberately, with the
feature that needs it.

### Smaller things the audit turned up

`categoryId` was hardcoded to `'26'` (Howto & Style) for every upload, including
founder-persona posts about building the product. `categoryIdFor` maps Halyard's
own categories instead. Titles were sliced to 90 characters to leave room for
`#Shorts` even when nothing was appended. Long-form descriptions now lead with
the summary rather than the link, because that is the surface search reads.

### What was deliberately not fixed

`collectMetrics` sets `impressions` to `viewCount`. Those are different numbers,
and reporting one as the other makes click-through rate meaningless. The fix is
the YouTube Analytics API — which is what `yt-analytics.readonly` was granted
for and which nothing calls — and it belongs with cross-platform metric
normalisation, where "cannot see it" and "measured zero" have to stay apart.
Recorded in `docs/YOUTUBE.md` §D rather than half-done here.

## 200. Rehearsal was impossible because time was not a seam

Three adapters poll a media container until the platform reports it finished.
Each loop depends on the clock twice — the interval, and the deadline — and only
the interval was injectable.

A dry run replaced `sleep` with a no-op. The loop stopped waiting; the deadline
stayed five real minutes away on `Date.now()`. So it span as fast as the event
loop allowed, appending a `RecordedRequest` every pass, until the heap died.
The symptom read as a timeout bug. It was a missing seam.

`Clock` supplies both halves together. `sleep` advances `now`, so a five-minute
ceiling at five-second intervals is exactly sixty iterations and takes no time.
The adapter's own termination condition does the work, so there is still no
dry-run branch inside `publish()` that could drift from the real path —
the property the harness was built for in the first place. `maxPollsFor` is a
second stop in case a clock is ever injected that does not advance.

### The bug underneath was narrower and worse

§184 moved Instagram to `graph.instagram.com`. The dry-run response stub still
matched `graph.facebook`, so an Instagram rehearsal fell through to a bare
`{ id }`, the container never reported `FINISHED`, and the loop ran to its
ceiling. TikTok's `/status/fetch/` had the same gap.

A rehearsal that cannot answer the adapter's own status check is not a rehearsal
of it. The stub is now matched by hostname against the adapters as they exist.
An Instagram Reel rehearses in 12 ms and four requests.

### Writing the test found a second defect

`redactHeaders` and `redactBody` existed from the first version of this file.
`redactUrl` did not, because the adapters written then carried their token in an
`authorization` header. **The Meta family does not** — Instagram and Threads put
`access_token` in the query string, so every recorded GET held a live token in
plain text.

Found by asserting the absence of the token rather than by reading the code,
which is the only way this class of thing gets found. Exposure was limited to
in-memory results rendered in the UI: `platform_requests` has a `url` column and
a purge cron, and nothing writes to it.

### Two capabilities the matrix had backwards

`short_video` and `scheduling` map to no adapter method, so the test that
derives declarations from method names — the one that caught the `read_comments`
drift in §-past — could not see either.

Instagram declared no `short_video`, and its comment said Reels are "a distinct
container type Halyard does not build". It builds it: every Instagram video
container is `media_type: 'REELS'`, in two places, since the adapter was
written. A test asserted the resulting `unknown`, so it was confirming an
omission rather than a fact. Threads stays absent — checked, not assumed; it
sends `media_type: 'VIDEO'`, a video post rather than a short-form product.

X and Threads can now be rehearsed without a public post, which is what this was
blocking.

## 201. The compliance-audit gate had no producer

`YouTubeAdapter.publish` decided privacy like this:

```ts
const audited = account.meta?.complianceAuditPassed === true;
const privacyStatus = audited && account.capabilityState === 'live' ? 'public' : 'private';
```

**Nothing in production sets `complianceAuditPassed`.** `account.meta` is
assembled in `publish.ts` from `job.payload.accountMeta`, and a search for
producers of that key finds four test files and nothing else. So `audited` was
permanently `false`, the `&&` could never be satisfied, and every YouTube
upload was private — *forever*, regardless of whether the audit had passed.

The whole point of submitting the compliance audit is to stop uploading
private. Passing it would have changed nothing, and the failure would have
looked like YouTube's fault.

### The producer it needed already existed

`capability_state = 'live'` means "an operator marked this past platform
review" (gotcha 5). For YouTube, platform review *is* the compliance audit.
Using it makes the gate reachable, keeps the decision with a person, and keeps
it in the same place it lives for every other platform rather than inventing a
YouTube-shaped flag beside it.

The meta flag is still honoured, so a test can force the public path without a
database.

### What this does and does not change

It does not broaden anything today: YouTube is `draft_only`, so uploads stay
private until a human deliberately changes that, and `publishing_enabled` still
gates the pipeline above it. Verified against production after the change —
`capability_state: draft_only`, `publishing_enabled: false`, 0 publications.

`verifyCapabilities` got the same treatment with one deliberate limit: it never
reports `live` on its own initiative. No API discloses audit status, so a
capability refresh can only repeat what an operator declared. Inferring it from
a successful upload would be wrong — unaudited uploads succeed too, they are
just private.

### Verified against the real API, which is how it was found

§199 shipped on unit tests and rehearsals, neither of which sends anything. A
real private upload (`ZWTKMBPMq9s`) exercised the changed path and was read back
off YouTube:

| | old code (`v5Ty6K5BuqE`) | new code (`ZWTKMBPMq9s`) |
|---|---|---|
| `categoryId` | 26, hardcoded Howto & Style | **27**, Education, from the item |
| title | plain | `… #Shorts` appended within the 100-char limit |
| description | — | link first, the Shorts assembly |
| privacy | private | private |

`status.publishAt` was deliberately **not** exercised live: scheduling a real
`publishAt` schedules a real *public* video, so "testing" it means publishing
it. Its request shape is verified by rehearsal instead, where nothing is sent.
That asymmetry — some things cannot be tested live without doing the thing you
are testing — is the argument for the rehearsal harness in §200.

## 203. Every video was the same because there was only one planner

`CREATIVE_TYPES` declared nine treatments. `plan.ts` stated in its own comment
that only `before_after` was implemented, and `chooseVideoComposition` was a
fixed priority list returning the first template whose props could be built.
Both halves pointed the same way: every video on every account was a
before/after, rendered by `TransformationDiff`, opening on a card.

That is the "static recipe text with minor movement" complaint, and it was never
a rendering problem. Four compositions existed and one of them was always
chosen.

### What actually makes two treatments different

Not the words on the cards. Three things, and the module is organised around
them:

- **Structure.** A how-to sequences, a comparison forks, a myth/fact reverses,
  a listicle counts down. Five treatments produce five distinct beat-role
  sequences, and that is asserted rather than asserted about.
- **Pacing.** A montage is mostly `quick` with a single `hold` at the end; a
  myth/fact holds twice and does nothing else.
- **Evidence.** A comparison needs a swap carrying a real `alternative`; a
  how-to needs `technique` steps; a feature demo needs footage.

### Refusal is the feature

Each planner returns `null` when the artifact does not support it. That is what
stops a transformation being dressed up as a countdown, and it is the discipline
`planBeforeAfter` already had. `planComparison` will not invent a second option
and `planFeatureDemo` will not substitute a card for missing footage — both
would be fabricating product behaviour, which §2.4 of the specification and
gotcha 9 independently forbid.

Three names in the union remain unimplemented. They stay because the union is
the extension point, and `selectCreativePlan` can only ever return a type a
planner produced, so an unimplemented name cannot be selected by accident.

### Selection subtracts recent use

Distance-weighted: the last post costs a full point, the oldest in the window a
fraction, and repeats are summed. Recency is read from
`generation_meta.creative.type`, which generation has recorded since §160 — so
diversity needed a reader, not a column. What else was considered, and what each
alternative scored, is recorded too: "why this treatment" is only answerable
against the options that lost.

### The landmine underneath

`PlannedBeats` does `if (!Treatment) return null` while `layoutScenes` still
allots the beat its slice of the timeline. A role with no component is therefore
not a dropped beat — it is **blank frames that still consume seconds**, in a
video that renders successfully and passes every gate. Adding roles without
components would have shipped exactly that.

Four components added, and `EVERY_BEAT_ROLE` plus a test in each package makes
it unmissable. Two tests rather than one because `@halyard/render` is webpacked
and cannot import the core barrel (gotcha 10), so the core side compares the
render source as text.

## 204. Learning that changes a decision, not a table nobody reads

The `learning` team had one agent and it clustered *operator rejections* — what
a human disliked before publication. Useful, and not what the specification
means: nothing read `post_metrics` and turned it into a belief, so every
creative decision was made from priors that no result could revise.

### Why the arithmetic is deterministic

The tempting design is a model reading a dashboard and writing insights. That
produces confident sentences with nothing behind them and fails the only test
that matters. So a row in `learned_insights` is not "feature_demo is good"; it
is a cohort mean, a baseline mean, the ids on both sides, the window, and a
confidence anyone can recompute.

Confidence is sample size and effect size **multiplied**, because neither alone
is worth anything: a huge effect on four posts is noise and a 2% difference over
four hundred is real and useless. It is deliberately not a p-value — calling it
one would imply a test that was not run.

### Contradiction is the interesting case

`reconcileInsight` has three branches, and the middle one is the reason it
exists. Agreement corroborates and can reach `validated`. **Contradiction halves
confidence, resets corroboration, drops the belief out of `validated`, and keeps
the earlier cohort as contradicting evidence** — a pattern that reverses is not
a new fact, it is a weaker one, and a disagreement that has been tidied away
cannot be weighed by a later reader.

### Consumption is the half usually missing

`selectCreativePlan` takes insights, filters them through `actionableInsights`
(no `observed` notes, nothing past its review date), and scales the adjustment
by confidence with a hard cap. **Learning reorders what the artifact supports;
it can never select a treatment the evidence does not carry.** Overwhelming
evidence for `feature_demo` still loses to the absence of footage. An account
nobody has measured gets exactly zero adjustment, which is the honest state and
is asserted.

### Proven against a real database

Not stubs. A cohort forms a belief with both sides recorded; a second pass
corroborates rather than duplicating; the belief changes which treatment a later
plan chooses and names the belief that moved it; sixty contradicting results
reverse the lift, halve the confidence and drop the status. Unmeasured posts and
low-confidence scores are excluded rather than counted as zero.

### Two defects that only a database could reveal

Running the suite with `TEST_DATABASE_URL` set — which nothing had been doing —
un-skipped 26 suites and immediately found two things:

- `learned_insights` shipped without RLS. `schema.test.ts` asserts the invariant
  across every table rather than trusting each migration to remember, and caught
  it.
- **`hooks.test.ts` has been failing since §179.** Its fixture inserts a
  published TikTok item with no Direct Post choices, which
  `content_items_tiktok_needs_choices` correctly refuses. It was invisible
  because the suite skips without a database. Repaired by supplying the panel
  rather than moving the fixture off TikTok, since the test is specifically
  about TikTok being one of several platforms.

The second is the more useful finding: a suite that skips silently is a suite
that can rot, and 26 of them were.

## 205. A gate that fails a video for being a stack of text cards

Every existing gate answers a technical question — is the frame legal, does the
picture change often enough, is the loudness right. A video can pass all of them
and still be a stack of text cards with a word swapping on each, while a
recording of the product doing the thing sits unused in the database.

### Why this cannot be a pixel rule

§73 and §74 already walked that road. Mean-frame luminance could not see a light
card with dark text changing, so the motion signal became tonal range — which
works, and which a card sequence *also satisfies honestly*, because each new
card is a genuine visual state change. A four-second cadence of cards passes the
pattern-interrupt rule on its merits. **No threshold on that signal separates
"cards changing" from "product being used", because at the level of pixels they
are the same event.**

The difference is structural, and knowable without a single frame: did this
piece use the strongest evidence it had?

### What it deliberately does not do

It does not fail card creative as such. An artifact with no capture has nothing
better to show, and failing it would produce a defect no correction could clear
— which is a gate that gets switched off. The rule fires on the *gap* between
what was available and what was used, and reports itself unmeasured when no
footage existed, because `passed` has never meant "every rule ran" (gotcha 6).

Also caught: every beat after the hook sharing one role, nothing held, a beat
carrying more words than anyone reads, and the same treatment three posts
running — a portfolio defect even when each piece is individually fine.

### Policy

`policyCoverage.test.ts` caught all six rules as unmapped, which is what it is
for. The namespace routes to a re-plan. Two rules are exceptions for opposite
reasons: an empty plan escalates, because planning again produces the same
emptiness; text density routes to a copy revision, because shortening an overlay
is not a resequence.

Runs in `review_media`, where the rendered beats and the capture history are
both available. `examined: 0` reports `skipped`, never `passed`.

## 206. Discovery decayed in the specification and not in the schema

`generate` selected signals with `order by relevance desc nulls last, created_at
desc`. Relevance is the primary key of that sort, so **a six-month-old trend
scored 0.9 outranked today's scored 0.7 — permanently.** §9 of the specification
forbids exactly this.

### A half-life per source, not one expiry

The sources age at genuinely different rates and flattening them is wrong in
both directions. A platform trend is worthless in a week; a shipped changelog
entry is as true a month later, because the product still does the thing. One
window would either keep dead trends alive or discard durable material.

A seasonal signal has a date rather than a decay, so `expiresAt` overrides the
curve entirely.

### Where the rule lives

In `discovery/freshness.ts`, not in SQL. A half-life per source is a judgement
about the world, and the UI ranks with the same function the worker does.
`generate` therefore reads candidates, ranks in code, and consumes the winners
by id — the `skip locked` claim is preserved, and the extra round trip buys one
authoritative implementation of staleness instead of two that drift.

`rankSignals` returns fewer than asked rather than padding, because a caller
that wants twenty and gets four has four worth acting on.

### Unmeasured is not zero, again

Confidence and velocity are both nullable and both treated as "no adjustment"
when absent rather than as low confidence or no growth. The same distinction
`performance.ts` holds, and it is asserted in both directions.

The migration's own bug is worth recording: rewriting the consume statement left
`$1` unused, and Postgres cannot infer the type of a parameter nothing
references. `sqlValid.test.ts` plans every statement against the real schema and
caught it immediately. The fix restored the product scope to the `where`, which
the statement should have had anyway.

## 207. The creative acceptance test, on two real rendered files

The brief's standard verbatim: "A static recipe text card with minor movement
should FAIL creative QA... Then inspect the corrected artifact and prove that
the quality materially improved."

So `pnpm creative-acceptance` renders **two actual videos** from the same real
adaptation — the card-only treatment Halyard produced for every post before
§203, and whatever `selectCreativePlan` chooses with the capture available —
then measures both with FFmpeg and runs the gates over the measurements.

| | card-only | selected (listicle) |
|---|---|---|
| beats | 4, no footage | 7, one carrying real capture |
| peak tonal delta | 0.0157 | 0.0275 |
| creative QA | FAIL | PASS |
| retention | FAIL | pass |
| words on beat 2 | 35 | — |

The card-only render fails for the right reason and independently fails
retention, which is corroboration from a gate that knows nothing about
treatments. Its text density is the original complaint quantified: 35, 29 and 23
words on three consecutive cards.

Kept as a script rather than a suite test, matching `render-demo-videos.ts`: a
Remotion render is about a minute and does not belong in a run that must stay
fast.

## 208. The account as a body of work

`format_cadence` bounded formats per week and nothing else, so an account could
publish five transformations about one feature with one hook and break no rule —
each piece individually fine, the sequence monotonous.

`analysePortfolio` slices recent published work by treatment, format, topic,
hook, destination and feature. Overuse is measured **within** a dimension, so a
dominant treatment is a finding even when the topics beneath it vary.

Undercoverage is measured only against a *declared* expectation. Inferring what
an account should cover from what it has covered would make every account
permanently correct, which is the failure mode of every self-referential metric.

It steers rather than reports. Treatment selection carries a portfolio term kept
deliberately **separate** from the learning term: what worked and what the
account has been doing are different facts, a treatment can be both the best
performer and overused, and an operator should see both rather than their sum.
`score = support − penalty×2 + learned + portfolio` is asserted so the parts stay
legible.

## 209. Intelligence, and deliberately not action

§3.2 and §8 both say the same thing in different words, and it is the most
important sentence in either: **"Public engagement automation is not implied by
this intelligence layer."**

A paragraph saying so is followed until someone needs a feature.
`assertNoAutonomousAction` throws if a verb that touches a platform ever appears
among the recommendation kinds, and the test calls it — so adding `reply` is a
build failure rather than a quiet capability gain. This is the same decision
`platform/policy.ts` already makes one level down, where "respond to comments"
is not represented at all.

Two ranking rules carry the rest:

**Evidence or nothing.** A recommendation about a third party without evidence
is not a weak claim, it is not a claim. Dropped by the ranker, and refused by
the database with a non-empty-array constraint rather than left to the caller.

**Popularity is not evidence.** §13 asks the engine to avoid recommending
high-volume accounts merely because they are popular, so relevance is the sort
key and reach is a logarithmic tiebreak that cannot promote an irrelevant
subject past a relevant one — asserted with a 4k-follower relevant account
beating a 9M-follower irrelevant one.

`ignore` is kept visible rather than filtered: a subject considered and rejected
is more useful than its silent absence, and it stops the same candidate being
re-surfaced every run.

### What produces them

Deliberately narrow, and entirely real. Cross-platform creator discovery needs
search endpoints the adapters do not implement, and inventing candidates to fill
the table would be the exact fabrication the evidence rule prevents. So:
comments on this account's own posts — someone who replies repeatedly is
relevant by demonstration rather than inference — and authors surfaced by the
operator's own watch terms.

An operator's decision is authoritative: the upsert is guarded on `status =
'proposed'`, so a dismissed subject is not re-proposed by the next observation.

## 210. Why this, why now, why here

`ideas` records a topic, `content_items` a platform, `slots` a time. Nothing
recorded the reasoning that joined them, so "why did Halyard make this post" was
answerable only by inference from three tables each holding a third of it.

`decideStrategy` is arithmetic over facts that already exist — the opportunity's
decayed worth, the account's mix, what performance established, when it last
posted — so it is identical on identical input and an operator can disagree with
a term rather than with a vibe.

**It refuses**, and that is the point. An account that cannot publish, a decayed
opportunity, a platform-specific signal routed elsewhere, and a post inside the
spacing window all produce no plan at all. A strategy layer that always produces
a plan is a queue filler.

### The measurement plan is why the table is worth having

One metric, chosen from the objective. Judging an education post on link clicks
measures the wrong thing and then teaches the wrong lesson — and §204 will
happily learn from a badly chosen metric. Review delay varies with how long the
number takes to mean anything: two days for impressions, seven for a conversion
signal that needs the person to come back.

`success_threshold` is **null and deliberately not guessed**. A threshold
invented before any measurement would be met or missed for reasons unrelated to
the content, and would then become a fabricated lesson. Null until a baseline
exists, with the basis saying so.

A decision with no measurement cannot be wrong later, and a decision that cannot
be wrong teaches nothing.

## 211. Two registers, because an editorial voice is not a feed voice

`presentationFor(platform, formatSubtype)` returns one of two specs. `EDITORIAL`
is what every render had always been: a modest type scale, a card filling 62% of
its band, a heading face, an eyebrow above the hook. `PUNCH` is 1.85× the type,
86% fill, weight 700, no heading face, no eyebrow, and a harder push on media.

The eyebrow is the clearest case. "ONE ADAPTATION" above the hook spends the top
of the most valuable frame in the piece on a label nobody scrolled for, and in
the measured opening it was the brightest element on screen. In an editorial
context it is a masthead. In a feed it is a tax.

Rejected: one register with a tuning knob. Every value moves together or none of
them do — a punchy type scale inside an editorial fill produces a card that
overflows, and the two registers exist precisely so that cannot be assembled.

**It shipped dead.** §211 built `presentationFor` and only the acceptance script
called it, so every production render was still editorial and the change did
nothing outside a test. Found by auditing modules against their callers, not by
any test. A module with no caller is the same defect as a learning table nobody
reads, pointed the other way.

## 212. The hook reaches the frames, not only the caption

The hook variant was chosen, recorded, and used to write the caption — and then
the video was rendered from the artifact, so the frames said something else. An
experiment measuring hooks was measuring a hook the viewer never saw.

## 213. Generated imagery may illustrate, and may never be evidence

A model can make a picture of a kitchen. It cannot make a picture of the product
doing something, because the picture would be a claim, and the claim would be
manufactured. `assertIllustrative` refuses **before** the provider call rather
than filtering afterwards: a fabricated product shot that exists on disk is one
mistake away from being attached to a post, and the cheapest place to stop it is
before it is made.

This is gotcha 9 applied to pixels. `null` means unmeasured; a generated image
means illustration; neither is evidence.

## 214. A caption budget per platform, and an overflow with somewhere to go

`COPY_BUDGETS` records three numbers per platform — what is visible before a
"more" link, what to aim for, and what the API will accept — plus where the
remainder goes. TikTok shows about 90 characters and accepts 2200; writing to
the ceiling puts the whole point behind a tap.

**The prompt and the gate disagreed for a full pass.** The gate rejected long
captions while `copywriter.v1` still instructed "hard ceiling: 2200 characters",
so the model was being told to write the thing the gate would reject, and the
retry loop paid for it. Prompts are configuration; a gate added without reading
them ships a contradiction that looks like a flaky model.

## 215. Seven ways to tell a story, and the honesty to refuse all seven

Each planner declares what the artifact must support and returns null when it
does not. Selection scores `support − penalty×2 + learned + portfolio`, so a
strong treatment used twice recently loses to a weaker fresh one, and an
artifact carrying nothing a planner recognises produces no plan rather than a
default.

Rejected: a fallback treatment. A default that always fits is how every video on
every account became a before/after opening on a card.

## 216. Provenance travels with the picture

An image's licence is not a property of the pipeline stage that fetched it, so
`ImageProvenance` and `ImageLicense` travel on the asset itself. `owned`,
`attribution_required` and `generated` are different permissions, and
`licenceAllows(license, usage, attribution)` answers the question at the point
of use rather than at the point of download — because the usage is what the
licence actually constrains.

## 217. 5,833 rows and no signals, because nothing joined two tables

`rss_items` had 5,833 rows. `signals` had none. Both tables were correct, both
were being written and read, and the join between them did not exist — so the
discovery half of the system had been running for weeks producing nothing, with
every dashboard green.

`promoteToSignals` and `promoteProductFacts` close it, rate-limited (5 and 3 per
run) so a backlog drains steadily instead of arriving as one flood. Facts
promote only at `status = 'verified'`.

**A deduped candidate leaked a slot.** A candidate rejected as a duplicate
stayed `new` forever and consumed one of the five every run thereafter. The
symptom was a system that promoted fewer and fewer things and never errored.

## 218. Concepts are generated and scored before anything is built

`generateConcepts` produces several angles on one signal; `scoreConcepts` ranks
them. An unbuildable concept scores **0 and is still returned**, because "we
thought of this and could not build it" is information about the product's
evidence gaps, and deleting it destroys the only record of the gap.

`conceptDiversity` measures spread, so three phrasings of one idea do not read
as three concepts.

## 220. Motion is a grammar, not a per-treatment decision

Each visual language — `documentary`, `kinetic`, `editorial_cut`, `product_led`
— maps to entrances, camera moves and transitions, and `LANGUAGE_FOR_TREATMENT`
binds a treatment to one. A transition is implemented as a `Sequence` overlap
rather than an effect layer, which keeps the timing engine authoritative: a
transition cannot desynchronise from the beat it belongs to.

**Three defects, all found by rendering frames and looking at them.** `cascade`
was unreachable, because it was keyed on a language nothing mapped to. Made
reachable, it rendered as a plain block fade, because `Enter` had no cascade
branch. Fixed, the word it emphasised was "a" — `emphasisWordFor` now takes the
last non-stopword. Every one of these passed typecheck, lint and the full suite.

## 221. A music director, and a mix that stops being one constant

The bed was chosen by least-recently-used rotation and mixed at a fixed −22 dB
with a fixed ducking ratio, for every video Halyard has ever made. That is why
they all sounded like the same video.

Mood and energy now come from the concept's emotional angle and the visual
language §220 already chose, so the bed and the cutting agree about what kind of
film this is. Ducking is derived rather than constant: a bed under narration
sits at −26 dB, a bed carrying the piece alone at −14 dB with no duck at all.

**Licence is a gate, not a tiebreak.** A bed whose terms exclude a platform is
refused there even when it is the best creative match. The first version of the
test did not prove this — the restricted bed was losing on mood anyway, so
neutralising the licence check changed nothing and the test still passed. It now
makes the restricted bed the *better* match, so only the gate can produce the
expected answer.

`music_beds` ships empty and stays empty until someone buys music. Inventing a
licensed track is the same class of fabrication as inventing product evidence,
so the empty case reports **why** it is silent rather than substituting a
synthesised pad — which would be ours outright, would sound like a synthesised
pad, and would be indistinguishable in the pipeline from a real bed.

## 222. The frame decides the layout, so there is one implementation to be right

Every composition was 1080×1920, and the constants that went with it — a 12%
safe area top and bottom, a caption band starting at 72% — encoded two facts
about a *phone*: TikTok and Reels draw their own UI over the frame, and portrait
has vertical room to spare. Neither is true of a YouTube player. So
`resolveVariant` could tell an operator "render it landscape to make it
long-form" and there was no landscape to render.

`geometryFor(frame)` resolves the safe areas, the caption band, the content
column and the type scale from the canvas. The landscape compositions share
their components with the portrait ones, so a treatment cannot be right in one
orientation and wrong in the other.

The column cap is the load-bearing part. Padding cannot fix a landscape measure:
1920 px less two 72 px gutters is still nearly thirty words across. Landscape
caps the column at 62% of the frame and centres it, and overrides the role's
vertical anchor — bottom-anchoring puts words near the thumb on a phone and
strands a third of the picture on a 16:9 frame.

**The type scale was settled by looking, not by arithmetic.** Derived from the
height ratio it came out at 1.6, which turned a hook into a title card. 1.25 is
what the rendered frames actually supported.

**A landscape slot refuses rather than falling back to portrait.** A 9:16 file in
a long-form slot publishes as a Short — exactly the mismatch `resolveVariant`
exists to report, except the render would have succeeded and nobody would see
the report. The landscape templates arrive **disabled**: a template the operator
has not looked at should not start carrying posts because a seed ran.

Registered in `seed.sql`, not a migration. A migration inserting a template with
a `product_id` breaks `createIsolatedPool`, whose freshly-migrated database has
no products in it — 37 test files failed at collection before this moved.

## 223. Chapters, and the silence that made them worth enforcing

YouTube shows chapters only when the whole list satisfies rules it does not
report on: the first stamp must be `0:00`, there must be at least three, and
each must run ten seconds. Break one and YouTube renders the description as
plain text. The upload succeeds, the API response is identical, and the
chapters are not there.

So the rules are enforced in `chaptersFromBeats` and a list that cannot satisfy
them is refused **with a reason**, which is recorded on the publication. An
operator looking at a long-form video with no chapters would otherwise have no
way to find out why.

Timestamps come from `layoutScenes` against the measured runtime of the file
being uploaded — the same function the renderer used, called with the same
inputs. Rejected: storing resolved times at render time, which would be a
second copy of the same fact and therefore a thing that can disagree.

A beat with no title gets no chapter. "Chapter 3" tells a viewer nothing the
scrubber did not already.

## 224. A thumbnail is not a small picture, it is a picture seen small

YouTube serves 1280×720 and draws it at roughly 360 px wide. Everything follows:
type that looks generous on the canvas is worth 28% of that where it is read.
So the limits are expressed as *rendered* sizes and the canvas figures derived
from them — the opposite of every other template here, and deliberately.

`thumbnails.set` accepts anything that is a valid image under 2 MB. A thumbnail
with eleven words uploads exactly as successfully as a good one, and the only
feedback is a click-through rate weeks later that nobody can attribute. Same
shape as §223: the API's success is not evidence the thing works.

**Two defects, both found by shrinking a render to feed size and looking.** The
canvas was `CANVAS['16:9']` — 1920×1080, the right ratio and the wrong picture,
which quietly invalidated the legible-size arithmetic. And the overlay asked
`Instrument Serif` for weight 700, which loads at 400 only, so it fell back
silently and read as a thin line rather than a thumbnail. It now uses the face
that actually has weight.

### The upload refuses before it calls

`thumbnails.set` needs `youtube` or `youtube.force-ssl`. Halyard requests
`youtube.upload`, `youtube.readonly` and `yt-analytics.readonly`, and the
connected channel holds exactly those three — verified against production, not
inferred. So the call would 403 every time.

Making the request anyway would burn quota, fill the log with an error that
looks like a fault, and tell an operator nothing about what would fix it. The
refusal names the scope instead and stops. Widening the grant is not a quiet
code change: the requested scopes are what the pending compliance audit is
assessed against, and `force-ssl` grants full write access to the channel.
That is an operator's decision.

The upload itself is written and correct, and runs the moment the grant exists.
It is not a stub.

## 225. A table with readers and no writer

This has now happened three times, and every time it looked like success.

- §210 built `strategy_decisions` and wired no writer.
- §217 found 5,833 `rss_items` and zero `signals`, because nothing joined the
  two tables.
- §218 built `concepts`, `creative_briefs` and `platform_variants`, and
  `creative_briefs` had **no writer at all** — so §221's audio direction and
  §223's chapters were both correct code joined to an empty table. Three
  systems, one missing insert. Production held zero briefs.

Nothing in the suite could see any of it. Tests insert their own fixtures, so
they pass. Typecheck passes, because nothing is wrong with the types. No rows
is not an error, so the dashboards stay green and the table stays empty.

`tableWriters.test.ts` reads every SQL statement in production code and requires
each table on a declared list to have an `insert` or an `update` somewhere
outside a test. It fails today if the brief writer is removed — checked by
removing it.

The list is deliberately not every table. `music_beds` ships empty until someone
buys music (§221), and `halyard_empirical` claims are zero everywhere by design
(gotcha 9). Those are decisions, and listing them would turn a decision into a
failure. The list is the tables where empty means broken.

**What it does not prove:** that the writer runs, that it runs often enough, or
that what it writes is right. Only that a path exists — which is precisely the
thing that was missing all three times.

### The plan is the brief

Writing it down is not a derivation. `CreativePlan` already carries the
treatment, the beats, the runtime, the evidence and the rationale; the row is a
record of a decision that was already made, and `content_items.brief_id` is what
makes it findable from the thing it produced.

## 226. Six typography systems, because one pairing made every video the same

Every video set its headings in Instrument Serif and its body in Inter, because
those were the only two families on disk. Motion varied (§220), the register
varied (§211), the treatment varied (§203) — and every frame still opened in the
same type, so none of that variation was visible.

Five more families ship with the render package, all SIL OFL, as **variable**
faces so one file covers a weight range. Fetched from the upstream sources
rather than the CDN, whose unicode-range subsets are partial faces that render
missing glyphs.

The unit of choice is a **system**, not a face. A pairing is not two independent
choices: a high-contrast display serif wants a quiet grotesque under it and
looks wrong under a second display face. A director picks a system; it never
picks a font.

`inkFor` gained a `role`, so a label can be uppercase and tracked while body
copy in the same system is neither. Before that, every piece of text on a frame
was the same face at different sizes.

## 227. Thirteen visual languages, and a test that they are not synonyms

Five languages was enough to prove the grammar and not enough to stop an account
looking like one show. The new ones are the looks a social team would name in a
brief — `editorial_food`, `fast_cut_creator`, `premium_instructional` — and each
is a distinct *motion behaviour*, not a label.

`motion.test.ts` builds a signature from every language's entrance, camera,
transition, amplitude and direction across four beats, and fails any two that
match. A set of labels over one behaviour is variety that is not variety, which
is the specific failure this codebase keeps finding.

**Coverage is an invariant, not a hope.** The first typography mapping left six
of the thirteen languages with exactly one compatible system, so type never
varied for them at all. Every language now has at least three: two alternate,
and a viewer reads an alternation as a pattern; three or more rotate.

## 228. A Creative Director, so the choices cooperate

`selectCreativePlan` chose a treatment, `motionFor` moved a beat,
`selectTypography` picked type. Each was right alone and none chose the **look** —
the language everything else hangs off, which was derived from the treatment by
a seven-entry lookup. Eight of the thirteen languages were reachable from
nothing at all.

Deterministic, because this is a resolution of constraints that all exist as
data: what the concept is about, what the platform rewards, what the account
just did, what performed, what assets exist. A model asked the same question
would be less consistent and could not explain itself against the alternatives.

**It refuses rather than penalising.** `product_led` with no footage is
restrained motion around nothing; `cinematic` under fifteen seconds has no room
for a considered pace. Recency carries the largest single weight, because an
account that always looks the same is the actual complaint.

## 229. Seven openings, because the layout was the last thing that never varied

Rendered side by side, all six typography systems still opened identically: a
small uppercase kicker, then the headline, both flush left at the same height.
Type and motion vary *inside* a layout; the layout is what makes an account look
like one show.

Availability is content-dependent and that is the point. `numeral` needs a real
figure from the artifact and is unavailable without one — inventing a number to
unlock a nicer composition would be fabricating evidence for a design reason,
which is the worst kind. `over_media` needs media; `cold_open` needs a before
state; `question` needs a hook that actually asks something, because punctuating
a statement with a question mark is the cheapest trick in the format.

**Two defects, both found by rendering the frames.** The question opening printed
its mark twice — the sentence's and the display one. The fragment reveal split
one sentence into two blocks, so the hold forced a line break wherever it fell;
it is one paragraph with two spans now, and only the opacity changes.

## 230. Parallax was a push with a drift

`parallax` had been in the vocabulary since §220, implemented as a translate and
a scale on the *whole subtree*. Two planes moving at different rates is what
parallax is, and one plane moving is a camera move with a different name.

The background and the foreground were already siblings, so the fix was to make
them move *against* each other. Counter-motion rather than merely different
rates: on a 1080-wide frame, at amplitudes that stay tasteful, same-direction
motion at different speeds is indistinguishable from a single drift.

## 231. Platform variants that are actually different

`platform_variants` had columns for pacing, text density, hook treatment, CTA
and audio treatment since §218 and **no writer**. A TikTok, a Reel and a Short
got the same file with different words underneath.

The decision matters more than the spec: `reuse`, `remix`, `original`, `skip`.
**Skip is what makes the others honest** — a system that always finds a way to
post everywhere is a system that posts things it should not, and a montage on a
still surface is a slideshow.

A reused *edit* never reuses the *wording*. Two accounts posting the identical
hook a day apart is the clearest tell that a feed is automated, and the cheapest
thing to vary.

## 232. A voice that is directed rather than defaulted

`synthesize` took stability 0.55 and similarity 0.8, and nothing ever passed
anything else, so a playful fifteen-second TikTok and a considered explainer were
read identically. Stability is a **performance** setting, not a quality one:
high is consistent and flat, low is expressive and varies between renders.

The half the API cannot take goes to the writer instead. ElevenLabs exposes no
per-word emphasis and no speed control on this endpoint, so pace and stress live
in the sentences — a comma is a pause, a short sentence is emphasis, an em dash
is a beat. Passing a `speed` that does not exist would silently produce a flat
read, which is the same shape as a gate that never runs.

## 233. Sound design, anchored to the edit

Every cue is tied to something the edit already decided: a transition sound
marks a transition that exists, an impact marks a beat that enters on a pop, a
UI sound marks a **captured** product interaction. Nothing is placed for energy.

A hard cut gets nothing, because the point of a hard cut is that it is instant
and a whoosh over one turns it into a wipe. `documentary`, `cinematic` and
`editorial_food` get no sound design at all — punctuating them reads as a sizzle
reel.

The density cap is deliberately low. One effect every four seconds is already
busy; above that a viewer stops hearing individual sounds and starts hearing
production.

A tap over footage where nothing is tapped is a **fabricated interaction**, in
the same family as a fabricated screenshot. The library ships empty for the same
reason `music_beds` does.

## 234. Nine more gates, and a namespace that was covering for them

The creative acceptance suite judges pacing against what the platform variant
asked for, motion density in both directions, repetition of language, opening
and typography, unexplained silence, loudness, and alt text. Every input is
optional and an absent one reports `unmeasured` rather than passing — gotcha 6.

All nine were "covered" by the `creative` namespace fallback, which routes to
`resequence_scenes`: a correction that cannot add alt text, cannot change a font
and cannot remix audio. `policyCoverage.test.ts` passed the entire time.

It now fails when a namespace that already needed a specific entry leaves any
rule inherited — the evidence that a namespace is not uniform is that somebody
already had to write one. That found two more that were wrong:
`creative.repeated_treatment` was resequencing a finished render to fix a
property of the *sequence*, and `coherence.opening_line_buries_it` was
resequencing scenes to fix a writing defect.

## 235. The Studio, and gotcha 10 catching a fourth victim

Concepts, selection, direction pins, rejection with a reason. Everything an
operator sets is a **pin**: the directors honour it absolutely, including over
their own objection, which they record rather than silently overriding.

Its client component imported `@halyard/core` to fill a dropdown. That
typechecked, linted, and passed all 2,524 tests, then failed the production
build with `UnhandledSchemeError: node:crypto`. The landmine is documented in
CLAUDE.md and it still happened, because the only thing that catches it is the
slowest signal in the repository.

`clientBoundary.test.ts` is the one-second version.

## 236. What the first real production run found

Production had generated nothing, ever. The cause was a first-run wizard guard
refusing on **stale flags**: a brand voice with rules existed and eleven
templates were enabled, and `step_voice_done` and `step_templates_done` had
never been flipped.

Then, running against real RecipeFix data:

- `creative_briefs.concept_id` and `platform_variants.concept_id` were `not
  null`, which assumed a concept always comes first. §218 made concept
  generation asynchronous precisely so a model call could not stall a run, so a
  brief planned from the artifact alone is a real state.
- `platform_variants.decision` had no value for **remix**, which is the case
  that separates a cross-post from a feed that reads as automated.

## 237. A fit that fitted the wrong size

`fitWords` had existed since §211 with no caller. The cost was visible on the
first real production frame: a step beat carrying 25 words. It also cut at the
word limit, turning a sentence into a fragment that stops mid-thought, so it now
cuts at a boundary the writer put there.

The larger bug was underneath it. `fitScale` searched for a scale whose height
fits the band, and the font size was then computed as `base × scale ×
typeScale`. In the punch register that multiplies a fitted block by 1.85 **after**
fitting it, so every dense beat overflowed by exactly that factor.

Both halves were correct and their composition was not, which no unit test of
either half can see.

The first correction divided the band by `typeScale` instead, and still
overflowed by 7%: height is not linear in scale, because bigger type wraps
sooner. The multiplier is passed *into* the fit.

## 238. A failure nothing could explain

A production item sat at `status = 'failed'` with both of its renders `done` and
no error recorded anywhere. The render had failed, marked the item, then been
retried successfully — and there was no path back.

A render failure is now attributed on the item, and a later success clears **only
a failure that renders caused**. A render succeeding says nothing about a claim
that could not be verified, and resurrecting such an item would push
unverifiable content back toward approval.

The marker is what makes the recovery safe rather than merely convenient.

## 239. What a production music library actually needs

`music_beds` had mood, energy, tempo and licence fields and could not answer:
where did this come from, who proved the licence, does it have vocals, is it
retired, has this *account* heard it. Selection was a mood match and a
timestamp.

**Provenance is the column that makes a fixture library safe.** §221 refused to
synthesise beds because a synthesised pad would be indistinguishable in the
pipeline from a real one, so nobody would notice which shipped. That danger is
now a gate: `licensed_production` may be published, `test` may be previewed,
`unverified` is neither — and a production claim with no `licence_proof` is
refused by both a database constraint and the director.

`music_usage` exists because `last_used_at` answers *when* and nothing else.
Repetition is judged in the feed a viewer actually scrolls, not globally: two
accounts may legitimately use the same bed on the same day.

Selection now weighs tempo against the cut rhythm, refuses vocals under
narration, matches energy to how much the picture is moving, and takes measured
performance as a tilt rather than a verdict. Every choice returns reasons.

## 240–241. A fixture library, clearly marked

Six `[TEST]` beds and four effects, synthesised deterministically, spanning the
mood and tempo space so the selector has something to choose between — a single
candidate always wins and "chose this because" means nothing.

They are not licensed music and the operator action is unchanged. They exist so
the mixing, ducking, loudness, selection, repetition and placement code can be
exercised without inventing a licence.

## 242. Sound design was unreachable

`planSfx` and `selectEffect` were written in §233, tested, and called by
nothing: no handler invoked them, and `mixAudio` had no input that could take
the result. The fourth instance of this codebase's signature failure.

Effects are mixed as delayed inputs *after* the duck rather than inside it: an
effect is punctuation on the edit, not part of the bed, and side-chaining it
against the voice would swallow the transient that makes it audible.

The tests measure band energy in the mixed file. Asserting that a function ran
is what let this sit dead for two sections.

## 243. A stale worker is a silent outage

The deployed worker's heartbeat listed 29 job kinds where the code has 32. It
predated `generate_concepts`, `learn_from_performance` and
`build_account_intelligence`, so those jobs sat `pending` forever — no error, no
failed job, and the features they belong to looked broken for reasons nothing
explained.

The `kinds` list is a good staleness signal because it is derived from the code
actually running and changes exactly when the handler map does. The heartbeat
also recorded version `0.1.0` on every deploy ever made; it now records the
commit.

## 244. The check §242 said existed

§242 set `forPublication: false` in the TTS handler — correctly, that mix
happens long before approval — and left a comment claiming the publish path
re-checked provenance. It did not. A fixture mixed at draft time would have
reached a real post and the whole apparatus would have been decoration.

`audioIsPublishable` runs against what was **recorded as used**, not against
what the selector would choose if asked again: the file that exists is the one
being published.

## 245. Selecting a bed is not using one

Production produced a `music_usage` row for a bed whose bytes were never read —
the run selected it, wrote the row, then died before the mix. The mix shipped
silent while the memory said the bed had played.

That memory drives repetition avoidance, so a phantom entry silences a bed
nobody heard, for a fortnight, on the strength of a use that did not happen.

## 246. Captured footage did not survive a deploy

A beat references product footage as a path inside the Remotion bundle's
`public/` directory, and the capture handler wrote it there and nowhere else. A
deployed container is ephemeral, so after any redeploy every render planning on
product footage failed with a 404 from the bundle's own dev server — three
retries, then `dead`, with nothing saying the file had not survived.

The cut footage is now an asset tagged with the bundle-relative path the beat
references, and the render handler stages it back before rendering. A render
whose footage cannot be staged is **refused**: a beat planned around product
footage that silently becomes a text card looks finished while the evidence it
was built on is absent.

## 247. The anchor stranded the top half of the frame

Everything but a hook was bottom-anchored, justified as clearing the caption
band — which `bandFor` already does by ending content at 72% of the height.
Anchoring to the bottom of that band as well pushed a text card into the lowest
third.

A production frame showed it: a label and two lines in the bottom 40%, and 55%
of a 1080×1920 card holding nothing. The distinction is **media, not role** —
over footage the words belong low because there is a picture to keep; over
nothing there is not.

## 248. An import path that will not guess a licence

The library is the one place where a mistake is a *legal* mistake. A bed with
a plausible-looking licence string and no proof is exactly as publishable as a
real one unless something refuses it, so the refusal lives in code with tests
rather than in the head of whoever ran the importer.

Duration is measured from the file. A manifest claiming ninety seconds for a
twelve-second file produces a bed the selector believes can cover a
thirty-second piece, and the mix runs dry two thirds through with nothing
reporting it.

There is no path from "this was free to download" to publishable that does not
pass through a person writing down where the grant can be checked. An
unfamiliar licence is `unverified`, not assumed fine — and unverified beds are
still imported, because discarding them means downloading them again later and
re-deciding the same question.

A bed whose mood the director cannot score is refused outright: it would sit in
the library, paid for, and never be selected.

## 249–251. Long-form, and the two ways it was still a Short

Ask a short-form planner for eight minutes and the timing engine stretches four
beats to two minutes each. Five structures now produce *sections* with intended
lengths; the proportions are the argument.

The chapter rules shape the structure rather than being applied to it (§223), so
a test runs the sections through `chaptersFromBeats` to prove the list is one
YouTube will render.

**Then it was still a Short, twice.** `defaultSubtypeFor('youtube')` returns
`short`, so nothing could *ask* for long-form and the whole architecture sat
behind a condition that never fired. And once it fired, the render was 28
seconds: the render length follows the voiceover, and the voiceover was written
to `VO_TARGET_SECONDS` regardless.

**Then the script was sixty words.** Asked for eleven hundred in one call, the
model wrote a short-form script and stopped — that is what a single "write a
voiceover" request looks like however large the number in it is. The sections
were already there and each is a normal-sized writing task with its own brief.

## 252. Types do not survive a JSON boundary

A render died on `Minified React error #31` — an object with keys
`{adapted, stepNote, tradeoff, replaceTerm}` passed as a React child. The
connector returned a structured swap where the planner expected a line of text,
and every layer carried it: the plan *types* the field as `string | undefined`
and nothing checked at runtime, so the first thing to object was React,
minified, three retries deep, on the deployed worker.

The best available string is salvaged where there is one. A transformation card
missing its "after" is a worse render; a card carrying an object is no render at
all, because React refuses the whole tree.

## 253. A selector with no way to fail gracefully

Capture died on `role=button[name="Adapt This Recipe →"]` — an exact match
including a trailing arrow, against a UI that ships continuously, with no
fallbacks on the step. One copy change stopped every recording of the product's
central action.

§159 learned this for `aria-label="Choose your swap"` and the fix did not
spread. Four more bare click steps now have fallbacks that widen the way a
person would try: the same name without the decoration, a pattern, then the
structural control.

## 254–255. Discovery that refuses in four distinguishable ways

`freshness.ts` decayed a signal and ranked it. Nothing decided whether a signal
was *worth making content about*, which is a different question.

Four refusals, and they are not interchangeable: `off_brand` is permanent,
`covered` is a no for now, `unbuildable` is a no until the product ships
something, `stale` fixes itself by being dropped. Collapsing them into one
`false` is how a discovery system becomes a thing that rejects everything for
reasons nobody can act on.

A signal with no source is refused **before** scoring. Gotcha 9 applies to
trends exactly as it does to metrics: a trend Halyard cannot point at is one it
invented.

`pipeline.test.ts` carries a signal through all ten stages — opportunity,
direction, typography, opening, motion, variants, voice, music, sound design,
QC — using the real production functions with fixed inputs. It does not prove
the content is good; nothing automated can. It proves each stage produces
something the next can consume, which is the failure this codebase keeps
finding: two stages that each work, joined by nothing.

## 256. Three optional probe fields with no writer — and why only two of them stay that way

`review_media` reported four retention checks `unmeasured` on a production
render. One is unmeasured on purpose: §73 established that mean luminance cannot
see a light card with a small region of changing text. Sampling is already
front-loaded — `0, 0.8, 2` plus three body frames — so the deficiency is the
signal, not the rate.

The other three were not a decision. `firstFrameWordCount`, `firstFrameContrast`
and `loopSimilarity` are optional fields on `RetentionProbe` that **nothing has
ever written** — the third instance of that defect after §71 (`frameLuminance`
parsed off the wrong stream, always `[]`) and §74 (`frameDelta` never supplied).
An optional input with no writer reads, from outside, exactly like a check that
passes.

**`loopSimilarity` was implemented, measured, and reverted.** The plan was a
16×16 greyscale average-hash of the first and last frames, on the argument that
256 cells are not an average and so escape §73's objection. Against the four
fixture renders it looked perfect: 0.990–0.994, comfortably past the 0.6
threshold.

That number is meaningless, and the check that showed it is the one worth
keeping. Comparing frames from *entirely different scenes within the same
render* gives:

| signal | different-scene pairs | the actual loop pair |
|---|---|---|
| 16×16 average-hash | 0.979 – 1.000 | 0.994 |
| full-resolution MAD | 0.980 – 1.000 | 0.993 |
| 16×16 **min**-pool (§74's YMIN signal) | 0.965 – 1.000 | 0.949 |

The loop pair sits *inside* the noise band of unrelated frames under every
variant. No threshold can separate "the ending reads as the opening" from "the
ending is a different scene", so the rule would have returned a measured pass on
every render Halyard will ever produce.

Min-pooling was the most promising variant, because §74 found that tonal range
sees this content where the mean does not. It fails here too, and the reason
generalises §73 rather than repeating it: **whole-frame comparison of any kind
cannot see Halyard's content.** Every render is a light card with a small dark
text region, so any two frames are ~98% identical by construction, whatever the
pooling. §74's tonal range works because it asks a *within-frame* question
(is there dark content anywhere); loop similarity is inherently
*between-frame*, which is the axis where this content carries almost no signal.

So the field stays unwritten and `retention.not_loop_ready` stays `unmeasured`.
An honest gap is worth more than a green check that cannot fail — and a rule
that passes everything is the one that gets trusted and then relied on.

Closing it honestly needs a signal that survives the light-card problem:
comparing the *text* rather than the picture, which means the frame descriptions
`review_media` already gets from the vision model, or the render's own knowledge
of what it drew. Both are real options; neither is a pixel comparison.

The same reasoning applies to `firstFrameContrast`. A bimodal-histogram guess at
"text against its background" would be a fabricated measurement, which is worse
than an absent one.

## 257. The database I was reading was not the one that runs

Six days of "production" analysis came from `localhost:5432`. The repo-root
`.env` points at the local development database; the Railway worker reads its
own `DATABASE_URL`, which is Supabase. Gotcha 2 covers the *write* direction —
credentials placed at the root are invisible to both apps — and this is the read
direction of the same split, which is worse because nothing errors. Every query
answered, with plausible, wrong data.

What it produced: a report that long-form had never run, that `platform_variants`
had no writer, that `concepts` and `creative_briefs` were empty, and that
`publishing_enabled` was **true**. In production all four are the opposite —
39 variants with real `skip` decisions, 44 concepts, 8 briefs, and publishing
off. The local database was simply six days stale.

Read production through `railway variables --service worker --kv`. A local
`psql` says nothing about what the system is doing.

## 258. A row that outlives the piece it was for

Three YouTube long-form items sat in `pending_approval` with `ai_components` of
`{copy}`, `vo_script` null, `vo_asset_id` null and `render_ids` empty — videos
with no video, waiting for a human to approve them.

`content_items` is inserted at line 781, when the copy is written. The voiceover
lands at line 1022 and the render after that. Everything in between can abort,
and the rejected-voiceover path does: `writeVoScript` throws
`DraftRejectedError`, the handler catches it, logs **"draft rejected by QC,
nothing queued"**, and `continue`s. The log was true when the gates ran before
the insert. It has been false since the insert moved ahead of them, and the
comment beside it — "Never queued. That is the point of the gates." — is the
kind of comment that stops being read.

So the gate worked perfectly and its refusal reached the operator as a finished
piece. Gotcha 6 one table over: a skipped step is not a passed step.

The row is now marked `failed` with the reason, on every exit from that loop
including the rethrow. Conditional on `status = 'pending_approval'`, so it can
only disown what this run left half-built — never something an operator already
approved, never a later stage's own failure reason.

**§251 made this reachable.** Writing long-form section by section means one
`writeVoScript` call per section rather than one per piece, and any section
being rejected now rejects the whole voiceover. Before it, long-form got a
too-short script that failed honestly at the audio gate; after it, long-form
silently got no script at all. A fix that turned a loud failure into a quiet
one.

## 259. wpm is not a property of the voice

Three local scripts measured 177–179 wpm across a 13% spread in word count,
which looked like proof that the synthesiser has a fixed rate and that the
158-wpm word budget in `copywriter.ts` was therefore targeting a number it would
never hit. I changed the constant to 178 on that basis.

Production, same ElevenLabs voice id, same key: **131 and 134 wpm**. A 36% range
on one voice, so the rate is not a voice constant and the change was a
regression — it would have written ~35% too many words for long-form.

The local sample was three scripts of the same *kind* — short-form continuous
prose. Consistency within one style is not evidence of a constant across styles;
long-form is stitched from sections with paragraph breaks, and the synthesiser
pauses at them, which is exactly the lever `audio/voice.ts` documents as the
only one available. Reverted.

The real finding is that one constant cannot serve both styles: 158 writes ~11%
short for continuous prose and ~20% long for stitched sections. Closing that
honestly means measuring the delivered rate per style and feeding it back, not
picking a better number.

## 260. The mix ceiling is unsatisfiable on an account that has published nothing

The first real generation run after §258 was refused twice. The first refusal
was the onboarding gate, which is working as designed: Halyard will not generate
at scale until an operator has rated twenty calibration drafts. The intended
bypass is a `calibration: true` job, and batch size still comes from `limit`, so
a calibration run can be one piece per format rather than twenty.

The second refusal was the content-mix guard, and it is a deadlock:

```
idea not selected — "Product content is at 0% over 14 days; the hard cap is 15%."
```

The message names the *current* share while the rejection is computed from the
*projected* one:

```js
wouldBeShare = (productShare14d * projectedTotal + 1) / (projectedTotal + 1)
```

`projectedTotal` is floored at 1, so the first product idea against an empty
history projects to `1/2` — 50% against a 15% ceiling. Product content stays
unreachable until roughly six non-product posts exist in the fourteen-day
window, and those come from `publications`, which is empty and stays empty
because publishing is off pre-launch by design. So the guard cannot be satisfied
on the account it is guarding, and the stated reason ("at 0%") reads to an
operator as nonsense, which is why it sat there.

This is the same deadlock Milestone 51 fixed one guard earlier: a calibration
batch refused by a condition that calibration is what satisfies. Fixed the same
way — the ceiling governs *publishing* over fourteen days, and a calibration
batch is never published. It is the spread of drafts an operator rates, and
those ratings are what give the mix any meaning at all.

Scoped to calibration deliberately. The ordinary run still enforces 15%, which a
test pins, because the alternative — treating an empty window as permissive
everywhere — would let the first six posts on a new account all be product.

## 261. Rows claimed by a stage that died

Three defects, one shape, all live at once: a row marked in-progress by a stage
that then aborted, with no job pointing at it and no error to explain it.

- **Renders.** `generate` inserts the Remotion row and deliberately does *not*
  enqueue it — `tts` releases it once the audio exists, because rendering first
  produces a silent video of the wrong duration. That `tts` enqueue is the last
  statement in the video block, so anything throwing in between leaves a render
  in `queued` forever. Three were, the oldest eleven hours old, and the
  contract's own comment predicted it: "without it a video item would sit in
  `queued` forever with no error to explain it."
- **Ideas.** `generate` claims an idea before spending anything on it (§78/§87)
  and marks it `used` when the drafts land. A run that dies between the two
  leaves it `selected` permanently: never drafted, never re-proposed. Five were.

Fixed at the source — §258's disown now fails the item's queued renders too,
because releasing them would render a video for a piece whose script was
rejected, which is the exact silent-video case the contract exists to prevent.

And a net in `reconcile_schedule` for what the source fix cannot see: a worker
killed mid-run, a deploy during generation, a retry abandoning its first
attempt's rows. Put there rather than in a new job kind on purpose — a new kind
means `JOB_KINDS` *and* `jobs_kind_check` *and* a migration (gotcha 1), for a
sweep that belongs on the cadence `reconcile` already runs.

Deliberately conservative: it touches only rows with **no job referencing them
at all**, and only after two hours. Anything still being worked on has a job, so
it cannot race live work — four of the ten tests assert exactly what it must not
touch.

Reported per sweep rather than silently repaired. A steady trickle here means a
bug upstream, and a sweeper that quietly tidies up after one is how the upstream
bug stays invisible.

## 262. Which gate refused, not merely that one did

`DraftRejectedError` has carried `lastQc` since it was written and nothing ever
read it. A rejection reached the operator as "rejected by QC after 3 attempts"
with no way to learn why — the copywriter's own comment calls that "the failure
recorded somewhere nobody reads", and it was in fact recorded nowhere.

The failing gates now travel into the disown reason and the log line. Three
consecutive attempts failing the same rule is the signal worth having: it means
the brief and the gate disagree, and no number of retries will settle that.

## 263. The envelope that got spoken

The first real end-to-end run produced a 1080×1920 video whose opening frame
carries this, in the caption bar, on screen:

```
{"script":"Phone locked mid-recipe?
```

`writeVoScript` asks for prose and took `response.text.trim()` verbatim, while
`writeDraft` twenty lines away runs `extractJson`. When the model wrapped its
answer anyway the whole envelope became the script — synthesised by TTS,
transcribed into captions, and passed by **every gate**, because the gates read
a script for slop, banned phrases and forbidden claims, and not one of them asks
whether it is a script at all.

Same family as §252: a structure travelling through layers that each type it as
`string`. It survived because every one of those layers was individually
correct.

`unwrapSpokenScript` takes the prose out of an envelope, including a truncated
one — `maxTokens` cutting the reply before its closing quote is the common
shape, and the words are all there. When nothing spoken can be recovered it
returns null, the attempt retries with feedback naming the problem, and a run of
those refuses. A script nobody can read aloud is not a script.

Found by rendering a frame and looking at it. No gate in the system would have
caught it, and the loudness, duration, dimensions and word-error-rate were all
within tolerance on that same file.

## 264. Truncation that stopped inside a word

A production carousel slide read *"keeps the graham flavor and the classic crisp
t…"* — cut mid-word, with a quarter of the canvas empty beneath it. Another
stopped at *"oat flour keeps…"* with 60% of the slide unused.

Two faults compounding. The budget was a flat 130 characters that knew nothing
about the box: a 4:5 slide sets body across ~912px at 36px, roughly fifteen
lines, and 130 characters is under three of them. And the fallback cut wherever
it landed — a sentence or clause boundary was tried, but only past 60% of the
budget, so anything shorter got a raw slice.

Now: a sentence end if there is one, else a clause, else the last **whole word**.
Never inside a word, because that is what reads as broken software rather than
as an abbreviation. The budget is 230 characters, derived from the measure and
the line height rather than picked.

The ellipsis is now the single character `…` rather than `...`, because
`slopFilter` searches for `…` when deciding whether copy trails off, and three
dots walked straight past it.

## 265. Nineteen of twenty-one renders could not see the Creative Director

The review of 2026-08-29 called the output "one template". The first diagnosis —
that the director had not run — was wrong, and worth recording as wrong:
`generation_meta` carries no `visualLanguage` because it is the *copywriter's*
metadata, written 570 lines before the director is called. The director runs and
chooses well; `creative_briefs.visual_direction` holds eight visual languages and
five typography systems across ten briefs.

The direction reached the **Remotion video path only**. Satori image templates
were handed `bodyLines, headline, index, kicker, total` and drew with one fixed
`props.brand` pair. Nineteen of twenty-one renders in that run were images. The
variety machine worked and 90% of the output could not see it.

**Why it had never been wired.** Not an oversight — Satori *could not render the
fonts*. Its parser throws `Cannot read properties of undefined (reading '256')`
on all five bundled variable families, and 256/257/264 are **nameIDs**: it parses
the variable-font `fvar` table against `font.names` and cannot resolve the axis
records. So only Inter and Instrument Serif were ever registered.

The fix is a font change, not a loader change. Each family is instanced to
static cuts with **every axis pinned**, which removes `fvar` entirely. Pinning
`wght` alone is not enough — Fraunces carries `opsz/SOFT/WONK`, Bricolage
`opsz/wdth` — and an unpinned axis keeps the table and the parse still fails.
`scripts/build-static-fonts.py` regenerates the sixteen cuts.

Remotion renders the variable originals perfectly, because a browser does not
use this parser. That asymmetry is precisely why the gap survived: the video
path was standing proof that the fonts were fine.

The system crosses into `@halyard/render` as **plain data** via
`renderTypography()`, never as an id it would have to look up — gotcha 10, and
the reason `renderTypography` exists at all.

Image-only accounts get a typography choice of their own now, from the same
recency window, because the director sits inside the `needsVideo` branch and
Instagram — whose carousel is the most-rendered template in the system — never
reached it.

## 266. A headline sized for the canvas it is read at

Carousel headlines were 66px on a 1080×1350 slide: inside the 60–90px range that
works and at the bottom of it, which read as a small block of type marooned in a
tall canvas — the "empty top third" in the review. 78px is the middle of the
range and fills the measure. A slide is looked at around a third of its size in
feed, so this is the dimension least safe to eyeball at full size.

## 267. Layouts, because type alone is not variety

§265 gave the image path six typography systems and every slide still had one
composition. At feed size the eye reads *position* before it reads a typeface,
so six fonts in one layout still looks like one template.

`layouts.ts` holds five typographic compositions and two photographic ones, and
none of them knows what a recipe is: a layout is a **shape for an argument** —
a claim alone, a claim with support, a number carrying the point, a hinge
between problem and fix. Every product attached to Halyard has those.

Chosen, not cycled. The content decides what is *possible* before the brand
decides what is preferred: a statement layout given four sentences has to shrink
them past legibility, and an editorial column given no body renders an empty
well. Then the visual language narrows it, and recency breaks the tie — within
the deck as well as across the account, because six consecutive slides in one
shape is what a viewer actually notices.

## 268. A cooking product with no picture of food

The review found it plainly: twenty-one assets, not one photograph of anything
edible. Type on cream every time. That is the gap between reading as a brand and
reading as a script, and no amount of typography closes it.

**Everything needed already existed and none of it was connected.**
`imagery/types.ts` has provenance, licence, attribution and `canEvidence()`.
`connectors/recipefix.ts` extracts a `sourceImage`. There is an OpenAI image
client. `attached_asset_ids` is read by `publish` and `review_media`. And
`attached_asset_ids` was empty on every item ever made.

The client had never worked. It sent `response_format: 'b64_json'` — a DALL·E
parameter that `gpt-image-1` rejects outright with `HTTP 400 Unknown parameter`.
So the first call ever made to it failed, and nothing had called it since.

**Where a generated picture is allowed.** `generated` means illustration only.
A photograph of finished food in a *hook* is atmosphere; the same picture
captioned "here is your result" is a claim about an outcome nobody measured,
which is gotcha 9 in a nicer coat. `EVIDENTIAL_ROLES` already named those beats,
so hero images are generated for the opening frame and nowhere else, and the
asset records `provenance: 'generated'` for every gate downstream.

**Not the publisher's photo.** The connector does surface `sourceImage`, and the
catalogue states those are the publisher's own `og:image`, usable only as
attribution-linked references. A brand posting someone else's food photography
as its own is a rights problem, not a design decision. They stay available for
attributed use; this does not reach for them.

One image per piece, shared by every card — a six-slide carousel costs one
generation, not six. The subject comes from the artifact's own headline, so a
different product gets pictures of what *it* is about. Null when there is no
usable subject: a generic stock-looking prompt is worse than no picture, because
being generic is the thing that reads as generated.

The asset id travels in `input_props`, not the bytes. `render` inlines it at
draw time because Satori cannot fetch a URL — and a megabyte of base64 per slide
would otherwise be written to Postgres six times a carousel and read back on
every retry.

## 269. A scorecard, because ticks are not a verdict

Spec §14.5 asks for a multi-dimensional creative score and states the rule it
has to obey: **no single aggregate score may hide a hard failure.**

Halyard had the gates and no reading of them. The copy gate knows about slop,
retention about openings, audio about pacing, coherence about frames — and an
operator gets a row of green ticks with no sense of whether the piece is good.
The 2026-08-29 review found a video that passed every gate while opening on a
blank frame with raw JSON in its caption.

So `scoreCreative` is a **scorecard, not a score**. Ten dimensions, each with
its own verdict and its own evidence. `passed` is a conjunction, never a
threshold. There is a `rankingScore`, and its doc comment says what it is for —
ordering two pieces that both passed — and that thresholding on it reintroduces
exactly the failure §14.5 forbids.

Deterministic throughout: it calls no model and reads only findings other gates
produced. A model wrote the copy; it does not get to mark its own work.

`unmeasured` is not `pass`, one layer up from gotcha 6. A dimension with no
inputs scores `null` rather than 0 — 0 would mean "measured, bad" — and a caller
declares `requires` for the dimensions its format genuinely demands, where an
unmeasured one fails rather than being skipped. An empty finding list reports
ten unmeasured dimensions, not ten passes, because nothing running is not the
same as nothing being wrong.

Two corrections to my own reading while building this. **The Payoff Verifier is
wired** — `verifyPayoff` runs in `apps/worker/src/hooks.ts` and demotes a hook
whose promise the body does not deliver; I had grepped in a way that excluded
both files named `hooks.ts`. And the **regeneration loop already exists** as the
§165 correction controller, which implements §14.6's shape exactly. Neither
needed building.

`payoffDelivered` is passed as null from `review_media` rather than assumed:
the verdict is reached at draft time and never carried onto the item, so from
there it is genuinely unknown — and unknown must not read as delivered.

## 270. Karaoke captions

Word-by-word highlighting is the dominant short-form caption style, and the
reason is mechanical rather than fashionable: most viewers watch muted, and a
static block of subtitle text gives the eye nothing to track, so a reader runs
ahead of the audio and loses the thread. A moving highlight paces them.

Halyard already had everything needed. `transcribeWords` returns
`{text, startSeconds, endSeconds}` per word and `buildCaptionCues` groups them —
then threw the individual timings away and kept only the joined string. The cue
now carries its words.

The whole cue stays on screen and only the emphasis moves. A caption that
reveals one word at a time is unreadable at speed, which is the common mistake
in this style.

The highlight is **colour only, never weight**. Re-weighting reflows the line on
every word and the caption visibly twitches; the brand accent carries it without
moving anything. Cues built before words were carried fall back to the plain
text, so nothing regresses.

## 271. The last slide asks for something

The deck ended by repeating slide one's headline, so the final thing a reader
saw was the thing they had already read. The ending is where saves and shares
are decided — which is the whole point of a carousel — and roughly 5% of brand
carousels carry an explicit ask.

It **replaces** the result slide rather than following it. The template is
`carousel_6` and Instagram crops slides 2..n to match slide 1, so a seventh card
is a different post shape; the result slide was the weakest of the six anyway.

Not a link. Instagram does not make one tappable from a carousel, and an
unclickable URL rendered into an image is the detail that tells a reader nobody
is paying attention. Saving is the action available on the surface the card is
on.

## 272. The post in the shape it will be seen in

The queue rendered media as a horizontal strip of bare `<img>` tags, so video
was **invisible** — an mp4 in an `<img>` draws nothing — and an operator
approving a TikTok was approving a filename.

`PostPreview` puts the media in the platform's own furniture: TikTok full-bleed
with the caption block and action rail over it, Instagram with a header, swipe
dots and the caption underneath, X as a text post with the media card below.
Video gets a real player, not autoplaying, because an operator opening a queue
card is reading.

The reason this is a check and not a nicety: every platform draws its own UI
*over* the media. The action rail eats the right edge, the caption block eats the
bottom left, Instagram crops slides 2..n to slide one's shape. A frame that looks
balanced in a strip can be half-covered in the feed, and the only way to catch
that before publishing is to look at it in the right shape.

Labelled "approximate — a safe-area check, not an exact preview", because an
operator who trusts it for pixel accuracy will be wrong about something it
cannot answer.

The platform-furniture colours are inline rather than tokens. `designTokens.test`
caught the first version using raw Tailwind palette classes, and it is right to:
those greys and gradients are somebody else's brand being imitated, and putting
them in Halyard's token space would let them be mistaken for Halyard's own.

## 273. The capture system's last hop

Halyard has captured the product since the capture flows were written: three
Playwright flows on a schedule, nine assets in production, each tagged with its
flow and step and captioned in plain words. The card templates take a
`screenshotDataUri`.

**Nothing ever connected them.** `screenshotDataUri` had no caller anywhere, so
every capture ever taken sat unused while the posts described the product in
words. That is the fourth instance this session of a complete feature missing
one hop — after the image client, the layouts and the typography systems.

It matters more than any generated picture, because a screenshot is the only
image in a post that may **evidence** a claim about the software:
`imagery/types.ts` puts `captured` in `EVIDENTIAL_PROVENANCE` and leaves
`generated` out. The hero photograph sets a scene; this shows the thing
happening.

Placed on the mechanism slide rather than the opener. A UI screenshot does not
stop a scroll, so it is wasted on slide one — but by slide three a reader has
asked *how*, and a picture of the answer beats another sentence.

Only unarchived assets are selected. A screenshot of a build that no longer
exists shows an interface the reader will not find, which is a false claim about
the product made in pictures rather than in words. `mark_stale_assets` already
archives those.

## 274. Not every line is the hook

Every caption was 52px at weight 600, on every line of every video. Using the
loudest setting everywhere is itself the tell: real accounts vary emphasis
because not every sentence is the most important one, and a wall of identical
bold text both reads as a template and flattens the one line that genuinely
needs the weight.

Three levels now, driven by what the line is doing — `hook` keeps the old
treatment, `narration` is lighter and smaller and sits under the picture rather
than competing with it, `aside` is quieter still. The typography systems already
carried `body` and `label` at real weights and nothing used them for captions.

## 275. The critic — why nothing caught the captions

Every video Halyard made set its captions at 52px weight 600, on every line, and
no gate flagged it. A person had to notice. That is an architectural hole rather
than a missing rule, and naming it precisely matters:

Halyard had a **describer** (`describeFrames` → `{atSeconds, describes,
visibleText}`) and a **rule set** (banned phrases, contrast ratios, word counts,
loudness). Both worked exactly as designed. But *"every caption is set the same
way, and using the loudest treatment on every line reads as automated"* crosses
no threshold and violates no rule. Every frame is individually fine; the **set**
of them is the problem, and no per-frame rule can see a set.

You cannot write a rule for "this is boring". You can put the judgement on the
other side of the line this codebase already draws — **agents perceive, code
decides**. The critic perceives; `critic.ts` decides what may be done with what
it says.

What it may not do, and why each limit exists:

- **Never passes anything.** A model marking a model's work is the fabrication
  case in a nicer hat. Silence from it means nothing at all.
- **Never fails a piece.** Findings are `warning`. A critic with a veto will
  eventually block a good post over taste, and taste is the operator's call.
- **Never speaks without evidence.** A finding citing no frames, or citing a
  timestamp it was not shown, is discarded whole — the second is hallucination,
  and a critic that invents frames is worse than no critic.
- **Never praises.** The prompt forbids it, because a critic that says nice
  things gets read for the nice things.

`parseCriticReply` fails closed in the one direction that matters: a malformed
reply yields no findings, never an invented one.

**Corrections split on whether the cause is mechanical.** Uniform type and flat
emphasis name a specific lever — the caption treatment (§274) — so they are
correctable. `reads_automated` and `interchangeable_frames` describe a piece that
is *dull rather than broken*, and the fix is a different idea, which no
correction can supply; those escalate. `policyCoverage.test` caught this
immediately, which is the check working: a gate may not raise a rule nothing
knows how to answer.

The value is not any single warning. It is that the same warning arriving on
piece after piece is a systemic signal — which is exactly how the caption problem
would have surfaced weeks before a person noticed it.

## 276. Closing the critic's loop, and two mistakes found doing it

§275 built the critic and left it **unwired** — the module existed and nothing
called it, which is the exact defect this session keeps finding, committed by me.
Closing it turned up two more.

**The critic is a separate client, not a second question to the describer.**
`OpenAiVisionClient`'s instruction says "Do not judge the image. Do not comment
on quality, style, composition or appeal", and that must stay true: the coherence
gate needs a witness, and a describer that editorialises corrupts the evidence
every other gate reads. `OpenAiCriticClient` looks at the same frames with a
different instruction. Two jobs, two prompts.

**All the frames go in one call.** The defects it exists to catch are properties
of the *set* — sameness, flat emphasis, interchangeable layouts. A per-frame
critic finds every frame acceptable and misses all of them, which is precisely
what the per-frame rules already did.

**Mistake one: the emphasis prop had no caller.** §274 added `hook | narration |
aside` to the caption component and nothing set it, so every caption became
uniform again one level down — the same pattern, one commit later. Emphasis is
now *derived* from the plan: cues inside the hook beat are set as the hook,
everything after is narration. Derived rather than passed, because a prop every
caller must remember to set is the wiring that never happens.

**Mistake two: the correction I mapped to could not do the job.**
`critic.uniform_treatment` pointed at `adjust_caption_treatment`, which raises
the caption *backdrop* for contrast (§158) and cannot make one line heavier than
another. It would have spent an iteration changing something unrelated and then
reported the defect as corrected — worse than not correcting, because the
history would show a fix. Both judgement-only rules now escalate, and a test
asserts they stay that way.

The gate has three states, not two: `warning` when it raised something, `passed`
when it looked and found nothing, `skipped` when it never ran. A critic that
could not run has not endorsed anything.

`critic.test.ts` walks a finding the whole way — gate → defect → policy → action
— so a change that quietly disconnects any link fails there rather than in
production, where the symptom is "the critic runs and nothing ever changes".

## 277–280. The format family

An account that only posts "here is a thing, converted" is a catalogue. The
family is the other shapes — quiz, history, tips, full recipe, myth/fact,
comparison, origin — and the point of it is that **six of the eight need no
product artifact at all**, so an account can post on a day when nothing was
converted.

**A format is a structure with slots, not a topic.** That is what makes it
work: slots map onto layouts that already exist, so it renders deterministically;
gates check slots rather than prose, so it is gradeable; and nothing in the
catalogue knows what a recipe is, so it holds for any product attached to
Halyard.

Named `PostFormat`, not `ContentFormat` — that name is taken by
`generation/formatChoice.ts` for the *media* type (text, image, carousel,
video). The two are orthogonal: a quiz is a `PostFormat` and can be rendered as
either.

### Citations are the hard part

A product post's claims check against the artifact. A **history** post's claims
are about the world and there is no artifact to check. That is the real risk
this family introduces: an account whose pitch is "we know what is in your food"
cannot be wrong about a date, and a wrong fact is the most screenshottable
mistake available.

So each format declares `factuality`, and `sourced` formats require a citation
per claim — refused, not downgraded, because a plausible unsourced fact is
indistinguishable from a true one until somebody checks. `looksCitable` is
deliberately shallow: it cannot verify a source *says* what is claimed, only
that something checkable was offered, and it rejects "studies show" and "experts
say", which is the failure that actually happens.

`selectFormat` will not pick a sourced format when the caller says nothing can
cite — a duller post beats a confident invented one.

### The inversion, found by looking at the card

`lead_emphasis` promotes `bodyLines[0]` to 86px and draws the headline small as
a label. The first quiz answer put the answer in the headline and the citation
in the body, so the card read **"Source: Beccari, 1728"** in display type with
the actual answer as a caption above it.

Invisible in the data and obvious on the render. Fixed in three places — the
quiz answer, the history source, the transformation cost — and pinned by a test,
plus a second test that no promoting layout is used with an empty body, since
that makes it an expensive `statement`.

A quiz keeps question and answer on **separate cards**. A reader who can see the
answer under the question has not been asked anything, and the pause is the
entire format.

## 281. The format family's last hop

The catalogue, the selector, the slot checker and the slide builder all existed
and connected to each other, and **nothing called any of them** — the same
pattern this session has now found five times, committed by me twice. This is
the hop.

`selectFormat` runs before anything is written, because the format decides what
the writer is asked for. The choice is persisted to `content_items.post_format`
(migration 0058) for one reason: the selector breaks ties by what the account
used least recently, and **recency it cannot read is recency it cannot honour**.
That is exactly what §265 found for typography — a director choosing well and an
output that could not show it.

The column is deliberately not constrained to a list in Postgres. `jobs_kind_check`
is the standing lesson (gotcha 1): a check constraint listing the same values as
a TypeScript union is one list written twice.

**`transformation` keeps the artifact-driven path** — it *is* the product
demonstration, `carouselProps` already builds it from the artifact's own swaps,
and that path is proven. Every other format is a structure the artifact cannot
fill alone, so it is written to its slots and rendered from them.

A format that cannot be filled **refuses the piece** rather than falling back to
the artifact deck. A quiz that quietly becomes a transformation post is worse
than no post: it is the format system appearing to work while doing nothing. The
same reasoning applies to a catalogue entry with no slide builder, which throws
rather than substituting a plausible default.

A format's slides carry pinned layouts and those win over `chooseLayout`. A quiz
question **must** be the loud card and its answer the quiet one, because the
contrast between them is the format; only an artifact-driven deck leaves the
choice open to recency.

### The gap this leaves, stated plainly

`canCite: false` is passed, so the selector will not choose `quiz`, `history`,
`myth_fact` or `origin` in production — the four sourced formats. Nothing in the
pipeline can supply a *verified* citation yet, and `looksCitable` checks the
shape of one, not its truth. A model can produce "Beccari, 1728" that is correct,
and can equally produce a plausible citation that is wrong.

For an account whose entire pitch is knowing what is true, shipping that risk to
save a research step is the wrong trade. The formats are built, tested and
rendering; enabling them needs a step that fetches and verifies a source, and
that is the next real piece of work rather than a flag to flip.

## 282. Reading the source, not just checking a citation was offered

§279's `looksCitable` asks whether a citation has the *shape* of one. That
catches "studies show" and nothing else. The failure that actually damages an
account is a confident, well-formed, **invented** citation — a plausible URL
that does not exist, or a real URL about something else.

So every cited slot is now fetched and read. Two things get established, and
neither is "true":

1. **The source resolves.** A hallucinated URL 404s.
2. **It mentions the claim.** The claim's distinctive terms — a year, a
   surname, a technical noun — appear in the page.

A citation failing either is rejected and the slot is named, so the rewrite
replaces that fact rather than starting over. `supported` is deliberately a
weaker word than `true`: it means a real page exists and is about this, and the
piece remains a person's judgement to approve.

Distinctive terms rather than whole sentences, because matching sentences fails
on paraphrase and paraphrase is what honest citation looks like. Half the terms
is the threshold — enough to establish subject, low enough not to punish good
writing.

**Tested against the live web, and it corrected me twice.** I first asserted
that Wikipedia's *Gluten* page supports "identified in 1728 by Beccari"; it does
not mention Beccari or 1728 at all, and the verifier was right to refuse it. A
unit test then encoded a paraphrase that dropped the word "gluten" and expected
a pass — also correctly refused, since a page that never names the subject is
not evidence about it. Both times the code was right and the expectation was
wrong.

Against real pages: the Beccari and coeliac-disease articles support their
claims (5/6 and 5/5 terms), a football article does not (1/6), a non-existent
page is unreachable, and a citation with no link is `not_a_url`.

`canCite` is now **true**. The four sourced formats — quiz, history, myth/fact,
origin — are available, because an invented link now costs the writer an attempt
instead of reaching a reader.

`fetchImpl` is injected so tests never touch the network: a test that reaches the
internet fails when somebody else edits a page, and this is the one check that
has to be reliable enough to refuse a piece.

## 283. Naming the shape, beside the idea

The composer took a free-text idea and inferred everything. Right for the common
case, wrong for the one where an operator already knows: "make this a quiz"
typed into a chat box is a hint the system was free to ignore.

`FormatPicker` makes it an instruction. The chosen id travels as `postFormat` on
the request, and `selectFormat` honours an operator's pick over its own choice.

Threaded the whole way, because a picker that sets a field nothing reads is the
defect this session keeps finding:

- **The stream route** puts the format's slots into the co-pilot's system prompt,
  so the shape governs what is written rather than being applied afterwards.
- **The queue route** records `post_format` on the row. A composed piece that
  does not record its shape is invisible to the recency rule, so the next
  automatic run could repeat it — §281's problem at a second entry point.

The catalogue is resolved on the **server** and passed down as plain data. A
client component importing `@halyard/core` reaches `node:crypto` and fails the
build; `clientBoundary.test.ts` exists because that once passed 2,524 tests and
broke only at `next build`.

The picker shows a format's constraints before the run rather than after a
failure: a quiz that cannot cite is refused (§282), and an operator deserves to
know that when choosing rather than when it is rejected.

## 284. Drawing on the screen, in time with the words

The one thing NotebookLM-style video did that Halyard could not: marks that
appear *as they are talked about*. An underline drawing under a phrase as the
voice says it, a circle closing around the thing being discussed.

It reads as "a person made this" for a precise reason — **the mark is evidence
of intent**. A layout can be generated. A mark that lands on the right word at
the right moment cannot be, unless something knew what the words were and when
they were said.

**Not a video model.** It is animated SVG over a still, and Remotion is exactly
the right tool: `strokeDashoffset` interpolated across frames draws a path, and
the frames come from the per-word caption timings §270 already carries. The same
timings that made karaoke captions possible land an underline on the right
syllable — cheap now, impossible before. A generated video cannot do this at
all: it cannot hit a cue, and re-rendering gives a different result.

**Hand-drawn, not geometric.** Every mark carries a deliberate wobble, because a
geometrically perfect underline reads as a UI element and a slightly wrong one
reads as a person with a pen. The imperfection is seeded from the mark's own
text, so a re-render draws it identically — `Math.random()` would mean a
corrected piece visibly differs from the one an operator approved.

**Refuses rather than guesses.** A phrase not present in the cue returns null. A
mark over the wrong words is worse than no mark: it is exactly what makes an
annotation stop reading as intentional.

Two errors found by rendering it and looking, both invisible in the tests that
existed:

- **Units.** `annotationForPhrase` returns fractions of the frame; `pathFor`
  treated them as viewBox units, which drew every mark as a speck in the
  top-left corner. Pinned by a test that boxes stay in 0..1.
- **Position weighting.** Estimating a word's position by *word count* assumes
  every word is the same width, and a circle asked for the last word of "Your
  dusting flour is not gluten-free" landed over "en-free". Weighted by character
  count now; the residual error is smaller than the wobble in the stroke, which
  is where more precision stops being visible.

## 285. Ideas that produced content and were never closed

`generate` marks an idea `used` only after its whole account loop finishes, so a
run that dies partway — §258's rethrow path, a worker killed mid-loop — leaves it
`selected` with drafts already made.

§261's sweep deliberately will not touch those: it only releases claims that
produced *nothing*, because re-proposing an idea that already produced drafts
would draft it a second time. Correct, and it left a second state uncovered.
Four ideas sat in it, each with one to three content items: never re-proposed,
never drafted again, simply gone. With four ideas stranded and nothing
proposing, an account can run out of things to post while its backlog is
technically full.

Closed as `used`, not `proposed`. The idea did its job; only the bookkeeping is
missing.

A test asserted this stuck state as correct — "keeps a claimed idea that did
produce content", expecting `selected`. It was encoding the limbo rather than
the intent. The guarantee that actually matters is *never re-proposed*, and that
is what it asserts now.

## 286. The product the system markets had no signal sources

Generation stopped with "no proposed ideas to draft, and none could be proposed".
The cause was not the idea engine: **`rss_sources` held eight rows and every one
belonged to the `founder` product**, seeded by migration 0013 for an account
about AI. RecipeFix had none — not none enabled, none at all.

So `collect_signals` for recipefix read nothing, `proposeFromSignals` had nothing
to propose from, and the product the entire system exists to market could not
originate a single idea on its own. Every piece it had ever made came from an
idea somebody put there by hand.

Seven feeds seeded, and **every URL was fetched before being written**. 0013's own
comment records the cost of skipping that: its seeded Anthropic feed 404'd from
the day it was written. Four plausible candidates were rejected during the check —
Serious Eats and Beyond Celiac return 403 to a non-browser agent, Food52
rate-limits, and the FDA *food-safety* feed is a dead URL while the *recalls* one
is live.

Weighted by distance from the subject: a coeliac authority publishing a labelling
change outranks a general food blog publishing a recipe, and both are worth
having. FDA recalls are weighted low because the volume is mostly irrelevant —
but an undeclared-gluten recall is the single most useful thing this account could
post on the day it happens.

First run: **7 sources, 0 failures, 100 items fetched, 19 stored, 5 promoted.**

## 287. Three identical failures, and why feedback could not win

A YouTube piece failed its voiceover three times and was abandoned. All three
failures were **the same two rules**: `spoken.unspoken_symbol` on "1/4" and a
22-word sentence.

The retry loop was working exactly as designed. `buildFeedback` named the rule,
quoted the excerpt and supplied the fix, and it changed nothing, three times.
The reason is in the prompt: the VO request opens with *"Post copy this
narrates:"* followed by the body — and that body says "1/4 cup wheat flour". The
model was anchored on the text it had just been told to read, so every rewrite
faithfully reproduced the fraction the feedback had asked it to remove.
**Feedback cannot win an argument against the prompt's own source material.**

The rule this establishes: **a violation with one correct mechanical answer
should never reach a model.** "1/4" becomes "a quarter". There is no judgement in
that — no style, nothing a writer could improve — and spending an attempt on it
is worse than pointless, because attempts are finite and two of this piece's
three were spent on the same fraction.

So the loop is now: repair what is mechanical, re-check, and ask the model only
about what is genuinely left. A second failure then means something *different*
from the first, which is the property the loop needed and did not have.

The body is repaired **before** it enters the prompt as well, so the anchor is
gone rather than merely corrected afterwards.

**Sentence length is deliberately not repaired.** Splitting a sentence changes
emphasis and rhythm, which is writing; a machine breaking at the nearest comma
produces something worse than the model would. It still goes back — but now it
goes back alone, with a whole attempt available for it.

`MECHANICALLY_REPAIRABLE` is an explicit set rather than a guess, so a new
spoken rule is not silently assumed fixable.

### And a migration that broke every database test

0059 seeded `recipefix` rss_sources unconditionally. A fresh database built from
migrations alone has no such product — the test harness creates its own — so the
foreign key failed and took **40 test files** down with it. Seeded conditionally
now: `where exists (select 1 from products …)`, which is also what makes it
idempotent against production, where it re-runs as `INSERT 0 0`.

## 288. Two buttons and a make

The composer is a chat box. That is the right tool when the *idea* is the
uncertain part and the wrong one when it is not: "a quiz, for TikTok" is two
choices and a click, and typing it is a worse interface for the same request.

`/make` is platform buttons, format buttons, and one action. It enqueues the
same `generate` job the scheduler runs — **not a second pipeline**. The shape
reaches `selectFormat` through `postFormat`, which honours an operator's pick
over its own choice, and the writer, citation check, critic and correction loop
are all unchanged. A button that took a different path would be a button that
tests something nobody ships.

Formats **grey out** rather than disappear when the platform cannot carry them,
with the reason on hover. Hiding them leaves an operator wondering where the quiz
went; a disabled button answers the question before it is asked. Picking a
platform also clears an incompatible shape rather than leaving it selected and
silently ignored at submit.

Platforms show their account state on the button — `reconnect` for TikTok's
expired token, `pending auth`, `not set up` — because the most common reason a
piece never appears is an account nobody remembered was dead.

Two payload fields were wired at the same time, because a field nothing reads is
worse than no field — it looks like it worked:

- **`onlyPlatform`** narrows the run to one account. Without it, a button saying
  "make it" drafts for every connected account: five pieces, four unasked for.
- **`subject`** overrides the artifact's own headline in the format brief.

## 289. The quiz as a video — question, countdown, reveal

A quiz rendered as a carousel is a list of questions with the answers on the next
card. That works and it is not what makes the format land. What makes it land is
**the pause**: a question, a beat where the viewer commits to an answer, then the
reveal. A carousel cannot enforce a pause because the reader controls the swipe.
A video can, because it controls time. The format's mechanism is temporal, so the
render has to be — that is the whole argument for a composition rather than reuse.

Three seconds of countdown. Short enough to keep pace, long enough to think, and
a visible commitment device: a viewer who has silently answered is invested in
seeing whether they were right, which is the open loop that carries them into the
next question.

A **ring** rather than a bare numeral, because a draining arc is readable in
peripheral vision — a viewer reading the question does not have to look away to
know how long is left, which is the only reason to show a timer at all.

The countdown occupies the space the answer will fill, so the reveal replaces it
in place. A layout that jumps at the moment of payoff undercuts the payoff. The
answer arrives on a spring rather than a fade: a fade reads as a transition, a
spring reads as an arrival, and a reveal is an arrival.

The source line sits under the answer, small. §282 fetched and verified it, and a
citation nobody can see is a citation that did no work.

**The bug the first render had**, found by extracting frames and looking:
`Countdown` called `useCurrentFrame()`, which inside a `Sequence` counts from the
*sequence*, not from the component. So it burned 3-2-1 while the question was
still being read, then held an **empty ring** through the actual pause — a dead
beat at exactly the moment the format is tightest. It takes its start offset
explicitly now, and the numeral clamps to 1 rather than blanking, because a blank
numeral inside a visible ring reads as broken rather than as "time is up".

## 290. Naming why a format refused, and failing only the piece

The first production quiz failed three times and the log said
`format not filled, asking again — missing=[]`. An empty missing list with a
failure means every slot *was* filled and something else refused it — an uncited
claim, a citation that would not verify, a line over its ceiling — and none of
that reached the log. §262 taught this exact lesson for the copy gate and it
arrived one module late here.

The log now names the failing rules and the first reason, and
`FormatRejectedError` carries them into its message, so the reason survives on
the row rather than only in a line somebody has to go and find.

**And the error was failing the wrong thing.** `FormatRejectedError` reached the
generic rethrow, which fails the whole `generate` job and retries it — so one
unfillable quiz took down the drafts for every other account in the run, and the
retry asked for the same impossible thing again. It is a fact about *one piece*:
the shape asked for something the writer could not produce with a source it could
verify. The item is disowned with the reason and the account loop continues, which
is exactly how `DraftRejectedError` and `NoUsableFormatError` already behave.

## 292. The capture selector broke again, and the fallbacks shared its assumption

Twenty-seven capture jobs dead-lettered and the last successful capture was a day
old, which is the real reason no post has ever shown the actual product: the
assets do not exist.

The submit button now reads **"Make it gluten-free →"**, and it is *dynamic* —
"Make it dairy-free →", "Make it vegan →". Every selector in the chain assumed
the word "adapt", including all four fallbacks §253 added after the *last* break.
Widening a chain does nothing when every branch shares the same wrong assumption.

The lesson §159 recorded is not "add fallbacks". It is **never anchor on words a
designer is free to change.** The primary is a pattern on the stable half of the
sentence; the last resort is the trailing arrow, this product's convention for a
primary action.

Two things were caught by running the chain against the live page rather than
reasoning about it:

- A fallback of `/(gluten|dairy|vegan)/i` matched **five** elements, because the
  diet chips are named for diets too. A fallback that clicks the first of five is
  worse than one that fails — it would have silently selected "Gluten-Free" and
  recorded a capture of the wrong action.
- §253's structural fallback, `form button[type="submit"]`, matches **nothing**:
  the page has no `<form>` at all. The "always works" option had never worked.

Every branch now resolves to the correct button, verified against production.

## 294. Every video was a beige card, and the fault was in the shared shell

The quiz looked like a PDF. So did everything else, and that is the point: the
flat cream ground was in `Stage`, which **every** composition sits inside, so
fixing it in the quiz would have fixed one video and left the rest.

A feed is a wall of photographs and video. A flat card loses to all of it before
a word is read — not because the typography is bad but because there is nothing
to look at. The image path got generated photography in §268 and the video path
was simply never given one, which is why carousels had pictures and videos did
not.

Now: a piece with a photograph puts it **full bleed** with a gradient scrim, and
the type sits on the scrim in white. Without one, the ground gets a soft vignette
in the brand's own colours rather than staying perfectly flat.

The scrim is heavy at the bottom where the type lives and light at the top so the
picture is still a picture — a flat 60% overlay kills the photograph and leaves a
grey card, which is the failure being fixed. It is not tunable per composition:
the photograph is generated per piece and nobody has checked its contrast, so
legibility cannot be left to whatever came back from the model.

Type scaled with it — the question from 76px to 104px, the title to 124px. On a
1080×1920 frame the old sizes filled about a sixth of the canvas, which is
unreadable at arm's length and is what made it read as a document.

## 295. Channels — the brief, above the platform

Halyard has had platforms since the beginning and a platform is the wrong unit
for almost every creative decision. TikTok, Reels and Shorts are **one brief**: a
vertical video that has to win in half a second. X and Threads are another: text
that lives or dies on its first line. Treating them as six destinations means
writing the same rule six times and getting it slightly different each time.

Four channels — `short_video`, `text_post`, `carousel`, `long_video`. Each carries
the things that are true of the brief rather than of the surface: the decision
window and what the opening must do, whether it is spoken, whether motion is the
medium, and what the viewer is being asked to do. A Reel asks for a save, a text
post asks for a reply, a long video asks for the next video, and those differ
more than the formats do.

Instagram and YouTube each sit in **two** channels, because a Reel and a carousel
are different briefs on one account, and a Short is not a long-form explainer.
The media format decides; an unknown one defaults to the option that cannot
silently produce a video nobody asked for.

**Pinterest and Facebook return null**, deliberately. `selectFormat` reports that
as a gap rather than inventing a shape, because a silent default makes an
unserved platform look served.

### Folded in, not bolted on

The first version gave `Channel` a `formats` list beside `PostFormat.platforms`,
which is the same relationship written twice — `JOB_KINDS` and `jobs_kind_check`
exactly. Now a format declares its **channels** and everything else is derived:
`formatsForChannel` filters the catalogue, `platformsForFormat` unions the
channels' platforms, and the hand-written `platforms` array is gone. Four tests
assert the two catalogues agree in both directions and that neither can name
something the other does not have.

## 296. The media director — the missing row in the decision table

`CREATIVE_SYSTEM.md` lists the decisions that make a piece: treatment, visual
language, typography, opening, motion, voice, audio, variants. Every one is
deterministic and every one explains itself. **Where the image comes from is not
on that list**, and it is the decision a viewer notices first — a screen
recording of the product, a photograph of the thing being discussed, and a
typographic card are three different videos.

The slots were already there. `PlannedBeat.media` takes real footage and §163 is
explicit that there is no default and no placeholder. `PlannedBeat.image` carries
provenance and licence *per beat*, because what a picture may **say** depends on
where it came from. `EVIDENTIAL_ROLES` and `canEvidence()` already say which
provenance may back which role. What was missing was the chooser.

Five sources, ranked per beat role rather than globally, because the best source
genuinely differs by what the beat is doing: a `demo` wants the product moving, a
`hook` wants whatever stops a scroll and proves nothing, a `proof` wants the
strongest evidence and nothing else.

**The rule that outranks preference, and outranks the operator:** a beat whose
job is to show the product doing something may only carry evidence. A generated
photograph in a `proof` beat is a claim about software nobody observed. An
operator asking for one gets type instead — not because their preference is
overridden, but because no choice makes an unobserved claim true. A beat that
cannot be evidenced falls back to type rather than to a picture that lies.

Type is the floor, never a failure: there is always an answer.

## 297. Two more channels — story, and the one nobody builds

**`story`** is not a short video with a shorter shelf life. Nobody saves a story,
so a save-oriented close is wasted on it; production value reads as *wrong*
rather than good, because the form's whole signal is immediacy; and it is the
only channel where asking a question outright is native rather than needy. Two
formats of its own — `poll`, whose value is the response rather than the content,
and `behind`, which exists to carry something unpolished on purpose.

**`reply`** is the highest-leverage surface nobody builds because it does not look
like content. Replies carry more algorithmic weight than likes, and Halyard
already had the parts — a comment system, a Reply Writer in the registry, an
Engagement team in the spec. What it lacked was a *channel*, so replies were
never planned, never scheduled, and never counted as output.

A reply **originates nothing**: it responds to what somebody else said, so it has
no format to fill. That is declared as `originates: false` rather than inferred
from an empty format list, because "no formats" otherwise reads identically to
"somebody forgot to add formats" — and the drift test cannot tell those apart.

## 298. The walkthrough — spec §12's one unbuilt media type

An audit of the spec against the code found three gaps. One was already there and
my grep was wrong (`draftReply` lives in the web inbox, not core). One is
`hook_experiments` — a table with zero rows and no code, still unwired. The third
was real: **"animated UI demonstrations"**, the only media type in §12 with
nothing behind it.

Halyard could record the product (§292) and put a screenshot on a card (§273),
and had no way to show somebody *using* it. That gap matters more than it sounds:
a screenshot says "this screen exists"; a recording inside a device, with the
thing being explained pointed at as it happens, says "this is what using it is
like" — which is the only claim a product demonstration is really making.

**The phone is drawn, not photographed.** A photographed hand holding a device
dates instantly, ties the piece to one model, and cannot be re-rendered when the
app changes. A drawn frame is a few rounded rectangles, re-renders free, and never
becomes last year's hardware. The screen inside is the only part that has to be
real, and it is, because it is a capture.

**What is real and what is decoration.** The recording is `captured` provenance
and may evidence a claim. The drifting ground, the frame and the rings are
decoration and may not. This composition only ever points at pixels the capture
actually contains — it never draws a control, which is §296's line held one level
down.

**Callouts are derived, not written.** `calloutsFromSteps` takes the capture's own
step labels and timings, so a callout cannot point at a moment the recording does
not contain. A hand-written one points at a moment somebody imagined. The first
render made the case for this by accident: hardcoded demo callouts said "Paste any
recipe link" while pointing at the Cook button of a finished recipe, which looks
deliberate and is therefore worse than no callout at all.

The ground is blurred hard and dimmed. A sharp photograph behind a phone competes
with the screen, which is the one thing the viewer is meant to be reading.

## 299. RecipeFix has a sign-in form, and it is not where a sign-in form goes

The walkthrough recorded the demo card because a real adaptation needs an
account. Adding a sign-in flow turned up two things worth writing down, both
found by driving the live app rather than reasoning about it:

**`/signin`, `/login` and `/sign-in` all return 200 with zero inputs.** They
render the marketing shell. The form is on `/account`, and only after a click.
A flow that went to a sign-in path would have timed out waiting for a field that
was never there — and it would have looked like a broken selector rather than a
wrong page.

**The page carries four "Sign In" buttons.** The header, the card, the modal
trigger and the form's own submit. Clicking the first re-opens the form instead
of submitting it, so the submit selector takes the *last* match. This is §292's
lesson again: the first thing that matches is not the thing you meant.

Credentials live in `products.capture_credentials` because a *user* supplies this
when they connect their app, and an env var is not something a user can set.
`fillSecret` is a separate action from `fill` so a credential can never be
written into a flow definition — the step names which secret it wants and the
runner is the only thing that sees the value.

## 300. A good question, asked the wrong way

The first production quiz asked **"What year was gluten first identified?"** as a
free-form question. It is a good question and a bad free-form one: almost nobody
produces "1728" from memory, so the honest reaction is "no idea" — and a viewer
who cannot play does not stay for the answer.

The same fact as multiple choice is a *good* question, because 1728 against 1928
and 1608 is a real decision. Nothing about the fact changed; the asking changed.

So how to ask is a decision, and it follows from one property of the answer:
**can an ordinary person produce it, or only recognise it?** A year, a name or a
number is recognisable and not producible — multiple choice. A belief people
already hold is true-or-false, because "True or False" is a game people
recognise while "A or B" reads as a multiple choice that ran out of ideas. A
technique somebody uses every week is producible, so it can be asked open.

**Three options, never four.** A fourth is nearly always obviously wrong, and an
obviously wrong option makes a question feel easier rather than harder.

**Difficulty is a curve.** Easy first, hard last, never getting easier. A quiz
that opens hard loses the people who would have stayed, and one that ends easy
gives nobody a reason to say how they did — which is what a comment is.

`checkQuestion` verifies what makes a quiz *playable* rather than true (§282
handles truth): that the revealed answer is actually among its own options, that
no two options are identical, that a true-or-false has True and False. An answer
missing from its own options is the mistake a model makes and the one a viewer
screenshots.

## 301. A fixed scrim cannot be right for a photograph nobody has looked at

**Chosen:** measure the background's brightness in the band where the type sits,
and scale the scrim to it. `apps/worker/src/video.ts` → `measureLowerLuminance`;
`compositions.tsx` derives the gradient from `backgroundLuminance`.

Since §294 every video has sat on a generated photograph under a gradient that
was the same three stops every time. That gradient was tuned against one image.
A dark kitchen gets more scrim than it needs and turns into a grey card — which
is the exact failure full-bleed was introduced to fix — and a bright flatlay
gets less than it needs and the headline sits on toast.

Measured over the **lower 45% only**. A whole-image mean is the wrong number: a
photograph with a bright sky over a dark counter averages to "medium" and says
nothing about the strip a headline actually crosses.

**Unmeasured stays unmeasured.** A failed probe returns `null` and the
composition keeps its fixed scrim rather than substituting 0.5. Gotcha 9's line,
applied to a number nobody would think of as evidence: an unmeasured background
is not a mid-grey one.

**Rejected:** deciding it in the model that writes the piece. The describer is
already forbidden to judge its own output (§275), and "how dark is this photo"
is a measurement, not a perception — *agents perceive, code decides*.

**Also fixed here:** the quiz title card was `brand.ink` unconditionally, which
put dark type on the dark end of a scrim for the first two seconds of every
quiz. Same class of bug, and it had been shipping since §294.

## 302. One quiz template is one quiz template too few

**Chosen:** five treatments — `stack`, `rail`, `grid`, `spotlight`, `versus` —
chosen per question by `chooseQuizTemplate`, fit before recency. See
`packages/render/src/video/quizTemplates.tsx`.

§300 fixed how a question is *asked*. This is how it is *drawn*, and drawing it
was worse than it looked: `QuizQuestion` has carried `options` and
`correctIndex` since §294, `planQuestion` returns `optionCount: 3`, and the
composition **never rendered a single option**. Every multiple-choice question
ever made reached the viewer as free-form. The same missing-last-hop shape as
the image client, the typography path and the captures.

One template per question kind would not have been enough either. A feed does
not experience "this is a true/false and that is a multiple choice" — it
experiences *these all look the same*, and an account posting three times a week
asks a viewer to see the same composition 150 times a year.

**Fit before variety, and it is not a close call.** A template is picked only
from those that can draw the question's option count; `versus` renders two
panels and given three options would drop one, which could be the right answer.
Variety only breaks ties. `chooseLayout`'s order (§293), for the same reason.

**Rejected:** random selection. It reruns the same treatment twice in a row
often enough to notice, and cannot tell an operator why.

**The palette is measured, not configured.** `quizPalette` resolves type and
surface colours once from the brand: white over a photograph, and on the brand
ground whichever of ink and white actually contrasts with it, by the same
`contrastRatio` the captions have used since §211. A dark-ground product gets
legible type with nothing configured — which is the product-agnostic claim made
concrete rather than asserted. The accent is lifted toward white until it clears
4.5:1, because RecipeFix's rust measured ~3:1 against the scrim and it is used
only in small type, where a marginal ratio is where it actually fails.

**Found by rendering, not by testing.** The first version was written in white
and was invisible on RecipeFix's cream ground; the second stranded the question
in the middle 40% of a 9:16 frame; the third split it into three islands; the
rail's rule ran the full height of the frame because a stray `height: '100%'`
survived a replacement. All four typechecked and passed their tests.

## 303. Three hops missing between a capture and a callout

**Chosen:** the runner records where each tap landed, `requires` actually runs,
and step offsets are measured from the recording rather than from each flow.

`WalkthroughCallout.at` has existed since §298 and **every callout ever built
passed `null`**, which pins the text beside the device and never draws the ring.
Three separate things had to be true for a ring to appear and none of them were.

**1. Nothing recorded where a tap landed.** `runFlow` now measures the clicked
element's box — after `scrollIntoViewIfNeeded`, because the box moves, and
before `click`, because a click can navigate and leave nothing to measure. The
recording is made at the viewport size, so a fraction of the viewport is a
fraction of the frame and there is no mapping to get wrong.

**2. Nothing turned a capture into callouts.** `calloutSourceFromCapture` maps
steps into **cut time**. This is the part that would have shipped broken: the
recording spans the whole session and `cutFootage` removes the elided stretches,
so a step beginning at 34s in the raw file may begin at 11s in the footage. A
callout at the raw offset points at the right place at the wrong moment, which
reads as a rendering glitch rather than a bug. A step in no kept span produces
no callout — it is not on screen, and pointing at what a viewer cannot see is
§296's fabrication rule in visual form.

**3. `requires` was declared and never read.** §299 built the sign-in flow and
declared `adapt_and_reveal` needs it, and the runner had no code for it — so
every capture since has run **signed out and recorded the demo card**, which is
what the operator spotted in the walkthrough. It runs first now, in the same
context because a session lives in cookies. A failed sign-in refuses the capture
rather than recording the signed-out product and filing it as evidence of the
signed-in one (gotcha 9).

**Found on the way:** `runFlowChain` hands every result the same whole-chain
video while each flow's offsets were relative to its own start, so
`cook_mode_timer`'s cut has been taking a stretch of footage offset by however
long `adapt_and_reveal` ran first. Nobody noticed because the wrong stretch of a
real recording still looks like a real recording. Offsets now anchor to the
context, which is what the field's own comment always claimed.

**Rejected:** storing callouts on the footage asset. `capture_runs.steps` is
already the record of what happened; a copy on the asset would be a second
source that could disagree with the first, which is gotcha 1 in a new place.

## 304. The format family reached carousels and stopped

**Chosen:** `videoForFormat` — the video twin of §280's `slidesForFormat` — plus
`templates` rows for `Quiz` and `Walkthrough`, plus a test that fails when a
composition has neither.

Three things were true at once and each hid the next.

**The video path never consulted the format.** §281 gave the *carousel* path a
format-driven deck and the video path went straight to
`chooseVideoComposition(artifact, …)`, which picks from three compositions all
derived from a product artifact. Every Remotion render in production is a
`TransformationDiff`.

**`quiz` declares `channels: ['short_video']` and nothing else.** So it could
never be reached by the carousel path either. The catalogue entry, the writer,
the question planner (§300) and the five treatments (§302) have **never produced
a single piece**. Everything connected to the next thing and the chain was not
attached to anything.

**`Quiz` and `Walkthrough` had no `templates` row.** Registered in `root.tsx`
since §289 and §298, renderable from a script, and invisible to every selector —
all of which filter by the account's enabled templates. Even after the video path
started consulting formats, nothing could have asked for them.

That last one is **gotcha 1 in a second place**: `root.tsx`'s compositions and
the `templates` table are the same list written twice, and adding to one
typechecks cleanly. `videoTemplateCoverage.test.ts` is what catches the next one.
It reads `seed.sql` *and* the migrations, because a fresh database is built by
one and a live one is patched by the other, and a row in only one of them is
still a gap.

**A format that cannot fill its video refuses the piece.** Null is not a
fallback. Substituting the artifact path is how a quiz quietly becomes a
transformation post — the format system appearing to work while doing nothing,
which is the exact failure this family was built to make impossible. Options
whose answer is not among them are dropped rather than shown, because two right
answers on screen is worse than none.

**Also fixed:** the sign-in submit was selected by position (`nth=-1`) and the
recorded tap landed at y=0.94 — a footer link, not the form's button. Scoped to
`form:has(input[type="password"]) button[type="submit"]`, which resolves to
exactly one control at y=0.893 on the live page. Position is a guess about
layout; the form holding the password is a structural fact. The capture refused
rather than recording a signed-out product, which is §303 working.

## 305. `fillSecret` had no implementation

**Chosen:** implement it, pass `products.capture_credentials` to the runner, and
add `actionCoverage.test.ts` so an unhandled action fails a test instead of
doing nothing.

§299 added `fillSecret` to the flow action union so a credential could never be
written into a flow definition, a log line or a job payload. Both of the
sign-in's credential steps use it. **`executeStep` had no case for it.** The
switch fell through to `return {}`, both fields stayed empty, the form was
submitted blank, and the run failed 30 seconds later on `waitForHidden` — a very
long way from the actual mistake.

The tell was `ms: 0` on both fill steps, which is only visible because §303
started recording per-step timings into `capture_runs`. Two earlier attempts at
this bug went after the submit selector, because the tap position was the
obvious suspect and the fill was invisible.

**TypeScript cannot catch this.** The switch has no throwing `default` and the
function returns after it, so an unhandled action is exhaustive as far as the
compiler is concerned — it simply does nothing and reports success. That is
gotcha 1's shape exactly: two lists in two files with nothing tying them
together. The test reads both and fails on the difference; it was verified by
removing the case and watching it fail before being trusted.

**The value never appears in an error.** A step naming a secret nobody supplied
reports *which key* was missing, because the key is not the secret. And it
throws rather than filling an empty string — a login form submitted blank
reports success at the fill and fails somewhere unrelated, which is how this
took three attempts to find.

**Also corrected here:** two previous decisions blamed the submit selector. The
recorded tap at y=0.9399 was the *post-scroll* position of the correct button —
`fallbackDepth: 0` said the preferred selector resolved, and that was true both
before and after the change. The selector was never the fault. The form-scoped
selector is kept because it is structurally sound rather than positional, but it
fixed nothing on its own.

## 306. A quiz that ends mid-question, and a narrator talking over the countdown

**Chosen:** compositions derive their own length from their props; the read is
assembled from the same slots as the picture and placed line by line.

**"Question 3 of 4" on the final frame.** `Quiz` was registered with
`durationInFrames={quizDurationSeconds(3)}` and a comment saying the worker
overrides it per render. The worker passes `durationInFrames` **only when there
is a voiceover**, so every silent quiz ran for exactly three questions' worth of
frames and a four-question quiz ended in the middle of question three. Remotion's
`calculateMetadata` makes the composition describe its own length, so no caller
has to remember. `Walkthrough` had the same bug in the other direction — a flat
twenty seconds, holding a frozen frame against a twelve-second capture.

**The narration could not simply be the caption.** Every other video sends its
caption to `writeVoScript`. For a quiz that would have the narrator talking about
something other than what is on screen, because the caption is written for a feed
and the video is a quiz — worse than silence.

So the read is assembled from **the same slots the video is built from**. The
words are already written and already gated (§282); turning them into a read is
mechanical, which is where this system does the work itself rather than asking a
model. It also makes a class of mistake impossible: the voice cannot say 1928
while the screen fills 1728.

**Placed, not read straight through.** The screen holds a three-second countdown
and a continuous read answers during it — which removes the only thing the viewer
was doing. The pause *is* the format, so a continuous read is not a lesser
version of this, it is the format broken. Each line is synthesised on its own and
placed with `adelay`, the same way §242 places sound effects. The character count
is unchanged, so this costs what one call would have: more requests, not more
money.

**Overruns are reported, never shifted.** A line that runs into the next one is a
script that needs a shorter sentence. Moving it later would put the words out of
step with the picture they were written for, which is the problem this exists to
solve.

**The fact and the citation are different fields.** §304 put the answer's "one
clause of why it is interesting" into `source`, so a genuinely good line rendered
as "Source: Beccari separated it from wheat flour" — not a citation, and reads as
a mistake. `aside` now lands a beat after the answer, on screen and in the read:
the answer is the payoff and the aside is the reason anyone repeats it, which is
what gets a quiz shared.

## 307. `fillSecret` fixed the sign-in, and the capture is real

**Confirmed in production, not merely deployed.** `sign_in` — all 6 steps in
3.1s, the credential fills taking 13ms and 11ms where they had recorded `ms: 0`
since §299. `adapt_and_reveal` — all 13 steps in 11.2s, **signed in**, with five
tap positions recorded. That is the first capture of a real adaptation on a real
account rather than the demo card.

Still open: `cook_mode_timer`'s "Start Cooking" control no longer resolves. §163's
per-flow gate means that no longer blocks recording the root, which is the
behaviour it was written for and this is the first time it has mattered.

## 308. The other four short-video formats had no composition

**Chosen:** one `Narrative` composition with beat *roles*, and a mapping per
format — not four bespoke compositions.

`quiz` got one in §289. `history`, `tips`, `myth_fact` and `origin` all declare
`short_video` and had none, so they rendered as cards. That is what "the videos
look like slideshows" meant, and it was true.

Four compositions would be four places for the same timing bug and would do
nothing for the fifth format somebody adds. A narrative format is a **sequence
of beats**, and the formats differ in what their beats *mean* rather than in how
a beat is drawn: a history is hook → setup → turn → why; an origin is
hook → before → change → now. Both are "say a thing, hold it, say the next", and
in each the turn has to land hardest. So the composition takes roles and the
format decides which slot becomes which role — `slidesForFormat`'s pattern.

**Variety is structural.** Each beat picks a treatment by fit then recency, so a
five-beat piece cycles through five compositions rather than showing the same
card five times with different words in it. `FITS` is a fit rule and not a
preference: a close set at hook weight reads as the piece starting again.

**Beat length is derived from the read.** A fixed beat makes a four-word hook
drag and cuts a twenty-word setup off mid-sentence — and the narration is placed
on this same clock (§306), so a wrong estimate here puts the voice out of step
with the picture rather than merely producing an odd rhythm.

**The label is a safety property, not decoration.** `myth_fact` sets "Myth"
above the claim on the beat that states it. A myth stated without being labelled
as one is a myth post spreading the myth.

**Corrected here:** §302's `legibleAccent` lifted a failing accent toward white
*unconditionally*. That is right over a dark scrim and exactly backwards on a
light ground — RecipeFix's rust on cream resolved to near-white, so the eyebrow
and the rail's rule rendered invisible on the brand ground. It shipped because
it was only ever looked at over a photograph. It now moves toward `fg`, which
`quizPalette` has already measured as legible against that ground, and the test
asserts it on both kinds of brand **and** both grounds — the version that only
checked the scrim is what let this through.

## 309. The recorded pass was always a cache hit

**Chosen:** `FlowStep.captureValue` — a different input for the pass that is
kept.

A capture runs the flow twice: verify, then record. Both used the same recipe
URL, and RecipeFix caches an adaptation. So the recorded pass was always reading
back what the verify pass had just produced, in a shape the flow's selectors were
not written against — `adapt_and_reveal` verified in 8.6s and the recording
failed on `wait for the adaptation` **thirty seconds later, on identical steps**.

That signature is worth naming: *verify passes and record fails on the same
selector* means the two passes are not seeing the same thing, and the difference
is almost always state the first pass created.

Different URLs make the recorded pass a cold adaptation, which is what the
selectors were written against and also the more honest footage — the product
doing the work, not reading back something it did thirty seconds ago. Both URLs
were checked for a 200 before being written down.

**`captureValue` may never appear on a `fillSecret` step**, and there is a test
for it: it is a plain string in a flow definition, which is exactly what §299
built `fillSecret` to prevent a credential from being.

## 311. The music library was six test tones

Every bed carried `[TEST] … synthesised test fixture, not licensed music`. §221's
selector, the ducking and the mix all worked — against fixtures. So "music is
wired" was true of the code and false of the account: any video that shipped
with a bed would have shipped with a test tone.

**Openverse, CC0 only.** No API key, a real commercial-use filter, and it indexes
Freesound and Jamendo rather than hosting, so the licence on a result is the one
the uploader granted. CC-BY is free and legal and requires attribution *on every
use* — which for social video means a credit line in a caption written by a
copywriter that does not know it is there, on a platform that truncates
captions. A licence obligation that depends on a caption surviving will be
breached. CC0 is public domain: nothing to carry, nothing to truncate.

Seven real beds imported, one per mood. The manifest goes through the existing
`import-music.ts`, so the duration probe, the loudness measurement and the
licence validation are unchanged.

**Found by importing for the first time:** `moodFor` returns `driving` for a
kinetic piece and `confident` for an editorial cut, and `IMPORTABLE_MOODS`
excluded both — so no bed of either mood could exist, and every such piece
scored a mood mismatch against the whole library. Two settings on the music
director that nothing could satisfy. `moodCoverage.test.ts` now asserts both
directions: every mood the director can want is importable, and nothing
importable is unreachable.

**Queries were tuned against the live index**, not written from intuition:
"warm acoustic instrumental loop" returned nothing over 30 seconds and
"acoustic guitar instrumental" returns a usable set. A search term nobody has
run is a guess, and a mood that silently finds nothing gets filled by the
selector with a bed that does not suit the piece.

## 312. The narrator was still talking over the next card

§306 placed each line at the second its visual appears. Rendering it with real
synthesis and measuring the clips showed the placement was right and the
**sizing** was wrong: question one's aside was still being spoken 1.9 seconds
into question two.

**A beat must be as long as what is said over it.** `QUIZ_REVEAL_SECONDS` was a
flat 2.6s, correct when a reveal was one word and wrong once §306 added the fact
that makes an answer worth repeating. Each reveal is now sized from its own
content, the title card from its own line, and the composition from the sum —
not a count times an average, which ends mid-sentence on the long ones.

**The floor is the part that mattered.** Words-per-second said "1728" takes
0.4s; ElevenLabs says "seventeen twenty-eight" in **1.49s**. Any short line — a
year, a name, "True" — is slower per word than a sentence. `spokenSeconds` is
one model with a measured floor, shared by everything that sizes a beat, so the
picture and the read cannot disagree about how long a sentence is.

Measured against real synthesis rather than assumed, which is the only way this
was ever going to be found: it is inaudible in a waveform and invisible in a
frame.

## 313. The picture had nothing to do with the video

The hero photograph was generated from the **artifact's** headline, before the
format had written a word. So a quiz about the history of gluten was illustrated
with whatever recipe was adapted that morning. A picture unrelated to its video
is worse than none: it reads as stock, and stock is what makes an account look
automated.

`subjectFromFormat` takes the piece's own opening slot — a quiz's `title`, a
history's `hook`, a myth's `myth`. It is a line written *for this piece*, which
is what a picture of it should come from. `transformation` keeps the artifact,
because it genuinely is about the adapted recipe.

**And a bug of my own:** §304 added a `writeToFormat` call in the video path
while §281's was still in the carousel path — two model calls producing two
different drafts for one piece, and on an Instagram account both branches can
run. The draft is written once now, above both, which is also what makes the
picture possible: the content has to exist before anything can be a picture of
it.

## 317. A person was the only thing checking the videos

Every defect found on 2026-08-29 was found by rendering a file and looking at
it, or playing it and hearing nothing. None tripped a gate, and none could
have: `runVisualQC` asks about **frames** — aspect ratio, resolution, safe area,
contrast — and all three defects were properties of the **piece**.

`runMediaIntegrity` checks the three, and every case in its test is a real one
with its measured numbers:

- the quiz that ended on "Question 3 of 4" — 23.4s of file for 30.6s of content;
- four rendered files carrying a **-91 dB** audio track;
- the aside still being spoken 1.9s into the next question.

All arithmetic. None needs a model.

**A silent stream is treated as worse than no stream.** Every player shows an
audio track for it and plays nothing, so the failure looks like the viewer's
problem rather than ours — which is exactly how it went unnoticed until an
operator said they could not hear anything.

**The critic gets the questions no arithmetic can answer**: whether the
photograph has anything to do with the words, and whether it is generic enough
to have illustrated any post on the account. §313's bug produced a frame that
was well-composed, legible, correctly sized and about the wrong thing — every
deterministic check passes that frame. Prompt version bumped to v2 rather than
edited, so v1 findings are not compared against a reviewer that was never asked.

**A gate needs a correction policy or it is a dead end.** `policyCoverage`
caught seven new rules with no entries — after I had already committed and
deployed, which was the second time that day I shipped on a red suite.

## 318. From "I want a walkthrough" to a walkthrough

§298 built the composition — a drawn phone, a real recording inside, rings on
the taps. Nothing could ask for one. There was no format, so no operator button,
no planner entry, and no path from wanting one to having one.

`walkthrough` is a format with `needsCapture`, which is a different thing from
`needsArtifact`: an artifact is a *result* the product produced and can be
written from; a capture is **a recording of somebody using the software**, and
no amount of writing substitutes for it. Choosing it on the Make page reveals a
flow picker — buttons, so an operator cannot ask for a flow that does not exist
— and queues the capture ahead of the generate.

**The flow is required, never defaulted.** "Record something" is not a request
anybody can fill, and a default would quietly make a video of the wrong screen.

**No footage means no piece.** A walkthrough rendered with an empty screen is a
drawn phone showing nothing, which reads as the product failing to load — worse
than refusing.

**The coverage test was wrong in a way that hid two gaps.** It required a
*slide* builder for every format, which passed while five formats declared
`short_video` with no video builder at all — they happened to have slide
builders. Now it checks each format against the channels it actually claims,
and that immediately found two more unkept claims: `recipe` and `comparison`
both declared `long_video` with nothing able to render one. Both channels were
removed rather than filled with the short-form composition, which would produce
a twenty-second video for a slot asking for eight minutes.

## 319. The one composition built around a video could not load one

`walkthrough.tsx` passed `screenSrc` straight to `OffthreadVideo`. Every other
composition here wraps a bundle path in `staticFile()`, and a bundle-relative
path — which is exactly what `stageFootage` produces and what the render
handler stores — resolves against the bundle root rather than `public/` and
404s. §298 built the composition, §303 built the callouts, and the file could
never have been read.

**A ring holds for 0.8s, not for the length of its sentence.** A tap position is
measured in the viewport *at the instant of the tap* and is true only then: the
page scrolls, a result renders, the layout moves. Holding it for the label's
2.6s left the first real walkthrough's ring sitting over an ingredient row that
had never been pressed. That is not cosmetic — a ring is a claim that *this* was
pressed, and a claim that drifts off its subject is false. §296's rule about
pointing only at what the recording contains, applied in time as well as space.

**Two callouts closer than 1.6s: drop the second, never shift it.** The capture
recorded a tab switch and a diet choice 76ms apart, so two rings drew at once in
different places, which points at neither. Shifting one later is the obvious fix
and the wrong one: its position was measured at its own instant, so a moved ring
points at coordinates that were true a second ago. A dropped callout costs a
sentence; a shifted one tells a lie.

**Confirmed against the real product.** The walkthrough now shows a signed-in
capture adapting a live recipe, ending on *4-Ingredient Gluten-Free High-Protein
Artisan Bread* with its `SWAPPED` and `SCALED` badges. Nothing on that screen is
drawn.

## 322. The brain never saw the pricing page

Kinolog was attached as the second product — the first real test of whether any
of this is product-agnostic — and the agents did well: 35 facts, including
features nobody mentioned to them (a Movie night mode, a no-account taste trial,
one-time email sign-in), and `mission` claims correctly marked **unverifiable**,
because a company saying "we do not sell your data" on its own site is not
evidence that it does not.

And **no pricing facts at all**, from a site with a `/pricing` page carrying
6,027 characters of plans, prices and limits.

`MAX_EVIDENCE_PER_AGENT` is 6, eight pages were collected, and the slice was
over `collected_at desc` — so two pages were dropped for a reason that has
nothing to do with what is in them. One of the six survivors was a
326-character login form. Another was the landing page counted **twice**, as
`https://kinolog.app` and `https://kinolog.app/`, because nothing normalised the
URL. A duplicate does not merely waste a slot; it displaces a page that had
something new in it.

**Ranked, not recent.** A page's worth to a product-understanding agent is
knowable without reading it. Pricing ranks first because it is the one thing a
marketing system must never guess — a wrong price is a wrong claim on a public
post. Login forms and legal text are excluded outright rather than ranked low:
they are structurally incapable of contributing a product fact, and a "fact"
drawn from a privacy policy is a compliance claim no post should make.

**Every choice is logged with its reason**, so "why did it not know the price"
has an answer rather than a shrug.

Found only by attaching a second product. Against RecipeFix, six pages was
enough and nothing was ever dropped — the defect needed a site with more
surface than the cap.

## 323. A product's palette is in its own stylesheet

Kinolog's `brand_tokens` was `{}`, so `resolveBrand` fell back to
`DEFAULT_BRAND` — RecipeFix's cream, rust and serif. Every Kinolog video would
have come out in another product's colours. The system would have *worked* and
produced the wrong account, which is the failure mode the product-agnostic claim
exists to rule out.

A palette is not something to invent or ask for. Kinolog declares
`--color-bg: #141210`, `--color-ink: #ede8e0`, an amber `#e3b341` and a
Bricolage Grotesque display face. That is the brand, stated by the brand, in
machine-readable form.

**Code, not an agent.** The `visual-brand` agent reads described screenshots and
is right for "what does this design feel like". This is a different question
with an exact answer, and asking a model to read hex codes out of a stylesheet
is asking it to do arithmetic — it will usually be right, and "usually" is not a
property you want in a colour that appears on every post.

**Two fixes found by running it on both products.** A site that names its brand
colour by hue rather than by role — `--color-amber`, which is completely normal
— produced no primary at all, so the most-used non-neutral colour is the
fallback, reported with its count. Then that picked Kinolog's *dim* amber,
because the real one is written `#e3b34166` in every gradient and a six-digit
match skipped it: a colour used with transparency is still that colour. And on
RecipeFix it picked `#111827`, Tailwind's gray-900, which is 56% saturated
because its channels are 17/24/39 — three near-blacks still differ enough in
ratio to look colourful to a saturation test. A brand colour has to be bright
enough to be a colour rather than a shade.

Same extractor, opposite brands: RecipeFix `#c17652` on cream, Kinolog
`#e3b341` on `#141210`.

## 324. A ring the size of the thing it points at

The callout ring was a fixed 132px circle. That is right for nothing: it
swallows a diet chip and disappears inside a full-width button, and neither
reads as pointing at anything.

The element Playwright clicked knows its own size, and §303 was already
measuring the box — and throwing away everything but the centre. The whole box
travels now, as fractions of the viewport, and the ring is that box plus a
margin. A rounded rectangle rather than a circle, because interfaces are made of
rectangles: a circle around a wide button either misses its ends or covers
everything above and below it.

Deterministic, measured at the moment of the tap, and product-agnostic by
construction — nothing here knows what the control is, only how big it was.

## 325. The Brain, as something a person can read

`product_facts` is a fact table and a fact table is not readable. An operator
asking "did they actually understand my product" should not have to write SQL,
and that answer is the main evidence for whether any of this is
product-agnostic.

`scripts/brain-report.ts` writes it out. It reports **what was not learned as
prominently as what was** — an empty category is the interesting part, and a
report of only findings makes a brain with a hole in it look complete. It also
lists the claims marked `unverifiable`, so the discipline is visible rather than
buried in a status column.

`docs/brain-kinolog.md` is the first one.

## 326. A screen recording has no cursor

Playwright clicks and the UI responds, so a viewer sees a result with no cause.
The difference between "the screen changed" and "someone pressed that" is the
difference between a slideshow and a demonstration, and every app demo worth
watching shows the touch.

Drawn from the element's own centre, measured at the instant of the tap (§324),
so it lands exactly where the press happened — and a beat *before* the ring: a
ring with no touch says "look here", a touch then a ring says "this was pressed,
and here is why". Nothing in it knows what was pressed, which is what makes it
work for any product attached.

## 327. Ask the product for something it can do

The walkthrough was given a second constraint — High-Protein alongside
Gluten-Free — and the capture waited the full 90 seconds and failed.

Measured directly through RecipeFix's own API rather than guessed: the
adaptation **ran in 22.8 seconds** and returned
`_dietTargets: { state: 'FAIL' }`, because a loaf of bread reaches 4g of protein
per slice against a 20g target and the product correctly refused to pretend
otherwise. The UI then renders the shortfall rather than the swap badges the
flow waits for.

**The product was right and the demonstration was wrong.** An *avoidance*
constraint — "no dairy" — can always be satisfied by substitution. A *target* —
"20g of protein" — may honestly be missed. A demonstration must ask for
something the product can do, and this distinction holds for any product, not
just this one.

Changed to Dairy-Free, verified through the API first: `dietCompliance: PASS`,
17.1 seconds. That verification also caught that the banana-bread URL introduced
minutes earlier returns an **Edge Function error** — it would have broken the
verify pass on the next run.

**§309's separate capture URL is gone.** It was added on a theory about caching
that never survived contact: every recorded failure since has had a different,
measured cause. A cache hit is a good outcome for a demonstration — the result
appears quickly rather than after a ninety-second wait. `captureValue` stays
because it is implemented and tested, and is named in the code as having no
caller, rather than being left to be rediscovered as one of these.

## 328. The Brain understood the pages and not the product

Reviewing Kinolog's Brain honestly, with the operator: the mission facts were
all about *pricing* — "logging a movie life should not sit behind a paywall" —
which is a pricing policy wearing a mission costume. The real mission is on
every page: help someone see their own taste and get recommendations they can
trust. `users` was one flat list. `competitors` and `personas` were empty on a
site with a post titled "Letterboxd alternatives".

**Two categories were structurally unreachable.** `competitors` and
`monetization` existed only in the store-listing agent's remit, which runs on an
App Store page. Kinolog is web-only, so it could never hold a fact in either —
while its own site carried a full pricing page and a competitor comparison.
Every web-only product had two permanent holes.

**The guidance was one sentence.** It now says what a mission is and is not,
asks for `primary_audience`, `secondary_audience` and `tertiary_audience` by
name, defines a competitor to include one named in passing (an import-from-X
feature makes X the incumbent), and asks for limits as facts — "500 films",
"10 asks a month" — because a limit matters more than a price. And it requires
the product's own vocabulary: a fact rephrased from "asks" to "queries" throws
away the thing that makes writing sound like the product.

**Inference, marked as inference.** "Nothing learned about" was the honest
report of a rule that is right for a claim and too strict for an understanding.
`inferProductFacts` reasons over *established facts* rather than raw pages — so
every inference has something checkable underneath it — and stores as
`inferred`, which `EVIDENTIAL_STATUSES` excludes. An inference may shape how a
piece is written and may never be asserted. The instruction was exact: think
harder, and do not put words in the product's mouth.

**Paraphrases are one fact.** `export` was recorded three times in three
wordings because comparison was exact-match, so a rewording read as a competing
value and both were written for a contradiction pass that correctly saw no
contradiction. It made 23 identity facts out of about twelve, and fed a writer
the same point repeatedly.

Its own test caught the danger: overlap alone merges *"Plus costs $2.99"* with
*"Plus costs $4.99"*, hiding a real contradiction and picking a price
arbitrarily. **Numbers are checked first** — a rewording changes the words and
never the figures.

## 329. Automation nobody is watching has to explain itself

Three capture failures on one evening, three unrelated causes, one identical
message: `"wait for the adaptation" failed. Selector button:has-text("SWAPPED")
did not resolve.` A person told them apart by reading step timings out of the
database and calling the product's API by hand.

  1. `fillSecret` had no implementation, so the form was submitted empty.
  2. The chosen recipe exceeded the 90-second budget.
  3. A High-Protein constraint made the product return a correct refusal.

`diagnoseCapture` separates them from structure alone, and nothing in it knows
what a recipe is: did earlier steps run, did they take a plausible time, did the
failure happen while *waiting* or while *acting*. A `fill` reporting **0ms** is
not a fast step, it is a step that never ran — the signature of the missing
implementation. A long wait after successful steps means the interface is intact
and the inputs were accepted, so the *request* was probably unanswerable, and a
different input is the first thing to try.

**`capture_audit` records the diagnosis**, the finding in a sentence, what was
tried next, and whether it worked. `capture_runs` says what happened; this says
what was made of it. And the finding, not the symptom, is what now reaches the
UI.

**The retry is declared by the flow.** `FlowStep.alternatives` lists other
values to try, so RecipeFix supplies recipe URLs and a film product would supply
titles. The runner knows only that a step has alternatives and that a diagnosis
asked for a different one.

## 330. RecipeFix and Kinolog should not share a pen

§284 gave Halyard hand-drawn marks — circles, arrows, underlines, with a seeded
wobble so they read as a person with a pen. Two things were missing.

**They pointed at nothing in particular.** An `Annotation` takes a box and draws
inside it. Nothing computed where an arrow should start, which way it should
approach, or where its head should land, so every mark had to be placed by hand
— which cannot happen for content nobody is authoring by hand. `arrowTo` lands
the head on the target's *edge*: inside it covers the thing being indicated,
short of it points at nothing. The approach is chosen by where there is room,
because an arrow crossing the frame to reach a control it could have approached
from the near side passes over content on the way.

**They were the same marks for every product.** A wobbling circle suits a warm
editorial recipe brand and looks like graffiti on a dark, precisely-set film
product. A pack is derived from the brand §323 reads out of the product's own
stylesheet: a serif on a light ground is an editorial register and gets a drawn
mark; a grotesque on near-black is a precise register and gets a geometric one.
A third product attached tomorrow gets a coherent pack without anybody choosing
it.

A pack is a **restriction**, not a menu. An account that circles some things,
boxes others and underlines the rest looks like three people made it.

## 331. Nothing decided where to point

Every creative decision here has a director — treatment, typography, opening,
motion, voice, audio, media source. Annotation had a renderer (§284), a style
(§330) and geometry (§330), and **no decision**.

**A mark is earned when the voice refers to something the frame can locate.**
Both halves, and each rules out a real failure: voice without a location is an
arrow in the corner that reads as decoration; a location without voice makes a
viewer hunt for a significance that is not there.

Mostly deterministic, because the connection is already recorded: a flow step
carries both its narration and the box of the element it tapped (§324), so the
line *is* about that element by construction. The kind follows from the region's
shape — a full-width row is underlined, a pill-shaped chip is boxed, a compact
icon is ringed — within the product's vocabulary. Perception is needed only for
a line written separately from the capture, and that is left to a caller that
can see the frame.

**It replaced a quota with a decision.** `calloutsFromSteps` kept the first four
callouts whether or not anybody was talking about them. Marks are now capped as
a *proportion* of runtime, because marking a third of a video is not three times
as emphatic as marking a tenth — it is a video with no emphasis and a lot of ink
on it.

The Auditor caught it as an orphan while it was declared and unwired, which is
exactly what that check exists for.

## 333. Gotcha 1, in a place the gotcha does not name

`FactStatus` in TypeScript and `product_facts_status_check` in Postgres are the
same list written twice. Adding `inferred` to the union typechecked cleanly,
passed 2,483 tests, deployed, and died on the first insert.

That is the exact sequence `CLAUDE.md` describes for `JOB_KINDS` and
`jobs_kind_check` — and the standing lesson was learned so specifically about
job kinds that the same shape elsewhere went unrecognised. Migrations 0024, 0028
and 0031 exist because of the job-kinds version; this is 0065.

**Every enum shared between the two languages has this problem.** The list in
the gotcha should be read as a class, not an instance.

## 334. The Brain knew the price and was cut off before it could say so

Kinolog's rebuilt Brain came back with identity, mission and users — eleven
facts, all good — and **nothing about pricing**, from a run with the pricing
page in front of it.

`MAX_FACTS_PER_CALL` was a flat 12. That was right when an agent covered a few
categories and became a truncation the moment §328 widened the discovery agent's
remit to eleven: the rewritten guidance asked for mission, three audience tiers,
competitors, monetization limits and differentiators, the model answered in a
sensible order, and the first twelve were kept.

Not a model failure and not an evidence failure. A slice.

The budget is per **category** now, which keeps the original intent — one long
page must not flood a category with twenty variations of one idea — without
letting a broad agent be truncated before it reaches its later categories.

Worth naming as a pattern: **widening what an agent is asked for silently
narrows what it can answer**, unless the budget is expressed in the same terms
as the request. The cap was per call and the request was per category.

## 335–338. The screenplay layer

Seventeen content agents, each answering a narrow question in isolation, and
nothing holding the piece in mind at once. The output was *correct* and not
*composed* — a quiz reveal and a quiz question got the same motion because the
motion director was never told which was which.

`HALYARD_CREATIVE_GAP_AUDIT.md` §7 named this before it was built. The operator
rediscovered it from the output alone, which is a good sign the gap is real
rather than architectural neatness.

A `Scene` carries what is said, what is read, what is behind it, what moves,
what is marked and what the score does — together. `spoken` and `onScreen` are
separate fields on purpose: a viewer reads four words and hears fourteen, and
the same sentence in both is a caption read aloud, which is the clearest sign a
machine made the video.

**It inverts the pipeline.** Directors stop deciding independently and start
executing a direction. A committee of specialists with no director produces
competent, uncomposed work.

**The model directs; the code decides whether the direction is producible.**
Every refusal in `checkScreenplay` is feasibility — no lead scene, a line that
will not fit, footage that was never captured, a mark on a region the frame
cannot locate. None of them is about taste.

**Repair before refusal.** The first real screenplay was refused on all six
scenes because every line needed more seconds than its scene held. The writing
was good and the arithmetic was wrong, so `fitScreenplay` lengthens the scene
and never shortens the line: a scene length is a guess, a sentence is a
decision.

Proven on a product it had never seen — Kinolog, 34.6s, producible, in Kinolog's
own vocabulary and its own visual register.

## 337. One product rendered in another's typeface, silently

`products.brand_tokens` is untyped JSON. RecipeFix's row was hand-written with
`heading_font`; §323's extractor writes `headingFont`, which is the TypeScript
field name and the obvious thing to write. `resolveBrand` read only the first.

So Kinolog's Bricolage Grotesque became RecipeFix's Instrument Serif, with no
error anywhere — a product-agnostic pipeline quietly rendering one product in
another's typeface.

Found because a motif pack **explains itself**: it printed *"a near-black ground
with Instrument Serif"*, and Kinolog does not own that face. A decision that
states its reason is a decision that can be caught being wrong, which is most of
the argument for making every director explain itself.

## 339–343. The screenplay stages; it does not write

Reviewing the first two screenplays with the operator found the architectural
error in what §335 built.

**The screenwriter invented quiz questions.** Run standalone with no slots, it
wrote *"Was it the story, the mood, the people, or the night?"* — which is not a
question anybody can be right or wrong about — and revealed no answers at all.
It had bypassed `planQuestion`, `checkQuestion` and the citation gate in one
move: a second copywriter with none of the first one's gates.

A screenplay is what a video is **based on**, not a parallel draft of it. Given
written content it now *stages*: what is spoken, what is read, where the
emphasis falls, what the score does. `content_dropped` fails a screenplay that
leaves written content off the screen, and the brief changes entirely between
drafting and staging.

**Format-wide rules were applied to slots they did not fit.** `factuality:
'sourced'` demanded a citation for a quiz's *title* — a dare that asserts
nothing — and `structure.question_density`, a caption rule about engagement
bait, fired on every question in a format made of questions. Both are per-slot
now (`asserts`, `isQuestion`). The cost was not a false positive: the writer
burned its retries citing a framing line while the actual questions went
unfixed.

**Per-format checks existed and nothing called them.** §300 built
`checkQuestion` and it was unreachable, so the one rule that stops a quiz
revealing an answer nobody could have chosen was written, tested and never run.
`checkFormatSpecific` closes it, registered per format so a new format adds a
function rather than an `if`.

**Mechanical repair before judgement.** A Kinolog quiz exhausted all three
attempts on curly quotes and 1-based slot indices — reported, fed back, and
reproduced, because a model asked to avoid a character it does not distinguish
keeps producing it. §287's line applies: punctuation and indexing are
transcription, what a question asks is judgement. `repairDraft` fixes the first
and leaves the second to the model.

**`footage` was not checked against having footage.** Only `product_capture`
was, and the first RecipeFix screenplay called for *"hands kneading wheat
dough"* with none available. It would have rendered a blank frame where a scene
expected film.

**What is still refusing, and correctly.** The Kinolog quiz now fails on
citations that return 404 — invented sources, caught by fetching them. That is
the gate working. It also names the real gap: **the writer is asked to cite and
has no research step**, so it invents URLs because nothing gave it real ones.

## 344–348. Research first, and stop judging fragments as posts

The Kinolog quiz could not be produced at all. Three attempts, then abandoned,
every time on citations that returned 404.

**§344. The researcher.** Nothing ever gave the writer a source, so it invented
URLs — reliably, because producing a plausible link is easier than admitting it
has none. No amount of retrying fixes an agent asked to remember something it
was never told.

The order was inverted: write → cite → verify → refuse becomes find → verify →
**then** write from what survived. A writer handed verified facts cannot cite a
sixth that does not exist. The downstream gate stays, because a writer can still
attach a real source to the wrong claim.

Verification separates two failures that mean different things: a page that does
not resolve is an **invented** source; a page that resolves without supporting
the claim is a **misattributed** one. On the real run it rejected both — a 404
on metacritic, and a Wikipedia page carrying 40% of the claim's terms.

It also screens before fetching: a search results page is a model saying "look
it up" and returns 200, a home page cannot support a specific claim, and
`example.com` is what a model reaches for when it has nothing.

**§348. A slot is a fragment, not a post.** Three separate rules refused the
quiz on three separate attempts — `structure.opening_line` on an *answer*,
`structure.question_density` on a format made of questions,
`format.uncited_claim` on a *title* that asserts nothing. Each is correct about
a caption and none applies to the thing it was judging, and each consumed an
attempt the piece needed for its content.

`slopFilter` was written for a whole post. Its **language** rules apply
everywhere — an em dash is an em dash — and its **post-shape** rules do not
apply to a fragment.

**§347. Cut, do not squeeze.** A screenplay 1.5s over the channel ceiling is a
refusal under §335 and a bad place to stop: the fix an editor makes is to drop
the least important scene. Asides first, then supports, never a lead — a piece
cut down to its leads has been edited; one that lost its lead is a different
piece.

**§345. Not one pipeline.** An X post with a caption, one with an image and one
with a video are three productions sharing a destination. `planProduction`
declares which stages run and **why each one does not**, because "it did not
happen" and "it was not needed" look identical in a log. `canStart` refuses a
stage whose input has not run — which is precisely how a voiceover came to be
written from a caption.

**Result.** The same quiz that could not be produced now fills 12 slots in **one
attempt** and yields a producible 41.1s screenplay, with questions like *"Which
contest offered $1M to improve Netflix recommendations by 10%?"* — a real
question, a real answer, a verified source.

## 349–350. Post type is the unit of production

`channels.ts` carried a hand-written `platforms` list per channel and it had
**already drifted from the adapters**: `carousel.platforms` was
`['instagram']` while the Threads adapter had declared carousel support all
along, and the TikTok adapter said `video` only although TikTok has carried
photo carousels for years. Two hand-maintained lists, already disagreeing —
gotcha 1 at architecture scale.

`canCarry` derives it from each adapter's own `PlatformConstraints`, checking
only things that are **real impossibilities**: a platform taking single media
cannot carry a sequence; `linkStrategy: 'bio_only'` means a link post's whole
purpose is unreachable there; X's 140-second cap makes a long video impossible.

**TikTok carousels were verified, not assumed** — TikTok's own Content Posting
API reference documents `/v2/post/publish/content/init/`, `media_type: "PHOTO"`,
*"an array containing up to 35 photo content URLs"*. Every carousel Halyard
could have made for TikTok was silently unavailable.

**Ten post types**, split on one rule: different **stages**, **constraints** or
**destinations** — not merely looking different. `caption_only` and
`caption_link` are separate because on X a link multiplies the cost from ~$0.015
to ~$0.20, is demoted by the algorithm, and goes in the first reply rather than
the post.

**`resolvePostType` asks once what is being made.** Nothing did before: media
was decided by scattered conditions, each a local answer to a question nobody
asked globally, which is why no stage could know what it was part of. The
voiceover stage could not skip itself for a text post because nothing told it
there was no video — it ran whenever its own conditions happened to pass, which
is how a voiceover came to be written from a caption.

**A piece that cannot be published is refused before the row is written.** Not a
`failed` row: a piece that should never have been started is not a piece that
broke, and substituting a different kind is how a quiz quietly becomes a
transformation post.

## 355. The generation wizard, built on derivation

`docs/UI_GENERATION_SPEC.md` was written first, deliberately: building the UI is
what forces the option space to be complete, and an operator's flow that cannot
be described cannot be built. The reordering was the operator's call and it is
right — testing through scripts tests what I remember to test.

**Every narrowing is derived.** Which post types a set of platforms can carry
comes from `canCarry` reading each adapter's own constraints; which formats a
post type can hold comes from the format's declared channels. Nothing in the
wizard is a list beside the thing it describes, because §349 found exactly that
already disagreeing.

**Every, not any.** A post type is offered only when *all* chosen platforms can
carry it. A piece made for three platforms and publishable to two fails at the
last step, which is the most expensive place to find out.

**Nothing is hidden; things are disabled with a reason.** An option that
disappears makes an operator wonder whether the tool is broken. One greyed out
saying "TikTok carries no caption-only post" tells them what to change.

**A question with one answer is not a question.** "One piece or several" only
appears when more than one platform is chosen. Clicking the only button is a
step that wastes attention.

**One job per platform.** `generate.ts` produces a piece for one account per run
— its own comment says "one call per platform, never one call producing all
platforms" — so a multi-platform request is several jobs. `together` is recorded
rather than acted on: it changes what §352's finish does at publish, and making
it literally share a render belongs in the handler.

## 356. Watching a run

Pressing Generate showed a queue and nothing else, so the several minutes a
piece takes were silent. The messages that explain a run were already written —
"post format chosen", "research", "annotations planned", each carrying the
decision and its reason — and went to the container's stdout, where no operator
can read them.

`job_events` is the feed. Deliberately narrow: a job id, a message, a detail
blob, a time. No levels and no categories, because the messages are already
written and already good, and a taxonomy over them would be a second thing to
keep in step.

**`agent_runs` is not this.** It records a row *after* an agent finishes, with
its cost and duration — an audit trail. The wizard needs to know what is
happening *now*.

**Written without awaiting, failures swallowed.** A log line is bookkeeping: a
job must never fail because its progress could not be recorded, and a slow
insert must never pace the work.

**Polling, not a websocket, and that is the right call for now.** The part that
did not exist is the feed; the transport is an implementation detail and a
websocket replaces the route without the page changing. Two seconds, because
the poller itself ticks at two seconds and asking faster than the work moves is
just load.

The run view surfaces the **decision** from each message — every director
returns a `reason` or a `because`, which is the standing rule here — rather than
making an operator read JSON.

Caught by a guard on the way: `designTokens.test.ts` refused `bg-warn-bg`, a
class I invented that has no token behind it.

## 357. A retry storm, from the retry I added

§329 gave a failed capture an automatic retry with a different input. It
enqueued that retry **from inside a handler the poller was itself about to
retry**, so every failure produced two chains: the poller retrying *this* job,
and a new job carrying the next input. Each of those failed and did the same.

34 diagnoses, 28 enqueued retries and 23 dead jobs in two hours — and the
worker was busy enough that a queued `generate` never started, which is how it
was noticed.

That is the classic shape of a retry storm: **two layers retrying one failure
without knowing about each other.** The diagnosis was right every time and the
recovery was right; the *level* it acted at was wrong.

`maxAttempts` for a capture is 2, so acting only on the final attempt makes the
input retry **replace** the exhausted retries rather than multiply them. A
dedupe key is the second guard, for jobs that reach the conclusion at once.

**Found by its own audit trail.** `capture_audit` was built in §329 for exactly
this — *"if the RecipeFix failure ran for real automation, we could've been
blind to why"* — and the first thing it explained was the bug in the feature it
shipped with. The finding was in one query.

`captureRetry.test.ts` asserts the chain **terminates**, which is the property a
storm violates and the one a memory of this incident would not enforce.

## 64 · The wizard is tested by driving it, not by calling its action

**Chosen.** A browser script (`scripts/browser/make-wizard.mjs`) clicks through
the Make wizard and presses Generate. Nothing is written to the database except
what the UI writes.

**Why.** Every option in §358 was declared correctly, typechecked, unit-tested,
and rendered wrong: the template diagrams only appeared for a *selected* choice,
and the selected choice on arrival is `auto`, which has no diagram — so the
default state of the screen showed none of the five treatments it exists to let
an operator compare. A server-action test would have passed. The suite did pass:
2,618 green.

This is the same lesson as the video work, one level up. **Rendering and looking
finds what gates cannot.** A gate can assert that an option carries a preview; it
cannot notice that nobody can see it.

**Rejected.** Calling `makePiece(formData)` directly in a test. It proves the
payload shape, which was never the part that was broken.

**Also found by it.** The voice override is labelled `Spoken`, not `Voice over` —
a driver written from the source of `options.ts` rather than from the screen
clicked nothing and reported success, because `if (await button.count())` treats
a missing control as "not applicable". Absence must be an error in a driver, not
a skip.

## 65 · A section holds its own tools

**Chosen.** Seven sidebar entries, and every tool lives inside the section it
belongs to, shown only while you are standing in it. No "More".

**Why.** §172 cut twenty-nine links to seven plus a collapsed More, and stopped
half way — More still held twenty-one links, so the sidebar was a short list
with a long list folded under it. Two things were wrong and neither was the
count. Make, Create and Co-pilot were three destinations for one job, so
choosing between them required knowing how Halyard is built. And a list you open
to find a list is not progressive disclosure.

Each section carries the question it answers, rendered rather than filed here. A
section that cannot be written as one question is two sections, and writing the
line is how that gets noticed.

**Rejected.** Renaming the routes to match. `/studio` is still `/studio`,
labelled *Concepts*: the label is what an operator reads and the URL is what a
bookmark keeps.

## 66 · An empty panel says which kind of empty it is

**Chosen.** Every surface built for an unmeasured subsystem distinguishes
"nothing has happened yet" from "it ran and found nothing", and names what has
to happen first.

**Why.** Gotcha 9 is about metrics; it turns out to be about screens. "0
insights" beside a chart implies Halyard looked and found nothing. It has not
looked, because nothing has published. The learning surface, the sound library
and the concept scorer all hit the same wall within a day of each other.

The sound library is the sharpest case: every bed is a test fixture, the guards
correctly refuse all six for a post, so a real video comes out **silent** — and
that fact appeared nowhere but a worker log. The screen now answers *0 of 6 beds
may be used on a post* before anything else.

## 67 · The account of a piece is collected, never narrated

**Chosen.** `explainPiece` assembles why a piece came out as it did from the
reasons each decision recorded. It cannot produce a sentence nobody logged.

**Why.** The obvious build is a model that reads the finished video and writes a
paragraph — and it would infer the reasons. It sees a photograph of bread and a
stacked-bar layout and writes confidently about why those were chosen, and the
sentence is a guess. Every director already returns a `reason`; the explanation
needed collecting, not writing.

Where the record is silent it says so, because a decision that recorded nothing
is a hole in the pipeline's accounting rather than in the reading of it. Two
were found and closed the day it shipped.

**Rejected.** Treating an operator's wizard override as a rationale. "It is the
rail layout because you asked for the rail layout" explains nothing Halyard did,
and reporting it as one lets a preference launder itself into a reason.

## 68 · The screenplay wins, and the disagreement survives

**Chosen.** `honour()` — a director's own judgement runs, the screenplay's
staging is used, and the difference is recorded.

**Why.** Simply using what the screenplay says discards the director silently,
and the director knows things the screenplay cannot: the ground's measured
luminance, the account's recent treatments, what the last four pieces looked
like. Simply letting the director win makes the screenplay a document about a
video nobody made.

Same bargain the Studio already strikes with a pinned direction. The director
still runs, because the objection is the valuable part — one that would refuse a
slow push on a two-second scene is telling you the screenplay is wrong.

## 69 · An operator's request names the component, not just the words

**Chosen.** Named adjustments carrying a component and an action, alongside free
text.

**Why.** "The picture is wrong" reached the copywriter as `regenNote`, rewrote
the words, and the picture came back identical. A button is not a shorter way of
typing: it carries which part to rebuild, which free text cannot — a model
reading "make it slower" has to infer scene timings versus voice versus cuts,
and will sometimes rewrite something that was fine.

Free text still travels, because only a sentence carries the *reason*, and the
reason is what makes the second attempt different from another roll of the dice.

An operator request is not a defect. Nothing failed; a person wanted it
different. A fabricated defect would enter the history the regression check reads
and be protected forever afterwards.

## 70 · A skipped test is a failure that got away

**Chosen.** `migrationsApply.test.ts` asserts the migration set applies to an
empty database, in its own file, separate from every suite that needs one.

**Why.** 445 tests were dark for a day because a migration could not apply to a
clean database, and every suite that would have caught it guards on
`databaseAvailable()` — which was still true. The failure surfaced as *skipped*.

A suite that cannot build its database skips. A test that asserts the database
can be built fails. `schema.test.ts` would have caught the RLS gap and is itself
one of the suites that goes dark, so it can never be the guard for this.

`migrateInto` now names the failing file and says why it matters: a migration
has to apply to an empty database, because that is the only kind CI has.

## 71 · Sweep for the shape of the bug, not the bug

**Chosen.** Three mechanical sweeps, kept: payload keys with no reader, core
functions with no caller, columns no source mentions.

**Why.** *Declared, typed, tested, never executed* is this codebase's recurring
failure — `requires`, `fillSecret`, `calloutsFromSteps`, `planAnnotations`,
`platformFinish`, the quiz options. Each was found by noticing. Six more were
found in an evening by looking for the shape instead.

`payload` is `jsonb` and neither side has a type the other checks, so there was
never anything for the compiler to catch. That is exactly where a source-reading
test earns its keep.

**Rejected.** Failing on a key *read* but never written. A handler reading
`job.payload.limit` with a default is legitimate; a written key nobody reads is a
promise to the caller that is not kept.

## 72 · The Gallery is a wall, and the route strip reads the piece

**Chosen.** Room 3 renders everything holding as a bank of monitors rather than
a list, and the piece view's "how it got here" strip is derived from the content
item's own record — not from `job_events`.

**Why the wall.** §362 replaced a stack of 25,000px cards with rows, which fixed
the *height*. It did not fix the *comparison*. Triage asks "what is here, and
which of these do I want", and that question needs the batch on one screen. A
row shows you a piece; a wall shows you seventeen. Failures stay on the wall,
unlit and hatched, because filtering them out of the default view is how a
system quietly stops producing and nobody notices for a week.

**Why the strip reads the item.** The build plan said the route map was "already
derivable from `job_events.stage` — no new storage, just a reader". That was
wrong when written. `job_events.job_id` points at a job; nothing on
`content_items` points back, and no job payload carries a content id. The strip
would have been empty for every row that exists.

What the item itself records is real evidence and covers all six stops: sourced
claims mean research ran, a finished render means it was made, a gate result
means it was checked, the status says what the human and the platform did. Six
stops rather than eleven stages because eleven dots is a diagram; the six are
the kinds of work an operator recognises, and `CONDENSE` is asserted total
against `STAGE_ORDER` so a twelfth stage cannot vanish from the strip silently.

**Rejected.** Adding `content_items.job_id` first. It is the right link and the
Floor will want it, but it backfills to nothing — every row today would still
show an empty strip. A card that works for zero rows is not a card.

**Rejected.** Approving from the wall. Approving a description of an asset is
not approval (v1), so the decision belongs on the piece where the render and the
gates are visible. The slate therefore advertises `↵ OPEN` and not `A APPROVE` —
and a test now asserts that a tab only names `J / K` when it is a list.

## 73 · A timeout belongs to the operation, not to each caller

**Chosen.** `hookTimeout` is 120s globally. `schema.test.ts` no longer overrides
it downwards.

**Why.** Twenty-one suites open an isolated pool in `beforeAll`, and
`createIsolatedPool` builds a database and applies every migration into it.
Under a full parallel run that legitimately exceeds a minute — slow work, not
hung work. Twelve suites had already discovered this and each set `}, 120_000)`
by hand. Eight had not and were inheriting 60s, passing only when the scheduler
put them on a quiet machine. `schema.test.ts` had settled on 90s, and that is
the one that tripped: thirteen tests went dark in a single run.

This is §70 again from the other side. The suite reported the *file* as failed,
which is honest, but the thirteen tests inside it simply did not run — and a
number every caller has to remember is a rule that will be wrong at some of the
sites.

**Rejected.** Bumping the one file that failed. It would have left the eight
untimed suites on 60s, which is below the number already proven insufficient.

## 74 · Seven of eleven stages were declared and never opened

**Chosen.** `openStage(ctx, stage)` — `ctx.as` plus one `stage opened` event —
and every stage in `STAGE_AGENTS` now uses it. `stageCoverage.test.ts` asserts
the map is total in both directions.

**Why.** §367 made stage attribution *structural*: wrapping a stage attributes
everything logged inside it, including lines from code three modules down that
has never heard of a stage. That was the right call and it has a gap — a stage
that logs nothing produces no events, so from outside it is indistinguishable
from a stage that never ran.

Only four stages were ever passed to `ctx.as`: `research`, `write`,
`screenplay`, `assets`. The other seven — `brief`, `caption`, `voice`, `music`,
`marks`, `render`, `qc` — were declared in `STAGE_AGENTS`, owned by named
agents, and opened nowhere. Three of the floor's six desks could not have lit up
whatever happened, and no test failed, because nothing was wrong: the work ran,
it just ran anonymously.

**Declared, typed, tested, never executed**, in the module whose entire job is
making a run legible. Found by building the screen that needed it, which is the
same way §303 and §362 were found — by looking at the output.

**Rejected.** Storing `from_stage` to record a handoff, which the build plan
proposed. A sequence already encodes its own transitions: two consecutive events
in different stages *are* the edge, and `readLive` derives the lit wire that
way. A stored copy is a second source of truth that can disagree with the first.

**Rejected.** Passing an agent id at each `ctx.log` call. §367 rejected this for
two hundred sites and the reasoning has not changed.

## 75 · The crew's lines are written, never generated

**Chosen.** A deterministic message → line map, falling back to the event's own
`because`. A model is never asked to phrase a bubble.

**Why.** *Agents perceive, code decides.* A caption on a live feed is neither
perception nor writing that needs a model, and a generated one would cost a call
per event, be irreproducible, and — the real risk — could describe a run in
words the run does not support. "Found six great sources" over a stage that
found two is a fabricated observation: gotcha 9 wearing a friendly face. A test
asserts **no written line contains a number**, so every quantity on the floor
comes from the event that carried it.

The fallback matters as much as the map. A desk with nothing written for it says
the sentence the handler wrote, which is always true if less charming.

**Rejected.** One written line for `stage opened`. It fires for all eleven
stages, so a single line put the same sentence in six mouths — every desk woke
up saying "Right, let me look at this." The stage's own `doing` from
`STAGE_AGENTS` is specific to the desk and true of it, and `openStage` already
carries it.

## 76 · The phone gets a different gesture, not a smaller room

**Chosen.** Below `md` the horseshoe is replaced by a map strip and a swipe
deck; the Brief's room becomes a list of desks with their reasons.

**Why.** A horseshoe of six absolutely-positioned desks is a *room*, and a room
needs room. At 390px the desks overlapped each other and the two on the right
ran off the edge — cut off and blocking, which is exactly the complaint the
prototype review raised.

Every desk is still there, in the same order, with the same state and the same
words. Only the gesture changes, which is the rule the whole console is built
on: the phone is not a subset. The strip is what replaces the room's *shape* —
on a laptop the horseshoe tells you where you are in the run at a glance, and a
single scrolled card cannot.

Two details that follow from having no hover: the skip reason is printed rather
than left in a `title`, and the speech bubble is inline in its card rather than
floating above it, because there is nowhere above a full-width card to float.

**Rejected.** Scaling the room down. The desks are 158px because the longest
team name is 158px; below that the labels clip, which is where this started.

## 77 · Writing the helper is not the same as everything using it

**Chosen.** Every worker test builds its context with `testContext()`. Twenty-one
files converted, and `testContextUse.test.ts` fails if any test casts to
`HandlerContext` again.

**Why.** §367 wrote `testContext.ts` for exactly this reason, and its own
docstring says so: twenty test files each built `{ log } as unknown as
HandlerContext`, that cast is a promise the compiler cannot check, and adding
`as` to the interface typechecked everywhere and failed at runtime.

The helper was written. Two files adopted it. Nineteen kept their own, and the
bill came due the moment `openStage` started calling `ctx.as` — seventeen tests
failed with *"ctx.as is not a function"*, none of them about the thing that had
changed, and none about text-to-speech or rendering either.

So the missing half of §367 was never the helper; it was the assertion that
nothing bypasses it. Decision 71's method again — assert the shape, not the
instance.

**A narrow cast is still fine where it is true.** `footage.test.ts` stubs a pool
with one method, and `as unknown as pg.Pool` on *that object* is honest: a stub
genuinely is not a `Pool`. What is not fine is casting the whole context, which
hides whether it satisfies the interface at all — which is the thing that broke.

**Rejected.** Widening `testContext` to accept `Partial<TestContext>` so files
could keep their own `logs` arrays. It would have made the conversion a
one-liner per file and left every assertion reading a private array instead of
the context's own — two ways to ask the same question, which is how they drift.

## 78 · A gap counted beats a gap enumerated

**Chosen.** The Rundown lists what is scheduled and *counts* what is open,
per day, with the platforms named.

**Why.** Seven platforms with four slots each is twenty-eight openings a day.
Listing them produced a **9,454-pixel page of one repeated sentence** — §362's
lesson exactly, one room over: a screen that shows everything shows nothing.

The count is also the *truer* statement. An open slot next Tuesday is not a
problem; the daily run fills it. What an operator needs is how much of the day
is uncommissioned and on which platforms, and that is a number and a list of
names — not twenty-eight rows saying "Slot open".

**Rejected.** Hiding open slots entirely. The gaps are the reason this screen
exists; a calendar that shows only what exists cannot tell you Friday morning
is empty, and finding that out on Friday morning is finding out too late.

## 79 · Seven rooms, and nothing in the navigation is dead

**Chosen.** All 26 nav routes exist, and `rooms.test.ts` fails if one does not.

**Why.** A nav entry with no page behind it is the most visible bug a console
can have — every operator finds it immediately, by clicking. The test was
previously "at least one route is built", which was right while the studio was
half-built and useless the moment it was not.

**What the rooms turned up on the way**, all fixed at the source:

- `concepts.score` is a Postgres `numeric`, which node-postgres hands back as a
  **string**. `.toFixed` on it throws. Typed as it arrives rather than as it
  reads — `IdeaRow.score` was already `string` for the same reason.
- `REVIEW_GATES.typicalWeeks` holds three different shapes — `'0'`,
  `'2–4 per submission'`, `'Assume rejection for an internal tool'` — so
  appending "weeks" produced *"typically Assume rejection for an internal tool
  weeks"*. The unit goes after the number, where it belongs.
- The Auditor's own state vocabulary is better than the one the crew screen
  invented. `implemented_no_caller` — built, typed, tested, called by nothing —
  is the shape of §303, §362, §374 and §387, and it earns a red lamp rather
  than a grey one.

**Rejected.** Rewriting the compose co-pilot for Floor ▸ Chat. It is already a
self-contained client component with a tool loop; a second streaming chat would
be a second thing to keep correct. The formats are resolved server-side, as
§283 established and `clientBoundary.test.ts` guards.

## 80 · The old console is deleted, and a frozen list proves nothing went with it

**Chosen.** `(dashboard)` is gone. Call Sheet is `/`. Twenty-two drill-downs
*moved* into the rooms they belong to rather than being rewritten.

**Why move rather than rewrite.** These screens work. `accounts/confirm/[id]` is
the only thing standing between an OAuth round trip and a live credential;
`assets/audio` exists because §363 found a sound library with no screen at all.
Rewriting proven logic to change its chrome is how a re-skin loses a feature.
Moving a directory between route groups keeps the body and swaps the shell,
which is the whole reason the groups exist.

**The guarantee.** `navigation.test.ts` held a *frozen* list of every
destination the old sidebar offered, and made §172's reorganisation prove it
dropped nothing. Deleting that test would have thrown away the only check that
this change dropped nothing either — so it became `capability.test.ts`, with the
same frozen list and an explicit map from each old destination to where it lives
now. A map entry is a claim, and the test checks the claim resolves to a real
page. **The only way to lose a capability now is to say so, in that file.**

**What the move exposed.** Five components were left with no caller and three of
them were capabilities, not decoration: the TikTok panel (its API refuses a
direct post without those options), the asset picker, and manual publish. They
are on the Gallery piece now. Had the delete gone first, all three would have
vanished silently — which is the argument for the frozen list.

**Rejected.** Keeping both consoles behind a flag. Two consoles is worse than
either: every fix has to be made twice, and the one nobody is looking at is the
one that rots.

## 81 · Reachable means linked, not listed

**Chosen.** `rooms.test.ts` scans every `href` in the app, not just `ROOMS`.

**Why.** The first version asked whether a route was in the navigation model,
which was right while every screen was a room or a tab. The drill-downs are
neither — they are linked from the page they belong to, which is a real path
down and the one an operator takes. Checking the model alone reported all
sixteen as orphans while their rooms linked to every one.

The check that matters is *does anything link here*, and that is answerable by
reading the source. A page nothing links to is reachable only by somebody who
already knows the URL, which is nobody.

## 82 · Google sign-in changes nothing on the server

**Chosen.** `signInWithOAuth({ provider: 'google' })` on the client, and no new
route.

**Why.** Google returns to *Supabase's* callback; Supabase then redirects to
`/api/auth/callback` with `?code=` — the same PKCE exchange the magic link has
used since Milestone 48. The allow-list is untouched and still the real gate: a
Google account that signs in successfully is signed straight back out unless it
is in `admin_users`. **Signing in with Google proves an address; it does not
make anybody an operator.**

`prompt: 'select_account'` is passed deliberately. Without it Google reuses
whichever account the browser is already signed into — the same failure the
account-confirmation step exists for on the publishing side, where a consent
screen authorises whoever is already there without ever asking.

The Google mark is drawn rather than fetched. An external image on a sign-in
page is a third party being told who reaches it.

**Rejected.** A server action. The PKCE verifier is generated in the browser and
has to still be there on return, which is why the whole sign-in form is the one
client component in the app.

## 83 · The re-skin left thirty-four links pointing at deleted routes

**Chosen.** Every routing target remapped, and `deadLinks.test.ts` to keep them
pointing somewhere.

**Why.** §390 moved twenty-two screens between route groups. Their bodies came
with them and so did every link inside those bodies, all still written against
the paths they had in the old console. The moment `(dashboard)` was deleted,
thirty-four `href`, `redirect()` and `revalidatePath()` targets were dead —
including the OAuth callback's redirect to `/accounts/confirm/${pendingId}`,
which is the last step of connecting an account.

**Connecting any account was broken and nothing failed**, because a route is a
string until somebody clicks it. `capability.test.ts` proved every *destination*
still had a page; it could not see that the links between them had rotted. Two
directions, two tests: one asks whether every page is reachable, the other
whether every link resolves.

Found by walking the app after the move rather than by a test, which is the
argument for having written the test.

## 84 · A control that does nothing looks exactly like one that works

**Chosen.** The Brief sends `postFormat`; `formFields.test.ts` asserts every
field a form submits is read by something.

**Why.** The Brief's shape chips — quiz, history, tips — posted
`<input name="format">` and `makePiece` reads `postFormat`. `FormData` has no
schema and no compiler behind it, so the mismatch produced no error anywhere:
every shape an operator chose was discarded on the way to the job and the run
picked its own. The room *looked* like it was working, which is worse than an
error.

It was found by driving the room in a browser and reading the payload back out
of the database — the only way it could be found, because every layer in
between was happy.

This is `payloadCoverage.test.ts` at the other end of the same pipe: that one
catches a job payload key nobody reads, this one catches a form field nobody
reads. Decision 71's method, third instance.

**On verifying a guard.** The first three versions of this test passed while the
bug was present — once because the file declaring the field also mentioned
`FormData` and so vouched for its own name. A test that cannot be shown to fail
on the defect it was written for is a false assurance, which is the exact thing
this codebase keeps finding. It is asserted against the real mutation now.

## 85 · What made it look generated, and what fixed it

**Chosen.** Three changes to how the console is composed, not to its palette or
its type. The fonts were never the problem.

**1. The accent rail is gone.** A coloured bar down the left edge of a rounded
card is the single most recognisable tell of a generated layout — it is on the
short list of things that read as machine-made whatever else is right. It had
also stopped *working* here: once more than one card on a screen carried a
state, six rails read as decoration rather than as emphasis. A card that matters
now carries a warmer ground and a border in its own colour, and the lamp beside
its heading already names the state, so the surface only has to agree rather
than announce.

**2. The four-box counter row became one panel.** Four equal cards each holding
a two-digit number is the shape every dashboard template ships with, and it
spends four borders and four shadows saying nothing. A gallery reads its counts
off one strip with rules between them. The count that needs attention takes a
hairline along its top edge instead of a box of its own.

**3. Cards are the shape of their contents.** "Finish the first run" was a
paragraph and a button in a card eleven hundred pixels wide — sixty per cent
air, which is what unfinished looks like. It now carries the outstanding checks
themselves, from the same `assessReadiness` the First run tab reads. The rig
did the opposite: six accounts in the identical not-connected state produced six
identical cards repeating one sentence over eighteen hundred pixels. The
repetition is real, so the *screen* says it once and spends its space on the two
accounts that differ.

**The principle.** Dead space and uniform repetition are the same defect seen
from either end: a layout that is not the shape of what it holds. Fixing that is
what separates a product from a template, and neither fix required a new colour.

**Rejected.** Changing the typefaces. Bricolage Grotesque, IBM Plex Sans and
JetBrains Mono are distinctive, legible and appropriate — the composition was
doing the damage. Two faces the old console used were dropped from the font
request, which is a saving rather than a design change.

## 86 · A server-rendered image has already failed before React is listening

**Chosen.** The render is painted as a **background**; a one-pixel `<img>` beside
it is a probe, and its failure is detected on mount as well as by `onError`.

**Why not an `<img>`.** A broken one draws a broken-image glyph and nothing
turns that off — `alt=""` removes the text and the icon stays. Seventeen of them
on the Gallery wall read as a broken product rather than as seventeen missing
files. A background image that fails simply does not paint, and the monitor's
own ground shows through, which is what a dead source looks like in a real
gallery.

**Why the probe needs both checks.** `onError` alone catches nothing here. The
browser requests the picture while parsing the HTML and has failed it long
before React hydrates and attaches a handler, so the event is missed entirely —
thirteen missing files went unlabelled while the four with no render at all were
labelled, which is the inconsistency the component exists to remove. A finished
image with `naturalWidth === 0` is a failed one, and checking that on mount
catches the ones that failed before anybody was listening.

The probe is one pixel rather than zero because a zero-size image is not
reliably fetched — the first version was `h-0 w-0` and never loaded at all.

**On the way:** `created_at` arrives from `pg` as a **Date** while the codebase
types timestamps as `string`, so `created_at.localeCompare(…)` threw. The same
line in the Rundown was one scheduled post away from throwing too. Sorting by
time now goes through `whenMs`, which accepts either.

## 87 · A review queue sorted newest-first starves its oldest item

**Chosen.** The holding wall sorts oldest-first, and every monitor shows its age.

**Why.** `getQueue` orders newest-first, which is right for a feed and wrong for
a queue: the oldest piece sits while every new one lands above it. The readiness
check already warns about exactly this — *"17 awaiting approval. Better six
items you consider than twenty you skim"* — and the wall gave no way to act on
the warning, because nothing on it said which had been waiting longest.

Sorted in the room rather than in the shared query, because the other callers
genuinely do want newest-first.

Age is one field and it is what makes the wall triageable: seventeen identical
tiles become seventeen tiles with an order. Anything over a week is marked, so
the thing that has been ignored is the thing that stands out.

## 88 · The variety machinery was right; nothing remembered its answer

**Chosen.** `renders.treatment` records what a render drew, the worker reads it
back as history, and both choosers are seeded with it.

**Why.** §302 gave the quiz five treatments and §308 gave the narrative five
more, both chosen by *what fits, then what has not been used lately*. The rule
is right and neither was broken. Both seeded that list **empty on every call**:

```ts
const used: QuizTemplateId[] = [];         // quiz.tsx
const recent: NarrativeTreatment[] = [];   // narrative.tsx
```

So a piece varied *within itself* and repeated *across pieces*. Two quizzes
briefed the same way opened on the same treatment; so did two histories. Nine of
eleven formats render through `Narrative`, so that was most of an account.

Nothing could have done better, because nothing wrote down what a render drew.
That column is the whole fix. **The defect was never a shortage of treatments.**

**Why the choice moved to the worker.** It happened inside the React
composition, which runs in a browser bundle and cannot reach a database —
§-gotcha-10, and the reason worker-side preparation belongs in `apps/worker`.
The worker reads history, chooses, and passes the answer down as a prop. Each
composition keeps its local fallback, which is correct for the Remotion studio
where there is no history to have.

**What is asserted.** That the pool is exhausted before a treatment repeats;
that a treatment is never picked for a piece it cannot draw; that the choice is
a pure function of its inputs, so re-rendering an approved video produces the
same video; and — against a real database — that what a render drew comes back
and changes the next choice. The rule and the loop are different claims and only
the loop was broken.

**Rejected.** Random selection. It reruns the same treatment twice often enough
to notice and cannot tell an operator why — §302's reasoning, unchanged. And
`random(seed)` would give reproducibility without the *guarantee*: a hash can
still collide twice in a row, and "usually different" is not what an account
posting 150 times a year needs.

**Rejected.** A composition per treatment. A composition is a registration, a
schema, a database row and a coverage test; twenty of them is twenty times the
surface for the same result. A treatment is a branch inside one composition,
which is what §302 established and what this extends.

## 89 · Variety is per post type, and every lane had the same defect

**Chosen.** `docs/VARIETY_BY_POST_TYPE.md` scopes all ten post types. Carousel
recency, a still chooser, and the treatment surfaced in the console.

**Why.** Short video is one lane of four. An account posting every other day
across X, Instagram, Pinterest and TikTok can have perfect video variety and
still read as automated, because the other three lanes repeat.

**Two levels, everywhere.** Variety is not one thing: **structure** is what a
piece argues (the eleven formats) and **treatment** is how a frame is drawn.
A format with one treatment always looks the same; a treatment with one format
has nothing to say. They vary independently and every post type needs both.

**What was found, per lane:**

- **Carousel** — the same empty-history defect, third instance. §267's own
  comment claimed the recency ran "across the account" and it never did, because
  `usedLayouts` started empty on every deck. Slide one of every carousel drew
  the same layout. The docstring described what somebody intended.
- **Stills** — five templates registered, one named outright in the generator.
  `chefNoteProps`, `substitutionRatioProps` and `scalingMathProps` were written,
  exported, and called by nothing. Every product-grounded still was the same
  card. `chooseStill` picks by fit then recency, and fit is not a preference
  here: a template whose props cannot be built renders empty regions rather than
  failing, which is how `substitution_ratio` once shipped a heading above
  nothing at all.
- **Text posts** — no notion of shape exists at all. Where the line breaks fall,
  whether it opens on a question or a claim, one sentence or a short list. X and
  Threads are text-first and every post has the same rhythm. Specced, not built.
- **Pinterest** — one template.

**Carousels are the surface where this costs most.** They carry the highest
engagement of any Instagram format — 0.50% against 0.48% for Reels and 0.33%
for stills — and they had the recency bug.

**And the operator could not see any of it.** The machinery chose a treatment
per piece and the answer lived only in the database, so "why does this look like
that" had no answer on any screen. The Gallery piece names the treatment; Master
▸ Templates shows the pool and what has actually been drawn — a pool with one
treatment ever used is the machinery not working, which is exactly what that
screen should show and could not.

## 90 · The test suite was asking for 228 connections against a limit of 100

**Chosen.** `createIsolatedPool` caps any suite at four connections.

**Why.** Forty-two suites open an isolated pool and their declared sizes total
228 against a Postgres whose `max_connections` is 100. It passed most of the
time because Vitest runs a bounded number of files at once — and when enough
overlapped, the server ran out.

The failure mode is the bad one: a suite that cannot connect does not fail, it
**goes quiet**. `databaseAvailable()` returns false and it skips. One run showed
**one failure and sixty-one tests skipped**; capped, the same suite is 217 files
and 3,228 tests with none skipped.

A suite runs its queries one after another and needs two connections; the few
that genuinely race need three. Four is the ceiling with room. The number
belongs to the operation rather than to each caller — decision 73's rule applied
to the other resource a suite consumes, and §379's underneath it: a suite that
skips reports green.

## 91 · A provider with a key and no credits is not a working provider

**Chosen.** `createLlmClient` returns a fallback chain, not a single client.
`LLM_FALLBACK=off` disables it.

**Why.** `resolveLlmProvider` chose once, on key *presence*, so an exhausted
Anthropic balance still counted as configured: every generation died on a 400
while a working OpenAI key sat in the same env file. `llm.ts`'s own docstring
promised there was "no reason to be unable to generate anything because one
vendor's key is missing while another's is sitting right there" — and only ever
handled **missing**, never **failing**.

**What falls back and what does not.** A *provider* failure — credits, quota,
rate limit, 5xx, timeout, bad key — gives the next provider a real chance. A
*request* failure — context overflow, invalid schema, a refusal, an unknown
model — fails identically at the next provider, and retrying turns one clear
error into two confusing ones and doubles the bill.

**Falling back is never a quality decision.** In production it is better to fail
than to serve something fabricated. The other provider runs the same prompt,
every QC gate still runs, and when all providers are down the error is thrown —
asserted by a test, because it is the property most worth protecting. The rest
of the codebase already holds this line: `plan.ts` and `mediaDirector.ts` both
say "there is no default and no placeholder".

**It is announced.** "Which model wrote this" is the first question asked when
output quality moves, so the run records the switch.

## 92 · Building the fallback is what executed the fallback

Two defects could only appear once the second provider actually ran, and both
had been latent for as long as the code existed.

**The OpenAI client sent `content: null`.** `LlmRequest.system` is optional and
the system message was added unconditionally. OpenAI refuses that outright;
Anthropic omits an absent system field, so the same request worked there. Never
seen, because with an Anthropic key set nothing ever reached this client.

**`generate` needed twelve minutes, not five.** A generate is research with a
live fetch per fact, a format write refused and rewritten up to three times, a
screenplay and the picture decisions. A real briefed quiz took 140 seconds on a
good run and exceeded 300 on a slower one — and a job killed at its timeout
throws away work that was nearly done.

## 93 · The citation gate was refusing well-formed quizzes

**Chosen.** A citation is carried by *the slots that cite it, together*, and
what it pins down is the fact's **specifics** — numbers and proper nouns — not
its grammar.

**Why.** `matchesResearchedFact` compared one slot against the researched fact
and demanded a third of the fact's words appear in it:

```
fact:     "Jacopo Beccari isolated gluten in 1728 by washing dough…"
question: "What year was gluten first identified?"   → 1 of 11 → 9%
answer:   "1728"                                     → 1 of 11 → 9%
```

**A question that shares a third of the fact's words has given away its own
answer.** The rule could only be satisfied by bad writing, and it abandoned a
real briefed piece after three attempts. A question and its answer are one
assertion split across two fields; checked apart, the question is refused for
not stating the thing it exists to ask about.

It looked like a model-quality problem — the first read was "gpt-5.5 drifts from
its sources" — and it was a rule that would have refused any writer.

**Not a loosening.** A piece that cites a source and says something else carries
none of its specifics and still fails; a confident wrong year still fails. The
fabrication cases are asserted as hard as the good ones, and a sentence-leading
capital is deliberately not treated as a proper noun, or the first word of every
fact would become a "specific" and gut the check.

## 94 · An operator's brief is an idea

**Chosen.** A `generate` job carrying a `subject` writes it in as a proposed
idea rather than looking for one.

**Why.** The Floor asks "what do you want to publish", takes a subject, and
enqueues a job carrying it. The handler then went looking for a *proposed idea*,
found none because the signals were stale, logged "no proposed ideas to draft,
and none could be proposed" and returned — **having ignored the subject
entirely**, and reporting success.

So briefing the room did nothing, silently. The operator saw a floor that
started and stopped, which is exactly how it was reported.

A person who typed the subject has supplied the strongest signal there is.
Requiring the idea pipeline to independently invent the same thought is
backwards. Filed as `education` rather than `product`, because a brief is not a
claim about the product and mis-filing it would let it past a mix ceiling meant
for promotional posts. Everything downstream — scoring, selection, every gate —
runs on it unchanged.

## 95 · Every picture was the same picture

**Chosen.** A hero image is directed by a **shot** — framing, light, surface —
each axis rotated against what the product actually shot recently, recorded on
`assets.shot` so the next picture can read it.

**Why.** `heroPrompt` looked a mood up by visual language and `generate.ts`
passed `visualLanguage: undefined`, so every hero image Halyard has ever made
fell through to the same `DEFAULT_MOOD` string. Nine moods written, one ever
used.

Passing the language would barely have helped. `MOOD_FOR_LANGUAGE` is keyed on a
vocabulary that is *not* `VISUAL_LANGUAGES`: two of its nine keys are not visual
languages at all, and six real languages have no entry. The map could only have
hit on seven of thirteen, and hit on none, because the argument was never
supplied.

**Rejected: fixing the mood map.** A working mood map varies the light. Ask a
photographer for two different pictures of one loaf and they do not relight it,
they *move*. Framing is what a viewer reads first, and a flat lay and a macro
crumb shot of the same bread are not the same photograph under any light.

**Rejected: rotating the combination.** Recency on the whole triple lets framing
repeat three posts running so long as the triple differs — precisely the
sameness an operator perceives. Each axis carries its own history, so the next
picture is framed, lit *and* set differently.

**Rejected: backfilling `assets.shot`.** An old asset genuinely does not know
how it was shot, and every pre-§402 image really was the same shot, so a guess
would also be wrong. Null says unmeasured, as it does everywhere else.

## 96 · The novelty guard could never fire

**Chosen.** Ideas are embedded with `text-embedding-3-small` at the point they
are written — proposed batches in one call, an operator's brief in its own.

**Why.** `selectIdeas` has always refused an idea scoring under 0.15 novelty,
and had never once refused one. `noveltyScore` returns `NOVELTY_UNMEASURED`
(0.5) for an idea with no embedding, and **nothing had ever written
`ideas.embedding`** — thirteen ideas, zero vectors. Every idea scored 0.5, every
0.5 cleared a 0.15 floor, and the guard against posting the same thing twice was
a comparison that could not reach its threshold.

The rule, the weight, the floor and the test were all correct. The column was
empty. Same shape as §394's `renders.treatment` and §402's `assets.shot`: a
mechanism whose answer nothing supplied.

**Rejected: word-overlap distance.** Cheaper, no API call, and it answers the
wrong question — *"the history of gluten"* and *"how bread got its stretch"*
share almost no tokens and are the same post. Novelty that is confidently wrong
is worse than novelty that is absent, because the absent case is already handled
honestly. Measured on the real corpus: an exact restatement scores 0.06, a
paraphrase 0.45, an unrelated subject 0.80.

**Rejected: a fallback vector on failure.** A made-up embedding would rank ideas
against noise while looking exactly like a measurement. On failure the idea is
stored without one and novelty reads unmeasured — the honest path that already
existed, and the reason this needed no fallback at all.

**Kept explicit.** The floor now also tests that an embedding exists. Today
`NOVELTY_UNMEASURED` sits above the floor so the arithmetic alone is safe; a
floor raised past 0.5 someday would otherwise reject every idea on the day the
embedding call failed.

**Backfilled**, unlike `assets.shot` — and the difference is the point. An
embedding is a function of a title and angle we still have, so embedding an old
idea is a real measurement. How an old photograph was lit is not recoverable
from anything.

## 97 · A brief wins outright, and a permanent refusal retires the idea

Both found by running the pipeline, not by reading it. Decision 96 gave
`selectIdeas` a novelty measurement for the first time, and the first thing it
did with one was refuse the operator.

**Chosen.** A `generate` job carrying a `subject` **replaces** the candidate
pool rather than joining it, is exempt from the novelty floor, and an idea
refused for novelty is marked `rejected` instead of left `proposed`.

**Why the brief must replace the pool.** The guard read
`proposed.rows.length === 0 && briefed` — the operator's subject was used only
when the ideas table happened to be empty. That is a race with the contents of a
table dressed as a fallback. One leftover idea was enough to swallow the brief,
and the run reported *"nothing to make: every idea was refused"* — §399's failure
wearing different clothes: the operator briefed the room, the room did something
else, and reported success.

**Why a brief is exempt from novelty and nothing else.** Someone who types a
subject has said, in the only way the system offers, that they want a piece
about that subject. "Too close to something posted recently" answers a question
nobody asked. Every other guard still applies — a brief with no enabled template
still cannot be rendered, and a brief cannot breach the product ceiling.

**Why a novelty refusal is permanent.** It loses to history, and history only
grows, so the idea can never become novel again. Left `proposed` it is re-scored
and re-refused on every run forever. Live, a single stuck idea made every
subsequent run produce nothing — and blocked the brief path on its way past.
Only novelty retires an idea: the daily limit, a category cooldown and the
product ceiling are all statements about *today*, and those ideas rightly wait
and compete again tomorrow.

**What this cost to find.** Nothing in the type system, the tests or the docs
was wrong. The floor was correct, the exemption was written down in Decision 96
before it existed in code, and the interaction between a new guard and a stale
row only exists at runtime. It took one live run.

## 98 · The slot index is counted, not believed — and it is why only the quiz worked

**Chosen.** `parseDraft` assigns each slot its position **within its own key**
and discards the index the model sent.

**Why.** `checkDraft` looks a slot up by `key:index`, and `expandSlots` numbers
each key from zero — so a singular slot is only ever `setup:0`. `parseDraft`
took whatever number arrived.

A model filling a format whose slots repeat — the quiz, with `question` and
`answer` five times each — numbers **per key** and lands exactly right. A model
filling a format whose slots are all singular numbers them **globally**: hook 0,
setup 1, turn 2, why_it_matters 3, source 4. That is a fair reading of the word
"index", and it matches nothing. Every slot after the first misses.

Live, `history` returned all five slots, correctly keyed, each with a citation
that verified against Britannica — and was refused as *"the format asked for 5
slots and 3 were not filled"*, three times, then abandoned. Reproduced in
isolation before changing anything.

**`quiz` is the only format that has ever produced a piece.** Thirty-six pieces
in the database, five of them quizzes and thirty-one with no `post_format` at
all. That is not a preference or a scheduling accident: `history`, `myth`,
`fact`, `walkthrough` and `recipe` were structurally incapable of completing,
and each failure looked exactly like a model that would not follow instructions.

**Rejected: repairing it in `repairDraft`.** That is where text is mechanically
corrected — curly quotes, em dashes — and this is not a repair. For a singular
slot there is no valid index but 0, and for a repeating one the Nth occurrence
is the Nth. The number carries no information the array order does not already
carry, so parsing is the place to stop believing it.

**Rejected: demanding the right numbering in the prompt.** It would work most of
the time, which is the worst outcome available: the failure is silent, costs
three model calls, and reports itself as the model's fault. A parser that cannot
be wrong beats an instruction that is usually followed.

**Still honest about gaps.** A slot the model genuinely omitted is still absent
and still reported — asserted by a test, because renumbering four slots to 0..3
would otherwise fill four of five and hide the fifth.

## 99 · The caption was about a different recipe than the video

**Chosen.** The artifact block is included in the caption prompt only when the
format's claims are actually about the artifact.

**Why.** The block calls the artifact *"the only source of fact"* and hands over
six thousand characters of raw JSON. `pieceBlock` — the lines the caption
actually sits under — is about three hundred characters and makes no such claim
on the model's attention.

For a `transformation` that is right: the artifact is the subject. For a
`history` or a `quiz`, grounded in its own researched and verified sources, the
artifact is whatever the connector generated for that run, which is unrelated.

Live, after §404 let `history` complete for the first time: a piece about the
origins of sourdough — hook, turn and source all correct, cited to Britannica,
verified by fetching the page — captioned *"Watery tofu sauce happens. Press 2
lbs extra-firm tofu dry so edges brown and sauce stays thick."* The artifact for
that run was Baked Pineapple Teriyaki Tofu, and the prompt told the model to
believe it over everything else.

**§291 had already decided this.** `verifyClaimsAgainstArtifact` is false for any
format whose factuality is not `product`, and the caller has always passed it
correctly. It governed what claims were *checked* against and never reached the
prompt that writes them — so the writer was told to ground itself in a recipe
whose claims would then be verified against something else entirely.

**Rejected: making `pieceBlock` louder.** Longer, earlier, more emphatic. It
would work often enough to look fixed and fail whenever the artifact was
particularly concrete — and a caption about the wrong food is not a degradation,
it is a wrong post. Removing the contradiction beats out-shouting it.

**Default unchanged.** The flag is optional and undefined still includes the
artifact, so nothing that relied on the old behaviour silently loses grounding.

## 100 · The video rendered the artifact's story, not the piece's

**Chosen.** A composition built by `videoForFormat` keeps its own beats. The
creative plan's beats drive only artifact-driven compositions.

**Why.** The render props were assembled as `{ ...composition.props, …,
...(plan ? { beats } : {}) }`. Later keys win, `plan` is non-null whenever the
connector returned an artifact, and for RecipeFix that is always. So **every
format video rendered the artifact's five beats** and the format's own were
built and thrown away.

Found by pulling a render row and reading it. A `history` piece about the
origins of sourdough — slots written, citations verified against Britannica,
screenplay staged, voiceover recorded, hero photograph generated of a sourdough
loaf — had render props whose first beat was *"Pressed tofu is not optional"*.
The roles were `hook, demo, before, after, proof`, which are creative-plan
roles; the format's are `hook, setup, turn, payoff`.

**This is why format variety produced no visible variety.** Eleven formats, and
the frames were always the same artifact-shaped before/after. Fixing the writing
(§401), the topic (§403) and the photograph (§402) could not show up while the
frames came from somewhere else entirely.

## 101 · One photograph per beat, not one per video

**Chosen.** Each beat carries its own generated photograph, its own measured
luminance and its own scrim. The picture changes when the words change.

**Why.** Halyard generated one image and held it for the whole video. Every
platform's own guidance is the opposite — TikTok wants a visual reset every
1.5-3 seconds, Reels 2.5-4, Shorts 3-5 — and "dead time, any moment where
nothing new appears on screen" is the fastest way to lose a feed viewer. A
nineteen-second piece on one still is four text changes over one unchanging
picture.

**Rejected: cropping one image several ways.** Cheaper, and it reads as one
image, because it is. The subject does not change and the eye recognises the
same picture moved. Four photographs of the loaf, the starter, the jar and the
crumb are four resets.

**Two bugs this exposed, both only visible by rendering a frame and looking:**

*The palette went dark.* `quizPalette(brand, overPhoto)` returns white type over
a photograph and brand ink over a flat card, and it was computed once from the
piece-level background — which per-beat pictures leave undefined. Every word on
four photographs went nearly invisible. It is now resolved per beat.

*The scrim was in the wrong place and too heavy.* It was a fixed bottom-heavy
gradient inherited from the quiz, where type is always low. `anchored` holds
type at the **top** and `statement` centres it, so two of five treatments put
white words exactly where the picture was left brightest. And the floor of 0.6
washed 60% black over an underexposed photograph that needed almost none —
throwing away a good picture for contrast it already had. The scrim now follows
the treatment's anchor and scales from the measured luminance of that beat's own
photograph, which is the whole point of §402: consecutive beats are lit
differently on purpose.

## 102 · Every format can be made, and a test says so

**Chosen.** `comparison`, `poll` and `behind` gained video builders;
`walkthrough` gained a deck. A coverage test requires every format to be
buildable on both surfaces or to name a reason.

**Why.** `videoTemplateCoverage.test.ts` asserted that every format *with* a
builder targets a registered composition. Nothing asserted a format *had* one.
So three formats sat in the catalogue with no video path at all — offered to the
operator, chosen by the picker, filled by the writer, and then with nowhere to
go.

`recipe` and `transformation` are exempt and say why: they are artifact-driven,
so the video comes from `chooseVideoComposition`, which is shaped around the
artifact rather than around slots. A slot-driven builder would render the words
about the change instead of the change.

**A second assertion, added after the first one passed while the bug was
present.** `walkthrough`'s deck reused `narrativeSlides`, which hardcodes the
history and origin key sets. It typechecked, it was registered, it was
reachable, and it returned **zero slides** — because every key it looks for is
absent from a walkthrough. A builder that returns nothing is indistinguishable
from a format with no builder, and the coverage check passes for both. The test
now fills every slot from the catalogue and requires real output.

## 103 · The critic could not see the two things that were wrong

**Chosen.** The vision describer names the **depicted subject** separately from
its description, and the coherence gate compares subjects rather than sentences.

**Why.** `visual_slop.entirely_static` has existed since the gate did and has
never fired once. It required every frame description to be byte-identical — and
a description is a sentence about a frame with words burned into it, so six
frames of one photograph carrying six different overlays are six different
sentences. The rule that exists to catch *"this is a still image with audio over
it"* could not catch it on any video Halyard has made.

Naming the subject is still pure perception. The describer is already forbidden
from judging; "name the thing" is what a describer is *for*, and it is the field
that lets code ask "did the picture change" without a model deciding anything.

**Both signals now fire the rule, and they are not redundant.** Identical
*descriptions* means the describer could not tell the frames apart at all — a
card that never changes, the case the original rule was written for. Identical
*subjects* means the picture never changed although the words on it did, which
is far commoner and was invisible.

**Added: `visual_slop.thin_variety`.** Two pictures across a whole video is one
visual reset. Every platform's guidance is a reset every 1.5-4 seconds. A
warning, not an error — two genuinely different shots is a defensible edit and
that is the operator's call.

## 104 · What the picture was supposed to show is recorded, so it can be checked

**Chosen.** `assets.subject` records what a generated image was asked to be a
photograph of. `review_media` reads it back as `expectedSubjects`, and the
coherence gate fails a piece whose frames mostly show something else.

**Why.** This is the operator's own question — *does the background make sense
with the subject* — and it cannot be answered by comparing what is depicted
against the script. A post about gluten illustrated with a loaf of bread is the
job done correctly, and any term comparison against the spoken words calls that
a mismatch.

But Halyard **chose** the subject and sent it to an image model, so what each
frame was supposed to show is known exactly rather than inferred. That is a real
oracle. A describer reporting something unrelated to what was requested is a
checkable defect, and §406 was exactly that: a `history` piece on the origins of
sourdough whose frames were a plate of teriyaki tofu, over which the gate
reported *"coherent, 2 notes across 6 frames"*.

**A majority, not any single frame.** An image model given "a bowl of flour and
water starter" may return what a describer calls "a glass jar", and one honest
disagreement about a noun is not a piece about the wrong thing.

**Rejected: `resequence_scenes` as the correction.** The `coherence` namespace
fallback would have given it that. Reordering beats that are about the wrong
subject produces the same wrong subject in a different order — the defect is
upstream of the edit, so it escalates to a person instead.

**On the retention gate.** It had already caught this class: *"failed — 18.2s
with no visual state change"*, four times, recorded as `warning` because §62 and
§73 deliberately declined to make a non-blocking gate blocking. That deferral
stands, and §73's warning — *do not close this by sampling harder*, because mean
frame luminance cannot see a card whose text changes — is still correct. The
subject signal answers the same question without touching it, and it is an
error, so it blocks.

## 105 · A specific is sufficient, not necessary

**Chosen.** A citation is honoured when the citing line carries one of the
fact's specifics **or** a third of its content words. It used to require the
specific.

**Why.** `matchesResearchedFact` returned false the moment a fact carried any
number or capitalised name and the citing line did not repeat one. That refuses
accurate paraphrase — and paraphrase is what writing a fact for a viewer *is*.

Found live: a `history` piece on why bread goes stale was refused three times
and abandoned, with the model converging from five unsupported slots to one and
being rejected on a line that was true and sourced.

This is §400's shape a second time: a rule demanding surface overlap where
correspondence of meaning is what a citation asserts. §400 fixed it for the quiz
by checking co-citing slots together; the same rule was still absolute about
specifics for every other format.

The overlap test is not a weaker bar, it is the **other** bar. A slot carrying
neither a specific nor a third of the claim's words is genuinely citing
something it does not say, and is still refused.

## 106 · An agent judged by a rule is told the rule

**Chosen.** `briefFor` states the house style — the four refused constructions,
the hype ban, the punctuation — before the writer writes.

**Why.** `checkDraft` runs `slopFilter` over every slot, and the brief never
said so. The writer discovered the style one refusal at a time.

Live, on the run immediately after §410 unblocked citations: a `history` piece
spent attempt one and two on citations, cleared them, and was refused on attempt
three for a hype comparative — *"more than just ..."* — it had never been told
to avoid. Abandoned, having written nothing wrong twice and then something it
had no way to know was forbidden.

The attempt budget is for genuine misses. Spending it teaching the rules means
three attempts buys one real correction, and which rule a piece dies on is
decided by the order the model happens to break them in.

**Rejected: raising `MAX_FORMAT_ATTEMPTS`.** More attempts at rule-discovery is
more model calls to learn something that could have been stated once, and it
leaves the failure mode intact — a piece that breaks four rules still dies.

**Rejected: pasting `BANNED_PHRASES`.** Forty-five phrases is a wall a model
skims, and it refuses only the rows somebody happened to list. Naming the
*shape* — "no hype", "no X-but-Y constructions" — refuses the family, including
the entries nobody has thought of yet. A test asserts the list is not pasted in,
because the obvious maintenance move is to paste it.

## 107 · The model critic has never once run

**Chosen.** The request drops `metadata`, and a failed call reports why instead
of blaming an empty input.

**Why.** The critic sent `metadata: { promptVersion }` — telemetry nobody reads
— and OpenAI answers *"The 'metadata' parameter is only allowed when 'store' is
enabled."* HTTP 400. **Every request this client has ever made was rejected.**

Its catch then returned `parseCriticReply({ findings: [] }, [])`, whose summary
for an empty frame list is *"No frames were available, so nothing was
reviewed."* So the gate read `skipped`, the summary read like a benign
condition, and nothing anywhere said 400. A silent failure that describes itself
as an absence of input is the hardest kind to find — it looks like the system
correctly declining to review something.

**The critic is good.** Called directly against a real frame it returns
`critic.weak_opening` — *"the viewer cannot tell what the video is promising
next"* — and `critic.stock_imagery` — *"generic enough to illustrate almost any
bread post"*. Both true of the frame, and neither is anything the deterministic
rules can see. That judgement has been available and discarded on every render.

**Kept: failing soft.** The critic is an upgrade to the review, never a gate on
it. An outage must not fail a piece and must not invent findings, so `examined`
stays at zero and `findings` stays empty. What changed is that the reason
survives into the gate.

**Kept: zero `examined` on error.** A call that 400'd did not look at anything,
so reporting the frame count would claim it looked and found nothing — a false
endorsement, which is the worse error.

## 108 · Only a piece about the product is expected to show the product

**Chosen.** `creative.unused_product_footage` fires only when the format's
factuality is `product`.

**Why.** The rule is an error, and an errored gate sets
`content_items.status = 'failed'`. It fired on every format.

Live: a `history` piece on why bread goes stale — hook, mechanism with a
temperature detail, actionable payoff, cited to Wikipedia, four distinct
photographs — was **failed** for showing no RecipeFix footage. Showing the app
in an explainer about starch retrogradation would have been the defect, not the
fix. The gate was failing the piece for declining to commit an error.

The same line §291 draws for claim verification and §405 for the caption prompt.
The message also said *"every beat is a text card"*, which stopped being true at
§407.

**Defaults to firing.** A caller that cannot tell keeps the old behaviour; an
error-severity rule must not switch itself off silently.

## 109 · The static check was blind to photographs

**Chosen.** A beat changed if **either** the mean luminance or the tonal range
moved.

**Why.** §74 replaced the mean with tonal range for a measured reason: Halyard's
cards are a light ground with dark text, and swapping every word moves `YAVG` by
0.004 — under the 0.01 that counts as the same picture — while `YMIN` drops from
85 to 10.

That signal is blind to what §407 introduced. `signalstats` reports
`YMIN=0 YMAX=255` on **every frame of a real photograph**, so the range
saturates at 1.0 and its consecutive delta is exactly zero however much the
picture changes.

Live, on the first piece with a photograph per beat: four completely different
images, mean luminance 0.067 → 0.348 → 0.170 → 0.252, reported as *"longest
static 19.3s"* — the entire runtime, 3 samples × 6.43s. The pattern-interrupt
rule is an error and an errored gate fails the item, so §407's whole point was
about to be rejected by the check that exists to demand it.

**Rejected: reverting to the mean.** That un-fixes §74 and fails every card.

**Rejected: averaging the two.** Halving a real change can push it under the
bar. They measure different properties of the same event; a picture that changed
has changed whichever one noticed, so the larger is the answer.

**Also fixed: `expectedSubjects` read only attached assets.** The per-beat
photographs are referenced by `backgroundAssetId` on the render props and only
the hero is attached, so §409's oracle saw one subject of five and would have
measured the video against a picture it never shows.

## 110 · The drawn marks have never appeared in a frame

**Recorded, not fixed.** Naming it precisely, because the shape is now familiar
enough to be predictable and the fix is real work rather than a wire.

`<Annotations>` is never rendered anywhere. `annotationForPhrase` — which
resolves a phrase to a box using word timings, and which §284 wrote with a
careful character-width weighting because circling "gluten-free" landed on
"en-free" — has **zero callers**.

The annotation-director does run, for walkthroughs. `planAnnotations` decides
which callouts earn a mark, of what kind, where it should start and land, using
the per-brand motif pack §330 derives from the product's own typography and
ground. Then `render.ts` uses its output like this:

```ts
const marked = new Set(plan.marks.map((m) => m.target.label));
walkthroughCallouts = calloutsFromSteps(source.filter((s) => !s.at || marked.has(s.label)), …)
```

Only the **set of labels** survives. The `kind` — circle, arrow, box, underline
— the stroke weight, the wobble that is "the single strongest signal of
register", the corner radius, the arrowhead style, and the register itself are
all computed and discarded. The agent is asked which mark to draw and answers,
and the answer is used as a yes/no.

So the hand-drawn vocabulary reaches **zero** formats, not one.

**Why this is not wired today.** `annotationForPhrase` needs `captionBox` — where
the type sits, as fractions of the frame. The walkthrough knows, because a
capture supplies measured regions. `Narrative` lays its type out with flex and
does not expose a box, so every beat-driven composition would need to report
where it put its words before a mark can be placed against them. Guessing the
box puts a wobbling line through the middle of a sentence, which is worse than
no mark and is exactly the class of half-wiring this file keeps recording.

**The honest next step** is for each composition to publish the box it laid its
type into, and for the marks to be placed against that. Then the register a
brand already implies reaches every format instead of none.

## 111 · The motif pack reaches a frame

**Chosen.** The word a line lands on is marked — underlined or circled — in the
product's own hand. The worker decides, the composition draws.

**Why.** §110 recorded that the pack had never appeared in a rendered frame.
Two registers, four mark kinds, a stroke weight and a wobble §330 calls "the
single strongest signal of register", all derived per brand from the product's
own typography and ground, and none of it drawn.

**Marks on type, not at a computed box.** §110 said the fix was layout work,
and for `annotationForPhrase` it still is: resolving a phrase to a box in the
frame is right for pointing at a *captured region* the composition did not lay
out, and a box computed against a flex column is a guess that misplaces the mark
the moment the text wraps differently. But a mark on **type** does not need a
box at all. Wrapping the phrase in its own inline element and drawing under that
is exact by construction, at any measure and any wrap.

**Which word.** `emphasisWordFor` — the last word that is not a stopword, which
is the word a line lands on. It already existed for the motion grammar's
cascade. No such word means no mark: a line whose every word is a stopword has
nothing that lands, and marking an arbitrary one is worse than clean type.

**Two kinds, not four.** A box around a word in running type reads as a form
field and a strike says the word is wrong. Only underline and circle suit a word
in a headline, and the pack's own preference order decides between them.

**Rejected: `pathLength` with `strokeDasharray` for the draw-on.** The usual way
to travel a stroke, and unreliable here — `preserveAspectRatio="none"` scales x
and y differently and the length the browser computes under that transform does
not match the one the dash is normalised against. It rendered in fragments: a
line under "mist", a hole, a line under "ke". Found by rendering it and looking.
An inset clip is exact under any transform.

**Rejected: `Q` chained into `T`.** The reflected control point left the painted
area once the box was squashed to a third of the word's height, which is what
produced the hole. One quadratic, and a sag of a few units — a hand drawing
under a word does not draw a bowl.

**Seeded, not random.** `Math.random()` in a Remotion component gives a
different line every frame, which reads as static rather than as a hand. Seeded
from the phrase, the mark is identical across the beat and across a re-render.

## 112 · Nothing was held, and a long line sat whole

**Chosen.** The format video builder marks the payoff beat `hold`, and a long
line arrives in two parts.

**Why.** Two of the three findings the creative gate raised on the first
complete piece, and both were the builder never answering a question the gate
asks.

*`creative.no_payoff`* — "a plan where every beat carries equal weight lands on
nothing" — is an error, and `formatVideo.ts` never set `emphasis` at all, so no
beat was ever held and it fired on every format video. The payoff if there is
one, else the turn: a history lands on why it still matters, a myth-buster on
the correction.

*`creative.pacing_too_slow`* — 10.9 cuts per minute against 30. The number is
not the point, and `HALYARD_AGENTIC_SOCIAL_TEAM_SPEC` §11.4 says so explicitly:
optimise for attention **"without blindly forcing a fixed cut rate"**, and ask
instead for "short text moments" and "removal of dead air". A thirteen-word
sentence held for five seconds is one long text moment — spoken it is fine, read
it is finished in two seconds and then sits there.

So a long, slow line splits at a clause boundary. Both conditions are required:
a long line spoken quickly does not sit, and a short line held a while is a
deliberate beat.

**Never mid-clause.** A break between "temperatures just" and "above freezing"
is worse than no break, so a line with no honest boundary keeps its length, and
a break that would leave a fragment under three words is refused.

**One photograph per group, not per part.** The picture holds while the sentence
completes, which is what makes the second part read as the same thought
continuing rather than a new one starting — and photographing each part would
buy a second generation to cut the image mid-thought.

## 113 · The operator-path test drove a page that no longer exists

**Chosen.** `scripts/browser/floor.mjs` drives the studio Floor;
`make-wizard.mjs` drove `/make`.

**Why.** §359 wrote the wizard test on exactly the right principle — *"nothing
is inserted into the database by hand, which is the whole point: a test that
seeds a job payload proves the worker works and proves nothing about the screen
that is supposed to produce it"* — and then the studio UI replaced that route.
The test had been pointing at a page that does not exist.

A stale test is the same defect as an unwired one and hides the same way: it
passes by never running. Every generation in this session had been seeded by
hand, which is precisely what §359 warned proves nothing about the screen.

The new one clicks platform, post type and format, types a subject, sends it,
and **waits on the URL changing** rather than on a timeout — so a server action
that throws fails the test instead of passing on a screenshot of an unchanged
page. It also fails on any console error or 5xx, which an operator would never
see and a screenshot would not show.

## 114 · Every caption had the same shape

**Chosen.** A caption is briefed with a **shape** — `single`, `setup_turn`,
`list`, `question_open`, `receipt` — chosen by what the piece can fill, then by
what the account has not written lately, and recorded on
`content_items.caption_shape`.

**Why.** `VARIETY_BY_POST_TYPE.md` §2.3 calls this the largest gap and the least
obvious, "because nothing renders". A text post's look **is** its shape: where
the line breaks fall, whether it opens on a question or a claim, whether it is
one sentence or a short list. Nothing in the codebase modelled it.

**And it is wider than the three text post types.** `caption_only`,
`caption_link` and `reply` have no other treatment layer at all — but *every*
post has a caption, on every platform, under every video and every carousel. An
account whose every caption is a three-line paragraph with the same rhythm reads
as automated within a fortnight, and no gate catches it because every individual
caption is fine.

**Fit before recency**, as everywhere: a `list` needs items to list, a
`setup_turn` needs two halves that disagree, a `receipt` needs something to
cite. A shape the piece cannot fill produces a caption pretending to a structure
it does not have, which is worse than a plain one. `single` is always offered —
any piece has a strongest claim.

**A brief, not a template.** Nothing here writes words. The shape is a
constraint on *form* and the copywriter writes to it, because which words fill a
move is exactly the open-ended work a model should be doing. A test asserts no
brief mentions a recipe, gluten or the product.

**Placed with the request, not the voice rules.** It is what this caption must
*be*, and a shape buried among style guidance is read as a preference.

## 115 · X cannot generate, and it is not a code defect

**Recorded.** Three X posts briefed through the UI produced nothing: *"no
connected accounts, nothing to draft"*.

`generate.ts` selects accounts `where capability_state in ('live','draft_only')`.
RecipeFix's X account is in `error`: its token expired on 2026-08-23 and refresh
returned `HTTP 400 invalid_request`, which is a rotated or revoked refresh
token. The other X row is `live` and belongs to a different product
(`product_id = 'founder'`).

**Not gotcha 4.** `X_CLIENT_ID` and `X_CLIENT_SECRET` are both present in the
worker's env, so this is not the case where the worker skips every account for
want of client credentials. The refresh token itself is spent, and only a
reconnect through the UI fixes that.

Worth stating because the surface reading is the opposite: the operator has
connected X, and the account row says `error` while a *different* X row says
`live` — which is exactly the confusion gotcha 5 exists for. `capability_state`
is not connectedness in either direction.

## 116 · Instagram was connected, publishable, and skipped

**Chosen.** The capability report accepts either Meta scope family.

**Why.** Meta has two that both grant publishing. *Instagram API with Instagram
Login* grants `instagram_business_content_publish`; *Facebook Login for
Business* grants `instagram_content_publish`. Which one an account carries
depends on the flow it was connected through. `verifyCapabilities` checked only
the first.

@recipe.fix holds the second family, is connected with a token valid into
October, and `capability_detail` reads *"Connected as @recipe.fix. Publishing
works against your own account in dev mode."* Its `supported_formats` was
written `{}`, so `generate.ts` — which selects accounts that can take a format
Halyard produces — skipped it with *"account cannot take any format Halyard
produces"*.

A connected, publishable account that could not be drafted for, on the platform
the operator most wanted. Three Instagram posts briefed through the UI produced
nothing and the log said the account was the problem, when the scope check was.

**The publish path does not care which family granted it** — the Graph endpoint
it calls is the same — so accepting either is not a loosening.

**The refusal now names both**, because the previous message named one and an
operator holding the other would reconnect and grant the same thing again.

## 117 · What three runs of the same brief actually did

**Recorded.** Three `single_image` posts on X, briefed through the UI with no
subject and no format, so the room decided everything.

They produced nothing, for three different reasons, and only one was a defect:

1. **X has no usable account.** Its token expired on 2026-08-23 and refresh
   returns `400 invalid_request` — a spent refresh token. The other X row is
   `live` and belongs to `product_id = 'founder'`. §115.
2. **Three ideas refused as "too close to something posted".** All three were
   literally *"How well do you know gluten?"*, left over from earlier tests. The
   floor was right, and §403's retirement has now marked them `rejected` so they
   cannot block a fourth run.
3. **"Below the daily selection limit"** — the payload carries `limit: 1`, so
   one idea is selected and the rest are correctly refused.

Measured before concluding: the five genuinely new ideas the proposer wrote
score 0.41 to 0.55 novelty against nineteen used ones, well clear of the 0.15
floor. The proposer is not repeating itself and the floor is not over-refusing;
both suspicions were wrong and checking took one query.

## 118 · Three pieces briefed at once all chose the same shape

**Chosen.** A seed — the job id — breaks ties between shapes that are equally
stale. It never outranks recency.

**Why.** Three Instagram posts briefed through the UI, and two chose `single`
saying *"nothing has been written for this account yet"*. They overlap: each
reads a history the others have not written to, because the caption is chosen
about two minutes before the row is inserted.

Only the third, which started after the first had committed, chose differently —
`list`, "list has not been used lately". The rule works; it was asked before
there was anything to answer with.

**Not a race to fix with a lock.** Serialising generation to make a recency read
correct would trade throughput for a tie-break, and the underlying situation is
honest: with no history, every fitting shape is equally valid. The defect is
that "equally valid" resolved to "always the first".

**A seed is an input**, so this stays a pure function and a regenerated caption
keeps its shape. A test asserts the seed never beats a stale option — a shape
used last post must not come back because a job id happened to point at it.

**Not a problem in normal operation**, where posts are days apart and the
history is real. It is a problem exactly when an operator does what an operator
does on their first day: brief three at once to see what comes out.

## 119 · Every still was a text card, and the chooser had never had a history

Two findings, both from rendering the cards and looking at them as somebody
scrolling would.

**Chosen.** A still can stand on a photograph where its text is sparse enough,
and `chooseStill` alternates cream and photograph as a second axis of variety.

**Why the ground.** Every still template renders through one `frame()` and it
had exactly one ground: the brand's cream. So every product-grounded still
Halyard has made is words on a card, on a surface where a text card competes
with photographs of food and loses.

The information on those cards is genuinely good — *"Doubling is not
multiplication: salt and yeast scale to roughly 85 percent of linear"* is real
and non-obvious. It was being published in a form that has to be read before it
can be wanted.

**Why only some templates.** Rendered side by side: a quote — one line and an
attribution — over a photograph is the strongest thing this system makes, and
the same photograph under `transformation_diff` loses the struck original and
the reason line into the crust. Both are legible on cream. Density decides, so
density is a declared fit and `PHOTO_CAPABLE` holds one template today.

**The card is not a fallback.** A feed of only photographs is its own monotony
and an information card is genuinely better on cream, so the ground alternates
rather than being replaced.

**And the chooser had no history.** `chooseStill`'s recency was read with
`templateId: 'still'` — a family name — while the render rows carry the actual
template. The filter matched nothing, the list was **always empty**, and the
chooser fell to declaration order every time: twenty-three stills in the
database, twenty-three `transformation_diff_4x5`.

That is §394's defect living inside §395's fix. §395 was written to end exactly
this, and asked for its history under a key nothing writes.
`recentTreatments` takes a family now.

**One regression, caught by looking.** Moving the ground onto a wrapper left the
card path with no background and turned every still black. It was invisible to
the type system and to every test; it took one contact sheet.

## 120 · Five carousel layouts were the same composition

**Chosen.** The text layouts anchor differently — `editorial` and `split_rule`
to the foot, `numbered` to the head, `statement` centred.

**Why.** Rendered at the size Instagram actually shows a 4:5 card — 420px wide
on a phone, not the 1080 the renderer works in — and all five text layouts were
one picture: a small block floating in the middle with a third of the card empty
above and below. It reads as a slide that is missing something.

`photo_overlay` does not have the problem, and the reason is not the photograph.
Its content is **anchored**. A composition with a base looks decided; a centred
block with air on both sides looks unresolved.

So the anchor varies, which is a composition fix and a second axis of variety at
once: five layouts that were all "centred block" are four distinct shapes.

**A correction to my own first read.** At 1080 I judged the body type too small.
At the size it is actually seen, 32px on a 1080 canvas renders about the size of
Instagram's own caption text and is perfectly legible. The type was not the
problem and changing it would have been a fix aimed at a number rather than at
what a viewer sees. **Render at the size it is viewed, or the critique is about
the wrong artefact.**

**What this does not fix, and I am not claiming it does.** A text-only slide
carrying a kicker, a headline and two short lines is *sparse* on a 4:5 canvas
however it is anchored. The honest answers are more content per slide or a 1:1
crop for text-only slides, and both are real decisions rather than adjustments.
Recorded rather than done.

**One defect introduced and caught by looking:** bottom-anchoring put the body
straight onto the wordmark, which reads as the type having run out of room. A
margin, applied only where a collision is possible.

## 121 · Two of the five quiz treatments looked broken, and were my test

**Recorded, because nearly reporting it was the error.**

Rendered all five quiz treatments side by side. `versus` showed three options
with the third overflowing its box and the fourth missing entirely; `spotlight`
showed a question with no options at all. Both look like serious defects — a
quiz whose options cannot be read is unanswerable.

Neither happens. The preview passed `treatments` explicitly and bypassed
`chooseQuizTemplate`, which already refuses both cases: `versus` requires
`isTrueFalse` and is never offered for a four-option question, and `spotlight`
declares `options: [0, 0]` so it draws only questions that genuinely have none.
Checked before writing anything down: four options resolve to `stack`, five to
`rail`, a true/false pair to `versus`.

**The lesson is about the harness.** Forcing a treatment is the right way to
*see* one, and it renders states the chooser exists to prevent. A preview that
bypasses selection is showing what a component can be made to do, not what the
system does — and a critique of the first is a bug report about nothing.

## §425 · The rail gave the question 40% of the frame

**Chosen.** `rail` splits 52/48 rather than 40/60.

**Why.** `rail` is what a five-option question gets. At 40% of a 1080-wide frame
the question column is 432px — about 180px on the phone this is watched on — and
"Which flour holds a loaf together without gluten?" wrapped to four lines of
display serif inside it. It reads as text squeezed beside a list rather than a
question with its answers alongside.

The options are short by construction: they are answer labels, not sentences. So
the width belongs to the question. At 52% the same question sets in three
comfortable lines and all five options still read.

**Found by rendering the treatments at the size a viewer sees them**, which is
the only view in which the proportion was wrong. At 1080 the column looks
generous.

## §424 · An inversion needs something short to invert

**Chosen.** `lead_emphasis` is refused when the headline runs past seven words.

**Why.** It sets the headline small in caps as a label and gives the display
size to the first body line. That is a good move for a short headline and a bad
one for a long one: at phone size, "REFRIGERATORS MAKE BREAD GO STALE FASTER"
wraps to two lines of small caps and reads as a label that has outgrown its job.

Checked with the other content fits and before any preference, because a layout
whose label wraps is not a stylistic choice — it is the layout failing at the
one thing it exists to do. Optional, so a caller that cannot measure keeps the
old behaviour rather than silently losing a layout from the pool.

## 122 · Two agents never reached the formats that make most of the content

**Chosen.** `motionFor` and `chooseOpening` are applied to format-driven beats.

**Why.** `beatsForRender` applies both, and it takes a **creative plan** — so a
piece built by `videoForFormat` got neither. Confirmed on a live render before
changing anything: the beats carried typography, emphasis, marks and
photographs, and `motion: MISSING`, `opening: MISSING`.

That is the story architect's seven opening compositions and the motion
director's six entrances, five camera moves and four transitions — declared,
tested, and never drawn on a quiz, a history, a comparison or a tips piece.
Nine of eleven formats render through `Narrative`.

Both functions are per-beat and per-hook already. They need a role, an emphasis
and a line, all of which a format beat has; only the plan shape was in the way.

**Nothing is invented for them.** `chooseOpening` takes a `numeral` and a
`beforeState`, and a format beat has neither — passing anything would fabricate
evidence, so both are null and the compositions that need them are correctly
unavailable.

**The brief is still artifact-only**, and that is the next thread rather than
this one: `creative_briefs` holds 6 rows against 44 content items because it is
written inside the plan branch. The agents that read it — typography, audio
direction, chapters — take their own defaults for format pieces. Typography does
reach them by another route; audio direction does not.

## 123 · Retest, from the UI

Every fix in this stretch re-verified by briefing through the Floor rather than
seeding a job, and reading what the worker logged:

- `caption shape` → `receipt`, "has not been used lately"; then `single`,
  "every shape this piece can take has been used recently; single is the
  oldest". §419's rotation and its exhaustion path, both live.
- `still chosen` → `substitution_ratio`, ground `card`, with
  `recent: [transformation_diff_4x5 × 7]`. That history was **always empty**
  before §422 fixed the family read, and this is the first time in the system's
  life that the still chooser has moved off its first-declared template.
- The same line carried §422's other half: *"This card carries too much text to
  stand on a photograph."*
- `marks drawn` → register `drawn`, *"Instrument Serif is a serif on a light
  ground, which is an editorial register"*, seven circles. §415 and §330's pack,
  on screen.

A fix that is not re-run is a claim. All four were claims until this.

## 124 · A photographic ground is not footage

**Chosen.** `hasMedia` on a format beat means real captured footage, not the
generated photograph behind the type.

**Why.** `motionFor` returns one calm motion for a media beat and says why:
*"footage is the content, and animating type over a product demonstration
competes with the thing the beat exists for."* That is right for a screen
recording, where the recording **is** the claim.

§407 then gave every beat a generated photograph, and §426 passed it as
`hasMedia`. Every beat took that branch. A live render showed five beats all
`rise / push / crossfade` — the motion grammar switched off, immediately after
being wired on, by its own correct rule meeting a premise that had changed
underneath it.

A backdrop is not the subject. On these beats the words carry the piece and the
picture is behind them, so the grammar should do its work. Real footage still
gets out of the way, and a test asserts both halves — that footage produces one
motion across beats, and that a backdrop does not.

**This is the shape to watch for now.** §407, §415, §422 and §426 each changed
what an input *means* to a rule written earlier. The rules were right and stayed
right; what moved was the world they describe. Wiring an agent on is not the end
of the work — the next question is which existing rule now sees something it was
not written for.

## §427 · The registry says which agents have no caller

Auditing all forty against their declared `downstreamConsumer`:

**Live:** `product_facts` 87 · `ideas` 30 · `concepts` 84 · `hook_variants` 150
· `platform_variants` 36 · `content_iterations` 21. The product-intelligence
team works, which is the half of the goal that says *it understands the app*.

**Correctly idle:** `cluster_rejections` has run five times and produced
nothing, and that is right — zero content items carry a `reject_reason`, so
there is genuinely nothing to cluster.

**Unwired:** `summariseShippedFeatures` has **zero callers**. It is implemented
in `connectors/github.ts`, declared in the registry with `shipped_features` as
its consumer, and the registry's own note already reads "zero rows in
production". A product that ships a feature and a social system that never
notices is a real gap on the path from *attach the app* to *post about it*.

**Never scheduled:** `draft_take`, `explore_product`, `collect_comments` and
`setup_kit` have run zero times each — the founder, explorer, engagement and
setup teams, eight agents, dormant because nothing enqueues them.

**`creative_briefs` holds 6 rows against 44 content items**, because the brief is
written inside the artifact-driven branch. Typography reaches format pieces by
another route and audio direction does not.

## 125 · A comma is not always a clause boundary

**Chosen.** §417 breaks at a comma only when the word after it can begin a
clause.

**Why.** Found by rendering a seven-beat `origin` piece and reading it. Two
consecutive cards said:

> *"But salt is the planned brake: it regulates yeast for a slow,"*
> *"steady rise, while strengthening gluten so dough holds the gas."*

The break landed inside the noun phrase *"a slow, steady rise"*. One card ends
on a dangling adjective and the next opens on one. §417's own comment says it
"never splits mid-clause" and this is exactly mid-clause: a comma is also what
separates two adjectives.

A clause needs something to start it, so the next word must be a conjunction, a
pronoun or a determiner. `steady` cannot begin a clause; `and that small amount`
can. A semicolon and a colon are never ambiguous and are unaffected.

**Anything the rule rejects stays one card**, which is the safe direction — a
line that is slightly long is better than a line broken in the wrong place.

**This is §124's shape again**, and it is worth counting: §417 was written and
tested against clause boundaries it chose, and met a sentence in production that
its rule did not describe. The tests passed because they asserted the rule, not
the world.

## §428 · The voice director was told every piece was thirty seconds

**Chosen.** The runtime comes from the brief, then the staged screenplay, then a
default — and the log says which.

**Why.** `directVoice` chooses energy and stability partly from the runtime, and
the runtime came only from `creative_briefs.target_seconds`. A brief is written
on the artifact path alone — six rows against forty-four content items — so
every format piece arrived claiming thirty seconds whatever its real length. A
nineteen-second history and a forty-five-second walkthrough were read
identically, and neither was thirty.

The piece knows its own length: `screenplay` carries the staged scenes with
their durations, the same arithmetic the render uses. The brief still wins where
it exists, because a brief is a decision and this is a measurement of what was
built. A test asserts the runtime actually changes the direction — otherwise it
would be bookkeeping.

## §429 · Not wired, and not claimed

`summariseShippedFeatures` has no caller, and `products.repo_config` for
RecipeFix is `{}`. Wiring it would produce nothing, and there would be no way to
retest it — so it stays recorded rather than half-built. A path completed
against no data is the thing that produces "declared, typed, tested, never
executed", which this file exists to record.

## 126 · Pinterest was deferred in one file and offered in four others

**Chosen.** A `pin` channel, `platforms: ['pinterest']`, and the seven formats
that suit a save-oriented surface declare it.

**Why.** `platformsForFormat` derives platforms from a format's channels, and
none of the six channels listed Pinterest. The `pin` post type pointed at
`carousel`, whose platforms are Instagram alone. So **no format could target
Pinterest** and the Floor refused every attempt — *"Tips cannot run on
pinterest. It carries: tiktok, instagram, youtube, x, threads."*

Zero pins have ever been made, and not for want of trying: it was impossible.

A test recorded this as intentional — *"Pinterest and Facebook are deliberately
deferred"* — and deferring a platform is a fair decision. What is not fair is
deferring it in `channels.ts` while offering it everywhere else: a
`pinterest_tall` template registered and enabled, an account connected with
`supported_formats: {pin, image}`, a `pin` post type in the catalogue, and a Pin
button on the Floor that could never work. Facebook is deferred all the way
through, which is the state Pinterest should have been in or out of.

**Its own channel rather than reusing `carousel`.** A pin is not a swipeable
argument. It is one tall card surviving a grid of other cards, read by someone
looking for something to keep — a different opening rule and a different primary
action, which is what a channel records.

**Which formats.** Pinterest is saved for reference and how-to, so `tips`,
`recipe`, `history`, `origin`, `comparison`, `transformation` and `myth_fact`
declare it. `quiz` and `poll` are engagement mechanics that do not translate;
`walkthrough` is a recording; `behind` is ephemeral.

**Retested through the UI.** Before: the button did nothing and no job was
created. After: `post format chosen — pinterest, tips, "Chosen by the
operator."` The piece was written and captioned and then correctly refused with
*"This Pinterest account has no boards. Every pin needs one, so create at least
one board and re-sync before drafting pins."* `pinterest_boards` is empty — that
is an operator action with a stated remedy, which is the right place for the
chain to stop.

## §430 · Two more pin shapes

`VARIETY_BY_POST_TYPE.md` §3.2 asked for these, and they are different moves
rather than rearrangements: `pinterest_tall` leads with a title and supports it
with bullets; `pin_stack` **is** the list, numbered, because a reader saves a pin
to come back to a sequence; `pin_quote` is one line at size and is the pin that
can stand on a photograph, by §422's density rule.

Enabled on insert. A template registered and switched off is unreachable, and
§395 already recorded what happens then.

## 127 · A brief for a piece that had no plan

**Chosen.** A `creative_brief` is written for format-driven pieces, not only for
artifact-driven ones.

**Why.** The insert sits inside `if (plan)`, and a plan comes only from an
artifact — **six rows against forty-four content items**. Everything that reads
the brief therefore took a default for the formats that make most of the
content:

| Reader | What it got |
|---|---|
| `tts` → `target_seconds` | 30 seconds for every piece, whatever its length |
| typography recency | six briefs to rotate against |
| opening recency | the same six |
| `review_media`'s creative gate | language, typography and opening reported unmeasured |

§428 patched the first of those *at the read*, which was right for a piece that
genuinely has no brief and wrong as the general answer. This is the source.

**A record, not a derivation.** By this point the format is chosen, the beats
are built, the typography is selected, the opening is decided and the caption
shape is chosen. Writing them down asserts nothing new — the same argument §225
made when it started recording the plan.

**`audio_direction` is left empty on purpose.** The voice is directed in `tts`,
where the script and the lexicon are. Writing a guess here would put a decision
nobody made into the record, and the brief is a record of decisions.

**Evidence is the citations the writer actually used**, in citation order, not a
restatement of the sources research offered — the piece cited what it cited.

### Retested, and it did not fire

Four pieces briefed through the UI. The TikTok video got a brief and it was the
**artifact path's** — `treatment: before_after`, artifact evidence,
`caption_direction: {overflowHome}`. Mine writes a caption shape and did not
run.

The reason is the guard: `!plan`. RecipeFix always returns an artifact,
`selectCreativePlan` succeeds on it, and the artifact branch writes the brief —
so a format-driven video almost always has a plan and the new branch is close to
dead code.

**The real distribution, measured:**

| media | items | with a brief |
|---|---|---|
| video | 37 | 10 |
| image | 5 | **0** |
| text | 11 | **0** |

The gap is not format-versus-artifact, it is **video versus everything else**:
both brief writers sit inside `if (needsVideo(format))`, so a carousel, a still
and a text post can never have one. Typography recency, the caption-shape
record and the creative gate's language and typography reads are all blank for
sixteen of fifty-three pieces for that reason.

Left as the next piece of work rather than restructured at the end of a long
session, and recorded here so the next change is aimed at the right guard. The
§432 branch stays: it is correct for the case it names, and it costs nothing.
Claiming it fixed the gap would have been wrong — a fix that has not fired is a
claim, which is exactly what §123 says.

## 128 · A brief for a piece that is not a video

**Chosen.** A `creative_brief` is written for carousels, stills and text posts.

**Why.** §127 aimed at the wrong guard, and the retest said so. Both brief
writers sit inside `if (needsVideo(format))`, so the gap was never
format-versus-artifact — it was **video versus everything else**:

| media | items | with a brief |
|---|---|---|
| video | 37 | 10 |
| image | 5 | **0** |
| text | 11 | **0** |

Not bookkeeping. The typography recency read walks
`creative_briefs.visual_direction ->> 'typography'`, so a deck drawn in a system
never recorded there cannot stop the next deck reusing it. `review_media`'s
creative gate reads the brief's language and typography and reported them
unmeasured for sixteen of fifty-three pieces.

**What it deliberately does not carry.** No beats and no `target_seconds`,
because a carousel has no runtime — a number there would be invented. `null`
says unmeasured, as everywhere else here.

**Retested.** Before: image 0 briefs, text 0. After briefing a still through the
Floor: `brief recorded — treatment: origin, media: image, typography:
creator_condensed, shape: receipt`, and the row reads `origin | (none) | 1:1 |
creator_condensed | receipt`. The first brief in this system's life for
something that is not a video.

**Text posts are still at zero** and that is the remaining half: a `caption_only`
piece takes an earlier return and never reaches this point. Named rather than
guessed at.

## 129 · What the operator sees, opened and read

**Chosen.** `scripts/browser/gallery.mjs` clicks into the Gallery and opens a
piece, and two things it showed are fixed.

**Why a second browser script.** `floor.mjs` proves a brief reaches the worker
and proves nothing about what the operator then *sees*. Every visual defect this
session found was found by looking at pixels rather than rows, and the Gallery
had never been looked at.

**The heading lied.** `AssetPicker` is a picker: it lists the product's library
and rings the ones attached. Under a fixed heading of *"Media attached to this
piece"*, a text post with **zero** attached assets showed ten `[TEST]` sound
effects — and an operator reads that as ten sound effects on a text post. The
data was right and the component was right; the label was wrong in one of its
two states, and it now reads *"Attach media — nothing attached yet"*.

**A `file://` URL that could never load.** `uploadAsset` defaulted `publicUrl`
to `file://local/${storagePath}` and the branch with neither Supabase nor a
local directory kept it. A browser refuses it — *"Not allowed to load local
resource"* — so the asset renders as a broken image for the life of the row.
The comment directly above already said avoiding exactly that was the point.
`null` is the honest value and every reader already handles it.

**One thing I nearly reported and should not have.** The first run showed
`/dev-assets/...` 404ing, which looked like a serving defect. It was my own
misconfiguration: `/dev-assets` is served from `apps/web/public/dev-assets`, and
I had pointed `HALYARD_LOCAL_ASSET_DIR` at a scratch directory. Checked before
writing it down.

**What the screen gets right**, recorded because it is worth keeping: a
*"how it got here"* dot track across res → write → art → gate → ok → air; a
gates panel that says *"no media here — measured after render, by
review_media"* rather than showing a tick; correction chips that disable
themselves with a reason — *"4 more that this piece cannot take — this piece has
no picture to replace"*; and a change box whose placeholder teaches by example,
*"Why? It is a photo of flour and this is about bread."*

## 130 · A quiz about baking soda carried a card about baked ziti

**Chosen.** An artifact-drawn still is built only for a format whose factuality
is `product`.

**Why.** Found by opening a finished piece in the Gallery and reading it — the
first time a rendered video piece had been looked at in the UI rather than as
extracted frames.

A TikTok **quiz about baking soda**, whose copy reads *"Same compound appears in
MedlinePlus medicine info and Britannica fire-extinguisher entries"*, carried a
`chef_note_quote` card reading:

> *"Dairy-free ricotta and mozzarella keep the classic creamy, melty feel of
> baked ziti, but the overall flavor is slightly lighter than the original dairy
> version."*

The alt text under it described the quiz correctly. The card was built from that
run's artifact, which was a ziti recipe.

This is §405 on a surface §405 did not reach. The same line §291 draws for claim
verification, §405 for the caption prompt and §413 for the footage gate: a format
whose factuality is not `product` is not about the artifact, and nothing
downstream may assume it is. That line has now had to be drawn four times, in
four places, because each consumer reached for the artifact independently.

**No card, rather than a different card.** The still templates are
artifact-shaped — a swap, a ratio, a quotable line from the adaptation — and a
quiz has none of those. Building one from the piece's own slots would be
inventing a shape; omitting it leaves the video, which is what the piece is. The
refusal is logged with its reason rather than being silent.

**A test guards the other direction**: if the rule ever refused every format,
five still templates would be unreachable — which is §395's defect arriving from
the opposite side.

### What the screen gets right

Recorded because it is genuinely good and only visible by opening it. The piece
page carries a **"why it came out this way"** panel, described as *"collected
from what each decision recorded, not written afterwards"*: the stages that ran,
where the facts came from (*kept: 4, rejected: 11*), what the picture is of and
why it can never stand as evidence, the treatment and how many were considered,
the direction and its score, the opening frame, the type, the music — and
**"refused along the way"**, which lists what was rejected and why.

The gates panel shows `critic ✓ 6 frames reviewed, nothing raised` — §412's fix,
visible to the operator, on a gate that had never once run before this session.

## 131 · The operator could not watch the video they were approving

**Chosen.** The piece page plays the video when there is one, and the asset
picker no longer offers audio.

**Why the player.** `preview_urls` carries every finished render — the still
card *and* the mp4 — and the page took `[0]`, whichever the slide order returned
first, then drew it with an `<img>`. So a TikTok quiz with a completed
fifty-two-second render showed a still and had no player anywhere on the page.
The one thing an operator is being asked to judge was the one thing they could
not see.

The video is preferred when one exists, because it *is* the piece; the still is
a companion asset. Verified in the browser rather than by reading the diff: one
`<video>` element, `controls: true`, and the browser reporting 52.7 seconds of
loaded media.

**Controls, and no autoplay.** This is a review screen. A page that starts
playing audio the moment it opens is the wrong thing to hand somebody with ten
pieces to get through, and `preload="metadata"` gets the poster frame and the
duration without fetching the file.

**It fixed a second thing by accident.** The hero for that piece had been the
`chef_note_quote` card — the baked-ziti card §130 removed for future pieces. The
player shows the video's own opening frame, *"5 QUESTIONS — Take the Baking Soda
Dare"*, which is what the piece is actually about.

**Why audio left the picker.** A voiceover, a bed and a sound effect are all
*mixed* — none is something an operator attaches to a post the way they attach a
photograph. All thirty-seven audio assets carry `usable_for = '{}'`, which the
picker reads as "usable anywhere", so every one appeared for every format.
Filtering on `kind` rather than on the `music_bed` tag because the tag caught
six of the thirty-seven: the beds were only the visible half. 114 offered
assets, now 77, and every one of them is something you could actually attach.

## 132 · The screenwriter drives nothing

**Recorded, not fixed** — the fix is a design decision, and naming it precisely
is worth more than a rushed wire.

`screenwriter.ts` opens: *"the agent that holds the whole piece… the only agent
given the whole context at once — the product's brain, the format's shape, the
channel's brief, the footage that exists, the marks the product uses — because
composition is precisely the thing that cannot be decided one dimension at a
time."*

It is given all of that. It produces a staged screenplay, scene by scene.
`checkScreenplay` validates every direction against what the machinery can
execute. The Gallery renders it beautifully under *"what it was staged as"*.

**And no renderer reads it.** `content_items.screenplay` is consumed by exactly
three expressions, all in `tts.ts`: the bed mood, and the duration sum §428
added. Measured on a real piece:

| screenplay scene 2 carries | the Quiz render received |
|---|---|
| `move: "cut"` | — |
| `score: "duck"` | — |
| `ground: "colour"` | — |
| `weight: "support"` | — |
| `gestures: []` | — |
| `seconds: 4.03` | — |
| `onScreen: ["Q1", "Medicine type?"]` | — |
| | `questions`, `title`, `treatments`, `presentation`, `alt_text` |

Not one field crosses. The video is built by `videoForFormat`, a mechanical
mapping of format slots — so the agent that exists *because composition cannot
be decided one dimension at a time* is bypassed by a path that decides every
dimension separately.

This is the largest instance of the shape this file keeps recording, and it is
different in kind from the others: the output is not merely unread, it is
**superseded by a simpler mechanism that runs anyway**.

## §437 · Every format declares a target length and nothing reads it

Eleven formats declare `targetSeconds` — quiz 30, history 35, myth_fact 25, poll
8. Nothing in the QC layer compares a finished render against it. The visual
gate checks *platform* bounds, and TikTok permits ten minutes, so a quiz is
legal at any length.

Measured on the real renders: **53, 28, 25, 19, 19, 19 seconds**. The 53-second
piece is a quiz, which declared 30 — 77% over its own target, and nothing said
so.

Length is not a cosmetic property. TikTok's bar for distribution is now a 70%+
completion rate; at 53 seconds that asks a viewer for 37 seconds, and at 19 it
asks for 13.

## §438 · The length nobody chose, and two caps the platforms moved

Asked whether `targetSeconds` is arbitrary and whether TikTok could be longer.
Both halves of the answer were more interesting than the question.

**The caps were stale.** `VIDEO_BOUNDS` is the only thing in the system that
checks a duration, and two of its entries described platforms that had changed:
Reels went from 90 seconds to three minutes, Shorts from 60 to 180. Legal video
was being refused as out of bounds.

Worse, `youtube.ts` had **already corrected its own copy** of the Shorts number,
with a comment explaining why — and `visualQC.ts` kept the stale one, and
`instagram.ts` kept a stale Reels number of its own. One fact, three places, one
corrected. This is Gotcha 1's shape applied to third-party constants, and the
test suite could not catch it because `gates.test.ts` asserted that a 95-second
Reel *should* be refused. The test agreed with the constant and neither agreed
with the platform. That assertion is now inverted and kept, as the record of the
correction.

**`targetSeconds` is not arbitrary — it is unreachable.** Length is not chosen
anywhere. It is arithmetic: `spokenSeconds = words/2.6 + 0.55` summed over every
line, so `duration ≈ W/2.6 + 0.55N`. The word count is bounded by each slot's
`maxWords`, which was set by editorial taste — and `targetSeconds`, four lines
away in the same object, was also set by editorial taste. They were never
reconciled with the arithmetic between them.

For `quiz`: 180 maximum words over 12 lines implies **76 seconds**. It declares
**30**. The declared target is not merely ignored; the format's own slot budget
cannot produce it even at the shortest legal line.

**So the answer to "can TikTok be longer" is no, and the platform that should be
longer is Shorts.** TikTok's primary signal is completion — under 30s completes
at 72%, 30–60s at 54% — so length costs the most exactly where we were longest.
Shorts rewards 30–60s and our pieces run 19.

**Rejected: raising `targetSeconds` to match reality.** That is a second inert
number. The fix is that the budget must flow *backwards* into the writer as a
word count, and where it will not fit, the format must flex its structure — a
TikTok quiz is three questions, not five truncated ones. Specified in full in
`docs/DIRECTION_SPEC.md`, which also carries the agent-by-agent review this
opened out into: five agents folded, four demoted from deciders to executors,
three unblocked, two redesigned, two new.

## §439 · Length becomes a budget the writer is given

`targetSeconds` was inert *and* unreachable — §438 has the arithmetic. Replaced
with a model that runs the other way round.

**The platform owns the band, the format owns its pace, and the budget flows
backwards into the writer as a word count.** TikTok is 32s against a 55s ceiling
because completion is its ranking signal; Shorts is 48/90 because half that
audience arrived from a search and has already decided to watch. A format
declares `terse`/`standard`/`unhurried`, never a duration, because how long a
piece should be is a distribution question and distribution belongs to the
platform.

**The claim the plan got wrong.** `docs/DIRECTION_SPEC.md` argued the shorter
quiz buys *longer questions*. It does not. A quiz question has a floor of eight
words — below that it cannot state a subject and a constraint together, which is
what makes an answer checkable — and at five questions the scale drives straight
through it. Both structures write eight-word questions; only one lands near 32
seconds. The conclusion was right and the reason was wrong: **the structure
flexes because the wording cannot.** Corrected in the spec and in the test,
which now asserts the thing that is true.

Rejected: raising `targetSeconds` to match reality, which is a second inert
number.

Gotcha 10 forbids sharing the arithmetic with `@halyard/render`, so it is
duplicated and guarded the way gotcha 1 says to guard a duplicate —
`lengthAgreement.test.ts`, verified to fail on a changed constant.

## §440 · The editor, the first agent here that removes anything

Every agent in Halyard adds: the researcher adds facts, the writer words, the
hook generator an opening, the annotation director marks. Nothing has ever taken
anything out, which is the mechanical reason a thirty-second format rendered at
fifty-three. A pipeline of adders stops when it runs out of stages, not when the
piece is the right size.

It cuts **structure**, never prose — shortening a sentence is writing, and
writing is a model's job. If dropping every droppable instance still overruns,
it says so and changes nothing further. Everything it takes is reported and
reaches the Gallery, because a quietly shorter video teaches an operator nothing.

## §441 · The screenplay directs the render

§132's fix. The missing piece was not a mechanism, it was an **identifier**:
`Scene.slotKey`, the same `key:index` the writer, `checkDraft` and `expandSlots`
already use.

Rejected: matching scenes to beats by text. The screenwriter is explicitly
allowed to shorten a line for the screen, so the two strings legitimately differ
— in exactly the cases staging did the most work.

`move` now drives the camera (every beat of every render pushed 1.00→1.06
forever because nothing told it otherwise), `weight` drives emphasis, `seconds`
drives the hold — floored by what is spoken over it so a direction can never cut
the voice off, capped at twice the read so it cannot leave dead air — and
`ground: 'colour'` means the beat gets no photograph.

**The screenplay is a director that can be absent.** An undirected beat renders
exactly as before, which is the only version of this that is safe to put on the
one path that works. Quiz and walkthrough keep their own compositions: a quiz's
timing is the countdown mechanic, not a staging choice.

`screenplayDirects.test.ts` is the guard, and it is the shape that would have
caught §132: change a scene's value, assert the props change. A field that can
be changed with no effect is not connected, whatever its type says.

**Live on the first run, it broke something.** The screenwriter returned
`ground: 'colour'` on all four scenes and the piece rendered with zero
photographs — a slide deck, which is what §407 fixed and what
`coherence.entirely_static` exists to refuse. A flat ground is punctuation;
punctuation everywhere is its absence. Unanimous flat ground is now read as the
screenplay declining to choose. The same shape as §426: wiring an agent on broke
a rule that had been holding.

## §443 · The hook audition was not one

`scoreVariant` returns 0.5 whenever there is no measured performance, and
Halyard has published nothing (gotcha 9, correctly), so all eight variants tied
and the sort kept the model's emission order. The strongest hook won by luck,
every time, forever — this is not a cold start that ends.

`scoreHookCraft` ranks on how a line is **built**, never on how it will perform:
whether it names something checkable, whether that thing is in the first three
words, whether it opens on a phrasing that now reads as filler, whether it is a
question a viewer answers by scrolling. Not a performance claim, and the moment
three real observations exist for a hook type they win outright.

Found while wiring it: `surfaceBestVariants` broke out of its loop at five, so
anything below the cut was never examined and never explained. Invisible while
everything tied; craft scoring sorts bad hooks to the bottom, which is exactly
where they stopped being reported. Every variant is judged now; only the
surfacing stops at the limit.

## §444 · The account has a look, and nothing was holding it

Five recency mechanisms — §293, §302, §395, §402, §419 — each rotate their own
vocabulary in ignorance of the other four, and none sees past the immediately
previous piece. So three overhead flat-lays in the last eight read as varied if
a macro detail sat between two of them, and five individually varied pieces can
be collectively monotonous. That is the original repetition complaint one level
up.

`readContinuity` reads every axis at once. A **run** of three counts at any
window length; a **share** only once there are five pieces on that axis, because
two of four is a coin landing twice. Fed back through `withContinuity`, which
prepends over-represented values so the existing rotations demote them by the
mechanism they already have — a widening rather than a rewrite.

Shots and pieces are counted in separate windows: a piece has one caption shape
and, since §407, one photograph *per beat*, so counting them together would
report a framing as "3 of 8" when it was 3 of 26.

## §445 · What each platform counts reaches the writing

`PLATFORM_STRATEGIES` has modelled all seven platforms since P2 and was read by
exactly one thing: a page in the web app that **displays** it. The strategy was
written down, kept current, shown to an operator, and never once changed a piece
of content.

`primarySignal` names what a platform actually ranks on and `signalBrief` says
what follows, as instructions rather than description — "Reels reward saves" is
a fact, "the payoff has to be worth keeping: a number, a rule, a list somebody
would come back to" is something a writer can act on. The same idea now produces
genuinely different pieces rather than one piece with three captions.

Also removed a second home for one fact: `reviewMedia`'s `loopReady` was a hand
list of two platform names, now derived from the signal.

## §446 · A mark on everything points at nothing

`markForBeat` drew a mark on the last non-stopword of **every** beat, while the
screenwriter's own brief says *"a gesture is earned, not decorative… most scenes
have none. Two marks at once point at neither."* Measured live: gestures called
for on one scene of four, circles rendered on all four.

Three states now, and they are genuinely different: no screenplay staged this
beat → the mechanical mark, which is right for a piece with no screenplay;
staged with a target → mark that phrase; staged with none → a clean line, on
purpose. A target that does not appear in the line falls through rather than
marking the nearest word, because a mark pointing at something nobody chose is
worse than none.

## §447 · A connector outage stopped the formats that exist to survive one

Two findings from one live run that produced nothing and said nothing.

**The silent return.** `ConnectorUnavailableError` raised a critical notification
and returned with no `ctx.log`, so the job's event trail read "briefed idea
written" then "job done" with sixty seconds between them — indistinguishable
from a successful run that drafted nothing. The notification is for the person;
the log is for anyone asking why a batch came back empty, and both need telling.

**The larger one.** `generateSample` ran whenever a connector existed, so a
RecipeFix edge-function outage stopped `tips`, `history`, `quiz` and `myth_fact`
— every one of which declares `needsArtifact: false` *precisely because it can
be made on a day when nothing was adapted*. That is the whole reason the format
family exists: it is what keeps an account posting. Skipped now when the
operator named a format that does not need one, which is also strictly cheaper —
a skipped adapt is a credit unspent.

## §448 · The thumbnail nothing had ever looked at

`retentionQC` has carried `first_frame_words` and `first_frame_contrast` since
it was written. Both have reported **`unmeasured` on every video Halyard has
ever made**, and the reason recorded for it is "no OCR".

No OCR is needed. The words on frame one are the first beat's text, and they
have been sitting in `renders.input_props` the whole time. The first three
seconds drive roughly 80% of completion variance — a number `retentionQC`
states in its own header — and the only rule about them has never once run.

Measured across the last seven renders: openings of 5, 5, 6, 6, 6, 9 and 9
words against a bar of 4-7. The rule that never ran would have caught two.

Fixed at three points, in the order they are worth having:

1. **The brief.** The opening slot is now declared (`opensThePiece`) and the
   writer is told frame one is the thumbnail and what that costs. Said
   separately from the slot's word ceiling, because a model handed "max 12
   words" alongside every other slot treats it as one more layout limit.
2. **The draft check**, as a warning — the ceiling is a craft judgement, and
   failing a piece for it would spend a rewrite attempt the content might need.
3. **The render audit**, which now has its input supplied and stops reporting
   itself unmeasured.

`firstFrameContrast` is deliberately still unsupplied. It could be modelled from
the beat's `backgroundLuminance` and the palette, and that would be a
calculation dressed as a measurement — §414 is the standing lesson, where a
frame-mean signal could not see a light card with dark text.

`opensThePiece` is **declared, not derived from `slots[0]`**, and held to the
renderer by `openingFrame.test.ts`. "The first slot opens the piece" is an
assumption that would break silently the first time a builder reordered its
lines, and a thumbnail rule applied to the second beat still passes most of the
time. Verified to fail when the declaration is moved.

## §449 · An attempt spent on punctuation is an attempt the content needed

A `history` piece filled all five slots on attempt two with **zero warnings** —
researched, sourced, every citation fetched and read — and was then discarded
because its *caption* failed the copy gate three times on one violation.
`disowned: nothing inserted yet`. The content was fine; the wrapper was not, and
the whole piece went in the bin along with the research that produced it.

`buildFeedback` already names the rule and the fix, and it still failed three
times — which is the signal this file already identifies: *three consecutive
attempts failing the same rule means the brief and the gate disagree, and no
number of retries will settle it.*

An em dash is not a disagreement worth a model call. `repairDraft` has done
exactly this for **format slots** since §290, deterministically, and the caption
path — the one that actually loses whole pieces — never got the same treatment.

`repairCopy` fixes only substitutions that **cannot change what a sentence
says**: curly quotes, em and en dashes, a single-character ellipsis, a
non-breaking space. An em dash becomes the comma it stands for and not a hyphen,
which would read as a compound word. A banned phrase, a hype comparative, an
uncited claim and a bad opening line are all judgements about *writing* and stay
with the model — a regex doing a copywriter's job badly is worse than a retry.

So this shrinks the set of things worth retrying rather than replacing the
retry, and every repair is reported: an operator reading a caption that differs
from what the model wrote can find out why in one place.

## §450 · The caption was a transcript of the video

Measured on real published-ready pieces: **88.9%** of one caption's distinctive
words were also on screen, 60% on another. At that point a viewer who reads has
no reason to watch and a viewer who watches has no reason to read — one of two
channels spent on what the other already did.

The system already enforces this rule **one level down**. `screenwriter.ts`:
*"SPOKEN and ON SCREEN are different. A viewer reads four words and hears
fourteen. Never put the same sentence in both — that is a caption being read
aloud, and it is the single clearest sign a machine made the video."* Between
the caption and the video, nothing applied it.

And the instruction that existed was **too narrow in a way that produced the
defect**. §370 added *"Do not restate the first line — the reader is about to
see it."* The writer obeyed it exactly: it did not restate the first line, and
restated all the others. A rule scoped to one line, applied to a piece with
five.

Two changes, and the second is the one that will hold:

- The instruction now names the whole piece and, more importantly, says **what
  to write instead** — the thing that did not fit, the question the piece
  raises, the detail a viewer wants after watching. "Do not do X" with no
  alternative produces a caption that avoids X and says nothing.
- `structure.caption_echoes_screen`, deterministic, because `retentionQC`'s own
  header states the principle: *a suggestion in a prompt is followed most of the
  time and a QC rule is followed every time.*

The bar is two thirds, not a half. A caption legitimately names its own subject,
so sharing a noun and its neighbours is correct writing rather than repetition —
the 60% piece was still saying something of its own and is left alone, the 89%
one is not. Verified against both.

**A warning, never an error.** §449 is one section old and its lesson is exactly
what failing a caption costs.

## §451 · The director was staging blind

`writeScreenplay` — the agent that exists because *"composition is precisely the
thing that cannot be decided one dimension at a time"* — was told its `channel`
and not its **platform**. So it staged for an average of TikTok, Reels and
Shorts, and could not know that one of them ranks on people finishing and
another on what happens afterwards.

Two consequences, both now fixed by passing one field:

- **It was on a different clock from the writer.** `channel.targetSeconds` is 15
  to 45 for every short video everywhere. §439 replaced exactly that kind of
  number, so the writer wrote to a 40-second budget while the screenplay staged
  to a generic range — the two halves of one piece, timed separately.
- **It could not compose for the thing that decides reach.** §445 gave every
  platform a `primarySignal` and a brief; the screenwriter never saw either.

The instruction that follows is the one worth having: on a platform that ranks
on completion, **the last scene returns to the first scene's ground**. An ending
that reads as a continuation of the opening earns a second watch, and replays
are the strongest watch signal available — `retentionQC` has said so since it
was written and nothing acted on it.

**Rejected: a `not_loop_ready` gate.** `frameSampleTimes` never samples the last
frame, so the rule has always reported `unmeasured`; supplying it would be easy
and would then warn on essentially every piece, because none of them loop. A
gate that fires on everything is not information — the module's own header says
a gate that fails everything is worse than one that passes everything, because
the first gets switched off. The composition is the fix; the gate can follow
once there is a distribution to sit in.

**Also checked and deliberately not built:** applying `scoreHookCraft` to the
format's opening slot. Measured against every real opening, it flags exactly the
two that §448's thumbnail rule already flags and nothing else — a second warning
for the same thing is noise, not coverage.

## §452 · Drafting into a queue nobody can empty

The scheduler's justification for the daily generate run reads: *"Bounded by the
per-run idea limit, **the cadence ceilings**, and `settings.generation_enabled`,
which this handler honours."*

`generate.ts` did not contain the word cadence.

Measured when that was noticed: **31 pieces pending approval, 0 ever published**,
15 of them video against a ceiling of five a week. Three weeks of backlog, and
the daily run still adding — each video costing several image generations at
$0.04 and a research pass, for a slot that does not exist.

Expensive in three ways at once, and only the first is obvious:

1. Money spent on work nobody can publish.
2. A single operator's queue filling faster than one person can triage — the
   digest already reads "Waiting for you: 28".
3. **The best piece competing with filler.** A thirty-item queue is not a
   library, it is a pile, and the piece that would have performed loses to
   whichever one is nearest the top.

`shouldDraftMore` caps the unapproved backlog at two weeks of publishing per
format. One week would stop the system the first time an operator took a few
days off; three is a month of drafts competing for the same slots. It is a
**buffer, not a ban** — clearing the queue resumes it, and the check is per
format because a full video queue says nothing about text.

Checked before anything is bought: an idea claimed and a research pass run for a
piece that should not have been drafted is exactly the money this exists to stop.

**An operator who asks is never refused.** A person clicking Make has already
decided the piece is worth having, and a system that declined a direct request
because its own queue was full would be unusable. The rule governs the daily run
spending money unasked.

The scheduler's sentence is now true. That is the order those two things should
have happened in.

## §453 · Instagram had never made a video

`chooseFormat` picks the media kind from a static preference list — Instagram's
is `['image', 'carousel', 'video']` — **before the post type is resolved**, and
nothing reconciled the two afterwards.

So an operator asking for a Short video on Instagram got: a `short_video` post
type, a screenplay staged for one, a 20.8-second Reels length band, a voiceover,
a video render — and a row that said `format: 'image'`.

Measured: **all seven Instagram pieces in the database, every one an image.**
Instagram is the largest reach in this set and had never produced a video
through the normal path.

It survived because it is invisible everywhere else. TikTok and YouTube declare
`['video']` and nothing else, so the guess was right every time; Instagram is
the only platform whose preference list has a choice to get wrong.

`PostType.requires.format` is the authority and says so in its own doc comment:
*"A value from the adapter's `supportedFormats`."* It is derived from what the
piece **is** rather than guessed from what the platform prefers, so it cannot
disagree with the stages that ran.

`chooseFormat` keeps a job: the run-level backlog guard needs a format before
any post type exists, and for a platform whose preference is its only signal it
is still the right answer. What changed is that the *piece* is no longer
recorded from it.

**This moved §452's check.** A backlog rule counting an Instagram Reel against
the image ceiling measures the wrong queue, so the check now runs after
resolution — everything between the two is pure, so nothing is bought waiting
for it.

## §454 · Name the rule, not the gate

§262 made a rejection say *"copy: failed (1 violation)"* instead of "rejected by
QC". That was the right direction and stopped one step short: three pieces have
now been lost to "1 violation" with no way to tell which one.

Three consecutive attempts failing the **same** rule is the signal worth having,
because it means the brief and the gate disagree and no further retry settles
it — this file says so in §449 and could not act on it, because the rule was
never written down. The copy gate carries its violations in `detail`; the
summary is only a count.

## §453 (second half) · Fixing the row was not fixing the pipeline

The first fix changed what was **written** and not what **ran**. `needsVideo(format)`
— which gates the voiceover, the render, and the entire screenplay-driven frame
path — was still reading `chooseFormat`'s pre-resolution guess.

So after the fix the Instagram row said `video` and the pipeline behaved like an
image: drafted, no voiceover, no render enqueued, the screenplay staged and then
never consulted. That is **worse than before**, because the two now disagreed in
the opposite direction and the row looked right.

Found by asking why a piece that had just been proved correct produced no render
— and the answer was in a log line I had read past twice: `"brief recorded",
media: "image"`, on a row marked video.

Rather than thread a second name through forty call sites, the guess is now
`guessedFormat` and `format` **is** the resolved value, so every existing
reference is correct by construction. Renaming the wrong thing is cheaper and
far safer than tracking down every reader of it.

`PostType.requires.format` is also now typed `ContentFormat` rather than
`string`. A `string` let the authority and the guess drift silently inside the
same vocabulary; the union makes a post type asking for media nothing can
produce a compile error instead of a piece that quietly comes out as the wrong
thing.

## §455 · The piece goes with its render

`sweepOrphans` has failed orphaned renders since §261 and left their content
items `pending_approval` — so the queue kept showing an approvable video whose
only render had just been marked failed, with nothing on the row to say why.

Found by asking why five pending videos had no finished render. The chain: every
`tts` job died on a missing whisper model (`/opt/models/ggml-base.en.bin` does
not exist on this machine), `tts` is what releases a render, the sweep correctly
orphaned them — and every piece still looked ready to post.

§258's rule, one layer out: *"an abort anywhere in that tail leaves a row that
looks finished — a video with no video, sitting in the approval queue."* That
was closed for the paths `generate` can see. A stage dying hours later is not
one of them.

Only when **nothing playable is left**: a carousel has several renders and one
failing is not the piece failing, and an operator-attached asset is real media
this system did not make. Both are checked rather than assumed, because failing
a piece that still has something to publish is worse than the state being fixed.
An operator's own decision is never overwritten.

## §456 · A third of the suite had been dark

`pnpm vitest run` reports "3,060 passed, **471 skipped**". The skips are
forty-three suites that call `createIsolatedPool`, and they skip because
`databaseAvailable()` returns false — nothing puts `DATABASE_URL` in the shell,
because gotcha 2 again: Next reads `.env.local`, the worker gets `--env-file`,
and neither reaches vitest.

`testDb.ts`'s own header warns about exactly this: *"suites do not fail so much
as go quiet"*, written after sixty-one tests went dark in one run. It then
happened to thirteen percent of the suite, permanently, reported as a number in
a summary line nobody reads as a warning.

Running them found a real regression **on the first attempt** — §452's
`roomAnywhere` guard treated an account with no declared formats as *no room*,
returning before the loop could report the actual problem ("cannot take any
format Halyard produces"). A full queue blamed for a broken account.

**Rejected: wiring it into `vitest.config.ts`.** It was built, and it did two
things a default must not:

- **It killed local Postgres.** Forty-three suites each create and migrate a
  database and open up to four connections against a `max_connections` of 100.
  Postgres died without releasing `postmaster.pid`, and brew then refused to
  restart it because an unrelated process had reused the recorded PID — a
  fifteen-minute recovery in the middle of a test run.
- **It fails on a fresh clone.** Three tests in `generate.test.ts` reach code
  that requires a model provider and throw without `ANTHROPIC_API_KEY`.

A default that can take down the database you are developing against, and that
fails for anyone without credentials, is worse than the skip it fixes. The
command is in CLAUDE.md gotcha 12 instead, with the `--maxWorkers=6` bound that
keeps Postgres alive and the reason it is not optional.

The finding was worth the exploration; the shipped default was not.

## §457 · No video had ever rendered locally

`whisper.cpp` needs a model file. The worker image downloads `base.en` to
`/opt/models` at build time, so this never surfaced in the container. A worker
run natively on a Mac has no such path — and the failure cascades three layers:

`transcribeWords` throws → the `tts` job dies after three attempts → `tts` is
what releases a render → **no video renders at all**, and the only symptom is a
dead job nobody is looking at. Five pieces sat `pending_approval` with queued
renders and no explanation.

A system whose entire output is video, unverifiable end to end, because of a
141MB file. `scripts/halyard` now fetches it once from the same source
whisper.cpp's own download script uses, and `env-sync` passes
`WHISPER_MODEL_PATH` to the worker.

**Not made optional.** Whisper drives the burned-in captions and the audio QC
that checks synthesis said what the script said, and 80% of viewers finish a
video with captions. Degrading to a silent, caption-less video would ship the
wrong thing quietly, which is worse than failing loudly. The fix is to have the
model, not to stop needing it.

**The sweep's own bug, found by running it.** §455's first version exempted any
piece with an attached asset, reasoning that `attached_asset_ids` meant an
operator had chosen something. It does not: `generate` appends the hero image it
made, so every video carried one and the sweep would have fired for nothing,
ever. Run against six real orphans it repaired none of them. "Publishable" is a
question about the piece's own format — a video needs a finished render or an
attached asset that is actually a video; a still piece is carried by a still.

## §459 · Nowhere for the bytes to land

With whisper in place (§457) the `tts` job finally succeeded and released a
render — which then died three times on *"Voiceover asset audio/… could not be
read."*

`storage.ts` has had a local fallback since §434: with no Supabase Storage
configured it writes asset bytes into the web app's public directory, so they
are visible in the library. The more important half is that **the renderer reads
them back off disk** — a video render loads the voiceover it is mixing.
`HALYARD_LOCAL_ASSET_DIR` was set nowhere, so every asset was recorded with its
bytes nowhere, and every render failed on the first one it tried to open.

Three environment gaps in a row, each hiding the next: no whisper model → tts
dies → no render is ever released → the missing asset directory is never
reached. Each one invisible until the one above it was fixed, and none of them
in a test.

`scripts/halyard` now mounts the directory into the worker container and sets
the variable, so the documented setup renders. The container writes where the
web app serves from rather than into its own filesystem, which is the difference
between an asset you can see and one that vanishes with the container.

## §461 · The digest named the operator as the bottleneck when they were not

Every morning the digest printed *"Nothing publishes until you approve it"*
whenever anything was waiting. Measured against the real account table:

```
0 of 6 accounts can receive a post.
  pinterest   Not connected        youtube   Not connected
  tiktok      Not connected        threads   Not connected
  x           Reconnection needed  instagram Waiting on platform approval
```

Approving all twenty-eight waiting pieces would have published nothing, and the
digest would have said the same sentence the next morning, and the one after.
That is the whole reason `halyard_empirical` is zero everywhere — not a design
decision waiting on data, a system pointed at the wrong task.

The digest now leads with the credential when nothing can publish, names each
platform and the one action it needs, and only asks for approvals when
approving would send something somewhere.

Read through `accountStatus` rather than off `capability_state`, because gotcha
5 — `live` means "an operator marked this past platform review" and an account
can read `live` with no credential at all. One does: the `x` account marked
`live` holds no token.

## §463-§464 · What the first finished video actually looked like

The whisper model (§457) and the asset directory (§459) between them produced
the first end-to-end render in this system's history: 1080×1920, h264, AAC,
18.1 seconds, a real file on disk. Four frames pulled out of it, read as a
viewer:

**Good.** The typography is genuinely elegant — Instrument Serif, a clear
hierarchy, the kicker in the brand's terracotta. It does not look like AI slop.
The MYTH → PARTLY TRUE → ACTUALLY structure is legible at a glance.

**§463. A card ending on a semicolon.** *"Modern varieties are much less
bitter;"* — held for four seconds, on the beat carrying the turn. `splitLongLine`
breaks a long line at a clause boundary and left the joining punctuation on the
head, so the card reads as a sentence that was cut off. A comma does the same
thing more quietly. A **colon** is kept: it introduces the card that follows and
is the one mark still doing a job.

**§464. Two names for one vegetable, four seconds apart.** The hook read
*"Salting eggplant removes bitterness"*; the next card read *"Yes, aubergines
used to be salted."* A viewer does not read that as dialect. They read it as
carelessness — on a piece whose entire point is correcting somebody else's
mistake, which is the worst available moment to look careless.

Deliberately **not** a locale rule: Halyard does not know whether an account is
American or British, and guessing would "correct" a British brand into American
English. Using *both* is wrong regardless, and that is all it refuses.

**Still open, and the largest of them.** Every frame is a flat cream card. The
piece has **no photographs at all** — the images were generated and recorded
with their bytes nowhere, because that run predated §459. A text-only slide deck
is what §407 exists to prevent and what `coherence.entirely_static` exists to
refuse. The next render with assets landing will show whether it is fixed.

## §466 · Not one caption asked for anything

Twelve real captions, read end to end. **Not one contained a question, an
invitation, or any ask at all.** Every piece stated a fact and stopped:

> *"Side splits look random. Scoring gives oven spring a weaker seam to open."*
> *"Cold onions cry less. Cut cells release fumes. Cold slows the release."*

Both are decent writing and neither gives a reader anything to do. On every
platform here the **return** is what ranks — a reply on X and Threads, a save on
Reels, a comment after the watch on Shorts, a rewatch on TikTok — and none of it
was ever invited.

§445 gave each platform a `primarySignal` and a brief written as instructions.
Both reached the *format writer*, which writes what appears on screen. Neither
reached the **copywriter**, which writes the line a person actually replies to.
That is the agent whose output the signal is about.

Phrased as *earn*, not *ask*: "comment below" is the tell of an account nobody
engages with. `structure.invites_nothing` is deliberately broad about what
counts — *"the second one is the one people get wrong"* earns a reply without
asking for one and is better writing than *"which do you do?"*, so a rule
demanding a question mark would push the writer toward the worse line.

**And the two rules collided.** `structure.question_density` refuses a post
*made* of questions, which is right — but expressed purely as a ratio it refused
**any** question in a short caption: one mark in twelve words is 1 per 12
against a ceiling of 1 per 40. So between the new rule and the old one, a short
caption had **no legal form**: it had to ask something, and asking anything
failed it.

Found by writing a clean fixture for the new rule and watching the old one
reject it. A pattern needs two instances; one question is a caption doing its
job.

**Also.** Hashtags were single generic words — `bread`, `salt`, `meat` — where a
new account is invisible among tens of millions of posts. The brief now asks for
the specific thing a searcher would type: `breadscoring` finds people, `bread`
does not.

## §467 · Three defects a viewer sees and no gate did

Read off four real pieces, in the order they cost the most.

**The hook answered its own question.** *"Bread cuts prevent blowouts."*
Accurate, flat, no preamble — it satisfies every word of the brief it was given.
It is also a **mechanism**, which is the answer to the question the piece is
about to spend thirty seconds on. Nothing is left to find out.

Compare a hook from the same format that worked: *"Bread was once weighed by
law."* Same length, same flatness, and it opens a gap instead of closing one.
"The surprising fact" was read as "the fact", because surprise is the hard half
and nothing said what skipping it costs. Both narrative formats now say so.

**"And then" as the label on every turn.** The kicker is an eyebrow above the
line, telling a viewer what *kind* of beat this is. "And then" says only that
time passed, which is true of every beat in every story. `myth_fact` has always
used "Actually" on the same beat and reads far better; `history` now does too,
with "Everyone assumes" on the setup it breaks.

**Authority-shaped phrasing with nothing behind it.** *"Established by BBC Good
Food."* *"2021 salinity testing points to absorption, not heat."* Both borrow
the cadence of a citation without being one — BBC Good Food is a recipe site and
"established by" is what you write about a finding; "2021 salinity testing"
names no study, no author, no publication. It is the shape a fabricated citation
takes, and a reader who knows the field spots it instantly.

This is the sharpest risk this product has. An account whose pitch is *"we know
what is in your food"* cannot be caught sounding more certain than its evidence.
Gotcha 9 is the same rule about metrics; this is it about prose.

A **warning**, because the fact may be perfectly sourced — `claims` and
`format.uncited_claim` answer that separately and *escalate* rather than
rewrite, since a missing source cannot be written into existence. What is wrong
here is the wording, so it is `revise_copy`, and it gets its own policy entry
rather than a `claim` namespace fallback: a future rule about evidence must be
decided on its own and must not inherit "just rewrite it" from this one.

## §468 · The marks were forbidden, not timid

Three consecutive pieces drew no marks at all, and it read as a cautious model
being sensible. It was not.

`generate.ts` never passed `locatable` to `stagePiece`, so it defaulted to `[]`
— and the screenwriter's prompt turns an empty list into a flat statement:

> *"Nothing in the frame can be located, so this piece has no gestures."*

Every screenplay this system has ever written was told, in those words, that
marks were impossible. §446 then honoured "no gestures" exactly as designed. The
whole gesture path was dead by omission, one argument up from where anybody was
looking.

For a narrative piece the frame is type over a photograph and `markForBeat`
matches a **phrase from the line**, so what the frame can locate is the words it
is already drawing — the distinctive ones, because a viewer cannot be pointed at
"because".

The brief also changed. *"Most scenes have none"* is read as *none*, which is
what happened; it now says most scenes have none **and one scene usually should**
— nearly always the turn or the payoff. A piece with no mark anywhere is type on
a card, and one drawn mark is what makes it look made by a person rather than
generated.

## §469 · The caption ended on a footnote

Real output, verbatim, as the last line of a TikTok caption:

> *"Wikipedia, Sourdough."*
> *"Established by BBC Good Food."*

The last line of a caption is the most valuable line in the post — §466 is about
what it should be doing — and both of these spent it on provenance. Worse, the
piece was **already carrying its source on screen**: the `source` slot renders
under the line that makes the claim, where a viewer sees it while the claim is
still there. This is §450's rule about two channels doing two jobs, applied to
the citation.

Not an argument against citing. Citing *inside a sentence* is good writing —
*"Serious Eats measured this across twelve steaks"* is left alone. What is
refused is the bare tag-line.

**And `preferDomains` had never been supplied.** `research()` has accepted it
since it was written and no caller passed one, so every search ranked domains
equally and the citations that came back were whatever the model reached for —
Wikipedia most often. Wikipedia is not banned, and should not be: for a
historical fact it is exactly what the format's own brief asks for. But an
account whose pitch is that it knows what is in your food is stronger citing the
people who measured it. A short preference list, not a filter, because research
failing entirely is worse than research citing a good general source.

One implementation note worth keeping: the footnote test is **two** regexes. The
prefix test ("Source:", "Established by") must be case-insensitive; the bare-name
test must not be, because made case-insensitive it matches almost any short
closing line — including the good ones this rule exists to protect.

## §470 · Two caps, and a preference that made things worse

**A beat held 12.86 seconds.** Measured in a finished render: one line, held for
exactly twice its reading time, with two sampled frames eight seconds apart
identical. §441 capped a screenplay's `seconds` at 2× the read to stop dead air
and 2× *is* dead air — it also breaches TikTok's own pattern-interrupt ceiling
of twelve seconds on a single beat. 1.4× leaves room to hold a line for emphasis
and none to stall on it. The floor is unchanged and must never move: a beat
shorter than its narration cuts the voice off mid-word.

**And §469's source preference actively broke the next run.** Having wired
`preferDomains` for the first time, the list led with `doi.org` — and through it,
journal portals. The result, measured immediately:

```
citation checked  mdpi.com/2076-3921/9/2/77  status 200  matched 0  missing 5
citation checked  mdpi.com/2076-3921/9/2/77  status 200  matched 0  missing 9
format could not be filled, piece abandoned
```

Those pages render their text in JavaScript. The fetch succeeds, the verifier
reads navigation furniture, and it correctly concludes the source does not
support the claim. **A preferred source that cannot be verified is worse than a
general one that can**: it fails the piece rather than weakening it.

`doi.org` is gone — it resolves to whatever publisher happens to hold the paper.
PubMed stays, because its abstracts are server-rendered. And the researcher is
now told the constraint directly: the page is read as plain HTML, so prefer one
whose words are in the HTML.

A useful shape to remember: **a fix that improves one axis can fail the piece on
another**, and the only way to see it is to run the thing again straight after.

## §471-§472 · Three strays, and three people looking

**§471. `ps` could not find the workers that were taking half the jobs.**
Gotcha 13 already said two workers race; the check it gave does not find them,
because the pnpm wrapper and the tsx child have different command lines and
`pkill -f "tsx src/index.ts"` matches neither. Three native workers were running
while `ps` reported none — and only the container had the asset mount, so a
piece's images landed or did not depending on which worker claimed the job. That
read as a storage bug for an hour.

The database sees every worker whatever it is called:

```sql
select client_addr, count(*) from pg_stat_activity
 where datname = 'halyard' and application_name like 'halyard-worker%'
 group by 1;
```

`::1` is native, `127.0.0.1` is the container. Two rows means two workers.

**§472. The critic was one person.** *"A demanding art director"* — the right
stance for typography, composition and emphasis, and the wrong one for the two
questions that decide whether a post works:

- **Would anyone stop for this?** An art director judges a frame that has
  already been looked at. A viewer in a feed gives it a quarter of a second and
  is gone. Different judgements, and the second is the one that costs reach.
- **Would somebody who knows the subject wince?** A piece can be beautifully set
  and wrong, or beautifully set and trivial. Neither is visible to an eye
  trained on craft — and *"MYTH: rest steak 5 to 10 minutes"* passed every
  existing question.

Three stances in one call, grouped and named, told explicitly **not to average
them**: the value is that they disagree about the same frame. Findings carry
who objected, derived from the rule rather than taken from the reply, because a
model asked to label its own findings will mislabel some.

Their policies differ in a way worth stating. The scroller's findings all
**escalate** — a video that reads as a card with words on it is not fixed by
better words, and no retry loop can decide the subject was thin. Of the cook's
two, overstatement is a **rewrite** (a sentence written too strongly), while
"a competent cook already does this" escalates, because rewriting produces the
same obvious advice in new words.

## §473 · A corpus of real pieces, and what it caught first

Every rule here was written against a piece that went wrong and tested against a
sentence invented to trip it. That proves a rule *can* fire and nothing about
the two things that decide whether it is worth having: does it catch the real,
messier sentence, and **is it quiet on good work**.

The second is the one that matters. `retentionQC`'s own header says it — *"a
gate that fails everything is as useless as one that passes everything, and it
is worse, because the first gets switched off"* — and a rule can only be shown
to be quiet by running it over work that should pass. Unit tests never contain
any.

So `__fixtures__/realPieces.ts` holds **actual output**, verbatim, each entry
saying what is wrong with it or that nothing is, including rows written to the
standard the rules are meant to produce. A new rule must catch its own entry and
stay silent on every clean one. That is the bar that would have caught §466's
collision, where two rules between them left a short caption with no legal form:
each passed its own tests and nothing ran them together over a caption that was
fine.

**It corrected the hand critique on its first run.** The onion piece was
annotated `structure.caption_echoes_screen` — *"the caption restates tips one
and two"* — and the rule did not fire. Measured: 44% overlap against a 66% bar.
Reading it again, the rule is right and the annotation was wrong. The screen
says *chill the onion* and *use a sharp knife*; the caption says **why those
work**, which is a caption doing its own job and exactly what §450 asks for.

That is the argument for the whole file. Four pieces read by hand produced a
confident wrong call, and running every rule over the real text found it in one
pass.

## §474 · Reading the piece before it is made

`critic.ts` looks at **frames**, so it runs in `review_media` — after a render
costing minutes of compute, several image generations and a voiceover. That is
the right place for questions that need pixels: monotonous type, something under
the platform's buttons, a photograph that does not match the words.

It is the wrong place for everything else, and everything else turned out to be
most of it. Of the defects found by reading real output this session —

> a myth that was true · a concession that conceded nothing · a hook that
> answered its own question · "eggplant" and "aubergines" four seconds apart ·
> a caption ending on "Wikipedia, Sourdough" · not one caption that asked for
> anything

— **every one was visible in the text.** None needed a frame. All were found
after a render, because that is where the only critic lived.

Text is free to judge. `textCritic.ts` reads the written piece — the lines in
order and the caption under them — using the same three personas, and the frame
critic keeps the questions that genuinely need frames.

**Not a second copy gate.** `slopFilter` owns the rules that can be *stated* and
runs every time at no cost. This owns the judgements that cannot be stated:
whether a hook opens a gap or closes it, whether a concession concedes, whether
a myth is actually wrong. The prompt says so explicitly, because a critic that
drifts into spellchecking stops being read.

The policies split three ways, which is the useful part. Most are a **rewrite** —
they are about the words. Two are not: a myth that is not a misconception is the
*wrong subject*, and a piece with nothing at stake was thin before a word was
written. Rewriting either produces a better sentence about the same mistake, so
both escalate to a person.

And like the frame critic it may never pass anything. `examined` separates
*"read it and found nothing"* from *"never ran"*, because silence is not
approval.

## §475 · The critic, called

§474 built the text critic. This is the caller — without one it would have been
the eleventh entry in this file's *declared, never executed* column, which would
have been a particularly poor joke.

It runs after the caption is written and **before anything is rendered**. That
is the entire point: every question it asks is answerable from the words, so
asking here costs one call instead of a render, three image generations and a
voiceover.

**Never fatal, and never a pass.** A critic that could fail a piece would be a
model marking a model's work, which this codebase refuses everywhere else. A
critic whose outage stops production is worse than no critic. So it observes,
its verdict is stored on the piece, and the operator decides.

Failure is *named*, not swallowed. §412 is the standing lesson: the frame critic
returned HTTP 400 on every request for its entire existence while reporting "no
frames were available", because a caught error with a plausible message is
indistinguishable from a quiet success.

The Gallery shows it above the length panel, because it is the one to read
first — a piece a cook calls overstated is a different decision from one that is
nine seconds long. Each finding names **who objected**, since *"the cook winced
at this line"* is acted on differently from *"the composition is flat"*.

`examined` is what separates *"read it and found nothing"* from *"never ran"*.
The panel says so out loud, because a quiet critic must never read as approval.

## §476 · An opening the writer would not shorten

§454's rule-naming paid for itself on its first use. A caption failed three
times and the log finally said which rule:

> `structure.opening_line — Opening line is 18 words. Ceiling is 12.`

The rule is stated plainly in the writer's own brief — *"Opening line: twelve
words maximum. The hook is the first three to five words."* So this is not
§411's shape, where the writer discovered the house style one refusal at a time.
The brief and the gate agreed, the writer was told, and it wrote 18 anyway,
three times. §449 identifies that as the point where retries settle nothing.

It is also, often, not a writing problem. An 18-word opening usually contains a
clause boundary, and moving the full stop there produces a short hook and a
second sentence with **every word kept and nothing rephrased**. That is
copy-editing, which is what `repairCopy` is for, and it is the same operation
`splitLongLine` performs on a beat.

**The limit is the interesting part.** Splitting *"A, because B"* at the comma
produces *"Because B."* — a fragment, and a conspicuous one. A subordinating
conjunction or a relative pronoun binds its clause to the one before it, and
moving a full stop in front of it does not release it. So the repair splits only
where the tail can stand as a sentence, which makes it fire less often.

That is the right trade. What it declines is a sentence that genuinely needs a
writer, and declining says so by leaving the gate to refuse it — a repair that
produced fragments would be worse than the overrun it fixed.

## §477 · A local container is not a deployment, and the image cannot tell

The Dockerfile sets `NODE_ENV=production`, and `publicBaseUrl` refuses to
generate under it without a publicly reachable `HALYARD_PUBLIC_URL`. That guard
is right: a published post carrying a `localhost` link is a real and silent
failure, and no QC gate reads `link_url`.

It is wrong for `./scripts/halyard`, which runs the worker **locally** and
publishes nothing. Inheriting the flag meant the documented local setup could
not draft at all — every generate threw `PermanentJobFailure` after the research,
the writing and the text critic had all run, and wrote no row.

Overridden only for that local run, and *loudly*: the script says the variable
is unset and that published links will point nowhere until it is set. Where a
deployed web origin exists, the guard does its job again everywhere it should.

Worth noting how this surfaced. The text critic's verdict was **stored on two
pieces that then failed** — the critic ran, the piece died, and the finding
survived. That is the shape of a well-behaved observer: it did its job, said
what it saw, and had no opinion about whether the piece lived.

## §478 · Real motion, from somebody else's camera

Every video Halyard has produced is a stack of stills with a slow push. The
architecture expected footage from the first day — `real_footage` is a media
source, `footage` is a screenplay ground, `hasFootage` gates it — and nothing
ever supplied any, because the only source anyone imagined was the operator
filming something. `hasFootage` was `false` on every piece ever staged, and the
screenwriter was told, every time, *"never call for footage"*.

**Chosen: licensed stock b-roll (Pexels), as a media source with its own
provenance.** A clip of hands kneading dough under a card is the native grammar
of the medium; a real food account is made of exactly this. Pexels because its
licence permits commercial use without attribution, its library is large enough
that §444's rotation has something to rotate through, and its API filters by
portrait orientation — the only orientation short video needs.

**Rejected: generated video.** Animating our own still with an image-to-video
model keeps the subject exact and *looks generated*, which is the one quality
the operator has asked this system never to have. Rejected: Wikimedia Commons,
which needs no key — its licences are mixed and several require attribution a
social post cannot carry.

Three rules, all in code:

- **It is illustration.** `licensed` provenance, `canEvidence: false`. The media
  director refuses it for `demo`, `proof`, `before`, `after`, `change` exactly
  as it refuses a generated still, and `footageForBeats` refuses a subject that
  names the product before any search runs — somebody else's kitchen cannot
  contain the software, however good the search phrase.
- **Two moving grounds, two gates.** `hasFootage` used to stand for both
  `footage` and `product_capture`; with stock, the first is true while the
  second is not. `checkScreenplay` now reads `hasProductCapture` separately, and
  a footage scene with no `groundSubject` is refused as
  `footage_without_subject` — a scene nobody can fill would otherwise fall
  silently back to a photograph, a decision the screenplay did not make.
- **The clip travels as a file, not as props.** A render row holding four
  base64 images was the thing §407 avoided; a six-second clip is fifty times
  larger. The worker stores it as an asset (`kind: 'footage'`, tagged
  `pexels:<id>` for rotation) and `render.ts` stages it into the bundle's
  `public/` at render time, the way §246 stages a capture. A beat longer than
  its clip loops rather than freezing; the client ranks clips long enough to
  cover the beat first so it rarely has to.

The screenwriter decides *which* lines want motion: it is told that footage is
for a line about something happening — kneading, pouring, sizzling — and a
photograph for a thing at rest. That is perception. Everything above is the
decision.

**Verified by rendering, not by the type system.** `scripts/preview-footage.ts`
renders the same beat on a still and on a clip under a `hold` and measures the
luma delta between the beat's first and last frame: still 2.25, clip 35.15. The
first probe, `testsrc2`, measured 3.13 while visibly playing — a colour chart
with one moving bar is nearly a still to a whole-frame mean. The script says so.

**What is not done.** No key is set, so no piece has carried real footage yet;
without `PEXELS_API_KEY` the pipeline is exactly what it was, and the screenplay
is told so honestly. The gallery's *What the frame does* reads a `grounds`
record beside the length decision — moving, photographed, flat, and the reason
each footage request was declined — so a slideshow can be told apart from a
choice, a missing key, and an empty search without opening the worker's log.

## §479 · A refusal test that can reach the network is not a refusal test

Running the suite the way gotcha 12 says to — env file sourced, so the
database suites run — failed four tests that pass in a bare shell. Three
speech-client tests titled *"refuses without a key"* and one capability probe
titled *"a probe that cannot run"* had all made **real requests** and been
refused with a 401, because the clients fall back to the environment when an
option is absent and the sourced file supplies the real credential.

The fallback is right: production wants `ELEVENLABS_API_KEY` from the
environment. The tests were wrong: "without a key" has to mean *no credential
anywhere*, and a test that only holds in an empty environment holds by
accident. Each now strips the credential for its own duration and restores it.

Two things worth keeping from this. The full-with-database run is the honest
run, and it is the one that found these; a suite that is green only in the
environment nobody develops in is measuring the wrong thing. And a test that
silently depends on the absence of something is the same defect as code that
does — §254's shape, in the tests.

## §480 · Speed exists now, and it was the lever every pacing failure needed

The voice director's file said ElevenLabs exposes no speed control, which was
true when it was written. Every format video since Aug 31 read at **94–137
words a minute** against a 140–175 gate; the correction loop then rewrote
scripts that were fine, because rewriting was the only lever the policy knew.

Verified live before changing anything: the same sentence took 5.02s at
`voice_settings.speed` 1.0 and 4.21s at 1.2. The voice is a slow reader, so
speed is now directed per energy (calm 1.12 … urgent 1.2) alongside stability,
and the pacing gate measures the result as it always did. The rule was right
and the world moved underneath it — §254's shape, and the reason the header of
that file now says when it was last checked.

## §481 · What a post is about is what was asked for, not its hashtags

The coherence gate failed *story* on the first tips piece: *"the post is about
freshherbstorage, cilantrostorage, parsleystorage, basilstorage, and none of it
appears in any frame"* — over six frames of herbs. `keyTermsFor` took hashtags
first, on the reasoning that they were the operator's own summary. Since the
hashtag brief asked for specificity they are generated compounds, and a
compound is a term no frame description will ever contain.

The subject the operator typed (or the idea's title) is now persisted on the
piece as `generation_meta.subject` and read first, stripped to its content
words; the title is the fallback; hashtags are used only when nothing else
exists and only when short enough to be one word. And a plural in the
expectation now finds its singular in the description — *herbs* matches *six
potted herb plants* — because a gate that fails story on the letter *s* is not
measuring story.

## §482 · A caption written as notes, and the rule that could not fire

Told never to restate the on-screen lines, the writer produced four fragments,
one cryptic aside per tip — *"Dry leaves last longer / The inch is for cut
stems / Leaf moisture is the weak link / Basil is the fridge exception"* —
concrete, and unreadable: four hooks and no post. The prompt now says what to
do instead of what not to: one sentence that gives a reason to watch, at most
one more thing, an invitation, whole sentences. `structure.fragment_stack`
refuses three or more short lines with no sentence over eight words among
them, and the caption is in the corpus.

The corpus then found a bug older than the rule. `slopFilter` partitioned
`errors` a hundred and seventy lines before its last rule ran, so **every
error-severity rule added after that point was pushed, counted nowhere and
returned as a pass**. The new rule was the first such rule. Partition moved to
after the last rule. This is what the corpus is for: the rule was written from
the defect, and the defect still passed.

## §483 · A line is read inside its piece

The close of the tips piece — *"Most important: dry leaves"* — was photographed
as dead autumn foliage. Beautiful, and the opposite of the point: in a piece
about keeping herbs fresh it means herb leaves patted dry. The subject agent
was given the line alone and answered the homonym. It now also gets what the
piece is about and is told that the thing it names belongs to that piece's
world: *"stock"* in a soup piece is a pot of broth, not a shelf of tins. This
is the cook persona's exact complaint, caught one stage earlier than the critic
that would have had to fail the render.

## §484 · The opening slot is spoken

*"Keep Herbs Alive Two Weeks"* is what a writer produces for a slot named
`title`, and it went to the synthesiser as the first thing said, with no full
stop, so the voiceover record read *"Keep Herbs Alive Two Weeks Trim the
stems…"*. Two fixes. `format.headline_case` refuses Title Case on the slot
that opens a piece — nobody says a headline — and the tips brief now says the
title is the first thing heard. And `joinSpoken` closes every narration line
that does not end a sentence before the lines become the script the audio
gate transcribes against, so a seam between lines is never counted as a
mispronunciation.

## §485 · A launcher that kills first and checks second

`./scripts/halyard --worker` frees port 3200 and then `exec`s `pnpm` — and in a
shell without nvm on `PATH` the second step died with `pnpm: not found`, having
already killed the running web app. Twice in one session the operator-path
test then failed against nothing, which reads as the app crashing. The script
now finds `pnpm` the way it already finds Postgres (under `~/.nvm`, then
Homebrew) and refuses, before stopping anything, if it cannot. Same rule as
§477: a dev launcher's failures should be loud and should leave the world as
it found it.

## §486 · A written number on a slot the render numbers

The second tips render read *"1 · 1. Trim a half inch off stems"* — the
numeral badge the composition draws for every repeating slot, and the "1." the
writer put in the text — and the voice said "one." before each tip. A writer
asked for five tips numbers them. That is transcription, not judgement, so it
is a `repairDraft` repair (§287's line): the leading ordinal is stripped from
any slot the format repeats, and reported. "1 leaf can spoil the bunch" on a
non-repeating slot is a quantity and is left alone.

## §487 · Pacing is a property of speech

§480 made the voice read 16% faster and the pacing gate moved from 127 to 131
words a minute. It was dividing the script by the **whole mix** — and a format
piece places each line on the composition's clock, so a thirty-second mix
holds twenty seconds of speech and ten of designed silence. A faster read only
widened the gaps; the gate could not be passed by the thing it was asking for.

`tts` already measured every placed line's voiced duration. The probe now
carries the sum, pacing is measured over it, and the silence share is reported
beside the number rather than folded into it — because a viewer hears the
speech rate and sees the gaps, and they are two different complaints. Whether
ten seconds of silence in thirty is *too much* is a retention question the
beat clock already answers (§438, §449); it is not a pacing failure.

## §488 · A correction that rewrites the voice away from the screen

The third tips render went into a loop: tts, review, correct, tts, review,
correct. `rewrite_vo_script` had fired — the first run had *refused* it, on the
"too slow" branch — and it rewrote `vo_script` into freeform prose ("Your herbs
need room to breathe…") and cleared the asset. `tts` then did what it does for
a format piece: spoke the unchanged `vo_lines`, aligned the captions to the
**new** script, and handed the gate a transcript of the old words against the
new ones. WER 96.5%, and a piece whose captions disagree with its own audio.

The applier was written for a freeform voiceover, before §306 made a format's
narration *be* its written slots. It now checks for placed lines first and
escalates: whatever the audio defect, the words are the slots' and only the
slots can change them. Its "no speed control" branch was also stale since
§480 and now says what is true — the voice is already at its directed speed,
and going past that is a person's call.

What the numbers actually said, once measured over speech rather than the
mix: the voice spoke at 139 wpm at speed 1.0 and 167 at 1.16. §480 stands;
§487's measurement is what made it legible.

## §489 · Production found its own drift, and the gate held

The operator reported *"Application error"* on the live gallery. The Vercel
log said `column rr.treatment does not exist`: the deployed build reads a
column from migration 0071 and production's schema stops at 0070 — the remote
history holds four consolidated stamps from 30 August and none of the repo's
numbered files, so nothing ever said which side was behind.

Diagnosed to the column with `supabase db dump --linked`, a data backup taken,
the five missing files read and confirmed idempotent, and the exact procedure
written into `docs/DEPLOY.md`. The apply itself — a production-database write
— was refused by the session's permission gate, and that refusal is correct:
this database is the token store for six brand accounts, and "the agent fixed
production" is not a sentence anybody should read after the fact.

Two rules from it. **`/settings/health` shows the build; nothing shows the
schema.** The readiness page should compare the highest local migration with
the remote history, so drift is a red row rather than a 500. And **main is 84
commits ahead of origin** with a rule in the deploy doc that says never deploy
ahead of the schema — so the push waits on step 2 of that procedure.

## §490 · The read was never slow

§480 raised every voice speed above 1.0 because the pacing gate read 127 words
a minute. That was the script over the whole mix (§487). Once the gate measured
over the voiced seconds, the fourth tips render read **214 wpm** — and the
same sentence, synthesised at 1.0 and silence-trimmed, articulates at 220.
Four measurements of one voice:

| over | wpm | what it means |
|---|---|---|
| the mix | 127 | designed silences counted as slow speech |
| whisper's caption spans | 139 | words stretched across gaps |
| clip durations | 179 | speech with its own pauses — what the gate reads now |
| silence-trimmed span | 220 | pure articulation |

The band is 140–175 and the honest measure puts this voice at its top at
speed 1.0. So calm is 0.9, warm 0.95, bright 1.0, urgent 1.05 — the lever is
real and stays; the direction reverses. The rule worth keeping is the one
§487 found: a number is only a measurement of the thing it is divided by.

## §491 · A provider that cannot pay is not a fallback

OpenAI's credits ran out in the middle of photographing the fourth tips
piece. The image client threw a generic error, `generateHeroImage` returned
null — its documented behaviour for "an outage must not take the run down" —
and the loop asked three more times. Six of nine beats fell back to the hero
image: one photograph behind four text changes, §407's defect back as a
default. Then `review_media` died on the same 429 after two attempts, and the
piece sat in the approval queue with every media gate unmeasured. The
`grounds` record said *3 photographed, 6 flat*; nothing acted on it.

Two refusals look alike and mean different things. A timeout or a 503 is
about the call, and falling back is right. A 401, 402, 403, or a 429 whose
body says credits or quota, is about the *account*: the next call and the
next piece get the same answer. `ProviderUnavailable` carries that verdict
in code (`refusalIsExhausted`), the image and vision clients raise it, and
each caller does the honest thing: `generateHeroImage` rethrows it,
`photographBeats` stops at it, `generate` fails the piece with the reason,
and `review_media` fails the piece instead of dying with it in the queue.
The rule the operator gave for fallbacks — *sometimes it is better to send
the error* — applied to the one place it had not been.

## §492 · Schema drift is a red row, not a digest

§489's lesson made concrete. `SCHEMA_EXPECTATIONS` lists the columns this
build reads that a deployed database could plausibly lack, each with the
migration that adds it; the readiness page asks `information_schema` for
them and shows *"The database has every column this build reads"* — a red
row naming the file to apply when one is missing, a warning (never a pass)
when the database could not be asked. A test keeps every entry honest
against the migration it cites. Add a row when a migration adds a hot-path
column; drop it once no deployed database could predate it.

## §493 · When every provider has said no, say so once

Both model accounts ran out on the same afternoon. `LLM_PROVIDER=openai`
was already set and §398's fallback client already existed, so a generate
asked OpenAI ("no credits remaining", 429), fell back to Anthropic ("credit
balance is too low", **400**), and failed — then retried the whole thing
twice more, and `generate_concepts` did the same, and every scheduled job
after them would have too. The row an operator reads showed only the last
vendor's 400.

§491's vocabulary now reaches the LLM clients and the poller. Anthropic's
SDK error and OpenAI's response are typed with `refusalIsExhausted`, which
learned that a 400 whose body says *credit* is the account; the fallback
client raises one exhausted error naming every provider when all of them
refused that way; the poller treats an exhausted refusal as permanent for
any job kind; and ElevenLabs gets the same treatment. The queue stops on
the first attempt with *"fund one and the queue resumes on its own"*, which
is true — nothing is marked failed that a topped-up account would not fix.

## §494 · Twenty dollars, and the ledger said three

The operator read a billing page: ~$20 in twelve hours. `agent_runs` — the
only record of spend — said $2.29 for the day. The difference was **eighty
images** on `gpt-image-1` with no `quality` sent, so the provider chose
*auto*, which resolves to *high*: about $0.25 a portrait image against the
$0.04 constant the code logged. Testing multiplied it (six re-runs of one
herbs subject bought forty pictures of herbs in jars), but the multiplier
was an unrecorded price, not the model calls.

Five changes, in the order they matter:

1. **Every paid call is in the ledger.** Images, the frame describer, the
   critic and the voice now write `agent_runs` rows like model calls, with
   units in `output_ref` and estimates marked. `content_item_costs` sums a
   piece; the gallery card shows it; the detail page breaks it down by who
   spent it. The generate job is remembered on the piece as
   `generation_meta.jobId` so its calls attribute too.
2. **Image quality is `medium`, explicitly, and priced by quality and size.**
   A 9:16 social frame covers-and-crops the picture under type and a scrim;
   medium is indistinguishable there and a quarter of the price.
3. **A photograph of a subject is reused before another is bought** —
   least-recently-used within thirty days, per product. Re-runs of a subject
   now cost the voice and the words, not the pictures.
4. **A daily budget** (`settings.daily_budget_usd`, default $5). Paid job
   kinds wait for five past midnight once the ledger passes it — paused, not
   failed, and never publishing. The readiness page and the system page say
   so; the budget is raised knowingly, in one field.
5. **Concept batches are bounded to three a day.** Every generate enqueued
   one and every test re-run made a new idea: thirty-eight strategy-grade
   calls a day to concepts nobody opened.

Targets written into `docs/PLAN.md`: under $0.60 per finished short video,
under $5 a day unless raised. The rule: a price the code does not record is
a price the operator discovers.

## §495 · Two faults wearing one symptom

The live gallery threw *"Application error"*. §489 found the schema behind and
that was true — but applying the migrations and pushing 95 commits did not
fix it, because **every deploy since at least 31 August had failed**. The
project's Root Directory was `.`, so Vercel looked for Next.js in the
monorepo root and refused: *"No Next.js version detected"*. Production was
serving a build from before the schema drift began, which is why the drift
was visible at all.

Fixed both: Root Directory set to `apps/web` (via the projects API, since it
is a dashboard setting), then a redeploy of the failed build — ready in two
minutes, `/gallery` now 200 and asking for a sign-in.

The lesson is about diagnosis, not either fault. A 500 on one route made the
schema the obvious suspect and it *was* a real defect; the deploy pipeline
being silently broken for two days was a second one, invisible because a
failed deploy leaves the previous build serving happily. `/master/system`
shows the running build; nothing showed that the *last three deploys had
failed*. Worth a readiness row: the newest deployment's state, beside the
schema row §492 added.

## §496 · Three defects the first funded run showed

One tips piece, $0.42, read frame by frame. What it proved and what it found.

**Proved.** The ledger works end to end: nineteen calls, three images at
medium ($0.063 each), one photograph reused instead of bought, voice and
vision recorded, and the gallery card showing the total. The caption came out
as a person would write it — *"One inch. Not more."* then one real detail and
a question — and copy passed with zero flags, coherence passed *"showing
herbs"*. Before today the same piece cost about $1.20.

**Found, and fixed:**

1. **Reuse could hand a piece its own picture twice.** Reuse matches on
   subject and two beats of one piece often share one, so the second beat
   would get the first beat's exact photograph — §407's defect arriving
   through the door built to save money. Reuse now excludes assets this piece
   is already showing.
2. **Speed was being set by hand, twice, against numbers measured over
   different things.** It is derived now: one measured constant
   (`ARTICULATION_WPM_AT_1 = 194`, this voice at speed 1.0 over voiced
   seconds), a target rate per energy inside the 140–175 band, and the speed
   is the ratio. A test asserts every energy lands inside the gate. When the
   voice changes, one number changes.
3. **A pacing miss killed a format piece.** §488 rightly refuses to rewrite
   slot-derived narration, so `audio.pacing` had no correction and the piece
   failed at 184 wpm. But the *rate* is not the words: the corrector now
   scales the synthesis speed by the ratio of the target to the measured rate
   and re-synthesises — one TTS call, no model call, the screen and the voice
   still saying the same thing. It escalates only when the API's own range is
   exhausted, and only for pacing; every other audio defect still refuses.

## §497 · Connections, on one screen, with the buttons on it

The operator's words: *"its so confusing and hidden right now and the ui is
bad at this. i want simple place i go to, see the connections, tells me active
or not but i have option to reconnect it and to disconnect."*

They were right, and the shape of the failure is worth recording. `/master`
showed a full card for every account that **had** a credential and collapsed
the rest into a list with nothing to click — so the five platforms that were
not connected, which is the whole reason anyone opens the page, offered
nothing. Connecting happened at a URL nothing linked to
(`/api/oauth/<platform>/start`). Reconnecting had no button anywhere.
`disconnectAccount` existed, was tested, and had no caller. The screen was
built around the accounts that were *interesting* rather than the ones that
needed work.

Now: one row per account, the same shape in every state — lamp, platform,
handle, one sentence of what is true, and the buttons that change it. The
words and which buttons are honest come from `connectionView` in core, so
every state is covered by a test rather than by clicking: connected, drafts
only behind a review, expired, failing, never connected, and marked past
review with no credential at all (gotcha 5, which this row finally says out
loud — *"a review is not a connection"*).

The rule the screen keeps: **never offer a button that cannot work.** Five of
seven platforms have no developer app registered, so their OAuth start answers
with a JSON error. Those rows say which variables are missing instead.

Also: `/connections` and `/accounts` redirect here, because those are the
words somebody types.

## §498 · The console was set in the font it replaced

§382 named three faces for the studio — Bricolage Grotesque, IBM Plex Sans,
JetBrains Mono — and every component asks for them by class. But `body` still
resolved to `--font-sans`, which is Inter, the face the studio had replaced.
So all the *unclassed* text on every screen — paragraphs, list items, form
labels, most of what an operator actually reads — was Inter, sitting beside
headings in Bricolage. Two families that were never chosen together, on every
page, for a whole migration. `body` now takes `--font-body`, plus the
`-0.005em` of tracking Plex wants at these sizes. `DESIGN_SYSTEM.md` had also
still documented the old pair, and now documents what actually renders.

## §499 · What the docs said, checked against what we send

Read the six platforms' current developer documentation rather than trusting
the constants. Three things came back:

1. **X's posting scopes were incomplete.** `media.write` is now its own scope
   and we did not request it. The grant would have succeeded, text posts would
   have succeeded, and the first post carrying a rendered image — which is
   nearly every post this system makes — would have failed at upload, after
   the operator had already connected. Added.
2. **`registrationFor` covered seven platforms and was rendered nowhere.** The
   dashboard path, the exact callback URL to paste, and the settings that make
   a grant work all existed in `oauthRegistration.ts`, tested, unreachable —
   the same *declared, tested, never executed* shape as §478's footage ground.
   It is now the "What this platform needs" block on the row that needs it,
   with the callback URL derived from where the app actually answers so the
   value on screen is the one that will work.
3. **The review-gate table was already right**, including the two false
   successes worth naming: Pinterest Trial makes every pin sandbox-only and
   TikTok pre-audit forces `SELF_ONLY`. Both return a 200 from a publish. The
   sidebar badge deliberately does **not** count these — it counts credentials
   that *died*, because a badge that never clears stops being read.

## §500 · A check that cannot be made is not a check that failed

The operator connected Threads, the dashboard showed all four permissions
granted, and Halyard's self-test said *"missing threads_basic,
threads_content_publish, threads_manage_replies, threads_manage_insights"* —
every scope it had asked for. There was nothing to fix, because nothing was
wrong.

Threads' token responses carry no `scope` field at all: not the
authorization-code exchange, not the `th_exchange_token` upgrade, not the
refresh. §180 had already noticed half of this and fell back to the short
exchange's scopes, which are also absent, so a fully authorised account stored
`scopes: []`. The self-test then read an empty list as *every required scope
missing* and failed a working credential. Production confirms the reading:
Instagram, TikTok, X and YouTube all report their scopes and all pass;
Threads reports none and was the only failure.

Two fixes, and the second is the general one.

- **The refresh keeps what it knew.** `th_refresh_token` returns no scope
  either, so every refresh erased whatever the exchange had recorded — §180's
  door, one method along. A response that says nothing no longer overwrites
  something.
- **An unmeasurable check reports itself as unmeasured.** A provider that
  reports a set can be checked against it; a provider that reports nothing
  cannot be checked at all, and saying so is not the same as passing. The
  check carries `unmeasured`, the summary says *"1 check not measured: scopes
  granted"*, and the detail names what Halyard asked for so the operator can
  compare it against the dashboard themselves. The live read — which the file
  already called "the check that actually proves the credential" — decides.

This is gotcha 6 inverted. That rule says a skipped gate is not a passed gate;
this is the other direction, an unrunnable check reported as a failed one, and
it is worse, because it sends somebody to fix a thing that is already right.
Blast radius checked: Threads' adapter does not gate on stored scopes, and
Instagram and TikTok, which do, receive theirs.

## §501–§503 · The first live footage run, and what it taught

`PEXELS_API_KEY` went in and a tips piece about searing a steak went through.
Three things came back, in the order they matter.

**The brief works.** The screenwriter asked for `ground: "footage"` on **eight
of eight** beats — every line of a tips piece is an instruction, and every
instruction is something happening. That is the §478 guidance landing exactly
as written. It is also the part that would fail silently if it were ever
deleted, so §501 asserts the sentences reach the model: remove them and
nothing errors, the model simply stops asking, and the pipeline returns to
stills with every test still green.

**Postgres refused all eight clips.** The code wrote `kind: 'footage'`;
`assets_kind_check` has never had that word and has always had `broll`, which
nothing wrote. Gotcha 1 in another table — a list kept in TypeScript and in
SQL, agreeing until the first insert. §502 uses the kind the schema has, and a
test now reads the constraint out of the migrations and checks it against
every kind `uploadAsset` is called with. Its first version read a *different*
table's `kind` check and confidently reported that `audio` would be refused,
which is why it now asserts it found `generated` and `broll` before believing
anything else it says.

**Eight moving beats is not the goal.** Filling from the front gives a piece
that moves for fifteen seconds and then stops dead; filling all eight is its
own monotony with nothing to cut against. §503 always films the opening —
on a completion-ranked platform the first second is the whole job — and spaces
the remaining clips through the piece. A still between two clips is
punctuation, which is §444's argument one layer up.

The grounds record earned its place here: the gallery said *asked 8, got 0,
four refused by the constraint and four past the cap*, which is the entire
diagnosis without opening a log.

## §504 · A video ground needs longer than a still does

The first piece to actually carry footage rendered its beats and then died at
frame 240: *"Timeout (30000ms) exceeded rendering the component… Fetching
http://localhost"*. Remotion's default `delayRender` timeout is thirty
seconds, which is generous for a base64 image and short for four 1080×1920
clips being fetched from the bundle's own server and decoded at once. Raised
to three minutes for every render, because a hung fetch and a slow one are
indistinguishable inside a minute, and the job's own timeout is the real bound
on a stuck render.

**Rejected, and worth recording:** taking a smaller Pexels rendition to make
the decode cheaper. The frame is 1080 wide, the next size down is 540, and a
2× upscale is visibly soft behind type — the render was slow because the
timeout was wrong, not because the file was big, and picture quality is not
the thing to trade for it. The test that caught this was the one asserting the
client never takes the 4K master; it started failing the other way, which is
what a bound written from both sides is for.

## §505 · When the clip moves, the camera holds

The first piece with real footage passed its critic, its copy gate and — at
142 words a minute, which is §496's derivation landing inside the band on the
first try — its audio. The creative gate raised one warning worth acting on:
*"Every beat moves."*

It was right for a reason it could not see. Two of the four footage beats had
been given a `cut` camera move on top of a clip that was already moving, which
is two motions fighting and the clearest mark of an amateur edit. The
screenwriter now knows: **a footage scene already moves, so its camera usually
holds**; `push_in`, `drift` and `cut` are for the photographs, where the camera
is the only thing that can move.

And the gate now counts what a viewer sees rather than what the camera was
told to do. `creative.no_motion` and `creative.constant_motion` counted camera
moves and entrances, which was the whole story while every ground was a still.
A beat carrying footage moves whatever its camera does — so counting the
camera alone would call the *best-composed* footage beat motionless, and read
a piece that never stops moving as restful. Both rules now include footage in
the count, which is the same correction §487 made to pacing: a measurement is
only as good as the thing it is divided by.

## §506 · Every worker image ever built carried the env file

`apps/worker/Dockerfile` does `COPY apps/worker/ apps/worker/` and the repo had
no `.dockerignore`, so `apps/worker/.env` — which `scripts/env-sync` writes with
every credential this system holds — went into a layer of every image, where it
survives in the history whatever a later step removes. The container has never
needed it: it takes its environment from `docker run --env-file` locally and
from Railway's own variables in production.

Found while looking at what a `railway up` would upload, which was the second
finding: with no ignore file the build context was **1.8 GB** — `.git`,
`node_modules`, `dev-assets` and `.render-output` — none of it used by a
Dockerfile that installs its own dependencies from the lockfile. So the ignore
file fixes a secret leak and a cache that could never hit, in the same four
lines.

Verified by building and looking inside: no `.env` in the image, and the
§503 code present.

**And Railway reads its own ignore file.** `railway up` refused the first
upload with a Cloudflare **413 Payload Too Large** — the uploader honours
`.railwayignore`, not `.dockerignore`, so both exist and say the same thing.
Railway is not connected to GitHub here: it deploys whatever `railway up`
sends, which is why `railway redeploy` had faithfully rebuilt the source from
30 August and why production had been three days behind every push.

## §507 · A piece refused before it existed left no trace

The first carousel ever sent from the Floor — `myth_fact` on Instagram,
"Searing meat does not seal in juices" — produced nothing. Not a failure:
the researcher kept two facts, rejected Cook's Illustrated because only 42% of
the claim's terms appeared on the page, and the format was then refused three
times for `format.uncited_claim`. That is the citation rule working exactly as
gotcha 9 demands.

The defect is what the operator saw: **silence**. The refusal happens *before*
the content item is inserted, so `disownPartialItem` had no row to mark,
nothing appeared in the Gallery, no notification was written, and the job
finished `done`. A run that spends a research pass and three writing attempts
and then says nothing is indistinguishable from a broken button — and the
reason existed the whole time, in `job_events`, which is a developer's surface.

So a refused format now writes a `generation_refused` notification naming the
subject, the attempts and the rule, deduped per idea and format. Two smaller
things fell out of it:

- **`FormatRejectedError` did not name the format it refused**, so the handler
  that most needed it could not reach it. It carries `formatId` now.
- **A third table with two lists.** `notifications_kind_check` is the same
  shape as `jobs_kind_check` (gotcha 1) and `assets_kind_check` (§502): a kind
  added in code without a migration typechecks and fails at the first insert —
  and for notifications that means a message nobody receives about a failure
  nobody sees. Migration 0077 adds the kind, and a test reads the constraint
  and checks it against every kind the code writes. Its first version reported
  `comment` and `social_account` as refused, which are `entity_type` values
  three columns along; it now reads the kind position only, and asserts that
  it does.

## §508 · The carousel channel could never run

`carousel_6` was written, enabled, given a slide builder for eleven formats,
wired into `generate`, and had rendered **zero times**. The first carousel ever
sent from the Floor produced a caption, a cost of $0.18 and no slides at all.

The branch was nested inside `if (artifact && stillIsAboutThisPiece)` — a
question about whether to draw a still card *of the product*. A carousel built
from a format's written slots needs neither an artifact nor a product-shaped
format: `tips`, `myth_fact` and `comparison` all declare `carousel` in the
catalogue, all have slide builders, and none of them is about the artifact. So
the only formats that could reach the branch were `transformation` and
`recipe`, which are exactly the two that use the artifact deck it already had.
The whole format-driven carousel path — §281's work — was unreachable from the
day it was written.

Moved out to sit beside the video branch, where the question it asks is the
one it answers: *is this post a carousel, and is the template enabled*. Two
things follow from being outside the gate:

- **The artifact deck is now the fallback, not the starting point.** `artifact`
  is legitimately null out here, so the format's own deck is built first and
  `carouselProps` answers only when nothing was written.
- **A deck with no slides refuses loudly.** Zero slides on a carousel post is
  the exact silence this section exists to end, and a plausible empty render
  is how it would stay hidden for another two hundred decisions.

The lesson is the one §478 and §499 already taught, on a third piece of the
system: a feature can be declared, typed, tested and enabled, and still have
no path that reaches it. What found this was running it once and looking at
what came out.

## §509–§511 · What the first carousel actually looked like

Seven slides rendered for $0.11, which is a sixth of a video. Then I looked at
them, and three things were wrong.

**§509. The numbers a reader counts were off by one.** The `numbered` layout
drew `index` — the slide's position in the deck — so the first tip printed
**02**, because a title slide came before it. Nobody counting tips ever saw a
01. A `FormatSlide` now carries its own `ordinal`, set by the builder that
knows which tip this is, and the layout prefers it. The recipe method steps had
the same bug and the same fix.

**§511. A layout that could not draw the picture it was handed.** Only
`photo_lead` and `photo_overlay` render `imageDataUri`; the other five ignore
it. The worker deliberately attaches the hero photograph to slide one — the
slide that has to stop a scroll — and `tipsSlides` pins that slide to
`statement`. So the image was chosen, read out of storage, inlined as a data
URI and silently dropped, and the opening slide published as type on a flat
cream ground with two thirds of it empty. A slide carrying a picture now uses a
layout that draws one, the same way a slide carrying a screenshot already
forced `editorial`. What a slide *carries* decides the composition, because a
picture nobody can see is worse than a picture nobody asked for.

**§510. A type import across a package line broke a build.** §494's budget
guard imported `JobKind` from `@halyard/db`, which `@halyard/core` does not
depend on, so `@halyard/render` — which reaches that file through the core
barrel — failed to typecheck. The kind is a plain string there now, and a test
reads `JOB_KINDS` out of the db package's source to prove every paid kind is a
real one. Scraping the SQL was tried first and found an outdated
`jobs_kind_check`: the constraint has been rewritten three times, so a regex
lands on whichever definition it meets, which is how a test can be confidently
wrong.

## §512 · Sixty percent empty is not restraint

With §509 and §511 fixed, the carousel read correctly — the opening slide
carried its photograph, the tips counted from 01 — and each tip slide still
had a numeral and two lines of type in the top third of a 4:5 frame above
sixty percent bare cream. That reads as a slide that failed to load, not as
minimalism.

The cause was a decision that stopped being right when its input changed.
§423 top-anchored the `numbered` layout so the numeral leads, which is correct
*when a body flows down from it* — and a tips carousel gives each slide one
instruction and no body at all. The `statement` layout centres for exactly
this reason and its slides look finished; slide seven of the same deck proves
it. So `numbered` centres when there is nothing under the headline and keeps
its top anchor when there is.

Worth noting how the test found its own bug first: it read `justifyContent`
off the outer frame, which is always `space-between` because that is what
holds the wordmark against the base, and reported `center` missing on a slide
that was centred correctly. It now reads the content column — the child with
`flexGrow` — and says so, because a test that measures the wrong node is a
confident wrong answer, the same failure §502 and §510 each produced once.

## §513 · What cannot publish is refused before it is written

The first Pinterest pin ever attempted was refused, correctly: *"This
Pinterest account has no boards. Every pin needs one."* `board_id` is required
by every API that files a pin, and a queue full of pins that cannot publish is
worse than an empty one.

It refused **after** the research pass and a full format fill, having spent
about five cents to learn something knowable before a word was written. The
routing itself genuinely needs the draft — a board is matched by the piece's
own tags — but *whether the account has any board at all* does not. Only the
empty case is hoisted; a board that exists and matches nothing is still a
routing decision.

This is §494's shape again, one guard along: the backlog check had to be
lifted above the credit spend for the same reason. The rule that keeps
falling out: **a precondition that does not depend on the work belongs before
the work.**

Worth recording what the run also proved. The RecipeFix connector is *not*
broken — `adapt_recipe` returns a valid adaptation, so the note carried in
STATUS since 31 August is stale. Five enabled templates that have never drawn
(`transformation_diff_1x1`, `scaling_math`, `SubstitutionExplainer`,
`ScalingMath`, and the `transformation` format itself) are gated on an
artifact, and that gate is open.

## §514 · The subject was a seed, not a request

`transformation` had never rendered. With the connector proved working (§513)
it rendered on the first try — six carousel slides and a chef-note card for
$0.22, and the opening slide is the best thing this system has produced: a
full-bleed photograph of the dish with the headline over it.

Of the wrong dish. Asked for *"Making classic shortcrust pastry dairy-free"*,
it adapted **Easy Baked Ziti**.

`chooseSample` picked from the Discover catalogue with
`pool[stableIndex(spec.intent, pool.length)]` — it hashed the operator's words
to an index. So the subject did decide, deterministically and arbitrarily, and
the same subject would pick ziti every time. That is worse than a random
choice, because it looks deliberate: everything downstream — the copy, the
photograph, the caption — was coherent and about a dish nobody asked for.

The catalogue carries titles, so the words can be matched rather than hashed.
Best content-word overlap wins; the stable hash still breaks ties and still
decides outright when the overlap is zero, which is the common case for a
generic intent and is when spreading across the catalogue is right. `attempt`
still walks past a candidate that could not be scraped (§148).

Two details the tests pin down: the words every recipe title shares —
*classic*, *easy*, *free*, *recipe* — are stopwords, or they would match
everything; and a shared prefix is not a shared word, so *pastry* must not
match *pasta*. The first version of one expectation was wrong rather than the
code, which is its own small reminder to check which one is lying.

## §515 · The catalogue cannot conjure what it does not have

§514 made the operator's subject choose the recipe by matching its words
against the Discover catalogue's titles. Re-running the same request produced
baked ziti again — and this time correctly, because the catalogue holds
twenty-four recipes and **not one of them is a pastry**. Best overlap was zero
everywhere, so the stable hash decided, which is exactly what it is for.

The behaviour was right and the outcome was still wrong. The operator asked
for shortcrust pastry and got a well-made carousel about baked ziti with
nothing anywhere saying why.

Not a refusal — a generic subject ("something for the weekend") legitimately
matches nothing and should still produce a piece. A **disclosure**: when the
subject names something specific and no catalogue title shares a word with it,
the piece records `subject_unmatched` and the gallery leads with *"This is not
what you asked for"*, naming both the request and what was adapted instead.

The distinction that makes it work is cheap: a subject with content words is
asking for something, and a subject without them is not. `titleMatchScore`
against itself answers that in one call.

The pattern this closes is the one running everything today: the system was
never lying, it just was not saying. §507's refused format, §513's boardless
pin and this all end the same way — the machine knew, and the person did not.

## §516 · The catalogue is one week wide; the product's search is not

The operator's objection was the right one: *"i thought we had a smart AI
system — shouldn't it recognise and use websites from online?"*

It can, and it already could. `search_recipes(query, dietary, page)` is on the
RecipeFix connector, finds real recipes with real source URLs from across the
web, and **had never been called by anything**. `chooseSample` only ever read
`get_discover_recipes`, twenty-four entries for the current week — so a
request for shortcrust pastry fell to §514's hash and adapted baked ziti while
a search for those exact words returns *"Shortcrust Pastry – dairy free"* with
a URL, and `adapt_recipe` has always taken a `url`.

Three rules keep it honest:

- **Only on a miss.** The curated catalogue is the better source when it has
  something, and the search is metered — every response carries
  `searchesRemaining`. A subject the catalogue answers spends nothing.
- **The best title match among the results, not the first.** A search for
  "shortcrust pastry" can lead with a pie that merely uses one.
- **A result sharing nothing with the request is not an answer.** It falls
  through to the catalogue, and §515 then discloses the mismatch instead of
  hiding it. A failed, empty or exhausted search does the same, because this
  is an enrichment and not a dependency.

The wider lesson is the operator's, and it is the fourth time today: the
capability existed, was typed and declared, and no code path reached it —
§478's footage ground, §499's registration guidance, §508's carousel branch,
and now the product's own search.

## §517–§520 · A second product proves what one product hides

The operator's objection: *"remember we should not overfit to RecipeFix.
RecipeFix happens to be the one we're testing with."* Kinolog is real — a
product row, forty-nine facts and eight evidence pages, read off kinolog.app
by the Product Brain. It had produced nothing, ever. Four reasons, and each
one was invisible while only one product existed.

**§517. No voice, no accounts.** `generate` throws `no brand voice configured`
before it does anything, then iterates accounts to decide what to make.
Kinolog had neither. `supabase/seeds/kinolog.sql` gives it a voice written
from its own verified facts — *name the forty minutes of scrolling*, *say why
a pick fits in the user's own terms*, *admit a miss*, and never *hidden gem*
or *must-watch* — plus two `draft_only` accounts with no credential, which is
where generation works and publishing does not.

The schema caught the sloppy version of this: my first seed inserted facts
citing no evidence and `product_facts_require_evidence` refused it outright.
Gotcha 9 enforced in the database rather than remembered.

**§518. Every format template belonged to RecipeFix.** `enabledTemplates`
reads `product_id = $1 or product_id is null`, and everything except two pins
was owned by `recipefix` — so Kinolog had `pin_stack`, `pin_quote`, and no way
to render a video or a carousel at all. The split is not taste: `formatVideo`
and `formatSlides` build Narrative, Quiz, Walkthrough and carousel_6 from
**written slots**, while `artifactProps` builds the rest from a **recipe
adaptation**. The first four are now available to any product, and a test
reads both builders and holds the migration to them.

**§519. A slide that is a label with nothing under it.** The chef-notes slide
was pushed whenever a technique existed and its body built afterwards from
optional fields, so a pastry carousel published `Chef notes / What to watch`
and nothing else. The body is built first now and the slide only exists if
something survives; with no technique title, a real note becomes the headline.
§482's fragment stack, one surface along.

**§520. The researcher was sent to the wrong library.** Kinolog's first piece —
why people scroll for forty minutes without choosing a film — was researched
against PubMed, the FDA and King Arthur Baking, and rejected every source at
0% term overlap. The researcher was working perfectly against a shelf that
could not hold the answer. Preferred domains now come from the product: film
databases and decision research for Kinolog, food science for RecipeFix, and a
general shelf underneath both. A product with no entry gets the general shelf
only, never another product's.

The pattern: **one product cannot show you what you have hard-coded.** Every
one of these was a global constant standing in for a product-level fact, and
each was invisible until something else asked for it.

**§521. Every video Halyard has ever made was signed RECIPEFIX.** The image
path has passed the product's name as a wordmark since it was written; the
video path never did. Each Remotion composition declares `wordmark:
'recipefix'` in its `defaultProps` — sample data so the Studio preview shows
something — and a prop that nothing supplies falls back to the default. With
one product that was invisibly correct. With two it is a brand failure:
Kinolog's first video, about choosing a film, went out signed RecipeFix. The
same call now also passes `resolveBrand(brandTokens)` rather than the raw
`products.brand_tokens` column, which §337 wrote `resolveBrand` for and the
video path had been bypassing.

**§522. And every video in three formats was set in Times New Roman.** Found
one frame later, and larger. `fonts.tsx` opens by saying that without `<Fonts
/>` a composition renders in the browser's default serif; only
`compositions.tsx` ever mounted it, so Narrative, Quiz and Walkthrough — the
three roots that carry the long-form pieces — never registered a face.
Independently, each of those roots accepts a `typography` prop and threads it
through every text element, and `typeFor`, the only thing that builds one, is
called in exactly one place in the repo: the *image* renderer. So `face()`
returned `{}` and no `font-family` was set even where a face had loaded. Both
halves are fixed, and `typography` now defaults to the brand's own faces.

Rejected: leaving the compositions' `defaultProps` alone as "just preview
data". They are why the failure was silent, so the test asserts they still
exist *and* that the handler overrides them — the default is fine, relying on
it is not.

Cost of the fix, twice over: `brandTypography` first went into
`image/templates.ts`, which imports the `@halyard/core` barrel and through it
`node:crypto`. The type-only import was erased at compile; the value import
pulled the whole graph into Remotion's webpack bundle. It typechecked, passed
355 tests, and failed at render with `UnhandledSchemeError`. Gotcha 10, paid
for a second time. It lives in `packages/render/src/typography.ts` now, a leaf
whose only import is a type, and a test refuses any value import of the image
templates from `src/video`.

The pattern, a fourth time: **declared, typed, threaded, never supplied.**
§478's footage ground, §499's registration guidance, §508's carousel branch,
§516's `search_recipes`, and now a font. Nothing in a type system asks whether
an optional prop ever arrives, and no test that does not look at a frame can
see the answer.

**§523. Ten captions in a row opened the same way.** Not one bad caption — a
house style. `Wet steak stalls: …`, `Mushy ramen starts early: …`, `Gluten
hides in pie: …`: a short symptom clause, a colon, the mechanism, ten times
out of twelve across two products and three platforms. Every one passed every
rule in `slopFilter` — accurate, specific, no banned phrase, no em dash — which
is exactly the failure `captionShape.ts` opens by naming: *"no gate catches it
because every individual caption is fine."* It was right, and it was watching
`caption_shape` while every `single` opened identically.

`openingFormula` names the move a caption makes, from the body rather than a
stored column, so it works on every row already written and cannot drift out of
step with something that forgot to write it. `openingGuidance` hands the
copywriter the account's recent moves under its own prompt heading, because
§419 already learned that a constraint folded into a paragraph about form gets
read as a preference. Measured on a real regeneration: the caption went from 64
characters and a label opening to 203 characters, a claim opening, and zero
violations.

Rejected: making the label an error today. Ten of the last twelve pieces would
be blocked, and the fix belongs in the brief, not the gate. It becomes an error
once generated runs stop taking the shape on their own.

**§524. The rhythm gate had a floor that excluded its own worst case.** A
voiceover shipped as seven sentences of exactly six words — a coefficient of
variation of 0.000, the most uniform copy that can exist — and
`structure.uniform_rhythm` passed it, because the rule required an average of
eight words before it would look. The floor protects deliberate staccato, which
is real. Measured against 33 scripts of four or more sentences: 9 sit under the
0.25 threshold, the old floor caught 5, and all 4 it missed ran 7 to 12
sentences at 5 to 8 words. That is a drum machine, not staccato. Floor dropped
to 5, which catches all 9 and nothing below. Median script sits at 0.303.

**§525. The narrator was told it writes cooking videos.** `You write voiceover
scripts for short cooking videos` — the system prompt, for every product
Halyard has. Kinolog's first video, about choosing a film, was narrated by a
writer told it wrote about cooking. It produced a good script anyway, because
the body it was narrating was obviously about films, and that is precisely why
nothing caught it: the model corrected for a wrong prompt and left no trace.
The fourth global constant standing in for a product-level fact, after §518's
templates, §520's research domains and §521's wordmark. The same prompt also
bounded sentence length from above and never asked for variation, which is what
produced §524's seven identical sentences.

**§526. An unfunded account is a pause, not a death.** Both providers refused
today — OpenAI "no credits remaining", Anthropic "credit balance is too low" —
and §493 correctly stopped that from burning three attempts on every job behind
it. What it also did was mark each job `dead`, while the message it wrote said
*"Fund one and the queue resumes on its own."* It does not. Fourteen jobs were
lost that way in one afternoon, three of them generates, and nothing told the
operator which.

Both halves of the money problem now behave the same way, because they are the
same problem: the budget guard twenty lines up already parks the job, hands the
attempt back, and lets tomorrow pick it up. Provider exhaustion parks on the
same terms at twenty minutes — a refused call is rejected on account grounds
before any billing, so asking again costs a log line. Bounded by the job's age
rather than its attempts, because attempts are deliberately not being spent: a
job still refused a day later is not waiting on a top-up.

The pattern, again: **the machine knew and the person did not.** §507's refused
format, §513's boardless pin, §515's unmatched subject, and now fourteen dead
jobs behind a message promising they would resume.

**§527. The tab you are on, 161 pixels off the right edge.** Master has seven
tabs in one horizontally scrolling row. On a laptop they all fit. At 390px the
row is far narrower than its contents and nothing ever scrolled it to the
selected tab, so opening Master ▸ System showed a row starting at *Connections*
with no current tab visible anywhere. The page was right and the navigation
said the operator was somewhere else. Measured: System began 161px past the
edge, Templates 94px.

It had scrolled the whole time — `overflow-x-auto` and `whitespace-nowrap` were
there from the start. What was missing is that nothing moved the scroll
position, so the affordance existed and the state it was meant to show did not.
`RoomTabs` is a client component for exactly this, since only a layout
measurement can fix it and the shell should stay a server component. It sets
`scrollLeft` directly rather than calling `scrollIntoView`, which scrolls every
ancestor including the page. A right-edge fade, shown only while there is
something to scroll to, says the row continues.

**§528. The browser suite had been testing a deleted product.** The one test
covering the human approval gate on a phone — the gate this whole system exists
to stop short of — navigated to `/queue` and looked for a navigation landmark
named "Sections". `aef621a` deleted both. The string does not appear anywhere
in the repo.

The companion test was worse, because it passed. It asserted that eleven
screens do not scroll sideways, and nine of those routes no longer exist: a 404
page does not scroll sideways either. Checking a deleted screen is not weaker
coverage than checking a real one, it is none.

Counted across the whole suite: **31 of the 37 routes the browser tests
navigate to are not served by the app.** The studio reorganisation moved
`/queue` to `/gallery`, `/agents` to `/master/crew`, `/brain` to
`/master/product`, `/system` to `/master/system`, `/analytics` to `/numbers`,
and the suite was never followed along.

The pattern, a fifth time: **declared, typed, never executed** — except here
the tests *ran*, went green, and asserted nothing, which is the version that
buys false confidence rather than merely no confidence.

**§529. A staged connection nobody could get back to.** §497 replaced the
accounts screen with one connections page and did not carry across the banner
that surfaced a pending connection. The OAuth callback redirects straight to
`/master/confirm/<id>`, so an operator who finishes the round trip is fine; one
who closes that tab had no route back to a staging row holding a token that is
deliberately not saved. It is above the account rows now, because it is the
only thing on that screen that expires. Expired rows are excluded rather than
shown as expired: past thirty minutes the only honest instruction is "connect
again", which the platform's own row already gives.

**§530. The button said the opposite of what the button does.** Three defects
in one control, all introduced by §497 and all found by repairing the test that
had stopped running (§528).

The inline copy read *"this erases Halyard's copy of the credential; the grant
on Threads is revoked there."* It is not revoked there. `disconnectAccount`
says so itself, in a message whose own comment warns that letting an operator
believe the platform-side grant went with it *"would be the same overclaim in
the UI that the legal pages were corrected for."* The two halves of one control
made opposite claims, and the half read *before* pressing the irreversible
button was the false one.

Then: that action redirects with `?disconnected=`, and the page's `searchParams`
type named only `error` and `ok`. So nothing rendered it. The single
irreversible button on the screen gave no confirmation at all, and the honesty
note went to a parameter the page did not read. The type was not lying — it was
simply never asked to include the case, and TypeScript cannot flag a query
parameter that nobody destructures.

The pattern that keeps recurring, stated plainly: **a rewrite carries the
layout across and leaves the edge cases behind**, and the tests that would have
caught it were pointed at the screen that no longer existed.

**§531. Why X kept asking to be reconnected, and why that was never necessary.**
The operator's question — *"why do I have to connect and press a button, we
should be able to reauthenticate automatically"* — is correct. X's design
already allows it: the access token lives **two hours**, and the refresh token
behind it lives **six months**. Nobody should ever press anything. Four defects
between us and that.

**One: no lease.** X's refresh token is *single use*. Every refresh returns a
new one and invalidates the old immediately. Three things called
`refreshDueTokens` with no coordination — the worker's schedule, the web tier's
daily cron backstop, and, routinely, a second worker (gotcha 13). Two of them
refreshing one account is how a rotating chain dies: one rotates, the other
presents a token that no longer exists. X answers *"Value passed for the token
was invalid"*, which is verbatim what was recorded against @Recipe_Fix on 23
August. Other developers report the same, including one who found that
connecting the same app from two environments cut the other off. The refresher
now claims each account with a conditional update — the same shape `jobs` uses
— and a second caller skips rather than racing.

**Two: `error` was a grave.** The failure path set `capability_state = 'error'`,
and the select read `capability_state in ('live','draft_only')`. So the first
failure removed the account from every future refresh. @Recipe_Fix sat there for
ten days holding a refresh token good until February, and nothing would ever use
it again. The only exit was a person pressing Reconnect — the exact complaint.
The module's own doc block promised that *"a transient provider outage must not
become a permanent disconnection"*, and the query three lines below made it one.

**Three: the failure was a verdict, not a countdown.** Now a failure sets a
doubling backoff from five minutes and leaves the account in the scan. Only
after six consecutive failures — a little over five hours — is a person told,
and even then retries continue, so a provider that recovers fixes itself. The
research is the reason: developers report this exact error clearing on a later
attempt, so treating the first one as terminal is wrong on the facts.

**Four: the screen cried wolf.** `connectionView` read the *access* token's
expiry and said "The credential has expired. Nothing can be read or published
until it is reconnected." For X that is wrong nearly every time it appears — a
two-hour token is expired for part of every cycle by design. With a refresh
token held and retries unspent it now reads "Between refreshes. Nothing for you
to do", and only becomes a request once renewal has genuinely failed.

Cadence went 60 → 30 minutes. `needsRefresh` acts with sixty minutes left on a
two-hour token, so hourly gave each token exactly one chance; miss it to a
restart or a deploy and it is expired. Half-hourly puts two attempts in the
window and costs one query when nothing is due.

Rejected: treating "Value passed for the token was invalid" as fatal. It is the
signature of a lost rotation race, which is a bug on our side, and answering it
by demanding a reconnection hides the cause behind an operator's inconvenience.

Not fixed by this: @Recipe_Fix's stored refresh token is genuinely dead after
ten days, so it needs one reconnection. That is the last one it should ever
need.

**§532. One environment owns the tokens, and it is not the laptop.** X keeps a
single token chain per (user, developer app). `@Recipe_Fix` is authorised in the
local development database *and* in production through the same `X_CLIENT_ID`,
so a refresh in either one rotates the chain and silently kills the other's
stored refresh token. Whichever ran last wins; the loser reports "Value passed
for the token was invalid" and asks a person to reconnect. Which is, on the
evidence, the actual reason X appeared to need reconnecting every few hours —
and §531's lease cannot touch it, because the two refreshers are in different
databases and cannot see each other.

The only correct answer is that one environment owns the tokens.
`HALYARD_TOKEN_REFRESH=off` is how a machine says it is not that one. It
defaults to *on*, so production and a fresh clone keep the behaviour they have,
and `env-sync` carries it to the worker.

Found while verifying §531: the local worker had just attempted an X refresh,
and had it succeeded it would have taken production's token with it. It failed
only because the local token was already dead.

Cost, immediately: gotcha 12 says to run the suite with `apps/web/.env.local`
sourced, which now sets the flag, so `tokenRefresh.test.ts` correctly refused to
refresh and three tests failed on a developer machine while passing in CI. §479
said this already about `ANTHROPIC_API_KEY` — a test whose subject is an
environment flag must own that flag for its own duration rather than inherit
the shell's.

**§533. Every warning went to the operator and none went to the writer.**
`buildFeedback` walked `detail.errors` on gates whose status was `failed`. So
each warning the copy gate raises — "this caption asks for nothing", §523's
topic-label opening, an adjective stack, a rule of three — was computed,
stored, rendered on the card, and never once said to the model that wrote it.
That is the objection §523 raised against its own severity choice, and it turned
out to be true of every warning in the system, not just the new one.

Warnings now ride along on a retry an error has already forced, under a heading
that says they are optional. They do not *cause* a retry: pass and fail mean
exactly what they meant, a draft carrying only warnings is still accepted, and
the fix therefore costs no additional model calls. Kept separate from the
failures on purpose — presented as errors they get argued with, or "fixed" by a
rewrite that breaks something that was fine.

Verified against the piece that prompted it: Kinolog's third-act video passed
with `structure.invites_nothing`, a caption with no question and nothing for a
reader to do, and nothing in the system would ever have told the writer.

**§534. Every YouTube thumbnail was text on a cream card.** `youtubeThumbnail`
has always accepted a picture, and read it from `screenshotDataUri` — which the
render handler sets for nobody. The handler turns `imageAssetId` into
`imageDataUri`, the name every other template uses, and `generate.ts` queued the
thumbnail with `overlayText`, `fontSizePx` and `alt_text` and nothing else.

So the composition worked, `checkThumbnail` passed it, and the artefact was the
weakest thing YouTube will show: dark type on cream with half the frame empty,
at 210px wide in a feed, against thumbnails built to be clicked. Nothing was
broken; nothing supplied the input. The fifth instance this session after §478,
§499, §508 and §522.

The piece already generates a hero image, and the carousel builder two hundred
lines away inlines it exactly this way. The thumbnail now does too, and reads
either prop name so nothing that worked stops working.

**§535. Two video compositions no code can reach.** `ScalingMath` and
`SubstitutionExplainer` are registered in `root.tsx`, maintained, and were both
repaired by §522's font fix — and nothing in the repo can queue them. The format
builders in `formatVideo.ts` emit exactly three composition ids (`Narrative`,
`Quiz`, `Walkthrough`); `TransformationDiff` and `ChefNoteCard` arrive by the
artifact path; these two arrive by nothing.

Recorded rather than fixed, deliberately. Wiring them is a feature — an
artifact-driven branch of the video path, not a patch — and the same content is
already reachable as `scaling_math` and `substitution_ratio` cards. The cost of
leaving them is maintenance on code that cannot run, which is exactly what §522
paid without knowing it. Decide before the next render change: wire, or retire
from `root.tsx`.

**§536. A whole channel that could be chosen and never published.** `story` is a
declared post type with a 5–15 second target, an opening rule of its own, two
formats mapped to it (`poll` and `behind`), and a resolver that routes them
correctly. It writes a caption and declares `media: 'image'`. And the only image
path in `generate.ts` is gated on `stillIsAboutThisPiece` — `factuality ===
'product'` — which neither story format is. So a poll produced a caption, queued
**no render at all**, and left an Instagram story with nothing to show.

That is §478 and §508's shape one level up: not a branch nothing reached, a
*surface* nothing reached. Found by generating the first `poll` in the system's
history and noticing the piece had zero renders.

`story_card` is the template, and it is one template rather than two on purpose:
a poll and a "behind it" story are the same object with a different centre — a
full-bleed vertical frame with one idea in it — and the poll adds two tappable
halves beneath. Splitting them would duplicate the safe-area handling and the
photo ground for nothing, and §511 already established that a template may
change shape on the presence of a prop.

Three rules in it are not taste. Nothing in the top or bottom 12%, because the
platform draws its own UI there and `paddingFor` already knows. One idea, from
`story`'s own opening rule: *"legible in a glance, tappable. Nobody watches a
story twice."* And the halves have to look pressable — Instagram draws its own
sticker on top, and a card that does not already read as a poll reads as a
caption somebody stuck a sticker on.

Rejected: cream halves on the cream ground, which is what the first render did.
Only a hairline said they were controls. White, so they read as raised.

**Not fixed, recorded:** the card's own question came back as *"Dairy-free cake:
butter versus oil"* — the §523 label-colon construction, on screen. §523 checks
the caption body and nothing checks the written slots, so the shape the caption
is forbidden is still available to every word drawn on a frame.

**§537. Phase A: what a picture found that a test could not.** Three image
templates had never been produced by the pipeline. Rendered from fixtures and
looked at: `transformation_diff_1x1` and `scaling_math` are both good and ship
as they are — the strikethrough against the corrected value is the strongest
idea in the still family. `youtube_thumbnail` drew correctly and was
§534's defect.

Also established, and worth more than the renders: `ScalingMath` and
`SubstitutionExplainer` **video** compositions are reachable by no code path at
all (§535), and `walkthrough` cannot be generated because it needs a cut product
capture and the capture refuses — sign-in to recipefix.app fails, which is the
correct refusal, since recording a signed-out page produces footage of an error
state.

**§538. Two thirds of every walkthrough was grey, and the comment explained
why it wouldn't be.** §321 recorded at twice the flow viewport, reasoning that
Playwright's `recordVideo.size` is independent of layout — *"the page still lays
out at 430 and thinks it is a phone, so this is free resolution"*. Playwright's
actual contract is that the picture of the page is **scaled down if necessary**
to fit the requested size. Down, never up. So a 430×932 page in an 860×1864
canvas sat at native size in the corner and the rest was padded.

The first walkthrough Halyard ever rendered was the consequence: a recipe card
in the top third of a phone frame, two thirds flat grey. Measured on the cut,
page content ~780×1150 inside 1080×2340. Sharpness was never coming from the
canvas — it comes from `deviceScaleFactor: 2` on the context, which genuinely
renders at twice the device pixels and was already set. Recording at the
viewport lets Playwright downscale *that*, which is the reduction §321 wanted
and the only one on offer.

Nothing caught it because no test asserted what the number was for. One does now.

**§539. The cut kept the setup and threw away the payoff.** `swap_toggle` runs
click → **wait for the rewrite (2500ms)** → still after the swap. §163 held a
`wait` only when the step before it was elided; nothing here is elided, so the
2.5 seconds in which the recipe actually rewrites were dropped. The cut was 1.3
seconds under an 11-second piece, and the video froze on one frame for nine of
them — a walkthrough that walks through nothing.

The signal was already in the flow: an author records a `still` because they
want that state looked at, so a `wait` immediately before one is the work that
produced it. That wait is held; the still itself stays out, because a motionless
frame is dead air in footage and the existing test is right about that. The cut
went 1.3s → 3.8s and the product visibly changes across the piece.

Structural and product-agnostic — it reads the shape of the flow, never pixels.

**§540. The blocker was routed around, not waited on.** `walkthrough` needed a
cut capture of `adapt_and_reveal`, which `requires: 'sign_in'`, and the
credentials are absent — `EXPLORE_ACCOUNT_EMAIL` and `_PASSWORD` are unset, so
the capture refused. The refusal is correct: recording a signed-out page
produces footage of an error state.

`swap_toggle` declares no `requires`. It captures against the live product with
no credentials at all, and it demonstrates the thing the product is actually
for. Halyard's first walkthrough is that flow, and finding it took reading the
flow catalogue rather than waiting for a secret.

Left standing: the recorded session is signed out, so the product's own
"Sign in to save your recipes" card is on screen for part of the piece. Honest,
and not what a demo should lead with. Fixing it means either credentials or a
flow step that dismisses the card.

**§538b. The native worker had no whisper model.** `tts` died on
`whisper-cli -m /opt/models/ggml-base.en.bin` — a path that exists in the Docker
image and on no developer machine, so every voiceover on a native worker failed
after three attempts and the render behind it never queued. `WHISPER_MODEL_PATH`
already existed as an override and nothing set it. Set in `.env`, carried by
`env-sync`, model installed under `~/models`.

**§541. Three fixes to get an auth wall out of a product demo, and one of them
was mine.** The `swap_toggle` capture runs signed out, so RecipeFix offers
"Sign in to save your recipes" over the ingredient list *after* an adaptation —
and the first walkthrough had that card on screen for half its runtime. Honest,
and the wrong first thing to show somebody who has not decided they want the
product.

Three attempts, and the first two were wrong in instructive ways:

1. **Dismiss before the swap.** Useless: the prompt is triggered *by* adapting,
   so before the swap there is nothing to dismiss. Verified against the live
   page rather than assumed.
2. **A bare `[aria-label="Dismiss"]`.** Found live, and it belongs to a
   different banner — white text on a dark ground, not this light card. Scoped
   to the card's own text instead, so it can only close that one thing.
3. **Placed between the wait and the still — and the cut fell from 3.8 seconds
   back to 1.3.** §539 holds a `wait` when the *next* step is a `still`, and
   the next step was now a dismiss. A step marked `setup`, excluded from every
   span, was silently deciding whether the payoff survived. The lookahead skips
   `setup` and `elide` steps now: a step that never reaches footage must not
   change what its neighbours mean.

Validated by re-capturing and looking: 3.8 seconds, payoff intact, card gone,
full ingredient list with both SWAPPED badges legible.

**§542. A question slot that asked nothing.** `poll` describes its question as
*"a real either/or people disagree about"*, and the first poll Halyard rendered
put **"Dairy-free cake: butter versus oil"** on the card — a topic label naming
both options the two tappable halves already showed, asking nothing. A poll
whose question is not a question cannot earn the tap the format exists for.

Nothing checked, and the reason is §348: `slopFilter` judges captions, a slot is
not a caption, and `write.ts` walks only its *errors* — so §523's label rule,
being a warning, never reached a written slot at all.

The check belongs where slot rules live, and it is an error rather than a
warning because errors there fail *the slot by name* and the rewrite replaces
one line. §449's objection to failing a caption does not apply to a rule that
costs a sentence. It tests for the question mark and nothing else: "Butter or
oil?" and "Which fat holds the crumb?" both pass, and only the absence of the
thing that makes it a question fails. Regenerated: **"Dairy-free cake: vegan
butter or oil?"**

**§543. A sentence that ended without saying so.** *"Six inches saves potatoes
The fix is not a prettier bin."* — queued for approval, and it is a dropped full
stop rather than a matter of taste. Every rule in `slopFilter` passed it,
because the sentence splitter saw one long sentence: the rhythm, the length and
the opening line were all measured against something the writer never wrote.

Narrow by construction. Only a lowercase word followed directly by a word that
*starts* clauses, with nothing between but a space — a capitalised noun
mid-sentence is ordinary ("a spoon of Dijon"), and a line break is a list. Both
verified against real captions: the potatoes one flags, and *"Two zones, not
one\nThe stem is still drinking"* stays clean, which is right.

**§544. The tic moved inward.** §523 fixed how a caption opens, and the next
twenty-four captions found a new place to be identical: **ten of them contained
a sentence starting "So"**, twice the next commonest connective, across two
products and three platforms. [observation]. So [prescription]. Every one
defensible alone; together, one voice with one move.

A gate cannot refuse "so" — it is a good word. So this is a recency reading in
§444's sense, like §523's: name what the account has been doing and hand it to
the writer.

**The threshold was wrong first, and the corpus said so.** Set at half the
window, it never fired: "so" runs 3 of 8, 5 of 12 and 10 of 24 — a flat 42% at
every size. A rule that cannot fire on the thing it was written for is exactly
the defect this session keeps finding (§478, §499, §508, §522, §534), and I had
just written another one. A third of the window catches it at every size and
still leaves "which" alone at 2 of 8 and 4 of 24, which is variety rather than a
tic. The measured rates are pinned in the tests so the threshold cannot drift
back to dead.

**§545. The topic label, on the frame that decides whether anyone watches.**
Phase C's read of the rendered pieces — not the captions — found the §523 shape
had survived where it costs most. Across 35 real on-screen opening lines, four
carry it: *"Most important: freeze slices before staling."*, *"Separation
matters most: store them apart."* The words before the colon are a judgement
*about* the content rather than the content, and they occupy the entire first
half-second, which is the only attention a scroll gives.

§523 made this a warning in captions because ten of twelve used it and erroring
would have emptied the queue. On frame one it runs 11%, so an error is
affordable — and like §542 it fails *the slot*, so a rewrite costs one line. The
rewrite is better every time: "Dairy-free cake: vegan butter or oil?" wants to
be "Butter or oil in a dairy-free cake?".

Checked against the hooks that work, which must keep passing: "Your third act
loses viewers", "Steak crust going soft?", "Six inches saves potatoes."

**Phase C, on the artefacts.** Kinolog's TikTok opens on "Your third act loses
viewers" over cinema seats — direct address, a real problem, on-subject imagery,
set in Bricolage Grotesque per §522. That one earns its next two seconds.
RecipeFix's Instagram poll opened on a topic label over a bottle of oil, which
is §545 and a duller picture than a slice of cake would have been. Both products
carry their own subject correctly; the defect was the shape of the sentence, not
a crossed wire.

**§546. Halyard wrote Kinolog a piece for somebody else's audience.** The
operator spotted it: *"your third act loses viewers"* over cinema seats. Good
screenwriting advice — cut the scenes that explain the plan, make the villain
force a choice — aimed squarely at people **making** films. Kinolog is for
people **choosing one to watch tonight**: its verified competitors are
Letterboxd, Trakt and SIMKL, all film logs, and every one of its six verified
`content_pillars` is about choosing what to watch, distrusting recommenders, or
keeping a diary.

Nothing in the piece was false. Nothing objected, because `content_pillars`
appears in `brain/model.ts` and `brain/agents.ts` — which *build* it — and
nowhere in the generate handler. The Brain verified what the product is for and
the writer never read it.

The sixth instance of the shape (§478, §499, §508, §516, §522, §534) and the
most expensive: the others produced a worse post, this one produces a post for
the wrong people.

`pillarFit` scores a subject's content words against the pillars, in §515's
pattern — score against what exists, and when nothing scores, *say so*. Not a
model call: whether a subject is on-pillar is a question the Brain has already
answered by writing the pillars down, and asking a model to re-judge it would
put perception where a lookup belongs.

Refused *before the idea is claimed*, so an off-pillar subject costs nothing and
the idea stays available — §453's rule that a piece which should never have been
started is not a failed piece.

Validated against the live database rather than fixtures: of the two Kinolog
subjects that ever produced a piece, "How to pick a film in under two minutes"
scores on-pillar and "Why the third act of a thriller is where most viewers
quit" scores zero.

**A product with no pillars has not disagreed.** `pillarFit` reports that as its
own case with its own sentence, never as "off-pillar" — a Brain that has not run
yet is not an objection, and treating it as one would refuse every piece for
every new product.

**§547. An import that could not store the bytes reported success.** Every music
bed in the library was a `[TEST]` fixture — the sourcing script's own comment
said so and predicted it "would have shipped a test tone under a real video".
Running it found seven CC0 beds, one per mood, and the import printed `✓ …
licensed_production` for all seven while storing nothing: `upload()` returned
`file://local/${storagePath}` when `SUPABASE_SERVICE_ROLE_KEY` was absent, a URL
that resolves to nothing, on rows the script then called licensed.

The rest of the system already solved this — `storage.ts` writes to
`HALYARD_LOCAL_ASSET_DIR` and says so. Music takes the same path now, and
throws when neither is available, because a library that lies about what it
holds is worse than an import that failed.

**§548. Seven beds imported for every product, visible to one.** The import
defaulted `product_id` to `'recipefix'`, so Kinolog's next video still logged
*"The music library is empty."* A CC0 orchestral bed is nobody's property.
`music_beds` was already read as `(product_id = $1 or product_id is null)`; the
asset fallback beside it required an exact match, so a neutral bed was
selectable in one query and invisible in the other. Both accept null now, and
the import defaults to it — §518's lesson about templates, one library along.

Verified end to end: a Kinolog piece now logs `music bed selected …
provenance: licensed_production` and `music: true` in the finished mix, at
−14.3 LUFS with the copy gate clean. Every bed was checked for vocals by
transcription first — all seven are instrumental, which matters because a
lyric under a voiceover fights it.

**§549. The same post, written twice.** Two captions in the queue:
*"Dairy-free ziti browns fast: meltable mozzarella gives a gooey top. But check
at 16 minutes…"* and *"Dairy-free ziti can brown fast. So check at 16 minutes:
meltable cheeses keep the top gooey…"* Same subject, same fact, same number.

`alreadySaid` is not this. It hands the writer sixty days of claims and opening
lines as a *brief*, and the writer honoured it by paraphrasing — "browns fast:"
became "can brown fast." — because nothing compared the finished bodies.

**The threshold is measured.** Across 1,770 pairs from 60 consecutive captions
the distribution has a hole in it: the ziti pair scores 0.45, the next highest
legitimate pair 0.26, nothing between. 0.35 sits in that empty space, catching
the real duplicate and touching nothing merely on a related subject — which
matters, because two pieces about pastry *should* share words.

Not an embedding: `ideaEngine` already scores idea novelty with vectors and did
not catch this, because the two ideas were genuinely different and the writing
converged anyway. A duplicate now costs one rewrite with the repeated post
quoted, not a refusal — the piece is researched and rendered by then, and the
caption is the cheapest part to redo.

**§550. A brief the writer copies is a brief that writes the line.** `tips.close`
read *"The one that matters most, named."* Measured across the last twenty
voiceovers, **five ended with the literal words "the one that matters most"** —
25% of everything Halyard has given a voice. The writer was not being lazy. It
was being obedient: a brief phrased as a finished sentence hands the writer a
finished sentence, and §544's connective tic arrived the same way one layer up.

Rewritten to describe the job — which single tip decides whether this works —
with no words to lift, and to forbid the announcement, because "the one that
matters most is X" is a writer telling you it is about to conclude rather than
concluding.

Validated on a fresh Kinolog piece, which now closes: *"The rewatch works when
it feels selected, not surrendered to after scrolling."*

**Phase C, on the artefacts, read three ways.** The best piece the system has
made is Kinolog's *"Your watchlist is a waiting room"* — over a photograph of
waiting-room chairs, so the image completes the metaphor rather than decorating
it. As a scroller it stops the thumb before the sentence ends; as somebody with
a 200-item watchlist the advice is specific ("attach one plain reason to every
save, so future you knows what mood picked it"); as a peer it does not read as
automated. That is the bar, and §550 was the last thing between the writing and
it.

**§551. The sound-effect library said, in its own licence column, that it was
not licensed.** Four fixtures, `provenance: test`, `licence: "Synthesised test
fixture — NOT a licence"` — and every piece logged *"no sound design: the sound
effect library is empty"*. The same state music was in before §547, without
even the sourcing script music had.

Writing one found three things worth keeping:

- **Openverse answers `page_size=21` with 401.** An authentication status for
  what is a quota, so a caller asking for 25 results gets "Openverse returned
  401" and goes looking for an API key that was never required. Measured: 20 →
  200, 21 → 401. Capped in the client, where no caller has to know it.
- **`minSeconds` defaulted to 30** — correct for a bed that would otherwise
  loop, and it discards every cue ever recorded. Searching for a whoosh
  returned 2 of 240 results and three roles came back empty. The caller says
  which it wants now, and `maxSeconds` lives beside it.
- **`Math.round(duration / 1000)` sent every cue to zero.** A 490ms swipe and a
  100ms tick became the same number. Harmless for a three-minute bed; it
  destroys the field this is now also used to search.

And a fourth, mine: the first queries were phrases — "whoosh transition
swoosh", "soft impact thump" — which returned nothing while the single word
returned 240. `BED_SEARCHES` carries that exact warning and I wrote guesses
anyway.

`MIN_CUE_SECONDS` exists because the first tuned search picked a **0.01-second**
tick: ten milliseconds is an encode artefact, not punctuation.

**§552. The cue level ignored the cue.** `SFX_GAIN_DB` is a constant per role —
transition −20, impact −16 — applied to whatever file was chosen. The library's
measured peaks run from **0 dB to −13.5 dB**, so two cues meant to sit level
arrived 13.5 dB apart: the tick prominent, the impact almost inaudible.
`peak_db` was measured on import, stored, mapped onto the row, and read by
nothing — the seventh instance of that shape this session.

The role's number is the *target*, which is what it always meant: gain is
`target − peak`, so every cue lands where its role asked. Written first as
`min(target − peak, target + 6)`, which attenuated instead of capping boost and
put the impact 7.5 dB under its own role; the arithmetic showed it before the
audio did.

Verified end to end: a Kinolog piece now logs *"sound design: Swipe Whoosh
@4.3s — crossfade into beat 2"*, the first cue Halyard has ever placed.

**§553. "You cook." — in a critic shared by every product.** The `cook`
persona's *name* was already right, "someone who actually knows this subject",
and its stance immediately narrowed it to one subject. So Kinolog's piece about
choosing a film was read by somebody who cooks. It produced a good finding
anyway — *"'play the highest overlap' sounds assembled rather than spoken"* —
which is exactly how §546 stayed hidden: a model correcting for a wrong prompt
leaves no trace.

The key stays `cook`, because findings are stored as `cook/text.overstated` and
renaming it would change the meaning of rows already written. What it asserts
about the reader is what had to change.

**§554. "Instrumental" was a default, not a measurement.** `music_beds.has_vocals`
was `not null default false` and the import wrote `entry.hasVocals ?? false`
from a manifest that never set it. So every bed asserted it had no vocals
because nobody had listened — and the director reported that to the operator in
as many words: *"instrumental, so it does not fight the voice."*

The director was never at fault. It is written for three states and reads them
correctly: `true` costs 2.5, an explicit `false` earns the line above, and
`undefined` does neither, because it will not credit something nobody checked.
The **column** could not hold the third state, so a default became a finding.
Gotcha 9 one table along: null means unmeasured, false means measured false.

`detectVocals` transcribes twelve seconds from the middle — an intro is often
instrumental on a track that is not — and calls it vocals at three real words,
because a transcriber given cello will occasionally emit a stray token and one
hallucinated word is not a vocalist. All seven beds now read `false` on
evidence rather than on a default, and a bed imported without a model reads
NULL.

**§555. Energy was the search term, not the music.** `energy` is `not null`, and
every bed carried the constant its search bucket declared — so both beds found
under one mood had identical energy whatever they sounded like, and the
director's pace matching was reasoning about the query I typed.

Measured from the file as the mean of loudness (integrated LUFS, −30 sparse to
−8 squashed) and brightness (spectral centroid, 500 Hz pad to 4 kHz busy).
Neither alone is enough: a loud drone is loud and not energetic, a bright
triangle is bright and not.

Three of seven disagreed materially with their bucket:

| bed | mood | declared | measured |
|---|---|---|---|
| Un Poco de Chile | driving | 0.80 | **0.51** |
| Commuting in Hong Kong | calm | 0.20 | **0.42** |
| Light Playful | playful | 0.60 | **0.38** |

**Still asserted, and named here rather than guessed at: `mood`.** It comes from
which search bucket found the file and nothing has verified it. Measuring mood
is a perceptual judgement rather than a signal-processing one, so the honest
next step is to *flag disagreement* — a bed labelled `driving` measuring 0.51
energy is worth a person's attention — rather than to invent a classifier.

**What the review actually found.** Asked how the system decides what to play
and when, the answer is now: **when** is well-reasoned and reads the
screenplay's own staging — a transition cue only where a transition exists and
never on a hard cut, because "a whoosh over one turns it into a wipe"; an
impact only on a `pop` entrance. **What** was, until §552–§555, chosen by
labels nobody had checked against the audio. `selectEffect` still picks by role,
licence and least-recently-used with no audio properties at all, which is thin
but not yet wrong — there is exactly one cue per role, so nothing is being
chosen between.

**§556. The Auditor was right about its evidence and wrong about the world.**
Asked whether the agent layer is being kept honest, the Auditor answered: eight
agents `capability.overclaimed`, *"a caller exists but there is no record of it
ever having run"* — `music-director`, `sound-director`, `voice-director`,
`visual-director`, `story-architect`, `motion-director`, `annotation-director`,
`platform-creative-director`. Zero recorded runs between them, and the music
director had selected a bed minutes before the audit that said it never had.

The cause is the governing rule turned on itself. `recordingLlmClient` wraps the
**model** client, so an agent is recorded exactly when it calls a model — and
*agents perceive, code decides* means the entire director layer is code. The
only recorder was attached to the one thing those agents never touch.

An audit nobody can trust is worse than no audit: it teaches an operator to
scroll past `capability.overclaimed`, and the next one will be real.

`openStage` now writes the stage owner's run as `running`, and the poller closes
it with the job's own outcome — a stage never claims success before its work
has, and a retry cannot rewrite an earlier attempt's record because the update
is scoped to rows still running. Verified on a real job: `motion-director` 3
runs, `music-director` 1, all `succeeded`.

**`sound-director` needed a different answer.** It is never a stage *owner* — it
rides `alongside` the music stage — so owner-recording left it invisible.
Recording it on stage-open would be a lie of a different shape, because the
sound director frequently and correctly does nothing: the edit wants no
punctuation, or the library is empty. Its record is written where the outcome is
known, and `skipped` is a first-class result rather than a silent absence.

Still outstanding and named rather than papered over: `tool.unavailable` for
`pexels:videos/search`, `vision` and `fetch`, on a deployment that demonstrably
uses all three — footage is being staged and frames described. The Auditor's
view of which tools exist is its own separate drift.

**§557. The contracts outlived their own reasons.** Running the Auditor
properly — `--runtime`, which it warns about omitting because "running
static-only would silently change the verdict" — showed the drift was not only
in the audit script. Two agents were declared `blocked` for reasons made untrue
the same day:

- `stock-footage-finder`: *"BLOCKED ON A KEY: PEXELS_API_KEY is unset, so no
  clip has ever been fetched."* The key is set and §478's clips are licensed and
  staged.
- `sound-director`: *"BLOCKED ON PROCUREMENT: sound_effects ships empty."* §551
  filled it, and §552 placed the first cue.

A contract that outlives its own reason is the exact drift this registry exists
to prevent, and both notes had been true for months. Updated to
`implemented_exercised` — a declaration of *intent*, which the Auditor
immediately judged: `sound-director` is now `implemented_partial`, *"it runs,
but nothing is known to consume its output"*, which is true and actionable
rather than stale.

**Three fixes to the audit script's view of the world**, each a real capability
it could not see:

- **`fetch`** is plain HTTP and has been in the runtime since Node 18. Its
  absence reported `researcher` and `format-writer` as blocked on a tool they
  use on every researched piece.
- **`vision` and `vision-api`** are one capability under two names. The script
  offered only the second, so `creative-critic-model` was reported unavailable
  while describing frames on every video. Both are added rather than the
  registry edited, because editing a contract to match a script is moving the
  evidence to fit the test.
- **`pexels:videos/search`** is available when the key is, which §478 made true
  and this never learned.

Four `tool.unavailable` findings became one, and the survivor is correct:
`web-search` genuinely is not configured, which the script's own comment says.

**And one wrong caller.** `sound-director` named
`sfx.ts#selectEffect` as calling `planSfx`; they are siblings, and the real
caller is `apps/worker/src/sfx.ts#resolveSfx`. Corrected.

**A correction to §556.** I recorded stage runs with `agent_version: 'stage'`,
and the Auditor groups evidence by `(agent_id, agent_version)` — so
`music-director` had a recorded run and still reported never having run. A row
filed under a version no contract declares is not evidence of the thing that
ran. Stage rows now carry the registry's declared version and are marked
`input_ref.via = 'stage'`, which is what the poller closes on.

Remaining overclaims are now *true*: agents that are neither stage owners nor
model callers still have no run record, and `downstream_consumed_at` is set by
almost nothing. Both are real work rather than noise, which is the point.

**§558. The critic was an opinion nobody acted on.** `readPiece` asks three
readers — someone scrolling at speed, someone who knows the subject, a demanding
art director — what is wrong with a written piece, and it is good at it. A
Kinolog piece came back with *"'play the highest overlap' sounds assembled
rather than spoken"*, which is exactly right.

The verdict went into `generation_meta` and nowhere else. A piece flagged
`text.reads_as_written_by_a_machine` reached the approval queue unchanged. §533's
objection one layer up — and `TextCriticFinding.slot` has carried the answer in
a comment since it was written: *"which slot it is about, so a rewrite knows
what to replace."* Nothing replaced anything.

`reviseFlaggedSlots` rewrites **only the named slots**. Re-running the whole
writer would re-research the piece, pay for a second research pass, and put good
lines at risk to fix one bad one; the findings name their slots, so the rest are
left alone.

**It cannot make a piece worse.** The revision goes through `checkDraft` — the
same gate the original passed — and is discarded whole if it fails. §275's rule
stands: the critic may not fail a piece. This is not a veto; a piece whose
revision does not survive ships with its original lines and the finding recorded
against it. A test asserts exactly that, by feeding back a Title Case
replacement and requiring it to be dropped.

The record now carries what was *done* about a complaint, not only the complaint:
`generation_meta.read.revised` lists the slots that changed.

Not yet seen end to end: the piece generated to exercise it came back clean —
"Read 5 lines and found nothing worth saying" — so the path is unit-tested and
wired and waiting for a naturally flagged piece.

**§559. The registry named routes the studio reorganisation deleted.** §528
found the browser suite testing a product that no longer existed; the same
commit had left five paths stale in the agent registry, and the Auditor reported
four agents as `declared_caller_missing`. All four were live — `draftFind` on
`(studio)/wires/finds/page.tsx`, `draftReply` on `(studio)/wires/page.tsx`,
`generateKit` under `(studio)/master/setup-kit`, the compose stream in
`(studio)/floor/chat` — and every one was declared at a `(dashboard)/` path
deleted months ago. Corrected; `declared_caller_missing` went from four to zero.

**And the Auditor caught me the moment I added a prompt.** `slot-revision@1`
was reported `agent.unregistered` on its first run — a model call nobody owns.
It is the format writer doing a second pass on the same contract, so it is
registered there rather than as a new agent.

**§560. The text critic had never been registered at all.** It has read every
written piece for as long as it has existed, emitting `text_critic.v1`, and no
contract claimed it. Registered as its own agent rather than folded into
`creative-critic-model`: that one reads *frames*, this one reads the words
before anything is rendered, and they fail differently — a frame critic without
vision reports nothing, a text critic without a model refuses.

Across §557–§560 the audit went from **7 errors and 4 false tool findings** to
**2 errors and 1 true one**. The two survivors are real: `photographic-subject`
declares prompt-version attribution and emits none, and something emits `diag`
that no contract claims.

**§561. Two stale claims, and the Auditor caught one of them against me.**
`photographic-subject` declared prompt versions `@1` and `@2` while the source
emits only `@2` — a claim left behind when the prompt was bumped, and precisely
what the rule describes: a version claimed by a contract that no file emits
describes an agent that cannot run. History in `agent_runs` still holds `@1`
rows and should; the registry says what an agent *is*, not what it has been.

`scripts/format-smoke.ts` emitted `promptVersion: 'diag'` — a model call nobody
owned. It sends the format writer's own brief through `briefFor`, so the version
now says so (`post_format.diag`) and `format-writer` declares it, with the
suffix keeping a hand-run diagnostic distinguishable from production traffic in
the same table.

**The audit went from 7 errors to 0.**

**§562. The column that capped the whole registry.** `markOutputConsumed` has
been written, tested and called by nothing outside its own tests since it was
added — the tenth instance this session of *declared, typed, tested, unreached*.
It is also the most consequential: `implemented_exercised` requires a consumed
output, so **19 agents were reported `output.unconsumed`** and most of the
sixteen overclaims followed from it. No agent could reach the top state, whatever
it did.

Marked where it is *true*, not in a sweep:

- **copywriter** when the `content_items` row that holds its body exists;
- **format-writer** after the render is queued from its slots, so a failed queue
  claims nothing;
- **text-critic** only when §558 actually rewrote a line — a critic whose
  objection changed nothing has not had its output consumed, and saying
  otherwise is the exact overclaim this column exists to catch.

A blanket stamp over every run in a job would have cleared all nineteen
warnings and meant nothing. Three honest marks cleared one, and the copywriter
became the first agent to reach `implemented_exercised` on evidence:
*"Implementation, caller, consumer, tests and a real execution are all
present."* Its contract is raised to match. The remaining eighteen are real work
of the same shape, one agent at a time.

**§563. Three more agents, and a lesson about *when* to mark.** §562 established
that consumption must be marked where it is true. Extending it to the main
generate path found that *where* also means *when*:

- **screenwriter** — its screenplay is on the row the renderer reads, so it is
  consumed at insert. Guarded on a screenplay actually having been staged: a
  carousel or a text post must not credit an agent that never ran.
- **vo-scriptwriter** — consumed by the row that stores `vo_script`, which the
  tts job speaks verbatim. It correctly did not fire on a `tips` piece, because
  a format that builds narration from its own slots never calls it.
- **photographic-subject** — marked beside the hero attach first, which caught
  **1 of 7 runs**. The hero lands early and the beat photographs later, so six
  runs that genuinely became pictures looked unconsumed. Moved to the end of
  the media work: `markOutputConsumed` stamps every still-unconsumed run for
  that agent in the job, so one call covers all of them, and it stays truthful
  because by that line every image the piece will carry exists.

The general lesson: an agent that runs once can be marked where its output
lands; an agent that runs many times per piece has to be marked after the last
of them, or the record understates it exactly as badly as a blanket stamp
overstates it.

## §564–§567 · Release truth: what is running, and what a green run means

**H0 of `docs/production/HALYARD_PRODUCTION_PROGRAM.md`.** The programme asks
for one trustworthy release state before anything is built on top. Four things
were in the way, and each was a *verification* that had stopped verifying.

### §564 · A suite that skips reports green, and forty-three of them were skipping

CI had been red since 2 September on one step: `packages/db/src/types.gen.ts`
was stale — **thirteen tables and thirty-nine migrations behind**. A failing
step ends a GitHub Actions job, so **typecheck, lint and test never ran at
all** for four days. One known-red step was hiding the state of three others,
and when the types were regenerated, lint turned out to hold **seven errors**
of its own that nobody had seen.

Two fixes, and the second matters more than the first:

- `if: '!cancelled()'` on every check from the types step down. A job that
  cannot report the other three checks is not reporting a result, it is
  reporting the first thing that broke.
- `HALYARD_REQUIRE_DB=1`, set in CI and by `pnpm verify`. Forty-three suites
  guard on `databaseAvailable()` and **report green when it returns false**, so
  a run whose Postgres never came up looked exactly like a clean one. §395
  found the worse version — connection exhaustion also lands there, so a suite
  that could not get a connection went dark rather than red. Required mode
  turns the skip into a failure that names the URL and the reason.

  The contrast, measured: the same command against an unreachable database
  reports `1 passed, 2 skipped` without the flag and fails with the reason
  with it.

**Rejected:** wiring the database into `vitest.config.ts` by default. §456
already settled that — a default that can take down the database you are
developing against, and that fails on a fresh clone, is worse than the skip.
The flag says *this run is being believed*, which is the honest place to draw
it.

`./scripts/verify` (`pnpm verify`) is the whole path in one command, because
"is the repository green?" previously had no answer you could run: the steps
lived in CI's YAML and two paragraphs of `CLAUDE.md`, and the way most people
ran the tests skipped a third of them.

### §565 · The documented way to run the tests was also the way to spend money

Gotcha 12 tells you to source `apps/web/.env.local` so the database suites stop
skipping. That file carries every *other* real credential too, and the provider
clients all fall back to `process.env`. **Four tests in `generate.test.ts` were
buying a real OpenAI generation on every full run** — one of them under a
comment promising the block "never touches a provider", because
`generateHandler` builds its model client *before* it reaches the connector
that was supposed to fail first.

§479 found one such test and fixed that test. This fixes the class:

- `vitest.setup.ts` refuses every non-local `fetch` and replaces paid keys with
  a sentinel. Two guards rather than one, because the network guard also covers
  publishing and any provider whose key is set somewhere the file cannot see,
  while the sentinel covers a transport the wrapper missed.
- `HandlerContext.createLlm` is the seam. Production leaves it undefined and
  gets the real factory; a test hands over a client that cannot spend.

Keys are replaced rather than deleted deliberately: many code paths branch on
"is a key configured at all", and deleting would make the suite test the
unconfigured branch instead of production.

Evidence it was real: `generate.test.ts` went from **16s to 2.9s** once it
stopped making network calls.

### §566 · The database now says which migration it was built to

There was no migration bookkeeping at all on the path CI and the laptop use —
`db-reset.ts` applies every file and records nothing. Production is *worse*
rather than better: the Supabase CLI keeps its ledger in
`supabase_migrations.schema_migrations`, a schema the application cannot see
and CI does not have. The two environments had **no marker in common**, so no
check could compare them.

Migration 0082 creates `schema_version`: one row, in Halyard's own schema,
written by the migrations themselves — therefore true wherever the migrations
ran, by whichever runner. `EXPECTED_SCHEMA_VERSION` in `@halyard/db` is the
other half, a constant rather than a directory read because the comparison runs
in a server component on Vercel where `supabase/migrations` is not deployed.

The contract this creates — every new migration stamps its own number — is kept
by `schemaVersion.test.ts`, which reads the migrations directory and fails when
the newest file does not stamp, when the numbering has a gap, or when the
constant disagrees. Gotcha 1's shape, and the same answer `assetKinds.test.ts`
gives it.

### §567 · Two tiers, one database, and nothing could say what any of them were

Halyard deploys as Vercel plus Railway against one Postgres, released
independently. The worker wrote a commit SHA into its heartbeat (§243) and
**nothing ever read it**; `staleWorkers` had been written and tested since §243
and had **no caller on any runtime path** — the §562 shape exactly, where the
capability exists in full and the failure it catches still happens in silence.

`packages/core/src/release/` is now the one definition of release identity and
worker freshness, and `/master/system` is the caller. The worker's heartbeat
carries build time, environment and the schema version it sees alongside its
kinds; `/api/health` carries the web tier's commit unauthenticated, which is
what §174 built that endpoint to answer and then only half-answered.

Three judgements worth recording:

- **A revision mismatch warns; it does not fail.** A deploy in flight looks
  exactly like this, and a status page that screams through every release
  teaches the operator to ignore it. What makes it actionable is the job-kinds
  check beside it.
- **A database behind the code fails; ahead of it warns.** Behind means the
  code will reference columns that do not exist. Ahead is a migration landing
  before a deploy, which is the safe order.
- **The web tier is compared against the *freshest* worker.** Gotcha 13: two
  workers race, and one is usually a leftover. Comparing against a stray
  reports a mismatch that is real but not the one the operator is looking at —
  the stray belongs in the stale list, and that is where it goes.

Everything reports `unknown` rather than `ok` when it could not be measured,
including the literal string `unknown` that `next.config.ts` bakes into
`HALYARD_RELEASE` when Vercel supplied no SHA — an absent value wearing a
value's clothes, and rendering it as a commit would be confidently wrong.

**Not done here, and deliberately:** the E2E job has been timing out at its
20-minute ceiling since before this work, and production's own
`publishing_enabled` could not be read because no production database URL
exists on this machine. Both are named in `docs/STATUS.md` rather than assumed.

## §568 · The E2E suite tests a UI that was renamed out from under it

Running E2E as part of H0's exit gate found **49 of 64 desktop tests failing**,
and the shape of the failure is the point. The studio reorganisation renamed
nearly every screen — `/agents` → `/master/crew`, `/brain` → `/master/product`,
`/system` → `/master/system`, `/campaigns` → `/rundown/campaigns`, `/take` →
`/wires/take` — and the specs were not moved with it. **Thirty-five distinct
routes across twelve spec files now 404.**

From outside that does not look like a wrong URL. Each test waits ten seconds
for a heading that is sitting on a 404 page, then the test times out at sixty
seconds; the job's ceiling is twenty minutes, so **the suite never finishes and
the reason never appears anywhere**. That is what the CI `e2e` job has been
doing — it has been reported as a timeout, and the timeout was a symptom.

`e2e/routes.spec.ts` reads the app router's own directory tree and every
`page.goto` in the suite and compares them. It is gotcha 1's shape — a list
written twice, drifting silently — and it gets gotcha 1's answer, the one
`assetKinds.test.ts` gives. **456 milliseconds, and it names all thirty-five.**

**Why the routes were not simply repointed.** The reorganisation rewrote the
screens as well as moving them: `Pause all publishing`, `queue-item-…`,
`Conversations are not saved yet` and `There is no auto-reply in this system`
are all asserted by specs and **exist nowhere in the app**. Repointing the URLs
would move each failure from "404" to "text not found" without making a single
test true. These specs need rewriting against the screens that exist, and those
screens are themselves about to be redesigned
(`docs/production/UI_PRODUCT_REDESIGN_SPEC.md`) — so rewriting them now is work
done twice, and H0 explicitly defers the UI.

**Where the check lives, and why that is not a dodge.** It is an E2E spec, not
a unit test. The unit and integration suite is genuinely green — 292 files,
3,915 tests, nothing skipped — and E2E is genuinely broken. Putting the
detector in `vitest` would have made the honest report red in the wrong place;
putting it in `e2e` makes the broken suite fail in half a second with the list
instead of in twenty-five minutes with nothing. Neither is a skip: §562's rule
holds, and a suite that reports green because it never ran is what this whole
work package exists to abolish.

**Run first, or it never speaks.** As an ordinary spec the check sorted after
most of the suite, so the twenty-minute ceiling arrived before it did and the
job still reported nothing. It is a Playwright *project dependency* now
(`e2e/preflight.setup.ts`): both browser projects depend on it, it opens no
browser and touches no database, and when it fails the rest are skipped.
Measured: **584ms, 145 tests correctly did not run** — against twenty minutes
of timeouts saying nothing.

**Handed on, not hidden.** Repairing the E2E suite against the current screens
is the next package's work, and it is named in `docs/STATUS.md` and in the H0
evidence section of the production programme rather than left as a mysterious
CI timeout.

## §569 · CI's encryption key was one byte short, and nothing could see it

The first CI run after §564 lifted the masking passed generated types,
typecheck and lint — the three steps that had not executed in four days — and
failed on Test with a precise reason:

```
TOKEN_ENCRYPTION_KEY must decode to 32 bytes, got 31.
```

`dGVzdC1rZXktdGVzdC1rZXktdGVzdC1rZXktdGVzdA==` decodes to
`test-key-test-key-test-key-test`, which is thirty-one characters. `loadKey`
refuses anything but a 256-bit key, so **every suite that seals a token has
been failing in CI for as long as that value has existed** — and nobody could
know, because the generated-types step ran first, was red, and a failed step
ends the job. This is §564's thesis demonstrated the same hour it landed: what
one red step hides is not nothing.

It passed locally because `apps/web/.env.local` carries a real 32-byte key, so
the two environments disagreed and only one of them was ever looked at.

`ciKey.test.ts` reads the value out of `.github/workflows/ci.yml` and decodes
it. Reading the workflow rather than restating the constant is deliberate — a
copy here would be gotcha 1 one layer along, two places holding one value. The
value lives in YAML that no compiler and no linter reads, so a test is the only
thing that can hold it.

Not a secret, and worth saying so in the file: CI seals throwaway tokens in a
throwaway database.

## §570 · Next's `env` block is a text substitution, not an environment

Production came up on the H0 build and answered `/api/health` with the right
commit and **`builtAt: null`**. The commit was right because it comes from
`VERCEL_GIT_COMMIT_SHA`, which Vercel really does set at runtime. The build
time was null because `HALYARD_BUILT_AT` is not set anywhere at runtime at all.

`next.config.ts` declares it in the `env` block, which reads like it sets an
environment variable and does not. Next implements `env` as a **static
replacement of the literal source text** `process.env.HALYARD_BUILT_AT` with
the value, at build time. Any dynamic reach for it — `env[name]`, a spread of
`process.env`, a loop over candidate key names — finds nothing, because at
runtime there is nothing to find.

`releaseIdentity` searches its keys dynamically, which is exactly right for the
worker, where Railway sets real variables, and silently wrong for the web tier.
Worth noting how it presented: not as an error, but as one field of a status
panel reading blank — the failure mode this whole work package is about.

`apps/web/src/lib/webRelease.ts` writes both names out in full, once, and every
web caller goes through it. The comment there says the thing a future refactor
needs to know: **do not fold those two lines into a loop**, because the
substitution is textual and the value vanishes the moment the expression stops
naming the variable outright.

## §571–§573 · H0.5: repairing the release gate the E2E suite was supposed to be

H0 shipped with `verify` and `build` green and `e2e` red, and said so. That is
not the exit gate the programme asks for — a reproducible green release path —
so this package finishes it. Three things were found on the way, and two of them
were live defects rather than test problems.

### §571 · Six links called "Connect", and no way to say which

The connections screen renders one card per account and a link named `Connect`
on each. Nothing distinguished them: no id, no accessible name beyond the verb.
That is a real accessibility defect — six identically-named links on one page —
before it is a testing problem, and it is why the OAuth specs had been keying on
`#brand-x`, an anchor the reorganisation dropped.

`Sheet` takes an optional `id`, and the connections card passes
`${persona}-${platform}`. It is a fragment link target as much as a selector:
"the Instagram row" is a thing an operator should be able to link somebody to.

### §572 · A test suite that could only pass on one laptop

Repointing 58 dead route references was necessary and nowhere near sufficient.
Underneath were assertions that could never have passed anywhere else:

- `accounts.spec.ts` asserted the handles `@recipe.fix` and `@kinolog.app` —
  which exist in one developer's database and in no seed. On the fresh
  `db:reset --fresh --seed` that CI runs, neither is there. It now reads the
  accounts out of the fixtures and asserts every one of them renders, which is
  what §497 actually promised.
- `oauth-connect.spec.ts` iterated `['tiktok', 'pinterest', 'youtube']` as
  "platforms with no developer app", under a comment saying they have no
  credentials locally. Whether they do is a property of whichever `.env` was
  sourced — two of them are configured on the machine this was rewritten on, so
  the test failed for being *right*. It now asks the page which platforms report
  no developer app and holds every one of them to the rule.
- The same spec proved "what we tell you to register is what we send" by
  clicking Connect on a card that only exists when a developer app happens to be
  configured. The sending half is proven by the brand-X test; this half now
  checks every disclosed callback URL against the origin the app is served from,
  which is true in every environment.

The pattern: **a test that depends on ambient data or ambient configuration is
not a test of the product.** Each of these was rewritten to read its own
fixtures or to derive the population from the page.

`daily-path.spec.ts` was rewritten wholesale against the Gallery. The old queue
put Approve, Reject and Regenerate on every card in a list; the Gallery is
monitors that open, and the decision is made on the piece — deliberately,
because approving is a judgement about a render and a set of gates and neither
is legible on a thumbnail. The interactions moved; the contracts did not, and
the contracts are what the file still asserts.

One of its tests asserted behaviour the product had deliberately stopped:
regeneration used to set `status = 'draft'`, which took the piece out of every
queue filter so an operator who asked for a change watched it disappear.
`adjustItem` fixed that on purpose. The test now asserts the current promise —
the note is recorded, a correction job is queued, and **the piece stays in the
room**.

**Retired:** "editing copy preserves the original for learning". `editItem` is a
server action with no caller — the inline-edit affordance is gone from the
screen, so there is no user path for an end-to-end test to walk. The action is
orphaned (§562's shape) and is named in `docs/E2E_CONTRACT.md` for whoever
restores an edit path.

### §573 · Every "Ask for a change" button was dead

Found by writing the test that presses one. All eight adjustment buttons
answered **500**: they are `<button name="adjustment" value="rewrite">` inside a
`<form action={adjustItem}>` — correct HTML, correct React — and the value never
arrived, so the action threw `There is no "" adjustment.`

The whole creative-correction loop was unreachable from the UI. Nothing caught
it because no test had ever pressed one of those buttons: the E2E suite was
still clicking a *Regenerate* button on a screen that had been replaced, so it
failed for the wrong reason and the right one stayed hidden behind it.

Each button now binds its own id (`adjustItem.bind(null, a.id)` via
`formAction`) rather than depending on the submitter being serialised into the
action's FormData. Unambiguous, and it cannot silently become empty again. The
FormData read is kept as a default, but nothing reaches it: no control sends an
`adjustment` field now, and `rewrite` and `reground` carry no condition, so
there is always at least one button and implicit submission activates the first
one.

This is the argument for the whole package in one defect: a broken E2E suite is
not a tidiness problem. It is the absence of the only check that presses the
buttons.

## §574–§577 · What repairing the tests found

H0.5's premise was that a broken E2E suite is not a tidiness problem. Four live
defects and nine orphaned features later, that is no longer an argument.

### §574 · The launch batch did nothing, silently

`generateLaunchBatch` read `formData.get('product')`. The form has always sent
`productId`. So it got an empty string, `buildLaunchPlan('')` found no accounts,
nothing could be placed, and the action redirected to `?error=` — which the page
did not render. **The button did nothing, said nothing, and had done so for as
long as the two names disagreed.** `discardLaunchBatch` read the same wrong name,
and failed even more quietly: its `delete` matched no row, so Discard reported
success and threw nothing away.

Fixing it exposed the next defect in the same dead path: the audit row wrote
`productId` — `recipefix` — into `audit_log.entity_id`, which is a `uuid`. The
whole action raised after staging every row. Two bugs stacked in a path nothing
had ever executed to the end.

The page now renders the refusal, because an error redirect nobody displays is
a silence with extra steps.

### §575 · Where a post sends people, before it is approved

`destination_type`, `destination_url` and `destination_reason` are fetched by
`getQueueItem` and were rendered nowhere. The router's decision — which is part
of what an operator approves when they approve a post carrying a link — was
visible only in the database. It is on the piece now, with its reason, because a
destination without one is a URL rather than a decision.

### §576 · Nine screens with no `<h1>`, and a colour below AA

The accessibility suite could not reach most of the app while its routes were
dead. Once it could, it found that **every studio screen had zero `<h1>`
elements** — a screen reader's outline started at nothing — and that
`--color-faint` was 3.70:1 on the dark ground, under AA.

The Slate has always been the top-level thing on a studio page: it names the
room and the question the room answers. It is an `<h1>` now, and `PageHeader`
became an `<h2>` with a `level` prop for the one page that lives outside the
shell.

`--color-faint` moved to `#708b86`, solved the way §174 solved `muted`: against
the grounds the text actually renders on rather than one nominal token. Faint
text sits on a composite (`rgba(8,17,15,0.5)` over `berth` and `hull`) and on
`deep`, and the old value failed all of them. `#6f8a85` was tried first and
clears only the composites — 4.47 on bare `berth`, under AA — so the value
shipped is the lightest step that clears 4.5 on every dark ground including that
one (4.53). `dmut` stays at 6.74, so the hierarchy is unchanged.

Both were regressions, both were invisible, and both were found by a test suite
that had been red for so long nobody was reading it.

### §577 · The credential scrub was guarding names nobody uses

`vitest.setup.ts` replaced `INSTAGRAM_CLIENT_ID`, `THREADS_CLIENT_ID` and
`PINTEREST_CLIENT_ID` with a sentinel. Those three platforms read `*_APP_ID` and
`*_APP_SECRET` (§173, §184). **Six variables that do not exist were scrubbed;
six that do were left in place.**

No request escaped — the setup's other guard refuses every non-local `fetch`
whatever credential it carries, and that is the layer that matters. But a
defence-in-depth pair with one half guarding fictional names is a single defence
wearing a second one's name.

The list stays a literal in the setup file: it runs before every test file, and
pulling the adapters barrel into that path costs every suite. What is new is
`credentialIsolation.test.ts`, which reads `PLATFORM_CLIENT_ENV` and fails when
the two fall out of step — gotcha 1's answer, and the same shape as §569's check
on the CI key. Verified adversarially: restoring the old name fails with
`expected [ 'INSTAGRAM_APP_ID' ] to deeply equal []`.

It also asserts the *outcome* rather than the intention — that inside a running
test, any of those variables that is set holds the sentinel and not something
that could authenticate.

### The nine orphaned actions

Written, exported, reachable from no control: `editItem`, `publishNow`,
`discardLaunchBatch`, `createCampaign`, `approveTake`, `discardTake`,
`addWatchTerm`, `setWatchTermEnabled`, `collectWatchTermsNow`. You cannot edit
copy, publish now, discard a batch, create a campaign, queue or discard a Daily
Take, or set a watch term — and Finds tells you it needs a watch term.

Every one of them was invisible for the same reason: the test that would have
pressed the button was failing on a route that had moved, so it failed for the
wrong reason and the right one stayed underneath. They are listed in
`docs/E2E_CONTRACT.md`, and they are the most concrete inventory anyone has of
what the UI redesign has to reconnect.

**The general lesson, and the argument for the package:** a test suite that has
been red long enough stops being a signal and becomes scenery. Everything above
was sitting in production behind a wall of failures nobody read.


## §578 · V2 API reads refresh the existing session once

A native API 401 may omit the session rotation previously provided by campaign-page redirects. Use one same-origin, campaign-bound preview GET followed by one fresh API read, under the original shared time bound. Retain the existing encrypted vault rotation and exact evidence contracts. Do not replay a mutation, widen redirects, export cookies, treat a page as authentication proof or repeatedly retry expired grants. Persistent 401 remains unproven and requires genuine session renewal. Halyard's unrelated product/worker is unchanged.


## §579 · Native campaign evidence uses the existing private bridge

After actual session recovery, the authenticated campaign endpoint supplies full first-party configuration for a verified account even before joining. Expose one bounded read-only exact-campaign action through the existing V2 bridge instead of adopting stale public guide links or moving CR cookies to V2. Preserve original JSON bytes and reject duplicate keys, secret fields, locked counters and bounds. V2's canonical parser/rights/terms guards own interpretation; account read access does not prove joining, application acceptance or brand approval.


## §580 · Reward review is a scoped read, distinct from enrollment and cash

Use the observed native submission envelope, same-row authenticated user/campaign/URL and complete bounded pagination for a unique postpublication review. Refuse partial pages, foreign accounts, conflicting records, duplicate original JSON keys and unknown statuses. Return only the closed review vocabulary and fraud flag; no estimated earnings, settlement, application acceptance or brand preapproval. Read-only diagnostics expose counts of known review words, never private submission URLs or user identifiers. Mutations remain killed and the separate Halyard product/worker stays unchanged.


## §581 · One motion system for the render package

Motion is named by its job (change, arrival, emphasis, handover, stroke) in `video/motionSystem.ts`, and only emphasis overshoots. Dozens of slightly different springs read as assembled rather than varied. Adapted as an idea from the MIT `motion-system` skill in 60fps-Design/plugin; its SwiftUI values were rejected because a video has no touch and does have cuts and a voice. `treatments.tsx` keeps its own easing for now: it is one curve already, and moving it would retime planned pieces for no visible gain.

## §582 · A scene stands on one of the brand's colours, and its type fills the room

Grounds are derived from brand tokens and solved to measured contrast, so a dark brand needs no configuration. Consecutive scenes never share one, and the start is seeded by the piece's words so re-renders match. Rejected: a fixed palette per format, which would make every quiz look alike again, and random choice, which cannot be re-rendered. Scenes still begin on their old frames; a transition holds the outgoing scene underneath instead of moving the incoming one, because narration was placed against those frames.

## §583 · A line is illustrated only with what it already says

`device.ts` draws a percentage, year, count or crossed-out myth found in the text, and returns nothing for ranges, two figures, times, money or fractions. Asking a model to propose a figure was rejected: it could invent one.

## §584 · The quiz countdown is the frame, and the answer changes the ground

The frame drains behind the question, so time is visible without looking away. The answer sweeps in on a ground from the other side of light and dark, with the layout unchanged. The right option is the ground inverted rather than green, which would depend on colour vision and leave the brand.

## §585 · Older cards share the stage, and the scaling headline is neutral

The scaling card said "Doubling is not multiplication" for eight servings cut to two. Creative plans get a ground per beat only when no photograph runs behind them.

## §586 · Each format has a motion language

`LANGUAGE_FOR_FORMAT` replaces one default for all formats. It is keyed by format rather than merged into the treatment map, because a comparison treatment and a comparison format are different pieces. A test fails when a format is missing or two narrative formats move alike.

## §587 · Proposed: the next quality step is characters and real worlds, not more motion polish

The owner judged the §581 to §586 redesign nicer but not a big enough step, and named the Wordcrag and PlantRant trailers as the standard. Those show painted worlds, real gameplay and the real app, while our automatic videos mostly animate text. The plan is a scripted Blender lane for recurring characters, starting with Pip, and a trailer builder based on those two films. Rejected: Roblox Studio (manual, borrowed look), AI video generators (characters drift between shots), and further polish of text scenes. Proposed only. The owner has not accepted the look yet. [MARKETING_TEAM_PLAN_20261222.md](MARKETING_TEAM_PLAN_20261222.md), [PIP_3D_SPEC.md](PIP_3D_SPEC.md).

## §588 · An app is learned from its repository, and its kit is held to what is there

`learnApp` lists store copy, reading, screens, colours, type and pictures at a commit, and `checkKit` refuses a feature with no file behind it, a number none of its evidence states, a missing picture, or a word the app never uses. Taste stays with whoever writes the kit. Rejected: having a model fill the kit from a description, which invents features, and extending the RecipeFix claims pack, which other apps do not have. Known limit: the check proves a number appears in the cited file, not that the sentence is true.

## §589 · The swipe is the app's own mechanic

Slides are layouts that change from one to the next (`climb`, `shelf`, `paper`) instead of a bullet template in brand colours. The first three decks were chosen so another app's logo could not fit on them. A new app may need a new layout, and adding one is the intended path.

## §590 · Demo films are recorded by stepping the app's clock

`record.ts` drives a real web app and advances its timers and animations by exactly one frame before each picture, so the film is smooth on a slow machine and repeats exactly. Captions hang on marks set during the recording. Limits: web builds only, native apps still need a capture from a device, and the camera beat stays under 1.07 because larger zooms cropped the interface people need to read.

## §591 · Pip episodes are Python, and the stakes carry the lesson

An episode file holds its own shots; the JSON scene plan in the first spec was dropped as a worse programming language. The premise is that Pip is next on the menu, so each substitution is survival, not a tip. RecipeFix is named in one episode of seven.

## §592 · Every Pip episode opens on a problem a stranger can follow

Episode 2 was written to open on empty shells, which only worked after episode 1. It now opens from the bottom of a bowl with "Four egg whites. There are five of us." Most people will meet the series in the middle, so no opening may depend on an earlier episode. The other characters share the eggs' face code (`Egg.radius`, `Egg.skin`), so a new character is a new outline, not a new rig. Silent cuts are timed by word length and are not a judgment of the final pace.

## §600 · A demo can cut between the app and the object the app stands for

RecipeFix edits a recipe, so its film has a printed recipe on a table and a red pen that makes the same edits the app just made. `scene3d/paper_page.py` lays out the page and turns edits into timed strokes, `page_film.py` films it in Blender with a real pen and shadow, and `mk app-film` cuts those shots with the recorded app. The app plays on a phone drawn once as a still from straight above, so the screen stays exactly as sharp as it was recorded. Rejected: rendering the phone in 3D every frame, which blurs the interface and costs ten seconds a frame. The pen writes only words from a recorded result, and a wait that was cut is said on screen.

## §601 · An app that needs an account or a paid answer is filmed through its own test harness

`filmPage` films a page somebody else opened. RecipeFix's harness serves a stored real result, so the film shows the real interface with no model call, no account and no production write. The film says the result is recorded.

## §602 · The voice sets the length of a shot, and 3D shots are recut without drawing them again

The owner found the narration monotone. Directed lines with real pauses run about a third longer than flat ones, so the RecipeFix film was given three more seconds. A 3D shot now carries `drawn` (when it starts on its own render clock) and can sit later in the film; a phone shot can hold a still moment of the recording (`holds`); the pen's sounds move with their shot. `quiet` drops the band to one soft chord before the line that matters. Rejected: speeding the voice up to fit the picture, and `loudnorm` on the finished mix, which can lift the music in a pause and undo it. The mix gets one gain and a limiter.

## §603 · Each film picks its own band, and a typed card can stand in for a cookbook page

The owner noticed every demo sharing one voice and one background. `band` in a film script now picks what plays (`kitchen` or `guitar`), and the narrator is chosen per app. `paper_page.Card` draws an old typed recipe card. It is typed, not handwritten, because RecipeFix does not promise to read handwriting. Rough cuts draw every second 3D frame at half size, so the owner can react before the full render.

## §604 · RecipeFix is read by an ElevenLabs voice, and half its 3D frames are filled in

The owner rejected three free women's voices as not normal and not good enough, then picked Matilda from three ElevenLabs samples. The key stays on the owner's machine, so she is recorded there and only the audio leaves. One request reads the whole script, which keeps the delivery connected; it is cut into lines at the pauses.

Drawing every 1080 frame takes about two and a half hours on four cores; filling the quiet ones saved about 40 minutes. `halves.py` moves the two neighbours of a missing frame half the way each, which is exact for a flat page, and leaves the frames where the pen moves for the renderer. Rejected: general optical flow, which bends lettering, and a lower resolution.

## §605 · No plucked strings, and drawn frames are graded before the join

The owner disliked plucked strings under the videos and called one film washed out and old. RecipeFix now has the `keys` band: recorded electric piano, vibraphone, shaker and woodblock (CC0, VCSL), locked to the wall clock and silent through the punchline. `check_sound.py` heard the first version as a near copy of another show (0.78), so it was made short and offbeat (0.50, under the 0.55 limit). `grade.py` sets a true black and white and cools the paper on every drawn frame.

## §606 · Food is a real scan, and the music is a real recording

The owner called the modelled bananas fake and the music poor. `page_film.scan()` lays a photographed 3D scan (`.glb`) on the table, and `band: 'track'` plays a finished recording in `pieces` cut on its beats, with silence before the line that matters. Only the part of each frame that held a banana was drawn again. Scans carry their own licences: skip non-commercial ones, and put the CC BY credit in the post text. Rejected: a better modelled banana, which still looked modelled.

## §607 · A trailer explains the value, a demo shows one feature

The owner kept the banana bread film as a demo of one feature and asked for a separate trailer. The trailer is one web page whose every scene starts on a beat of the chosen track, stepped frame by frame in a headless browser. It draws in about four minutes, so notes are cheap to act on. The track comes first, then the script, then the scene times. Its page, recordings and voice stay in the private app kit, because this repository is public.

## §593 · The animation lane is a skill, and characters are outlines

The owner loved Pip episode 1 and asked that the method not be forgotten and work for other characters, looks and apps. `animated-series` holds the method: story engine, writing rules, acting rules, order of work, critique. A character is a subclass of `Egg` with its own outline, a series has its own set file, and `--look` changes the finish. Proved with `sample_ledge.py`, which shares nothing with the kitchen. Rejected: a generic scene format, for the reason in §591. Known limit: a full episode still takes hours to draw on four cores.

## §594 · Pip is the host, and the running order waits for the films

The owner withdrew the agreed lineup: make the ideas, choose the order afterwards. He also set the priority (entertaining, then funny, then educational) and asked for stars other than eggs, cliffhangers, and length decided by interest instead of a 25 second limit. Each idea is therefore cut as a small rough first (`--width 270 --samples 3 --step 2`), which takes minutes instead of hours, and only a rough he has watched earns a full render. Rejected: finishing one episode at full quality before showing the next.

## §595 · A marketing plan is written by judgement and held by code

`strategy.ts` refuses a plan whose shares do not add up, whose posts claim a feature the kit lacks, break a platform's limits, repeat a caption across platforms, or mostly ask for something, and any belief with neither a source nor the word guess. The calendar is worked out, not written, and an empty slot is printed as work to make. Rejected: having a model fill a month of posts, which hides the gap between ideas and finished pieces, and extending the RecipeFix schedule, which other apps cannot use.

## §596 · Results are read against the account's own ordinary post

`readResults` compares middles, not averages or records, on the one signal each platform counts, after 72 hours and 100 views, with at least three posts of a kind. Below that it says "too early" and moves nothing. A missing number is null, never zero. The limits (1.5 times, half, three posts) are starting choices, not findings. A test may change one trait only, or the plan is refused.

## §597 · The rules of a play-along film are run, not animated

`playOut` applies each letter rule to the words on the wall and throws unless every rule removes something and exactly one word is left, so a film cannot knock out a word that should have stayed. Recording now stops the page's clock before the first frame: a Sprint timer had been counting the time each screenshot took.

## §598 · Narration is directed inside the model, not bent afterwards

The owner found the narration flat in every film. `voice.py` now reads directions written into the script and applies them to Kokoro's own phoneme lengths, pitch and loudness before it makes sound, by opening the ONNX graph at those three points. A line is spoken in one pass and opened at its silences; speaking phrases separately was tried first and mumbled short words. Rejected: a vocoder over the finished recording, which smears it; Pocket TTS, which dropped words from our lines and needs credit; Supertonic, whose voices had less range in our test and use limits in the licence. Chatterbox could not be downloaded here and remains the one to try if real acting (sighs, laughs) is needed. Kokoro is Apache 2.0. Measured on the same line, pitch range went from 11.5 to 16.6 semitones. No one has judged it by ear yet.

## §599 · A riddle film gives the answer

The first cut of the word histories film left the answer for the comments. The owner wanted a wait and then an explanation, so `think` counts down on screen and a rung can break off the ladder. This replaces the plan to test held-back answers first.

## §604 · One copy of the skills, found by both Claude and Codex

Codex reads `.agents/skills` and `AGENTS.md`; Claude reads `.claude/skills` and `CLAUDE.md`. `.agents/skills` is a link to the Claude folder, so there is nothing to keep in step. Codex 0.179.0 listed the skills by name without their descriptions when run signed out, so `AGENTS.md` carries a short table of which skill does what. Rejected: a second copy of the skills, and a personal Codex setting that would have to be repeated on every machine.

## §605 · Every show has a card, and a voice belongs to one show

The owner noticed all the films shared one voice and one background sound. `scene3d/shows/` holds each show's voices and music. `new_show.py` will not start a show with a voice already taken at that pitch, and `check_film.py` fails a film that shares one.

## §606 · Flatness is measured, clarity is asked

`check_film.py` measures melody, speed, loudness, pauses, interruptions, long shots, sources and delivery. Its limits come from takes the owner judged. All earlier films failed on loudness, because the mixer levels every line, so `LOUD` was added. Whether a stranger follows the story cannot be measured, so the check writes a packet (pictures, words, questions) for a reviewer who has not seen the script, and keeps the expected answers outside it. Rejected: letting the maker score their own film, which is how "I need a cloud" got through.

## §607 · A page that draws itself is a method of its own

`mk app-page` films any page with `seek(t)`. The PlantRant films were made this way in minutes with private scripts tied to one machine; this is the reusable form.

## §608 · Characters are acted by Chatterbox, narrators are read by Kokoro

The owner liked the pictures and not the voices: one slow pace, no drama. `perform.py` runs Chatterbox (MIT, local, CPU) from ten-second samples made with Kokoro, so no real voice is copied, and directs each line by heat, words a minute and loudness. Lines were also being levelled to the same loudness in `sound.py`, so a shout could not be louder than a whisper; `db` now sets that. ElevenLabs is available but the owner wants it saved for lines that need it. Not proven: how it sounds to him.

## §609 · Pace is edited on a clock, not in the shots

`kit.Cut` maps story time to film time from the recorded line lengths, a chosen silence before each line and a few pinned beats. The same choreography plays faster under fast talk. Rejected: retiming every key by hand in seven films, and speeding up finished video, which also speeds up the pauses that make the jokes.

## §610 · Better pictures came from light and lens, not from more samples

Side by side at the same resolution, window sun on a darker wall, shallower focus and a grade changed the picture more than samples or size did. Lean, stretch and trailing hands are computed from speed in `Egg.act`, so every film gets them.

## §611 · A look is a way of moving, not a finish

The owner loved the Q and U film and asked whether the lane can do another animation style. `--look clay` only changed the surface of the same 3D models, so three looks were built from nothing: cut paper and 1930s ink on canvas (`packages/marketing/flat`), and clay letters in Blender (`scene3d/broken_letters_clay.py`). Each has its own characters, set, joke and rules of movement. Rejected: an AI video model, which costs money, cannot hold a character still between shots and cannot be corrected one line at a time; and a style filter over finished 3D frames, which keeps the 3D movement and gives itself away.

## §612 · Music comes from recorded instruments, and likeness is measured from the sound

The owner heard the same background everywhere. He was right: scored on the audio, the first Q and U film was 0.72 like a Pip short, and Pip films score 0.6 to 0.9 against each other. All of it was made from the same few functions in `sound.py`. `band.py` now plays the Versilian Community Sample Library (CC0, commercial use allowed, no credit needed). `check_sound.py` compares bands of hearing, movement, attacks and decay, and fails above 0.55. That number was set from our own films; no listener has tested it. Rejected: comparing the words on the show cards, which passed films that sounded alike, and buying a music library, which nobody approved.

## §613 · A film gets one gain, never a levelling pass

`mk app-page` finished its sound with single-pass `loudnorm`, which raises quiet lines and lowers shouts, undoing the acting. It now measures the film once and applies one gain and a limiter, as `film_sound.py` already did.

## §614 · Sets are shared by file, and a film never imports another film

Importing a film to borrow its fridge also loads that film's words and clock, so a half-recorded film broke an unrelated one. Anything two films use now has its own module: `lamp.py`, `cold.py`, `fruit.py`. Rejected: one growing `kitchen.py`, which every film would have to build and hide.

## §615 · The banana does not hold a vape

The approved idea was a guy who vapes. Apps limit tobacco and vaping content and the exact line for a cartoon is not something we can confirm, so he has no device: Pip accuses him and he says it is just his breath, which for a ripe banana is true. The joke survives and the risk does not.

## §616 · No plucked strings

The owner named the sound he was tired of: the plucked strings behind every Pip film. `check_film.py` now fails a show whose card or script has them, recorded or synthesised, unless the card quotes him asking for them. The cut paper clip lost its strumstick for a chugging harmonica, bass recorder and ocarina. Rejected: turning the strings down, which leaves the same soundtrack, only quieter.

## §617 · Felt and a quick cartoon, not the talking fruit

The owner asked which other animation does well on TikTok. TikTok's own pages could not be opened from here, so this rests on articles and an index of 76,889 videos. Felt (Andrea Love, about 2.3 million followers) and simple 2D (several accounts from 4 to 10 million in an older list) have large, lasting audiences and can be made by the tools we have. Rejected: glossy AI fruit dramas, whose one hit reached 300 million views and whose typical video gets about 2,500. Rejected for now: faces drawn on real food, which needs the owner to film something.

## §618 · The film-style finish is gone

The owner said the new roughs looked "a little washed and old". Glow, tinted shadows, dark corners and a soft tone curve each looked cinematic alone; together they made a new film look like an old one. `finish.py` now only adds color and a crisp edge, `render.py` uses the high-contrast tone curve, and window sun and rim light are lower so faces do not burn out. A rough that he judges for quality is drawn at 540 wide, not 360: a third of the picture was simply missing.

## §619 · Voices are never stretched

`perform.py` was speeding lines up by as much as 35 percent to hit a pace, and he heard it. It now picks the take closest to the pace, then takes time out of the pauses inside the line, or gives them more. The words themselves move by 6 percent at most when faster and 12 percent when slower. Targets are capped at 215 words a minute.

## §620 · Real instruments, one band per film, nothing plucked

He heard the same plucked strings in every film, because every score was the same few synthesized notes. `grooves.py` plays recordings from the VCSL library (CC0) through `band.py`, each film gets its own band, and a groove stops dead for a joke. `check_sound.py` compares films by ear-like measurements. Rejected: more synthesized instruments, which kept sounding like cousins.

## §621 · Every film is checked against a trend report that goes stale

The owner wants Halyard to keep up with what works on TikTok and tell him, for Pip and for every app. A written guide would be out of date in weeks and nobody would notice, so the report is dated data: each finding has a link and says rising, steady, fading or avoid, and each idea names the findings it rests on. `trends.py` fails a report older than ten days, a finding with no link, and an idea resting on something to avoid. `check_film.py` runs it on every film, and the `trend-scout` skill says how to write the next one. Rejected: scraping TikTok, which its robots file forbids; and showing the report in the web app for now, which would mean a production deploy the owner has not approved.

## §622 · A still post is drawn again for each place, and measured where it lands

The owner asked for carousels and X posts to get the upgrade the films got. The old lane (`app-slides`) had five fixed layouts and one shape. `mk app-post` takes a drawing that lays itself out from the safe area it is given, draws it in each platform's own shape, records every word as it is drawn, and fails words that are small, faint, covered, overlapping or under the app's buttons. Any film look can be used, and one file can hold both a cartoon and its comic. Rejected: resizing one picture for every platform, which crops faces and shrinks words; and generated images, which cost money and cannot be corrected one word at a time. The limits on words come from one vendor's count of 327 viral slideshows.

## §623 · Making a cartoon or felt film is two commands

The felt and cartoon films took a dozen hand steps in three folders, and everything that made them good was inside one film's file. The wool, the faces and the people are now toolboxes (`scene3d/felt.py`, `flat/doodle.js`), `new_film.py` starts a film that already runs, and `make.py` redoes only what changed. The older films still draw the same pictures. `life_story` was made this way to prove it.

## §624 · Finished music comes from a shelf of read licences

The owner asked for much better background music, free and allowed for commercial use. Twelve CC0 tracks are listed in `scene3d/music/shelf.json` with the page the licence was read on, the date and the file's hash. `check_film.py` fails any other track, and a track two shows share. The files come from a public mirror because the original sites cannot be opened from the cloud; the mirror's own label was not taken as proof. A sound classifier was used to leave out plucked strings and singing, and no person has listened yet. Rejected: the most popular free sites as a first choice, because their tracks are often registered for automatic claims or need a credit; and FreePD, which has closed, so its licence can no longer be read.

## §625 · Every Pip gets its own recorded band, and the old scores keep their timing

**Chosen:** `grooves.Orchestra` stands in for the synthesized instruments when a film declares a `BAND`. The ten films written for plucked strings keep every musical cue where it was and play it on real recordings, a different set per film (a drunk saxello for the onion, fifes for the fridge). Speaking targets are capped at 215 words a minute in every lines file.

**Why:** the owner disliked the plucked sound twice, and the voices sounded sped up. The cues were already timed to the pictures, so replacing the instrument fixes the complaint without reopening the edit.

**Rejected:** writing ten new scores before the owner has judged the first two.

## §604 · Tired characters get a tired sample, one breath for a two-part line, and room at the end

The owner heard the boiled egg as weird, "Twelve minutes. You don't come back the same." as badly timed, and the end as cut off. The egg's voice sample was a worked-up man pitched down 14 percent, asked to act weary. He now has an unshifted voice and a weary sample (`"tired"` in `voices/cast.json`). The two sentences were recorded apart, with silence inserted inside the second; `"then": true` in a lines file records them in one breath and cuts at the pause. Slow lines are stretched 5 percent at most, not 12. Films hold at least two seconds after the last word, with the characters still moving. Rejected: a logo card at the end, which nobody has agreed to.

## §626 · A still post is held against its own app and against every other app's posts

**Chosen:** a kit carries a `post` section: what the posts are made of, the light, the words, the layout, the humour, what to avoid, and real screens. `mk app-post` measures the cover's colours (an Oklab histogram) and layout (a 12 by 12 grid of light). It fails a cover close to another app's on both, and warns when one is closer to another app's screens than to its own.

**Why:** posts drawn from each app's own colours still came out alike, because the sameness was in the layout. A reviewer who saw seven of them took two apps for one company, and ranked highest the posts whose words were part of the object. The limits sit where only two of seventeen covers crossed both.

**Rejected:** colours alone, which failed honest posts for apps with similar palettes; a shared set of templates, which is the sameness itself; failing on the distance to the app's screens, because a good post may leave the app's palette on purpose.

## §627 · Pip's kitchen is modern, his cast never freezes, and a knife cuts like a knife

**Chosen.** The set moves from a vintage kitchen (dark green tile, orange wood, amber lamps) to daylight, clear blue
tile, pale wood and white trim, for every Pip at once (`kitchen.py`). `alive()` in `cast.py` adds breath, a drifting
weight and small eye darts under every pose, off one film clock. Cut food is split with a real plane cut
(`shell_part` in `star_01.py`): the dull blade leans, slips and goes through at once; the sharp one lays three slices down.
The Onion opens in ordinary light with one red lamp behind him, not a red room.

**Why.** The owner said the films "still give that old vibe", that the Onion's start was red and that its cut looked fake.
Side by side, the palette was most of the age, drafts drawn at 450 px were the smear, and held poses were the stiffness.
The cut was a rubber dent in a mesh: nothing opened, so nothing had been cut.

**Rejected.** More contrast or sharpening on the old set (§601 had already spent that). A new renderer. Motion blur on
every draft frame: three times the drawing for something only the final needs.

## §628 · Pip acts with his whole body, in a room that was photographed, to sounds that were recorded

**Chosen.** `acting.py` sits under every pose of every character and reads the recorded voices: a dip before a line, a
pop as it starts, a new attitude every 0.8 seconds, a hit on each strong syllable, hands that move with it, listeners who
start and lean. `operator()` holds the camera nearer, a little by hand, and in films that list talk scenes in `COVER` it
cuts to whoever has the line. Eyes have an iris, a pupil and a wet light. The onion has arms. The wall stands three
units further back so a lens can blur it, wood is a photograph (`kit.photo`, Poly Haven, CC0) and shiny things reflect a
photographed room. A film that sets `TRACK` gets one finished song and recordings placed by `cues(real)` through
`foley.py`; nothing in it is synthesized. Every source and licence is in `scene3d/real/sources.json`.

**Why.** After §627 the owner still saw "that old feeling" and called the sounds horrible, asking for no custom-made ones.
Frame by frame he was right on both: in one two-second stretch nobody moved, the wall stood right behind the cast as sharp
as they were, and a music-and-speech model rated the old mix 0.00 for sounding professionally recorded.

**Rejected.** Another palette or more contrast (spent in §601 and §627). Hand-keying each line in thirteen films. Playing
better notes in code. Drawing on the owner's Mac for now: its graphics chip works, but the internal disk is under the
30 GB floor its storage monitor protects.

**Unproven.** The owner has not judged it, and only The Onion has a `TRACK`. The other films still use the old sounds.

## §629 · One Pip scene in five looks, before any more films

**Chosen.** The first 11 seconds of The Onion, same voices and sound, drawn five ways: bold 2D cartoon, clay, comic book,
real food with a drawn-on face, and anime. The three flat ones share one performance (`flat/pip/rig.js`) and differ only in
a look file (`cartoon.js`, `photo.js`, `anime.js`). Clay and comic reuse the 3D scene with `render.py --look clay|comic`
(`comic.py` inks the second). `shoot.mjs` and `join.py` make the films.

**Why.** After §628 the owner said the style itself had not changed, asked to see several and to think about TikTok. Glossy
3D talking food is also the look of the AI fruit dramas, whose median video got 2,529 views in Revid's 2026 index. A flat
film of this length draws in minutes on four cores; the 3D ones take 10 to 50.

**Rejected.** A 1930s ink look: the complaint is that Pip looks old.

**Picked.** The owner chose the bold cartoon for Pip on December 23. The other styles stay in the `animated-series` skill for other shows. The onion photograph is a scan by DonCoasn (Objaverse, CC BY 4.0), which needs a
credit in any post that uses it; its page was not opened, only the data set's licence field.

## §630 · The whole Onion as a bold cartoon, and the cast compared by a listening model

**Chosen.** `flat/pip/onion.js`: 26 scenes, 68 seconds, every pose hung off a spoken line, so new voices move the drawings.
Words, gaps and beats stay in `scene3d/star_01.py`; `timing.py` hands them to the cartoon and `sound.py` mixes as before.
The onion's song leaves when he loses the room and returns with him: silence is part of the joke.

**Voices.** 23 candidates and all 28 recorded lines were compared for pitch and for how well a listening model matched them to
a description of the character. Pip, the Onion and Bruno fit. The flour sack averaged the same pitch as the Onion in an
argument (about 150 against 140 Hz), so he moved to a bigger, brighter voice (`am_santa`, about 250 Hz when shouting). Four flat lines
were acted again with more heat.

**Why a cartoon can say more.** The cells have faces, the gas is a small green onion with the same eyelids, and a close-up
of one eye shows the acid. "12 hours later" is the chilling time in the Cornell test the film already quotes.

**Rejected.** A deeper Onion (`am_onyx`): lower, but flatter. Isaac's oldest note is that the voices were monotone.

**Unproven.** A model compared the voices. Nobody but the owner has listened to them.

## §631 · The Onion is the baseline, and Pip opens cold with no closing card

The owner approved the full cartoon Onion as the baseline for animation, voices, comedy and story. What makes it work is
written down in `.claude/skills/animated-series/reference-the-onion.md`, with seven questions a new film has to pass, because
"make it like the last one" is not something another session or another tool can follow.

**Proposed to the owner, not agreed yet.** The Onion is the first post. No title and no closing card: each film ends on the
next problem. "Absolutely not." is the recurring line. "Day 1. Still an egg." counts up in the caption, not in the film.

**Rejected.** A new opener made for launch, because The Onion needs no introduction. "Episode 1" in the caption, because it
tells a stranger they have missed something. A spoken sign-off, because it adds seconds after the last joke.

**Unproven.** Nothing has been posted, so all of this is judgment and other people's averages. At 69 seconds The Onion is long.

## §632 · The approved cartoon is one command, and it was remade from the skill to prove it

**Chosen:** `flat/pip/make.py` acts, times, draws, mixes, joins and checks a bold cartoon film. The owner called The Onion the baseline and wants it reachable from Codex, so its written steps were followed on this branch exactly as given. They broke in three places: the drawing script could not find a browser, the mix asked for instruments the film no longer plays and `setup.sh` never fetched, and the last step was only described. All three are fixed, and the film comes out with the same timing as the approved one.

**The checks changed too.** Shared voices are now judged on the voices heard in the film, not on a series' whole cast, and a film with a finished `TRACK` is checked for that track's licence instead of for the old score left in its file. Limits did not move. The baseline still warns on pace, one long silence and six long shots; the owner approved it as it is, so those stay warnings.

**Unproven:** a signed-in Codex doing it, and the owner's Mac.

## §640 · Real 3D phone shots from an app's own screens, and what a list of twelve libraries was worth

**Chosen.** `mk app-phone` (`packages/marketing/live3d/`, `src/appkit/phone.ts`): three.js in the browser we already drive, with
one phone, one lamp and one lens made once. Each frame is several pictures added up while the lamp, sky, lens and clock
move a little, which gives soft shadows, focus and motion blur together. The screen skips the film look, so the app's
colours stay exact, and a test holds that. Tabs now get a browser each, because the tabs of one browser share a single
graphics process and three of them drew 3D no faster than one.

**Why.** The owner sent a post listing twelve libraries and a 3D course and asked for what applies. Halyard already used
Remotion and Blender and had tested Manim and Motion Canvas. The real gap was the one the November test left open: an app
on a phone in real light took a modelled phone, a lighting pass and 13 to 15 seconds a frame.

**Rejected.** GSAP, Motion and Anime.js: good at timing moves on a web page, but `track()` already gives an exact value for
any second, so they would add a dependency and no picture. Theatre.js: no release since May 2024, and a timeline to drag is no use to an agent. React Three Fiber: a second
way to write the same scene. PixiJS: no film needs thousands of moving 2D things. Lottie and Rive: players for files we do
not have. From the course, Tripo and Mixamo: accounts, for realistic characters nobody asked for.

**Unproven.** The owner has not judged it, it has not run on his Mac, and in the cloud a second of film takes
just under a minute.

## §630 · A trailer is cut to the music, a feature demo is cut to the voice

Two films for one app were built the same way (one page with `seek(t)`, stepped frame by frame) but timed from opposite ends. The trailer starts every scene on a beat found in the recording, with the lines placed in the gaps, because its job is momentum. The demo takes its scene changes from the recorded words, read back by a speech recogniser, because its job is a joke landing on the thing being shown; a new voice take moves the picture without editing. An app written in Expo was filmed from its web export with the page's clock stepped one frame at a time, so the footage is the real app at an even speed. Rejected: one timing method for both, which made the trailer wait for sentences and the demo step on its punchlines. Numbers 600 to 626 are used on sibling branches.
## §633 — One Pip a day, and a film is now two files

The owner approved The Onion's post and asked for one Pip a day, with the next several made. Seven follow it: The Eggnog, Sink
or Float, The Steak, The Bread, Fridge or Counter, The Banana, The Chili.

**Chosen.** The Onion's shape, written once. `flat/pip/props.js` holds what every drawn film shares: the regulars, shapes,
notes, the fridge, finding a line. A film is a scene file (`flat/pip/NAME.js`), a `toon_NAME.lines.json` (who, words, heat,
silence before) and a short `toon_NAME.py` (song, recorded sounds). `drawn.py` turns those into what `timing.py`, `sound.py`
and `perform.py` already read. Every scene starts from a spoken line, so a new take moves the drawing by itself.

**Scripts rewritten, not converted.** The 3D versions explained first and joked second. Now a character is wrong about itself
and the fact is what proves it: the steak confesses while explaining its colour, the bread thinks the fridge is a spa, the
American egg learns that it has been naked. "Absolutely not." answers the last line of each one.

**Music.** One CC0 song a film, all by Loyalty Freak Music, licences in `scene3d/real/sources.json`. Checked by a listening model
for plucked strings, which the owner has ruled out. Sounds stay recorded, and only where the thing is seen.

**Rejected.** Reusing the 3D recordings, because the voices were cast for other scripts. A shorter pipeline that reuses one set of
poses, because repeated movement is the note the owner gives most.

**Unproven.** Models checked the words and the loudness. Nobody but the owner has listened. No Pip has been posted.

## §634 — Calmer Pips, and a British egg that cannot be misread

**Shaking.** The owner liked the films and said the shaking was "too long and too much", with some allowed for emphasis. The cause was
shared: every scene could ask `camera()` for a shake that lasted the whole shot, and every syllable knocked the body. Now a shake under
8 is ignored, a bigger one is halved and dies within about a third of a second, and syllable hits are softer. Frame-to-frame jitter fell by
40 to 60 percent in the six finished films. Rejected: removing shake altogether, because the owner wants it on the big moments.

**Fridge or Counter.** The British egg was brown with dirty patches, had never been washed, and the white egg asked to touch him. That
can read as a race joke, which the owner has ruled out. He is cream now with no patches, and the ending is about his coat: "Can I borrow
it?" "It's attached." "Then I'm moving to London!" The fact is unchanged.

**Sink or Float** lost two lines and about five seconds. **The Bread** and **Fridge or Counter** end on different last shots, because
"Absolutely not." with the same pose had started to repeat.

**Unproven.** Checked by frames, a speech recogniser and a loudness meter. The owner has not judged the new cuts. Nothing is posted.

## §650 — A Pip with depth, as a test beside the daily films

The owner sent a guide to making motion design with code and asked for a bigger, more impressive Pip for TikTok. Chosen: keep the bold cartoon he approved and give it a third dimension (`packages/marketing/toon3d`), in one unbroken shot that loops. The look he likes stays; what is new is the camera, the time-stop and the loop. Rejected: the guide's glossy 3D (he turned that look down for Pip), its music made in code (he wants recordings), its seven agents (cost), and its Glint tool (needs a graphics card and is built for product shots). The daily series is unchanged until he has seen this. Numbered 650 to stay clear of the branch that makes the daily films.

## §651 — The Onion in depth, by reusing its acting rather than writing it again

The owner called "The Pan" incredible and asked to see that day's film, The Onion, in the same style. Chosen: run the drawn film's own acting code with nothing drawn, and stand its poses up in 3D (`toon3d/acting.js`, `doll.js`), with the camera running along one counter instead of cutting. The approved story, voices, timing and sound stay untouched, so he is comparing one thing only. Rejected: writing the film again by hand (slower, and it would drift from the approved one) and new sound (the approved mix fits). He has not yet chosen between the two. He wants 3D used where it lifts a film, not everywhere.

## §652 — The Onion calmed: big camera moves are for three moments, not thirty

The owner liked The Onion in depth but said it moved too fast in the opening and at scene changes. Two causes: the camera whipped across the counter at every change of scene, thirty times in seventy seconds, and circled up to thirty degrees within a shot; and the voices themselves left no air. Chosen: plain cuts, a drift capped per second (`DRIFT` in `toon3d/onion.js`), one opening shot that starts on Onion and pulls back to bring Pip in, a new speaker on screen 0.22 s before the line, and the dive into the onion, the way out and the phone kept as the only real moves. The drawn film was calmed at the same time and both use one timing and one mix (`flat/pip/onion.js`, `scene3d/star_01.py`), so the two differ only in look. Rejected: slowing the voices (they would sound wrong) and slower whips (still thirty places where nobody knows where they are).

## §653 — Whole people in the part of the screen nothing covers

The owner found the calmed Onion zoomed in too far, with things cut off. The framing came from the drawn film, where a flat picture can run past its edge; in depth, perspective makes the same framing tighter. Chosen: every shot has its own room (`ROOM` in `toon3d/onion.js`: further back, and a shift), judged on four moments a shot with TikTok's button column and caption area marked, and lettering kept clear of the buttons. Only the dive into the onion and the forks may cross the edge. Pip no longer walks out of frame with the soup. Rejected: scaling the finished picture down, which leaves borders.

## §660 · Production, staging and short feature branches

The owner asked for all work on GitHub with production, staging and feature branches. `main` is production, `staging` replaces `develop`, `creative` and `distribution`, and everything else is a short branch that is deleted after it merges. Old branches become `archive/` tags, so no commit is lost. The unfinished publishing work stays on its own branch instead of on `staging`, because `staging` must always be fit to release and that work needs database changes first. Rejected: merging everything at once, which would have made the next release wait for the riskiest part. Numbers 595 to 640 were used on several branches at once, so a few appear twice: go by the title.
## §635 — "Absolutely not." is kept for when it fits

Pip ended every film on "Absolutely not.", so it had stopped being a joke. The owner, December 24, asked for it only where it fits very
well, and for other lines that still sound like Pip. Of days 2 to 15 it stays in Breakfast (Garlic's "You up?") and Sink or Float (Milk's
"Does this smell okay to you?"), where it is a real answer. The other twelve end on a line made from their own story, with a new pose.
`pip.py check` now fails a film that says it within four days of the last one.

**How.** Only the last scene was drawn and encoded again, from its keyframe, and joined to the finished file, so everything already approved
is the same picture. Rejected: drawing the whole films again, because the Eggnog's recordings are gone.

**Unproven.** Checked by stills, a speech recogniser and a loudness meter. Nobody has listened, and the owner has not judged the new lines.

## §661 — One record of every post, and nothing sent twice

The owner asked for publishing that verifies and repairs itself across four brands. Those posts are made outside Halyard and queued straight in Blotato, so `publications`, which needs a generated item, could not see them. Chosen: a separate ledger of placements (`publishing_*`), filled by reading the provider, with sending off until it is switched on. Rejected: widening `publications` (its approval and identity rules are right for generated items and would have to be weakened), adding the brands to `products` (that starts generation), and a Blotato upgrade (declined by the owner).

**Look before sending again.** The first run on real history suggested reposting two failed Instagram posts. Both were already on the account, put up another way, and absent from the provider's list. Recovery now reads the account's public page first, and asks a person where there is none.

**Fingerprint by content.** The store's etag changes with each multi-part upload, so 80% of the films had no usable one. Size plus the first and last 64 KB does.

**Unproven.** No live send has gone through this path. The public checks were proven from a cloud container, not yet from the worker's own address.


## §662 — One place to look at every post, with a guess written down first

The owner wanted to see, judge and learn from every queued and published post at one address. Chosen: a page in Halyard on its existing sign-in, reading the ledger of §661 and writing only through `publishing_annotate`. Rejected: a separate site, which would need its own sign-in and a second copy of the queue; and a room in the studio, whose rooms are about pieces Halyard made itself.

**The guess is one likely number with a range, and it is frozen.** The first version gave a range alone, and where results were mixed it said "6 to 220"; the owner found that useless, rightly. Now posts like it (same account and type, similar length, recent) set the number, the account's other posts steady it where those are few, and the range is never wider than about three to one. A chance of taking off is said separately instead of stretching the range. The worker writes it while a post waits and never after it goes out, because a guess that can be revised afterwards teaches nothing.

**A considered guess may replace it.** Any row whose `method` is not the worker's own is left alone, with a `reason` that the page shows. That is how a model that has read the post can adjust the number without Halyard paying for a call per post. A trained model was rejected: most types have one to three posts.

**First-day views, not latest views,** decide what is working, so an old post does not beat a new one by being old. A type is said to lead only when it has half again the views of the next.

**No undo to "unreviewed".** In the ledger that would mean "not approved" and quietly hold a post back.

**Unproven.** On the 17 past posts it could be tried on, 8 landed inside the range and a typical guess was 1.5 times too high or too low. That is no more accurate than the wide version, only more useful. The search words, trends and ideas are rows in `publishing_hints` that someone has to add; nothing fills them by itself yet.

## §663 — A simple key for the review room, and only the review room

The owner wanted to open the review room on any device without an account sign-in. Chosen: one key they set themselves, kept as a hash, with its own table of signed-in devices. Rejected: a key in an environment variable, because setting it means pasting it somewhere it can be read back; and a key that makes a normal session, because that would open the whole studio.

**The limit is counted for everyone together.** A six-character key is safe only if nobody gets many tries, and an address is easy to change. The price is that a stranger can pause the key for a day; a new setup link ends the pause. A try is counted before it is checked, so a burst cannot slip past.

**Amended the same day: it is its own site.** The owner does not use the studio's sign-in, and seeing it at the social media address read as "just Halyard". So that address now serves this page alone, and the first key comes from a one-time link instead of an account. Rejected: a key chosen for the owner and sent in chat, and letting the first visitor set it.

## §664 — The website becomes the social media creator, and Claude's own sessions do the making

The owner wanted one place to say what they want and get it: pick an app and a place, describe it, click; or talk it through. Chosen: four pages (Make, Chat, Library, Posts) at the social media address, and the owner's Claude plan as the maker, started through a scheduled task's API trigger. Rejected: rendering in the Halyard worker, because the good films come from an agent that draws, looks and corrects for an hour, not from a fixed pipeline; the Claude API for making, because it is billed by use while the plan already covers sessions; and a queue service, because one table with a claim function is enough for one person.

**No list is a limit.** The owner asked not to be locked into the templates used so far. So the look and the kind of post are words first and pictures to pick from second, a new look can be tested on two pictures before anything is made, and one that works is saved as their own style.

**A send without an answer is not repeated.** The session may have started, and a second one would make the film twice. It waits, goes quiet, and the owner decides.

**The page admits what does not work yet.** Approving a post on Posts does not send it while publishing only watches, so the page says that instead of implying it.

## §665 — One skill for every post, and a shelf that is not a fence

Isaac asked for the studio to become one skill that turns a plain sentence into a post for any app and platform, and said he did not want to be locked into our templates. So `social-media` is now the way in, and `video-studio`, `animated-series`, `app-brand`, `post-studio` and the rest are the workshops behind it. They were not merged into one long file: each is read only when its step comes, and the shared rules moved to short files (`instructions/`) that the site's chat loads too, so the site and an agent cannot drift apart.

Looks and kinds are data (`catalog.json`) and only suggestions. A request can name a style in plain words; the skill writes a look card in the same shape as the shelf's, draws two test pictures and can stop there. Rejected: a longer fixed list of styles, because it is the same cage with more bars, and asking a paid model for styles by name, because that costs money and borrows other studios' names.

One post is one folder of small files (`job.py`), so a session can stop with a question and a new one can go on. When a request names a famous film the result is an original made from its craft, and the plan says so first.

The first look made this way is `miniature` (`scene3d/miniature.py`, sample `leaf_dragon.py`): stop motion with coloured air, real-looking materials and backlight, free, drawn on the processor.

## §666 — A first animated film is a draft, and somebody has to say so

Isaac saw the leaf dragon and asked for it to be reviewed, critiqued and made better. It had passed every measured check. So every animated film now gets a critique from three points of view (animator, lighting artist, viewer), the three weakest things are fixed at the root, and one redone shot stands beside the old one before a long render (`instructions/review.md`, `review.json`, `job.py beside`). The owner's notes go in the same list and block a finished result until each is answered.

The dragon itself was rebuilt rather than polished: lumps of muscle melted into one body, bark armor broken over it, wings and forest from scanned leaves and photographed bark (CC0), a rider made of stitches. Rejected: more light and noise on the old tube body, because three rounds of that is what the first film was. Also rejected: filming a generated picture with Wan 2.2 on this machine, about an hour for a second and a half.

## §667 — The skill knows where each style comes from, and what stands behind the subject

Isaac approved the dragon's new direction, asked for the other shots the same way, and asked that the skill know the background and the best visual practice of every style, from the web, with tools worth adding. "Background" can mean where a style comes from or what stands behind the subject, so it got both. Every look has a page (`.claude/skills/social-media/looks/`): origin, what makes it great, light, backgrounds, movement, materials, what gives it away as badly made, our way of making it, and links to the people it was learned from. `job.py check` refuses a look without one. Fifteen styles we have not made yet have a row in `others.md`, and inventing a look now begins with finding out how the real ones are made.

The pages are separate from `catalog.json` because the site shows the catalog to a person choosing, while the pages are read by whoever makes the film, one at a time. Rejected: one long guide, which nobody reads to the end, and quoting numbers from marketing blogs as facts; where no real study was found the page says so.

Two free tools were tried here before being recommended: BiRefNet for cutting things out of photographs and HyperFrames for ready charts, maps and moving type. Image-to-3D and image-to-film models stay on the list to try, since this machine has no graphics chip.

## §668 — The words on Make lead, and the app is never remembered

Isaac's first real film was typed as a PlantRant idea and came out for RecipeFix, because the sentence above the box still held the app from last time and nothing said so. Now the sentence follows the description while it is typed: app, length, places, kind, look, voice and first stop (`hear.ts`). A pick by hand stays, and when the words disagree with it the page says so and offers the words. "Use only my description" sends the words alone. The app is no longer remembered, and Create asks for it when neither the words nor a tap has said. Whatever still differs is said to the maker in the request, and "make it for PlantRant" in a change swaps the app and its kit.

The catching is plain patterns in the browser, not a model: it is instant, free, and works before Chat has a key. It only acts on what is plainly said, and an app known only from its subject is marked as a guess. Rejected: guessing silently, and asking a question on every request.

## §669 — A film gets cheaper by reading less, not by making less

Isaac asked for the cost of a film to come down with nothing taken from its quality or length. The first film from the site was measured from its own session: $2.40 at list price on Sonnet 5.6, for a 20 second rough. Prompt caching was already on, and 96% of what Claude read came from the cache. The money went on what sits in the conversation, because all of it is paid for again on every step: 31% on what is loaded before the film starts, about 23% on reading the source of the drawing tools, and $0.23 on a "fresh" reviewer that arrived with the whole project in its head.

So: one page about the tools with a small film to copy (`flat/pip/CARD.md`), a reviewer that starts with nothing (`.claude/agents/fresh-viewer.md`, which also makes it a real stranger), a quiet `make.py`, and a longer cache when an API key pays, since recording outlasts the usual five minutes. Replaying the same film with these changes gives about $1.98. That is an estimate until a real film is made this way. The second film, a change to the first on Opus 5.6 (two new lines and a louder ending), was measured at $3.47, so a film with one round of changes costs more than the film alone.

Rejected: a cheaper model, lower effort, fewer stills or skipping the reviewer. Each saves money by looking less carefully.

## §670 — Films that somebody tells, and a small 3D studio that runs in the browser

Isaac sent six TikToks (narrated toy stories, a stick-figure rant, a stick presenter with a board, a blocky two-host explainer, talking food) and asked that Halyard be able to make those kinds. They were read frame by frame for how they are built, and what was learned went into the skill: `instructions/told.md` for the five script forms, five looks with a page each, six saved prompts, and the same choices on the site. Nothing of theirs is reused: no line, face, voice or sound.

The round and folded people are drawn with three.js in a headless browser (`packages/marketing/toycast/`), not Blender. A picture takes about a second without a graphics chip instead of 25 to 43, and this kind needs a new picture for every phrase, so being able to look again quickly matters more than perfect light. Rejected: Blender for the same look, because one minute would take most of a day; and filming the original videos' look with a paid model, which nobody has approved. Photographic talking food is therefore marked as out of reach for free, with a drawn relative on the shelf.

Only `toy-cast` has a whole film behind it. The other four are marked `new` until one is made and judged.

## §671 — An acting pass and an added-up picture, instead of better poses by hand

Isaac, on the six styles: refine the motion and find the best practices for animation, lighting, shadows, movement and expression. The first versions had right poses and wrong bodies: everything arrived together, heads turned on a straight line, blinks came every 2.8 seconds, skin was plastic and shadows had one hard edge.

Motion is now fixed once, for everybody (`toycast/act.js`): a story says where to be, and the pass decides how a body gets there, in the order eyes, head, back, hands, hair. To keep every picture a function of the time alone, so that several processes can draw one film, the last second of a shot is played without rendering before each picture. Rejected: storing the state between pictures, which ties a film to one process and makes a single repaired picture differ from its neighbours.

Light is fixed the same way (`stage` in `stage.js`): eight to twelve plain renders with the lamp, the sky, the lens and the clock a little moved, added up. That gives soft shadows, dark corners, focus and motion blur from the renderer we had. Rejected: a path tracer, 25 to 43 seconds a picture here, and screen-space effects, which are quicker and look it. The cost is a minute of film in about forty minutes instead of ten; `--samples 4 --scale 0.3` keeps looking quick.

## §672 — Half the cost comes from starting empty, and a new look starts from a working one

Isaac asked for half, "much cheaper but not at the expense of quality", and said that inventing a style is far too expensive ($13.95 measured for one). What was left after §669 was the conversation a film is made in: 115,000 tokens of project loaded before the first drawing, carried through every step. So a job now goes to `film-maker`, an agent with six tools and one page of instructions, and the conversation that opened the job only hands it over.

Tried on the first film's own request, on Opus: 22 seconds, in PlantRant's colours, all checks passed, 27 steps instead of 36. This session could not load the new agent file, so the test ran in a general agent and its start had to be subtracted: about $2.40 a film with a reviewer and a round of fixes, against $4.79. One seven-minute wait let the cache lapse and cost 88 cents by itself, so no call may run longer than three minutes.

A drawn look is now a file that stands on `cartoon.js` and changes only what makes it different, with surfaces from `finish.js`. `riso.js` (print) is twenty lines; `chalk.js` was invented from one sentence by the same agent for roughly $1.10, stopping at pictures as asked. Every existing scene works in both.

The conversation that hands the job over still costs something: inside the project it loads 115,000 tokens, about 90 cents on Opus. So a film from the website lands near $2.90, and half needs a start outside the project.

Rejected: a cheaper model for the film, fewer looks at the pictures, and a one-hour cache in the agent, which costs as much as the one lapse it would prevent.

## §673 — The 3D style on one page, voices in batches, and only changed pictures drawn again

Isaac's target of Dec 29 is about $1 and 15 minutes for a 3D film, with nothing lost. Measured on "Stuck in the elevator", a real episode of 48 seconds: writing and judging stills 10 minutes, voices 16, drawing about 18, the finishing pass 10, and 14 minutes nobody worked because a browser ran out of memory and the run stopped.

**Money.** `toycast/CARD.md`, `easy.js` (rooms, furniture, moods, cameras by name) and `make.py` replace reading the tools' source and writing 22 KB of set-up by hand. The first stage of the elevator came to about $1.23, the second to about $0.70 (input measured, output estimated).

**Voices.** `perform.py` spoke three takes of a line one after the other. Most of that time goes into fetching the network from memory, so the takes now run side by side, and on processors with AMX the two large networks run in half precision. Three takes of the same line: 48 seconds before, 21 after, same seeds, same model, same choice of the best. The noise is not sample for sample the same, so a line recorded again is a new take.

**Drawing.** A small rough version of every picture is hashed, and a picture whose hash is known is copied instead of drawn. It finds changes by itself, also when a new line pushes the rest along. Browsers draw 120 pictures and are replaced, because four of them over a whole film ran out of 16 GB.

Looked at and left: fewer triangles in small round things (no gain, the time is in the pixels and shadows), fewer light samples and lower resolution (both show), no shadows for some samples (shows).

**Machine.** The same 20 pictures on an M4 Pro Mac took 0.08 to 0.23 seconds each, through Chrome and Metal, while another test ran on it; four cloud cores need 0.8 to 1. A whole film since: 2,087 pictures in 381 seconds, 0.18 a picture with three browsers, free, against an estimated 28 minutes or more on four cloud cores. The first try failed because the script borrowed packages from another checkout; it now keeps three small ones of its own. Isaac said the same day to always draw there: `docs/DRAW_ON_THE_MAC.md`, `on_mac.sh`. A rented GPU (about $0.60 to $1.10 an hour) would do the same for a few cents a film and is not approved.

**A change, clocked:** four fixes to the finished elevator redrew 268 of 1,368 pictures, 9 minutes to a checked film against 24 for all of it.

## §674 — A chat answer belongs to the server, not to the open page

Isaac left the phone while the chat was drawing and came back to "The connection dropped", though the plan had been saved. Chosen: the answer runs to its end under Next's `after()`, the question is stored the moment it arrives, the page asks again when it comes back, and a failed answer is stored with its reason. A timer every ten minutes moves the making line. Rejected: a job on the Railway worker (it is pinned, and an answer fits inside one function's 300 seconds) and a new table for chat state (the last message says it: a fresh question with nothing after it is being answered, so no database change).

## §676 — Founder hands off to the existing publisher, with source evidence kept

The approved Founder outbox previously depended on a manual caller translating each packet into a provider write. Use an authenticated Halyard intake that queues the existing sync job, seals its upstream claim and admits one immutable placement under the existing publisher control lock. Dispatch remains the existing submit handler; observe mode stays observe. Lost claims and provider replies stay uncertain until reconciled. Visuals require a separate exact final-media/native-source owner review; a packet approval cannot approve unseen bytes.

Append metric source/time/state to existing publishing events and expose them through the existing feed, preserving historical Instagram public counts. Unavailable is not zero; differently defined sources are not interchangeable. New evidence advances the existing feed cursor, and unavailable public readings retain the existing six-hour observation cadence. No new table, scheduler or publisher.

For the explicitly scoped Dec30 phase, start from production and select only the two reviewed growth-reporting commits from staging, then this runtime slice. Isaac's unblock excludes unrelated animation changes in staging and authorizes the unchanged normal verify gate before a scoped release. This exception does not authorize a wholesale staging promotion, mode change or new public post. Web and the pinned worker require separate exact release readbacks.

## §677 — Recurring Founder authority is narrow, expiring and subordinate to global stops

The permanent Founder lane was tied to observe and a temporary batch stop. Prepare an explicit owner-only authority in the existing audit ledger, separate from animation, so a documented scope can permit only exact Founder placements through the existing submit worker while ordinary queues stay held. Missing/expired/revoked authority, global recover and the global publishing kill switch fail closed. Bind claims to the authority digest and preserve provider/calendar/account/visual checks and an additional portfolio cap. Rejected: global manage, reusing the animation fence, direct provider fallback, a new publisher/timer, self-enabling executor input and a fake control placement. No production authority is installed by this candidate; the existing global stop needs owner-policy resolution first.
