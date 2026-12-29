/** Match an actual published readback. A submission, a schedule and a platform post are different IDs. */
import { validInstant } from '../../scoring/observations.js';

export interface UnifiedPostReadback {
  id: string;
  platform: string;
  postTime: string;
  account: { id: string } | null;
  state: { type: string; postUrl?: string | null };
}

function canonicalPostUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/^twitter\.com$/, 'x.com');
    const pathname = url.pathname.replace(/\/$/, '');
    // YouTube's video identity is in v; most other post identities are in the path.
    return `${host}${pathname}${url.searchParams.has('v') ? `?v=${url.searchParams.get('v')}` : ''}`;
  } catch { return null; }
}

export function matchUnifiedPublishedPost(rows: UnifiedPostReadback[], expected: {
  providerAccountId: string;
  platform: string;
  permalink: string;
}): UnifiedPostReadback | null {
  const link = canonicalPostUrl(expected.permalink);
  if (!expected.providerAccountId || !link) return null;
  const candidates = rows.filter((row) => row.state?.type === 'published' && row.account?.id === expected.providerAccountId && row.platform === expected.platform && row.state.postUrl && canonicalPostUrl(row.state.postUrl) === link && validInstant(row.postTime));
  const unique = new Map(candidates.map((row) => [row.id, row]));
  if (unique.size > 1) throw new Error('More than one provider publication matches the exact account and permalink; reconciliation is required');
  return [...unique.values()][0] ?? null;
}
