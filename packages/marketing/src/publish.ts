/**
 * Export exact publication requests for owner review and durable-worker intake.
 * The lean CLI never submits posts. QA and automated critique are not approval.
 * Existing submission readback remains available through pollAll.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from './runContext.js';
import type { PlatformKey, PlatformPost, StudioRecord } from './studio.js';
import { buildPublicationRequest } from './publishRequest.js';

const API = 'https://backend.blotato.com/v2';
const TARGET: Record<PlatformKey, string> = { tiktok: 'tiktok', instagram: 'instagram', x: 'twitter', threads: 'threads', youtube: 'youtube', facebook: 'facebook', pinterest: 'pinterest' };
/** TikTok's privacy levels, most private first. The code default is the first. */
export const TIKTOK_PRIVACY_LEVELS = ['SELF_ONLY', 'FOLLOWER_OF_CREATOR', 'MUTUAL_FOLLOW_FRIENDS', 'PUBLIC_TO_EVERYONE'] as const;
export const YOUTUBE_PRIVACY_LEVELS = ['private', 'unlisted', 'public'] as const;

/** Most private level unless MK_TIKTOK_PRIVACY names a valid level explicitly. An unknown value is refused, never guessed. */
export function tiktokPrivacy(env: NodeJS.ProcessEnv = process.env): (typeof TIKTOK_PRIVACY_LEVELS)[number] {
  const v = env.MK_TIKTOK_PRIVACY?.trim();
  if (!v) return 'SELF_ONLY';
  if (!(TIKTOK_PRIVACY_LEVELS as readonly string[]).includes(v)) throw new Error(`MK_TIKTOK_PRIVACY=${v} is not one of ${TIKTOK_PRIVACY_LEVELS.join(', ')}`);
  return v as (typeof TIKTOK_PRIVACY_LEVELS)[number];
}

export function youtubePrivacy(env: NodeJS.ProcessEnv = process.env): (typeof YOUTUBE_PRIVACY_LEVELS)[number] {
  const v = env.MK_YOUTUBE_PRIVACY?.trim();
  if (!v) return 'private';
  if (!(YOUTUBE_PRIVACY_LEVELS as readonly string[]).includes(v)) throw new Error(`MK_YOUTUBE_PRIVACY=${v} is not one of ${YOUTUBE_PRIVACY_LEVELS.join(', ')}`);
  return v as (typeof YOUTUBE_PRIVACY_LEVELS)[number];
}
/** One post per platform unless asked: the video wherever video is native. */
const DEFAULT_POSTS = ['tiktok', 'instagram_reel', 'youtube', 'x', 'threads'];

function key(): string {
  const k = process.env.BLOTATO_API_KEY;
  if (!k) throw new Error('BLOTATO_API_KEY is not set (source the Halyard .env)');
  return k;
}

async function api<T>(p: string): Promise<T> {
  const r = await fetch(`${API}${p}`, { method: 'GET', headers: { 'blotato-api-key': key(), 'content-type': 'application/json' } });
  const text = await r.text();
  if (!r.ok) throw new Error(`Blotato GET ${p} → ${r.status}: ${text.slice(0, 400)}`);
  return (text ? JSON.parse(text) : {}) as T;
}

interface Account {
  id: string;
  platform: string;
  fullname?: string;
  username?: string;
}

export async function listAccounts(): Promise<Account[]> {
  const r = await api<{ items?: Account[] }>('/users/me/accounts');
  return (r.items ?? []).map((a) => ({ ...a, id: String(a.id) }));
}

const brandKey = (brand: string): string => brand.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_');

/**
 * The account a brand posts to on a platform, from `BLOTATO_ACCOUNT_<BRAND>_<PLATFORM>` ONLY.
 * Fails closed: there is no built-in id, no fallback to an account chosen by platform alone and
 * no unbranded variable, so a post can never reach another brand's account because a mapping
 * was missing. An id mapped under two brands is refused outright (RecipeFix must never resolve
 * to a Moment Circuit account, or the reverse).
 */
export function accountFor(platform: PlatformKey, brand: string | undefined, env: NodeJS.ProcessEnv = process.env): string {
  if (!brand?.trim()) throw new Error(`publish needs a brand (record.brand or --brand) to choose an account for ${platform}; refusing to pick one by platform alone`);
  const bk = brandKey(brand);
  const name = `BLOTATO_ACCOUNT_${bk}_${platform.toUpperCase()}`;
  const id = env[name]?.trim();
  if (!id) throw new Error(`no account mapping for brand "${brand}" on ${platform}: set ${name} to its Blotato account id (see \`mk accounts\`). Refusing to fall back to any other account`);
  const clash = Object.entries(env).filter(([k, v]) => /^BLOTATO_ACCOUNT_.+_[A-Z]+$/.test(k) && v?.trim() === id && !k.startsWith(`BLOTATO_ACCOUNT_${bk}_`));
  if (clash.length) throw new Error(`account ${id} is mapped for more than one brand (${[name, ...clash.map(([k]) => k)].join(', ')}); refusing to publish`);
  return id;
}

/**
 * Whether a record must carry the platforms' AI label. TikTok requires it for AI-generated
 * content showing realistic-looking scenes, YouTube for a realistic scene that didn't occur,
 * and Meta for photoreal video and realistic AI voice (CREATIVE_STRATEGY.md §1). Our candid
 * kitchen stills are exactly that, so ANY generated image or synthetic voice sets it, read from
 * the record's own asset provenance so no format can forget it.
 */
export function needsAiLabel(record: Pick<StudioRecord, 'assets' | 'posts'>): boolean {
  return (record.assets ?? []).some((a) => /^OpenAI /.test(a.provenance)) || Object.values(record.posts).some((p) => p.ai_voice);
}

