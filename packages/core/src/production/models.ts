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
import type { ProductionCapability, ProductionRequirement } from '../creative/package.js';
import { modelAcceptanceProblems } from './reviewReceipt.js';
import { routeProduction, type ProductionProviderId, type ProductionRecipe, type ProductionRouteContext, type ProductionStep } from './router.js';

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
  /** Path to Halyard's own calibration receipt (repo or media volume) for this model and mode; null until one exists. */
  calibrationEvidence: string | null;
  /** The `GenerationAdapter` provider name (packages/marketing/src/providerAdapters.ts) that sends this model's calls; null: no adapter yet. */
  adapter: string | null;
  /** Any one of these, present and non-empty, makes the model available. Names only. */
  credentialEnv: string[];
}

const DOC = 'docs/PAID_HYBRID_CREATIVE_STUDIO_20261208.md (public list prices, accessed 2026-12-08)';
const GEMINI_PRICING = 'ai.google.dev/gemini-api/docs/pricing (read 2026-12-08; rates valid through 2026-12-31)';
const CALIBRATION = '/Volumes/T9/Halyard-media/claude-20261208-hybrid-studio/calibration';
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
  { id: 'openai-image-sunburst', capability: 'image_generation', serves: ['generated_broll', 'thumbnail'], provider: 'openai', modelId: 'gpt-image-2.6-sunburst', version: '2.6', modes: ['t2i', 'i2i', 'reference'], referenceInputs: 8, aspectRatios: VERTICAL, maxSeconds: null, price: unquoted('per_image', 'high quality'), latency: 'tens_of_seconds', commercialRights: AI_RIGHTS, calibrationEvidence: null, adapter: 'openai-images', credentialEnv: OPENAI },
  { id: 'openai-image-flare', capability: 'image_generation', serves: ['generated_broll', 'thumbnail'], provider: 'openai', modelId: 'gpt-image-2.6-flare', version: '2.6', modes: ['t2i', 'i2i', 'reference'], referenceInputs: 8, aspectRatios: VERTICAL, maxSeconds: null, price: unquoted('per_image', 'iteration quality'), latency: 'seconds', commercialRights: AI_RIGHTS, calibrationEvidence: null, adapter: 'openai-images', credentialEnv: OPENAI },
  { id: 'google-nano-banana-2.1', capability: 'image_generation', serves: ['generated_broll', 'thumbnail'], provider: 'google', modelId: 'gemini-nano-banana-2.1', version: '2.1', modes: ['t2i', 'i2i', 'reference'], referenceInputs: 14, aspectRatios: VERTICAL, maxSeconds: null, price: listed('per_image', 0.0336, '1K output, excludes input/thinking'), latency: 'seconds', commercialRights: AI_RIGHTS, calibrationEvidence: null, adapter: null, credentialEnv: GOOGLE },
  // Omni: POST /v1beta/interactions, background, image_to_video; 720p = 5,792 output tokens/s at $12/1M (~$0.0695/s).
  { id: 'google-omni-1.2-flash-720p', capability: 'video_generation', serves: ['generated_broll'], provider: 'google', modelId: 'gemini-omni-1.2-flash', version: '1.2', modes: ['t2v', 'i2v', 'reference'], referenceInputs: 3, aspectRatios: ['9:16', '16:9'], maxSeconds: 15, price: listed('per_second', 0.0695, '720p output (5,792 tokens/s), excludes inputs', GEMINI_PRICING), latency: 'minutes', commercialRights: AI_RIGHTS, calibrationEvidence: `${CALIBRATION}/omni-i2v-720p.receipt.json`, adapter: 'gemini-omni', credentialEnv: GOOGLE },
  { id: 'google-omni-1.2-flash-1080p', capability: 'video_generation', serves: ['generated_broll'], provider: 'google', modelId: 'gemini-omni-1.2-flash', version: '1.2', modes: ['t2v', 'i2v', 'reference'], referenceInputs: 3, aspectRatios: ['9:16', '16:9'], maxSeconds: 15, price: listed('per_second', 0.104, '1080p upsampled output, excludes inputs', GEMINI_PRICING), latency: 'minutes', commercialRights: AI_RIGHTS, calibrationEvidence: null, adapter: 'gemini-omni', credentialEnv: GOOGLE },
  { id: 'runway-seedance-2.5-1080p', capability: 'video_generation', serves: ['generated_broll'], provider: 'runway', modelId: 'seedance-2.5', version: '2.5', modes: ['i2v', 't2v', 'reference'], referenceInputs: 4, aspectRatios: ['9:16', '16:9'], maxSeconds: 10, price: listed('per_second', 0.68, '1080p'), latency: 'minutes', commercialRights: AI_RIGHTS, calibrationEvidence: null, adapter: null, credentialEnv: RUNWAY },
  { id: 'runway-kling-4-1080p', capability: 'video_generation', serves: ['generated_broll'], provider: 'runway', modelId: 'kling-4.0', version: '4.0', modes: ['i2v', 't2v'], referenceInputs: 1, aspectRatios: ['9:16', '16:9'], maxSeconds: 10, price: listed('per_second', 0.235, '1080p'), latency: 'minutes', commercialRights: AI_RIGHTS, calibrationEvidence: null, adapter: null, credentialEnv: RUNWAY },
  { id: 'runway-gen-4.5', capability: 'video_generation', serves: ['generated_broll'], provider: 'runway', modelId: 'gen4.5', version: '4.5', modes: ['i2v', 't2v'], referenceInputs: 1, aspectRatios: ['9:16', '16:9'], maxSeconds: 10, price: listed('per_second', 0.12, 'standard'), latency: 'minutes', commercialRights: AI_RIGHTS, calibrationEvidence: null, adapter: null, credentialEnv: RUNWAY },
  { id: 'runway-kling-4-720p', capability: 'video_generation', serves: ['generated_broll'], provider: 'runway', modelId: 'kling-4.0', version: '4.0', modes: ['i2v', 't2v'], referenceInputs: 1, aspectRatios: ['9:16', '16:9'], maxSeconds: 10, price: listed('per_second', 0.157, '720p preview'), latency: 'minutes', commercialRights: AI_RIGHTS, calibrationEvidence: null, adapter: null, credentialEnv: RUNWAY },
  // ElevenLabs bills plan characters; the figure is Halyard's deliberately high plan rate (ELEVENLABS_USD_PER_1K_CHARS).
  { id: 'elevenlabs-v4-voice', capability: 'speech', serves: ['synthetic_narration'], provider: 'elevenlabs', routerProvider: 'elevenlabs', modelId: 'eleven_v4', version: 'v4', modes: ['tts'], referenceInputs: 0, aspectRatios: [], maxSeconds: null, price: listed('per_1k_chars', 0.22, 'Halyard plan-rate estimate (Starter); list price $0.08', 'ELEVENLABS_USD_PER_1K_CHARS default; GET /v1/models lists eleven_v4 (2026-12-08)'), latency: 'seconds', commercialRights: 'Paid-plan commercial use; original library or consented voices only, no cloning without consent.', calibrationEvidence: `${CALIBRATION}/elevenlabs-v4-tts.receipt.json`, adapter: 'elevenlabs-tts', credentialEnv: ELEVEN },
  { id: 'google-gemini-3.8-flash-tts', capability: 'speech', serves: ['synthetic_narration'], provider: 'google', modelId: 'gemini-3.8-flash-tts', version: '3.8', modes: ['tts'], referenceInputs: 0, aspectRatios: [], maxSeconds: null, price: listed('per_minute', 0.0135, 'audio output $9/1M tokens (~$0.00225 per 10 s); excludes text input', GEMINI_PRICING), latency: 'seconds', commercialRights: 'Gemini API paid-tier terms; synthetic voice, disclose as AI voice.', calibrationEvidence: `${CALIBRATION}/gemini-tts.receipt.json`, adapter: 'gemini-tts', credentialEnv: GOOGLE },
  { id: 'openai-tts', capability: 'speech', serves: ['synthetic_narration'], provider: 'openai', modelId: 'gpt-4o-mini-tts', version: 'current', modes: ['tts'], referenceInputs: 0, aspectRatios: [], maxSeconds: null, price: unquoted('per_1k_chars', 'standard voice'), latency: 'seconds', commercialRights: 'Disclose synthetic voice to listeners per OpenAI usage policy.', calibrationEvidence: null, adapter: null, credentialEnv: OPENAI },
  { id: 'elevenlabs-sfx', capability: 'sound_effects', serves: ['sound_effects'], provider: 'elevenlabs', routerProvider: 'elevenlabs', modelId: 'eleven_text_to_sound', version: 'current', modes: ['sfx'], referenceInputs: 0, aspectRatios: [], maxSeconds: 30, price: listed('per_minute', 0.12, 'API list price'), latency: 'seconds', commercialRights: 'Paid-plan commercial use.', calibrationEvidence: null, adapter: null, credentialEnv: ELEVEN },
  // Files API upload, static processing (default 1 fps frames + 1 Kbps mono audio, ~300 tokens/s at default resolution).
  { id: 'google-video-understanding', capability: 'video_review', serves: [], provider: 'google', modelId: 'gemini-3.8-flash', version: '3.8', modes: ['video_review'], referenceInputs: 1, aspectRatios: [], maxSeconds: 3 * 3600, price: listed('per_second', 0.0003, 'input ~300 tokens/s at $0.75/1M, plus output $3.75/1M', GEMINI_PRICING), latency: 'tens_of_seconds', commercialRights: 'Review only; produces no publishable media.', calibrationEvidence: `${CALIBRATION}/gemini-video-review.receipt.json`, adapter: 'gemini-video-review', credentialEnv: GOOGLE },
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
  /** Was this calibration receipt accepted by the owner for this exact model and mode? Default verifies the signed `modelAcceptance` in the receipt. */
  calibrationAccepted?: (evidencePath: string, expect: { model: ProductionModelEntry; mode: GenerationMode }) => boolean;
}

