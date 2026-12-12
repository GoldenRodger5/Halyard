/**
 * Campaign manifest -> draft content items. Local database only; never starts the worker loop, queues a job, schedules or publishes.
 *
 *   tsx apps/worker/scripts/import-campaign.mts --manifest <file> --product recipefix --accounts <platform->account-id json>
 *        --media-root <dir> --asset-dir <dir> [--placements id,id] [--receipt <file>] [--no-db] [--apply]
 *
 * Without `--apply` this is a DRY RUN: bytes, caption hash, minted link and the action each placement would take are verified
 * (against the database read-only unless `--no-db`), and nothing is written. Default placements: the manifest's reviewed starter week.
 */
import { readFile, writeFile } from 'node:fs/promises';
import pg from 'pg';
import { importCampaign } from '../src/importCampaign.js';
import { studioLocalDatabaseConfig } from '../src/studioLocalDb.js';

const args = process.argv.slice(2);
const flag = (k: string) => args.includes(`--${k}`);
const option = (key: string, required = true) => {
  const i = args.indexOf(`--${key}`);
  const value = i < 0 ? undefined : args[i + 1];
  if (required && (!value || value.startsWith('--'))) throw new Error(`Explicit --${key} required.`);
  return value && !value.startsWith('--') ? value : undefined;
};
const apply = flag('apply');
if (apply && flag('no-db')) throw new Error('--apply needs the database; --no-db is for dry runs only.');
const pool = flag('no-db') ? null : new pg.Pool(studioLocalDatabaseConfig(process.env.DATABASE_URL));
try {
  const accounts = JSON.parse(await readFile(option('accounts')!, 'utf8')) as Record<string, string>;
  const placements = option('placements', false)?.split(',').filter(Boolean);
  const report = await importCampaign(pool, { manifestFile: option('manifest')!, productId: option('product')!, accounts, mediaRoot: option('media-root')!, assetDir: option('asset-dir')!,
    ...(placements ? { placementIds: placements } : {}), dryRun: !apply });
  const receipt = option('receipt', false);
  const redacted = { ...report, items: report.items.map((i) => ({ ...i, media: i.media.map(({ file: _file, ...m }) => m) })) };
  if (receipt) await writeFile(receipt, JSON.stringify(redacted, null, 2), { flag: 'wx' });
  process.stdout.write(`${report.mode}: ${JSON.stringify(report.counts)}; approval ${report.approval}; no job queued, nothing scheduled or published.\n`);
  for (const i of report.items) process.stdout.write(`  ${i.action.padEnd(28)} ${i.placementId}${i.reasons.length ? ` (${i.reasons[0]})` : ''}\n`);
  if (report.counts.refused) process.exitCode = 2;
} finally { await pool?.end(); }
