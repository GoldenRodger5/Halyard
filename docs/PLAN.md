> **Current execution authority (2026-12-02 UTC):** [CANON.md](CANON.md) and [BUILD-PLAN.md](BUILD-PLAN.md) now govern Halyard portfolio creative production. Start with H0 consolidation and four active branches, then qualify individual media stages, premium formats, integrated workflow, second brand and distribution. Keep the historical programme below as context, not a competing execution sequence. Existing safety and engineering requirements remain in force.

# Plan of record — 7 September 2026

The one document to read first. **`docs/production/` is now the canonical
programme** — `HALYARD_PRODUCTION_PROGRAM.md` holds the phased plan (H0–H12)
and this file says which phase is being worked and what is blocking it.
`docs/ROADMAP.md` holds the format-by-format plan and `docs/DIRECTION_SPEC.md`
the length/composition model. Update this when a step lands.

## 0. Current work package

**H0 — release truth — is complete only when CI is green on all three jobs.**
`verify` and `build` have been green since §569; `e2e` was red, and H0.5 is the
package that finishes it. See `docs/E2E_CONTRACT.md` for what the E2E suite now
covers and why each historical test was kept, rewritten or retired.

**What H0 established.** See `docs/STATUS.md` for what it found and
§564–§567 in `docs/DECISIONS.md` for why each call was made. In short: CI had
been red for four days on stale generated types, which meant typecheck, lint
and tests had not run at all; a third of the suite skips silently; four tests
were spending real money; and nothing anywhere could say which code was
running. `pnpm verify` is the command that now answers "is this green?" —
honestly, including when a prerequisite is missing.

**Next: H1 — correctness, isolation, evidence and safety.** Exact-subject
handling, claim/source correspondence, product/account isolation, review truth
(a malformed critic result must never read as a pass), and approval binding to
a revision hash. `docs/production/HALYARD_PRODUCTION_PROGRAM.md` has the full
statement.

**H0.5 rebuilt the E2E contract** (§571–§577). The suite runs against the
current app, the route preflight passes, and repairing it turned up four live
defects nothing else was going to find — every "Ask for a change" button was
dead, the launch batch silently did nothing, nine screens had no `<h1>`, and a
colour was below AA. It also found **nine orphaned server actions**: features
that exist in full and that no control in the app reaches. Those are listed in
`docs/E2E_CONTRACT.md` and are the best available list of what the UI redesign
has to reconnect.

Still open, and H1 should not inherit it silently: **production's settings
cannot be read** from this machine for want of a production database URL.

---

## Historical plan, before the production programme

Kept for the reasoning; superseded as an ordering by `docs/production/`.

## 1. Where we are

- **Short video works end to end locally** for history, tips, quiz, myth/fact
  and origin. Four tips renders today were critiqued frame by frame and eight
  classes of defect fixed at the class (§480–§491). Pictures no longer look
  generated; the voice is a person; captions are prose.
- **Nothing can generate right now.** Both model accounts are out of credits
  (OpenAI: chat, images, vision; Anthropic: everything). §493 makes that one
  dead job with the reason instead of retries.
- **Production is behind.** The live gallery 500s on a column production
  never received (§489). Step 2 below is the fix.
- **Real motion is built and unproven on a real clip** (§478): no Pexels key
  yet, so zero clips have been generated.
- **Spend is the problem the operator named:** ~$20 in twelve hours of
  testing. Section 3 is the programme.

## 2. Order of work

1. **Cost programme — done 2 Sep (§494).** Ledger, budget guard, image
   quality, photo reuse, cadence, per-piece cost in the UI. Details in §3.
2. **Production recovery — done 2 Sep.** Migrations 0071–0076 applied and the
   branch pushed by the operator; the actual blocker was a Vercel Root
   Directory of `.`, which had failed every deploy since 31 August (§495).
   Fixed and redeployed; `/gallery` is 200. Five accounts now hold working
   credentials in production (§500).
3. **Real motion — done 2 Sep, proven in a render.** A steak-searing tips
   piece carries four licensed clips across nine beats and plays them. What it
   took: §502 (the schema's own `broll` kind), §503 (spread the clips, open on
   motion), §504 (a video ground needs longer than a still to decode).
   Remaining: let the three critic personas judge a moving piece, and watch
   whether footage helps or hurts once anything publishes.

   *Superseded detail:* **key in, first clip in flight.** The operator added
   `PEXELS_API_KEY`. First live run: the screenwriter asked for footage on
   **eight of eight beats**, so the brief works; all eight stores were refused
   because the code wrote `kind: 'footage'` where the schema has always said
   `broll` (§502). Fixed, guarded by a test that reads the constraint, and
   re-running. Next: the three critic personas judge a piece that actually
   moves.
