/**
 * Real adapters against a recorded fake transport: the exact request each one sends (checked
 * against the official docs, 2026-12-08), how answers map to poll states and charges, and that an
 * HTTP error releases while a lost connection does not. No network, no key values.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { generate, GenerationStore, NotSubmittedError, SubmitUnknownError, type GenerationRequest } from './generationJobs.js';
import { Ledger } from './ledger.js';
import { elevenLabsTtsAdapter, geminiOmniVideoAdapter, geminiTtsAdapter, geminiVideoReviewAdapter, interactionUsd } from './providerAdapters.js';

const dirs: string[] = [];
afterEach(() => { for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true }); });

interface Call { url: string; method: string; headers: Record<string, string>; body: unknown }
function transport(answers: Array<(c: Call) => Response>) {
  const calls: Call[] = [];
  const fetchImpl = (async (url: string | URL | Request, init: RequestInit = {}) => {
    const headers = Object.fromEntries(Object.entries((init.headers ?? {}) as Record<string, string>).map(([k, v]) => [k.toLowerCase(), v]));
    const raw = init.body;
    const body = typeof raw === 'string' ? JSON.parse(raw) : raw instanceof Uint8Array ? `<${raw.length} bytes>` : raw ?? null;
    const call = { url: String(url), method: init.method ?? 'GET', headers, body };
    calls.push(call);
    const next = answers.shift();
    if (!next) throw new Error(`unexpected call ${call.method} ${call.url}`);
    return next(call);
  }) as typeof fetch;
  return { calls, fetchImpl };
}
const json = (v: unknown, init: ResponseInit = {}) => () => new Response(JSON.stringify(v), { status: 200, ...init });
const fakeMp4 = () => { const b = Buffer.alloc(64); b.write('ftypisom', 4, 'ascii'); return b; };
const wav = () => { const b = Buffer.alloc(64); b.write('RIFF', 0, 'ascii'); b.write('WAVE', 8, 'ascii'); return b; };
const env = { GEMINI_API_KEY: 'test-key', ELEVENLABS_API_KEY: 'test-key', ELEVENLABS_VOICE_ID: 'voice-1' } as NodeJS.ProcessEnv;

function setup() {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'mk-adapters-'));
  dirs.push(dir);
  const store = new GenerationStore(path.join(dir, 'store'));
  const ledger = new Ledger(path.join(dir, 'ledger.jsonl'), 5);
  const ref = path.join(dir, 'pip.png');
  const png = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png, 0); png.write('IHDR', 12, 'ascii'); png.writeUInt32BE(720, 16); png.writeUInt32BE(1280, 20);
  writeFileSync(ref, png);
  return { dir, store, ledger, ref };
}
const omniRequest = (ref: { sha256: string; mime: string }): GenerationRequest => ({
  brand: 'recipefix', modelEntryId: 'google-omni-1.2-flash-720p', provider: 'gemini-omni', modelId: 'gemini-omni-1.2-flash', modelVersion: '1.2', mode: 'i2v',
  prompt: 'Pip hops once', references: [ref], aspectRatio: '9:16', seconds: 5, params: { resolution: '720p', audio: true }, purpose: 'calibration',
});

describe('Gemini Omni image-to-video', () => {
  it('creates a background interaction with the documented shape, polls it, downloads the video and settles at usage', async () => {
    const { store, ledger, ref } = setup();
    const r = store.putReference(ref);
    const usage = { total_input_tokens: 1000, total_output_tokens: 28_960, output_tokens_by_modality: [{ modality: 'video', tokens: 28_960 }] };
    const t = transport([
      json({ id: 'v1_abc', status: 'in_progress' }),
      json({ id: 'v1_abc', status: 'in_progress' }),
      json({ id: 'v1_abc', status: 'completed', model: 'gemini-omni-1.2-flash', usage }),
      json({ id: 'v1_abc', status: 'completed', steps: [{ type: 'model_output', content: [{ type: 'video', mime_type: 'video/mp4', data: fakeMp4().toString('base64') }] }] }),
    ]);
    const rec = await generate({ store, ledger, adapter: geminiOmniVideoAdapter({ store, fetchImpl: t.fetchImpl, env }), commercialRights: 'r', pollIntervalMs: 1, probe: () => ({ width: 720, height: 1280, seconds: 5.0, videoCodec: 'h264', audioStreams: 1 }) }, omniRequest(r), 0.6);
    const create = t.calls[0]!;
    expect(create).toMatchObject({ url: 'https://generativelanguage.googleapis.com/v1beta/interactions', method: 'POST', headers: { 'x-goog-api-key': 'test-key' } });
    expect(create.body).toMatchObject({
      model: 'gemini-omni-1.2-flash', background: true, store: true,
      input: [{ type: 'image', mime_type: 'image/png' }, { type: 'text', text: 'Pip hops once' }],
      generation_config: { video_config: { task: 'image_to_video' } },
      response_format: { type: 'video', aspect_ratio: '9:16', resolution: '720p', duration: '5s' },
    });
    expect(t.calls.slice(1).every((c) => c.method === 'GET' && c.url.endsWith('/v1beta/interactions/v1_abc'))).toBe(true);
    expect(rec).toMatchObject({ state: 'provenanced', operationId: 'v1_abc', billedUsd: (1000 * 1.5 + 28_960 * 12) / 1e6 });
    expect(rec.media).toMatchObject({ mime: 'video/mp4', videoCodec: 'h264', audioStreams: 1 });
  });

  it('rejects a clip without the requested audio stream, and still settles it (billed)', async () => {
    const { store, ledger, ref } = setup();
    const t = transport([
      json({ id: 'v1_x' }),
      json({ status: 'completed', model: 'gemini-omni-1.2-flash', usage: { total_input_tokens: 0, total_output_tokens: 1000 } }),
      json({ steps: [{ type: 'model_output', content: [{ type: 'video', data: fakeMp4().toString('base64') }] }] }),
    ]);
    const rec = await generate({ store, ledger, adapter: geminiOmniVideoAdapter({ store, fetchImpl: t.fetchImpl, env }), commercialRights: 'r', pollIntervalMs: 1, probe: () => ({ width: 720, height: 1280, seconds: 5, audioStreams: 0 }) }, omniRequest(store.putReference(ref)), 0.6);
    expect(rec).toMatchObject({ state: 'settled', review: { verdict: 'rejected' } });
    expect(rec.error).toMatch(/no audio stream/);
    expect(ledger.spent()).toBeCloseTo(0.012);
  });

  it('an HTTP error on create releases; a lost connection is submit_unknown', async () => {
    const { store, ledger, ref } = setup();
    const r = store.putReference(ref);
    const refused = transport([() => new Response('{"error":"INVALID_ARGUMENT"}', { status: 400 })]);
    const rec = await generate({ store, ledger, adapter: geminiOmniVideoAdapter({ store, fetchImpl: refused.fetchImpl, env }), commercialRights: 'r' }, omniRequest(r), 0.6);
    expect(rec.state).toBe('released');
    expect(ledger.openReservations()).toHaveLength(0);
    const lost = transport([() => { throw new TypeError('fetch failed'); }]);
    await expect(generate({ store, ledger, adapter: geminiOmniVideoAdapter({ store, fetchImpl: lost.fetchImpl, env }), commercialRights: 'r' }, { ...omniRequest(r), prompt: 'other' }, 0.6)).rejects.toThrow(SubmitUnknownError);
    expect(ledger.openReservations()).toHaveLength(1);
  });
});

describe('speech', () => {
  it('Gemini TTS sends the documented interaction and keeps the WAV it answers with', async () => {
    const { store, ledger } = setup();
    const t = transport([json({ id: 'i1', usage: { total_input_tokens: 10, total_output_tokens: 100 }, steps: [{ type: 'model_output', content: [{ type: 'audio', data: wav().toString('base64') }] }] })]);
    const rec = await generate({ store, ledger, adapter: geminiTtsAdapter({ store, fetchImpl: t.fetchImpl, env }), commercialRights: 'r', probe: () => ({ seconds: 2.1, audioStreams: 1 }) },
      { brand: 'recipefix', modelEntryId: 'google-gemini-3.8-flash-tts', provider: 'gemini-tts', modelId: 'gemini-3.8-flash-tts', modelVersion: '3.8', mode: 'tts', prompt: 'It takes two keys to make you cry.', params: { voice: 'Kore' }, purpose: 'calibration' }, 0.02);
    expect(t.calls[0]!.body).toMatchObject({ model: 'gemini-3.8-flash-tts', response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: 'Kore' }] }, input: [{ type: 'user_input', content: [{ type: 'text', text: 'It takes two keys to make you cry.' }] }] });
    expect(rec).toMatchObject({ state: 'provenanced', media: { mime: 'audio/wav' }, billedUsd: (10 * 0.5 + 100 * 9) / 1e6 });
  });

  it('ElevenLabs sends the model id it is asked for and charges the characters it reports at the plan rate', async () => {
    const { store, ledger } = setup();
    const mp3 = Buffer.concat([Buffer.from('ID3'), Buffer.alloc(40)]);
    const t = transport([json({ audio_base64: mp3.toString('base64'), alignment: { characters: ['h', 'i'], character_start_times_seconds: [0, 0.1], character_end_times_seconds: [0.1, 0.2] } }, { headers: { 'x-character-count': '34' } })]);
    const rec = await generate({ store, ledger, adapter: elevenLabsTtsAdapter({ store, fetchImpl: t.fetchImpl, env }), commercialRights: 'r', probe: () => ({ seconds: 2, audioStreams: 1 }) },
      { brand: 'recipefix', modelEntryId: 'elevenlabs-v4-voice', provider: 'elevenlabs-tts', modelId: 'eleven_v4', modelVersion: 'v4', mode: 'tts', prompt: 'It takes two keys to make you cry.', params: { voiceEnv: 'ELEVENLABS_VOICE_ID' }, purpose: 'calibration' }, 0.05);
    expect(t.calls[0]!.url).toBe('https://api.elevenlabs.io/v1/text-to-speech/voice-1/with-timestamps?output_format=mp3_44100_128');
    expect(t.calls[0]!.body).toMatchObject({ model_id: 'eleven_v4', text: 'It takes two keys to make you cry.' });
    expect(rec).toMatchObject({ state: 'provenanced', billedSource: 'estimate', billedUsd: 0.00748 });
  });
});

describe('Gemini video review', () => {
  it('uploads through the resumable Files API, waits for ACTIVE, asks with static sampling, deletes the upload and keeps the answer', async () => {
    const { store, ledger, dir } = setup();
    const clip = path.join(dir, 'clip.mp4');
    writeFileSync(clip, fakeMp4());
    const ref = store.putReference(clip);
    const t = transport([
      () => new Response('{}', { status: 200, headers: { 'x-goog-upload-url': 'https://upload.example/session-1' } }),
      json({ file: { name: 'files/f1', uri: 'https://generativelanguage.googleapis.com/v1beta/files/f1', state: 'PROCESSING' } }),
      json({ state: 'ACTIVE' }),
      json({ model: 'gemini-3.8-flash', usage: { total_input_tokens: 1500, total_output_tokens: 400, total_thought_tokens: 100 }, steps: [{ type: 'model_output', content: [{ type: 'text', text: '00:01 Pip hops; audio: soft thud' }] }] }),
      json({}),
    ]);
    const rec = await generate({ store, ledger, adapter: geminiVideoReviewAdapter({ store, fetchImpl: t.fetchImpl, env }), commercialRights: 'r' },
      { brand: 'recipefix', modelEntryId: 'google-video-understanding', provider: 'gemini-video-review', modelId: 'gemini-3.8-flash', modelVersion: '3.8', mode: 'video_review', prompt: 'Review with timestamps', references: [ref], params: { fps: 2 }, purpose: 'calibration' }, 0.05);
    expect(t.calls.map((c) => `${c.method} ${c.url.replace('https://generativelanguage.googleapis.com', '')}`)).toEqual([
      'POST /upload/v1beta/files', 'POST https://upload.example/session-1', 'GET /v1beta/files/f1', 'POST /v1beta/interactions', 'DELETE /v1beta/files/f1',
    ]);
    expect(t.calls[0]!.headers).toMatchObject({ 'x-goog-upload-protocol': 'resumable', 'x-goog-upload-command': 'start', 'x-goog-upload-header-content-type': 'video/mp4' });
    expect(t.calls[1]!.headers).toMatchObject({ 'x-goog-upload-command': 'upload, finalize', 'x-goog-upload-offset': '0' });
    expect(t.calls[3]!.body).toMatchObject({ model: 'gemini-3.8-flash', input: [{ type: 'video', uri: 'https://generativelanguage.googleapis.com/v1beta/files/f1', processing: { type: 'static', fps: 2, content_layers: ['frames', 'audio'] } }, { type: 'text' }] });
    expect(rec).toMatchObject({ state: 'provenanced', media: { mime: 'application/json' }, billedUsd: (1500 * 0.75 + 500 * 3.75) / 1e6 });
  });
});

describe('interaction pricing', () => {
  it('prices output it cannot attribute to a modality at the highest output rate', () => {
    expect(interactionUsd('gemini-omni-1.2-flash', { total_input_tokens: 0, total_output_tokens: 1_000_000 })).toBeCloseTo(12);
    expect(interactionUsd('gemini-omni-1.2-flash', { total_input_tokens: 0, total_output_tokens: 1_100_000, output_tokens_by_modality: [{ modality: 'video', tokens: 1_000_000 }] })).toBeCloseTo(12.9);
    expect(interactionUsd('unknown-model', { total_output_tokens: 1 })).toBeNull();
    expect(() => { throw new NotSubmittedError('x'); }).toThrow(NotSubmittedError);
  });
});
