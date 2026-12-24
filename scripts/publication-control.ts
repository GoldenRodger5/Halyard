/**
 * Operator control over a publication after the worker claimed it. The commands, their flags and the
 * authority they require are documented in `scripts/publicationControlCli.ts`.
 *
 *   pnpm tsx scripts/publication-control.ts reconcile <publicationId> --by <email> --decision ... [--apply]
 *   pnpm tsx scripts/publication-control.ts authorize-delete <publicationId> --by <email>
 *   pnpm tsx scripts/publication-control.ts delete <publicationId> --by <email> --authorization @auth.json --confirm <id|handle> --execute
 *   pnpm tsx scripts/publication-control.ts replace <publicationId> --by <email> --replacement <contentItemId> --apply
 */
import pg from 'pg';
import { describeRefusal, runPublicationControl } from './publicationControlCli.js';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
runPublicationControl(process.argv.slice(2), process.env, pool)
  .catch((error) => { console.error(describeRefusal(error) ?? error); process.exitCode = 1; })
  .finally(() => pool.end());
