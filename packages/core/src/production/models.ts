/**
 * Capability-level model routing: a sibling table to the coarse provider router.
 *
 * `routeProduction` decides WHICH KIND of provider may satisfy a requirement;
 * this table decides which exact model, version and mode, at what price basis,
 * and whether it has earned production use. Every price and model id here is
 * data with a source and a date, never a promise: a quote for the exact request
 * is still taken before a reservation. `available` is derived at runtime from
 * the presence of a credential variable, never its value, and a model whose
 * provider is not configured stays in the table with `available: false`.
 */
import type { ProductionCapability } from '../creative/package.js';
import type { ProductionProviderId } from './router.js';

export const GENERATION_MODES = ['t2i', 'i2i', 'reference', 'i2v', 't2v', 'tts', 'sfx', 'video_review'] as const;
export type GenerationMode = (typeof GENERATION_MODES)[number];
export type ModelCapability = 'image_generation' | 'video_generation' | 'speech' | 'sound_effects' | 'video_review';
export type PriceBasis = 'per_image' | 'per_second' | 'per_1k_chars' | 'per_minute';

export interface ModelPrice {
  basis: PriceBasis;
  /** null: no verified list price; a quote for the exact request is required before any reservation. */
  usd: number | null;
  /** Which variant the figure is for (resolution, quality tier). */
  variant: string;
  priceSource: string;
  priceDate: string;
}

export interface ProductionModelEntry {
  id: string;
  capability: ModelCapability;
  /** Router capabilities this model may serve. */
  serves: ProductionCapability[];
  /** Company that bills the call (the API we would actually send to). */
  provider: 'openai' | 'google' | 'runway' | 'elevenlabs' | 'anthropic' | 'higgsfield';
  /** Coarse router provider, where one exists. */
  routerProvider?: ProductionProviderId;
  modelId: string;
  version: string;
  modes: GenerationMode[];
  /** How many reference images/clips the mode accepts; 0 means none. */
  referenceInputs: number;
  aspectRatios: string[];
  maxSeconds: number | null;
  price: ModelPrice;
  latency: 'seconds' | 'tens_of_seconds' | 'minutes';
  commercialRights: string;
  /** Repo path to Halyard's own calibration receipt for this model and mode; null until one exists. */
  calibrationEvidence: string | null;
  /** Any one of these, present and non-empty, makes the model available. Names only. */
  credentialEnv: string[];
}

const DOC = 'docs/PAID_HYBRID_CREATIVE_STUDIO_20261208.md (public list prices, accessed 2026-12-08)';
const DATE = '2026-12-08';
const OPENAI = ['MK_OPENAI_API_KEY', 'OPENAI_API_KEY'];
const GOOGLE = ['GEMINI_API_KEY', 'GOOGLE_API_KEY'];
const RUNWAY = ['RUNWAYML_API_SECRET', 'RUNWAY_API_KEY'];
const ELEVEN = ['ELEVENLABS_API_KEY'];
const VERTICAL = ['9:16', '16:9', '1:1'];
const unquoted = (basis: PriceBasis, variant: string): ModelPrice => ({ basis, usd: null, variant, priceSource: 'unverified: quote the exact request before reserving', priceDate: DATE });
const listed = (basis: PriceBasis, usd: number, variant: string, source = DOC): ModelPrice => ({ basis, usd, variant, priceSource: source, priceDate: DATE });
const AI_RIGHTS = 'Provider terms assign output rights to the customer; disclose as AI-generated per platform; no real people, brands or fake app UI.';

