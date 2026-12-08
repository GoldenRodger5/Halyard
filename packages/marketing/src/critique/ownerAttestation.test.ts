import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { requireLedgerOwnerApproval, copySha256, type PublicationSnapshot } from '@halyard/core/publicationApproval';
import { runCritiqueCli } from './cli.js';
import { addReview, recordCheckRun, resolveFinding, type ReviewInput } from './ops.js';
import { buildOwnerAttestation, AttestationRefused } from './ownerAttestation.js';
import { folderVersion } from './folder.js';
import { loadView } from './store.js';
import { tmpDir } from './tmpDirs.js';

const KEY = 'fixture-only-publication-approval-key-at-least-32-bytes';
const GOOD = { hook: 2, story: 2, craft: 2, truth: 2, brand: 2 };
const CHECKS = [{ check: 'finalHold', passed: true }];
const sha = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex');
const JPEG = (tag: string) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from(tag)]);

/** A slide-set folder shaped like /Volumes/T9/Halyard-media/<asset>/, built fresh for every test. */
function assetFolder(opts: { slides?: Record<string, string>; jpegs?: Record<string, string | Buffer>; derivation?: (h: { slideSha: Record<string, string>; jpegSha: Record<string, string> }) => unknown } = {}) {
  const slides = opts.slides ?? { 'slide-01.png': 'png-bytes-one', 'slide-02.png': 'png-bytes-two' };
  const folder = path.join(tmpDir('attest-folder-'), 'recipefix-carousel-fixture');
  mkdirSync(path.join(folder, 'ig-jpeg'), { recursive: true });
  for (const [name, bytes] of Object.entries(slides)) writeFileSync(path.join(folder, name), bytes);
  const jpegs = opts.jpegs ?? {};
  for (const [name, bytes] of Object.entries(jpegs)) writeFileSync(path.join(folder, 'ig-jpeg', name), bytes);
  const slideSha = Object.fromEntries(Object.entries(slides).map(([n, b]) => [n, sha(b)]));
  const jpegSha = Object.fromEntries(Object.entries(jpegs).map(([n, b]) => [n, sha(b)]));
  if (opts.derivation) writeFileSync(path.join(folder, 'ig-jpeg', 'derivation.json'), JSON.stringify(opts.derivation({ slideSha, jpegSha })));
  const id = path.basename(folder);
  return { folder, id, slideSha, jpegSha, version: folderVersion(folder, 'images') };
}
/** A manifest entry shaped like the real derivation.json (source, sourceSha256, jpeg, jpegSha256). */
const entry = (source: string, sourceSha256: string, jpeg: string, jpegSha256: string) => ({ post: 'instagram_carousel', source, sourceSha256, jpeg: `ig-jpeg/${jpeg}`, jpegSha256, format: 'JPEG' });
const manifest = (asset: string, files: unknown[]) => ({ schema: 1, asset, files });

const tmpLedger = () => path.join(tmpDir('attest-'), 'ledger.jsonl');
const review = (assetId: string, kind: string, id: string, findings: ReviewInput['findings'] = []): ReviewInput => ({ assetId, reviewId: id, reviewerKind: kind, scores: GOOD, findings });
/** Owner-reviewed ledger for one folder. */
function ownerReviewed(f: ReturnType<typeof assetFolder>, kind = 'owner') {
  const l = tmpLedger();
  addReview(l, review(f.id, kind, 'r1'), { version: f.version });
  recordCheckRun(l, f.id, f.version, CHECKS);
  return l;
}
const snapshotWith = (mediaSha: string[], body: string) => ({
  schema: 1, contentItemId: 'c', brand: 'recipefix', platform: 'instagram', scheduledAt: '2026-12-10T15:00:00.000Z',
  identity: {}, media: mediaSha.map((h, i) => ({ id: `m${i}`, sha256: h, bytes: 5 })), payload: { item: { body } },
}) as unknown as PublicationSnapshot;

