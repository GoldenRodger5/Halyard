/** Registered primary-source credit, never a form-authored attribution claim. */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export function registeredCcByCredit(subjectSha256: string) {
  const file = fileURLToPath(new URL('../assets/research/agroscope-2026-eye-nuclei/manifest.json', import.meta.url));
  const bytes = readFileSync(file); const m = JSON.parse(bytes.toString('utf8')) as { attribution: string; source: string; originalPdfSha256: string; panels: Array<{sha256:string}> };
  if (!m.panels.some(p=>p.sha256===subjectSha256)) return null;
  return { subjectSha256, manifestSha256: createHash('sha256').update(bytes).digest('hex'), evidenceSha256: m.originalPdfSha256,
    creatorParts: ['Dominik Guggisberg','Walter Bisig','Marie-Therese Fröhlich-Wyder'], sourceUrl:m.source,
    licenceUrl:'https://creativecommons.org/licenses/by/4.0/', modificationParts:['cropped'] };
}
