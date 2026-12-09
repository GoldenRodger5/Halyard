import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Anything past the gate is production: these sentinels prove whether an entrypoint got there.
const reached = vi.hoisted(() => ({ openStudio: 0, renderVideo: 0, renderStills: 0 }));
vi.mock('./studio.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./studio.js')>()),
  openStudio: () => { reached.openStudio++; throw new Error('REACHED_PRODUCTION'); },
  renderVideo: async () => { reached.renderVideo++; throw new Error('REACHED_PRODUCTION'); },
  renderStills: async () => { reached.renderStills++; throw new Error('REACHED_PRODUCTION'); },
}));

import { buildHybridReviewManifest, HYBRID_PRODUCER, HYBRID_REVIEWER, hybridSubject, makeHybridNote, makeHybridOnion } from './formats/hybridProofs.js';

const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');
let root = '';

/** A miniature hybrid studio: the files the reviewer saw, plus Agent C's two review documents. */
function studio(opts: { proceed?: boolean } = {}) {
  root = mkdtempSync(path.join(os.tmpdir(), 'halyard-hybrid-gate-'));
  const put = (f: string, body: string | Buffer) => { mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); writeFileSync(path.join(root, f), body); };
  put('concepts/A-pip-comedy.md', 'A1 The Note'); put('concepts/B-food-mystery.md', 'B1 The Onion');
  const animatics: Record<string, string> = {};
  for (const [dir, name] of [['A1-the-note', 'A1'], ['B1-onion-second-key', 'B1']] as const) {
    put(`${dir}/SCRIPT_AND_SHOTS-v2.md`, `${name} script v2`);
    put(`${dir}/storyboard-v2/01.png`, `${name} board 01`);
    put(`${dir}/animatic/receipt-v2.json`, JSON.stringify({ shots: [{ still: 'storyboard-v2/01.png', sha256: sha(`${name} board 01`) }] }));
    const bytes = Buffer.from(`${name} animatic v2 bytes`);
    put(`${dir}/animatic/${name}-animatic-v2-UNAPPROVED-DRAFT.mp4`, bytes);
    animatics[name] = sha(bytes).slice(0, 8);
  }
  put('REVIEW_C_PREPRODUCTION.md', '# Review C\n### Proof A, Pip comedy: SELECT A1\n- Want, three attempts, a reversal.\n### Proof B, food mystery: SELECT B1\n- Named primary sources.\n## 2. next\n');
  const verdict = opts.proceed === false ? 'HOLD' : 'PROCEED to production';
  put('REVIEW_C_ROUGHCUT_R3.md', `# Review C round 3\nHashes: A1 \`${animatics.A1}…\`, B1 \`${animatics.B1}…\`.\n## A1 "The Note" v2: ${verdict}\n- **Verified fixed:** F9c9d06d7, every attempt fails on screen.\n## B1 "The Onion's Second Key" v2: ${verdict}\n- **Verified fixed:** Fa95d37f9, one plate in every state.\n## C1 other\n`);
}
beforeEach(() => { studio(); reached.openStudio = reached.renderVideo = reached.renderStills = 0; });
afterEach(() => rmSync(root, { recursive: true, force: true }));

const ENTRY = { a1: makeHybridNote, b1: makeHybridOnion } as const;
const run = (proof: 'a1' | 'b1', reviewManifest?: string, stillsOnly = false) => ENTRY[proof]({ outDir: path.join(root, `out-${proof}`), reviewManifest, stillsOnly, root });
const manifestFor = (proof: 'a1' | 'b1') => { const out = path.join(root, `manifest-${proof}.json`); buildHybridReviewManifest(proof, out, root, { concept: '2026-12-08T22:00:00Z', roughCut: '2026-12-08T23:00:00Z' }); return out; };

describe.each(['a1', 'b1'] as const)('hybrid proof %s: final production gate at the real entrypoint', (proof) => {
  it('a current independent review, transcribed from the reviewer\'s documents, reaches production', async () => {
    const file = manifestFor(proof);
    const m = JSON.parse(readFileSync(file, 'utf8'));
    expect(m.review.producer).toBe(HYBRID_PRODUCER);
    expect(m.review.reviews.map((r: { reviewer: string }) => r.reviewer)).toEqual([HYBRID_REVIEWER, HYBRID_REVIEWER, HYBRID_REVIEWER]);
    await expect(run(proof, file)).rejects.toThrow('REACHED_PRODUCTION');
    expect(reached.openStudio).toBe(1);
  });

  it('a missing review cannot reach production', async () => {
    await expect(run(proof, undefined)).rejects.toThrow(/requires --review-manifest/);
    expect(reached).toEqual({ openStudio: 0, renderVideo: 0, renderStills: 0 });
  });

  it('a stale review cannot reach production: the script or the animatic changed after review', async () => {
    const file = manifestFor(proof);
    const dir = proof === 'a1' ? 'A1-the-note' : 'B1-onion-second-key';
    writeFileSync(path.join(root, dir, 'SCRIPT_AND_SHOTS-v2.md'), 'an edited script');
    await expect(run(proof, file)).rejects.toThrow(/stale/);
    const fresh = manifestFor(proof);
    writeFileSync(path.join(root, dir, 'animatic', `${proof.toUpperCase()}-animatic-v2-UNAPPROVED-DRAFT.mp4`), 'a different cut');
    await expect(run(proof, fresh)).rejects.toThrow(/did not watch this rough cut/);
    expect(reached.openStudio).toBe(0);
  });

  it('a self-approved review cannot reach production', async () => {
    const file = manifestFor(proof);
    const m = JSON.parse(readFileSync(file, 'utf8'));
    for (const r of m.review.reviews) r.reviewer = HYBRID_PRODUCER.toUpperCase();
    writeFileSync(file, JSON.stringify(m));
    await expect(run(proof, file)).rejects.toThrow(/cannot be approved by its producer/);
    expect(reached.openStudio).toBe(0);
  });

  it('the manifest builder refuses when the reviewer did not say PROCEED', () => {
    rmSync(root, { recursive: true, force: true }); studio({ proceed: false });
    expect(() => manifestFor(proof)).toThrow(/does not say PROCEED/);
  });

  it('a draft without review is allowed only as an unapproved preview', async () => {
    await expect(run(proof, undefined, true)).rejects.toThrow('REACHED_PRODUCTION');
    expect(reached.openStudio).toBe(1);
    expect(hybridSubject(proof, root).roughCut).toMatch(/UNAPPROVED-DRAFT\.mp4$/);
  });
});
