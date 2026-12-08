import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { requireLedgerOwnerApproval, copySha256, type PublicationSnapshot } from '@halyard/core/publicationApproval';
import { addReview, recordCheckRun, resolveFinding, type ReviewInput } from './ops.js';
import { buildOwnerAttestation, AttestationRefused } from './ownerAttestation.js';
import { loadView } from './store.js';
import { tmpDir } from './tmpDirs.js';

const KEY = 'fixture-only-publication-approval-key-at-least-32-bytes';
const V = (n: string) => ({ file: `${n}.mp4`, sha256: n.padEnd(64, '0') });
const GOOD = { hook: 2, story: 2, craft: 2, truth: 2, brand: 2 };
const tmpLedger = () => path.join(tmpDir('attest-'), 'ledger.jsonl');
const CHECKS = [{ check: 'finalHold', passed: true }];
const review = (kind: string, id: string, findings: ReviewInput['findings'] = []): ReviewInput => ({ assetId: 'a', reviewId: id, reviewerKind: kind, scores: GOOD, findings });
const input = (n = 'a') => ({ versionSha256: V(n).sha256, approvedSha256: [V(n).sha256, copySha256('the copy')] });

describe('H5: a ledger attestation exists only for an OWNER-cleared approved asset', () => {
  it('a reviewer-only pass is refused: approved readiness, but the clearing review is not the owner\'s', () => {
    const l = tmpLedger();
    addReview(l, review('independent', 'r1'), { version: V('a') });
    recordCheckRun(l, 'a', V('a'), CHECKS);
    expect(() => buildOwnerAttestation(loadView(l), 'a', input(), KEY)).toThrow(/not the owner's/);
  });

  it('an owner review on the current bytes yields an attestation the publish path accepts', () => {
    const l = tmpLedger();
    addReview(l, review('owner', 'owner-1'), { version: V('a') });
    recordCheckRun(l, 'a', V('a'), CHECKS);
    const att = buildOwnerAttestation(loadView(l), 'a', input(), KEY);
    expect(att.clearedBy).toBe('owner');
    const snapshot = {
      schema: 1, contentItemId: 'c', brand: 'recipefix', platform: 'x', scheduledAt: '2026-12-10T15:00:00.000Z',
      identity: {}, media: [{ id: 'm', sha256: V('a').sha256, bytes: 5 }],
      payload: { item: { body: 'the copy' } },
    } as unknown as PublicationSnapshot;
    expect(() => requireLedgerOwnerApproval([att], snapshot, KEY)).not.toThrow();
  });

  it('owner approval for DIFFERENT bytes is refused: the asked-for version is not the ledger\'s current one', () => {
    const l = tmpLedger();
    addReview(l, review('owner', 'owner-1'), { version: V('a') });
    recordCheckRun(l, 'a', V('a'), CHECKS);
    expect(() => buildOwnerAttestation(loadView(l), 'a', input('b'), KEY)).toThrow(AttestationRefused);
  });

  it('a new version supersedes the old owner approval until the owner reviews it again', () => {
    const l = tmpLedger();
    addReview(l, review('owner', 'owner-1'), { version: V('a') });
    recordCheckRun(l, 'a', V('a'), CHECKS);
    recordCheckRun(l, 'a', V('b'), CHECKS); // re-rendered; the owner has not seen it
    expect(() => buildOwnerAttestation(loadView(l), 'a', input('b'), KEY)).toThrow(/not ready|approved|older version|not the owner/i);
  });

  it('an automated check passed only by WAIVER never produces an attestation, even with an owner review', () => {
    const l = tmpLedger();
    addReview(l, review('owner', 'owner-1'), { version: V('a') });
    addReview(l, { assetId: 'a', reviewId: 'auto-1', reviewerKind: 'automated', findings: [{ dimension: 'craft', category: 'ending_clipped', severity: 'major', detail: '[finalHold] ends at 0.1s', requestedFix: 'hold' }] }, { version: V('a') });
    const f = loadView(l).findings.find((x) => x.reviewerKind === 'automated')!;
    resolveFinding(l, f.id, 'waived', 'good enough');
    recordCheckRun(l, 'a', V('a'), CHECKS);
    expect(() => buildOwnerAttestation(loadView(l), 'a', input(), KEY)).toThrow(/waiver/);
  });

  it('an open owner gate (audio nobody has heard) blocks readiness, so no attestation', () => {
    const l = tmpLedger();
    addReview(l, review('owner', 'owner-1', [{ dimension: 'craft', category: 'audio_unverified', severity: 'major', detail: 'audio not heard', requestedFix: 'listen' }]), { version: V('a') });
    recordCheckRun(l, 'a', V('a'), CHECKS);
    expect(() => buildOwnerAttestation(loadView(l), 'a', input(), KEY)).toThrow(/readiness is ready_for_owner/);
  });
});