describe('H5: a ledger attestation exists only for an OWNER-cleared approved asset', () => {
  it('a reviewer-only pass is refused: approved readiness, but the clearing review is not the owner\'s', () => {
    const f = assetFolder();
    const l = ownerReviewed(f, 'independent');
    expect(() => buildOwnerAttestation(loadView(l), f.id, { folder: f.folder, copy: 'the copy' }, KEY)).toThrow(/not the owner's/);
  });

  it('an owner review on the current bytes yields an attestation the publish path accepts', () => {
    const f = assetFolder();
    const l = ownerReviewed(f);
    const att = buildOwnerAttestation(loadView(l), f.id, { folder: f.folder, copy: 'the copy' }, KEY);
    expect(att.clearedBy).toBe('owner');
    const snapshot = snapshotWith([sha('png-bytes-one'), sha('png-bytes-two')], 'the copy');
    expect(() => requireLedgerOwnerApproval([att], snapshot, KEY)).not.toThrow();
  });

  it('a new version supersedes the old owner approval until the owner reviews it again', () => {
    const f = assetFolder();
    const l = ownerReviewed(f);
    const rerendered = assetFolder({ slides: { 'slide-01.png': 'png-bytes-one', 'slide-02.png': 'png-bytes-CHANGED' } });
    // The same ledger asset, re-rendered: the ledger sees the new version but the owner has not reviewed it.
    recordCheckRun(l, f.id, rerendered.version, CHECKS);
    expect(() => buildOwnerAttestation(loadView(l), f.id, { folder: rerendered.folder, copy: 'c' }, KEY)).toThrow(/older version|not the owner|approved|ledger's current version/i);
  });

  it('files edited on disk after the owner review are refused: the ledger version is not the folder\'s bytes', () => {
    const f = assetFolder();
    const l = ownerReviewed(f);
    writeFileSync(path.join(f.folder, 'slide-02.png'), 'png-bytes-two-but-edited');
    expect(() => buildOwnerAttestation(loadView(l), f.id, { folder: f.folder, copy: 'c' }, KEY)).toThrow(/bytes changed or were never reviewed/);
  });

  it('an automated check passed only by WAIVER never produces an attestation, even with an owner review', () => {
    const f = assetFolder();
    const l = ownerReviewed(f);
    addReview(l, { assetId: f.id, reviewId: 'auto-1', reviewerKind: 'automated', findings: [{ dimension: 'craft', category: 'ending_clipped', severity: 'major', detail: '[finalHold] ends at 0.1s', requestedFix: 'hold' }] }, { version: f.version });
    const found = loadView(l).findings.find((x) => x.reviewerKind === 'automated')!;
    resolveFinding(l, found.id, 'waived', 'good enough');
    recordCheckRun(l, f.id, f.version, CHECKS);
    expect(() => buildOwnerAttestation(loadView(l), f.id, { folder: f.folder, copy: 'c' }, KEY)).toThrow(/waiver/);
  });

  it('an open owner gate (audio nobody has heard) blocks readiness, so no attestation', () => {
    const f = assetFolder();
    const l = tmpLedger();
    addReview(l, review(f.id, 'owner', 'owner-1', [{ dimension: 'craft', category: 'audio_unverified', severity: 'major', detail: 'audio not heard', requestedFix: 'listen' }]), { version: f.version });
    recordCheckRun(l, f.id, f.version, CHECKS);
    expect(() => buildOwnerAttestation(loadView(l), f.id, { folder: f.folder, copy: 'c' }, KEY)).toThrow(/readiness is ready_for_owner/);
  });
});

describe('D1: the approved hashes are computed from the folder, never supplied', () => {
  const HEX = (h: string) => expect(h).toMatch(/^[a-f0-9]{64}$/);

  it('covers exactly the reviewed slides, the proven JPEG derivatives and the copy, with literal expected hashes', () => {
    const f = assetFolder({
      jpegs: { 'slide-01.jpg': JPEG('one'), 'slide-02.jpg': JPEG('two') },
      derivation: ({ slideSha, jpegSha }) => manifest('recipefix-carousel-fixture', [
        entry('slide-01.png', slideSha['slide-01.png']!, 'slide-01.jpg', jpegSha['slide-01.jpg']!),
        entry('slide-02.png', slideSha['slide-02.png']!, 'slide-02.jpg', jpegSha['slide-02.jpg']!),
      ]),
    });
    const att = buildOwnerAttestation(loadView(ownerReviewed(f)), f.id, { folder: f.folder, copy: 'the copy' }, KEY);
    const expected = [sha('png-bytes-one'), sha('png-bytes-two'), sha(JPEG('one')), sha(JPEG('two')), copySha256('the copy')];
    expect([...att.approvedSha256].sort()).toEqual([...expected].sort());
    expect(att.approvedSha256).toHaveLength(5);
    att.approvedSha256.forEach(HEX);
    // The publish gate accepts a placement made of the JPEGs and that copy.
    expect(() => requireLedgerOwnerApproval([att], snapshotWith([sha(JPEG('one')), sha(JPEG('two'))], 'the copy'), KEY)).not.toThrow();
  });

  it('does not vouch for a file the owner never reviewed: an extra slide outside the current set is not covered', () => {
    const f = assetFolder({ slides: { 'slide-01.png': 'png-bytes-one', 'slide-02.png': 'png-bytes-two' } });
    writeFileSync(path.join(f.folder, 'record.json'), JSON.stringify({ final: { slides: ['slide-01.png'] } }));
    writeFileSync(path.join(f.folder, 'slide-99.png'), 'unrelated-bytes');
    const reviewed = { ...f, version: folderVersion(f.folder, 'images') };
    const att = buildOwnerAttestation(loadView(ownerReviewed(reviewed)), f.id, { folder: f.folder }, KEY);
    expect(att.approvedSha256).toEqual([sha('png-bytes-one')]);
    expect(() => requireLedgerOwnerApproval([att], snapshotWith([sha('unrelated-bytes')], 'x'), KEY)).toThrow(/does not cover/);
  });

  it('refuses a derivative whose source is not a file of the reviewed version', () => {
    const f = assetFolder({
      jpegs: { 'x.jpg': JPEG('x') },
      derivation: ({ jpegSha }) => manifest('recipefix-carousel-fixture', [entry('slide-77.png', sha('some-other-picture'), 'x.jpg', jpegSha['x.jpg']!)]),
    });
    expect(() => buildOwnerAttestation(loadView(ownerReviewed(f)), f.id, { folder: f.folder }, KEY)).toThrow(/never reviewed/);
  });

  it('refuses a derivative whose jpeg bytes changed after the manifest was written', () => {
    const f = assetFolder({
      jpegs: { 'slide-01.jpg': JPEG('one') },
      derivation: ({ slideSha, jpegSha }) => manifest('recipefix-carousel-fixture', [entry('slide-01.png', slideSha['slide-01.png']!, 'slide-01.jpg', jpegSha['slide-01.jpg']!)]),
    });
    writeFileSync(path.join(f.folder, 'ig-jpeg', 'slide-01.jpg'), JPEG('one-edited'));
    expect(() => buildOwnerAttestation(loadView(ownerReviewed(f)), f.id, { folder: f.folder }, KEY)).toThrow(/does not hash to the manifest/);
  });

  it('refuses a derivative path that leaves ig-jpeg/ and a file that is not a JPEG', () => {
    const outside = assetFolder({
      jpegs: { 'slide-01.jpg': JPEG('one') },
      derivation: ({ slideSha, jpegSha }) => ({ schema: 1, files: [{ ...entry('slide-01.png', slideSha['slide-01.png']!, 'slide-01.jpg', jpegSha['slide-01.jpg']!), jpeg: '../slide-01.png' }] }),
    });
    expect(() => buildOwnerAttestation(loadView(ownerReviewed(outside)), outside.id, { folder: outside.folder }, KEY)).toThrow(/not a JPEG file directly inside ig-jpeg/);
    const png = assetFolder({
      jpegs: { 'fake.jpg': 'this is not a jpeg' },
      derivation: ({ slideSha, jpegSha }) => manifest('recipefix-carousel-fixture', [entry('slide-01.png', slideSha['slide-01.png']!, 'fake.jpg', jpegSha['fake.jpg']!)]),
    });
    expect(() => buildOwnerAttestation(loadView(ownerReviewed(png)), png.id, { folder: png.folder }, KEY)).toThrow(/bad signature/);
  });

  it('refuses a manifest that belongs to another asset', () => {
    const f = assetFolder({ jpegs: { 'a.jpg': JPEG('a') }, derivation: ({ slideSha, jpegSha }) => manifest('some-other-asset', [entry('slide-01.png', slideSha['slide-01.png']!, 'a.jpg', jpegSha['a.jpg']!)]) });
    expect(() => buildOwnerAttestation(loadView(ownerReviewed(f)), f.id, { folder: f.folder }, KEY)).toThrow(/belongs to some-other-asset/);
  });

  it('rejects caller-supplied extra hashes in the library and `--sha` on the CLI', () => {
    const f = assetFolder();
    const l = ownerReviewed(f);
    const smuggled = { folder: f.folder, approvedSha256: [sha('unrelated-bytes')] } as unknown as Parameters<typeof buildOwnerAttestation>[2];
    expect(() => buildOwnerAttestation(loadView(l), f.id, smuggled, KEY)).toThrow(/extra approved hashes cannot be supplied/);
    expect(() => runCritiqueCli(['attest', '--asset', f.folder, '--ledger', l, '--sha', sha('unrelated-bytes')], () => undefined)).toThrow(/--sha is refused/);
  });

  it('the CLI computes the hashes itself from the folder and the copy file', () => {
    const f = assetFolder();
    const l = ownerReviewed(f);
    const copyFile = path.join(path.dirname(f.folder), 'post.txt');
    writeFileSync(copyFile, 'the copy');
    process.env.HALYARD_PUBLICATION_APPROVAL_KEY = KEY;
    const printed: string[] = [];
    try { runCritiqueCli(['attest', '--asset', f.folder, '--ledger', l, '--copy-file', copyFile], (line) => printed.push(line)); } finally { delete process.env.HALYARD_PUBLICATION_APPROVAL_KEY; }
    const att = JSON.parse(printed.join('\n')) as { approvedSha256: string[] };
    expect([...att.approvedSha256].sort()).toEqual([sha('png-bytes-one'), sha('png-bytes-two'), copySha256('the copy')].sort());
  });
});