/** Seed table. Order within a capability is quality-first preference. */
export const PRODUCTION_MODELS: readonly ProductionModelEntry[] = [
  { id: 'openai-image-sunburst', capability: 'image_generation', serves: ['generated_broll', 'thumbnail'], provider: 'openai', modelId: 'gpt-image-2.6-sunburst', version: '2.6', modes: ['t2i', 'i2i', 'reference'], referenceInputs: 8, aspectRatios: VERTICAL, maxSeconds: null, price: unquoted('per_image', 'high quality'), latency: 'tens_of_seconds', commercialRights: AI_RIGHTS, calibrationEvidence: null, credentialEnv: OPENAI },
  { id: 'openai-image-flare', capability: 'image_generation', serves: ['generated_broll', 'thumbnail'], provider: 'openai', modelId: 'gpt-image-2.6-flare', version: '2.6', modes: ['t2i', 'i2i', 'reference'], referenceInputs: 8, aspectRatios: VERTICAL, maxSeconds: null, price: unquoted('per_image', 'iteration quality'), latency: 'seconds', commercialRights: AI_RIGHTS, calibrationEvidence: null, credentialEnv: OPENAI },
  { id: 'google-nano-banana-2.1', capability: 'image_generation', serves: ['generated_broll', 'thumbnail'], provider: 'google', modelId: 'nano-banana-2.1', version: '2.1', modes: ['t2i', 'i2i', 'reference'], referenceInputs: 14, aspectRatios: VERTICAL, maxSeconds: null, price: listed('per_image', 0.0336, '1K output, excludes input/thinking'), latency: 'seconds', commercialRights: AI_RIGHTS, calibrationEvidence: null, credentialEnv: GOOGLE },
  { id: 'google-omni-1.2-flash-1080p', capability: 'video_generation', serves: ['generated_broll'], provider: 'google', modelId: 'omni-1.2-flash', version: '1.2', modes: ['t2v', 'i2v', 'reference'], referenceInputs: 3, aspectRatios: ['9:16', '16:9'], maxSeconds: 15, price: listed('per_second', 0.104, '1080p output, excludes inputs'), latency: 'minutes', commercialRights: AI_RIGHTS, calibrationEvidence: null, credentialEnv: GOOGLE },
  { id: 'runway-seedance-2.5-1080p', capability: 'video_generation', serves: ['generated_broll'], provider: 'runway', modelId: 'seedance-2.5', version: '2.5', modes: ['i2v', 't2v', 'reference'], referenceInputs: 4, aspectRatios: ['9:16', '16:9'], maxSeconds: 10, price: listed('per_second', 0.68, '1080p'), latency: 'minutes', commercialRights: AI_RIGHTS, calibrationEvidence: null, credentialEnv: RUNWAY },
  { id: 'runway-kling-4-1080p', capability: 'video_generation', serves: ['generated_broll'], provider: 'runway', modelId: 'kling-4.0', version: '4.0', modes: ['i2v', 't2v'], referenceInputs: 1, aspectRatios: ['9:16', '16:9'], maxSeconds: 10, price: listed('per_second', 0.235, '1080p'), latency: 'minutes', commercialRights: AI_RIGHTS, calibrationEvidence: null, credentialEnv: RUNWAY },
  { id: 'runway-gen-4.5', capability: 'video_generation', serves: ['generated_broll'], provider: 'runway', modelId: 'gen4.5', version: '4.5', modes: ['i2v', 't2v'], referenceInputs: 1, aspectRatios: ['9:16', '16:9'], maxSeconds: 10, price: listed('per_second', 0.12, 'standard'), latency: 'minutes', commercialRights: AI_RIGHTS, calibrationEvidence: null, credentialEnv: RUNWAY },
  { id: 'runway-kling-4-720p', capability: 'video_generation', serves: ['generated_broll'], provider: 'runway', modelId: 'kling-4.0', version: '4.0', modes: ['i2v', 't2v'], referenceInputs: 1, aspectRatios: ['9:16', '16:9'], maxSeconds: 10, price: listed('per_second', 0.157, '720p preview'), latency: 'minutes', commercialRights: AI_RIGHTS, calibrationEvidence: null, credentialEnv: RUNWAY },
  { id: 'elevenlabs-v4-voice', capability: 'speech', serves: ['synthetic_narration'], provider: 'elevenlabs', routerProvider: 'elevenlabs', modelId: 'eleven_v4', version: 'v4', modes: ['tts'], referenceInputs: 0, aspectRatios: [], maxSeconds: null, price: listed('per_1k_chars', 0.08, 'API list price'), latency: 'seconds', commercialRights: 'Paid-plan commercial use; original library or consented voices only, no cloning without consent.', calibrationEvidence: null, credentialEnv: ELEVEN },
  { id: 'openai-tts', capability: 'speech', serves: ['synthetic_narration'], provider: 'openai', modelId: 'openai-tts', version: 'current', modes: ['tts'], referenceInputs: 0, aspectRatios: [], maxSeconds: null, price: unquoted('per_1k_chars', 'standard voice'), latency: 'seconds', commercialRights: 'Disclose synthetic voice to listeners per OpenAI usage policy.', calibrationEvidence: null, credentialEnv: OPENAI },
  { id: 'elevenlabs-sfx', capability: 'sound_effects', serves: ['sound_effects'], provider: 'elevenlabs', routerProvider: 'elevenlabs', modelId: 'eleven_text_to_sound', version: 'current', modes: ['sfx'], referenceInputs: 0, aspectRatios: [], maxSeconds: 30, price: listed('per_minute', 0.12, 'API list price'), latency: 'seconds', commercialRights: 'Paid-plan commercial use.', calibrationEvidence: null, credentialEnv: ELEVEN },
  { id: 'google-video-understanding', capability: 'video_review', serves: [], provider: 'google', modelId: 'gemini-video-understanding', version: 'current', modes: ['video_review'], referenceInputs: 1, aspectRatios: [], maxSeconds: null, price: unquoted('per_second', 'input video'), latency: 'tens_of_seconds', commercialRights: 'Review only; produces no publishable media.', calibrationEvidence: null, credentialEnv: GOOGLE },
];

