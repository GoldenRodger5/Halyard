/**
 * Real provider adapters behind `GenerationAdapter` (generationJobs.ts). Each one is reached
 * ONLY through `generate`, so every call is reserved before it is sent, its operation id is
 * persisted before anything is awaited, and its actual charge settles.
 *
 * Two shapes:
 *  - asynchronous (Gemini Omni video): `submit` creates a background interaction and returns
 *    its id; `poll` and `download` read it back. Nothing is paid twice after a crash.
 *  - synchronous (OpenAI images, ElevenLabs and Gemini speech, Gemini video review): the
 *    provider answers with the result. `submit` writes the raw answer to
 *    `store.responsePath(key)` atomically BEFORE it returns, so `poll`/`download` after a crash
 *    read the file instead of calling again. A crash before that write leaves the job in
 *    `dispatching`, which becomes `submit_unknown` (never retried).
 *
 * An HTTP error response (no output) throws `NotSubmittedError`: the provider bills nothing
 * and the reservation is released. A timeout or network failure is NOT that: the send's
 * outcome is unknown, so it becomes `submit_unknown`.
 *
 * Request shapes were checked against the official docs on 2026-12-08:
 *  - Omni: ai.google.dev/gemini-api/docs/omni (POST /v1beta/interactions, `generation_config.
 *    video_config.task = image_to_video`, `response_format {type: video, aspect_ratio,
 *    resolution, duration: "Ns"}`), background execution docs (`background: true` needs
 *    `store: true`; poll GET /v1beta/interactions/{id}; status in_progress|completed|failed|cancelled).
 *  - Video understanding: docs/video-understanding (Files API resumable upload, wait for
 *    ACTIVE, `processing {type: static, fps}`; static default 1 fps, audio at 1 Kbps mono).
 *  - Speech: docs/speech-generation (`response_format {type: audio}`, `generation_config.
 *    speech_config [{voice}]`; unary output is a WAV, 24 kHz mono 16-bit).
 *  - Prices: ai.google.dev pricing page, read 2026-12-08 (rates in force through 2026-12-31).
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { NotSubmittedError, type GenerationAdapter, type GenerationRequest, type GenerationStore, type PollResult } from './generationJobs.js';
import { marketingOpenAIKey } from './openaiKey.js';

const GEMINI = 'https://generativelanguage.googleapis.com';
const sha = (d: Buffer | string) => createHash('sha256').update(d).digest('hex');

export interface AdapterContext {
  store: GenerationStore;
  fetchImpl?: typeof fetch;
  env?: NodeJS.ProcessEnv;
  /** Per synchronous request; an abort is an unknown outcome, never a release. */
  timeoutMs?: number;
}

/** Rights terms each adapter's output is used under (recorded in provenance and receipts). */
export const RIGHTS = {
  openai: 'OpenAI Services Agreement: customer owns output (https://openai.com/policies/services-agreement/); disclose AI-generated media.',
  google: 'Gemini API Additional Terms (https://ai.google.dev/gemini-api/terms): paid tier, Google does not claim ownership of generated content; disclose AI-generated media.',
  elevenlabs: 'ElevenLabs Terms (https://elevenlabs.io/terms-of-use): paid plan commercial use; library voice, no cloning; disclose AI voice.',
} as const;

// ── Prices (USD per 1M tokens) ──

/** OpenAI pricing page (developers.openai.com/api/docs/pricing), read 2026-12-08. */
export const ART_IMAGE_PRICES = {
  'gpt-image-2.6-sunburst': { textIn: 5, imageIn: 8, imageOut: 30 },
  'gpt-image-2.6-flare': { textIn: 5, imageIn: 8, imageOut: 30 },
  'gpt-image-2.5-sunburst': { textIn: 5, imageIn: 8, imageOut: 30 },
} as const;
export type ArtImageModel = keyof typeof ART_IMAGE_PRICES;

export interface ImageUsage {
  input_tokens?: number;
  output_tokens?: number;
  input_tokens_details?: { text_tokens?: number; image_tokens?: number };
}

/** Cost of one image call from its usage block; null when the block cannot price it. */
export function usageUsd(model: ArtImageModel, u: ImageUsage | null | undefined): number | null {
  if (!u || typeof u.output_tokens !== 'number') return null;
  const p = ART_IMAGE_PRICES[model] ?? ART_IMAGE_PRICES['gpt-image-2.6-sunburst'];
  const text = u.input_tokens_details?.text_tokens ?? (u.input_tokens_details?.image_tokens === undefined ? u.input_tokens ?? 0 : 0);
  const img = u.input_tokens_details?.image_tokens ?? 0;
  return (text * p.textIn + img * p.imageIn + u.output_tokens * p.imageOut) / 1e6;
}

