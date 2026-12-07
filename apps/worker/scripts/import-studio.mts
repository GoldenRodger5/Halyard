/** Explicit local-only canonical intake/export; never starts the worker loop. */
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';
import { exportStudioDraft, importStudioRecord } from '../src/importStudio.js';
import { studioLocalDatabaseConfig } from '../src/studioLocalDb.js';

const args = process.argv.slice(2);
const mode = args.shift();
const option = (key: string) => {
  const i = args.indexOf(`--${key}`);
  const value = i < 0 ? undefined : args[i + 1];
  if (!value || value.startsWith('--')) throw new Error(`Explicit --${key} required.`);
  return value;
};
const pool = new pg.Pool(studioLocalDatabaseConfig(process.env.DATABASE_URL));
try {
  const assetDir = option('asset-dir');
  if (mode === 'import') {
    const recordsRoot = option('records');
    const productId = option('product');
    const accounts = JSON.parse(await readFile(option('accounts'), 'utf8')) as Record<string, string>;
    const entries = await readdir(recordsRoot, { withFileTypes: true });
    const rows = [];
    for (const entry of entries.filter((e) => e.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
      const recordFile = path.join(recordsRoot, entry.name, 'record.json');
      const record = JSON.parse(await readFile(recordFile, 'utf8'));
      for (const [postId, post] of Object.entries(record.posts) as Array<[string, { platform: string }]>) {
        const accountId = accounts[post.platform];
        if (!accountId) throw new Error(`No explicit account target for ${post.platform}.`);
        const ids = await importStudioRecord(pool, { recordFile, postId, productId, accountId,
          mediaRoot: option('media-root'), assetDir });
        rows.push({ recordFile, postId, ...ids });
      }
    }
    await writeFile(option('receipt'), JSON.stringify({ mode: 'local_draft_import', approval: 'owner_approval_required', rows }, null, 2), { flag: 'wx' });
    process.stdout.write(`Imported ${rows.length} canonical drafts; no jobs queued.\n`);
  } else if (mode === 'export') {
    const bundle = await exportStudioDraft(pool, option('content'), assetDir, option('out'));
    process.stdout.write(`Exported ${bundle.media.length} verified media files; owner approval required.\n`);
  } else throw new Error('Use import or export with explicit paths and targets.');
} finally { await pool.end(); }
