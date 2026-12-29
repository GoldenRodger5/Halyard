# Publishing feed (contract, version 1.0)

A read-only view of the publishing ledger for another dashboard. Halyard owns publishing; the reader only displays it.

`GET /api/founder-hub` on Halyard's web address, with `Authorization: Bearer <key>`.

**Key.** The reader makes a random key of 32 to 200 characters and keeps it as a server-side variable. Halyard stores only its sha256:
`insert into publishing_feed_keys (name, key_sha256) values ('founder', '<64 hex characters>');`. Set `revoked_at` to end it.

**Query.** All optional: `limit` (1 to 500, default 200), `updated_since` (UTC, `2027-01-01T00:00:00Z`), `cursor`.

**Paging.** Keep `next_cursor` for good: the next call with it returns only what changed since. Call again while `has_more` is true. A post that changes comes back, so store by `id` and overwrite. Rows appear about a minute after they change.

**Answers.** 200; 400 with `error`; 401 for a missing, unknown or revoked key; 503 when the database cannot be reached.

## Every page
`schema_version`, `generated_at`, `posts[]`, `next_cursor`, `has_more`.

| Post field | Meaning |
|---|---|
| `id` | Stable ledger id. Never changes when the provider renames the post. |
| `blotato_id` | The schedule's id while queued, the post's id afterwards. Null for posts Blotato does not hold. |
| `platform_post_id`, `public_url`, `verified` | The platform's own id and link. `verified` means the public page was opened and shows the post. |
| `brand`, `platform`, `handle`, `account_id`, `campaign_id`, `asset_id`, `asset_version`, `category`, `title`, `caption` | What and where. |
| `link` | `source`, `campaign`, `content` read from the utm labels of a clickable link, or null. |
| `state` | `scheduled`, `pending` (its time has come, no answer yet), `published` (the provider confirmed it), `failed`, `recovered`, `cancelled`. |
| `replaced_by` | Set on a failed post whose place another post took. **Count only posts where this is null**, or a recovery counts twice. |
| `attempts`, `error`, `needs_person`, `what_to_do` | Tries so far, a short plain reason, and whether a person must act. |
| `planned_at`, `scheduled_at`, `published_at`, `last_attempt_at`, `updated_at` | UTC. `planned_at` keeps the original intention when a post moves. |
| `performance` | `measured_at` with `views`, `likes`, `comments`, `shares`, `saves`, `reach`, `impressions`, `watch_seconds`. Null means unknown; 0 means a measured zero. |

## Last page only (when `has_more` is false)
- `mode`: `observe`, `recover` or `manage`. `last_checked_at`, and `stale` when the last full check is over 45 minutes old. **Show a stale feed as stale.**
- `accounts[]`: `health` (`healthy`, `unknown`, `needs_reconnect`, `disconnected`) with `evidence`, `last_published_at`, `next_post_at`, `queued_until`, `token_expires_at` (null: Blotato does not say).
- `limits[]`: `name`, `used`, `allowed`, `resets_at` (when the next place frees up), `checked_at`.
- `campaigns[]`: `planned`, `finished`, `failed`.
- `success_by_brand[]`, `success_by_platform[]`: `published`, `recovered`, `failed`, `rate` (null when nothing has gone out).
- `assets[]`: the hundred most viewed films or pictures, with `posts`, `views`, `likes`, `posts_with_views`.
- `issues[]`: open exceptions only. An issue leaves the list when its cause does.

It never carries tokens, keys, raw provider errors for known failures, or anything written by a follower. Fields may be added without a new version; readers ignore what they do not know.
