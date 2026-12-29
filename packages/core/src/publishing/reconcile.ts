/**
 * Bring the ledger into line with what the provider says exists.
 *
 * The provider renames a post when it goes out: the scheduled item's id disappears and the published
 * (or failed) one has another. So a published post is matched to its placement by account, words and
 * time, once, and by id ever after.
 */
import { captionSha256 } from './content.js';
import { classifyFailure } from './failures.js';
import { HOUR, LIVE, MINUTE, ms, type Placement, type ProviderPost, type ProviderSnapshot } from './types.js';

export type PlacementPatch = Partial<Omit<Placement, 'id'>>;
export interface ReconcileResult {
  updates: Array<{ id: string; patch: PlacementPatch; event: string; detail?: Record<string, unknown> }>;
  inserts: Array<{ post: ProviderPost; patch: PlacementPatch; replaces?: string }>;
  /** Which placement each provider post belongs to, for metrics. */
  owner: Map<string, string>;
}

/** A listing can lag, so an absence is believed only when a second complete read repeats it. */
export const MISSING_CONFIRM_MS = 10 * MINUTE;
/** Past this a post that left the queue without appearing is an exception, not a delay. */
export const LOST_AFTER_MS = HOUR;

const postCode = (url: string | null): string | null => /\/(?:p|reel|reels)\/([\w-]+)/.exec(url ?? '')?.[1] ?? null;
const sameWords = (p: Placement, x: ProviderPost): boolean => captionSha256(p.caption) === captionSha256(x.caption);

