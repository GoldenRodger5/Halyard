/** Reading and writing what was asked for, each version made of it, and what was saved. */
import 'server-only';
import { one, query } from '../db';
import { draftSchema, filesOf, narration, onlyWords, savedBody, toRequest, type Draft, type MakerRequest, type Narration, type Piece, type Saved, type SavedBody, type SavedKind, type Version } from './contract';
import { namedApp } from './hear';
import { kindOf } from './catalog';
import type { Took } from './timing';

const VERSION = `v.id, v.piece_id as "pieceId", v.n, v.state, v.request, v.status, v.plan, v.look_card as "lookCard", v.pictures, v.answer, v.result, v.problem, v.session_url as "sessionUrl",
  v.queued_at as "queuedAt", v.sent_at as "sentAt", v.heard_at as "heardAt", v.finished_at as "finishedAt", v.posted_at as "postedAt"`;
type Row = Version & { title: string; chatId: string | null };
/** Dates as text, so what the server renders and what the browser gets are the same. */
const plain = <T>(rows: T): T => JSON.parse(JSON.stringify(rows)) as T;

function pieces(rows: Row[]): Piece[] {
  const found = new Map<string, Piece>();
  for (const { title, chatId, ...v } of plain(rows)) {
    if (!found.has(v.pieceId)) found.set(v.pieceId, { id: v.pieceId, title, chatId, versions: [] });
    found.get(v.pieceId)!.versions.push(v);
  }
  return [...found.values()];
}
export const readPieces = async (limit = 200) => pieces(await query<Row>(
  `select p.title, p.chat_id as "chatId", ${VERSION} from (select * from creator_pieces where hidden_at is null order by created_at desc limit $1) p
     join creator_versions v on v.piece_id = p.id order by p.created_at desc, v.n desc`, [limit]));
export const readPiece = async (id: string) => pieces(await query<Row>(
  `select p.title, p.chat_id as "chatId", ${VERSION} from creator_pieces p join creator_versions v on v.piece_id = p.id where p.id = $1 and p.hidden_at is null order by v.n desc`, [id]))[0] ?? null;
/** How long the last ones really took, so the timer learns. */
export const readPast = async () => query<Took>(
  `select request->'draft'->>'kind' as kind, request->'draft'->>'look' as look, request->>'stop_after' as stop, jsonb_typeof(request->'redo') = 'array' as redo,
      (extract(epoch from finished_at - sent_at) / 60)::float8 as minutes
     from creator_versions where state = 'done' and answer is null and finished_at > sent_at order by finished_at desc limit 80`);
export const howManyRunning = async () => (await one<{ n: number }>(
  `select count(*)::int as n from creator_versions v join creator_pieces p on p.id = v.piece_id where v.state in ('waiting', 'sending', 'working') and p.hidden_at is null`))?.n ?? 0;

export const readSaved = async (kind?: SavedKind) => plain(await query<Saved>(
  'select id, kind, name, body, created_at as "createdAt" from creator_saved where $1::text is null or kind = $1 order by created_at desc limit 500', [kind ?? null]));

/** A title for the list until the maker gives a better one. */
export const firstWords = (words: string) => { const line = words.trim().split('\n')[0]!; return line.length <= 60 ? line : `${line.slice(0, 57).replace(/\s+\S*$/, '')}…`; };

async function withSaved(d: Draft): Promise<Partial<MakerRequest>> {
  const look = d.look?.startsWith('saved:') ? d.look.slice(6) : null;
  const ids = [...d.characters, ...(look ? [look] : [])];
  if (!ids.length) return {};
  const rows = await query<{ id: string; kind: string; name: string; body: SavedBody }>('select id, kind, name, body from creator_saved where id = any($1::uuid[])', [ids]);
  const style = rows.find((r) => r.id === look && r.kind === 'style');
  if (look && !style) throw new Error('That saved style is gone. Pick another one.');
  return {
    ...(style?.body.card ? { look_card: style.body.card } : style ? { look: [style.body.words, d.lookWords].filter(Boolean).join('\n'), look_words: null } : {}),
    characters: rows.filter((r) => r.kind === 'character').map((r) => ({ name: r.name, words: r.body.words, picture: r.body.picture?.startsWith('uploads/') ? `files/${r.body.picture.split('/').at(-1)}` : null })),
  };
}
const picturesOf = async (d: Draft) => (d.characters.length ? await query<{ p: string }>(`select body->>'picture' as p from creator_saved where id = any($1::uuid[]) and body->>'picture' like 'uploads/%'`, [d.characters]) : []).map((r) => r.p.slice('uploads/'.length));

/** Puts one more version in the line. The version number is taken in the insert, so two clicks make two versions, never a clash. */
async function add(pieceId: string, draft: Draft, extra: Partial<MakerRequest>): Promise<string> {
  const [saved, pictures] = await Promise.all([withSaved(draft), picturesOf(draft)]);
  const request = { ...toRequest(draft, pieceId, 0, { ...saved, ...extra }), draft, uploads: [...new Set([...filesOf(draft), ...draft.lookFiles, ...pictures])] };
  const [row] = await query<{ id: string }>(
    `insert into creator_versions (piece_id, n, request)
     select $1, m.n, $2::jsonb || jsonb_build_object('version', m.n, 'parent', case when m.n > 1 then 'v' || (m.n - 1) end)
       from (select coalesce(max(n), 0) + 1 as n from creator_versions where piece_id = $1) m returning id`, [pieceId, JSON.stringify(request)]);
  return row!.id;
}

