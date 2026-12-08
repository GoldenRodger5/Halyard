/**
 * Which checks run on which kind of folder. `critique check <folder>` used to take a video folder
 * only. A folder is now one of:
 *   video:  holds an .mp4 (or --file names one): the four original checks plus visibleText and disclosureSize.
 *   images: no .mp4, holds .png slides (a carousel or image set): dashes, visibleText, still-image frameUse.
 *   posts:  no .mp4, no .png, and a post.txt of numbered posts: xPosts.
 * The version of a non-video asset has no single file, so it is the sha256 of its parts.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { type CheckResult, captionTimingFromFolder, coverFrame, dashes, finalHold, frameUse } from './checks.js';
import { disclosureSizeVideo, hasNumberedPosts, loadForbiddenPhrases, slideFrameUse, slidesOf, visibleTextSlides, visibleTextVideo, xPosts } from './content-checks.js';
import { type PickedFinal, pickFinalFile } from './final.js';
import { sha256File } from './ops.js';
import type { AssetVersion } from './schema.js';

export const FOLDER_KINDS = ['video', 'images', 'posts'] as const;
export type FolderKind = (typeof FOLDER_KINDS)[number];

export function folderKind(folder: string, file?: string): FolderKind {
  const names = readdirSync(folder);
  if (file !== undefined || names.some((n) => /\.mp4$/i.test(n))) return 'video';
  if (slidesOf(folder).length) return 'images';
  if (hasNumberedPosts(folder)) return 'posts';
  throw new Error(`${folder} holds no .mp4, no .png slides and no post.txt of numbered posts ([x01] ...), so there is nothing to check`);
}

const sha = (s: string): string => createHash('sha256').update(s).digest('hex');

/** The version of a folder: the current final for a video, otherwise a hash of the slides (their hashes, concatenated) or of post.txt and record.json. */
export function folderVersion(folder: string, kind: FolderKind, file?: string): AssetVersion {
  if (kind === 'video') { const p = pickFinalFile(folder, file); return { file: p.name, sha256: sha256File(path.join(folder, p.name)) }; }
  if (kind === 'images') { const slides = slidesOf(folder); return { file: `${slides[0]}..${slides[slides.length - 1]} (${slides.length} slides)`, sha256: sha(slides.map((s) => sha256File(path.join(folder, s))).join('')) }; }
  const parts = ['post.txt', 'record.json'].filter((n) => existsSync(path.join(folder, n)));
  return { file: 'post.txt', sha256: sha(parts.map((n) => sha256File(path.join(folder, n))).join('')) };
}

export interface FolderRun { kind: FolderKind; label: string; picked?: PickedFinal; version: AssetVersion; results: CheckResult[] }

/** Run the checks that fit this folder. `phrasesFile` overrides the forbidden-phrase list (visibleText). Video behaviour of the first four checks is unchanged. */
export function runFolderChecks(folder: string, opts: { file?: string; phrasesFile?: string } = {}): FolderRun {
  const kind = folderKind(folder, opts.file);
  const version = folderVersion(folder, kind, opts.file);
  if (kind === 'video') {
    const picked = pickFinalFile(folder, opts.file);
    const mp4 = path.join(folder, picked.name);
    const phrases = loadForbiddenPhrases(opts.phrasesFile);
    return {
      kind, picked, version,
      label: `${picked.name} (${picked.via === 'override' ? '--file' : picked.via === 'record' ? 'record.json final.file' : 'the only mp4 in the folder'})`,
      results: [finalHold(mp4, { caption: captionTimingFromFolder(folder, picked.name) }), coverFrame(mp4), frameUse(mp4), dashes(folder), visibleTextVideo(mp4, phrases), disclosureSizeVideo(mp4)],
    };
  }
  if (kind === 'images') {
    return { kind, version, label: `${version.file} (image folder: no mp4)`, results: [dashes(folder), visibleTextSlides(folder, loadForbiddenPhrases(opts.phrasesFile)), slideFrameUse(folder)] };
  }
  return { kind, version, label: 'post.txt (numbered posts: no mp4, no slides)', results: [xPosts(folder)] };
}
