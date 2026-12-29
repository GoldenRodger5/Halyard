/** The creator's private folder in Supabase Storage. Files travel by signed link, so films never pass through this server. */
import 'server-only';

const BUCKET = 'creator';
export const HOUR = 3600;

function origin(): { base: string; headers: Record<string, string> } {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('File storage is not set up on this server.');
  return { base: `${new URL(url).origin}/storage/v1`, headers: { authorization: `Bearer ${key}`, apikey: key, 'content-type': 'application/json' } };
}
const enc = (p: string) => p.split('/').map(encodeURIComponent).join('/');

async function call<T>(path: string, body: unknown, extra: Record<string, string> = {}): Promise<T> {
  const { base, headers } = origin();
  const res = await fetch(`${base}${path}`, { method: 'POST', headers: { ...headers, ...extra }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`File storage answered ${res.status}.`);
  return res.json() as Promise<T>;
}

/** Links to read these files. A file that is not there is left out. */
export async function readLinks(paths: string[], seconds = HOUR): Promise<Map<string, string>> {
  if (paths.length === 0) return new Map();
  const { base } = origin();
  const rows = await call<Array<{ path: string; signedURL: string | null; error: string | null }>>(`/object/sign/${BUCKET}`, { expiresIn: seconds, paths });
  return new Map(rows.filter((r) => r.signedURL && !r.error).map((r) => [r.path, `${base}${r.signedURL}`]));
}

/** A link that takes one upload, replacing what is there. Good for two hours. */
export async function uploadLink(path: string): Promise<string> {
  const { base } = origin();
  const made = await call<{ url: string }>(`/object/upload/sign/${BUCKET}/${enc(path)}`, {}, { 'x-upsert': 'true' });
  return `${base}${made.url}`;
}

/** Copies a finished file into the public folder, where the publisher can fetch it. Returns its public address. */
export async function publish(from: string, to: string): Promise<string> {
  const { base, headers } = origin();
  const res = await fetch(`${base}/object/copy`, {
    method: 'POST', headers: { ...headers, 'x-upsert': 'true' }, signal: AbortSignal.timeout(60_000),
    body: JSON.stringify({ bucketId: BUCKET, sourceKey: from, destinationBucket: 'halyard-assets', destinationKey: to }),
  });
  if (!res.ok) throw new Error(`The file could not be made ready to post (${res.status}).`);
  return `${base}/object/public/halyard-assets/${enc(to)}`;
}
