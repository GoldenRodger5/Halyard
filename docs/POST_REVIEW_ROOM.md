# Post review room

`/posts`, also on any host starting with `socialmedia.`. It is the Posts tab of the social media creator (`docs/CREATOR.md`), and `/` on that host now opens Make. That host shows only those pages: `lib/postsAddress.ts` sends every studio path there back home. Opened by its own access key; at the studio's address, by the studio's sign-in too.

| Part | Where |
|---|---|
| Page, filters, review, insights | `apps/web/src/app/posts/` |
| Reads | `apps/web/src/lib/reviewRoom.ts`: the last 45 days and everything ahead, without cancelled posts or failures already dealt with |
| Writes | `apps/web/src/app/posts/actions.ts`, only through `publishing_annotate` |
| Guesses | `packages/core/src/publishing/forecast.ts`, written by `apps/worker/src/handlers/publishingForecast.ts` after each publishing check |
| Access key | `apps/web/src/lib/reviewKey.ts`, `keyActions.ts`, `/posts/key` |
| Tests | `reviewRoom.test.ts` and `reviewKey.test.ts` (Postgres), `findings.test.ts`, `forecast.test.ts` |

## Access key
The owner chooses one key at `/posts/key`, from a one-time setup link (no account needed) or as the studio's operator. The key opens `/posts` and the creator's pages and nothing else, because every studio page and action asks `requireOperator`. New studio pages must do the same.
- To make a setup link: pick 32 random bytes as the code, add a row to `review_key_setup` with the code's sha256 in hex and an `expires_at` a day or two ahead, and send `https://<the host>/posts/key#<code>` privately. It works once. The code sits after the `#`, so it never reaches a server log. Anyone who has an unused link can choose the key.
- Six characters or more. Only a salted scrypt hash is stored (`review_key`), and only a hash of each device's sign-in (`review_key_sessions`). A device stays signed in for 90 days.
- After 30 wrong tries in a day, New York time and counting everyone, the key is paused until midnight. Setting a new key with a setup link ends the pause.
- Changing or removing the key signs out every device that used it.
- Without a key, that address says so and nothing opens. The studio's address falls back to `/signin`.

## What the marks do
- **Looks good** approves the post. **Change this** stops a waiting post from being sent. A post already scheduled with the provider still goes out, and the page says so.
- Posts start out approved, so a verdict counts as a person's only when `approval_at` is set.
- **I pinned it** sets `pinned_at` and takes the post out of "Comments to pin". X cannot pin a reply, so there it is a first reply.

## Views
First-day views are the first count taken at least 20 hours after a post went out. The list shows the latest count. Null means nobody counted, and is never shown as 0. An Instagram count without `reach` came from the public page and reads low: it shows as "at least" and is never a first-day count. Do not mix sources in `publishing_metrics` for one platform: a public Instagram page can read a third of what Instagram reports to the provider.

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
