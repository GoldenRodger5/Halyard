import { validatePermalink } from '../../publicationPermalink.js';
/**
 * The unified transport. Milestone 49.
 *
 * Implements the same `PlatformAdapter` interface every direct adapter
 * implements, so the queue, the six QC gates, scheduling, idempotency, routing
 * safety and attribution are all untouched. **Only the transport changes.**
 *
 * Endpoints and field names are taken from Blotato's OpenAPI reference, read
 * directly rather than inferred:
 *
 *   POST /v2/posts                 publish or schedule
 *   GET  /v2/posts/:id             submission status
 *   GET  /v2/posts/:id/analytics   metrics for one published post
 *   GET  /v2/users/me/accounts     connected accounts
 *   POST /v2/media                 host a media URL on their CDN
 *
 * Authentication is a `blotato-api-key` header, not a bearer token. Post
 * creation is rate limited to 30 requests a minute.
 *
 * **This file was wrong in six places before the reference was read.** The
 * response field is `postSubmissionId`, not `id`; accounts live under
 * `/users/me/accounts`, not `/accounts`; Instagram's `mediaType` is `reel` or
 * `story`, never `reels` or `carousel`; TikTok requires six booleans this
 * adapter did not send; Pinterest and YouTube each have a required field it
 * omitted; and the analytics response is `metrics`/`history`, not
 * `latestMetrics`/`metricsHistory`. Every one of those would have failed on
 * first contact. They are recorded here because "the endpoint shape was
 * guessed" is exactly the class of error the capability probe exists to catch.
 *
 * What this adapter will *not* do is publish to a platform whose capability has
 * never been verified. Unknown is not permission.
 */
import { publicationDigest } from '../../publicationApproval.js';
import { metricNumber, validInstant } from '../../scoring/observations.js';
import { PreflightRejection, preflightPublish, tiktokDeliveryMode, youtubePrivacyFor } from '../preflight.js';
import {
  PublishError,
  composeCaption,
  platformFetch,
  submitStep,
  type CapabilityReport,
  type DeliveryStatus,
  type MetricSnapshot,
  type MetricsAvailability,
  // No OAuth option types: this transport's `getAuthUrl` and `exchangeCode`
  // take no arguments, because the provider dashboard owns the connection.
  type PlatformAdapter,
  type PlatformConstraints,
  type PlatformIdentity,
  type PlatformId,
  type PublishAccount,
  type PublishAsset,
  type PublishItem,
  type PublishResult,
  type TokenSet,
} from '../types.js';
import { canPublish, type ProviderCapabilities, type ScoredMetric } from './capabilities.js';
import { matchUnifiedPublishedPost, type UnifiedPostReadback } from './publishedReadback.js';

const API = 'https://backend.blotato.com/v2';

/** Halyard's platform ids to Blotato's `targetType` values. */
export const TARGET_TYPE: Record<PlatformId, string> = {
  x: 'twitter',
  instagram: 'instagram',
  threads: 'threads',
  pinterest: 'pinterest',
  youtube: 'youtube',
  tiktok: 'tiktok',
  bluesky: 'bluesky',
};

export interface UnifiedAdapterOptions {
  platform: PlatformId;
  /** The direct adapter's constraints still apply — they are the platform's. */
  constraints: PlatformConstraints;
  capabilities: ProviderCapabilities;
  apiKey?: string;
  fetchImpl?: typeof fetch;
  /**
   * Interactive first-contact only. Lets one explicitly approved real post be
   * the observation that verifies this platform. Ordinary workers never set it.
   */
  allowUnverifiedFirstContact?: boolean;
}

/**
 * Platform-specific options on a Blotato post target.
 *
 * Every required field is sent, because the API rejects a target that is missing
 * one and the rejection arrives as a validation error rather than as anything
 * actionable. Where a required field encodes a policy decision — TikTok's
 * privacy level, YouTube's visibility, whether subscribers get notified — the
 * value follows the same rule the direct adapter follows, so the two transports
 * cannot disagree about what Halyard is willing to publish.
 */