/** Gemini list prices per 1M tokens (ai.google.dev/gemini-api/docs/pricing, read 2026-12-08, valid to 2026-12-31). */
export const GEMINI_PRICES: Record<string, { input: number; output: number; outputByModality?: Record<string, number> }> = {
  // 720p video output is 5,792 tokens/s (~$0.0695/s); text and thinking output $9.
  'gemini-omni-1.2-flash': { input: 1.5, output: 9, outputByModality: { video: 12 } },
  'gemini-3.8-flash': { input: 0.75, output: 3.75 },
  'gemini-3.8-flash-tts': { input: 0.5, output: 9 },
};

export interface InteractionUsage {
  total_input_tokens?: number;
  total_output_tokens?: number;
  total_thought_tokens?: number;
  output_tokens_by_modality?: Array<{ modality: string; tokens: number }>;
}

/** Price an interaction's usage; null when no usage came back. Thinking is billed as output. */
export function interactionUsd(model: string, u: InteractionUsage | null | undefined): number | null {
  const p = GEMINI_PRICES[model];
  if (!p || !u || typeof u.total_output_tokens !== 'number') return null;
  let out = 0;
  let counted = 0;
  for (const m of u.output_tokens_by_modality ?? []) {
    const rate = p.outputByModality?.[m.modality.toLowerCase()];
    if (rate !== undefined) { out += m.tokens * rate; counted += m.tokens; }
  }
  // Output not broken down by modality is priced at the highest output rate (never under-report).
  const rest = Math.max(0, u.total_output_tokens - counted);
  out += rest * (u.output_tokens_by_modality?.length ? p.output : Math.max(p.output, ...Object.values(p.outputByModality ?? {})));
  out += (u.total_thought_tokens ?? 0) * p.output;
  return ((u.total_input_tokens ?? 0) * p.input + out) / 1e6;
}

/** Plan-dependent ElevenLabs figure (`ELEVENLABS_USD_PER_1K_CHARS`, default $0.22, deliberately high). */
export const elevenLabsUsdPer1k = (env: NodeJS.ProcessEnv = process.env) => Number(env.ELEVENLABS_USD_PER_1K_CHARS || 0.22);

// ── Shared plumbing ──

function geminiKey(env: NodeJS.ProcessEnv): string {
  const k = env.GEMINI_API_KEY || env.GOOGLE_API_KEY;
  if (!k) throw new NotSubmittedError('GEMINI_API_KEY is not set');
  return k;
}

