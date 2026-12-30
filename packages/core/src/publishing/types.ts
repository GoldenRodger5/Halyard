/**
 * The publishing ledger's vocabulary. See docs/PUBLISHING_OPERATIONS.md.
 *
 * A placement is one asset on one account at one time, whoever queued it. Everything in this
 * folder is pure: no network, no database, no clock. The worker reads the provider, calls these
 * functions and writes what they decide, so each rule can be replayed against history.
 */
export type PlacementStatus = 'waiting' | 'scheduled' | 'submitted' | 'published' | 'verified' | 'failed' | 'cancelled';
export type AccountHealth = 'healthy' | 'unknown' | 'needs_reconnect' | 'disconnected';
export type Approval = 'approved' | 'needs_changes' | 'pending';
export type Verification = 'none' | 'provider_confirmed' | 'public_confirmed' | 'not_visible';
export type Resolution = 'recovered' | 'already_published' | 'replaced' | 'dropped';
export type PublishingMode = 'observe' | 'recover' | 'manage';

export type FailureCategory =
  | 'auth_expired' | 'account_limit' | 'rate_limited' | 'temporary' | 'invalid_media' | 'media_unavailable'
  | 'invalid_settings' | 'duplicate' | 'platform_rejected' | 'lost' | 'unknown';

export interface Finding { code: string; level: 'error' | 'warning' | 'unknown'; message: string }

export interface PublishingAccount {
  id: string;
  provider: string;
  providerAccountId: string;
  brand: string;
  platform: string;
  handle: string;
  active: boolean;
  expectEveryDays: number;
  health: AccountHealth;
  healthEvidence: string | null;
}

export interface Placement {
  id: string;
  brand: string;
  accountId: string;
  platform: string;
  title: string | null;
  caption: string;
  mediaUrls: string[];
  mediaFingerprint: string | null;
  assetVersion: number;
  settings: Record<string, unknown>;
  approval: Approval;
  plannedAt: string;
  scheduledAt: string | null;
  publishedAt: string | null;
  provider: string;
  providerScheduleId: string | null;
  providerPostId: string | null;
  /** Ids of earlier failed tries, so the provider's old record of them is not taken for a new post. */
  pastPostIds: string[];
  publicUrl: string | null;
  status: PlacementStatus;
  failureCategory: FailureCategory | null;
  failureMessage: string | null;
  retryCount: number;
  resolution: Resolution | null;
  resolutionPlacementId: string | null;
  validation: 'unchecked' | 'passed' | 'warning' | 'failed';
  verification: Verification;
  analytics: 'none' | 'waiting' | 'collected' | 'unavailable';
  missingSince: string | null;
  /** The time of a provider write that was sent (or may have been) and has not been found yet. */
  pendingAttemptFor: string | null;
}

/** What a provider says exists. Every provider is translated into this and nothing else. */
export interface ProviderPost {
  kind: 'schedule' | 'published' | 'failed';
  id: string;
  providerAccountId: string;
  platform: string;
  caption: string;
  title: string | null;
  mediaUrls: string[];
  /** Null where the endpoint does not return settings. */
  settings: Record<string, unknown> | null;
  at: string;
  url: string | null;
  error: string | null;
  /** Posted outside the provider (by hand, or by another tool) and imported by it. */
  external: boolean;
  /** `empty`: the provider looked and this platform gave it no numbers. Null: it has not looked yet. */
  metrics: ProviderMetrics | 'empty' | null;
}
export interface ProviderMetrics {
  measuredAt: string;
  views: number | null; likes: number | null; comments: number | null; shares: number | null;
  saves: number | null; reach: number | null; impressions: number | null; watchSeconds: number | null;
  /** Provider-native counters only. No guessed units or inferred retention/purchases. */
  additional?: Record<string, number | null>;
}
export interface ProviderAccount { providerAccountId: string; platform: string; handle: string; connected: boolean; note: string | null }
export interface ProviderSnapshot {
  takenAt: string;
  /** False when any page is missing. An incomplete read may add facts but never conclude an absence. */
  complete: boolean;
  accounts: ProviderAccount[];
  posts: ProviderPost[];
  subscription: { active: boolean; plan: string | null };
}

export interface RollingLimit { platform: string; windowHours: number; distinctAccounts: number; postsPerAccount: number }
export interface ProviderLimits { queuedPosts: number; rolling: RollingLimit[] }

/** The only two provider capabilities the ledger needs. Another scheduler is another implementation. */
export interface PublishingProvider {
  readonly id: string;
  read(opts: { since: string; until: string }): Promise<ProviderSnapshot>;
  schedule(input: SubmitInput): Promise<SubmitResult>;
}
export interface SubmitInput {
  providerAccountId: string; platform: string; caption: string; mediaUrls: string[];
  settings: Record<string, unknown>; at: string;
}
/** `ambiguous` means it may exist. It is never sent again until someone has looked. */
export type SubmitResult =
  | { outcome: 'accepted'; submissionId: string }
  | { outcome: 'refused'; error: string }
  | { outcome: 'ambiguous'; error: string };

export const ms = (iso: string): number => Date.parse(iso);
export const iso = (t: number): string => new Date(t).toISOString();
export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
/** Rows that hold, or held, a place on the account. */
export const LIVE: readonly PlacementStatus[] = ['published', 'verified'];
export const QUEUED: readonly PlacementStatus[] = ['scheduled', 'submitted'];
