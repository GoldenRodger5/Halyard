/** The creative partner: one streamed answer, with ideas or a drawn plan beside it. docs/CREATOR.md. */
import 'server-only';
import { randomUUID } from 'node:crypto';
import Anthropic from '@anthropic-ai/sdk';
import { one, query } from '../db';
import { KINDS, LOOKS, TELLERS, VOICES } from './catalog';
import { ANSWER_SECONDS, filesIn, ideasSchema, planSchema, withFiles, type ChatMessage, type Shown } from './chatShapes';
import { APPS, PLATFORM_NAMES } from './contract';
import { readLinks } from './storage';
import { firstWords, readSaved } from './store';

export const MODEL = 'claude-opus-5-6';
/** Dollars per million tokens: in, out, read from cache, written to cache. Read December 29, 2026. */
const PRICE = { input: 4, output: 20, read: 0.2, write: 5 };
/** The chat stops for the month here, whatever credit is left. */
export const MONTH_USD = Number(process.env.HALYARD_CHAT_MONTH_USD) || 40;
const REMEMBERED = 40;
/** The server gives a function 300 seconds. Claude is cut off before that, so the cost and the reason still get written. */
const GIVE_UP_MS = 270_000;

export type ChatEvent =
  | { type: 'chat'; id: string } | { type: 'text'; text: string } | { type: 'drawing'; what: Shown['what'] } | { type: 'looking' }
  | { type: 'done'; message: ChatMessage } | { type: 'error'; message: string };

const GUIDE = `You are the creative partner inside a private tool where one person makes social media posts for their apps. You think up ideas with them, shape one into a plan, and the tool makes it: films in almost any animation style, carousels, pictures, comics, text posts. They write quickly and with typos; read for what they mean.

How to be useful
- Work it out together, the way a friend who makes films would over coffee. React to what they said, say what you are thinking and why, and ask what you want to know.
- Talk first when you do not yet know what they want: say what you hear in it, offer a first thought of your own, and ask one or two easy questions about them, the app or the feeling they are after. Make each question specific and quick to answer, such as "Is this you laughing at yourself, or more of a sad little moment?" Never send a list of questions, and never ask what they already told you or what you can decide well yourself. One round of this is usually enough, then show something.
- When you know roughly what they are after, or they ask for ideas, call pitch_ideas with three to five ideas that differ in style, in kind of post and in tone, not three versions of one thought. Include one they would not have thought of.
- When one idea is clear, call show_plan. When they ask for a change, call show_plan again with the whole new plan.
- If they say to just make it, pick for me, or anything like that, do not ask first. Choose, show it, and say what you chose.
- Always write to them before you call pitch_ideas or show_plan, in the same reply. Nothing you write after the call reaches them, and cards or a plan with no words feel cold. In two to five short sentences, say how you got there: what in their message led to it, which idea you would pick and why, or what you changed and what that does to the post. If you changed something they did not ask for, say so. Then end with one real question that moves it forward, such as which one feels like them or whether the ending is too sad.
- Talk like a person: warm, quick, plain everyday words, short sentences. No film or marketing jargon without saying what it means. No headings and no lists in the text, and do not repeat what the cards or the plan already show. No dashes as punctuation and no hype words.

Freedom
- The lists of looks and kinds below are starting points, never the limit. Invent looks and formats: materials, printing methods, toys, film eras, crafts, instruments, camera habits, and mixes of two of them. Describe a look so that someone could build it: what things are made of, the light, the colors, how it moves, what the camera does, what it sounds like.
- Do not fall back on the same few habits, such as talking food or one cartoon style. If they liked something before, build on why it worked, not on how it looked.

What good means
- One idea per post. The first second already shows something happening, and it makes sense with the sound off.
- The end pays off the beginning, or loops into it.
- Dialogue sounds like people. Comedy comes from character and timing.
- Upright films are 1080 by 1920, and words stay clear of the search bar on top and the buttons and caption below.
- Only true things about an app. Real features only. A fact needs a source that can be checked.
- Each platform gets its own caption and rhythm.

Other people's work
- If they name an existing film, show, game, artist or character, keep what they like about it (the feeling, the craft, the movement) and make everything else new: characters, world, story, music. Say so in one friendly sentence and fill in "original" in the plan. Never put the name in "words" or "style".
- Do not imitate a real person's face or voice.

What it costs
- Everything is built from their Claude plan with no extra cost, and takes from half an hour to a few hours. Paid video models are not switched on, so do not offer them.

Drawings
- Give each scene in a plan a small drawing: one <svg viewBox="0 0 90 160"> with flat filled shapes, at most about 1200 characters, no text, no gradients unless they matter, showing what is in the frame, where it is and the colors of the look. Keep characters the same from scene to scene. Four to six scenes for a film, one for a picture, one per page for a carousel.

You cannot post anything, see numbers or watch films. If they ask for that, say which page does it: Make shows work in progress, Library keeps everything, Posts is where finished work is approved.`;

