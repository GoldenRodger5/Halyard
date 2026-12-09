import type pg from 'pg';
import {createGeneratedProductionReview,generatedProductionBinding,needsGeneratedProductionReview} from '../../../packages/core/src/generatedProductionReview.js';
import {productionReviewFixture} from '../../../test/productionReviewFixture.js';
import { stampUtm } from '@halyard/core';
import {
  copySha256,
  createOwnerPublicationApproval,
  publicationDigest,
  signLedgerOwnerAttestation,
  signPublicationIdentityReadback,
  type PublicationSnapshot,
} from '@halyard/core/publicationApproval';

/** Test credentials and provider readback only; never imported by worker runtime. */
export const PUBLICATION_FIXTURE_KEY = 'fixture-only-publication-approval-key-at-least-32-bytes';

/** Explicit owner confirmation of one current text fixture, never a publish wrapper. */
export async function approveTextFixture(pool: pg.Pool, contentItemId: string): Promise<void> {
  await pool.query('update content_items set scheduled_at = coalesce(scheduled_at, now()) where id = $1', [contentItemId]);
  const { rows } = await pool.query<{
    id: string; product_id: string; platform: string; format: string; status: string;
    body: string; title: string | null; alt_text: string | null; hashtags: string[];
    format_subtype: string | null; category: string; scheduled_at: Date;
    link_url: string | null; final_link_url: string | null; board_id: string | null;
    disclosure_text: string | null; ai_components: string[]; requires_ai_label: boolean;
    tiktok_options: unknown; tiktok_creator_info: unknown; render_ids: string[]; attached_asset_ids: string[];
    account_id: string; handle: string; platform_user_id: string | null; provider_account_id: string | null;
  }>(`select ci.*, sa.handle, sa.platform_user_id, sa.provider_account_id
       from content_items ci join social_accounts sa on sa.id = ci.account_id where ci.id = $1`, [contentItemId]);
  const item = rows[0];
  if (!item || !['approved', 'scheduled', 'publishing'].includes(item.status) || item.format !== 'text' ||
      item.render_ids.length || item.attached_asset_ids.length) {
    throw new Error('Explicit text approval fixture requires an approval-ready, media-free text item.');
  }
  const platformUserId = item.platform_user_id || `fixture-platform-user:${item.account_id}`;
  const identity = {
    provider: `direct:${item.platform}`, workspaceId: `fixture-workspace:${item.product_id}`,
    accountId: item.account_id, providerAccountId: platformUserId, platform: item.platform,
    handle: item.handle, platformUserId,
  };
  const readback = signPublicationIdentityReadback({
    ...identity, source: 'provider_readback', observedAt: new Date().toISOString(),
    responseSha256: publicationDigest({ fixtureProviderResponse: identity }),
  }, PUBLICATION_FIXTURE_KEY);
  await pool.query(`update social_accounts set platform_user_id = $2,
    rate_limit_config = coalesce(rate_limit_config, '{}'::jsonb) || jsonb_build_object('publication_identity', $3::jsonb)
    where id = $1`, [item.account_id, platformUserId, JSON.stringify(readback)]);
  const scheduledAt = new Date(item.scheduled_at).toISOString();
  const snapshot: PublicationSnapshot = {
    schema: 1, contentItemId, brand: item.product_id, platform: item.platform, scheduledAt, identity,
    // These suites exercise text delivery. Non-text fixtures must supply real byte hashes separately.
    media: [],
    payload: {
      item: {
        id: contentItemId, platform: item.platform, format: item.format, body: item.body,
        title: item.title, altText: item.alt_text, hashtags: item.hashtags ?? [],
        formatSubtype: item.format_subtype, category: item.category, scheduledAt,
        finalLinkUrl: item.final_link_url || (item.link_url ? stampUtm(item.link_url, {
          platform: item.platform, category: item.category, contentItemId,
        }) : null),
        boardId: item.board_id ?? null, disclosureText: item.disclosure_text,
        isSponsored: /(?:^|\s)(?:#?ad|sponsored|paid partnership)(?:\s|$)/i.test([item.disclosure_text ?? '', item.body].join(' ')),
        instagramSponsorIds: [], requiresAiLabel: item.requires_ai_label ?? false,
        tiktokOptions: item.tiktok_options ?? null, chapters: null,
      },
      assets: [], accountMeta: { providerAccountId: item.provider_account_id },
      disclosures: { aiComponents: item.ai_components, disclosureText: item.disclosure_text,
        requiresAiLabel: item.requires_ai_label, tiktokOptions: item.tiktok_options, tiktokCreatorInfo: item.tiktok_creator_info },
    },
  };
  if (needsGeneratedProductionReview(item)) {
    const binding=generatedProductionBinding(item,snapshot),review=productionReviewFixture(binding.media,binding.moving);
    review.artifacts={concept:binding.concept,storyboard:binding.storyboard,rendered_scene:binding.rendered_scene,final_media:binding.final_media};
    for(const r of review.reviews) for(const stage of Object.keys(r.inputs)) r.inputs[stage as keyof typeof r.inputs]=review.artifacts[stage as keyof typeof review.artifacts];
    const evidence=createGeneratedProductionReview(item,snapshot,review,'fixture-owner@example.test',PUBLICATION_FIXTURE_KEY);
    await pool.query("insert into audit_log(actor,action,entity_type,entity_id,detail) values('human','generated_production_reviewed','content_item',$1,$2)",[contentItemId,{review:evidence}]);
  }
  const approval = createOwnerPublicationApproval(snapshot, 'fixture-owner@example.test', readback, PUBLICATION_FIXTURE_KEY);
  await pool.query(`delete from audit_log where entity_id = $1 and action = 'publication_owner_approved'`, [contentItemId]);
  await pool.query(`insert into audit_log (actor, action, entity_type, entity_id, detail)
    values ('human', 'publication_owner_approved', 'content_item', $1, $2)`, [contentItemId, { approval }]);
  // H5: the critique ledger's owner attestation is a second required condition. Fixture only:
  // the real one is produced from the ledger by `pnpm mk critique attest`.
  const attestation = signLedgerOwnerAttestation({
    schema: 1, assetId: `fixture-${contentItemId}`, versionSha256: copySha256(item.body), approvedSha256: [copySha256(item.body)],
    readiness: 'approved', clearedBy: 'owner', ownerReviewId: 'fixture-owner-review', attestedAt: new Date().toISOString(),
  }, PUBLICATION_FIXTURE_KEY);
  await pool.query(`delete from audit_log where entity_id = $1 and action = 'critique_ledger_owner_attested'`, [contentItemId]);
  await pool.query(`insert into audit_log (actor, action, entity_type, entity_id, detail)
    values ('human', 'critique_ledger_owner_attested', 'content_item', $1, $2)`, [contentItemId, { attestation }]);
}

/**
 * The worker's pre-submission identity refresh is one read-only `GET /2/users/me` on a direct X
 * account. This answers it exactly as the account row says (what the fixture approval signed), so a
 * suite that stubs `fetch` for the SUBMIT keeps doing so. Returns null for any other URL.
 * `reads` counts identity reads, which is how a test proves "at most once per attempt".
 */
export const identityReads = { count: 0 };
export async function xIdentityAnswer(pool: pg.Pool, accountId: string, url: string, override?: { handle?: string; id?: string }): Promise<Response | null> {
  if (!/^https:\/\/api\.x\.com\/2\/users\/me(\?|$)/.test(url)) return null;
  identityReads.count += 1;
  const { rows } = await pool.query<{ handle: string; platform_user_id: string | null }>('select handle, platform_user_id from social_accounts where id = $1', [accountId]);
  return new Response(JSON.stringify({ data: { id: override?.id ?? rows[0]!.platform_user_id, username: override?.handle ?? rows[0]!.handle.replace(/^@/, '') } }), { status: 200, headers: { 'content-type': 'application/json' } });
}

/**
 * Wrap a submit-side `fetch` stub so the worker's identity read (`GET /2/users/me`) is answered from
 * the X account row (the latest one, or the one `accountId()` names), and everything else still reaches the stub. Suites whose accounts are not
 * X, or that hold several X accounts, answer the read themselves with `xIdentityAnswer`.
 */
export function identityAwareFetch(pool: pg.Pool, inner: typeof fetch, accountId?: () => string): typeof fetch {
  return (async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (/^https:\/\/api\.x\.com\/2\/users\/me(\?|$)/.test(url) && (init?.method ?? 'GET').toUpperCase() === 'GET') {
      const id = accountId ? accountId() : (await pool.query<{ id: string }>("select id from social_accounts where platform = 'x' order by created_at desc limit 1")).rows[0]?.id;
      if (id) return (await xIdentityAnswer(pool, id, url))!;
    }
    return inner(input as never, init);
  }) as typeof fetch;
}