export interface AvailableModel extends ProductionModelEntry {
  available: boolean;
}

/** Key presence only; values are never read beyond a non-empty check. */
export function modelAvailability(
  env: NodeJS.ProcessEnv = process.env,
  models: readonly ProductionModelEntry[] = PRODUCTION_MODELS,
): AvailableModel[] {
  return models.map((m) => ({ ...m, available: m.credentialEnv.some((name) => Boolean(env[name]?.trim())) }));
}

export interface ModelSelectionRequest {
  capability: ModelCapability;
  mode: GenerationMode;
  purpose: 'production' | 'calibration';
  /** What can still be reserved (Ledger.remaining()). */
  remainingBudgetUsd: number;
  /** Units in the price basis: images, seconds, thousand characters or minutes. */
  units: number;
  aspectRatio?: string;
  seconds?: number;
  referenceCount?: number;
  /** A provider quote for this exact request, by model entry id; overrides the list price. */
  quotes?: Record<string, number>;
  env?: NodeJS.ProcessEnv;
  models?: readonly ProductionModelEntry[];
}

export interface ModelSelection {
  model: AvailableModel;
  estimateUsd: number;
  /** Calibration output needs human review before it can be treated as evidence. */
  humanReviewRequired: boolean;
}

export interface ModelRefusal {
  id: string;
  reason: string;
}

/** Pick the first eligible model in preference order, or explain every refusal. */
export function selectProductionModel(request: ModelSelectionRequest): { selection: ModelSelection | null; refusals: ModelRefusal[] } {
  const refusals: ModelRefusal[] = [];
  for (const model of modelAvailability(request.env, request.models)) {
    if (model.capability !== request.capability || !model.modes.includes(request.mode)) continue;
    const refuse = (reason: string) => { refusals.push({ id: model.id, reason }); };
    if (!model.available) { refuse(`${model.provider} is not configured (none of ${model.credentialEnv.join(', ')} is set)`); continue; }
    if (request.purpose === 'production' && !model.calibrationEvidence) { refuse('no calibration evidence; usable for calibration runs only'); continue; }
    if (request.aspectRatio && model.aspectRatios.length && !model.aspectRatios.includes(request.aspectRatio)) { refuse(`aspect ${request.aspectRatio} unsupported`); continue; }
    if (request.seconds !== undefined && model.maxSeconds !== null && request.seconds > model.maxSeconds) { refuse(`${request.seconds}s exceeds ${model.maxSeconds}s`); continue; }
    if ((request.referenceCount ?? 0) > model.referenceInputs) { refuse(`${request.referenceCount} references exceed ${model.referenceInputs}`); continue; }
    const quote = request.quotes?.[model.id];
    const estimateUsd = quote ?? (model.price.usd === null ? null : model.price.usd * request.units);
    if (estimateUsd === null || !Number.isFinite(estimateUsd)) { refuse('no verified price and no quote for this request'); continue; }
    if (estimateUsd > request.remainingBudgetUsd) { refuse(`estimate $${estimateUsd.toFixed(4)} exceeds reservable $${request.remainingBudgetUsd.toFixed(4)}`); continue; }
    return { selection: { model, estimateUsd, humanReviewRequired: request.purpose === 'calibration' }, refusals };
  }
  return { selection: null, refusals };
}