export function reconcile(ledger: Placement[], snap: ProviderSnapshot, accountKey: (providerAccountId: string) => string): ReconcileResult {
  const now = ms(snap.takenAt);
  const out: ReconcileResult = { updates: [], inserts: [], owner: new Map() };
  const rows = new Map(ledger.map((p) => [p.id, p]));
  const taken = new Set<string>();
  const put = (p: Placement, patch: PlacementPatch, event: string, detail?: Record<string, unknown>): void => {
    out.updates.push({ id: p.id, patch, event, ...(detail ? { detail } : {}) });
    rows.set(p.id, { ...p, ...patch });
  };
  const nearest = (pool: Placement[], at: string, within: number): Placement | undefined =>
    pool.map((p) => ({ p, d: Math.abs(ms(p.pendingAttemptFor ?? p.scheduledAt ?? p.plannedAt) - ms(at)) }))
      .filter((x) => x.d <= within).sort((a, b) => a.d - b.d)[0]?.p;

  const schedules = snap.posts.filter((x) => x.kind === 'schedule');
  const outcomes = snap.posts.filter((x) => x.kind !== 'schedule').sort((a, b) => ms(a.at) - ms(b.at));

  // ── What became of posts that went out ──
  for (const x of outcomes) {
    const accountId = accountKey(x.providerAccountId);
    if ([...rows.values()].some((p) => p.pastPostIds.includes(x.id))) continue;
    const known = [...rows.values()].find((p) => p.providerPostId === x.id)
      // Seen on the public page first; the provider has now imported it under an id of its own.
      ?? [...rows.values()].find((p) => p.providerPostId?.startsWith('public:') && postCode(p.publicUrl) !== null && postCode(p.publicUrl) === postCode(x.url));
    if (known) {
      taken.add(known.id);
      out.owner.set(x.id, known.id);
      if (x.kind === 'published' && !LIVE.includes(known.status)) put(known, publishedPatch(known, x), 'published', { note: 'the provider now reports it published' });
      else if (known.providerPostId !== x.id) put(known, { providerPostId: x.id }, 'provider_id_found');
      else if (x.url && x.url !== known.publicUrl) put(known, { publicUrl: x.url }, 'url_found');
      continue;
    }
    /*
     * Eligible while still listed as scheduled, provided its time has come: the two lists are read
     * seconds apart and a post can go out in between.
     */
    const pool = [...rows.values()].filter((p) => p.accountId === accountId && !p.providerPostId && !taken.has(p.id)
      && (p.status === 'scheduled' || p.status === 'submitted' || p.pendingAttemptFor !== null)
      && ms(p.pendingAttemptFor ?? p.scheduledAt ?? p.plannedAt) <= ms(x.at) + 5 * MINUTE);
    const hit = nearest(pool.filter((p) => sameWords(p, x)), x.at, 6 * HOUR)
      ?? nearest(pool.filter((p) => x.mediaUrls.length > 0 && p.mediaUrls[0] === x.mediaUrls[0]), x.at, 15 * MINUTE);
    if (hit) {
      taken.add(hit.id);
      out.owner.set(x.id, hit.id);
      if (x.kind === 'published') put(hit, publishedPatch(hit, x), 'published');
      else put(hit, failedPatch(x), 'failed', { error: x.error });
      continue;
    }
    out.inserts.push({ post: x, patch: x.kind === 'published' ? { ...publishedPatch(null, x), plannedAt: x.at } : { ...failedPatch(x), plannedAt: x.at } });
  }

  // ── What is still in the queue ──
  const listed = new Set(schedules.map((s) => s.id));
  for (const s of schedules) {
    const accountId = accountKey(s.providerAccountId);
    // Held by a post that has just gone out: the schedule list was read a moment too early.
    if ([...taken].some((id) => rows.get(id)?.providerScheduleId === s.id)) continue;
    const row = [...rows.values()].find((p) => p.providerScheduleId === s.id && (p.status === 'scheduled' || p.status === 'submitted'));
    if (row && row.accountId === accountId) {
      taken.add(row.id);
      const patch: PlacementPatch = {};
      if (ms(s.at) !== ms(row.scheduledAt ?? row.plannedAt)) {
        patch.scheduledAt = s.at;
        // Moved by a person while it waits: that is the new plan. A repost of ours keeps the original plan.
        if (row.retryCount === 0) patch.plannedAt = s.at;
      }
      if (s.caption !== row.caption) patch.caption = s.caption;
      if (s.title !== row.title) patch.title = s.title;
      if (s.settings && JSON.stringify(sortKeys(s.settings)) !== JSON.stringify(sortKeys(row.settings))) patch.settings = s.settings;
      if (s.mediaUrls.join('|') !== row.mediaUrls.join('|')) Object.assign(patch, { mediaUrls: s.mediaUrls, mediaFingerprint: null, assetVersion: row.assetVersion + 1 });
      if (row.status === 'submitted') patch.status = 'scheduled';
      if (row.missingSince) patch.missingSince = null;
      const content = patch.caption !== undefined || patch.mediaUrls !== undefined || patch.settings !== undefined || patch.title !== undefined;
      if (content) {
        patch.validation = 'unchecked';
        // Sent back and since changed: it needs a fresh look, not the old verdict.
        if (row.approval === 'needs_changes') patch.approval = 'pending';
      }
      if (Object.keys(patch).length > 0) put(row, patch, content ? 'changed' : patch.scheduledAt ? 'moved' : 'seen', { from: row.scheduledAt, to: s.at });
      continue;
    }
    if (row) {
      // The slot was handed to another account. The old placement ended; this is a different one.
      put(row, { status: 'cancelled', providerScheduleId: null }, 'cancelled', { note: 'the slot was given to another account' });
      taken.add(row.id);
    }
    const waiting = nearest([...rows.values()].filter((p) => p.accountId === accountId && !taken.has(p.id) && sameWords(p, s) && (p.status === 'waiting' || p.pendingAttemptFor !== null)), s.at, 12 * HOUR);
    if (waiting) {
      taken.add(waiting.id);
      put(waiting, { status: 'scheduled', scheduledAt: s.at, providerScheduleId: s.id, providerPostId: null, mediaUrls: s.mediaUrls, missingSince: null, pendingAttemptFor: null, ...(s.settings ? { settings: s.settings } : {}) }, 'scheduled');
      continue;
    }
    const failed = [...rows.values()].find((p) => p.accountId === accountId && p.status === 'failed' && !p.resolution && sameWords(p, s));
    out.inserts.push({ post: s, patch: { status: 'scheduled', plannedAt: s.at, scheduledAt: s.at, providerScheduleId: s.id }, ...(failed ? { replaces: failed.id } : {}) });
  }

  // ── What is in neither list ──
  for (const p of rows.values()) {
    if (taken.has(p.id) || !p.providerScheduleId || listed.has(p.providerScheduleId) || (p.status !== 'scheduled' && p.status !== 'submitted')) continue;
    if (ms(p.scheduledAt ?? p.plannedAt) <= now) {
      if (p.status === 'scheduled') put(p, { status: 'submitted' }, 'submitted', { note: 'its time has come and it has left the queue' });
      continue;
    }
    if (!snap.complete) continue;
    if (!p.missingSince) put(p, { missingSince: snap.takenAt }, 'missing');
    else if (now - ms(p.missingSince) >= MISSING_CONFIRM_MS) put(p, { status: 'cancelled' }, 'cancelled', { note: 'removed from the provider’s queue' });
  }
  return out;
}

function publishedPatch(p: Placement | null, x: ProviderPost): PlacementPatch {
  return {
    status: 'published', publishedAt: x.at, providerPostId: x.id, publicUrl: x.url, verification: 'provider_confirmed',
    analytics: 'waiting', missingSince: null, pendingAttemptFor: null, failureCategory: null, failureMessage: null,
    ...(p && p.retryCount > 0 ? { resolution: 'recovered' as const } : {}),
  };
}
function failedPatch(x: ProviderPost): PlacementPatch {
  return { status: 'failed', scheduledAt: x.at, providerPostId: x.id, failureCategory: classifyFailure(x.error), failureMessage: x.error, missingSince: null, pendingAttemptFor: null };
}
function sortKeys(o: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
}