export function buildTarget(
  platform: PlatformId,
  item: PublishItem,
  _account: PublishAccount,
): Record<string, unknown> {
  const target: Record<string, unknown> = { targetType: TARGET_TYPE[platform] };

  switch (platform) {
    case 'tiktok': {
      // When the caller supplies TikTok choices, preserve them all the way
      // through the unified provider. This is especially important for
      // sponsored MomentCircuit posts: paid-partnership disclosure must become
      // Blotato's isBrandedContent=true while isYourBrand stays false.
      const options = item.tiktokOptions;
      // H5: privacy is chosen by a person and delivery (draft vs direct) is explicit.
      // There is no default, and certainly not PUBLIC_TO_EVERYONE.
      if (!options?.privacyLevel) {
        throw new PreflightRejection('tiktok_privacy_missing', 'TikTok privacy level must be chosen explicitly; it is never defaulted to public.');
      }
      const delivery = tiktokDeliveryMode(item);
      target.privacyLevel = options.privacyLevel;
      // Blotato's documented `isDraft`: https://help.blotato.com/api/publish-post
      target.isDraft = delivery === 'draft';
      target.disabledComments = !options.allowComment;
      target.disabledDuet = !options.allowDuet;
      target.disabledStitch = !options.allowStitch;
      target.isBrandedContent =
        options.commercialContent === true ? options.brandedContent : false;
      target.isYourBrand =
        options.commercialContent === true ? options.brandOrganic : false;
      target.isAiGenerated = item.requiresAiLabel ?? false;
      // Final photo review covers silence too; the provider must not append external music.
      if (item.format === 'carousel') target.autoAddMusic = false;
      if (item.title) target.title = item.title.slice(0, 90);
      break;
    }
    case 'pinterest': {
      if (!item.boardId) {
        throw new PublishError(
          'Pinterest needs a board id and none is set on the account.',
          'permanent',
        );
      }
      // `title` is required here, and Pinterest is a search index: a Pin with no
      // title is a Pin nobody finds. Falling back to the opening line beats
      // failing the request, but the caller should be setting it.
      target.boardId = item.boardId;
      target.title = (item.title ?? item.body.split('\n')[0] ?? 'Untitled').slice(0, 100);
      if (item.finalLinkUrl) target.link = item.finalLinkUrl.slice(0, 2048);
      if (item.altText) target.altText = item.altText.slice(0, 500);
      break;
    }
    case 'youtube': {
      target.title = (item.title ?? item.body.slice(0, 90)).replace(/[<>]/g, '').slice(0, 100);
      /*
       * H5. Privacy is required by the API and defaults to PRIVATE here. This
       * used to hard-code 'public', so an approved item could go public on a
       * transport whose public capability nobody had verified. Public needs an
       * explicit `item.privacyStatus` AND a verified public capability (checked in
       * preflight before this runs).
       */
      target.privacyStatus = youtubePrivacyFor(item);
      target.shouldNotifySubscribers = false;
      target.containsSyntheticMedia = item.requiresAiLabel ?? false;
      break;
    }
    case 'instagram': {
      // `reel` or `story`, singular, and nothing else. A carousel is not a
      // media type here — it is what several mediaUrls produce.
      if (item.format === 'video') target.mediaType = 'reel';
      if (item.altText) target.altText = item.altText.slice(0, 1000);
      break;
    }
    default:
      break;
  }

  return target;
}

export class UnifiedAdapter implements PlatformAdapter {
  readonly platform: PlatformId;
  readonly constraints: PlatformConstraints;
  private readonly capabilities: ProviderCapabilities;
  private readonly fetchImpl: typeof fetch;
  private readonly apiKey: string | undefined;
  private readonly allowUnverifiedFirstContact: boolean;

