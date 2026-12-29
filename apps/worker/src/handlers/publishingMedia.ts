/** Can the provider's copy of a file be opened, is it the same film, and what shape is it? */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { promisify } from 'node:util';
import type { publishing as P } from '@halyard/core';

const run = promisify(execFile);
const EDGE = 64 * 1024;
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
  const fingerprint = bytes ? await mark(url, bytes, opts.fetchImpl ?? fetch) : null;
  const base: MediaReading = { ...none, reachable: true, bytes, mediaType: head.headers.get('content-type'), fingerprint };
  if (!opts.probe) return base;
  try {
    const out = JSON.parse(await (opts.ffprobe ?? ffprobe)(url)) as { streams?: Array<{ codec_type: string; codec_name: string; width?: number; height?: number; tags?: { rotate?: string } }>; format?: { duration?: string } };
    const v = out.streams?.find((s) => s.codec_type === 'video');
    const still = !!v && ['png', 'mjpeg', 'webp', 'gif'].includes(v.codec_name);
    return { ...base, probed: true, width: v?.width ?? null, height: v?.height ?? null, durationS: still ? null : Number(out.format?.duration) || null, videoCodec: still ? null : (v?.codec_name ?? null),
      hasAudio: still ? null : !!out.streams?.some((s) => s.codec_type === 'audio') };
  } catch (err) { return { ...base, error: `could not be read: ${(err as Error).message}`.slice(0, 200) }; }
}
/**
 * Size, first 64 KB and last 64 KB. The store's etag will not do: a large file is uploaded in
 * parts and its etag then depends on the parts, so the same film gets a different one per copy.
 */
async function mark(url: string, bytes: number, fetchImpl: typeof fetch): Promise<string | null> {
  const part = async (from: number, to: number): Promise<Buffer | null> => {
    const r = await fetchImpl(url, { headers: { range: `bytes=${from}-${to}` }, signal: AbortSignal.timeout(20_000) });
    // 200 means the range was ignored and the whole film is coming.
    if (r.status !== 206) { await r.body?.cancel(); return null; }
    return Buffer.from(await r.arrayBuffer());
  };
  try {
    const first = await part(0, Math.min(EDGE, bytes) - 1);
    const last = await part(Math.max(0, bytes - EDGE), bytes - 1);
    return first && last ? `edge:${createHash('sha256').update(String(bytes)).update(first).update(last).digest('hex').slice(0, 40)}` : null;
  } catch { return null; }
}
async function ffprobe(url: string): Promise<string> {
  const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height:format=duration', '-of', 'json', '-i', url], { timeout: 45_000, maxBuffer: 1024 * 1024 });
  return stdout;
}
