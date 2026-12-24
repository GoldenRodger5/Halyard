import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

export interface PickedFinal {
  /** File name inside the folder. */
  name: string;
  via: 'override' | 'record' | 'only-mp4';
  /** The file name record.json `final.file` names, when it names one. */
  recordFinal?: string;
}

/** The file name record.json `final.file` names (its absolute path is from the render machine, so only the base name is used). */
export function recordFinalName(folder: string): string | undefined {
  const rec = path.join(folder, 'record.json');
  if (!existsSync(rec)) return undefined;
  try {
    const file = (JSON.parse(readFileSync(rec, 'utf8')) as { final?: { file?: unknown } }).final?.file;
    return typeof file === 'string' && file.trim() ? path.basename(file) : undefined;
  } catch {
    return undefined; // an unreadable record is the QA stage's problem; the folder can still be versioned by its one mp4
  }
}

/**
 * Which MP4 in a final folder is the CURRENT final. In order: the `--file` override, then
 * record.json `final.file`, then the folder's only MP4. Several MP4s with neither is an error that
 * lists them: it never guesses (a folder keeps v1 beside v2 after a fix pass).
 */
export function pickFinalFile(folder: string, override?: string): PickedFinal {
  const mp4s = readdirSync(folder).filter((f) => f.toLowerCase().endsWith('.mp4')).sort();
  const list = mp4s.length ? mp4s.join(', ') : '(none)';
  const recordFinal = recordFinalName(folder);
  if (override !== undefined) {
    const name = path.basename(override);
    if (!mp4s.includes(name)) throw new Error(`--file ${override} is not an .mp4 in ${folder}; found: ${list}`);
    return { name, via: 'override', ...(recordFinal ? { recordFinal } : {}) };
  }
  if (recordFinal) {
    if (!mp4s.includes(recordFinal)) throw new Error(`record.json in ${folder} names final.file ${recordFinal}, which is not in the folder; found: ${list}. Pass --file <name> to choose.`);
    return { name: recordFinal, via: 'record', recordFinal };
  }
  if (mp4s.length === 1) return { name: mp4s[0]!, via: 'only-mp4' };
  if (mp4s.length === 0) throw new Error(`${folder} holds no .mp4`);
  throw new Error(`${folder} holds ${mp4s.length} .mp4 files (${list}) and record.json names no final.file: pass --file <name> to say which is current`);
}