  constructor(options: UnifiedAdapterOptions) {
    this.platform = options.platform;
    this.constraints = options.constraints;
    this.capabilities = options.capabilities;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.apiKey = options.apiKey ?? process.env.BLOTATO_API_KEY;
    this.allowUnverifiedFirstContact = options.allowUnverifiedFirstContact === true;
  }

  /**
   * Accounts are connected in the provider's own dashboard, not here.
   *
   * That is the entire value of this transport: their app has already passed the
   * reviews, so there is no OAuth round trip to run and no developer app to
   * register. The connect flow points at their settings page instead.
   */
  getAuthUrl(): string {
    return 'https://my.blotato.com/settings';
  }

  async exchangeCode(): Promise<TokenSet> {
    throw new PublishError(
      'Accounts on the unified transport are connected in the provider dashboard, not through Halyard. ' +
        'Connect them at my.blotato.com/settings, then paste the account id on /accounts.',
      'permanent',
    );
  }

  async refresh(tokens: TokenSet): Promise<TokenSet> {
    // The provider holds and refreshes the platform tokens. Halyard holds only
    // the provider's API key, which does not expire on a schedule.
    return tokens;
  }

  async fetchIdentity(account: PublishAccount): Promise<PlatformIdentity> {
    const providerAccountId = String(account.meta?.providerAccountId ?? account.platformUserId ?? '').trim();
    if (!providerAccountId) throw new PublishError('An exact provider account id is required for identity readback.', 'permanent');
    // `/users/me/accounts`, not `/accounts`. The response carries `fullname`
    // rather than `displayName`, and no avatar at all.
    const accounts = (await this.get('/users/me/accounts')) as {
      items?: Array<{
        id: string;
        platform?: string;
        username?: string;
        fullname?: string;
      }>;
    };

    const matches = (accounts.items ?? []).filter((a) => a.id === providerAccountId);
    const match = matches[0];
    if (matches.length !== 1 || !match || match.platform !== TARGET_TYPE[this.platform] || !match.username?.trim()) {
      throw new PublishError(
        `The exact ${this.platform} provider account and handle could not be verified. ` +
          'Refresh the configured account; another account on this platform cannot substitute.',
        'auth',
      );
    }

    const alternatives = (accounts.items ?? [])
      .filter((a) => a.platform === TARGET_TYPE[this.platform] && a.id !== match.id)
      .map((a) => ({
        platformUserId: a.id,
        handle: a.username ?? a.id,
        displayName: a.fullname,
      }));

    return {
      platformUserId: match.id,
      handle: match.username,
      displayName: match.fullname,
      detail: 'Connected through the unified provider, which holds the platform token.',
      alternatives: alternatives.length > 0 ? alternatives : undefined,
    };
  }

  /** Read-only provider-user scope, not a workspace or native platform-owner ID.
   * Official response contract: https://help.blotato.com/rest-api-reference/accounts/users
   * /users/me may contain apiKey; retain ONLY id and the exact matched account.
   */
  async fetchPublicationReadback(account: PublishAccount, expectedProviderUserId: string) {
    if (!expectedProviderUserId?.trim() || !String(account.meta?.providerAccountId ?? account.platformUserId ?? '').trim()) {
      throw new PublishError('Explicit expected provider user and exact account are required before verification.', 'permanent');
    }
    const user = await this.get('/users/me') as { id?: string };
    if (typeof user.id !== 'string' || user.id !== expectedProviderUserId) throw new PublishError('Provider user scope differs from the configured owner context.', 'permanent');
    const identity = await this.fetchIdentity(account);
    const observed = { userId: user.id, accountId: identity.platformUserId, platform: TARGET_TYPE[this.platform], username: identity.handle };
    return { providerUserId: user.id, providerAccountId: identity.platformUserId, platform: this.platform,
      handle: identity.handle, scopeKind: 'provider_user' as const, platformIdentityKind: 'provider_account' as const,
      observedAt: new Date().toISOString(), responseSha256: publicationDigest(observed) };
  }

