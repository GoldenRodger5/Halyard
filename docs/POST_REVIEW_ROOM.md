# Post review room

`/posts`, and `/` on any host starting with `socialmedia.` (`apps/web/src/middleware.ts`). Opened by the studio's sign-in or by its own access key.

| Part | Where |
|---|---|
| Page, filters, review, insights | `apps/web/src/app/posts/` |
| Reads | `apps/web/src/lib/reviewRoom.ts`: the last 45 days and everything ahead, without cancelled posts or failures already dealt with |
| Writes | `apps/web/src/app/posts/actions.ts`, only through `publishing_annotate` |
| Guesses | `packages/core/src/publishing/forecast.ts`, written by `apps/worker/src/handlers/publishingForecast.ts` after each publishing check |
| Access key | `apps/web/src/lib/reviewKey.ts`, `keyActions.ts`, `/posts/key` |
| Tests | `reviewRoom.test.ts` and `reviewKey.test.ts` (Postgres), `findings.test.ts`, `forecast.test.ts` |

## Access key
The operator sets one key at `/posts/key` after the studio's sign-in; the room's header links there. The key opens `/posts` and its marks and nothing else, because every other page and action asks `requireOperator`. New pages must do the same: `getReviewer` is for this room only.
- Six characters or more. Only a salted scrypt hash is stored (`review_key`), and only a hash of each device's sign-in (`review_key_sessions`). A device stays signed in for 90 days.
- After 30 wrong tries in a day, New York time and counting everyone, the key is paused until midnight. The account sign-in still works, and setting a new key ends the pause.
- Changing or removing the key signs out every device that used it.
- Without a key, or without the tables, the room falls back to `/signin`. At the room's own address `/signin` leads to the key; `/signin?account=1` is the account sign-in.

## What the marks do
- **Looks good** approves the post. **Change this** stops a waiting post from being sent. A post already scheduled with the provider still goes out, and the page says so.
- Posts start out approved, so a verdict counts as a person's only when `approval_at` is set.
- **I pinned it** sets `pinned_at` and takes the post out of "Comments to pin". X cannot pin a reply, so there it is a first reply.

## Views
First-day views are the first count taken at least 20 hours after a post went out. The list shows the latest count. Null means nobody counted, and is never shown as 0. Do not mix sources in `publishing_metrics` for one platform: a public Instagram page can read a third of what Instagram reports to the provider.

## Guesses
`publishing_forecasts` holds one row per post: `likely`, `low`, `high`, `basis` (the results it came from), `method`, `reason`. The worker writes `like-posts-v2` rows. To put a considered guess in, write the row with another `method` and a `reason` of a sentence or two, and only while the post is `waiting` or `scheduled`. The page adds which earlier results the number rests on, from `basis`, so the reason should be about the post itself.

## Search words, trends and ideas
Rows in `publishing_hints`, one per hint, hidden after `until`. Never commit them: this repository is public.

| `kind` | `body` |
|---|---|
| `word` | `phrase`, `seen` (times shown in search), `why`, `fits` (a pattern; coming captions that match are offered the phrase, and it stays on the server) |
| `trend`, `avoid` | `use` (what to do), `why`, `links` (https only) |
| `idea` | `idea`, `opens` |

## Local look
`HALYARD_DEV_UNAUTHENTICATED=1` with a local database, then `/posts`. Google and email-link sign-in at a new address need that address allowed in Supabase's redirect list; a password works without.
