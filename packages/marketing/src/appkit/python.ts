import { existsSync } from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from '../runContext.js';

const own = path.join(REPO_ROOT, 'packages/marketing/scene3d/.venv/bin/python');

/** The Python that has the sound and 3D libraries: the one scene3d/setup.sh made, unless told otherwise. */
export const PYTHON = process.env.HALYARD_PYTHON || (existsSync(own) ? own : 'python3');
