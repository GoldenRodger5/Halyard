import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type pg from 'pg';
import { createIsolatedPool, databaseAvailable } from '../../../../../packages/db/src/__tests__/testDb.js';

let db: pg.Pool;
vi.mock('server-only', () => ({}));
vi.mock('../db', () => { const query = async (sql: string, p: unknown[] = []) => (await db.query(sql, p)).rows; return { query, one: async (s: string, p: unknown[] = []) => (await query(s, p))[0] ?? null }; });

import { STARTERS } from './catalog';
import { drawingUrl, filesIn, planSchema, planToDraft, splitFiles, withFiles } from './chatShapes';
import { draftSchema, EMPTY_DRAFT, freshUrl, planSchema as makerPlan, resultSchema, toRequest, type Draft } from './contract';
import { hear as listen, saidSeconds } from './hear';
import { expected, minutesLeft, sayMinutes, type Took } from './timing';
import { AT_ONCE, connectMaker, finish, handover, hear, jobFor, sendNext } from './maker';
import { carryOn, readChat, say } from './chat';
import * as store from './store';

const FIRE = 'https://api.anthropic.com/v1/claude_code/routines/trig_abc/fire';
const draft = (x: Partial<Draft> = {}): Draft => ({ ...EMPTY_DRAFT, app: 'recipefix', words: 'The big pan finds out about the small pan', ...x });