const str = (description: string) => ({ type: 'string' as const, description });
const TOOLS = [
  { name: 'pitch_ideas', description: 'Show idea cards to choose from. Use when you know roughly what they are after, or they ask for ideas. Write to them first, in the same reply.', eager_input_streaming: true, input_schema: { type: 'object' as const, required: ['ideas'], properties: { ideas: { type: 'array', items: { type: 'object', required: ['title', 'pitch', 'style', 'kind'], properties: {
    title: str('Two to six words'), pitch: str('What happens, in two or three sentences, starting with the first second'), style: str('The look, buildable, in one sentence'), kind: str('A kind id from the list, or a few words for a new kind'), seconds: { type: 'number' }, why: str('Why someone would stop or share, in one short sentence') } } } } } },
  { name: 'show_plan', description: 'Show one plan with drawn scenes and a button that makes it. Send the whole plan every time. Write to them first, in the same reply.', eager_input_streaming: true, input_schema: { type: 'object' as const, required: ['title', 'platforms', 'kind', 'style', 'words', 'scenes'], properties: {
    title: str('Two to six words'), app: str('App id, or leave out for none'), platforms: { type: 'array', items: { type: 'string', enum: Object.keys(PLATFORM_NAMES) } }, kind: str('A kind id from the list, or a few words for a new kind'), seconds: { type: 'number', description: '4 to 180, films only' },
    look: str('A look id or the exact name of a saved style, only when starting from one'), style: str('The whole look in words: materials, light, color, movement, camera, sound. Under 150 words'), words: str('Everything the maker needs that the scenes do not say: the idea, the characters, tone, script notes, what must stay true'),
    voice: str('Films only. Who tells it: a voice id from the list, with a colon and how it should sound if that matters, such as "am_onyx: tired, almost whispering"'),
    scenes: { type: 'array', items: { type: 'object', required: ['shows', 'drawing'], properties: { time: str('Such as 0 to 2 s'), shows: str('What we see'), says: str('Words spoken or on screen'), drawing: str('The SVG') } } },
    original: { type: 'object', required: ['asked', 'made'], properties: { asked: str('What existing work they named'), made: str('What is new instead') } } } } },
];

let notes: { at: number; text: string } | null = null;
/** Private notes about the apps and the owner's taste, kept in storage because this repository is public. */
async function privateNotes(): Promise<string> {
  if (notes && Date.now() - notes.at < 600_000) return notes.text;
  try {
    const link = (await readLinks(['kits/chat-notes.md'])).get('kits/chat-notes.md');
    const text = link ? (await (await fetch(link, { signal: AbortSignal.timeout(8000) })).text()).slice(0, 40_000) : '';
    notes = { at: Date.now(), text };
    return text;
  } catch { return ''; }
}