/**
 * A calibration receipt counts as production evidence only once the OWNER has accepted this exact model, version and mode on
 * this receipt's own output, as a structured, signed decision (`modelAcceptance`, see reviewReceipt.ts). The old test was
 * `humanReview` starting with "ACCEPTED": a prefix of a free-text note, which anyone (or any agent) could type and which named
 * no model, version, mode or asset. A path alone, a missing/unreadable file, a note, a PENDING or REJECTED decision, a decision
 * about another model/mode/asset, or a signature that does not verify keeps the model to calibration runs. No model is accepted
 * by this repository: every shipped receipt is PENDING until the owner signs one.
 */
export function receiptAccepted(evidencePath: string, expect: { model: ProductionModelEntry; mode: GenerationMode }, env: NodeJS.ProcessEnv = process.env): boolean {
  const { model, mode } = expect;
  return modelAcceptanceProblems(evidencePath, { modelEntryId: model.id, modelId: model.modelId, version: model.version, capability: model.capability, mode }, env.HALYARD_PUBLICATION_APPROVAL_KEY).length === 0;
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
    if (request.purpose === 'production' && !(request.calibrationAccepted ?? ((file, e) => receiptAccepted(file, e, request.env)))(model.calibrationEvidence!, { model, mode: request.mode })) { refuse('calibration output not yet accepted by the owner for this exact model, version and mode (signed structured decision); usable for calibration runs only'); continue; }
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

export interface ModelRoutedStep extends ProductionStep {
  /** The exact model chosen for a generative step, with its reservation estimate. */
  model?: { id: string; modelId: string; adapter: string | null; estimateUsd: number; humanReviewRequired: boolean };
}

export interface ModelRoutedRecipe extends Omit<ProductionRecipe, 'steps'> {
  steps: ModelRoutedStep[];
}

/**
 * The production router with the model table behind it: `routeProduction` picks the kind of
 * provider for each requirement; every step whose capability a table model serves then gets the
 * exact model from `selectProductionModel` (calibration evidence, price, budget, aspect, length).
 * A step that no eligible model can satisfy becomes a refusal, so a recipe is `ready` only when
 * every generative step has a model with an adapter, a price and room in the budget.
 */
export function routeProductionWithModels(
  requirements: ProductionRequirement[],
  context: ProductionRouteContext,
  models: { remainingBudgetUsd: number; perRequirement?: Record<string, Omit<ModelSelectionRequest, 'remainingBudgetUsd' | 'purpose' | 'capability'> & { capability?: ModelCapability }>; env?: NodeJS.ProcessEnv; table?: readonly ProductionModelEntry[] },
): ModelRoutedRecipe {
  const recipe = routeProduction(requirements, context);
  const table = models.table ?? PRODUCTION_MODELS;
  const steps: ModelRoutedStep[] = [];
  const refusals = [...recipe.refusals];
  let remaining = models.remainingBudgetUsd;
  for (const step of recipe.steps) {
    const servedBy = table.filter((m) => m.serves.includes(step.capability) && m.adapter);
    const ask = models.perRequirement?.[step.requirementId];
    if (!servedBy.length || !ask) { steps.push(step); continue; }
    const capability = ask.capability ?? servedBy[0]!.capability;
    const { selection, refusals: why } = selectProductionModel({ ...ask, capability, purpose: context.mode, remainingBudgetUsd: remaining, env: models.env, models: servedBy });
    if (!selection) {
      refusals.push({ requirementId: step.requirementId, capability: step.capability, reason: `no eligible model: ${why.map((r) => `${r.id}: ${r.reason}`).join('; ') || 'none serves this mode'}` });
      continue;
    }
    remaining -= selection.estimateUsd;
    steps.push({ ...step, humanReviewRequired: step.humanReviewRequired || selection.humanReviewRequired, model: { id: selection.model.id, modelId: selection.model.modelId, adapter: selection.model.adapter, estimateUsd: selection.estimateUsd, humanReviewRequired: selection.humanReviewRequired } });
  }
  const ready = recipe.ready && refusals.length === recipe.refusals.length;
  return { ...recipe, steps, refusals, ready, humanReviewRequired: steps.some((s) => s.humanReviewRequired), reasons: ready ? recipe.reasons : [...recipe.reasons, 'A generative step has no eligible model.'] };
}
