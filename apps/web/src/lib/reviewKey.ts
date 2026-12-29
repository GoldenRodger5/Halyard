/**
 * The access key for the post review room. docs/POST_REVIEW_ROOM.md.
 *
 * It opens the social media site (`/make`, `/chat`, `/library`, `/posts`), nothing else: every other page and action asks `requireOperator`,
 * which knows nothing of this key. Only hashes are stored, so neither the key nor a device's sign-in
 * can be read back out of the database.
 */
import 'server-only';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { getOperator } from './auth';
import { query } from './db';

const COOKIE = 'halyard-review';
const DAYS = 90;
const DAY = `(now() at time zone 'America/New_York')::date`;
export const MAX_WRONG_TRIES = 30;
export const SHORTEST = 6;
const LONGEST = 200;

export type Attempt = 'open' | 'wrong' | 'paused';

const derive = (key: string, salt: string) => new Promise<Buffer>((resolve, reject) => {
  scrypt(key.normalize('NFC'), Buffer.from(salt, 'hex'), 32, { N: 16384, r: 8, p: 1 }, (err, out) => (err ? reject(err) : resolve(out)));
});
const sha = (token: string) => createHash('sha256').update(token).digest('hex');

/** 42P01: the tables are not in this database yet, which is the same as no key. */
async function unlessMissing<T>(read: Promise<T>, otherwise: T): Promise<T> {
  try { return await read; } catch (err) { if ((err as { code?: string }).code === '42P01') return otherwise; throw err; }
}

export async function keySetAt(): Promise<Date | null> {
  const [row] = await unlessMissing(query<{ set_at: Date }>('select set_at from review_key'), []);
  return row?.set_at ?? null;
}

/** What is wrong with a new key, or null. */
export function keyProblem(key: string): string | null {
  if (key.length < SHORTEST) return `Use at least ${SHORTEST} characters.`;
  if (key.length > LONGEST) return 'That is too long.';
  if (/^(.)\1+$/.test(key) || '01234567890'.includes(key) || '09876543210'.includes(key) || /^(password|passcode|letmein|qwerty)\d*$/i.test(key)) return 'That one is too easy to guess.';
  return null;
}

/**
 * Saves a new key, and signs out every device that used the old one. With `link`, the code from a
 * one-time setup link, it saves only if that link is unused and in date, and uses it up in the same statement.
 */
export async function setKey(key: string, link?: string): Promise<boolean> {
  const salt = randomBytes(16).toString('hex');
  const hash = (await derive(key, salt)).toString('hex');
  const saved = await query(
    `with used as (delete from review_key_setup where token_hash = $3 and expires_at > now() returning 1),
          may as (select 1 where $3::text is null or exists (select 1 from used)),
          gone as (delete from review_key_sessions where exists (select 1 from may))
     insert into review_key (salt, hash, tries_on) select $1, $2, ${DAY} from may
     on conflict (id) do update set salt = excluded.salt, hash = excluded.hash, set_at = now(), tries_on = excluded.tries_on, wrong_tries = 0 returning 1`, [salt, hash, link === undefined ? null : sha(link)]);
  return saved.length > 0;
}

export async function removeKey(): Promise<void> {
  await query('with gone as (delete from review_key_sessions) delete from review_key');
}

/** Tries a key, and signs this device in if it is right. */
export async function tryKey(key: string): Promise<Attempt> {
  // Counted before it is checked, in one statement, so many tries at once cannot slip past the limit.
  const [row] = await query<{ salt: string; hash: string }>(
    `update review_key set wrong_tries = case when tries_on = ${DAY} then wrong_tries else 0 end + 1, tries_on = ${DAY}
      where tries_on <> ${DAY} or wrong_tries < $1 returning salt, hash`, [MAX_WRONG_TRIES]);
  if (!row) return 'paused';
  const right = key.length <= LONGEST && timingSafeEqual(await derive(key, row.salt), Buffer.from(row.hash, 'hex'));
  if (!right) return 'wrong';
  await query('update review_key set wrong_tries = greatest(wrong_tries - 1, 0) where hash = $1', [row.hash]);
  const token = randomBytes(32).toString('base64url');
  // Only while that key is still the key: it may have been changed a moment ago.
  const [made] = await query<{ expires_at: Date }>(
    `with old as (delete from review_key_sessions where expires_at < now())
     insert into review_key_sessions (token_hash, expires_at) select $1, now() + make_interval(days => $2) from review_key where hash = $3 returning expires_at`,
    [sha(token), DAYS, row.hash]);
  if (!made) return 'wrong';
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', expires: made.expires_at });
  return 'open';
}

async function hasKeySession(): Promise<boolean> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return false;
  const rows = await unlessMissing(query('select 1 from review_key_sessions where token_hash = $1 and expires_at > now()', [sha(token)]), []);
  return rows.length > 0;
}

/** Who is looking at the review room: the operator, someone with the key, or nobody. */
export async function getReviewer(): Promise<'operator' | 'key' | null> {
  if (await getOperator()) return 'operator';
  return (await hasKeySession()) ? 'key' : null;
}

export async function requireReviewer(): Promise<void> {
  if (!(await getReviewer())) throw new Error('Not signed in. Reload the page.');
}
