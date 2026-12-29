/**
 * Job handler registry. One file per kind where the logic is substantial;
 * the smaller collectors live here.
 */
import {
  attributionReadiness,
  fetchAttribution,
  getAdapter,
  refreshDueTokens,
  type PlatformId,
} from '@halyard/core';
import type { JobKind } from '@halyard/db';
import type { Job, HandlerContext, JobHandler } from '../poller.js';
import { classifyObservationFailure, recordAccountObservation } from '../observations.js';
import { publishHandler } from './publish.js';
import { collectMetricsHandler } from './collectMetrics.js';
import { loadAccount } from './loadAccount.js';
import { scoreFamilyPerformance } from './scoreFamilies.js';
import { renderHandler } from './render.js';
import { generateHandler } from './generate.js';
import { reconcileScheduleHandler } from './reconcile.js';
import { syncPublishingHandler } from './publishingSync.js';
import { submitPublishingHandler } from './publishingSubmit.js';
import { reconcileDeliveryHandler } from './reconcileDelivery.js';
import { generateExternalVisualHandler } from './externalVisual.js';
import { captureHandler, markStaleAssetsHandler } from './capture.js';
import { collectAppStoreAttribution } from './appStore.js';
import { detectReleaseHandler } from './detectRelease.js';
import { collectWatchTermsHandler } from './watch.js';
import { draftNewsletterHandler, sendNewsletterHandler } from './newsletter.js';
import { collectReviewsHandler } from './reviews.js';
import { clusterRejectionsHandler } from './clusterRejections.js';
import { digestHandler } from './digest.js';
import { purgeLogsHandler } from './purgeLogs.js';
import { reviewMediaHandler } from './reviewMedia.js';
import { buildAccountIntelligenceHandler } from './accountIntelligence.js';
import { generateConceptsHandler } from './concepts.js';
import { planEditorialHandler } from './editorialCycle.js';
import { learnFromPerformanceHandler } from './learn.js';
import { correctContentHandler } from './correct.js';
import { collectSignalsHandler } from './signals.js';
import { ttsHandler } from './tts.js';
import { exploreHandler } from './explore.js';
import { collectEvidenceHandler } from './collectEvidence.js';
import { buildBrainHandler } from './buildBrain.js';
import { verifyCapabilityHandler } from './verifyCapability.js';
import { verifyFeatureHandler } from './verifyFeature.js';

/**
 * v2 I.1 — poll comments for 24 hours at declining frequency (5min → 15min →
 * 1hr). Engagement in the first 30 to 60 minutes disproportionately determines
 * distribution, so the early polls are the ones that matter.
 */
const COMMENT_POLL_MINUTES = [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 360, 480, 720, 1440];

