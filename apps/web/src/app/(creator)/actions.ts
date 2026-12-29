'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { randomUUID } from 'node:crypto';
import { mediaOf, PLATFORM_NAMES, rowFor, RUNNING, SAVED_KINDS, type Narration, type Platform, type SavedKind } from '@/lib/creator/contract';
import { connectMaker, sendNext } from '@/lib/creator/maker';
import { publish, uploadLink } from '@/lib/creator/storage';
import * as store from '@/lib/creator/store';
import { query } from '@/lib/db';
import { requireReviewer } from '@/lib/reviewKey';

const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
type Made = { id: string } | { problem: string };

/** The address this visit came to, which is where the maker reports back. */
async function here(): Promise<string> {
  const h = await headers(), host = h.get('host') ?? '';
  return `${/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ? 'http' : 'https'}://${host}`;
}

export async function create(draft: unknown, chatId: string | null = null): Promise<Made> {
  await requireReviewer();
  const made = await store.newPiece(draft, chatId && UUID.test(chatId) ? chatId : null);
  if ('id' in made) await sendNext(await here());
  return made;
}

export async function change(pieceId: string, what: { changes?: string; redo?: number[]; see?: 'rough' | 'plan' | 'final'; voice?: Narration }): Promise<Made> {
  await requireReviewer();
  if (!UUID.test(pieceId)) return { problem: 'That one is gone.' };
  const made = await store.nextVersion(pieceId, { changes: what.changes === undefined ? undefined : String(what.changes), redo: what.redo, see: what.see, voice: what.voice && { voice: what.voice.voice, voiceWords: what.voice.voiceWords, voiceFile: what.voice.voiceFile } });
  if ('id' in made) await sendNext(await here());
  return made;
}

/** Answers a question, or stops or restarts one version. */
export async function tell(versionId: string, what: 'answer' | 'stop' | 'again', text = ''): Promise<boolean> {
  await requireReviewer();
  if (!UUID.test(versionId) || (what === 'answer' && !String(text).trim())) return false;
  const ok = what === 'answer' ? await store.answer(versionId, String(text)) : what === 'stop' ? await store.stop(versionId) : await store.tryAgain(versionId);
  if (ok) await sendNext(await here());
  return ok;
}

/** Moves the line on while someone is looking. */
export async function tick(): Promise<void> {
  await requireReviewer();
  await sendNext(await here());
}

export async function saveThing(kind: SavedKind, name: string, body: unknown): Promise<Made> {
  await requireReviewer();
  if (!SAVED_KINDS.includes(kind)) return { problem: 'That cannot be saved.' };
  return store.save(kind, String(name), body);
}

export async function forget(what: 'saved' | 'piece' | 'chat', id: string): Promise<void> {
  await requireReviewer();
  if (!UUID.test(id)) return;
  if (what === 'saved') await query('delete from creator_saved where id = $1', [id]);
  else if (what === 'chat') await query('delete from creator_chats where id = $1', [id]);
  else {
    await query('update creator_pieces set hidden_at = now() where id = $1', [id]);
    await query('update creator_versions set state = \'stopped\', finished_at = now() where piece_id = $1 and state = any($2)', [id, [...RUNNING, 'question', 'quiet']]);
  }
}

const TYPES = /\.(jpe?g|png|webp|gif|heic|mp4|mov|webm|mp3|m4a|wav|pdf)$/i;
/** A link the browser sends one picture, film or sound to. */
export async function askUpload(name: string): Promise<{ path: string; url: string } | { problem: string }> {
  await requireReviewer();
  const clean = String(name).normalize('NFKD').replace(/[^\w.-]+/g, '-').replace(/^[.-]+/, '').slice(-60);
  if (!TYPES.test(clean)) return { problem: 'Add a picture, a video, a sound or a PDF.' };
  const path = `${randomUUID().slice(0, 8)}-${clean.replace(/^[^a-zA-Z0-9]+/, '')}`;
  return { path, url: await uploadLink(`uploads/${path}`) };
}

/** Puts a finished version on the Posts page for each place it was made for. Nothing goes out until it is approved there. */
export async function sendToPosts(versionId: string, pieceId: string, at: string): Promise<{ done: string[]; problem?: string }> {
  await requireReviewer();
  const piece = UUID.test(pieceId) ? await store.readPiece(pieceId) : null, v = piece?.versions.find((x) => x.id === versionId);
  const when = new Date(at);
  if (!piece || !v?.result || v.state !== 'done') return { done: [], problem: 'That one is not finished.' };
  if (!v.request.app) return { done: [], problem: 'It was made without an app, so it has no account to post from. Download it instead.' };
  if (Number.isNaN(when.getTime()) || when.getTime() < Date.now()) return { done: [], problem: 'Pick a time that is still ahead.' };
  const done: string[] = [], not: Platform[] = [], links = new Map<string, string>();
  for (const platform of v.request.platforms) {
    const row = rowFor(v.result, platform), files = mediaOf(row);
    for (const f of files) if (!links.has(f)) links.set(f, await publish(`versions/${v.id}/${f}`, `creator/${v.id}/${f}`));
    const why = await store.toPosts(v, piece.title, platform, when.toISOString(), files.map((f) => links.get(f)!), { title: row.title ?? undefined, caption: row.caption ?? row.text ?? '', comment: row.comment ?? undefined });
    (why === null ? done : not).push(platform);
  }
  return { done, problem: not.length ? `Not added for ${not.map((x) => PLATFORM_NAMES[x]).join(', ')}: there is no account for it, or it was already sent.` : undefined };
}

export async function connect(_: { problem?: string; done?: boolean }, formData: FormData): Promise<{ problem?: string; done?: boolean }> {
  await requireReviewer();
  const problem = await connectMaker(String(formData.get('url') ?? '').trim(), String(formData.get('token') ?? '').trim());
  if (problem) return { problem };
  await sendNext(await here());
  // Every page that still says "not connected" is out of date now.
  revalidatePath('/', 'layout');
  return { done: true };
}
