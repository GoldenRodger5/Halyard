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

## Where the counts come from

Blotato measures Instagram, TikTok and X about a day after a post and again days later, and never YouTube. The pass stores each of those readings. Between them it reads the post's own public page about four times a day for 30 days, once the post has been seen there (`packages/core/src/publishing/publicCounts.ts`):

- **YouTube, TikTok:** the page's number is used throughout. TikTok's is the same count Blotato reports.
- **Instagram:** the page counts more strictly and reads lower, so it stands in only until Blotato's first number, which replaces it. A row with no `reach` came from the page.
- **X:** nothing is readable without a login, so a post has no count for its first day. X's count is stored as `impressions`, which is what X calls views.

A count is taken only where the page ties it to our post. A page that cannot be read leaves no row.

A 403 from Blotato means the key belongs to an account without an active plan. A wrong key answers 401.