const collectComments: JobHandler = async (job, ctx) => {
  const publicationId = String(job.payload.publicationId);
  const pollNumber = Number(job.payload.pollNumber ?? 1);

  const { rows } = await ctx.pool.query<{
    id: string;
    account_id: string;
    platform: PlatformId;
    platform_post_id: string | null;
  }>('select * from publications where id = $1', [publicationId]);
  const publication = rows[0];
  if (!publication?.platform_post_id) return;

  const adapter = getAdapter(publication.platform);
  if (!adapter.listComments) return;

  const account = await loadAccount(ctx, publication.account_id);
  if (!account) {
    /**
     * Recorded as an observation, because "the probe could not run — there is
     * no credential" is exactly what `unavailable` means, and it is what an
     * operator wondering why a verified read went quiet needs to see. It is
     * inert to the resolver in both directions, so it cannot demote the earlier
     * confirmation; it only explains the silence.
     */
    await recordAccountObservation(ctx, {
      accountId: publication.account_id,
      platform: publication.platform,
      action: 'read_comments',
      outcome: 'unavailable',
      detail:
        'No credential is stored for this account, so no read was attempted. This says nothing about what the account is permitted to do.',
      observed: { publicationId },
      jobId: job.id,
    });
    ctx.log('skipping comments, account has no stored credential', {
      publicationId,
      accountId: publication.account_id,
    });
    return;
  }

  /**
   * The read is also the probe.
   *
   * `read_comments` had no way to reach `verified`: nothing wrote an
   * account-scoped observation, so the resolver could only ever report what the
   * adapter *declares*. This call is the only thing in Halyard that actually
   * exercises the permission against a real account, so it records what it saw
   * — at no extra API cost, because the call had to happen anyway.
   *
   * A failure is never recorded as `refuted`. A deleted post, an expired token
   * and a rate limit all look like this, and none of them proves the account
   * cannot read comments. See `observations.ts`.
   */
  let comments: Awaited<ReturnType<NonNullable<typeof adapter.listComments>>>;
  try {
    comments = await adapter.listComments(
      { platformPostId: publication.platform_post_id },
      account,
    );
  } catch (err) {
    const failure = classifyObservationFailure(err);
    await recordAccountObservation(ctx, {
      accountId: publication.account_id,
      platform: publication.platform,
      action: 'read_comments',
      outcome: failure.outcome,
      detail: failure.detail,
      observed: { publicationId },
      jobId: job.id,
    });
    // Rethrown: the job still failed, and the retry policy still applies. The
    // observation records what was seen; it does not swallow the failure.
    throw err;
  }

  /**
   * A read that returned is evidence the permission is live, including when it
   * returns nothing. An empty list is what a post with no comments looks like;
   * a *missing* permission is an error on every platform Halyard connects to,
   * and would have gone down the branch above. The detail says exactly what was
   * observed so the claim can be re-checked rather than trusted.
   */
  await recordAccountObservation(ctx, {
    accountId: publication.account_id,
    platform: publication.platform,
    action: 'read_comments',
    outcome: 'confirmed',
    detail: `Read the comments on a real publication through the direct ${publication.platform} adapter; the platform accepted the request and returned ${comments.length} comment(s).`,
    observed: { publicationId, commentCount: comments.length },
    jobId: job.id,
  });

  for (const comment of comments) {
    // The AI drafts a reply; a human sends it. There is no code path here that
    // sends anything (v1 §13, v2 I.1).
    await ctx.pool.query(
      `insert into comments (publication_id, platform_comment_id, author_handle,
                             author_display_name, body, posted_at)
       values ($1,$2,$3,$4,$5,$6)
       on conflict (publication_id, platform_comment_id) do nothing`,
      [
        publicationId,
        comment.platformCommentId,
        comment.authorHandle ?? null,
        comment.authorDisplayName ?? null,
        comment.body,
        comment.postedAt ?? null,
      ],
    );
  }

  const nextMinutes = COMMENT_POLL_MINUTES[pollNumber];
  if (nextMinutes !== undefined) {
    await ctx.enqueue(
      'collect_comments',
      { publicationId, pollNumber: pollNumber + 1 },
      {
        runAfter: new Date(Date.now() + nextMinutes * 60_000),
        dedupeKey: `comments:${publicationId}:${pollNumber + 1}`,
      },
    );
  }
};

const collectAttribution: JobHandler = async (_job, ctx) => {
  const host = process.env.POSTHOG_HOST;
  const apiKey = process.env.POSTHOG_PROJECT_API_KEY;
  const projectId = process.env.POSTHOG_PROJECT_ID;
  const productId = process.env.POSTHOG_PRODUCT_ID;

  const stamped = await ctx.pool.query<{ count: string }>(
    `select count(*) from content_items where final_link_url is not null and status = 'published' and product_id = $1`,
    [productId ?? null],
  );

  // This event vocabulary belongs to RecipeFix. Other products require their own
  // verified event mapping; a shared project/key must never cross brand boundaries.
  const scope = productId ? await ctx.pool.query<{ id: string }>(`select id from products where id = $1`, [productId]) : null;
  if (!host || !apiKey || !projectId || scope?.rows[0]?.id !== 'recipefix') {
    ctx.log('attribution skipped', {
      reason: attributionReadiness({
        postsWithStampedLinks: Number(stamped.rows[0]?.count ?? 0),
        attributionRowsSeen: 0,
        postHogConfigured: Boolean(host && apiKey && projectId),
        productMapping: !productId || !scope?.rows[0] ? 'unverified' : scope.rows[0].id === 'recipefix' ? 'recipefix' : 'unsupported',
      }).message,
    });
    return;
  }

  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const rows = await fetchAttribution({ host, apiKey, projectId }, since);

  for (const row of rows) {
    await ctx.pool.query(
      `insert into attribution (content_item_id, sessions, signups, activated_users,
                                adaptations, saves, cook_starts, paid_conversions)
       select $1,$2,$3,$4,$5,$6,$7,$8
        where exists (select 1 from content_items where id = $1 and product_id = $9)`,
      [
        row.contentItemId,
        row.sessions,
        row.signups,
        row.activatedUsers,
        row.adaptations,
        row.saves,
        row.cookStarts,
        row.paidConversions,
        productId,
      ],
    );
  }

  ctx.log('attribution collected', {
    rows: rows.length,
    readiness: attributionReadiness({
      postsWithStampedLinks: Number(stamped.rows[0]?.count ?? 0),
      attributionRowsSeen: rows.length,
      postHogConfigured: true,
    }).message,
  });
};

