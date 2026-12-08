import { createHash } from 'node:crypto';
import { createReadStream, statSync } from 'node:fs';
import path from 'node:path';
import type { PlatformPost, StudioRecord } from './studio.js';

/** A review artifact, never a publication authorization or a scheduled job. */
export interface PublicationRequest {
  schema: 1;
  runId: string;
  brand: string;
  approval: 'owner_approval_required';
  identityVerification: 'required';
  scheduledAt: string | null;
  recordSha256: string;
  posts: Array<{
    key: string;
    post: PlatformPost;
    provider: 'blotato';
    workspaceId: string | null;
    accountId: string;
    handle: string | null;
    target: Record<string, unknown>;
    media: Array<{ path: string; bytes: number; sha256: string }>;
  }>;
  disclosures: StudioRecord['disclosures'];
  requestSha256: string;
}

const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

export async function buildPublicationRequest(
  record: StudioRecord,
  brand: string,
  posts: Array<Omit<PublicationRequest['posts'][number], 'media'> & { mediaPaths: string[] }>,
  scheduledAt: string | undefined,
  mediaRoot: string,
): Promise<PublicationRequest> {
  if (scheduledAt && (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?(?:Z|[+-]\d\d:\d\d)$/.test(scheduledAt) || !Number.isFinite(Date.parse(scheduledAt)))) {
    throw new Error('Publication time must include an explicit date, time and timezone.');
  }
  const resolved = await Promise.all(posts.map(async ({ mediaPaths, ...post }) => ({
    ...post,
    media: await Promise.all(mediaPaths.map(async (file) => {
      const absolute = path.resolve(mediaRoot, file);
      const hash = createHash('sha256');
      for await (const chunk of createReadStream(absolute)) hash.update(chunk);
      return { path: file, bytes: statSync(absolute).size, sha256: hash.digest('hex') };
    })),
  })));
  const request = {
    schema: 1 as const,
    runId: record.id,
    brand,
    approval: 'owner_approval_required' as const,
    identityVerification: 'required' as const,
    scheduledAt: scheduledAt ?? null,
    recordSha256: digest(record),
    posts: resolved,
    disclosures: record.disclosures,
  };
  return { ...request, requestSha256: digest(request) };
}