export function buildTarget(post: PlatformPost, aiLabel = Boolean(post.ai_voice)): Record<string, unknown> {
  const t: Record<string, unknown> = { targetType: TARGET[post.platform] };
  if (post.platform === 'tiktok') {
    Object.assign(t, {
      privacyLevel: tiktokPrivacy(),
      disabledComments: false,
      disabledDuet: false,
      disabledStitch: false,
      isBrandedContent: false,
      isYourBrand: true,
      isAiGenerated: aiLabel,
    });
    if (post.kind === 'carousel') Object.assign(t, { autoAddMusic: true, imageCoverIndex: 0, ...(post.title ? { title: post.title.slice(0, 90) } : {}) });
    if (post.kind === 'video' && post.cover_ms !== undefined) t.videoCoverTimestamp = post.cover_ms;
  }
  if (post.platform === 'instagram' && post.kind === 'video') t.mediaType = 'reel';
  if (post.platform === 'youtube') Object.assign(t, { title: (post.title ?? post.text.split('\n')[0]!).slice(0, 100), privacyStatus: youtubePrivacy(), shouldNotifySubscribers: false, containsSyntheticMedia: aiLabel });
  if (post.platform === 'facebook') {
    const pageId = process.env.BLOTATO_FACEBOOK_PAGE_ID;
    if (!pageId) throw new Error('facebook needs BLOTATO_FACEBOOK_PAGE_ID');
    Object.assign(t, { pageId, ...(post.kind === 'video' ? { mediaType: 'reel' } : {}) });
  }
  if (post.platform === 'pinterest') {
    const boardId = process.env.BLOTATO_PINTEREST_BOARD_ID;
    if (!boardId) throw new Error('pinterest needs BLOTATO_PINTEREST_BOARD_ID');
    Object.assign(t, { boardId, title: (post.title ?? post.text.split('\n')[0]!).slice(0, 100) });
  }
  return t;
}

interface Submission {
  post: string;
  platform: PlatformKey;
  accountId: string;
  postSubmissionId: string;
  submittedAt: string;
  status: string;
  publicUrl?: string;
  errorMessage?: string;
  mediaUrls: string[];
}

export async function publishRun(runDir: string, opts: { live: boolean; only?: string[]; at?: string; brand?: string }): Promise<void> {
  // Refuse before credentials, provider reads, uploads, or transport writes.
  // The worker owns durable submissions and reconciliation; a local JSON
  // receipt written after POST cannot protect a lost successful response.
  if (opts.live) throw new Error('Lean live publication is disabled. Export the request, obtain exact owner approval, then use the existing durable worker. QA and automated critique do not authorize publication.');
  const dir = path.resolve(runDir);
  const record = JSON.parse(readFileSync(path.join(dir, 'record.json'), 'utf8')) as StudioRecord;
  if (!record.qa.passed) throw new Error(`${record.id}: QA did not pass; nothing is published. See ${path.join(dir, 'preview.html')}`);
  if (opts.brand && record.brand && brandKey(opts.brand) !== brandKey(record.brand)) {
    throw new Error(`Brand override conflicts with record.brand (${record.brand}). Create a separately reviewed record for another brand.`);
  }
  const brand = opts.brand ?? record.brand;
  if (!brand?.trim()) throw new Error('Publication request needs record.brand or --brand.');
  const wanted = (opts.only ?? DEFAULT_POSTS).filter((k) => record.posts[k]);
  const missing = (opts.only ?? []).filter((k) => !record.posts[k]);
  if (missing.length) throw new Error(`no such post in ${record.id}: ${missing.join(', ')} (has: ${Object.keys(record.posts).join(', ')})`);
  if (!wanted.length) throw new Error(`${record.id}: no posts selected for review.`);
  const bk = brandKey(brand);
  const request = await buildPublicationRequest(record, brand, wanted.map((k) => {
    const post = record.posts[k]!;
    return {
      key: k,
      post,
      provider: 'blotato' as const,
      workspaceId: process.env[`BLOTATO_WORKSPACE_${bk}`]?.trim() || null,
      accountId: accountFor(post.platform, brand),
      handle: process.env[`BLOTATO_HANDLE_${bk}_${post.platform.toUpperCase()}`]?.trim() || null,
      target: buildTarget(post, needsAiLabel(record)),
      mediaPaths: post.media,
    };
  }), opts.at, REPO_ROOT);
  const file = path.join(dir, 'publication-request.json');
  writeFileSync(file, JSON.stringify(request, null, 2));
  process.stdout.write(`DRY RUN · ${record.id} · ${wanted.length} posts · ${request.requestSha256}\n`);
  process.stdout.write(`Review request: ${file}. Owner approval and verified provider workspace/account/handle/time remain required. No publication queued or submitted.\n`);
}

export async function pollAll(ledgerFile: string, timeoutMs = 10 * 60_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const subs = JSON.parse(readFileSync(ledgerFile, 'utf8')) as Submission[];
    const open = subs.filter((s) => s.status === 'in-progress');
    for (const s of open) {
      const st = await api<{ status: string; publicUrl?: string; errorMessage?: string; scheduledTime?: string }>(`/posts/${s.postSubmissionId}`);
      Object.assign(s, { status: st.status, publicUrl: st.publicUrl, errorMessage: st.errorMessage });
    }
    writeFileSync(ledgerFile, JSON.stringify(subs, null, 2));
    if (!subs.some((s) => s.status === 'in-progress') || Date.now() > deadline) {
      for (const s of subs) process.stdout.write(`  ${s.post.padEnd(18)} ${s.status.padEnd(11)} ${s.publicUrl ?? s.errorMessage ?? ''}\n`);
      return;
    }
    await new Promise((r) => setTimeout(r, 10_000));
  }
}