export async function newPiece(input: unknown, chatId: string | null = null): Promise<{ id: string } | { problem: string }> {
  const d = draftSchema.safeParse(input);
  if (!d.success) return { problem: d.error.issues[0]!.message };
  if (d.data.only) d.data = onlyWords(d.data);
  if (d.data.kind === 'other' && !d.data.kindWords) return { problem: 'Say what kind of post it is.' };
  if (d.data.see === 'look' && !d.data.look && !d.data.lookWords && !d.data.lookFiles.length) return { problem: 'Describe the style you want to see first.' };
  if (d.data.voice === 'mine' && !d.data.voiceFile) return { problem: 'Add your recording, or pick another voice.' };
  const [piece] = await query<{ id: string }>('insert into creator_pieces (title, chat_id) values ($1, $2) returning id', [d.data.title || firstWords(d.data.words), chatId]);
  try { await add(piece!.id, d.data, {}); } catch (err) { await query('delete from creator_pieces where id = $1', [piece!.id]); throw err; }
  return { id: piece!.id };
}

/** The next version: a change in words, single scenes to redo, an edited plan, or simply the next stage. */
export async function nextVersion(pieceId: string, change: { changes?: string; redo?: number[]; scenes?: Draft['scenes']; see?: Draft['see']; voice?: Narration }): Promise<{ id: string } | { problem: string }> {
  const piece = await readPiece(pieceId);
  const last = piece?.versions[0];
  if (!last) return { problem: 'That one is gone.' };
  if (['waiting', 'sending', 'working'].includes(last.state)) return { problem: 'It is still being made. Stop it first, or wait for it.' };
  const redo = change.redo?.filter((n) => Number.isInteger(n) && n > 0 && n < 60) ?? [];
  // "Make it for PlantRant" changes the app itself, so the right kit comes along.
  const app = /\bfor\b/i.test(change.changes ?? '') ? namedApp(change.changes!) : undefined;
  const d = draftSchema.safeParse({ ...last.request.draft, ...(app ? { app } : {}), ...(change.voice ?? {}), ...(change.scenes ? { scenes: change.scenes } : {}), see: change.see ?? 'final' });
  if (!d.success) return { problem: d.error.issues[0]!.message };
  if (d.data.voice === 'mine' && !d.data.voiceFile) return { problem: 'Add your recording first.' };
  const told = change.voice ? narration(d.data) ?? 'Narration: pick whichever voice fits best.' : null;
  const words = [change.changes?.trim().slice(0, 4000), told && `Change the voice. ${told}`].filter(Boolean).join('\n\n') || null;
  if (!words && !redo.length && !change.scenes && !change.see) return { problem: 'Say what should change.' };
  // Whatever was still open on the older version no longer matters.
  await query(`update creator_versions set state = 'stopped', token_hash = null, finished_at = now() where piece_id = $1 and state in ('question', 'quiet')`, [pieceId]);
  return { id: await add(pieceId, d.data, { changes: words, redo: redo.length ? redo : null, plan: last.plan, look_card: last.lookCard ?? last.request.look_card }) };
}

/** An answer sends the same version again, with everything it had already made. */
export const answer = async (versionId: string, text: string) => (await query(
  `update creator_versions set state = 'waiting', queued_at = now(), answer = $2 where id = $1 and state = 'question' returning id`, [versionId, JSON.stringify({ text: text.trim().slice(0, 4000) })])).length > 0;
export const stop = async (versionId: string) => (await query(
  // The token stays, so the maker can hear that it should stop.
  `update creator_versions set state = 'stopped', finished_at = now(), problem = null where id = $1 and state in ('waiting', 'sending', 'working', 'question', 'quiet') returning id`, [versionId])).length > 0;
export const tryAgain = async (versionId: string) => (await query(
  `update creator_versions set state = 'waiting', queued_at = now(), finished_at = null, problem = null, token_hash = null
    where id = $1 and state in ('failed', 'quiet', 'stopped') and n = (select max(n) from creator_versions x where x.piece_id = creator_versions.piece_id) returning id`, [versionId])).length > 0;

export async function save(kind: SavedKind, name: string, body: unknown): Promise<Saved | { problem: string }> {
  const b = savedBody.safeParse(body), title = name.trim().slice(0, 80);
  if (!title) return { problem: 'Give it a name.' };
  if (!b.success) return { problem: b.error.issues[0]!.message };
  const [row] = await query<Saved>('insert into creator_saved (kind, name, body) values ($1, $2, $3) returning id, kind, name, body, created_at as "createdAt"', [kind, title, JSON.stringify(b.data)]);
  return plain(row!);
}

/** Puts a finished piece on the Posts page, held back until it is approved there. */
export async function toPosts(v: Version, title: string, platform: string, at: string, urls: string[], text: { title?: string; caption: string; comment?: string }): Promise<string | null> {
  const account = await one<{ id: string }>('select provider_account_id as id from publishing_accounts where brand = $1 and platform = $2 and active order by id limit 1', [v.request.app, platform]);
  if (!account) return 'no account';
  const key = `creator:${v.id}:${platform}`;
  const [row] = await query<{ n: number }>('select publishing_enqueue($1::jsonb) as n', [JSON.stringify([{
    key, accountId: account.id, caption: text.caption, title: text.title ?? title, mediaUrls: urls, plannedAt: at, category: v.request.draft.kindWords || kindOf(v.request.draft.kind).name, pinComment: text.comment, assetId: v.id,
  }])]);
  if (!row!.n) return 'already sent';
  await query(`select publishing_annotate(jsonb_build_array(jsonb_build_object('id', id, 'approval', 'pending'))) from publishing_placements where placement_key = $1`, [key]);
  await query('update creator_versions set posted_at = now() where id = $1', [v.id]);
  return null;
}