4. **Fund one model account and re-run the tips matrix** (TikTok/Instagram/
   YouTube) under the budget guard, reading the per-post cost on each card.
5. **Carousel — done 2 Sep** (§508–§512). Proven on Instagram at $0.11 a deck.
6. **Then the roadmap resumes:** walkthrough capture, series, and the format
   matrix across the three video platforms.

## 3. Cost: what happened and what changes

### What the last 24 hours actually cost

| Where | Recorded? | 24h |
|---|---|---|
| Model calls (`agent_runs.cost_usd`) | yes | $2.29 today, $5.09 on 31 Aug |
| Images: **80 generated** on `gpt-image-1` with no `quality` set | **no** — logged as $0.04 each, a constant | at the default (auto → high) a 1024×1536 image is ~$0.19–0.25: **≈ $15–20** |
| Vision describer + critic: 10 reviews × 2 calls on `gpt-5.5` with six frames each | **no** | ≈ $1–2 |
| Voice: 13 syntheses | no (ElevenLabs credits, not USD) | — |

So the $20 was almost entirely **images at high quality, unrecorded**, and
most of them were re-photographs of the same herbs for test re-runs.
Testing multiplied it, but the multiplier was the unrecorded image price,
not the model calls.

Call profile per tips piece: 11–13 model calls, $0.07–0.14. The
`concept-generator` scheduler alone made 38 calls/day ($1.08) that nobody
consumed during testing.

### The programme

| Lever | Saves | How |
|---|---|---|
| **Record every paid call** in `agent_runs` — images, vision, critic, voice — with a real price | nothing directly; makes the rest measurable | image price by quality/size; vision/critic from token usage; voice from characters |
| **Image quality `medium`** | ~4× on images (the biggest line) | explicit `quality` on the request; social 9:16 is covered-and-cropped, medium is indistinguishable in the frame |
| **Photograph reuse** | ~$0.30–1.50 per re-run of a subject already shot | before generating, reuse a recent asset with the same subject for this product (110 exist), rotating shots |
| **Daily budget guard** | bounds the worst day | `settings.daily_budget_usd` (default $5); paid job kinds wait until tomorrow when today's ledger passes it, and the digest says so |
| **Per-post cost in the UI** | the operator sees the price before approving | gallery card and detail: total API cost of the piece, from the ledger |
| **Concepts once a day**, not hourly | ~$1/day | scheduler cadence; nothing reads concepts faster than daily |
| Retry caps: copywriter 2 attempts, one audio correction | ~20% of model calls | already partly in place; measure first |

Targets: **< $0.60 per finished short video** at medium quality with reuse;
**< $5/day** by default, raised deliberately in `/settings`.

**Measured 2 September, first funded run:** $0.42 for a complete tips piece —
three images at $0.063, one reused free, voice $0.077, vision $0.010, model
calls $0.11. Nineteen calls. Under target.

## 4. Real motion: when the agents should reach for it

`footage` (licensed b-roll) belongs on a line about something **happening** —
hands kneading, water poured, steam, sifting, slicing — and on the *hook* for
completion-ranked platforms (TikTok, Shorts), where the first second must
move. `photograph` belongs to a thing at rest (a loaf, a jar). `colour` is
punctuation. Footage may never carry a claim about the product or a `proof`/
`demo` beat: it is somebody else's kitchen. Formats that want it most: tips
(each step is a process), history/origin turns ("this is what it looked
like"), recipe steps. Formats that want it least: quiz (the frame is the
question), text posts. The screenwriter is briefed exactly this (§478) and
the gallery shows what it chose.

**Status: nothing has been generated yet** — there is no key. Free key:
https://www.pexels.com/api/ → "Get Started" → copy the key → `PEXELS_API_KEY=`
in the master `.env` → `./scripts/env-sync` → restart the worker.

## 5. Only the operator can do these

1. ~~Fund a model account.~~ **Done** — OpenAI funded 2 Sep.
2. **Bring production's schema current**, from the repo root, with the pooler
   URL from Supabase → Project Settings → Database:
   ```bash
   supabase migration repair --linked --status applied $(seq -f "%04g" 1 70)
   supabase db push --linked --yes
   ```
   (The first of the three repair steps — reverting the four Aug 30 stamps —
   is already done.) Then `git push origin main`, wait for the Vercel deploy,
   open https://halyard-ten.vercel.app/gallery.
3. **Pexels key** (free, link above) for real motion.
4. **Music licence**: set `ELEVENLABS_MUSIC_LICENSED=true` only if the account
   plan permits commercial use; the seeded bed fixture does not exist.
5. Reconnect X; connect TikTok/YouTube/Threads/Pinterest; Instagram Business
   conversion — the publishing half (`docs/ROADMAP.md`).
