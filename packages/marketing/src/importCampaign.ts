/** Import existing, hash-verified campaign files without regenerating media. */
import { requireBrand } from './brandKit.js';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { buildReviewPage } from './reviewPage.js';
import type { PlatformKey, PlatformPost, StudioRecord } from './studio.js';

interface PackageFile {
  kind: string; package_path: string; sha256: string; bytes: number;
  stable_id?: string; source_path?: string;
}
interface Placement {
  stable_id: string; concept: string; platform: PlatformKey; format: string;
  series: string; tier: string; status: string; approval: string;
  assets: Array<{ path: string; sha256: string; bytes: number }>;
  caption: string; claims: string[]; rights: string; audio: string;
  source_evidence: string; disclosure: Record<string, unknown>;
  outstanding_decision?: string | null;
  [key: string]: unknown;
}
export interface CampaignIntake {
  sourceTier: string;
  sourceStatus: string;
  sourceApproval: string;
  approval: 'owner_approval_required';
  outstandingDecision: string | null;
  previewCover?: string;
  sourcePlacement: Placement;
}
export type ImportedStudioRecord = StudioRecord & { intake: CampaignIntake };

const digest = (data: Buffer | string) => createHash('sha256').update(data).digest('hex');
const writeJson = (file: string, value: unknown) => writeFileSync(file, JSON.stringify(value, null, 2));

function inside(root: string, file: string): string {
  const absolute = path.resolve(root, file);
  const relative = path.relative(root, absolute);
  if (!relative || relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) throw new Error(`Package path escapes source directory: ${file}`);
  const realRelative = path.relative(realpathSync(root), realpathSync(absolute));
  if (realRelative === '..' || realRelative.startsWith(`..${path.sep}`) || path.isAbsolute(realRelative)) throw new Error(`Package symlink escapes source directory: ${file}`);
  return absolute;
}