async function send(ctx: AdapterContext, url: string, init: RequestInit, label: string): Promise<Response> {
  const r = await (ctx.fetchImpl ?? fetch)(url, { ...init, signal: AbortSignal.timeout(ctx.timeoutMs ?? 300_000) });
  if (!r.ok) throw new NotSubmittedError(`${label} ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r;
}

interface SyncAnswer { billedUsd?: number; billedSource?: 'provider' | 'estimate'; bytesB64: string; meta?: Record<string, unknown> }

/** A synchronous adapter: `call` does the one paid request; its answer is persisted before submit returns. */
function syncAdapter(provider: string, ctx: AdapterContext, call: (request: GenerationRequest) => Promise<SyncAnswer>): GenerationAdapter {
  const file = (operationId: string) => ctx.store.responsePath(operationId.slice(provider.length + 1));
  const read = (operationId: string): SyncAnswer => {
    const f = file(operationId);
    if (!existsSync(f)) throw new Error(`no persisted answer for ${operationId}`);
    return JSON.parse(readFileSync(f, 'utf8')) as SyncAnswer;
  };
  return {
    provider,
    async submit(request, key) {
      const answer = await call(request);
      ctx.store.writeAtomic(ctx.store.responsePath(key), JSON.stringify(answer));
      return { operationId: `${provider}:${key}` };
    },
    async poll(operationId): Promise<PollResult> {
      const a = read(operationId);
      return { status: 'succeeded', ...(a.billedUsd === undefined ? {} : { billedUsd: a.billedUsd, billedSource: a.billedSource ?? 'provider' }) };
    },
    async download(operationId) { return Buffer.from(read(operationId).bytesB64, 'base64'); },
  };
}

/** The persisted metadata of a synchronous answer (e.g. ElevenLabs alignment, review text). */
export function syncAnswerMeta(store: GenerationStore, key: string): Record<string, unknown> | undefined {
  const f = store.responsePath(key);
  return existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as SyncAnswer).meta : undefined;
}

type Steps = { steps?: Array<{ type: string; content?: Array<{ type: string; data?: string; uri?: string; mime_type?: string; text?: string }> }> };
function outputPart(j: Steps, type: string) {
  return (j.steps ?? []).filter((s) => s.type === 'model_output').flatMap((s) => s.content ?? []).filter((c) => c.type === type).at(-1);
}

// ── OpenAI images (generations / edits) ──

export function openAIImageAdapter(ctx: AdapterContext): GenerationAdapter {
  return syncAdapter('openai-images', ctx, async (request) => {
    let apiKey: string;
    try { apiKey = marketingOpenAIKey(); } catch (e) { throw new NotSubmittedError((e as Error).message); }
    const size = String(request.params?.size ?? '1024x1024');
    const quality = String(request.params?.quality ?? 'medium');
    const refs = (request.references ?? []).map((ref) => ({ ref, file: ctx.store.referenceFile(ref) }));
    let r: Response;
    if (refs.length) {
      const form = new FormData();
      form.set('model', request.modelId); form.set('prompt', request.prompt); form.set('size', size); form.set('quality', quality); form.set('n', '1');
      for (const { ref, file } of refs) form.append('image[]', new Blob([new Uint8Array(readFileSync(file))], { type: ref.mime }), path.basename(file));
      r = await send(ctx, 'https://api.openai.com/v1/images/edits', { method: 'POST', headers: { authorization: `Bearer ${apiKey}` }, body: form }, 'OpenAI images');
    } else {
      r = await send(ctx, 'https://api.openai.com/v1/images/generations', {
        method: 'POST', headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({ model: request.modelId, prompt: request.prompt, size, quality, n: 1 }),
      }, 'OpenAI images');
    }
    const j = (await r.json()) as { data?: Array<{ b64_json?: string }>; usage?: ImageUsage };
    const priced = usageUsd(request.modelId as ArtImageModel, j.usage);
    return {
      bytesB64: j.data?.[0]?.b64_json ?? '',
      ...(priced === null ? {} : { billedUsd: priced, billedSource: 'provider' as const }),
      meta: { usage: j.usage ?? null, requestId: r.headers.get('x-request-id'), size, quality },
    };
  });
}

// ── ElevenLabs speech (with character timestamps) ──

export function elevenLabsTtsAdapter(ctx: AdapterContext): GenerationAdapter {
  const env = ctx.env ?? process.env;
  return syncAdapter('elevenlabs-tts', ctx, async (request) => {
    const key = env.ELEVENLABS_API_KEY;
    const voiceEnv = String(request.params?.voiceEnv ?? 'ELEVENLABS_VOICE_ID');
    const voice = env[voiceEnv];
    if (!key || !voice) throw new NotSubmittedError(`ELEVENLABS_API_KEY / ${voiceEnv} not set`);
    if (request.params?.voiceSha && sha(voice).slice(0, 16) !== request.params.voiceSha) throw new NotSubmittedError(`${voiceEnv} changed since the request was keyed`);
    const r = await send(ctx, `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ text: request.prompt, model_id: request.modelId, voice_settings: { stability: 0.5, similarity_boost: 0.8, use_speaker_boost: true } }),
    }, 'ElevenLabs with-timestamps');
    const j = (await r.json()) as { audio_base64: string; alignment: unknown };
    const charged = Number(r.headers.get('x-character-count') ?? request.prompt.length);
    // ElevenLabs bills plan characters, not dollars: the charge is the characters it reports at Halyard's plan rate.
    return { bytesB64: j.audio_base64, billedUsd: Number(((charged / 1000) * elevenLabsUsdPer1k(env)).toFixed(6)), billedSource: 'estimate', meta: { alignment: j.alignment, characters: charged, requestId: r.headers.get('request-id') } };
  });
}

/** Voice fields for an ElevenLabs request: the id is hashed into the key, never stored. */
export function elevenLabsVoiceParams(voiceEnv: string, env: NodeJS.ProcessEnv = process.env): Record<string, string> {
  const voice = env[voiceEnv];
  if (!voice) throw new Error(`${voiceEnv} is not set`);
  return { voiceEnv, voiceSha: sha(voice).slice(0, 16) };
}

// ── Gemini speech ──

