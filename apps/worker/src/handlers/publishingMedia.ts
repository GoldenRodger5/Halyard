/** Can the provider's copy of a file be opened, is it the same film, and what shape is it? */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { publishing as P } from '@halyard/core';

const run = promisify(execFile);
export type MediaReading = P.MediaFacts & { fingerprint: string | null; probed: boolean };

/** Reads headers only; ffprobe fetches the few ranges it needs, so a 60 MB film costs well under 1 MB. */
export async function readMedia(url: string, opts: { probe: boolean; fetchImpl?: typeof fetch; ffprobe?: (url: string) => Promise<string> }): Promise<MediaReading> {
  const none: MediaReading = { url, reachable: null, error: null, bytes: null, mediaType: null, width: null, height: null, durationS: null, videoCodec: null, hasAudio: null, fingerprint: null, probed: false };
  if (!/^https:\/\//.test(url)) return { ...none, reachable: false, error: 'not an https address' };
  let head: Response;
  try { head = await (opts.fetchImpl ?? fetch)(url, { method: 'HEAD', signal: AbortSignal.timeout(15_000) }); }
  catch (err) { return { ...none, error: `no answer: ${(err as Error).message}`.slice(0, 200) }; }
  // 4xx means gone. A 5xx is the store having a bad moment and proves nothing about the file.
  if (!head.ok) return { ...none, reachable: head.status < 500 ? false : null, error: `HTTP ${head.status}` };
  const bytes = Number(head.headers.get('content-length')) || null;
  // The store's etag is the MD5 of the bytes for a single-part upload; any other shape identifies nothing.
  const etag = /^(?:W\/)?"?([0-9a-f]{32})"?$/i.exec(head.headers.get('etag') ?? '')?.[1];
  const base: MediaReading = { ...none, reachable: true, bytes, mediaType: head.headers.get('content-type'), fingerprint: etag ? `md5:${etag.toLowerCase()}` : null };
  if (!opts.probe) return base;
  try {
    const out = JSON.parse(await (opts.ffprobe ?? ffprobe)(url)) as { streams?: Array<{ codec_type: string; codec_name: string; width?: number; height?: number; tags?: { rotate?: string } }>; format?: { duration?: string } };
    const v = out.streams?.find((s) => s.codec_type === 'video');
    const still = !!v && ['png', 'mjpeg', 'webp', 'gif'].includes(v.codec_name);
    return { ...base, probed: true, width: v?.width ?? null, height: v?.height ?? null, durationS: still ? null : Number(out.format?.duration) || null, videoCodec: still ? null : (v?.codec_name ?? null),
      hasAudio: still ? null : !!out.streams?.some((s) => s.codec_type === 'audio') };
  } catch (err) { return { ...base, error: `could not be read: ${(err as Error).message}`.slice(0, 200) }; }
}
async function ffprobe(url: string): Promise<string> {
  const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height:format=duration', '-of', 'json', '-i', url], { timeout: 45_000, maxBuffer: 1024 * 1024 });
  return stdout;
}
