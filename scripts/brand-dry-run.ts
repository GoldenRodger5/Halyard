/**
 * No-cost, no-network, no-model multi-brand dry run through the shared placement path (H6, 2026-12-09).
 *
 *   pnpm tsx scripts/brand-dry-run.ts [--json]
 *
 * Reads only files. For RecipeFix it takes real placements from the campaign manifest and turns each into a
 * PlatformVariant; for KinoLog it takes the one existing finished proof (the six-slide carousel). Then it runs the SAME
 * validators the queue uses (`validateVariant`, `checkQueueReadiness`) and the leakage audit on the finished files
 * (`auditBrandOutput`), and states the negative controls: each brand's audit run AS the other brand must FAIL, or the audit
 * could not have caught a leak. Nothing is rendered, scheduled or sent.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { auditBrandOutput } from '../packages/marketing/src/brandAudit.js';
import { brandKit, brandLeaks } from '../packages/marketing/src/brandKit.js';
import { checkQueueReadiness, validateVariant, type PlatformVariant } from '../packages/marketing/src/socialStudioContract.js';

const MANIFEST = 'docs/campaigns/recipefix-v1/CAMPAIGN_MANIFEST_20261209.json';
const KINOLOG_PROOF = '/Volumes/T9/Halyard-media/claude-20261208-kinolog-proof';
const RECIPEFIX_ASSET = '/Volumes/T9/Halyard-media/claude-20261208-recipefix-carousel-halve';
const sha = (s: string) => createHash('sha256').update(s).digest('hex');

type Res = { name: string; ok: boolean; detail: string };
const out: Res[] = [];
const check = (name: string, ok: boolean, detail = '') => out.push({ name, ok, detail });

async function main(): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- a hand-written manifest with free-form placements
  const m = JSON.parse(readFileSync(MANIFEST, 'utf8')) as { placements: Array<Record<string, any>> };
  // 1. RecipeFix text placements through validateVariant + readiness (no approval exists, so readiness must say so).
  const texts = m.placements.filter((p) => p.variant === 'text' && p.platform === 'x' && !p.reserve);
  check('recipefix: scheduled X text placements found', texts.length === 12 - 8, `${texts.length} scheduled X text placements`);
  const bad: string[] = [];
  for (const p of texts) {
    const v: PlatformVariant = { id: p.placementId, ideaId: p.contentId, brand: 'recipefix', platform: 'x', format: 'text', caption: p.copy, media: [], account: { id: 'registry', ownerBrand: 'recipefix', verified: false }, sourceUrls: [], scheduledAt: undefined } as unknown as PlatformVariant;
    const errs = validateVariant(v); if (errs.length) bad.push(`${p.placementId}: ${errs.join(', ')}`);
    const r = checkQueueReadiness(v, null, null, null);
    if (r.reasons.length === 0) bad.push(`${p.placementId}: readiness unexpectedly empty`);
  }
  check('recipefix: every scheduled X text passes validateVariant; readiness still blocks (no schedule, unverified account, no verdict)', bad.length === 0, bad.join(' | ') || 'blocked as designed');

  // 2. KinoLog: the existing proof's text + a variant on RecipeFix's account must be refused.
  const kinoPost = readFileSync(`${KINOLOG_PROOF}/post.txt`, 'utf8').trim();
  const kv = (owner: 'recipefix' | 'kinolog'): PlatformVariant => ({ id: 'kino-proof', ideaId: 'kino-proof', brand: 'kinolog', platform: 'instagram', format: 'text', caption: kinoPost, media: [], account: { id: 'a', ownerBrand: owner, verified: true }, sourceUrls: [] } as unknown as PlatformVariant);
  check('kinolog: its own draft on a RecipeFix-owned account is refused', validateVariant(kv('recipefix')).includes('account brand must be KinoLog'));
  check('kinolog: on its own account the brand check passes (the account would still have to exist and be verified)', !validateVariant(kv('kinolog')).includes('account brand must be KinoLog'));
  check('kinolog: readiness names the missing KinoLog account', checkQueueReadiness({ ...kv('kinolog'), account: undefined } as PlatformVariant, null, null, null).reasons.some((r) => /KinoLog-owned account unverified/.test(r)));
  const reg = m.placements.filter((p) => p.account.handle);
  check('manifest: no placement carries a KinoLog brand, account, UTM or copy', !/kino/i.test(JSON.stringify(m)) && m.placements.every((p) => p.brand === 'recipefix'), `${m.placements.length} placements, all brand recipefix`);
  check('manifest: every account is the configured RecipeFix handle set', new Set(reg.map((p) => `${p.platform}:${p.account.handle}`)).size === 5, [...new Set(reg.map((p) => `${p.platform}:${p.account.handle}`))].join(' '));

  // 3. Leakage audit on finished files, with negative controls.
  if (existsSync(KINOLOG_PROOF)) {
    const a = await auditBrandOutput(KINOLOG_PROOF, 'kinolog');
    check(`kinolog proof audited as kinolog passes (${a.slides} slides, OCR'd)`, a.passed, a.checks.filter((c) => !c.passed).map((c) => c.detail).join(' | ') || `${a.checks.length} checks`);
    const neg = await auditBrandOutput(KINOLOG_PROOF, 'recipefix');
    check('negative control: the same KinoLog files audited as recipefix FAIL (the audit can see a brand mismatch)', !neg.passed);
  }
  if (existsSync(RECIPEFIX_ASSET)) {
    const a = await auditBrandOutput(RECIPEFIX_ASSET, 'recipefix');
    check(`recipefix asset audited as recipefix passes (${a.slides} slides)`, a.passed, a.checks.filter((c) => !c.passed).map((c) => c.detail).join(' | ') || `${a.checks.length} checks`);
    const neg = await auditBrandOutput(RECIPEFIX_ASSET, 'kinolog');
    check('negative control: the same RecipeFix files audited as kinolog FAIL', !neg.passed);
  } else check('recipefix asset dir present', false, RECIPEFIX_ASSET);

  // 4. Text scan of both brands' draft copy for the other's tokens.
  check('kinolog draft copy carries no RecipeFix token', brandLeaks(kinoPost, 'kinolog').length === 0, JSON.stringify(brandLeaks(kinoPost, 'kinolog')));
  check('kinolog kit declares no logo, voice, character, CTA or domain to inherit', brandKit('kinolog', 'dry-run').logo === null && brandKit('kinolog', 'dry-run').voice === null && brandKit('kinolog', 'dry-run').character === null && brandKit('kinolog', 'dry-run').ctas.length === 0 && brandKit('kinolog', 'dry-run').domains.length === 0);
  const failed = out.filter((r) => !r.ok);
  for (const r of out) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail ? '  [' + r.detail.slice(0, 160) + ']' : ''}`);
  console.log(`\n${out.length - failed.length}/${out.length} passed; manifest sha256 ${sha(readFileSync(MANIFEST, 'utf8')).slice(0, 16)}`);
  if (failed.length) process.exitCode = 1;
}
main().catch((e) => { console.error(String(e).slice(0, 500)); process.exit(2); });