describe('what the maker is asked for', () => {
  it('takes any style and any kind of post in plain words', () => {
    const r = toRequest(draftSchema.parse(draft({ kind: 'other', kindWords: 'a weather report for my fridge', lookWords: 'candle-lit paper theatre' })), 'p', 1);
    expect(r).toMatchObject({ kind: 'a weather report for my fridge', look: 'candle-lit paper theatre', look_words: null, spend_limit: 0, stop_after: 'rough' });
    expect(toRequest(draftSchema.parse(draft({ look: 'felt', lookWords: 'at night', see: 'look' })), 'p', 1)).toMatchObject({ look: 'felt', look_words: 'at night', new_look: true, stop_after: 'look' });
    // A look or kind only this page knows travels as a description; one the skill knows travels as its id.
    expect(toRequest(draftSchema.parse(draft({ look: 'watercolor', lookWords: 'in the rain', kind: 'carousel' })), 'p', 1)).toMatchObject({ look: 'Watercolor storybook: Paint that spreads as you watch. in the rain', kind: 'carousel', platforms: ['tiktok', 'instagram-carousel', 'youtube'] });
  });
  it('says who tells it in plain words, and brings a recording along', () => {
    const words = (x: Partial<Draft>) => toRequest(draftSchema.parse(draft(x)), 'p', 1);
    expect(words({}).words).toBe('The big pan finds out about the small pan');
    expect(words({ voice: 'bm_george', voiceWords: 'whisper the end' }).words).toMatch(/Narration: a calm British man, the free Kokoro voice bm_george\. The owner says about it: whisper the end/);
    expect(words({ voice: 'none' }).words).toMatch('No voice at all');
    expect(words({ voice: 'mine', voiceFile: '0a1b2c3d-me.m4a' })).toMatchObject({ files: ['files/0a1b2c3d-me.m4a'], words: expect.stringContaining('files/0a1b2c3d-me.m4a') });
    expect(words({ kind: 'picture', voice: 'bm_george' }).words).not.toMatch('Narration');
    expect(draftSchema.safeParse(draft({ voice: 'morgan-freeman' })).success).toBe(false);
    const p = { title: 'T', platforms: ['x'], kind: 'story', style: 's', words: 'long enough', scenes: [] };
    expect(planToDraft(planSchema.parse({ ...p, voice: 'am_onyx: tired' }))).toMatchObject({ voice: 'am_onyx', voiceWords: 'tired' });
    expect(planToDraft(planSchema.parse({ ...p, voice: 'an old sailor' }))).toMatchObject({ voice: 'auto', voiceWords: 'an old sailor' });
  });
  it('counts down, follows the real pace, and admits it when time is up', () => {
    const at = (min: number) => new Date(min * 60_000).toISOString(), v = (percent: number, heard: number, more = {}) => ({ status: { state: 'working' as const, percent, ...more }, sentAt: at(0), heardAt: at(heard) });
    const left = (x: ReturnType<typeof v>, now: number) => minutesLeft(x, 60, now * 60_000);
    expect(left(v(1, 0), 0)).toBeCloseTo(60, 0);
    expect(left(v(20, 10), 15)!).toBeLessThan(left(v(20, 10), 11)!);
    expect(left(v(90, 60), 60)!).toBeLessThan(10);
    expect(left(v(50, 120), 120)!).toBeGreaterThan(60);
    expect(left(v(95, 58), 90)).toBeNull();
    expect(left(v(20, 10, { minutes_left: 5 }), 12)).toBeCloseTo(3);
    const r = { request: toRequest(draft({ look: 'clay', see: 'final' }), 'p', 1) as never, lookCard: null } as { request: never; lookCard: null };
    Object.assign(r.request, { draft: draft({ look: 'clay' }) });
    const took: Took = { kind: 'video', look: 'clay', stop: null, redo: false, minutes: 80 };
    expect(expected(r, [])).toEqual({ minutes: 45, learned: false });
    expect(expected(r, [took, { ...took, minutes: 90 }, { ...took, minutes: 85 }])).toEqual({ minutes: 85, learned: true });
    expect([0.2, 9.2, 42, 61].map(sayMinutes)).toEqual(['1 minute', '10 minutes', '45 minutes', '1 h 5 min']);
  });
  it('reads the plan the skill writes', () => {
    expect(makerPlan.parse({ idea: 'x', cost: 'Nothing', scenes: [{ n: 1, seconds: 2.5, see: 'A door', hear: 'Knock' }, { n: 2, seconds: 3, see: 'Nobody' }] }).scenes)
      .toEqual([{ time: '0 to 2.5 s', shows: 'A door', says: 'Knock' }, { time: '2.5 to 5.5 s', shows: 'Nobody' }]);
  });
  it('refuses paths that climb out of the folder, and never lets a price in', () => {
    for (const bad of ['../x.png', '/etc/x', 'a/../b.png', '.env', 'a/.git/x']) expect(resultSchema.safeParse({ files: [{ platform: 'x', path: bad }] }).success, bad).toBe(false);
    expect(toRequest(draftSchema.parse({ ...draft(), spend_limit: 50 }), 'p', 1).spend_limit).toBe(0);
  });
  it('makes a request out of a plan the chat invented, and out of every starting point', () => {
    const plan = planSchema.parse({ title: 'The sail thief', app: null, platforms: ['tiktok', 'myspace'], kind: 'opera for two spoons', seconds: 500, look: 'made-up-look', style: 'Stitched canvas at dawn', words: 'A kid steals a sail', scenes: [{ shows: 'The sail opens', drawing: '<svg/>' }] });
    const d = draftSchema.parse(planToDraft(plan));
    expect(d).toMatchObject({ title: 'The sail thief', kind: 'other', kindWords: 'opera for two spoons', platforms: ['tiktok'], seconds: 180, look: null, lookWords: 'Stitched canvas at dawn' });
    expect(d.scenes[0]).not.toHaveProperty('drawing');
    expect(drawingUrl('<img src=x onerror=1>')).toBeNull();
    const long = planSchema.parse({ ...plan, style: 'dawn light. '.repeat(150) });
    expect(draftSchema.parse(planToDraft(long)).lookWords.length).toBeGreaterThan(1700);
    const said = withFiles('Like this one', ['0a1b2c3d-moth.png', '0a1b2c3e-hat.jpg']);
    expect(splitFiles(said)).toEqual({ words: 'Like this one', files: ['0a1b2c3d-moth.png', '0a1b2c3e-hat.jpg'] });
    expect(filesIn([{ id: 1, role: 'user', body: said, shown: null }, { id: 2, role: 'user', body: 'ok', shown: null }])).toHaveLength(2);
    for (const s of STARTERS) expect(draftSchema.safeParse({ ...EMPTY_DRAFT, ...s.draft }).success, s.id).toBe(true);
  });
});