async function system(): Promise<string> {
  const [mine, own] = await Promise.all([readSaved(), privateNotes()]);
  const list = (k: string) => mine.filter((s) => s.kind === k).slice(0, 40).map((s) => `- ${s.name}: ${(s.body.words || s.body.card?.line || '').slice(0, 240)}`).join('\n');
  return [GUIDE,
    `Apps (id: name, line)\n${Object.entries(APPS).map(([id, a]) => `- ${id}: ${a.name}, ${a.line}`).join('\n')}`,
    `Looks to start from (id: name, line)\n${LOOKS.map((l) => `- ${l.id}: ${l.name}, ${l.line}`).join('\n')}`,
    `Kinds of post (id: name, line)\n${KINDS.filter((k) => k.id !== 'other').map((k) => `- ${k.id}: ${k.name}, ${k.line}`).join('\n')}`,
    `Voices for a film (id: who)\n${[...TELLERS, ...VOICES].map((v) => `- ${v.id}: ${v.name}. ${v.line}`).join('\n')}`,
    ...(['style', 'character', 'idea', 'prompt'] as const).map((k) => [k, list(k)]).filter(([, t]) => t).map(([k, t]) => `Their saved ${k}s\n${t}`),
    ...(own ? [`Private notes\n${own}`] : [])].join('\n\n');
}

/** A question newer than this with nothing after it is still being answered. */
const UNANSWERED = `role = 'user' and created_at > now() - make_interval(secs => ${ANSWER_SECONDS})`;
export const readChats = () => query<{ id: string; title: string; busy: boolean }>(
  `select c.id, c.title, coalesce((select ${UNANSWERED} from creator_messages m where m.chat_id = c.id order by m.id desc limit 1), false) as busy
     from creator_chats c order by c.updated_at desc limit 60`);
export async function readChat(id: string): Promise<{ title: string; messages: ChatMessage[]; waiting: boolean } | null> {
  const chat = await one<{ title: string }>('select title from creator_chats where id = $1', [id]);
  if (!chat) return null;
  const messages = await query<ChatMessage>('select id::int as id, role, body, plan as shown from creator_messages where chat_id = $1 order by id', [id]);
  const last = await one<{ waiting: boolean }>(`select ${UNANSWERED} as waiting from creator_messages where chat_id = $1 order by id desc limit 1`, [id]);
  return { title: chat.title, messages, waiting: last?.waiting ?? false };
}

/** What was on screen goes back as part of the next message, without the drawings. */
const onScreen = (s: Shown) => JSON.stringify(s.what === 'plan' ? { ...s, scenes: s.scenes.map((x) => ({ time: x.time, shows: x.shows, says: x.says })) } : s);
function history(messages: ChatMessage[]): Anthropic.Beta.BetaMessageParam[] {
  const out: Anthropic.Beta.BetaMessageParam[] = [];
  messages.forEach((m, i) => {
    const before = messages[i - 1];
    if (m.role === 'assistant') out.push({ role: 'assistant', content: m.body || '(Shown on screen.)' });
    else out.push({ role: 'user', content: before?.shown ? [{ type: 'text', text: `[On screen now, shown by you: ${onScreen(before.shown)}]` }, { type: 'text', text: m.body }] : m.body });
  });
  return out;
}

/** Questions that got an answer, and their answers. One that failed or was lost is left out of what Claude reads. */
const answered = (messages: ChatMessage[]) => messages.filter((m, i) => (m.role === 'user'
  ? messages[i + 1]?.role === 'assistant' && messages[i + 1]!.shown?.what !== 'failed'
  : m.shown?.what !== 'failed'));

