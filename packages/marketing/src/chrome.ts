import { existsSync } from 'node:fs';

/** Which browser draws the pages: the one named in the environment, else the one a cloud machine comes with, else Playwright's own. */
const CLOUD = '/opt/pw-browsers/chromium';
export const CHROME: string | undefined = process.env.HALYARD_CHROME || process.env.CHROME || (existsSync(CLOUD) ? CLOUD : undefined);
