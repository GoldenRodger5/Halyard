/**
 * Blotato as a `PublishingProvider`: two paged reads, the account list, and one write.
 *
 * Shapes are from https://backend.blotato.com/openapi.json, read 2026-12-29. The adapter in
 * `adapters/unified/blotato.ts` publishes Halyard's own generated items; this one answers a
 * different question (what does the provider hold?) and shares no state with it.
 *
 * There is no idempotency key on POST /posts, so a write is only safe because (a) it is claimed in the
 * database first and (b) it is always SCHEDULED, minutes ahead, so it can be found again in the
 * queue if the answer is lost.
 */
import type { ProviderAccount, ProviderMetrics, ProviderPost, ProviderSnapshot, PublishingProvider, SubmitInput, SubmitResult } from './types.js';
import { metricNumber, validInstant } from '../scoring/observations.js';

const API = 'https://backend.blotato.com/v2';
/** Blotato's names on the left, ours on the right. */
const FROM: Record<string, string> = { twitter: 'x' };
const TO: Record<string, string> = { x: 'twitter' };
const MAX_PAGES = 40;
const TIMEOUT_MS = 30_000;

interface RawPost {
  id: string; postTime: string; platform: string; text: string; mediaUrls?: string[] | null;
  account: { id: string } | null;
  state: { type: string; postUrl?: string | null; errorMessage?: string | null; analytics?: { latest?: { fetchedAt: string; metrics: Record<string, unknown> } | null } | null };
}
interface RawSchedule { id: string; scheduledAt: string; draft: { accountId: string; content: { text: string; platform: string; mediaUrls?: string[] }; target: Record<string, unknown> } }

export class BlotatoLedgerProvider implements PublishingProvider {
  readonly id = 'blotato';
  constructor(private readonly apiKey: string, private readonly fetchImpl: typeof fetch = fetch) {}

  /** Schedules first, then outcomes, so a post going out between the two is seen twice rather than never. */
  async read(opts: { since: string; until: string }): Promise<ProviderSnapshot> {
    const user = await this.get<{ subscriptionStatus?: string; subscriptionPlan?: string }>('/users/me');
    const accounts = (await this.get<{ items: Array<{ id: string; platform: string; username?: string; fullname?: string }> }>('/users/me/accounts')).items;
    if (!Array.isArray(accounts)) throw new Error('Blotato returned no account list.');
    const schedules = await this.pages<RawSchedule>('/schedules', { limit: '50' });
    // `source=all` includes posts made by hand or by another tool, where Blotato has imported them.
    const outcomes = await this.pages<RawPost>('/posts', { limit: '250', since: opts.since, until: opts.until, source: 'all' }, ['published', 'failed']);
    const native = await this.pages<RawPost>('/posts', { limit: '250', since: opts.since, until: opts.until, source: 'blotato' }, ['published']);
    const nativeIds = new Set(native.items.map((p) => p.id));
    const posts: ProviderPost[] = [
      ...schedules.items.map(fromSchedule),
      ...outcomes.items.flatMap((p) => fromPost(p, p.state.type === 'published' && native.complete && !nativeIds.has(p.id))),
    ];
    return {
      takenAt: new Date().toISOString(),
      complete: schedules.complete && outcomes.complete,
      accounts: accounts.map(fromAccount),
      posts,
      subscription: { active: user.subscriptionStatus === 'active', plan: user.subscriptionPlan ?? null },
    };
  }

