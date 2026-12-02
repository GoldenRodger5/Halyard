import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { importCampaign } from './importCampaign.js';

const roots: string[] = [];
function fixture() {
  const root = mkdtempSync(path.join(os.tmpdir(), 'halyard-intake-')); roots.push(root);
  const source = path.join(root, 'source'); const out = path.join(root, 'imported');
  mkdirSync(path.join(source, 'media'), { recursive: true });
  mkdirSync(path.join(source, 'source-rights'));
  const bytes = Buffer.from('fixture bytes, not a qualified video');
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  writeFileSync(path.join(source, 'media/test.mp4'), bytes);
  const manifest = { campaign: 'fixture-campaign', placements: 1, files: 1, missing: [], hash_mismatch: [], items: [{ kind: 'media', package_path: 'media/test.mp4', sha256, bytes: bytes.length, stable_id: 'RF-05-fixture', source_path: '/original/unchanged.mp4' }] };
  writeFileSync(path.join(source, 'manifest.json'), JSON.stringify(manifest));
  writeFileSync(path.join(source, 'manifest-14d-updated.json'), JSON.stringify({ campaign: 'fixture-campaign', placements: [{ stable_id: 'RF-05-fixture', concept: 'RF-05', platform: 'tiktok', format: 'video', series: 'Fixture series', tier: 'conditional', status: 'final (claim-gated)', approval: 'PENDING OWNER', assets: [{ path: '/original/unchanged.mp4', sha256, bytes: bytes.length }], caption: 'Exact platform caption', claims: ['claim.pending'], rights: 'Fixture owned media', audio: 'Fixture audio', source_evidence: 'Recorded fixture', disclosure: { isYourBrand: true }, outstanding_decision: 'Product evidence required.' }] }));
  writeFileSync(path.join(source, 'source-rights/rights-and-sources.csv'), 'stable_id,rights\nRF-05-fixture,Fixture owned media\n');
  return { source, out, manifest };
}
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

describe('existing campaign intake', () => {
  it('verifies bytes and preserves claims, conditional state, rights and copy without creating approval or media', async () => {
    const { source, out } = fixture();
    const receipt = await importCampaign(source, { brand: 'recipefix', outDir: out });
    expect(receipt.filesVerified).toBe(1);
    expect(receipt.sourceTiers).toEqual({ conditional: 1 });
    expect([receipt.approved, receipt.scheduled, receipt.submitted, receipt.published]).toEqual([0, 0, 0, 0]);
    const record = JSON.parse(readFileSync(path.join(out, 'records/RF-05-fixture/record.json'), 'utf8'));
    expect(record.intake).toMatchObject({ sourceTier: 'conditional', approval: 'owner_approval_required', outstandingDecision: 'Product evidence required.' });
    expect(record.posts.tiktok.text).toBe('Exact platform caption');
    expect(record.claims).toEqual(['claim.pending']);
    expect(record.disclosures.rights).toBe('Fixture owned media');
    expect(record.qa.passed).toBe(false);
    expect(record.outputs.video).toBe(path.join(source, 'media/test.mp4'));
    expect(readdirSync(path.join(out, 'review/v'))).toEqual([]);
    const page = readFileSync(receipt.gallery, 'utf8');
    expect(page).toContain('Owner approval required');
    expect(page).toContain('conditional');
    expect(page).not.toContain('Ready to post');
    expect(readFileSync(path.join(out, 'source-rights.csv'))).toEqual(readFileSync(path.join(source, 'source-rights/rights-and-sources.csv')));
    await expect(importCampaign(source, { brand: 'recipefix', outDir: out })).rejects.toThrow(/already exists/);
  });

  it('rejects changed package bytes before writing an import', async () => {
    const { source, out } = fixture(); writeFileSync(path.join(source, 'media/test.mp4'), 'changed');
    await expect(importCampaign(source, { brand: 'recipefix', outDir: out })).rejects.toThrow(/integrity mismatch/);
    expect(existsSync(out)).toBe(false);
  });

  it('rejects path escape and duplicate placement identities', async () => {
    const { source, out, manifest } = fixture(); manifest.items[0]!.package_path = '../outside.mp4';
    writeFileSync(path.join(source, 'manifest.json'), JSON.stringify(manifest));
    await expect(importCampaign(source, { brand: 'recipefix', outDir: out })).rejects.toThrow(/escapes/);
    expect(existsSync(out)).toBe(false);
    const second = fixture();
    const placementsFile = path.join(second.source, 'manifest-14d-updated.json');
    const placements = JSON.parse(readFileSync(placementsFile, 'utf8')); placements.placements.push(placements.placements[0]);
    writeFileSync(placementsFile, JSON.stringify(placements));
    second.manifest.placements = 2; writeFileSync(path.join(second.source, 'manifest.json'), JSON.stringify(second.manifest));
    await expect(importCampaign(second.source, { brand: 'recipefix', outDir: second.out })).rejects.toThrow(/Duplicate placement/);
  });
});
