/**
 * H5: the critique ledger as an additional REQUIRED condition on publication,
 * and brand/account isolation. Pure; no network, no database.
 */
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  copySha256, publicationDigest, requireLedgerOwnerApproval, requiredLedgerHashes, signLedgerOwnerAttestation,
  PublicationApprovalRequired, type LedgerOwnerAttestation, type PublicationSnapshot,
} from './publicationApproval.js';
import { assertPlacementIsolation, PlacementIsolationViolation } from './placementIsolation.js';

const KEY = 'fixture-only-publication-approval-key-at-least-32-bytes';
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const MEDIA_SHA = sha('exact-approved-mp4-bytes');
const COPY = 'Vinegar firms the crumb of a gluten-free loaf.';

/** Built by a factory: no test shares a fixture by reference (gotcha 14c). */
const snapshot = (over: { mediaSha?: string; body?: string } = {}): PublicationSnapshot => {
  const mediaSha = over.mediaSha ?? MEDIA_SHA;
  const body = over.body ?? COPY;
  const identity = { provider: 'blotato', workspaceId: 'w', accountId: 'acct-recipefix-x', providerAccountId: 'p', platform: 'x', handle: '@recipefix', platformUserId: 'u' };
  return {
    schema: 1, contentItemId: 'ci-1', brand: 'recipefix', platform: 'x', scheduledAt: '2026-12-10T15:00:00.000Z', identity,
    media: [{ id: 'asset-1', sha256: mediaSha, bytes: 1000 }],
    payload: { item: { id: 'ci-1', platform: 'x', format: 'image', body, scheduledAt: '2026-12-10T15:00:00.000Z' }, assets: [{ id: 'asset-1' }], disclosures: {} },
  };
};
const attest = (over: Partial<Omit<LedgerOwnerAttestation, 'signature'>> = {}): LedgerOwnerAttestation =>
  signLedgerOwnerAttestation({
    schema: 1, assetId: 'recipefix-x-image-01', versionSha256: MEDIA_SHA, approvedSha256: [MEDIA_SHA, copySha256(COPY)],
    readiness: 'approved', clearedBy: 'owner', ownerReviewId: 'review-owner-1', attestedAt: '2026-12-09T10:00:00.000Z', ...over,
  }, KEY);

describe('H5 approval integration: the ledger is an additional required condition', () => {
  it('ALLOWS: owner-approved attestation for the current bytes and the current copy', () => {
    expect(() => requireLedgerOwnerApproval([attest()], snapshot(), KEY)).not.toThrow();
  });

  it('REFUSES: a reviewer pass with no owner approval (no attestation exists)', () => {
    expect(() => requireLedgerOwnerApproval([], snapshot(), KEY)).toThrow(/no owner-approved attestation/);
    expect(() => requireLedgerOwnerApproval(undefined, snapshot(), KEY)).toThrow(PublicationApprovalRequired);
  });

  it('REFUSES: an attestation that says a reviewer or an automaton cleared it, however it is signed', () => {
    // The signer itself refuses to produce one…
    expect(() => signLedgerOwnerAttestation({ schema: 1, assetId: 'a', versionSha256: MEDIA_SHA, approvedSha256: [MEDIA_SHA], readiness: 'approved', clearedBy: 'independent' as never, ownerReviewId: 'r', attestedAt: 't' }, KEY)).toThrow(/owner-cleared/);
    // …and a forged unsigned/foreign-signed one is not evidence.
    const forged = { ...attest(), clearedBy: 'independent' };
    expect(() => requireLedgerOwnerApproval([forged], snapshot(), KEY)).toThrow(/no owner-approved attestation/);
    const wrongKey = signLedgerOwnerAttestation({ ...attest(), signature: undefined } as never, 'another-fixture-key-that-is-long-enough-123456');
    expect(() => requireLedgerOwnerApproval([wrongKey], snapshot(), KEY)).toThrow(/no owner-approved attestation/);
  });

  it('REFUSES: owner approval for a DIFFERENT sha256 than the media being published', () => {
    const other = sha('some-other-render');
    expect(() => requireLedgerOwnerApproval([attest()], snapshot({ mediaSha: other }), KEY)).toThrow(/does not cover the exact bytes/);
  });

  it('REFUSES: the media is unchanged but the copy (and so its claims) changed', () => {
    expect(() => requireLedgerOwnerApproval([attest()], snapshot({ body: `${COPY} Now with a bigger claim.` }), KEY)).toThrow(/does not cover the exact bytes or copy/);
  });

  it('REFUSES: a tampered attestation (sha list edited after signing)', () => {
    const good = attest();
    const tampered = { ...good, approvedSha256: [...good.approvedSha256, sha('extra')] };
    expect(() => requireLedgerOwnerApproval([tampered], snapshot({ mediaSha: sha('extra') }), KEY)).toThrow(/no owner-approved attestation/);
  });

  it('REFUSES without the server key, like every other approval check', () => {
    expect(() => requireLedgerOwnerApproval([attest()], snapshot(), undefined)).toThrow(/key is missing/);
  });

  it('a text-only placement is covered by the copy hash alone', () => {
    const textOnly = snapshot();
    textOnly.media = [];
    textOnly.payload = { ...textOnly.payload, assets: [], item: { ...(textOnly.payload.item as object), format: 'text' } };
    expect(requiredLedgerHashes(textOnly)).toEqual([copySha256(COPY)]);
    expect(() => requireLedgerOwnerApproval([attest({ approvedSha256: [copySha256(COPY)] })], textOnly, KEY)).not.toThrow();
    expect(() => requireLedgerOwnerApproval([attest({ approvedSha256: [MEDIA_SHA] })], textOnly, KEY)).toThrow(/does not cover/);
  });

  it('a changed snapshot digest is independent evidence the old approval cannot carry over', () => {
    expect(publicationDigest(snapshot())).not.toBe(publicationDigest(snapshot({ mediaSha: sha('x') })));
  });
});

describe('H5 account mapping and brand isolation', () => {
  const ok = { brand: 'recipefix', persona: 'brand' as const, account: { id: 'acct-recipefix-x', productId: 'recipefix', persona: 'brand' as const }, approvedAccountId: 'acct-recipefix-x', approvedBrand: 'recipefix' };
  it('allows a RecipeFix placement on the RecipeFix account', () => {
    expect(() => assertPlacementIsolation(ok)).not.toThrow();
  });
  it('refuses a RecipeFix placement that resolved to another product\'s account', () => {
    expect(() => assertPlacementIsolation({ ...ok, account: { id: 'acct-kinolog-x', productId: 'kinolog', persona: 'brand' }, approvedAccountId: 'acct-kinolog-x' })).toThrow(PlacementIsolationViolation);
    expect(() => assertPlacementIsolation({ ...ok, account: { id: 'acct-kinolog-x', productId: 'kinolog', persona: 'brand' }, approvedAccountId: 'acct-kinolog-x' })).toThrow(/another product's account|owned by 'kinolog'/);
  });
  it('refuses an account other than the one the owner approved', () => {
    expect(() => assertPlacementIsolation({ ...ok, approvedAccountId: 'acct-other' })).toThrow(/approval is for account/);
  });
  it('refuses an approval issued for a different brand', () => {
    expect(() => assertPlacementIsolation({ ...ok, approvedBrand: 'kinolog' })).toThrow(/approval is for brand/);
  });
  it('refuses a brand placement on a founder account', () => {
    expect(() => assertPlacementIsolation({ ...ok, account: { id: 'acct-recipefix-x', productId: 'recipefix', persona: 'founder' } })).toThrow(/cannot use a founder account/);
  });
});