  async verifyCapabilities(account: PublishAccount): Promise<CapabilityReport> {
    const verdict = canPublish(this.capabilities, this.platform);
    const capability = this.capabilities.platforms[this.platform];

    if (!verdict.allowed) {
      return {
        state: 'pending_auth',
        detail: verdict.reason,
        supportedFormats: [],
        nextAction: 'Run `pnpm verify-provider` against a real account.',
      };
    }

    // Verified as able to publish, but perhaps only to drafts. That distinction
    // decides whether an approved post goes live or waits for a human, so it is
    // stated rather than implied.
    const publicly = capability?.publishesPublicly === 'yes';
    return {
      state: publicly ? 'live' : 'draft_only',
      detail: publicly
        ? `Live through the unified provider as ${account.handle}. Verified ${capability?.verifiedAt ?? 'recently'}.`
        : `Connected through the unified provider as ${account.handle}, and verified to reach drafts only. ` +
          (capability?.notes.join(' ') ?? ''),
      supportedFormats: this.constraints.supportedFormats,
      nextAction: publicly ? undefined : 'Finish these posts in the platform app.',
    };
  }

  async publish(
    item: PublishItem,
    assets: PublishAsset[],
    account: PublishAccount,
  ): Promise<PublishResult> {
    const verdict = canPublish(this.capabilities, this.platform);
    if (!verdict.allowed && !this.allowUnverifiedFirstContact) {
      // Refusing here rather than at schedule time means an unverified transport
      // cannot quietly carry a real post.
      throw new PublishError(verdict.reason, 'permanent');
    }
    if (!verdict.allowed && this.allowUnverifiedFirstContact) {
      const capability = this.capabilities.platforms[this.platform];
      if (capability?.publish === 'no') {
        // First contact may settle an unknown. It may never override a checked no.
        throw new PublishError(verdict.reason, 'permanent');
      }
    }

    // H5: refuse unsupported media/format/length/privacy before any other check or call.
    preflightPublish(
      item,
      assets,
      { transport: 'unified', providerPublishesPublicly: this.capabilities.platforms[this.platform]?.publishesPublicly === 'yes' },
      this.constraints,
    );

    if (!this.apiKey) {
      throw new PublishError(
        'BLOTATO_API_KEY is not set. Find it at my.blotato.com/settings under API, and add it to the environment.',
        'auth',
      );
    }

    const { text, linkForReply } = composeCaption(item, this.constraints);
    const providerAccountId = String(
      account.meta?.providerAccountId ?? account.platformUserId ?? '',
    );
    if (!providerAccountId) {
      throw new PublishError(
        `No provider account id stored for ${account.handle}. Set it on /accounts.`,
        'permanent',
      );
    }

    /**
     * There is no reply endpoint, and that decides something.
     *
     * The published schema has no `replyToId`, no `in_reply_to`, and no way to
     * attach a post to an existing one. A platform whose link strategy is
     * `first_reply` — X — therefore cannot be served correctly by this
     * transport at all.
     *
     * The tempting fallback is to put the link in the body instead. That is
     * refused: on X a post containing a URL costs $0.20 against $0.015, so the
     * "graceful degradation" is a thirteenfold cost increase applied silently to
     * every post. Halyard would rather not publish.
     *
     * `additionalPosts` does build a thread, but every entry goes out as part of
     * the same submission — it cannot carry a link that the first post is
     * deliberately keeping out of its own body, because the pricing applies to
     * the submission.
     */
    if (linkForReply && this.constraints.linkStrategy === 'first_reply') {
      throw new PublishError(
        `${this.platform} puts its link in the first reply, and the unified provider has no reply endpoint. ` +
          'Putting the link in the body instead would cost $0.20 a post against $0.015, so this is refused rather than degraded. ' +
          `Keep ${this.platform} on the direct transport.`,
        'permanent',
      );
    }

    // Their API fetches media by URL, so assets are passed through rather than
    // uploaded — the same reason the direct Meta path needs public URLs.
    // `mediaUrls` is required even when empty.
    const mediaUrls = assets.map((asset) => asset.publicUrl).filter(Boolean);

    const body = {
      post: {
        accountId: providerAccountId,
        content: {
          text,
          platform: TARGET_TYPE[this.platform],
          mediaUrls,
        },
        target: buildTarget(this.platform, item, account),
      },
    };

    // The call that creates the post. 4xx/429 are definitive; a 5xx, timeout or
    // dropped connection is ambiguous (the submission may exist) and is never retried.
    const response = (await submitStep(() => this.post('/posts', body), 'Blotato POST /posts')) as {
      postSubmissionId?: string;
      scheduledTime?: string;
    };

    // `postSubmissionId` is the only id this API returns. Reading `id` — which
    // is what this adapter did before the reference was read — would have made
    // every successful publish look malformed.
    const postId = response.postSubmissionId;
    if (!postId) {
      // build pack §3: success with an unknown id is never retried. A retry here
      // double-posts to a real account, and that rule does not relax because a
      // provider sits in the middle.
      return { mode: 'direct', malformedResponse: true, raw: response };
    }

    const capability = this.capabilities.platforms[this.platform];
    const requestedDraft = (body.post.target as Record<string, unknown>).isDraft === true;
    const requestedNonPublic = this.platform === 'youtube' && youtubePrivacyFor(item) !== 'public';
    const draftOnly = capability?.publishesPublicly === 'no' || requestedDraft;

    /*
     * A submission id is not a platform post id. Blotato explicitly documents
     * this as asynchronous: poll GET /posts/:id until published/failed. The
     * worker therefore records this receipt as pending and lets the delivery
     * reconciler settle it before Halyard marks anything published.
     */
    const deliveryMode = draftOnly ? 'draft' : requestedNonPublic ? 'private' : 'direct';
    return {
      mode: deliveryMode,
      platformPostId: postId,
      permalink: undefined,
      manualPublishUrl: draftOnly ? 'https://my.blotato.com/published' : undefined,
      // A submission id is not a post. Every non-draft receipt is settled by polling.
      pending: !draftOnly,
      providerStatus: !draftOnly ? 'submitted' : 'draft',
      // `halyardDelivery` records what Halyard asked for, so settlement of a PRIVATE
      // YouTube upload is not mistaken for a public publication.
      raw: { ...response, halyardDelivery: { mode: deliveryMode } },
    };
  }

