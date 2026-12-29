/**
 * What went wrong, and what may be done about it.
 *
 * The provider reports failures as sentences. They are matched in order, most specific first, and an
 * unrecognised sentence is `unknown`, which stops and asks: guessing "temporary" is how a post that
 * can never succeed is sent over and over.
 */
import type { FailureCategory } from './types.js';

const RULES: Array<[FailureCategory, RegExp]> = [
  ['account_limit', /different \w+ accounts per|posts per account|plan[^.]*\b(limit|allow)|scheduled posts limit|active_user_cap|spam_risk_too_many_posts|daily (post|upload|publish)\w* limit/i],
  ['auth_expired', /connection (has )?(expired|is no longer valid|is invalid)|reconnect|(access|refresh) token|token (has )?expired|unauthori[sz]ed|invalid_grant|session has been invalidated|permission(s)? (denied|missing|revoked)|no channel/i],
  ['duplicate', /duplicate|already (been )?(posted|published|tweeted)|same content/i],
  ['rate_limited', /rate.?limit|too many requests|\b429\b/i],
  ['media_unavailable', /could not (be )?(fetch|download|upload)|media could not be fetched|url is empty|not publicly accessible|(404|403|410)[^.]*media|media[^.]*(404|403|410|not found|expired)|failed to upload stream/i],
  ['invalid_media', /aspect ratio|unsupported (media|video|image)|invalid (file|video|media|image)|dimension|resolution|codec|bitrate|too (long|short|large)|duration|media conversion failed|ffprobe|file size/i],
  ['platform_rejected', /community guidelines|violat|policy|restricted|suspended|banned|rejected|copyright/i],
  ['invalid_settings', /required|must (be|not|have)|invalid (param|request|field|account|page|value)|not allowed for|validation|title/i],
  ['temporary', /unexpected error|try again|temporar|time(d)?.?out|unavailable|internal (server )?error|\b50[0234]\b|network|econn|did not return/i],
];

export function classifyFailure(message: string | null | undefined): FailureCategory {
  if (!message?.trim()) return 'unknown';
  return RULES.find(([, re]) => re.test(message))?.[0] ?? 'unknown';
}

export interface FailurePlaybook {
  /** What the system does by itself, if anything. */
  action: 'reconnect' | 'next_window' | 'retry' | 'refresh_media' | 'repair_media' | 'fix_settings' | 'reconcile' | 'review';
  maxAttempts: number;
  needsPerson: boolean;
  plain: string;
}
export const PLAYBOOK: Record<FailureCategory, FailurePlaybook> = {
  auth_expired: { action: 'reconnect', maxAttempts: 2, needsPerson: true, plain: 'The account needs to be connected again.' },
  account_limit: { action: 'next_window', maxAttempts: 2, needsPerson: false, plain: 'The plan’s posting limit was reached.' },
  rate_limited: { action: 'retry', maxAttempts: 3, needsPerson: false, plain: 'Too many requests at once.' },
  temporary: { action: 'retry', maxAttempts: 3, needsPerson: false, plain: 'A temporary error at the provider or the platform.' },
  // The provider's own copy failed to load. The original is copied in again on the next submit.
  media_unavailable: { action: 'refresh_media', maxAttempts: 2, needsPerson: false, plain: 'The film or picture could not be loaded.' },
  invalid_media: { action: 'repair_media', maxAttempts: 1, needsPerson: true, plain: 'The platform does not accept this file.' },
  invalid_settings: { action: 'fix_settings', maxAttempts: 1, needsPerson: true, plain: 'A setting on the post is wrong.' },
  duplicate: { action: 'reconcile', maxAttempts: 0, needsPerson: false, plain: 'The platform says this is already posted.' },
  platform_rejected: { action: 'review', maxAttempts: 0, needsPerson: true, plain: 'The platform refused the post.' },
  lost: { action: 'reconcile', maxAttempts: 0, needsPerson: true, plain: 'The post left the queue and never appeared.' },
  unknown: { action: 'review', maxAttempts: 0, needsPerson: true, plain: 'The post failed for a reason we do not recognise.' },
};

/** 15 minutes, 1 hour, 4 hours. Bounded by `maxAttempts`, never open-ended. */
export const backoffMs = (attempt: number): number => 15 * 60_000 * 4 ** Math.max(0, attempt - 1);