export function geminiTtsAdapter(ctx: AdapterContext): GenerationAdapter {
  const env = ctx.env ?? process.env;
  return syncAdapter('gemini-tts', ctx, async (request) => {
    const body = {
      model: request.modelId,
      input: [{ type: 'user_input', content: [{ type: 'text', text: request.prompt, ...(request.params?.style ? { annotations: [{ type: 'speech_metadata', style: String(request.params.style) }] } : {}) }] }],
      response_format: { type: 'audio' },
      generation_config: { speech_config: [{ voice: String(request.params?.voice ?? 'Kore') }] },
      store: false,
    };
    const r = await send(ctx, `${GEMINI}/v1beta/interactions`, { method: 'POST', headers: { 'x-goog-api-key': geminiKey(env), 'content-type': 'application/json' }, body: JSON.stringify(body) }, 'Gemini TTS');
    const j = (await r.json()) as Steps & { id?: string; usage?: InteractionUsage };
    const priced = interactionUsd(request.modelId, j.usage);
    return { bytesB64: outputPart(j, 'audio')?.data ?? '', ...(priced === null ? {} : { billedUsd: priced, billedSource: 'provider' as const }), meta: { interactionId: j.id, usage: j.usage ?? null, voice: body.generation_config.speech_config[0]!.voice } };
  });
}

// ── Gemini Omni: reference-guided image-to-video (background interaction) ──

export function geminiOmniVideoAdapter(ctx: AdapterContext): GenerationAdapter {
  const env = ctx.env ?? process.env;
  const get = async (id: string) => {
    const r = await (ctx.fetchImpl ?? fetch)(`${GEMINI}/v1beta/interactions/${encodeURIComponent(id)}`, { headers: { 'x-goog-api-key': geminiKey(env) }, signal: AbortSignal.timeout(120_000) });
    if (!r.ok) throw new Error(`Gemini interaction GET ${r.status}: ${(await r.text()).slice(0, 200)}`);
    return (await r.json()) as Steps & { status?: string; model?: string; usage?: InteractionUsage; errors?: unknown };
  };
  return {
    provider: 'gemini-omni',
    async submit(request) {
      const refs = request.references ?? [];
      if (!refs.length && request.mode === 'i2v') throw new NotSubmittedError('image-to-video needs a reference image');
      const input = [
        ...refs.map((ref) => ({ type: 'image', data: readFileSync(ctx.store.referenceFile(ref)).toString('base64'), mime_type: ref.mime })),
        { type: 'text', text: request.prompt },
      ];
      const body = {
        model: request.modelId,
        input,
        generation_config: { video_config: { task: request.mode === 'i2v' ? 'image_to_video' : 'text_to_video' } },
        response_format: { type: 'video', aspect_ratio: request.aspectRatio ?? '9:16', resolution: String(request.params?.resolution ?? '720p'), duration: `${request.seconds ?? 5}s` },
        background: true,
        store: true,
      };
      const r = await send(ctx, `${GEMINI}/v1beta/interactions`, { method: 'POST', headers: { 'x-goog-api-key': geminiKey(env), 'content-type': 'application/json' }, body: JSON.stringify(body) }, 'Gemini Omni');
      const j = (await r.json()) as { id?: string };
      if (!j.id) throw new Error('Gemini Omni accepted the request without an interaction id');
      return { operationId: j.id };
    },
    async poll(operationId): Promise<PollResult> {
      const j = await get(operationId);
      const priced = interactionUsd(j.model ?? 'gemini-omni-1.2-flash', j.usage);
      if (j.status === 'in_progress' || j.status === 'requires_action' || !j.status) return { status: 'pending' };
      if (j.status === 'completed') return { status: 'succeeded', ...(priced === null ? {} : { billedUsd: priced, billedSource: 'provider' as const }) };
      // A failed generation may still have consumed tokens: billed, at its usage or (none) the estimate.
      return { status: 'failed', billed: true, ...(priced === null ? {} : { billedUsd: priced }), error: `${j.status}: ${JSON.stringify(j.errors ?? null).slice(0, 300)}` };
    },
    async download(operationId) {
      const part = outputPart(await get(operationId), 'video');
      if (part?.data) return Buffer.from(part.data, 'base64');
      if (part?.uri) {
        const r = await (ctx.fetchImpl ?? fetch)(part.uri, { headers: { 'x-goog-api-key': geminiKey(env) }, signal: AbortSignal.timeout(300_000) });
        if (!r.ok) throw new Error(`Gemini video download ${r.status}`);
        return Buffer.from(await r.arrayBuffer());
      }
      throw new Error('completed interaction has no video output');
    },
  };
}

