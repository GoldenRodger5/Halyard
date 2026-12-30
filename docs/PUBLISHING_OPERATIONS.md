# Publishing operations

The ledger of every post on the brands' accounts, whoever made it. `publications` remains the record of items Halyard generates itself; the two do not overlap.

## How a post moves
`waiting` → `scheduled` (in Blotato) → `submitted` (its time came, no answer yet) → `published` (Blotato confirmed) → `verified` (the public page shows it). Or `failed`, or `cancelled`. The database refuses `published` without the provider's post id and time.

Every 15 minutes `sync_publishing` reads Blotato, lines the ledger up, reads new files, opens public pages, runs the checks, decides on failures and keeps `publishing_open_issues`. It never writes to Blotato. `submit_publishing` sends one post, and only if the mode allows.

## Modes
`update publishing_control set mode = 'observe';`

| Mode | Reads, checks, reports | Sends failed posts again | Fills the queue from waiting posts |
|---|---|---|---|
| `observe` (default) | yes | no, suggests only | no |
| `recover` | yes | yes | no |
| `manage` | yes | yes | yes |

Setting `observe` stops all sending at once, including jobs already queued. Only one thing may fill Blotato's queue: before `manage`, whoever tops it up by hand must have stopped.

## Rules that must survive any change
1. **Never twice.** A send is claimed in the database and committed before it leaves. An unsettled claim blocks every later send of that post until it is found, or two complete readings ten minutes on do not show it. Blotato has no idempotency key, so posts are always scheduled at least eight minutes ahead, where they can be found.
2. **Look at the account before sending again.** On 2026-12-28 two posts Blotato called failed were both already on Instagram. After an expired login or a temporary error the account's public list must be read and reach back past the failure. Only Instagram has such a list; elsewhere a person is asked.
3. **An absence needs a complete reading,** twice. A partial one can add facts and never remove any.
4. **Limits roll.** Three TikTok accounts in any 24 hours, plus four minutes because posts go out late. A new time must also not push a later post over.
5. **Unknown is not healthy.** An account is healthy only if a post went out in the last week.

## What happens to each failure
| Failure | What is done | Tries |
|---|---|---|
| Login expired | Kept until a later post on that account succeeds. A person is told to reconnect. | 2 |
| Plan or account limit | The next time that keeps every limit | 2 |
| Too many requests, temporary error | After 15 minutes, 1 hour, 4 hours | 3 |
| File could not be loaded | Another copy of the same bytes, then again | 2 |
| File not accepted, wrong setting | A person fixes it first | 0 |
| Already posted | Matched to the live post | 0 |
| Refused by the platform, lost, unrecognised | A person decides | 0 |

A caption tied to a day ("tonight", "day 11") is never moved by the system.

## Tasks
- **New account, or one reconnected under a new id:** `update publishing_accounts set brand = '…', expect_every_days = 1 where id = 'blotato:…';` and set `active = false` on the old row.
- **Add waiting posts:** `select publishing_enqueue('[{"key","accountId","caption","title","mediaUrls","plannedAt","settings","category","pinComment","campaignId"}]');` The same key updates a post that is still waiting.
- **Notes and verdicts:** `select publishing_annotate('[{"id" or "providerId","category","pinComment","approval","approvalNote","campaignId","assetId","pinned"}]');`
- **Give up on a failure:** set `resolution = 'dropped'` and a `resolution_note`.
- **Is it running?** `select max(finished_at) from publishing_sync_runs where complete;`

## Providers
Blotato owns every account today. Another scheduler is one class with `read` and `schedule` (`PublishingProvider`) and one row in `publishing_providers`. Metricool is **not** connected: its free plan covers one brand and 20 posts a month, and its API needs a paid plan. Never connect one social account through two schedulers that both post; duplicates are only checked within a provider.

## Known gaps
Blotato gives no token expiry, no YouTube views and few numbers for new accounts. Files are compared by size, first and last 64 KB. Caption limits and file rules are in `platformRules.ts`.

## Read-only growth closeout from existing exports

`python3 -B scripts/social_closeout.py /private/path/input.json > /private/path/report.json`

This offline companion consumes existing connector exports. It makes no network calls, database changes, dispatches or recovery attempts. It does not install a second automation or change the publisher's stop date. Keep actual account registries, captions, immutable packets and reports private.

The input contains `collected_at` (timezone-qualified), optional `source_commit`, `accounts` keyed by exact provider account ID with `brand` and `platform`, all `schedule_pages` from list-schedules, all `post_pages` from list-posts, and optional `analytics` keyed by published-post ID with the existing get-post-analytics response. Supply `reservations` separately, with brand/state/date/source. A reservation is never booked coverage. Historical waiting lists are intentions, not new approvals. Explicit owner deferrals must stay out of dispatch.

`founder_packets` carries exact schedule, ledger, campaign, link and account IDs, platform, caption, media URLs and scheduled time. A renamed published ID matches only the same account/platform, exact caption/media and a publication time within 15 minutes. Multiple exact candidates stay ambiguous and forbid recreation. Any duplicated provider ID or same-account public URL with contradictory publication identity holds the receipt, even when one row matches the approved packet; a metrics-only update does not create an identity conflict. Provider confirmation is explicitly separate from a public-page verification. Successful receipts provide 24h/72h/day7 deadlines from actual publication.

Incomplete or conflicting schedule pages cannot establish a coverage gap or satisfy the three-day runway gate. Duplicate publications count once; conflicting identities are quarantined. Baselines stay within the same brand/account/channel/native-format/window. Media extensions do not prove a native format, so those cohorts remain descriptive and unqualified for a matched-format conclusion.

Metric windows are 24, 72 and 168 hours, with the existing one-hour tolerance. Historical snapshots are retained when later measurements arrive. Background provider `fetchedAt` is the explicit snapshot time basis, not the report download time. Missing, suppressed, unavailable, stale, not-yet-due and measured zero remain separate. Optional `suppressions` maps published-post IDs to metric/reason pairs; never infer suppression or zero from absent data. YouTube provider analytics and unjoined destination sessions/signups/activation remain unavailable. Do not interpret a partial measured sum as a complete total or a causal growth result.

Focused regression check, with no dependencies or real traffic:

`python3 -B -m unittest discover -s scripts -p test_social_closeout.py -v`

## Where the counts come from

Blotato measures Instagram, TikTok and X about a day after a post and again days later, and never YouTube. The pass stores each of those readings. Between them it reads the post's own public page about four times a day for 30 days, once the post has been seen there (`packages/core/src/publishing/publicCounts.ts`):

- **YouTube, TikTok:** the page's number is used throughout. TikTok's is the same count Blotato reports.
- **Instagram:** the page counts more strictly and reads lower, so it stands in only until Blotato's first number, which replaces it. A row with no `reach` came from the page.
- **X:** nothing is readable without a login, so a post has no count for its first day. X's count is stored as `impressions`, which is what X calls views.

A count is taken only where the page ties it to our post. A page that cannot be read leaves no row.

A 403 from Blotato means the key belongs to an account without an active plan. A wrong key answers 401.