export async function* say(input: { chatId: string | null; text: string; files: string[] }, client = new Anthropic({ maxRetries: 1 })): AsyncGenerator<ChatEvent> {
  const spent = await one<{ usd: number }>(`select coalesce(sum(cost_usd), 0)::float8 as usd from agent_runs where agent_id = 'creator-chat' and started_at >= date_trunc('month', now())`);
  if ((spent?.usd ?? 0) >= MONTH_USD) return yield { type: 'error', message: `The chat has used its $${MONTH_USD} for this month. Make still works, and the chat is back on the 1st.` };
  // The page names a new chat itself, so it can find the answer again even if it never hears back.
  const chatId = input.chatId ?? randomUUID();
  await query('insert into creator_chats (id, title) values ($1, $2) on conflict (id) do nothing', [chatId, firstWords(input.text)]);
  const before = (await readChat(chatId))!;
  if (before.waiting) return yield { type: 'error', message: 'Still working on your last message. Give it a moment.' };
  yield { type: 'chat', id: chatId };
  const past = answered(before.messages).slice(-REMEMBERED);
  while (past[0]?.role === 'assistant') past.shift();
  const body = withFiles(input.text, input.files);
  // The question is kept at once, so a page that was closed shows it, and that it is being worked on.
  await query(`insert into creator_messages (chat_id, role, body) values ($1, 'user', $2)`, [chatId, body]);
  await query('update creator_chats set updated_at = now() where id = $1', [chatId]);
  let text = '', shown: Shown | null = null, cost = 0, failed: string | null = null;
  const started = Date.now(), giveUp = AbortSignal.timeout(GIVE_UP_MS);
  try {
    // Pictures from earlier in the talk come along, so "like the first one" still means something.
    const pictures = [...new Set([...filesIn(past), ...input.files])].filter((f) => /\.(jpe?g|png|webp|gif)$/i.test(f)).slice(-5);
    const [rules, links] = await Promise.all([system(), readLinks(pictures.map((p) => `uploads/${p}`))]);
    const seen = past.at(-1)?.shown;
    const messages: Anthropic.Beta.BetaMessageParam[] = [...history(past), { role: 'user', content: [
      ...[...links.values()].map((url) => ({ type: 'image' as const, source: { type: 'url' as const, url } })),
      ...(seen ? [{ type: 'text' as const, text: `[On screen now, shown by you: ${onScreen(seen)}]` }] : []), { type: 'text', text: body },
    ] }];
    for (let turn = 0; turn < 3; turn += 1) {
      const stream = client.beta.messages.stream({
        model: MODEL, max_tokens: 32_000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', output_config: { effort: 'medium' }, cache_control: { type: 'ephemeral' },
        system: [{ type: 'text', text: rules, cache_control: { type: 'ephemeral' } }], messages,
        // Search is called directly, not from code Claude writes: the API refuses that together with one tool at a time.
        tools: [...TOOLS, { type: 'web_search_20260318', name: 'web_search', max_uses: 3, allowed_callers: ['direct'] }], tool_choice: { type: 'auto', disable_parallel_tool_use: true },
      }, { signal: giveUp });
      for await (const e of stream) {
        if (e.type === 'content_block_start' && e.content_block.type === 'tool_use') yield { type: 'drawing', what: e.content_block.name === 'show_plan' ? 'plan' : 'ideas' };
        else if (e.type === 'content_block_start' && e.content_block.type === 'server_tool_use') yield { type: 'looking' };
        else if (e.type === 'content_block_start' && e.content_block.type === 'text' && text) { text += '\n\n'; yield { type: 'text', text: '\n\n' }; }
        else if (e.type === 'content_block_delta' && e.delta.type === 'text_delta') { text += e.delta.text; yield { type: 'text', text: e.delta.text }; }
      }
      const m = await stream.finalMessage(), u = m.usage;
      cost += (u.input_tokens * PRICE.input + u.output_tokens * PRICE.output + (u.cache_read_input_tokens ?? 0) * PRICE.read + (u.cache_creation_input_tokens ?? 0) * PRICE.write) / 1e6 + (u.server_tool_use?.web_search_requests ?? 0) * 0.01;
      if (m.stop_reason === 'pause_turn') { messages.push({ role: 'assistant', content: m.content }); continue; }
      const call = m.content.find((b) => b.type === 'tool_use');
      if (call && m.stop_reason === 'tool_use') {
        const ideas = call.name === 'pitch_ideas' ? ideasSchema.safeParse(call.input) : null, plan = call.name === 'show_plan' ? planSchema.safeParse(call.input) : null;
        shown = ideas?.success ? { what: 'ideas', ...ideas.data } : plan?.success ? { what: 'plan', ...plan.data } : null;
        if (!shown) {
          // Where it did not fit, never what it said.
          console.error('creator chat shape', call.name, (ideas ?? plan)?.error?.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
          failed = 'That came out garbled. Say it again and it will redo it.';
        }
      } else if (m.stop_reason === 'refusal') failed = 'Claude would not do that one. Try saying it another way.';
      else if (m.stop_reason === 'max_tokens') failed = 'That got too long and was cut off. Ask for fewer scenes.';
      break;
    }
  } catch (err) {
    failed = giveUp.aborted ? 'That took too long and was cut off. Ask for something a bit smaller.' : whatWentWrong(err);
    // Cut off before the bill came: count a full answer's worth, so the month's stop cannot be slipped past.
    if (giveUp.aborted) cost += (32_000 * PRICE.output) / 1e6;
  }
  await query(`insert into agent_runs (agent_id, agent_version, team, trigger, trigger_ref, input_ref, output_ref, status, cost_usd, started_at, completed_at, duration_ms)
    values ('creator-chat', 'v1', 'content', 'ui_action', $1, '{}'::jsonb, $2::jsonb, $3, $4, now() - make_interval(secs => $5 / 1000.0), now(), $5)`,
    [chatId, JSON.stringify({ model: MODEL }), failed ? 'failed' : 'succeeded', Number(cost.toFixed(6)), Date.now() - started]).catch(() => undefined);
  if (!text && !shown) { text = failed ?? 'Nothing came back. Try again.'; shown = { what: 'failed' }; failed = null; }
  const row = await one<{ id: number }>(`insert into creator_messages (chat_id, role, body, plan) values ($1, 'assistant', $2, $3) returning id::int as id`, [chatId, text, shown ? JSON.stringify(shown) : null]);
  await query('update creator_chats set updated_at = now() where id = $1', [chatId]);
  yield { type: 'done', message: { id: row!.id, role: 'assistant', body: text, shown } };
  if (failed) yield { type: 'error', message: failed };
}

function whatWentWrong(err: unknown): string {
  if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) return 'The chat is not connected to Claude yet. Make works without it.';
  if (err instanceof Anthropic.RateLimitError) return 'Claude is at its limit for a moment. Try again in a minute.';
  if (err instanceof Anthropic.BadRequestError && /credit balance/i.test(err.message)) return 'The chat has no Claude credit yet. Make works without it.';
  console.error('creator chat', err instanceof Error ? err.message : err);
  return 'The answer broke off. Try again.';
}

/**
 * Sends the events to the page while it is listening, and runs them to the end whether it is or not.
 * `done` is what the server waits for after the page has gone, so closing the phone never loses an answer.
 */
export function carryOn(events: AsyncIterable<ChatEvent>): { stream: ReadableStream<Uint8Array>; done: Promise<void> } {
  const encoder = new TextEncoder();
  const page: { out?: ReadableStreamDefaultController<Uint8Array> } = {};
  const stream = new ReadableStream<Uint8Array>({ start(c) { page.out = c; }, cancel() { delete page.out; } });
  const tell = (e: ChatEvent) => { try { page.out?.enqueue(encoder.encode(`${JSON.stringify(e)}\n`)); } catch { delete page.out; } };
  const done = (async () => {
    try { for await (const e of events) tell(e); }
    catch (err) { console.error('creator chat', err instanceof Error ? err.message : err); tell({ type: 'error', message: 'Something broke. Try again.' }); }
    try { page.out?.close(); } catch { /* the page already left */ }
  })();
  return { stream, done };
}