export async function importCampaign(sourceDir: string, opts: { brand: string; outDir: string }) {
  const root = path.resolve(sourceDir);
  const out = path.resolve(opts.outDir);
  const brand = requireBrand(opts.brand, 'import-campaign');
  if (existsSync(out)) throw new Error('Intake output already exists; preserve it and choose a new output directory.');
  const manifestBytes = readFileSync(path.join(root, 'manifest.json'));
  const placementsBytes = readFileSync(path.join(root, 'manifest-14d-updated.json'));
  const rightsBytes = readFileSync(path.join(root, 'source-rights/rights-and-sources.csv'));
  const manifest = JSON.parse(manifestBytes.toString()) as { campaign: string; files: number; placements: number; items: PackageFile[]; missing: unknown[]; hash_mismatch: unknown[] };
  const source = JSON.parse(placementsBytes.toString()) as { campaign: string; placements: Placement[] };
  if (source.campaign !== manifest.campaign || manifest.files !== manifest.items.length || manifest.placements !== source.placements.length || manifest.missing.length || manifest.hash_mismatch.length) throw new Error('Campaign manifest counts, identity or prior integrity state disagree.');
  if (new Set(source.placements.map((p) => p.stable_id)).size !== source.placements.length) throw new Error('Duplicate placement identity.');
  if (new Set(manifest.items.map((f) => f.package_path)).size !== manifest.items.length) throw new Error('Duplicate package file path.');

  // One stream at a time; this is file intake, never a render or provider call.
  const files: Array<PackageFile & { absolute: string }> = [];
  for (const item of manifest.items) {
    const absolute = inside(root, item.package_path);
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(absolute)) hash.update(chunk);
    if (hash.digest('hex') !== item.sha256 || statSync(absolute).size !== item.bytes) throw new Error(`Campaign file integrity mismatch: ${item.package_path}`);
    files.push({ ...item, absolute });
  }
  const records: ImportedStudioRecord[] = source.placements.map((placement): ImportedStudioRecord => {
    if (!/^[A-Za-z0-9_-]+$/.test(placement.stable_id)) throw new Error('Invalid placement identity.');
    if (!['tiktok', 'instagram', 'x', 'threads', 'youtube', 'facebook', 'pinterest'].includes(placement.platform)) throw new Error(`Unknown platform: ${placement.platform}`);
    if (!['video', 'reel', 'carousel', 'image', 'text'].includes(placement.format)) throw new Error(`Unknown format: ${placement.format}`);
    if (!placement.rights?.trim() || !placement.source_evidence?.trim()) throw new Error(`${placement.stable_id}: missing rights or source evidence.`);
    const media = placement.assets.map((asset) => {
      const candidates = files.filter((file) => file.kind === 'media' && file.stable_id === placement.stable_id && file.sha256 === asset.sha256 && file.bytes === asset.bytes);
      if (candidates.length !== 1) throw new Error(`${placement.stable_id}: media is absent or ambiguous in verified package.`);
      return candidates[0]!;
    });
    const kind: PlatformPost['kind'] = placement.format === 'reel' ? 'video' : placement.format as PlatformPost['kind'];
    if ((kind === 'text' && media.length) || (kind !== 'text' && !media.length)) throw new Error(`${placement.stable_id}: format and media disagree.`);
    const cover = files.find((file) => file.kind === 'cover' && file.stable_id === placement.stable_id);
    const key = placement.platform === 'instagram' && kind === 'video' ? 'instagram_reel' : placement.platform;
    return {
      schema: 1, id: placement.stable_id, brand, format: placement.format,
      summary: `${placement.concept} · ${placement.series} · ${placement.platform}`,
      made_at: new Date().toISOString(),
      outputs: kind === 'video' ? { video: media[0]!.absolute } : kind === 'text' ? {} : { slides: media.map((file) => file.absolute) },
      posts: { [key]: { platform: placement.platform, kind, text: placement.caption, media: media.map((file) => file.absolute), title: placement.series } },
      sources: [{ name: 'Original campaign source evidence', url: path.join(out, 'source-placements.json'), quote: placement.source_evidence }, { name: 'Original rights register', url: path.join(out, 'source-rights.csv'), quote: placement.rights }],
      claims: placement.claims,
      assets: media.map((file) => ({ id: file.absolute, provenance: file.source_path ?? file.package_path, licence: placement.rights, sha256: file.sha256 })),
      qa: { passed: false, checks: [{ id: 'intake.sha256', passed: true, detail: 'Actual package bytes match the source manifest.', problems: [] }, { id: 'technical-qa.pending', passed: false, detail: 'Intake is not fresh technical, factual, creative or playback qualification.', problems: ['Actual qualification outstanding.'] }] },
      cost_usd: 0,
      disclosures: { ...placement.disclosure, audio: placement.audio, rights: placement.rights, source: placement.source_evidence, cost: 'Intake only; original production costs are not asserted.' },
      intake: { sourceTier: placement.tier, sourceStatus: placement.status, sourceApproval: placement.approval, approval: 'owner_approval_required', outstandingDecision: placement.outstanding_decision ?? null, previewCover: cover?.absolute, sourcePlacement: placement },
    };
  });
  mkdirSync(out, { recursive: true });
  writeFileSync(path.join(out, 'source-manifest.json'), manifestBytes);
  writeFileSync(path.join(out, 'source-placements.json'), placementsBytes);
  writeFileSync(path.join(out, 'source-rights.csv'), rightsBytes);
  const runDirs = records.map((record) => {
    const dir = path.join(out, 'records', record.id); mkdirSync(dir, { recursive: true });
    writeJson(path.join(dir, 'record.json'), record); return dir;
  });
  const gallery = buildReviewPage(runDirs, { title: `${brand} campaign · owner review`, outDir: path.join(out, 'review'), reuseMedia: true });
  const receipt = {
    campaign: manifest.campaign, brand, sourceDir: root, gallery,
    filesVerified: files.length, placements: records.length,
    sourceManifestSha256: digest(manifestBytes), sourcePlacementsSha256: digest(placementsBytes), sourceRightsSha256: digest(rightsBytes),
    approved: 0, scheduled: 0, submitted: 0, published: 0,
    sourceTiers: records.reduce<Record<string, number>>((counts, record) => { const tier = record.intake.sourceTier; counts[tier] = (counts[tier] ?? 0) + 1; return counts; }, {}),
    files: files.map(({ absolute: _absolute, ...file }) => file),
  };
  writeJson(path.join(out, 'import-receipt.json'), receipt);
  return receipt;
}