  async schedule(input: SubmitInput): Promise<SubmitResult> {
    const platform = TO[input.platform] ?? input.platform;
    const body = {
      post: {
        accountId: input.providerAccountId,
        content: { text: input.caption, platform, mediaUrls: input.mediaUrls },
        target: { ...input.settings, targetType: platform },
      },
      scheduledTime: input.at,
    };
    let response: Response;
    try {
      response = await this.fetchImpl(`${API}/posts`, { method: 'POST', headers: this.headers(), body: JSON.stringify(body), signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch (err) {
      return { outcome: 'ambiguous', error: `No answer from Blotato: ${(err as Error).message}` };
    }
    const answer = await response.json().catch(() => null) as { postSubmissionId?: string; message?: string; error?: string } | null;
    if (response.ok && answer?.postSubmissionId) return { outcome: 'accepted', submissionId: answer.postSubmissionId };
    const error = String(answer?.message ?? answer?.error ?? `HTTP ${response.status}`).slice(0, 500);
    // A 4xx is an answer: nothing was made. Anything else, including a 2xx without an id, may have been.
    return response.status >= 400 && response.status < 500 && response.status !== 408 ? { outcome: 'refused', error } : { outcome: 'ambiguous', error };
  }

  private async pages<T extends { id: string }>(path: string, query: Record<string, string>, status: string[] = []): Promise<{ items: T[]; complete: boolean }> {
    const items = new Map<string, T>();
    let cursor: string | undefined;
    for (let page = 0; page < MAX_PAGES; page += 1) {
      const params = new URLSearchParams(query);
      for (const s of status) params.append('status', s);
      if (cursor) params.set('cursor', cursor);
      const r = await this.get<{ items?: T[]; cursor?: string | null }>(`${path}?${params}`);
      if (!Array.isArray(r.items)) return { items: [...items.values()], complete: false };
      for (const x of r.items) items.set(x.id, x);
      if (!r.cursor || r.cursor === cursor) return { items: [...items.values()], complete: true };
      cursor = r.cursor;
    }
    return { items: [...items.values()], complete: false };
  }

  private async get<T>(path: string): Promise<T> {
    const response = await this.fetchImpl(`${API}${path}`, { headers: this.headers(), signal: AbortSignal.timeout(TIMEOUT_MS) });
    // The path carries ids and dates only; the key is in a header and never in an error.
    if (!response.ok) throw new Error(`Blotato GET ${path.split('?')[0]} answered ${response.status}${response.status === 403 ? ': the key belongs to an account without an active plan' : response.status === 401 ? ': the key is not valid' : ''}`);
    return await response.json() as T;
  }
  private headers(): Record<string, string> {
    return { 'blotato-api-key': this.apiKey, 'content-type': 'application/json' };
  }
}

function fromAccount(a: { id: string; platform: string; username?: string; fullname?: string }): ProviderAccount {
  // YouTube accounts have no username. "<No channel>" is how Blotato shows a login with no channel behind it.
  const noChannel = /<no channel>/i.test(a.fullname ?? '');
  return { providerAccountId: a.id, platform: FROM[a.platform] ?? a.platform, handle: a.username?.trim() || (a.fullname ?? ''), connected: !noChannel,
    note: noChannel ? 'Blotato shows no YouTube channel behind this login.' : null };
}
function fromSchedule(s: RawSchedule): ProviderPost {
  const { targetType, ...settings } = s.draft.target;
  const platform = s.draft.content.platform || String(targetType ?? '');
  return { kind: 'schedule', id: s.id, providerAccountId: s.draft.accountId, platform: FROM[platform] ?? platform, caption: s.draft.content.text,
    title: typeof settings.title === 'string' ? settings.title : null, mediaUrls: s.draft.content.mediaUrls ?? [], settings, at: new Date(s.scheduledAt).toISOString(), url: null, error: null, external: false, metrics: null };
}
function fromPost(p: RawPost, external: boolean): ProviderPost[] {
  if (!p.account || (p.state.type !== 'published' && p.state.type !== 'failed')) return [];
  return [{ kind: p.state.type, id: p.id, providerAccountId: p.account.id, platform: FROM[p.platform] ?? p.platform, caption: p.text ?? '', title: null, mediaUrls: p.mediaUrls ?? [],
    settings: null, at: new Date(p.postTime).toISOString(), url: p.state.postUrl ?? null, error: p.state.errorMessage ?? null, external, metrics: fromMetrics(p.state.analytics?.latest ?? null) }];
}
/** The provider sends counts as strings. Absent stays null; "0" is a measured zero. */
export function fromMetrics(latest: { fetchedAt: string; metrics: Record<string, unknown> } | null): ProviderMetrics | 'empty' | null {
  if (!latest) return null;
  if (!validInstant(latest.fetchedAt)) return null;
  if (!latest.metrics || Object.keys(latest.metrics).length === 0) return 'empty';
  const n = (...keys: string[]): number | null => {
    for (const k of keys) { const v = metricNumber(latest.metrics[k]); if (v !== undefined) return v; }
    return null;
  };
  const watch = n('viewTimeMsSum');
  return { measuredAt: new Date(latest.fetchedAt).toISOString(), views: n('viewsCount', 'playsCount'), likes: n('likesCount'), comments: n('commentsCount', 'repliesCount'), shares: n('sharesCount', 'twitterRetweetsCount'),
    saves: n('savesCount'), reach: n('reachCount'), impressions: n('impressionsCount'), watchSeconds: watch === null ? null : watch / 1000,
    additional: Object.fromEntries(['followersCount', 'followsCount', 'profileVisitsCount', 'linkClicksCount', 'viewTimeMsSum', 'averageWatchTimeMs', 'completionRate', 'retentionRate'].map(k => [k, n(k)])) };
}
