---
name: campaign-publisher
description: Prepare and gate a Halyard publish of an approved film to a brand's own accounts. Use when scheduling or posting; publishing itself is off until the owner enables it.
---

# Campaign publisher

**Founder approved packets (including X text):** use the existing owner tool and runtime in `docs/FOUNDER_EXECUTION.md`. All new Founder IDs enter Halyard through `scripts/founder-halyard.mjs`, not a direct Blotato call or a second automation. Do not upstream-claim first. An intake/ledger receipt is not public delivery; existing observe mode and protected calendar remain binding. Visuals require separate native-Grok evidence and exact final-byte owner review. Preserve previously booked campaigns and their provenance.

Publishing is OFF by default. The code path exists; the owner switches it on. The permanent Founder candidate in docs/FOUNDER_PERMANENT_CONTROL.md requires a separately documented current owner authority and an open global safety gate; no executor may self-enable it or bypass the global publishing stop. It does not extend animation authorization or change existing creative feedback.

## Rules (the first two are enforced and tested in `packages/marketing/src/publish.ts`; the rest are process)
- **Fail closed on accounts.** A publish needs an explicit brand-to-account mapping, `BLOTATO_ACCOUNT_<BRAND>_<PLATFORM>`. With no brand or no mapping it refuses with a clear error. It never falls back to an account chosen by platform alone, and an id mapped under two brands is refused. A Moment Circuit account is never used for RecipeFix.
- **Most private by default.** TikTok `SELF_ONLY` and YouTube `private` unless `MK_TIKTOK_PRIVACY` or `MK_YOUTUBE_PRIVACY` names a public level explicitly. An unknown value is an error.
- **Dry run first.** `pnpm mk publish` without `--live` writes the plan and makes no network call. `--live` is the owner's call; do not pass it on your own.
- **Only approved films.** A run needs a passing media-review report and an owner approval before it is eligible.
- **Captions** pass the copy gate (no forbidden claims, no em dashes) and carry no pricing, rating, review or diet-count claim.
- Never print a key, token or account id in logs or reports.