/** Product-owned evidence enters the same record/gallery lane with its scope intact. */
export async function importCaptureSet(manifestFile: string, opts: { brand: string; outDir: string }) {
  const absoluteManifest = path.resolve(manifestFile);
  const root = path.dirname(absoluteManifest);
  const out = path.resolve(opts.outDir);
  const brand = requireBrand(opts.brand, 'import-captures');
  if (existsSync(out)) throw new Error('Capture intake requires a brand and a new output directory.');
  const bytes = readFileSync(absoluteManifest);
  const source = JSON.parse(bytes.toString()) as {
    kind: string; native: boolean; fixture: string; recipe: string; entitlement: string; sourceHead: string;
    captures: Array<{ id: number; file: string; sha256: string; url?: string; checks?: unknown }>;
    limitations: string[];
  };
  if (typeof source.native !== 'boolean' || !source.kind || !source.fixture || !source.sourceHead || !source.captures?.length || !Array.isArray(source.limitations)) throw new Error('Capture identity or limitations are incomplete.');
  if (new Set(source.captures.map((capture) => capture.id)).size !== source.captures.length) throw new Error('Duplicate capture identity.');
  const images = [];
  const verifiedBytes = new Map<number, Buffer>();
  for (const capture of source.captures) {
    const absolute = inside(root, capture.file);
    const image = readFileSync(absolute);
    if (digest(image) !== capture.sha256) throw new Error(`Capture integrity mismatch: ${capture.file}`);
    verifiedBytes.set(capture.id, image);
    images.push({ ...capture, absolute, bytes: image.length });
  }
  const provenance = `${source.kind}; ${source.fixture}; ${source.entitlement}. ${source.limitations.join(' ')} Provisional source identity: HEAD is a baseline only, not clean-source release proof.`;
  const assetDir = path.join(out, 'assets'); mkdirSync(assetDir, { recursive: true });
  const frozenImages = images.map((image) => {
    const frozen = path.join(assetDir, `${image.id}-${image.sha256}${path.extname(image.file)}`);
    writeFileSync(frozen, verifiedBytes.get(image.id)!); return { ...image, frozen };
  });
  const record: StudioRecord = {
    schema: 1, id: `${brand}-product-evidence`, brand, format: 'product-evidence', summary: `${source.recipe} · ${source.native ? 'native' : 'web fixture'} evidence`, made_at: new Date().toISOString(),
    outputs: { slides: frozenImages.map((image) => image.frozen) }, posts: {},
    sources: [{ name: 'Product-owned capture manifest and claim limitations', url: path.join(out, 'source-captures.json'), quote: provenance }],
    claims: [], assets: frozenImages.map((image) => ({ id: image.frozen, provenance: `${provenance}; source ${image.absolute}; HEAD ${source.sourceHead}; capture ${image.id}, ${image.url ?? ''}`, licence: 'first-party product-interface fixture capture; embedded-image limitations remain authoritative', sha256: image.sha256 })),
    qa: { passed: false, checks: [{ id: 'intake.sha256', passed: true, detail: 'Actual source-image bytes match the product manifest.', problems: [] }, { id: 'qualification.pending', passed: false, detail: 'Capture intake does not qualify production, native Dynamic Type, billing or a creative asset.', problems: source.limitations }] },
    cost_usd: 0, disclosures: { sourceManifest: source, evidenceScope: provenance, approval: 'owner_approval_required', sourceIdentity: 'HEAD identity alone does not establish a clean source tree; preserve product-owned dirty-tree caveats.' },
  };
  const recordDir = path.join(out, 'record'); mkdirSync(recordDir, { recursive: true });
  writeFileSync(path.join(out, 'source-captures.json'), bytes);
  writeJson(path.join(recordDir, 'record.json'), record);
  const gallery = buildReviewPage([recordDir], { title: `${brand} · product evidence`, outDir: path.join(out, 'review'), reuseMedia: true });
  const receipt = { sourceManifest: absoluteManifest, sourceManifestSha256: digest(bytes), native: source.native, kind: source.kind, fixture: source.fixture, sourceHead: source.sourceHead, images: frozenImages, gallery, approved: 0 };
  writeJson(path.join(out, 'import-receipt.json'), receipt);
  return receipt;
}