  async fetchDeliveryStatus(submissionId: string, account: PublishAccount): Promise<DeliveryStatus> {
    const response = (await this.get(`/posts/${encodeURIComponent(submissionId)}`)) as {
      status?: string;
      publicUrl?: string | null;
      url?: string | null;
      errorMessage?: string | null;
      platformPostId?: string | null;
      postId?: string | null;
    };

    const rawStatus = String(response.status ?? '').trim().toLowerCase();
    const publicUrl = response.publicUrl ?? response.url ?? null;
    const platformPostId = response.platformPostId ?? response.postId ?? null;

    if (rawStatus === 'published') {
      let actual: UnifiedPostReadback | null = null;
      try { actual = publicUrl ? await this.findPublishedPost(publicUrl, account) : null; }
      catch { /* Publication status remains true; failed readback is an explicit metadata gap. */ }
      let publicPostId = platformPostId;
      if (!publicPostId && actual && publicUrl) {
        try { publicPostId = validatePermalink({ platform: this.platform, permalink: publicUrl, handle: account.handle }).postId; } catch { /* Unknown URL shapes remain an identity gap. */ }
      }
      return { state: 'published', publicUrl, platformPostId: publicPostId,
        ...(actual ? { providerPublishedPostId: actual.id, publishedAt: actual.postTime } : {}),
        raw: { ...response, ...(actual ? { halyardPublishedPost: { id: actual.id, publishedAt: actual.postTime, providerAccountId: actual.account!.id, platform: this.platform, permalink: actual.state.postUrl } } : { halyardPublishedPostGap: 'No unique exact-account/permalink published readback; metrics need reconciliation.' }) },
      };
    }
    if (rawStatus === 'failed') {
      return {
        state: 'failed',
        errorMessage: response.errorMessage ?? 'Blotato reported that the post failed.',
        raw: response,
      };
    }
    if (rawStatus === 'scheduled') {
      return { state: 'scheduled', raw: response };
    }

    // Queued/processing/submitted and any newly introduced non-terminal state
    // are all the same operational fact: do not publish again; poll later.
    return { state: 'pending', raw: response };
  }