describe.skipIf(!(await databaseAvailable()))('the making line', () => {
  let fires: Array<{ url: string; text: string; auth: string }>, answer: () => Response, stored: Set<string>;
  beforeAll(async () => { db = await createIsolatedPool('creator', 6); });
  afterAll(async () => { await db?.end(); });
  beforeEach(async () => {
    fires = []; stored = new Set(); answer = () => Response.json({ claude_code_session_url: 'https://claude.ai/code/session_1' });
    process.env.TOKEN_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString('base64'); process.env.SUPABASE_URL = 'http://localhost:9'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      if (String(url).startsWith('https://api.anthropic.com')) { fires.push({ url: String(url), text: JSON.parse(String(init.body)).text, auth: (init.headers as Record<string, string>).authorization! }); return answer(); }
      const { paths } = JSON.parse(String(init.body)) as { paths: string[] };
      return Response.json(paths.map((p) => ({ path: p, signedURL: stored.has(p) ? `/x/${p}` : null, error: stored.has(p) ? null : 'gone' })));
    });
    await db.query(`delete from creator_pieces; delete from creator_saved; update creator_maker set url = null, sealed_token = null, pause_until = null`);
  });
  afterEach(() => vi.unstubAllGlobals());
  const connect = () => connectMaker(FIRE, `sk-ant-oat01-${'x'.repeat(30)}`);
  const piece = async (x: Partial<Draft> = {}) => { const m = await store.newPiece(draft(x)); if (!('id' in m)) throw new Error(m.problem); return m.id; };
  const top = async (id: string) => (await store.readPiece(id))!.versions[0]!;
  const tokenOf = (i: number) => `Bearer ${/token: (\S+)/.exec(fires[i]!.text)![1]}`;

  it('asks the chat for one tool at a time, with a search the API allows beside that', async () => {
    const asked: Array<{ tools: Array<Record<string, unknown>>; tool_choice: unknown }> = [];
    const usage = { input_tokens: 1, output_tokens: 1 }, content = [{ type: 'text', text: 'Hello.' }];
    const stream = (body: (typeof asked)[number]) => {
      asked.push(body);
      return { async *[Symbol.asyncIterator]() { yield { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Hello.' } }; }, finalMessage: async () => ({ usage, content, stop_reason: 'end_turn' }) };
    };
    const events: string[] = [];
    for await (const e of say({ chatId: null, text: 'hi', files: [] }, { beta: { messages: { stream } } } as never)) events.push(e.type);
    expect(events).toEqual(['chat', 'text', 'done']);
    expect(asked[0]!.tool_choice).toEqual({ type: 'auto', disable_parallel_tool_use: true });
    // Without `direct`, the newer search tools run from code, and the API answers 400 to every message.
    expect(asked[0]!.tools.find((t) => t.name === 'web_search')).toMatchObject({ allowed_callers: ['direct'] });
  });

  it('finishes and saves an answer after the page has gone, and shows the wait in the meantime', async () => {
    const usage = { input_tokens: 1, output_tokens: 1 }, content = [{ type: 'text', text: 'Done.' }];
    let finishUp!: () => void;
    const held = new Promise<void>((r) => { finishUp = r; }), asked: Array<{ messages: unknown[] }> = [];
    const stream = (body: (typeof asked)[number]) => {
      asked.push(structuredClone({ messages: body.messages }));
      return { async *[Symbol.asyncIterator]() { await held; yield { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Done.' } }; }, finalMessage: async () => ({ usage, content, stop_reason: 'end_turn' }) };
    };
    const client = { beta: { messages: { stream } } } as never, chatId = '11111111-1111-4111-8111-111111111111';
    const { stream: toPage, done } = carryOn(say({ chatId, text: 'draw it', files: [] }, client));
    const page = toPage.getReader();
    await page.read();
    await page.cancel();
    await vi.waitFor(async () => expect(await readChat(chatId)).toMatchObject({ waiting: true, messages: [{ role: 'user', body: 'draw it' }] }));
    const twice: string[] = [];
    for await (const e of say({ chatId, text: 'hello?', files: [] }, client)) twice.push(e.type);
    expect(twice).toEqual(['error']);
    finishUp();
    await done;
    expect(await readChat(chatId)).toMatchObject({ waiting: false, messages: [{ body: 'draw it' }, { role: 'assistant', body: 'Done.' }] });
  });

  it('keeps an answer that failed, with why, and leaves it out of what Claude reads next', async () => {
    const usage = { input_tokens: 1, output_tokens: 1 };
    let fail = true;
    const asked: Array<Array<{ role: string }>> = [];
    const stream = (body: { messages: Array<{ role: string }> }) => {
      asked.push([...body.messages]);
      return { async *[Symbol.asyncIterator]() { if (fail) throw new Error('boom'); yield { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Here.' } }; }, finalMessage: async () => ({ usage, content: [], stop_reason: 'end_turn' }) };
    };
    const client = { beta: { messages: { stream } } } as never, chatId = '22222222-2222-4222-8222-222222222222';
    for await (const e of say({ chatId, text: 'one', files: [] }, client)) void e;
    expect((await readChat(chatId))!.messages[1]).toMatchObject({ role: 'assistant', shown: { what: 'failed' } });
    fail = false;
    for await (const e of say({ chatId, text: 'two', files: [] }, client)) void e;
    expect(asked.at(-1)!.map((m) => m.role)).toEqual(['user']);
  });

  it('keeps work waiting until Claude is connected, and only to Anthropic', async () => {
    const id = await piece();
    expect(await sendNext('https://s')).toBe(0);
    expect((await top(id)).state).toBe('waiting');
    expect(await connectMaker('https://evil.example/v1/claude_code/routines/trig_abc/fire', `sk-ant-${'x'.repeat(30)}`)).toMatch('does not look right');
    expect(await connect()).toBeNull();
    expect((await db.query('select sealed_token from creator_maker')).rows[0].sealed_token.toString()).not.toContain('sk-ant');
    expect(await sendNext('https://s')).toBe(1);
    expect(await top(id)).toMatchObject({ state: 'working', sessionUrl: 'https://claude.ai/code/session_1' });
    expect(fires[0]!.auth).toMatch(/^Bearer sk-ant-/);
  });

  it('never sends one twice or too many at once, whoever is looking', async () => {
    await connect();
    for (let i = 0; i < 5; i += 1) await piece();
    await Promise.all(Array.from({ length: 6 }, () => sendNext('https://s')));
    expect(fires).toHaveLength(AT_ONCE);
    expect(new Set(fires.map((f) => f.text.split('\n')[0])).size).toBe(AT_ONCE);
  });

  it('waits when Claude is at its limit, stops when the connection is refused, and never repeats an unanswered send', async () => {
    await connect();
    const id = await piece();
    answer = () => new Response('', { status: 429, headers: { 'retry-after': '600' } });
    await sendNext('https://s'); await sendNext('https://s');
    expect(fires).toHaveLength(1);
    expect(await top(id)).toMatchObject({ state: 'waiting' });
    await db.query('update creator_maker set pause_until = null');
    answer = () => { throw new TypeError('lost'); };
    await sendNext('https://s'); await sendNext('https://s');
    expect(fires).toHaveLength(2);
    expect((await top(id)).state).toBe('sending');
    await db.query(`update creator_versions set sent_at = now() - interval '11 minutes'`);
    await sendNext('https://s');
    expect((await top(id)).state).toBe('quiet');
    // It had started after all, and is still welcome.
    expect(await hear((await top(id)).id, { status: { state: 'working', step: 'idea' } })).toBe(true);
    expect((await top(id)).state).toBe('working');
    const other = await piece();
    answer = () => new Response('', { status: 401 });
    await sendNext('https://s');
    expect(await top(other)).toMatchObject({ state: 'failed', problem: expect.stringContaining('Connect it again') });
  });

  it('takes a length from the words', () => {
    for (const [words, n] of [['Funny, about 20 seconds.', 20], ['make it 10-15 secodns, no, 10-15 seconds', 15], ['a 12s clip', 12], ['4 to 8 sec', 8], ['in 1 second', null], ['at 5 seconds the boss calls', null], ['half a minute', 30], ['the 1930s', null], ['three jars, 9 of them', null]] as const) expect(saidSeconds(words), words).toBe(n);
  });

  it('gives a picture that was drawn again a new address', () => {
    const at = (s: string, state: 'working' | 'question') => freshUrl({ id: 'a', state, heardAt: `2026-12-29T16:${s}Z` }, 'pictures/scene-5.jpg');
    expect(at('58:22', 'question')).not.toBe(at('44:00', 'question'));
    expect(at('44:07', 'working')).toBe(at('44:00', 'working'));
  });

  it('hears what a description says, and nothing it does not', () => {
    const cases: Array<[string, object]> = [
      ['A woman rehearses quitting her job to her plant. Every try gets braver, until her boss calls. Funny, bold cartoon, about 20 seconds.', { app: 'plantrant', guess: true, seconds: 20, look: 'bold' }],
      ['a plat rant video for tiktok and insta', { app: 'plantrant', platforms: ['tiktok', 'instagram'] }],
      ['like the RecipeFix one but for PlantRant', { app: 'plantrant' }],
      ['RecipeFix and WordCrag argue', {}],
      ['toy people in a flat', { look: 'toycast' }], ['folded paper people', { look: 'folded' }], ['a blocky duo', { look: 'blockduo' }], ['stick figures on a bench', { look: 'stick' }], ['a talking onion', { look: 'foodtalk' }],
      ['not for RecipeFix, claymation, no narrator, show me the idea first', { look: 'clay', voice: 'cast', see: 'plan' }],
      ['a carousel for Word Crag on X', { app: 'wordcrag', platforms: ['x'], kind: 'carousel' }],
      ['She felt her knitted hat slip off her shorts next to the plant in a clay pot', {}],
      ['A pan and an egg argue at breakfast, no app', { app: null }],
    ];
    for (const [words, out] of cases) expect(listen(words), words).toEqual(out);
    expect(listen('in candle theatre', [{ id: 'saved:1', name: 'Candle theatre' }])).toEqual({ look: 'saved:1' });
  });

  it('never mixes words and choices in silence', () => {
    const ask = (x: Partial<Draft>) => toRequest(draft(x), 'a', 1).words;
    expect(ask({ app: 'recipefix', words: 'For PlantRant, 20 seconds', seconds: 15 })).toMatch(/picked by hand: the app \(RecipeFix\) and the length \(15 seconds\)/);
    expect(ask({ app: 'plantrant', words: 'For PlantRant, 20 seconds', seconds: 20 })).not.toMatch(/by hand/);
  });

  it('goes by the words alone when asked, and a change can name the right app', async () => {
    const id = await piece({ only: true, app: 'recipefix', look: 'clay', seconds: 15, voice: 'bf_emma', words: 'A quiet flight over PlantRant hills' }), v = await top(id);
    expect(v.request).toMatchObject({ app: 'plantrant', look: null, seconds: null, kind: null, words: expect.stringMatching(/whole request/) });
    await store.stop(v.id);
    await store.nextVersion(id, { changes: 'This should be for WordCrag' });
    expect((await top(id)).request).toMatchObject({ app: 'wordcrag' });
  });

  it('opens one job per token, and closes it when the piece is finished', async () => {
    await connect();
    const a = await piece(), b = await piece();
    await sendNext('https://s');
    const [va, vb] = [await top(a), await top(b)];
    const i = fires[0]!.text.includes(va.id) ? 0 : 1;
    expect(await jobFor(vb.id, tokenOf(i))).toBeNull();
    expect(await jobFor(va.id, null)).toBeNull();
    expect((await jobFor(va.id, tokenOf(i)))!.id).toBe(va.id);
    const result = resultSchema.parse({ title: 'The offended pan', files: [{ path: 'films/a.mp4', platform: 'tiktok', caption: 'Hi' }] });
    expect(await finish(va.id, result, false)).toEqual({ missing: ['films/a.mp4'], saved: false });
    stored.add(`versions/${va.id}/films/a.mp4`);
    const seen = resultSchema.parse({ ...result, review: { beside: 'out/beside.mp4', notes: [{ who: 'owner', at: 7, says: 'The egg should blink', fixed: 'It blinks now', weight: 1 }] } });
    expect(await finish(va.id, seen, true), 'the comparison has to arrive too').toEqual({ missing: ['out/beside.mp4'], saved: false });
    expect(await finish(va.id, result, true)).toEqual({ missing: [], saved: true });
    expect((await store.readPiece(a))!).toMatchObject({ title: 'The offended pan', versions: [{ state: 'done' }] });
    expect(await jobFor(va.id, tokenOf(i))).toBeNull();
  });

  it('asks, takes the answer and goes on with everything it had made', async () => {
    await connect();
    const id = await piece({ files: ['ab-cat.jpg'] });
    await sendNext('https://s');
    const v = await top(id);
    stored.add(`versions/${v.id}/work.tgz`); stored.add('uploads/ab-cat.jpg');
    await hear(v.id, { status: { state: 'question', question: { text: 'Which pan?', options: ['Big'] } }, hasWork: true });
    expect((await top(id)).state).toBe('question');
    expect(await store.answer(v.id, 'The big one')).toBe(true);
    await sendNext('https://s');
    const job = (await jobFor(v.id, tokenOf(1)))!;
    expect(await handover(job)).toMatchObject({ answer: { text: 'The big one' }, resume: true, from: 'v1', work: expect.stringContaining('work.tgz'), files: [{ path: 'files/ab-cat.jpg', url: expect.any(String) }] });
    expect(JSON.stringify((await handover(job)).request)).not.toContain('uploads');
  });

  it('numbers versions, carries the change along, and will not start a second while one runs', async () => {
    await connect();
    const id = await piece();
    await sendNext('https://s');
    expect(await store.nextVersion(id, { changes: 'angrier' })).toHaveProperty('problem');
    await store.stop((await top(id)).id);
    expect(await hear((await top(id)).id, { status: { state: 'working' } })).toBe(false);
    expect(await store.nextVersion(id, {})).toHaveProperty('problem');
    await store.nextVersion(id, { changes: 'angrier', redo: [2] });
    expect((await top(id)).request).toMatchObject({ version: 2, parent: 'v1', changes: 'angrier', redo: [2], stop_after: null });
  });

  it('changes only the voice, asks for the recording when it is missing, and learns how long things take', async () => {
    const id = await piece(), v = await top(id);
    await db.query(`update creator_versions set state = 'done', sent_at = now() - interval '30 minutes', finished_at = now() where id = $1`, [v.id]);
    expect(await store.readPast()).toEqual([expect.objectContaining({ kind: 'video', stop: 'rough', redo: false, minutes: expect.closeTo(30, 1) })]);
    expect(await store.nextVersion(id, { voice: { voice: 'mine', voiceWords: '', voiceFile: null } })).toEqual({ problem: 'Add your recording first.' });
    await store.nextVersion(id, { voice: { voice: 'bf_emma', voiceWords: '', voiceFile: null } });
    expect((await top(id)).request).toMatchObject({ changes: expect.stringMatching(/Change the voice\. Narration: a clear British woman/), draft: { voice: 'bf_emma' } });
  });

  it('uses a saved style and a saved character in any post', async () => {
    const s = await store.save('style', 'Candle theatre', { card: { name: 'Candle theatre', light: 'candles' } });
    const c = await store.save('character', 'Moth', { words: 'A nervous moth', picture: 'uploads/aa-moth.png' });
    if ('problem' in s || 'problem' in c) throw new Error('not saved');
    const v = await top(await piece({ look: `saved:${s.id}`, characters: [c.id] }));
    expect(v.request).toMatchObject({ look: null, look_card: { light: 'candles' }, characters: [{ name: 'Moth', picture: 'files/aa-moth.png' }], uploads: ['aa-moth.png'] });
  });

  it('puts a finished piece on the Posts page, held back, once', async () => {
    await db.query(`insert into publishing_accounts (id, provider, provider_account_id, brand, platform) values ('blotato:t1', 'blotato', 't1', 'recipefix', 'tiktok')`);
    const v = await top(await piece());
    const go = () => store.toPosts(v, 'Pan', 'tiktok', new Date(Date.now() + 864e5).toISOString(), ['https://x/a.mp4'], { caption: 'Hi' });
    expect(await go()).toBeNull();
    expect((await db.query('select approval, status, media_urls from publishing_placements')).rows).toEqual([{ approval: 'pending', status: 'waiting', media_urls: ['https://x/a.mp4'] }]);
    expect(await store.toPosts(v, 'Pan', 'x', new Date().toISOString(), [], { caption: 'Hi' })).toBe('no account');
  });
});
