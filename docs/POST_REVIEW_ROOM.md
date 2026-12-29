# Post review room

`/posts`, and `/` on any host starting with `socialmedia.` (`apps/web/src/middleware.ts`). One operator, on the same sign-in as the studio.

| Part | Where |
|---|---|
| Page, filters, review, insights | `apps/web/src/app/posts/` |
| Reads | `apps/web/src/lib/reviewRoom.ts`: the last 45 days and everything ahead, without cancelled posts or failures already dealt with |
| Writes | `apps/web/src/app/posts/actions.ts`, only through `publishing_annotate` |
| Guesses | `packages/core/src/publishing/forecast.ts`, written by `apps/worker/src/handlers/publishingForecast.ts` after each publishing check |
| Tests | `reviewRoom.test.ts` (Postgres), `findings.test.ts`, `forecast.test.ts` |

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