  /**
   * Can this transport be asked for analytics for this platform?
   *
   * No key means no request can succeed; a platform the provider has no record
   * of means nothing is known about what it returns. Both are said out loud, with
   * the reason, rather than sent as a request that fails and is retried.
   */
  metricsAvailability(): MetricsAvailability {
    if (!this.apiKey) {
      return {
        available: false,
        code: 'provider_no_analytics',
        reason:
          'No BLOTATO_API_KEY is configured in the worker environment, so the unified provider cannot be asked for analytics.',
      };
    }
    if (!this.capabilities.platforms[this.platform]) {
      return {
        available: false,
        code: 'provider_not_verified',
        reason: `The unified provider has no capability record for ${this.platform}, so nothing is known about the analytics it returns there.`,
      };
    }
    return { available: true };
  }

  /**
   * Metrics, mapped from the provider's field names.
   *
   * The response is `{ metrics, history: [{ fetchedAt, metrics }], lastFetchedAt,
   * lastError }`. This adapter previously read `latestMetrics`/`metricsHistory`,
   * which are the field names of the *list* endpoint — so it would have found
   * nothing on every call and reported a permanent absence of data as a
   * transient delay.
   *
   * Only what is actually present is mapped. A field the provider does not
   * return stays `undefined` rather than becoming zero: `/analytics` shows "not
   * reported by this transport", which is a different fact from "nobody
   * engaged" and the only one of the two that should change strategy.
   */
  async collectMetrics(
    publication: { platformPostId: string; observationTarget?: string; permalink?: string | null; providerPublishedPostId?: string },
    account: PublishAccount,
  ): Promise<MetricSnapshot> {
    const providerId = publication.providerPublishedPostId ?? (publication.permalink ? (await this.findPublishedPost(publication.permalink, account))?.id : undefined);
    if (!providerId) throw new PublishError('A verified provider published-post ID is required for analytics. Submission and platform IDs are not interchangeable; reconcile the exact account and public permalink.', 'permanent');
    const response = (await this.get(`/posts/${encodeURIComponent(providerId)}/analytics`)) as {
      metrics?: Record<string, number | string | null> | null;
      history?: Array<{ fetchedAt: string; metrics: Record<string, number | string | null> }>;
      lastFetchedAt?: string | null;
      lastError?: string | null;
    };

    const history = (response.history ?? []).filter((snapshot) => validInstant(snapshot.fetchedAt));
    const target = publication.observationTarget;
    history.sort((a, b) => target && validInstant(target)
      ? Math.abs(Date.parse(a.fetchedAt) - Date.parse(target)) - Math.abs(Date.parse(b.fetchedAt) - Date.parse(target))
      : Date.parse(b.fetchedAt) - Date.parse(a.fetchedAt));
    // A historical window uses the source snapshot nearest its target, not today's cumulative total.
    const selected = target && history.length ? history[0] : undefined;
    const metrics = selected?.metrics ?? response.metrics ?? history[0]?.metrics ?? null;
    const observedAt = selected?.fetchedAt ?? (response.metrics
      ? (validInstant(response.lastFetchedAt) ? response.lastFetchedAt : undefined)
      : history[0]?.fetchedAt);

    if (!metrics) {
      if (response.lastError) {
        // The provider tried and failed. That is the platform's answer, not a
        // delay, and retrying on a schedule will not change it.
        throw new PublishError(
          `The provider could not collect metrics for this post: ${response.lastError}`,
          'permanent',
        );
      }
      // Their collection runs on a delay, and analytics need a paid plan.
      throw new PublishError(
        'The provider has no metrics snapshot for this post yet. Analytics are collected on a delay ' +
          'and need a paid plan; a post published minutes ago will have none.',
        'transient',
      );
    }

    const num = metricNumber;
    // An average is not a total. Do not rank average watch time beside summed watch time.
    const watchMs = num(metrics.viewTimeMsSum);

    return {
      ...(observedAt ? { observedAt } : {}),
      impressions: num(metrics.impressionsCount),
      reach: num(metrics.reachCount),
      likes: num(metrics.likesCount),
      comments: num(metrics.commentsCount ?? metrics.repliesCount),
      shares: num(metrics.sharesCount ?? metrics.twitterRetweetsCount),
      // Saves *are* reported, contrary to what an earlier reading of the
      // marketing pages concluded. They are weighted two to three times a like
      // in scoring, so getting this wrong changed what every Instagram and
      // Pinterest post was worth.
      saves: num(metrics.savesCount),
      videoViews: num(metrics.viewsCount ?? metrics.playsCount),
      watchTimeSeconds: watchMs === undefined ? undefined : watchMs / 1000,
      profileVisits: num(metrics.profileVisitsCount ?? metrics.profileActivityCount),
      linkClicks: num(metrics.clicksCount),
      follows: num(metrics.followsCount),
      raw: response,
    };
  }