// ── Gemini video + audio understanding (Files API upload, timestamps) ──

export function geminiVideoReviewAdapter(ctx: AdapterContext): GenerationAdapter {
  const env = ctx.env ?? process.env;
  return syncAdapter('gemini-video-review', ctx, async (request) => {
    const key = geminiKey(env);
    const ref = request.references?.[0];
    if (!ref) throw new NotSubmittedError('video review needs the video as reference 0');
    const bytes = readFileSync(ctx.store.referenceFile(ref));
    // Upload (free) via the resumable Files API, then wait until the file is ACTIVE.
    const start = await send(ctx, `${GEMINI}/upload/v1beta/files`, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'X-Goog-Upload-Protocol': 'resumable', 'X-Goog-Upload-Command': 'start', 'X-Goog-Upload-Header-Content-Length': String(bytes.length), 'X-Goog-Upload-Header-Content-Type': ref.mime, 'content-type': 'application/json' },
      body: JSON.stringify({ file: { display_name: `halyard-review-${ref.sha256.slice(0, 12)}` } }),
    }, 'Gemini Files start');
    const uploadUrl = start.headers.get('x-goog-upload-url');
    if (!uploadUrl) throw new NotSubmittedError('Files API returned no upload URL');
    const up = await send(ctx, uploadUrl, { method: 'POST', headers: { 'Content-Length': String(bytes.length), 'X-Goog-Upload-Offset': '0', 'X-Goog-Upload-Command': 'upload, finalize' }, body: new Uint8Array(bytes) }, 'Gemini Files upload');
    const file = ((await up.json()) as { file: { name: string; uri: string; state?: string } }).file;
    for (let i = 0, state = file.state; state !== 'ACTIVE'; i++) {
      if (state === 'FAILED' || i > 60) throw new NotSubmittedError(`uploaded file did not become ACTIVE (${state})`);
      await new Promise((r) => setTimeout(r, 2000));
      state = ((await (await send(ctx, `${GEMINI}/v1beta/${file.name}`, { headers: { 'x-goog-api-key': key } }, 'Gemini Files get')).json()) as { state?: string }).state;
    }
    const fps = Number(request.params?.fps ?? 1);
    const body = {
      model: request.modelId,
      input: [
        { type: 'video', uri: file.uri, mime_type: ref.mime, processing: { type: 'static', fps, content_layers: ['frames', 'audio'] } },
        { type: 'text', text: request.prompt },
      ],
      store: false,
    };
    let j: Steps & { usage?: InteractionUsage; model?: string };
    try {
      const r = await send(ctx, `${GEMINI}/v1beta/interactions`, { method: 'POST', headers: { 'x-goog-api-key': key, 'content-type': 'application/json' }, body: JSON.stringify(body) }, 'Gemini video review');
      j = (await r.json()) as typeof j;
    } finally {
      // Uploaded files expire after 48 h anyway; remove ours now.
      await (ctx.fetchImpl ?? fetch)(`${GEMINI}/v1beta/${file.name}`, { method: 'DELETE', headers: { 'x-goog-api-key': key } }).catch(() => undefined);
    }
    const text = outputPart(j, 'text')?.text ?? '';
    const priced = interactionUsd(request.modelId, j.usage);
    const review = { model: j.model ?? request.modelId, sampling: { type: 'static', fps, content_layers: ['frames', 'audio'], audio: '1 Kbps mono (provider default)' }, text, usage: j.usage ?? null };
    return { bytesB64: Buffer.from(JSON.stringify(review)).toString('base64'), ...(priced === null ? {} : { billedUsd: priced, billedSource: 'provider' as const }), meta: { text } };
  });
}

/** Every real adapter, keyed by the provider name the jobs record (for resume and reconcile). */
export function providerAdapters(ctx: AdapterContext): Record<string, GenerationAdapter> {
  return Object.fromEntries([openAIImageAdapter(ctx), elevenLabsTtsAdapter(ctx), geminiTtsAdapter(ctx), geminiOmniVideoAdapter(ctx), geminiVideoReviewAdapter(ctx)].map((a) => [a.provider, a]));
}

/** Rights note for a recorded job, by adapter provider. */
export function rightsForProvider(provider: string): string {
  if (provider.startsWith('openai')) return RIGHTS.openai;
  if (provider.startsWith('gemini')) return RIGHTS.google;
  if (provider.startsWith('elevenlabs')) return RIGHTS.elevenlabs;
  return 'unknown provider: rights unverified';
}