const scorePerformance: JobHandler = async (_job, ctx) => {
  // The historical global blend is retired. It mixed brands and observation
  // windows and used missing destination evidence as zero. Keep historical rows
  // untouched; neither learning nor repost eligibility may consume that blend.
  const families = await scoreFamilyPerformance(ctx);
  ctx.log('legacy blended scoring and score-derived repost cooldown held', {
    reason: 'only source-verified per-brand/platform/format/window family evidence is qualified',
  });

  // Pinterest retention (v2 A.5 / build pack §9).
  const purged = await ctx.pool.query(
    'delete from post_metrics where purge_after is not null and purge_after < now()',
  );
  ctx.log('performance scored', { familyScores: families.scored, purgedMetricRows: purged.rowCount ?? 0 });
};

const refreshTokens: JobHandler = async (_job, ctx) => {
  /**
   * The worker performs the refresh, rather than reporting on it.
   *
   * This handler used to select the accounts due and log them, deferring the
   * actual refresh to the web tier's cron route. That route is scheduled in
   * `apps/web/vercel.json` as `0 4 * * *` — once a day, because Hobby accounts
   * allow one cron run per day — and an X access token lives **two hours**. So
   * nothing kept a token alive: it expired, the next publish failed, and the
   * account was marked `error` telling the operator to reconnect something that
   * had been working.
   *
   * The scheduler already places this job hourly for exactly that reason. Now
   * the handler does the work, which needs `X_CLIENT_ID` and `X_CLIENT_SECRET`
   * in the worker's environment — X authenticates the client on refresh, not
   * only the user.
   *
   * Nothing here logs a token.
   */
  const result = await refreshDueTokens({
    query: async <T>(sql: string, params?: unknown[]): Promise<T[]> =>
      (await ctx.pool.query(sql, params)).rows as T[],
  });

  ctx.log('token refresh pass', { ...result });

  /**
   * Missing credentials is a configuration problem, and a silent one: every
   * account would be skipped and the pass would look like a clean no-op right
   * up until the tokens expired. Said out loud instead.
   */
  if (result.skippedNoCredentials > 0) {
    ctx.log('token refresh skipped for want of client credentials', {
      accounts: result.skippedNoCredentials,
      why: 'The platform client id/secret are not set in this environment, so the refresh could not be attempted. Tokens will expire.',
    });
  }
};

export const HANDLERS: Partial<Record<JobKind, JobHandler>> = {
  publish: publishHandler,
  render: renderHandler,
  generate: generateHandler,
  reconcile_schedule: reconcileScheduleHandler,
  reconcile_delivery: reconcileDeliveryHandler,
  generate_external_visual: generateExternalVisualHandler,
  collect_metrics: collectMetricsHandler,
  collect_comments: collectComments,
  collect_attribution: collectAttribution,
  score_performance: scorePerformance,
  /** §204: measured performance becomes beliefs the next plan reads. */
  learn_from_performance: learnFromPerformanceHandler,
  /** §208: snapshot the account's own content mix and where it has converged. */
  build_account_intelligence: buildAccountIntelligenceHandler,
  /** §218: propose several creative directions and score them against the account. */
  generate_concepts: generateConceptsHandler,
  /** Autonomous editorial controller: choose signal → account before generation. */
  plan_editorial: planEditorialHandler,
  refresh_tokens: refreshTokens,
  review_media: reviewMediaHandler,
  /** §165: diagnose a failing verdict and apply the smallest correction. */
  correct_content: correctContentHandler,
  tts: ttsHandler,
  verify_feature: verifyFeatureHandler,
  explore_product: exploreHandler,
  collect_product_evidence: collectEvidenceHandler,
  build_product_brain: buildBrainHandler,
  verify_provider_capability: verifyCapabilityHandler,
  collect_signals: collectSignalsHandler,
  capture: captureHandler,
  mark_stale_assets: markStaleAssetsHandler,
  collect_app_store: collectAppStoreAttribution,
  detect_release: detectReleaseHandler,
  collect_watch_terms: collectWatchTermsHandler,
  draft_newsletter: draftNewsletterHandler,
  send_newsletter: sendNewsletterHandler,
  collect_reviews: collectReviewsHandler,
  cluster_rejections: clusterRejectionsHandler,
  digest_email: digestHandler,
  purge_logs: purgeLogsHandler,
  /** Read the provider, line the ledger up with it, raise exceptions. Never writes there. */
  sync_publishing: (job, ctx) => syncPublishingHandler(job, ctx),
  /** Send one claimed placement. Off unless publishing_control.mode allows it. */
  submit_publishing: (job, ctx) => submitPublishingHandler(job, ctx),
};

export type { Job, HandlerContext };