  // ── internals ────────────────────────────────────────────────────────────

  private async findPublishedPost(permalink: string, account: PublishAccount): Promise<UnifiedPostReadback | null> {
    const providerAccountId = String(account.meta?.providerAccountId ?? '');
    if (!providerAccountId) return null;
    const rows: UnifiedPostReadback[] = [];
    let cursor: string | undefined;
    for (let page = 0; page < 4; page += 1) {
      const params = new URLSearchParams({ status: 'published', platform: TARGET_TYPE[this.platform], limit: '250', since: new Date(Date.now() - 8 * 86_400_000).toISOString(), until: new Date().toISOString() });
      if (cursor) params.set('cursor', cursor);
      const response = await this.get(`/posts?${params}`) as { items?: UnifiedPostReadback[]; cursor?: string };
      rows.push(...(response.items ?? []));
      cursor = response.cursor;
      if (!cursor) return matchUnifiedPublishedPost(rows, { providerAccountId, platform: TARGET_TYPE[this.platform], permalink });
    }
    throw new PublishError('Published-post readback exceeded its bounded four-page window; operator reconciliation is required.', 'permanent');
  }

  private headers(): Record<string, string> {
    return {
      'blotato-api-key': this.apiKey ?? '',
      'content-type': 'application/json',
    };
  }

  private get(path: string): Promise<unknown> {
    return platformFetch(
      this.fetchImpl,
      `${API}${path}`,
      { headers: this.headers() },
      `Blotato GET ${path}`,
    );
  }

  private post(path: string, body: unknown): Promise<unknown> {
    return platformFetch(
      this.fetchImpl,
      `${API}${path}`,
      { method: 'POST', headers: this.headers(), body: JSON.stringify(body) },
      `Blotato POST ${path}`,
    );
  }
}

/**
 * The metrics this transport is documented to return, for the gap report.
 *
 * Read from the analytics schema rather than from the marketing pages, which is
 * how `saves` came to be missing from this list for an entire milestone.
 */
export const UNIFIED_METRICS: ScoredMetric[] = [
  'impressions',
  'reach',
  'likes',
  'comments',
  'shares',
  'saves',
  'videoViews',
  'watchTimeSeconds',
  'profileVisits',
  'linkClicks',
  'follows',
];
