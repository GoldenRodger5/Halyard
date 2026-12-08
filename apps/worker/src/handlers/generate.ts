/**
 * The daily generation job. v1 §4.2 and §4.3, v2 Part G.
 *
 *   signals → ideas (scored, mix-debt driven) → per-platform drafts → renders
 *
 * Two rules the loop must not lose:
 *   · Content is built from a real artifact. If the connector is unreachable,
 *     generation for that product pauses rather than inventing (build pack §3).
 *   · One model call per platform. Never one call producing every platform.
 *   · Nothing that fails a QC gate reaches the queue.
 *
 * Until the first-run wizard is complete, this job refuses to run and says so,
 * rather than producing generic content silently (build pack §2).
 */
import {
  createLlmClient,
  proposeIdeas,
  ConnectorUnavailableError,
  DraftRejectedError,
  createConnector,
  effectiveProductCeiling,
  PRODUCT_CONTENT_CEILING,
  resolveDestination,
  routerUrlFor,
  publishableBaseUrl,
  selectIdeas,
  writeDraft,
  type IdeaCandidate,
  IDEA_CATEGORIES,
  type LlmClient,
  type ProductArtifact,
  type ProductDestinations,
  type ProductionCapability,
  type ProductionProviderId,
  classifyHookType,
  extractHookPattern,
  type SlopPlatform,
  photographicSubject,
  chooseShot,
  withContinuity,
  formatById,
  shouldDraftMore,
  motionFor,
  chooseCaptionShape,
  findRepeatedPost,
  repeatsAPost,
  isOnPillar,
  openingGuidance,
  pillarFit,
  OpenAIEmbeddingClient,
  ideaText,
  canStart,
  baselineProductionRequirements,
  baselineQualityBar,
  PRODUCTION_CAPABILITIES,
  PRODUCTION_PROVIDERS,
  configuredProductionProviders,
  contentCategoryForFamily,
  contentFamilyForCategory,
  defaultAspectRatioForVariant,
  defaultPresentationModeForFormat,
  defaultTargetSecondsForVariant,
  defaultTreatmentForCategory,
  growthObjectiveForCategory,
  mediaRequiredForFormat,
  getAdapter,
  planProduction,
  routeProduction,
  postTypesForPlatform,
  requiresCitation,
  resolvePostType,
  supportFromConstraints,
  type PostTypeId,
  type Stage,
  createStockFootageClient,
  joinSpoken,
  isProviderExhausted,
  titleMatchScore,
  CREATIVE_LEARNING_FAMILY,
} from '@halyard/core';
import {
  carouselProps,
  chooseLayout,
  slidesForFormat,
  pinForFormat,
  transformationDiffProps,
  substitutionRatioProps,
  chefNoteProps,
  scalingMathProps,
  chooseStill,
  type CarouselLayout,
  type SlideRole,
} from '@halyard/render';
import {
  NoUsableFormatError,
  beatsToScenes,
  type CreativePlan,
  chooseFormat,
  needsVideo,
  budgetFor,
  motionForPlan,
  isRefusal,
  decideStrategy,
  DEFAULT_LANGUAGE,
  EDITORIAL,
  PUNCH,
  chooseOpening,
  creativeTypeForShape,
  longFormBeats,
  LONG_FORM_MAX_SECONDS,
  LONG_FORM_MIN_SECONDS,
  planLongForm,
  fitWords,
  directVoice,
  planVariants,
  directCreative,
  type VisualLanguage,
  LANGUAGE_FOR_TREATMENT,
  OpenAiImageClient,
  selectFormat,
  renderTypography,
  selectTypography,
  aspectForRender,
  thumbnailFontSize,
  thumbnailTextFrom,
  defaultSubtypeFor,
  findFormatSpec,
  presentationFor,
  rankSignals,
  selectCreativePlan,
  type CreativeType,
  writeVoScript,
} from '@halyard/core';
import {
  acceptedProductionCalibrations,
  insertProductionRecipeRecord,
  upsertCreativeBriefRecord,
  upsertCreativePackageRecord,
  upsertPlatformVariantRecord,
} from '@halyard/db';
import { resolveBrand } from '@halyard/render';
import { chooseVideoComposition } from '@halyard/render/video-props';
import { VIDEO_FORMATS, videoForFormat } from '@halyard/render/video';
import { regateHookedBody, runHookStage } from '../hooks.js';
import { openStage } from '../stage.js';
import { recentTreatments } from '../treatmentRecency.js';
import { alreadySaid } from '../alreadySaid.js';
import { chooseQuizTreatments, motifFor, treatmentsForBeats } from '@halyard/render/video';

/**
 * Target length for a voiceover script, in seconds.
 *
 * Short-form retention falls off a cliff past about thirty seconds for
 * explainer content, and the compositions are built around 16-32s. The script
 * is written to this and the video is then cut to the *measured* audio, so a
 * read that runs long produces a longer video rather than a truncated one.
 */
const VO_TARGET_SECONDS = 22;
import { PermanentJobFailure } from '../poller.js';
import type { Job, HandlerContext } from '../poller.js';
import { buildProductMarketingContext } from '../productContext.js';
import { generateHeroImage } from '../heroImage.js';
import { recentShots } from '../shotRecency.js';
import { continuityFor } from '../continuity.js';
import { photographBeats } from '../beatPhotographs.js';
import { footageForBeats } from '../beatFootage.js';
import { markForBeat } from '../beatMark.js';
import { markOutputConsumed } from '../agentRuns.js';
import { readPiece } from '../readPiece.js';
import { reviseFlaggedSlots } from '../formatWriter.js';

/**
 * §468. Words long enough to look markable and too common to be worth marking.
 *
 * A gesture points the eye at the thing that matters. Offering "because" as a
 * valid target invites a mark that means nothing, which is worse than none —
 * the screenwriter's own brief says two marks at once point at neither.
 */
const MARK_STOPWORDS = new Set([
  'about', 'after', 'again', 'against', 'because', 'been', 'before', 'being',
  'between', 'could', 'doing', 'during', 'every', 'first', 'from', 'have',
  'here', 'into', 'just', 'like', 'more', 'most', 'much', 'never', 'only',
  'other', 'over', 'same', 'should', 'since', 'some', 'still', 'such', 'than',
  'that', 'their', 'them', 'then', 'there', 'these', 'they', 'this', 'those',
  'through', 'under', 'until', 'very', 'were', 'what', 'when', 'where',
  'which', 'while', 'will', 'with', 'would', 'your', 'always', 'usually',
]);
import { pickProductShot } from '../productShot.js';
import { FormatRejectedError, recentFormats, writeToFormat } from '../formatWriter.js';
import { stagePiece } from '../screenplayStage.js';
import { captureFootage } from '../capture/footage.js';
import { routeToBoard } from './boards.js';
import { notify } from './publish.js';
import { fillCampaignSlot } from './campaignSlot.js';
import { recordingClient } from '../agentRuns.js';


/**
 * The plan's beats, as the render row stores them.
 *
 * Extracted so the boundary is testable. It was an object literal inside this
 * handler, and it silently dropped `sourcePath` — the planner had set it on
 * every artifact-derived beat since §160, the plan-level test asserted it, and
 * nothing checked that it survived into the thing that actually ships. §169.
 */
/**
 * Trim every text field on a beat to what the register can show. §237.
 *
 * Applied per field rather than to the beat as a whole: a transformation card
 * carries `before`, `after` and `reason` and each is set at a different size,
 * so a single budget across all three would starve the one that matters.
 */
function fitBeatContent(
  content: CreativePlan['beats'][number]['content'] | undefined,
  register: 'editorial' | 'punch',
): CreativePlan['beats'][number]['content'] | undefined {
  if (!content) return content;
  const spec = register === 'punch' ? PUNCH : EDITORIAL;
  const out: Record<string, unknown> = { ...content };
  for (const key of ['text', 'reason', 'before', 'after', 'label'] as const) {
    const value = content[key] as unknown;

    if (typeof value === 'string') {
      if (value.trim()) out[key] = fitWords(value, spec);
      continue;
    }

    /*
     * §252. A field that is not a string never reaches the renderer.
     *
     * A production render died on `Minified React error #31` — an object with
     * keys `{adapted, stepNote, tradeoff, replaceTerm}` passed as a React
     * child. The connector had returned a structured swap where the planner
     * expected a line of text, and every layer between simply carried it: the
     * plan typed it as `string | undefined` and nothing checked at runtime,
     * so the first thing to object was React, in a minified stack, three
     * retries deep.
     *
     * The best available string is used where there is one; otherwise the
     * field is dropped, because a beat missing its `after` renders as a
     * partial card and a beat carrying an object renders as nothing at all.
     */
    if (value && typeof value === 'object') {
      const record = value as Record<string, unknown>;
      const salvaged = ['text', 'adapted', 'value', 'label', 'name']
        .map((k) => record[k])
        .find((v): v is string => typeof v === 'string' && v.trim().length > 0);
      if (salvaged) out[key] = fitWords(salvaged, spec);
      else delete out[key];
      continue;
    }

    /* A null field means the same as an absent one, and carrying it is noise
       in the stored props. A number is legitimate (`index`); nothing else is. */
    if (value === undefined) continue;
    if (typeof value !== 'number') delete out[key];
  }
  return out as CreativePlan['beats'][number]['content'];
}

export function beatsForRender(
  plan: CreativePlan,
  register: 'editorial' | 'punch' = 'punch',
  /**
   * The language the Creative Director chose. §228.
   *
   * Absent falls back to the treatment's default, which is what every render
   * before the director used — so an old plan replays identically.
   */
  language?: VisualLanguage,
  /**
   * The opening layout, for the hook beat only. §229.
   *
   * Passed rather than derived here because the choice depends on what the
   * *account* recently opened with, which this function has no access to and
   * should not acquire — it is a pure mapping from a plan to render props.
   */
  opening?: { composition: string; holdWords?: number },
): Array<Record<string, unknown>> {
  /**
   * §220. The motion grammar, resolved once for the whole plan.
   *
   * Per-plan rather than per-beat because a transition belongs to a *pair* of
   * beats and the last beat must not transition out of anything. Resolved here,
   * in the worker, so the renderer draws a decision rather than making one —
   * the same arrangement the timing engine already has with weights.
   */
  const motions = motionForPlan(
    plan.creativeType,
    plan.beats.map((b) => ({
      role: b.role,
      emphasis: b.emphasis,
      hasMedia: Boolean(b.media || b.image),
      text: Object.values(b.content ?? {})
        .filter((v): v is string => typeof v === 'string')
        .join(' ')
        .trim(),
      wordCount: Object.values(b.content ?? {})
        .filter((v): v is string => typeof v === 'string')
        .join(' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean).length,
    })),
    register,
    language,
  );

  return beatsToScenes(plan).map((scene, i) => {
    const beat = plan.beats[i]!;
    return {
      ...scene,
      role: beat.role,
      // §162. Emphasis reaches the render so the treatment can scale it.
      // Carried, not recomputed: duration and size must come from one value or
      // they drift apart.
      emphasis: beat.emphasis,
      /*
       * §237. Trimmed to what the register can actually show.
       *
       * `fitWords` existed since §211 with no caller, and the cost was visible
       * on the first real production frame: a step beat carrying 25 words,
       * rendered at punch scale, overflowing its band and clipping mid-word.
       * The cap is the register's own `maxWordsPerBeat`, and the cut lands on
       * a sentence boundary rather than on the word limit.
       */
      content: fitBeatContent(beat.content, register),
      motion: motions[i],
      // §169. Provenance, so a stored render is traceable to its evidence.
      ...(beat.sourcePath ? { sourcePath: beat.sourcePath } : {}),
      // §163. Only a beat the planner gave footage carries it.
      ...(beat.media ? { media: beat.media } : {}),
      ...(beat.image ? { image: { url: beat.image.url, alt: beat.image.alt } } : {}),
      /*
       * §229. Only the hook carries an opening: it is the layout of the first
       * frame, and applying it to a later beat would make a mid-piece card
       * pretend to be an opening.
       */
      ...(beat.role === 'hook' && opening
        ? {
            opening: opening.composition,
            ...(opening.holdWords ? { opening_hold_words: opening.holdWords } : {}),
          }
        : {}),
    };
  });
}

/**
 * §258. Disown a half-built row instead of leaving it approvable.
 *
 * `content_items` is inserted as soon as the copy is written; the voiceover,
 * the render and the beats all land on it afterwards. So an abort anywhere in
 * that tail leaves a row that looks finished — status `pending_approval`,
 * `ai_components` of `{copy}`, no audio, no render — a video with no video,
 * sitting in the approval queue where an operator sees a piece rather than a
 * failure.
 *
 * The rejected-voiceover path is the live case: the gate correctly refuses the
 * script, the `continue` skips the render, and the log line read "nothing
 * queued", which stopped being true the moment the insert moved ahead of the
 * gates. Gotcha 6, one table over — a skipped step is not a passed step.
 *
 * Marked `failed` with the reason rather than deleted: why a piece did not get
 * made is the part worth keeping.
 *
 * Conditional on `pending_approval` so it can only ever disown a row this run
 * left half-built. A piece an operator has already approved, or one a later
 * stage already failed for its own reason, is not overwritten.
 */
export async function disownPartialContentItem(
  pool: HandlerContext['pool'],
  itemId: string | null,
  why: string,
): Promise<void> {
  if (!itemId) return;
  await pool.query(
    `update content_items
        set status = 'failed',
            generation_meta = coalesce(generation_meta, '{}'::jsonb) || $2::jsonb
      where id = $1 and status = 'pending_approval'`,
    [itemId, JSON.stringify({ failed_because: why })],
  );
  /**
   * The render rows go with it, or they wait forever.
   *
   * `generate` inserts the Remotion render row but deliberately does not
   * enqueue it — `tts` releases it once the audio exists, because rendering
   * first would produce a silent video of the wrong duration. The `tts`
   * enqueue is the *last* statement in the video block, so anything that
   * throws between the two leaves a render sitting in `queued` with no job
   * that will ever claim it and no error to explain it. Three of those were
   * live, the oldest eleven hours old.
   *
   * Failed rather than released: releasing would render a video for a piece
   * whose script was rejected, which is the silent-video case the contract
   * exists to prevent.
   */
  await pool.query(
    `update renders
        set status = 'failed',
            error = $2
      where content_item_id = $1 and status = 'queued'`,
    [itemId, `Abandoned with the item that owned it: ${why}`],
  );
}

/**
 * §268. What the photograph should be of, in the product's own words.
 *
 * Reads the artifact's headline and nothing else, so this stays true for any
 * product attached to Halyard: whatever the connector says the piece is about
 * is what gets photographed. Returns null when there is no usable subject
 * rather than inventing one — a generic stock-looking prompt is worse than no
 * picture, because it is the thing that reads as generated.
 */
export function subjectForImage(
  artifact: { headline?: string | null } | null,
  fallbackTitle: string | null,
): string | null {
  const raw = (artifact?.headline ?? fallbackTitle ?? '').trim();
  if (raw.length < 8) return null;
  /* Strip a trailing full stop so the prompt reads as a noun phrase. */
  return raw.replace(/[.!?]+$/, '');
}

/**
 * §313. What a piece is *about*, from what it actually says.
 *
 * The hero photograph was generated from the artifact's headline before the
 * format had written a word, so a quiz about the history of gluten was
 * illustrated with whatever recipe was adapted that morning. A picture that has
 * nothing to do with the video is worse than no picture: it reads as stock, and
 * stock is the thing that makes an account look automated.
 *
 * The opening slot is the subject. Every format in the catalogue puts its
 * subject there — a quiz's `title`, a history's `hook`, a myth's `myth` — and
 * it is a line written *for this piece*, which is exactly what a picture of it
 * should be generated from.
 *
 * Returns null when there is nothing usable, so the caller falls back to the
 * artifact rather than generating a picture of an empty string.
 */
export function subjectFromFormat(
  slots: Array<{ key: string; index: number; text: string }>,
): string | null {
  const opening = ['title', 'hook', 'myth', 'question'];
  for (const key of opening) {
    const slot = slots.find((s) => s.key === key && s.index === 0);
    const text = slot?.text?.trim().replace(/[.!?]+$/, '');
    /* Long enough to describe something; a three-word slot is not a subject. */
    if (text && text.length >= 12) return text;
  }
  return null;
}

/**
 * §395. The serving counts a scaling card needs, from the artifact's own shape.
 *
 * Kept in the worker rather than in `@halyard/render`, because it reads a
 * *product's* response — `originalServings` and `servings` are RecipeFix's
 * words. The render package draws cards for any product and must not learn one
 * product's vocabulary.
 *
 * Returns null when either number is missing or they are equal: a scaling card
 * showing four servings becoming four servings is arithmetic about nothing.
 */
function scalingServings(
  artifact: { raw?: unknown } | null,
): { from: number; to: number } | null {
  const raw = (artifact?.raw ?? {}) as Record<string, unknown>;
  const from = Number(raw.originalServings);
  const to = Number(raw.servings);
  if (!Number.isFinite(from) || !Number.isFinite(to)) return null;
  if (from <= 0 || to <= 0 || from === to) return null;
  return { from, to };
}

interface TargetContentItem {
  id: string;
  product_id: string;
  account_id: string | null;
  platform: SlopPlatform;
  persona: 'brand' | 'founder';
  format: string;
  category: string;
  body: string;
  status: string;
  concept_id: string | null;
  brief_id: string | null;
  campaign_id: string | null;
  generation_meta: Record<string, unknown> | null;
}

/** The scheduled row owns the media shape; production may not mutate it. */
function postTypeForTargetMedia(format: string): PostTypeId | null {
  switch (format) {
    case 'video': return 'short_video';
    case 'carousel': return 'carousel_images';
    case 'image': return 'single_image';
    case 'pin': return 'pin';
    case 'story': return 'story';
    case 'text': return 'caption_only';
    default: return null;
  }
}

/**
 * Prefer the CreativePackage treatment over a category default.
 *
 * The category says what job the post serves. The treatment says how this
 * particular package was deliberately designed to tell it. Conflating the two
 * turned a selected comparison into a quiz simply because both were
 * "community" pieces.
 */
export function shouldNarrateVideo(input: {
  operatorVoice?: string | null;
  audioMode?: string | null;
  productionHasVoice: boolean;
}): boolean {
  if (input.operatorVoice === 'off') return false;
  if (input.operatorVoice === 'on') return true;
  if (input.audioMode === 'narrated') return true;
  if (['silent_captioned', 'natural_sound', 'text_only'].includes(input.audioMode ?? '')) {
    return false;
  }
  return input.productionHasVoice;
}

export function postFormatForTarget(
  target: TargetContentItem,
  treatment?: CreativeType | null,
): string | null {
  switch (treatment) {
    case 'comparison': return 'comparison';
    case 'myth_fact': return 'myth_fact';
    case 'listicle': return 'tips';
    case 'how_to':
    case 'tutorial':
      return target.category === 'product' && target.format === 'video' ? 'walkthrough' : 'tips';
    case 'before_after': return 'transformation';
    case 'feature_demo':
      return target.format === 'video' ? 'walkthrough' : 'transformation';
    default:
      break;
  }
  switch (target.category) {
    case 'transformation': return 'transformation';
    case 'education': return 'tips';
    case 'community': return 'myth_fact';
    case 'product': return target.format === 'video' ? 'walkthrough' : 'transformation';
    case 'founder_insight': return 'origin';
    default: return null;
  }
}

interface PackageArtifactRow {
  id: string;
  kind: string;
  raw: unknown;
  headline: string | null;
  highlights: unknown;
  visual_hints: string[];
  imagery: unknown;
}

function hydratePackageArtifact(row: PackageArtifactRow): ProductArtifact {
  const imagery = Array.isArray(row.imagery)
    ? row.imagery.flatMap((value) => {
        if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
        const source = value as Record<string, unknown>;
        const retrievedAt =
          typeof source.retrievedAt === 'string' && source.retrievedAt
            ? new Date(source.retrievedAt)
            : undefined;
        return [{ ...source, ...(retrievedAt ? { retrievedAt } : {}) }] as NonNullable<ProductArtifact['imagery']>;
      })
    : [];

  return {
    kind: row.kind,
    raw: row.raw,
    headline: row.headline ?? 'Product output',
    highlights: Array.isArray(row.highlights)
      ? (row.highlights as ProductArtifact['highlights'])
      : [],
    visualHints: row.visual_hints ?? [],
    ...(imagery.length > 0 ? { imagery } : {}),
  };
}

async function lockedPackageArtifact(
  pool: HandlerContext['pool'],
  productId: string,
  conceptId: string,
): Promise<{ id: string; artifact: ProductArtifact } | null> {
  const { rows } = await pool.query<PackageArtifactRow>(
    `select id,kind,raw,headline,highlights,visual_hints,imagery
       from product_artifacts
      where product_id=$1 and concept_id=$2
      order by fetched_at asc
      limit 1`,
    [productId, conceptId],
  );
  const row = rows[0];
  return row ? { id: row.id, artifact: hydratePackageArtifact(row) } : null;
}

async function lockPackageArtifact(
  pool: HandlerContext['pool'],
  productId: string,
  conceptId: string,
  artifact: ProductArtifact,
): Promise<{ id: string; artifact: ProductArtifact }> {
  const imagery = (artifact.imagery ?? []).map((image) => ({
    ...image,
    ...(image.retrievedAt ? { retrievedAt: image.retrievedAt.toISOString() } : {}),
  }));

  const { rows } = await pool.query<PackageArtifactRow>(
    `insert into product_artifacts
       (product_id,kind,request_key,request,raw,headline,highlights,visual_hints,imagery,concept_id,hit_count)
     values ($1,$2,$3,$4::jsonb,$5::jsonb,$6,$7::jsonb,$8,$9::jsonb,$10,1)
     on conflict (product_id,request_key) do update
       set hit_count=product_artifacts.hit_count+1
     returning id,kind,raw,headline,highlights,visual_hints,imagery`,
    [
      productId,
      artifact.kind,
      `creative-package:${conceptId}`,
      JSON.stringify({ conceptId, source: 'creative_package_v1' }),
      JSON.stringify(artifact.raw),
      artifact.headline,
      JSON.stringify(artifact.highlights),
      artifact.visualHints,
      JSON.stringify(imagery),
      conceptId,
    ],
  );

  const row = rows[0];
  if (!row) throw new Error(`failed to lock product artifact for creative package ${conceptId}`);
  return { id: row.id, artifact: hydratePackageArtifact(row) };
}

export async function generateHandler(job: Job, ctx: HandlerContext): Promise<void> {
  const productId = String(job.payload.productId ?? '').trim();
  if (!productId) {
    throw new PermanentJobFailure(
      'Generation job is missing productId.',
      'A product-neutral worker may never silently borrow another product\'s Brain, voice or evidence.',
    );
  }
  const targetContentItemId = String(job.payload.targetContentItemId ?? '').trim() || null;
  const targetItem = targetContentItemId
    ? (
        await ctx.pool.query<TargetContentItem>(
          `select id,product_id,account_id,platform,persona,format,category,body,status,
                  concept_id,brief_id,campaign_id,generation_meta
             from content_items where id=$1`,
          [targetContentItemId],
        )
      ).rows[0] ?? null
    : null;
  if (targetContentItemId && !targetItem) {
    throw new PermanentJobFailure(
      `Target content item ${targetContentItemId} does not exist.`,
      'A scheduled target row cannot appear on retry.',
    );
  }
  if (targetItem && targetItem.product_id !== productId) {
    throw new PermanentJobFailure(
      `Target content item ${targetItem.id} belongs to ${targetItem.product_id}, not ${productId}.`,
      'Cross-product generation is never a retryable state.',
    );
  }
  if (targetItem && targetItem.body.trim() !== '') {
    ctx.log('targeted staged item already has copy, preserving it', {
      contentItemId: targetItem.id,
      source: targetItem.generation_meta?.source ?? null,
    });
    return;
  }
  if (targetItem && targetItem.status !== 'draft') {
    throw new PermanentJobFailure(
      `Target content item ${targetItem.id} is ${targetItem.status}, not draft.`,
      'The mature generator may fill only untouched scheduled scaffolding.',
    );
  }

  /**
   * Built on first use rather than at the top.
   *
   * Constructing it eagerly meant a run the guards below were about to refuse
   * still died on a missing API key, and it died *before* logging the reason it
   * was going to be refused — so the operator saw a credential error for a job
   * that was never going to generate anything anyway.
   */
  let cached: LlmClient | null = (job.payload.llm as LlmClient | undefined) ?? null;
  /**
   * Wrapped so every agent that runs inside this job is recorded.
   *
   * One wrapper covers the copywriter, the VO scriptwriter, the hook generator
   * and the payoff verifier, because they all reach the model through this
   * client. Instrumenting the seam rather than the four call sites means a
   * fifth agent added here is recorded without anyone remembering to.
   */
  const llmFor = (): LlmClient =>
    (cached ??= recordingClient(
      ctx.pool,
      /*
       * §398. A fallback that says so.
       *
       * "Which model wrote this" is the first question asked when output
       * quality moves, so a silent switch to the other provider would be worse
       * than none. The run records it like any other decision.
       */
      (ctx.createLlm ?? createLlmClient)(process.env, (from, to, because) =>
        ctx.log('model provider fell back', {
          from,
          to,
          because: `${from} could not serve this request: ${because}`,
        }),
      ),
      { trigger: 'job', triggerRef: job.id },
    ));

  // A campaign slot has already been told what it is for, so it takes a
  // different path: no idea selection, no mix arithmetic, just the words.
  if (job.payload.contentItemId) {
    await fillCampaignSlot(job, ctx, llmFor());
    return;
  }

  /**
   * The calibration batch is what *makes* calibration possible.
   *
   * Milestone 51 found this deadlocked: `startCalibrationBatch` enqueues a
   * generate job with `calibration: true`, and the guard below refused it
   * because `step_calibration_done` was false — which is exactly what the batch
   * exists to make true. The job was consumed and silently did nothing, so the
   * onboarding wizard simply never produced its twenty drafts.
   *
   * A calibration run still needs a voice and a brief to write from. It just
   * does not need calibration to have already happened.
   */
  const calibration = job.payload.calibration === true;
  const autonomousCalibration = job.payload.autonomous === true;
  const mayRunBeforeCalibration = calibration || autonomousCalibration;

  // ── Cold-start guard (build pack §2) ─────────────────────────────────────
  const onboarding = await ctx.pool.query<{
    step_ingest_done: boolean;
    step_voice_done: boolean;
    step_calibration_done: boolean;
    step_templates_done: boolean;
  }>('select * from onboarding_state where product_id = $1', [productId]);

  const state = onboarding.rows[0];
  const incomplete = !state
    ? ['ingest', 'voice', ...(mayRunBeforeCalibration ? [] : ['calibration']), 'templates']
    : [
        !state.step_ingest_done && 'ingest',
        !state.step_voice_done && 'voice',
        !mayRunBeforeCalibration && !state.step_calibration_done && 'calibration',
        !state.step_templates_done && 'templates',
      ].filter(Boolean);

  if (incomplete.length > 0) {
    ctx.log('generation blocked: first-run wizard incomplete', { productId, incomplete });
    await notify(
      ctx,
      'connector_down',
      'info',
      'Daily generation did not run',
      `The first-run wizard is not finished: ${incomplete.join(', ')} still outstanding. ` +
        'Halyard will not produce content until the voice is calibrated.',
    );
    return;
  }

  const settings = await ctx.pool.query<{ generation_enabled: boolean }>(
    'select generation_enabled from settings where id = true',
  );
  if (!settings.rows[0]?.generation_enabled) {
    ctx.log('generation disabled in settings', { productId });
    return;
  }

  if (calibration) ctx.log('calibration batch', { productId, limit: job.payload.limit });
  if (autonomousCalibration && !state?.step_calibration_done) {
    ctx.log('autonomous calibration draft allowed before review milestone', {
      productId,
      limit: job.payload.limit,
    });
  }

  // ── Product context ──────────────────────────────────────────────────────
  const productRows = await ctx.pool.query<{
    id: string;
    name: string;
    brief_summary: string | null;
    brief_markdown: string | null;
    content_rules: {
      forbidden_claims?: string[];
      banned_phrases?: string[];
      /**
       * Rules the operator accepted from a rejection cluster. Written by
       * `acceptCluster`, and until now read by nothing at all — accepting a
       * pattern moved a row's status and changed no output. They are guidance
       * in prose, not substrings, so they join the copywriter's DO NOT list
       * rather than the slop filter's ban lists.
       */
      operator_rules?: string[];
    };
    connector_type: 'mcp' | 'rest' | 'none';
    connector_config: Record<string, unknown>;
    destinations: ProductDestinations;
    /* §372. The motif pack a screenplay's gestures are drawn from. */
    brand_tokens: Record<string, unknown> | null;
  }>('select * from products where id = $1', [productId]);

  const product = productRows.rows[0];
  if (!product) throw new Error(`product ${productId} not found`);
  const manualBrief = product.brief_summary ?? product.brief_markdown;
  const brainContext = await buildProductMarketingContext(ctx.pool, productId, manualBrief);
  if (brainContext) product.brief_summary = brainContext;

  /*
   * CreativePackage v1: a concept explicitly selected in the Floor is an
   * operator decision, not a hint. Before this branch existed `selectConcept`
   * enqueued `conceptId` and this handler never read it at all — the UI could
   * say "build this" while generation quietly selected something else.
   */
  const requestedConceptId = String(job.payload.conceptId ?? targetItem?.concept_id ?? '').trim() || null;
  const requestedConcept = requestedConceptId
    ? (
        await ctx.pool.query<{
          id: string;
          product_id: string;
          idea_id: string | null;
          title: string;
          premise: string;
          hook: string | null;
          audience: string | null;
          objective: string;
          family: string | null;
          story_structure: Record<string, unknown> | null;
          visual_treatment: Record<string, unknown> | null;
          audio_direction: Record<string, unknown> | null;
          evidence_requirements: Array<{ kind?: string; detail?: string }> | null;
          retention_strategy: string | null;
          status: string;
        }>(
          `select id, product_id, idea_id, title, premise, hook, audience, objective,
                  family, story_structure, visual_treatment, audio_direction,
                  evidence_requirements, retention_strategy, status
             from concepts where id=$1 and product_id=$2`,
          [requestedConceptId, productId],
        )
      ).rows[0] ?? null
    : null;
  if (requestedConceptId && !requestedConcept) {
    throw new PermanentJobFailure(
      `Selected concept ${requestedConceptId} does not exist for product ${productId}.`,
      'The operator-selected CreativePackage cannot be resolved; retrying cannot create it.',
    );
  }
  if (requestedConcept && ['rejected', 'expired'].includes(requestedConcept.status)) {
    throw new PermanentJobFailure(
      `Selected concept ${requestedConcept.id} is ${requestedConcept.status} and cannot be built.`,
      'The concept was deliberately retired; an automatic retry must not resurrect it.',
    );
  }
  const requestedTreatment =
    requestedConcept && typeof requestedConcept.story_structure?.treatment === 'string'
      ? (requestedConcept.story_structure.treatment as CreativeType)
      : null;
  const targetVariation =
    targetItem?.generation_meta?.creative_variation &&
    typeof targetItem.generation_meta.creative_variation === 'object' &&
    !Array.isArray(targetItem.generation_meta.creative_variation)
      ? (targetItem.generation_meta.creative_variation as Record<string, unknown>)
      : null;
  const requestedMediaMode =
    typeof targetVariation?.mediaMode === 'string' ? targetVariation.mediaMode : null;
  const requestedAudioMode =
    typeof targetVariation?.audioMode === 'string' ? targetVariation.audioMode : null;
  const strategyDecisionId = String(job.payload.strategyDecisionId ?? '').trim() || null;
  const strategyDecision = strategyDecisionId
    ? (
        await ctx.pool.query<{
          id: string;
          product_id: string;
          account_id: string;
          platform: string;
          signal_id: string | null;
          preferred_treatments: string[];
          avoid_treatments: string[];
        }>(
          `select id, product_id, account_id, platform, signal_id,
                  preferred_treatments, avoid_treatments
             from strategy_decisions
            where id=$1 and product_id=$2`,
          [strategyDecisionId, productId],
        )
      ).rows[0] ?? null
    : null;
  if (strategyDecisionId && !strategyDecision) {
    throw new PermanentJobFailure(
      `Strategy decision ${strategyDecisionId} does not exist for product ${productId}.`,
      'An autonomous generation job must be traceable to the decision that created it.',
    );
  }
  const preferredSignalId =
    String(job.payload.preferredSignalId ?? strategyDecision?.signal_id ?? '').trim() || null;
  let requestedConceptIdeaId: string | null = null;

  const proposed = await ctx.pool.query<{
    id: string;
    title: string;
    angle: string;
    category: IdeaCandidate['category'];
    embedding: number[] | null;
  }>(
    `select id, title, angle, category, embedding from ideas
      where product_id = $1 and status = 'proposed'
        and (snoozed_until is null or snoozed_until < now())
        and (expires_at is null or expires_at > now())`,
    [productId],
  );

  /**
   * Nothing proposed — so propose some, rather than returning.
   *
   * `ideas` is the entry point of this whole pipeline and its **only writer in
   * the repository was `supabase/seed-demo.sql`**. So this branch was taken on
   * every scheduled run: log "no proposed ideas to draft", return, and nothing
   * was ever generated. Meanwhile `signals` — written by `collect_watch_terms`
   * when a question recurs — was read by nothing at all. Two adjacent breaks
   * that made observation and generation unable to meet.
   *
   * The proposer runs here, at the moment the shortage is discovered, because
   * that needs no new job kind and therefore no migration. It proposes only;
   * `scoreIdeas` and `selectIdeas` still decide, and every QC gate still runs.
   */
  /*
   * §399. An operator's brief *is* an idea.
   *
   * The Floor asks "what do you want to publish", takes a subject, and enqueues
   * a job carrying it. This handler then went looking for a *proposed idea*,
   * found none because the signals were stale, logged "no proposed ideas to
   * draft, and none could be proposed" and returned — having ignored the
   * subject entirely.
   *
   * So briefing the room did nothing, silently, and the job reported success.
   * The operator saw a floor that started and stopped.
   *
   * A person who typed the subject has supplied the strongest signal there is;
   * needing the idea pipeline to independently invent the same thought is
   * backwards. The brief is written in as a proposed idea and everything
   * downstream — scoring, selection, every QC gate — runs on it unchanged.
   */
  const briefed = (job.payload.subject as string | undefined)?.trim();
  /* §403. Which row the operator typed, so the novelty floor can let it past. */
  let briefedIdeaId: string | null = null;

  if (preferredSignalId && !requestedConcept && !briefed) {
    let targeted = await ctx.pool.query<{
      id: string;
      title: string;
      angle: string;
      category: IdeaCandidate['category'];
      embedding: number[] | null;
    }>(
      `select id, title, angle, category, embedding
         from ideas
        where product_id=$1 and status='proposed'
          and $2::uuid = any(source_signals)
        order by created_at desc`,
      [productId, preferredSignalId],
    );

    if (targeted.rows.length === 0) {
      await proposeFromSignals(ctx, product, llmFor(), { onlySignalIds: [preferredSignalId] });
      targeted = await ctx.pool.query(
        `select id, title, angle, category, embedding
           from ideas
          where product_id=$1 and status='proposed'
            and $2::uuid = any(source_signals)
          order by created_at desc`,
        [productId, preferredSignalId],
      );
    }

    proposed.rows.length = 0;
    proposed.rows.push(...targeted.rows);
    if (proposed.rows.length === 0) {
      ctx.log('autonomous signal produced no usable idea', {
        productId,
        signalId: preferredSignalId,
        strategyDecisionId,
      });
      return;
    }
    ctx.log('autonomous signal controls this run', {
      productId,
      signalId: preferredSignalId,
      strategyDecisionId,
      proposals: proposed.rows.length,
    });
  }

  if (requestedConcept) {
    let backing: {
      id: string;
      title: string;
      angle: string;
      category: IdeaCandidate['category'];
      embedding: number[] | null;
    } | null = null;

    if (requestedConcept.idea_id) {
      const existing = await ctx.pool.query<{
        id: string;
        title: string;
        angle: string;
        category: IdeaCandidate['category'];
        embedding: number[] | null;
      }>(
        `select id, title, angle, category, embedding from ideas where id=$1 and product_id=$2`,
        [requestedConcept.idea_id, productId],
      );
      backing = existing.rows[0] ?? null;
    }

    if (!backing) {
      const treatment = requestedTreatment ?? undefined;
      const category =
        targetItem && IDEA_CATEGORIES.includes(targetItem.category as (typeof IDEA_CATEGORIES)[number])
          ? (targetItem.category as IdeaCandidate['category'])
          : contentCategoryForFamily(
              requestedConcept.family as Parameters<typeof contentCategoryForFamily>[0],
              treatment,
            );
      const created = await ctx.pool.query<{
        id: string;
        title: string;
        angle: string;
        category: IdeaCandidate['category'];
        embedding: number[] | null;
      }>(
        `insert into ideas
           (product_id, title, angle, category, source_signals, score, score_breakdown, status)
         values ($1,$2,$3,$4,'{}'::uuid[],1,'{"operator_concept":1}'::jsonb,'selected')
         returning id, title, angle, category, embedding`,
        [productId, requestedConcept.title, requestedConcept.premise, category],
      );
      backing = created.rows[0] ?? null;
      if (backing) {
        await ctx.pool.query(
          `update concepts set idea_id=coalesce(idea_id,$2), status='selected',
                               selected_at=coalesce(selected_at,now()), updated_at=now()
            where id=$1`,
          [requestedConcept.id, backing.id],
        );
      }
    }

    if (!backing) throw new PermanentJobFailure(
      'Selected concept could not be given a backing idea.',
      'The selected package has no buildable idea lineage and retrying the same database state cannot change that.',
    );
    proposed.rows.length = 0;
    proposed.rows.push(backing);
    requestedConceptIdeaId = backing.id;
    briefedIdeaId = backing.id;
    ctx.log('operator-selected concept controls this run', {
      conceptId: requestedConcept.id,
      ideaId: backing.id,
      treatment: requestedTreatment,
      premise: requestedConcept.premise.slice(0, 160),
    });
  }

  /*
   * §403. A brief wins outright. It used to win only when the idea table
   * happened to be empty.
   *
   * `proposed.rows.length === 0 && briefed` reads as a reasonable fallback and
   * is a race with the contents of a table. One leftover idea — refused for
   * novelty, therefore permanently stuck as `proposed` — was enough to make the
   * Floor swallow the operator's subject and report "every idea was refused",
   * which is §399's failure wearing different clothes: the operator briefed the
   * room, the room did something else, and said it was done.
   *
   * A person who typed a subject has asked for a piece about *that*. So the
   * brief does not join the pool, it **replaces** it. Whatever was queued is
   * still queued and still runs on the next scheduled batch.
   */
  if (briefed && !requestedConcept) {
    const written = await ctx.pool.query<{
      id: string;
      title: string;
      angle: string;
      category: IdeaCandidate['category'];
      embedding: number[] | null;
    }>(
      `insert into ideas (product_id, title, angle, category, source_signals, score,
                          score_breakdown, status, embedding)
       values ($1, $2, $3, $4, '{}'::uuid[], 1, '{"operator": 1}'::jsonb, 'proposed', $5)
       returning id, title, angle, category, embedding`,
      [
        productId,
        briefed.slice(0, 200),
        /* The angle is the brief itself: it is what the operator actually asked for. */
        briefed.slice(0, 500),
        /*
         * `education` rather than `product`: a brief is not a claim about the
         * product, and mis-filing it would let it through a mix ceiling meant
         * for promotional posts.
         */
        'education',
        /*
         * §403. A brief is embedded like any other idea.
         *
         * Not so it can be *refused* — the operator asked for this one, and it
         * runs whatever its novelty. It is embedded so it becomes part of the
         * history the *next* idea is measured against. An unembedded brief is a
         * hole in that history, and the topic an operator briefed by hand is
         * exactly the one a proposal is most likely to duplicate next week.
         */
        await new OpenAIEmbeddingClient()
          .embed([briefed])
          .then((v) => (v[0] ? JSON.stringify(v[0]) : null))
          .catch((err: Error) => {
            ctx.log('briefed idea stored without an embedding', { reason: err.message });
            return null;
          }),
      ],
    );
    proposed.rows.length = 0;
    proposed.rows.push(...written.rows);
    briefedIdeaId = written.rows[0]?.id ?? null;
    ctx.log('briefed idea written', {
      productId,
      because: `the operator asked for "${briefed.slice(0, 80)}", which is the idea`,
    });
  }

  if (proposed.rows.length === 0) {
    const filled = await proposeFromSignals(ctx, product, llmFor());
    if (filled === 0) {
      ctx.log('no proposed ideas to draft, and none could be proposed', { productId });
      return;
    }

    const refreshed = await ctx.pool.query<{
      id: string;
      title: string;
      angle: string;
      category: IdeaCandidate['category'];
      embedding: number[] | null;
    }>(
      `select id, title, angle, category, embedding from ideas
        where product_id = $1 and status = 'proposed'
          and (snoozed_until is null or snoozed_until < now())
          and (expires_at is null or expires_at > now())`,
      [productId],
    );
    proposed.rows = refreshed.rows;
    if (proposed.rows.length === 0) return;
  }

  // ── Mix state, straight from the database functions ──────────────────────
  const mixActual = await ctx.pool.query<{ category: string; published: number; share: string }>(
    'select * from content_mix_actual($1, $2, 21)',
    [productId, 'brand'],
  );
  const productShare = await ctx.pool.query<{ product_content_share: string }>(
    'select product_content_share($1, $2, 14)',
    [productId, 'brand'],
  );
  const voice = await ctx.pool.query<{
    display_name: string;
    description: string;
    do_rules: string[];
    dont_rules: string[];
    examples: Array<{ platform?: string; text: string; why_good?: string }>;
    anti_examples: Array<{ text: string; why_bad?: string }>;
    mix_targets: Record<string, number>;
  }>(`select * from brand_voices where product_id = $1 and persona = 'brand'`, [productId]);

  const voiceRow = voice.rows[0];
  if (!voiceRow) throw new Error(`no brand voice configured for ${productId}`);

  const templates = await ctx.pool.query<{ id: string; format: string }>(
    'select id, format from templates where (product_id = $1 or product_id is null) and enabled',
    [productId],
  );
  const enabledTemplates = templates.rows.map((t) => t.id);

  const recentEmbeddings = (
    await ctx.pool.query<{ embedding: number[] | null }>(
      `select embedding from ideas
        where product_id = $1 and status = 'used' and created_at > now() - interval '60 days'`,
      [productId],
    )
  ).rows
    .map((r) => r.embedding)
    .filter((e): e is number[] => Array.isArray(e));

  // The campaign whose window contains right now, if there is one. `ends_at`
  // does the reverting, so nothing has to be turned off by hand.
  const runningCampaign = await ctx.pool.query<{
    id: string;
    product_mix_ceiling: string;
    starts_at: string;
    ends_at: string;
    status: string;
  }>(
    `select id, product_mix_ceiling, starts_at, ends_at, status
       from campaigns
      where product_id = $1 and status in ('staged', 'running')
        and now() between starts_at and ends_at
      order by starts_at desc limit 1`,
    [productId],
  );

  const campaignRow = runningCampaign.rows[0];
  const mixOverride = effectiveProductCeiling({
    baseCeiling: PRODUCT_CONTENT_CEILING,
    campaign: campaignRow
      ? {
          productMixCeiling: Number(campaignRow.product_mix_ceiling),
          startsAt: new Date(campaignRow.starts_at),
          endsAt: new Date(campaignRow.ends_at),
          status: campaignRow.status,
        }
      : null,
  });

  /**
   * What each category has actually converted at, so scoring can learn.
   *
   * `IdeaCandidate.historicalConversion` has existed since the scorer was
   * written and **nothing has ever supplied it**, so every idea scored on the
   * `?? 0.5` neutral. That is the right answer today — `performance_scores` is
   * empty because nothing has published — and it would have stayed 0.5 forever
   * afterwards, which is the difference between a cold start and a loop that
   * never closes.
   *
   * Wiring it now costs nothing and changes nothing: with no rows the map is
   * empty, the candidates carry `undefined`, and the neutral still applies. The
   * moment a publication is scored, the edge is already connected.
   *
   * Averaged per category rather than per idea because that is the grain the
   * scorer asks for — "mean conversion of similar past content" — and a single
   * post's score is noise at the volumes this operates at.
   */
  const conversionByCategory = await ctx.pool.query<{ category: string; mean: string }>(
    `select ci.category, avg(ps.conversion_score) as mean
       from performance_scores ps
       join content_items ci on ci.id = ps.content_item_id
      where ci.product_id = $1 and ps.conversion_score is not null
      group by ci.category`,
    [productId],
  );
  const historical = new Map(
    conversionByCategory.rows.map((r) => [r.category, Number(r.mean)]),
  );

  const { selected, rejected } = selectIdeas(
    proposed.rows.map((row) => ({
      id: row.id,
      title: row.title,
      angle: row.angle,
      category: row.category,
      availableTemplates: enabledTemplates,
      embedding: row.embedding ?? undefined,
      /*
       * §403. A brief is exempt from the novelty floor and from nothing else.
       * The operator asked for this subject; refusing it as "too close to
       * something posted recently" answers a question nobody asked. Without
       * this, briefing the same subject twice reports success and produces
       * nothing — which is the exact failure §399 was written to end.
       */
      briefed: row.id === briefedIdeaId || row.id === requestedConceptIdeaId,
      // Undefined, not 0, when a category has never been measured. The scorer's
      // own `?? 0.5` is the honest neutral; a zero would be a measured failure.
      historicalConversion: historical.get(row.category),
    })),
    {
      targets: voiceRow.mix_targets as Record<IdeaCandidate['category'], number>,
      actual: Object.fromEntries(
        mixActual.rows.map((r) => [r.category, Number(r.share)]),
      ) as Record<IdeaCandidate['category'], number>,
      productShare14d: Number(productShare.rows[0]?.product_content_share ?? 0),
      postsPerCategory: Object.fromEntries(
        mixActual.rows.map((r) => [r.category, Number(r.published)]),
      ) as Record<IdeaCandidate['category'], number>,
    },
    {
      recentEmbeddings,
      limit: requestedConcept ? 1 : Number(job.payload.limit ?? 3),
      // Milestone 44: a running campaign lifts the product ceiling for its
      // window and lets it revert on its own.
      productCeiling: mixOverride.ceiling,
      /*
       * §260. A calibration batch is drafts for review, not posts. The mix
       * ceiling governs publishing, and at cold start it rejects every product
       * idea — the first one projects to 50% against a 15% cap — so the batch
       * that exists to start the account cannot contain the product.
       */
      calibration: calibration || Boolean(requestedConcept),
    },
  );

  if (mixOverride.active) {
    ctx.log('campaign mix override in force', {
      productId,
      ceiling: mixOverride.ceiling,
      reason: mixOverride.reason,
    });
  }

  for (const idea of rejected) {
    ctx.log('idea not selected', { id: idea.id, reason: idea.blockedReason });
    /*
     * §403. A refusal that will still be true tomorrow retires the idea.
     *
     * Found live, and it is worse than it looks. A novelty refusal loses to
     * history, and history only grows — so the idea can never become novel
     * again, stays `proposed`, and is re-scored and re-refused on every run
     * forever. One stuck idea made every subsequent run report "nothing to
     * make: every idea was refused", and — because the brief path only wrote a
     * subject when *nothing* was proposed — it also swallowed the operator's
     * brief on its way past.
     *
     * Only permanent refusals retire. The daily limit, a cooldown and the
     * product ceiling are all about today, and those ideas rightly wait and
     * compete again tomorrow.
     */
    if (idea.blockedPermanently) {
      await ctx.pool.query(
        `update ideas set status = 'rejected', reject_reason = $2 where id = $1`,
        [idea.id, idea.blockedReason ?? 'Refused permanently.'],
      );
    }
  }
  if (selected.length === 0) {
    /**
     * §360. A run that makes nothing has to say why.
     *
     * This was a bare `return`. The generation that followed the first real
     * quiz test ran for 111 seconds, reported `done`, produced no piece, and
     * wrote one event — because the idea pool was empty (the concept job had
     * died on an exhausted API key) so there were no rejections to log either,
     * and the only branch that spoke was the one that had nothing to say.
     *
     * The two cases read identically from outside and are completely different
     * problems: nothing was proposed, versus everything proposed was refused.
     * Naming which is the difference between "top up the key" and "the mix
     * ceiling is wrong".
     */
    ctx.log(
      proposed.rows.length === 0 ? 'nothing to make: no ideas proposed' : 'nothing to make: every idea was refused',
      {
        productId,
        proposed: proposed.rows.length,
        rejected: rejected.length,
        because:
          proposed.rows.length === 0
            ? 'The idea pool is empty. Concepts are generated by the `generate_concepts` job — check whether it is failing.'
            : 'Every proposed idea was blocked, and each reason is in the events above this one.',
      },
    );
    return;
  }

  // ── Accounts to draft for ────────────────────────────────────────────────
  const accounts = await ctx.pool.query<{
    id: string;
    platform: SlopPlatform;
    persona: 'brand' | 'founder';
    supported_formats: string[];
  }>(
    /*
     * §288. `onlyPlatform` narrows the run to one account.
     *
     * The Make page asks for one piece on one platform, and without this it
     * would draft for every connected account — five pieces from a button that
     * says "make it", four of them unasked for. Absent means every account,
     * which is what the scheduler wants.
     */
    `select id, platform, persona, supported_formats from social_accounts
      where product_id = $1 and capability_state <> 'disabled'
        and (access_token_enc is not null or provider_account_id is not null)
        and ($2::text is null or platform = $2)
        and ($3::uuid is null or id = $3)`,
    [
      productId,
      (job.payload.onlyPlatform as string | undefined) ?? targetItem?.platform ?? null,
      (job.payload.onlyAccountId as string | undefined) ?? targetItem?.account_id ?? null,
    ],
  );

  if (accounts.rows.length === 0) {
    ctx.log('no connected accounts, nothing to draft', {
      productId,
      /* Named, because "nothing to draft" reads very differently when a
         platform filter is what emptied the list. */
      onlyPlatform: (job.payload.onlyPlatform as string | undefined) ?? targetItem?.platform ?? null,
      onlyAccountId: (job.payload.onlyAccountId as string | undefined) ?? targetItem?.account_id ?? null,
    });
    return;
  }

  const connector = createConnector(product);

  /**

   * §268. The image client, built once for the run.

   *

   * Null when no key is configured, which is a supported state: the piece is

   * built without a photograph rather than failing. Illustration is an

   * upgrade, never a dependency.

   */

  const imageClient = process.env.OPENAI_API_KEY

    ? new OpenAiImageClient({ apiKey: process.env.OPENAI_API_KEY })

    : null;
  /*
   * §478. Real motion. Null when no PEXELS_API_KEY is set, which is a state,
   * not an error: the screenplay is told footage cannot be found and asks for
   * photographs, which is exactly what every piece before §478 was made of.
   */
  const stockFootage = createStockFootageClient();


  /**
   * §452. What is already waiting, per format.
   *
   * The scheduler's justification for the daily run says it is *"bounded by the
   * per-run idea limit, the cadence ceilings, and settings.generation_enabled"*.
   * This file did not contain the word cadence. Measured when that was noticed:
   * 31 pieces pending approval, **0 ever published**, 15 of them video against a
   * ceiling of five a week.
   *
   * Read once for the whole run, above the idea loop, because it has to be
   * known **before `generateSample`** — that call is one real RecipeFix credit
   * and 26 seconds, and buying an adaptation for a run that will draft nothing
   * is precisely the spend this rule exists to stop. The first version of this
   * check sat inside the account loop, below the purchase, with a comment
   * claiming otherwise.
   */
  const { rows: backlogRows } = await ctx.pool.query<{ format: string; pending: string }>(
    `select format, count(*)::text as pending
       from content_items
      where product_id = $1 and status = 'pending_approval'
      group by format`,
    [productId],
  );
  /* node-postgres returns count() as a string. */
  const backlog = new Map(backlogRows.map((r) => [r.format, Number(r.pending)]));

  /**
   * Whether any connected account has room for what it would make.
   *
   * An operator who asked for this piece is never refused — they have already
   * decided it is worth having, and a system that declined a direct request
   * because its own queue was full would be unusable. This governs the daily
   * run spending money unasked.
   */
  const operatorAsked = Boolean(
    job.payload.onlyPlatform || job.payload.postFormat || requestedConceptId || targetContentItemId,
  );
  /**
   * Every media kind an account could produce, not the one it prefers.
   *
   * The first version asked `chooseFormat` — and §453 then established that the
   * preference list is a guess which can differ from what the piece turns out
   * to be. A run where every account's *preferred* format was full would have
   * returned here without drafting, while the format it would actually have
   * made had room.
   *
   * So the guard is deliberately permissive: it exists to stop a run that can
   * produce nothing at all, and being wrong in that direction costs a purchase.
   * The precise per-format decision is made after the post type resolves, which
   * is where it can be right.
   */
  const roomAnywhere =
    operatorAsked ||
    accounts.rows.some((account) => {
      if (account.persona !== 'brand') return false;
      const supported = account.supported_formats ?? [];
      /**
       * An account that declares no formats is a different problem, and the
       * loop below reports it by name — "cannot take any format Halyard
       * produces". Treating it as *no room* would return here first and blame
       * a full queue for a broken account, which is a worse answer than the
       * true one and hides the account that needs reconnecting.
       *
       * Caught by a test that had been skipping for want of a database. This
       * guard is about how much work is waiting; it has nothing to say about an
       * account that can carry none of it.
       */
      if (supported.length === 0) return true;
      return supported.some((candidate) => shouldDraftMore(candidate, backlog.get(candidate) ?? 0).draft);
    });

  if (!roomAnywhere) {
    ctx.log('every connected account is already backed up, nothing drafted', {
      productId,
      pending: Object.fromEntries(backlog),
      because:
        'Two weeks of publishing is already waiting for approval on every format this product can make. Drafting more would spend money on a slot that does not exist. Approving or rejecting anything resumes it.',
    });
    return;
  }

  /*
   * §546. What this product talks about, read once for the whole run.
   *
   * The Brain verifies `content_pillars` and, until now, nothing ever read
   * them at generation. Halyard wrote Kinolog a piece of screenwriting advice
   * — good advice, for people making films, from a product whose competitors
   * are Letterboxd, Trakt and SIMKL and whose every pillar is about choosing
   * what to watch tonight. Nothing in the piece was false and nothing objected.
   */
  const pillarRows = await ctx.pool.query<{ key: string; value: string }>(
    `select key, value from product_facts
      where product_id = $1 and category = 'content_pillars' and status = 'verified'`,
    [productId],
  );
  const pillars = pillarRows.rows;

  for (const idea of selected) {
    /*
     * §546. Refused before the idea is claimed, so an off-pillar subject costs
     * nothing and the idea stays available. §453's rule: a piece that should
     * never have been started is not a failed piece.
     *
     * A product with no verified pillars has not disagreed with anything, and
     * `pillarFit` reports that as its own case rather than as "off-pillar".
     */
    const fit = pillarFit(`${idea.title}. ${idea.angle}`, pillars);
    if (requestedConcept) {
      ctx.log('selected CreativePackage bypasses automatic pillar refusal', {
        conceptId: requestedConcept.id,
        ideaId: idea.id,
        because:
          'The strategy/operator already selected this package. Product truth, claims and media still pass the normal downstream evidence/QC gates.',
      });
    } else if (pillars.length > 0 && !isOnPillar(fit)) {
      ctx.log('subject is outside what this product talks about', {
        productId,
        ideaId: idea.id,
        subject: idea.title,
        pillars: pillars.map((p) => p.key),
        because: fit.because,
      });
      continue;
    } else if (pillars.length > 0) {
      ctx.log('subject sits on a pillar', { ideaId: idea.id, pillar: fit.pillar?.key, because: fit.because });
    }

    /**
     * Claim the idea *before* spending anything on it.
     *
     * `generateSample` is one real RecipeFix credit and 26 seconds. This used
     * to mark the idea `selected` twenty lines further down, after the
     * adaptation had already been paid for — so a generate job that died
     * anywhere between the two left the idea `proposed`, and
     * `JOB_POLICY.generate` allows a second attempt which re-selected it and
     * bought the same adaptation again. §78 named this exposure; the ordering
     * is what made it reachable.
     *
     * Conditional on the current status and atomic, so two workers cannot both
     * claim it. A row count of zero means someone else has it.
     */
    if (!requestedConcept || idea.id !== requestedConceptIdeaId) {
      const claim = await ctx.pool.query(
        `update ideas set status = 'selected' where id = $1 and status = 'proposed' returning id`,
        [idea.id],
      );
      if (claim.rowCount === 0) {
        ctx.log('idea already claimed, not drafting twice', { ideaId: idea.id });
        continue;
      }
    } else {
      ctx.log('operator-selected concept bypasses automatic idea claim/refusal', {
        conceptId: requestedConcept.id,
        ideaId: idea.id,
      });
    }

    /**
     * §218. Ask for creative directions before writing one.
     *
     * Enqueued rather than awaited: a concept batch is a strategy-grade model
     * call, and blocking the draft on it would make one slow provider stall the
     * whole run. The batch lands for the operator to choose from, and the next
     * `generate` for this idea takes the highest-scoring buildable concept when
     * nobody has. Deduped per idea so a retry does not buy a second batch.
     */
    /*
     * §494. Bounded per day. Every generate enqueued a batch and every test
     * re-run made a new idea, so thirty-eight strategy-grade calls a day went
     * to concepts nobody opened. Three batches a day is more than an operator
     * chooses from; the Floor's own button is not bounded, because that is a
     * person asking.
     */
    if (!requestedConcept) {
      const { rows: batchesToday } = await ctx.pool.query<{ n: string }>(
        `select count(*)::text as n from jobs
          where kind = 'generate_concepts' and created_at >= date_trunc('day', now())`,
      );
      if (Number(batchesToday[0]?.n ?? 0) < 3) {
        await ctx.enqueue(
          'generate_concepts',
          { productId, ideaId: idea.id },
          { dedupeKey: `concepts:${idea.id}`, priority: 40 },
        );
      } else {
        ctx.log('concept batch skipped: three already today', { ideaId: idea.id });
      }
    }

    let artifact: ProductArtifact | null = null;
    let packageArtifactId: string | null = null;

    /* §515. Set when the operator named a dish the catalogue does not have. */

    let subjectUnmatched: { asked: string; adapted: string } | null = null;

    /**
     * §447. A format that does not need an artifact does not wait for one.
     *
     * `generateSample` ran unconditionally whenever a connector existed, so a
     * connector outage stopped *every* format — including `tips`, `history`,
     * `quiz` and `myth_fact`, all of which declare `needsArtifact: false`
     * precisely because they can be made on a day when nothing was adapted.
     * That is the whole reason the format family exists: **it is what keeps an
     * account posting.**
     *
     * Measured: a RecipeFix edge-function outage took sixty seconds and
     * produced nothing for a `tips` piece that never needed a recipe.
     *
     * Only when the operator named the format, because only then is it known
     * this early — the scheduler's own path picks a format per account, later,
     * and still calls for a sample. Skipping is also strictly cheaper: a
     * skipped adapt is a credit unspent, so the failure direction here is
     * saving money rather than losing it.
     */
    const askedFormat = job.payload.postFormat
      ? formatById(String(job.payload.postFormat))
      : null;
    const artifactIsNeeded = !askedFormat || askedFormat.needsArtifact;
    if (connector && !artifactIsNeeded) {
      ctx.log('no artifact needed for this format, connector not called', {
        format: askedFormat.id,
        because: `${askedFormat.name} is made from its own sources, so an adapted recipe would be spent and unused.`,
      });
    }

    if (connector && artifactIsNeeded) {
      try {
        /*
         * One CreativePackage, one real product artifact.
         *
         * A package may fan out to several social identities. If each variant
         * independently asks the connector for a sample, "the same idea" can
         * quietly become several different product outputs. The first
         * evidence-bearing variant locks the artifact and every sibling reuses
         * it. This is product-neutral: the connector decides what an artifact
         * is; Halyard only preserves package coherence.
         */
        const locked = requestedConcept
          ? await lockedPackageArtifact(ctx.pool, productId, requestedConcept.id)
          : null;

        if (locked) {
          packageArtifactId = locked.id;
          artifact = locked.artifact;
          ctx.log('reusing CreativePackage product artifact', {
            conceptId: requestedConcept?.id ?? null,
            artifactId: packageArtifactId,
          });
        } else {
          artifact = await connector.generateSample({
            intent: `${idea.title}. ${idea.angle}`,
            params: (job.payload.sampleParams as Record<string, unknown>) ?? {},
          });
          if (artifact && requestedConcept) {
            const persisted = await lockPackageArtifact(
              ctx.pool,
              productId,
              requestedConcept.id,
              artifact,
            );
            packageArtifactId = persisted.id;
            artifact = persisted.artifact;
            ctx.log('locked product artifact to CreativePackage', {
              conceptId: requestedConcept.id,
              artifactId: packageArtifactId,
            });
          }
        }

        /*
         * §515. When the catalogue has nothing like what was asked for, say so.
         *
         * §514 made the operator's subject choose the recipe by matching its
         * words against the catalogue's titles. It cannot conjure one that is
         * not there: asked for "classic shortcrust pastry", a 24-recipe
         * Discover catalogue containing no pastry falls back to the stable
         * hash and adapts Easy Baked Ziti. Everything downstream is then
         * coherent and about a dish nobody asked for, which is the shape §514
         * called worse than random because it looks deliberate.
         *
         * Not a refusal: a generic subject legitimately matches nothing and
         * should still produce a piece. It is a *disclosure* — the piece
         * records that its subject went unmatched, so an operator reading the
         * gallery sees why it is about something else instead of wondering.
         */
        const askedSubject = (job.payload.subject as string | undefined)?.trim();
        if (askedSubject && artifact) {
          const named = titleMatchScore(askedSubject, askedSubject) > 0;
          const matched = titleMatchScore(askedSubject, artifact.headline) > 0;
          if (named && !matched) {
            subjectUnmatched = {
              asked: askedSubject,
              adapted: artifact.headline,
            };
            ctx.log('the catalogue had nothing like the subject', {
              asked: askedSubject,
              adapted: artifact.headline,
              because:
                'The recipe is chosen from this week\'s Discover catalogue by matching the ' +
                'subject against its titles. Nothing matched, so the stable fallback chose. ' +
                'The piece is about the adapted recipe, not the subject.',
            });
          }
        }
      } catch (err) {
        if (err instanceof ConnectorUnavailableError) {
          /*
           * The claim is deliberately **not** released here.
           *
           * This error is raised after the adapt call has been attempted and
           * timed out, and a timeout does not prove nothing was spent — the
           * request may have reached RecipeFix and consumed a credit while the
           * response never came back. Releasing would let the retry buy it
           * again, which is the exact failure this ordering exists to prevent.
           *
           * One idea is consumed per outage, and the handler returns rather
           * than continuing, so the loss is one idea and not the batch. Ideas
           * are regenerated daily; credits are the operator's money.
           */
          // Generation pauses. The existing queue is unaffected.
          await notify(
            ctx,
            'connector_down',
            'critical',
            `${product.name} connector unreachable`,
            `${err.message} Generation is paused for this product; the queue is unaffected.`,
          );
          /**
           * §447. Say so in the job's own log, not only in a notification.
           *
           * This `return` was silent. The operator got a critical alert, and
           * the job's event trail read "briefed idea written" then "job done"
           * with sixty seconds of nothing between them — which is exactly what
           * a successful run that produced nothing looks like. Found while
           * watching a YouTube piece produce no content item and no error.
           *
           * The two audiences are different and both need telling: the
           * notification is for the person, this is for anyone reading why a
           * batch came back empty.
           */
          ctx.log('connector unreachable, generation paused for this product', {
            productId,
            ideaId: idea.id,
            because: err.message,
            /*
             * Named because it is the surprising part: the claim is held on
             * purpose. A timeout does not prove nothing was spent, and
             * releasing would let the retry buy the same credit again.
             */
            claim: 'held, because a timeout does not prove nothing was spent',
          });
          return;
        }
        throw err;
      }
    }

    for (const account of accounts.rows) {
      if (account.persona !== 'brand') continue; // founder posts are composed, not generated

      /*
       * §513. What cannot possibly publish is refused before it is written.
       *
       * `board_id` is required by every API that publishes a pin, and the
       * check for it sat after the research and the copy — because *routing*
       * a pin genuinely needs the draft to match a board by its tags. But
       * whether this account has **any** board is knowable before a word is
       * written, and when it has none no draft can help. The first Pinterest
       * pin ever attempted spent a research pass and a full format fill to
       * learn that the account has no boards at all.
       *
       * Only the empty case is hoisted. A board that exists but matches
       * nothing is still a routing decision and still needs the draft.
       */
      if (account.platform === 'pinterest') {
        const { rows: boards } = await ctx.pool.query<{ n: string }>(
          'select count(*)::text as n from pinterest_boards where account_id = $1',
          [account.id],
        );
        if (Number(boards[0]?.n ?? 0) === 0) {
          ctx.log('pinterest has no boards, nothing drafted', {
            platform: account.platform,
            because:
              'Every pin needs a board id at publish time, and this account has none. ' +
              'Writing a pin first would spend a research pass on something that cannot be filed.',
          });
          await notify(
            ctx,
            'connector_down',
            'warning',
            'Pinterest has no boards',
            `This Pinterest account has no boards, so no pin can be filed. Connect Pinterest and create ` +
              'at least one board, then re-sync. Nothing was drafted, and nothing was spent.',
          );
          continue;
        }
      }

      /**
       * §258. The row exists long before the piece does.
       *
       * `content_items` is inserted as soon as the copy is written, and the
       * voiceover, the render and the beats all land on it afterwards. So an
       * abort anywhere in that tail leaves a row that looks finished: status
       * `pending_approval`, `ai_components` of `{copy}`, no audio, no render —
       * a video with no video, sitting in the approval queue.
       *
       * Hoisted out of the `try` so the handler below can reach it. Null means
       * nothing was inserted for this account yet and there is nothing to
       * disown.
       */
      let insertedItemId: string | null = targetContentItemId;

      const disownPartialItem = (why: string) => disownPartialContentItem(ctx.pool, insertedItemId, why);


      try {
        /**
         * The format the account can actually take, rather than a guess.
         *
         * This was `platform === 'pinterest' ? 'pin' : 'image'`, and TikTok and
         * YouTube both declare `supportedFormats: ['video']` — so every draft
         * for either was an image neither could publish. Invisible so far only
         * because nothing has published.
         */
        const guessedFormat = chooseFormat(account.platform, account.supported_formats ?? []);

        /**
         * §452. Stop drafting into a queue nobody can empty.
         *
         * A buffer, not a ban: two weeks of publishing headroom, and clearing
         * the queue resumes it. Checked here rather than before the loop
         * because the format is per account — a TikTok video and a Threads text
         * post have completely different ceilings and one being full says
         * nothing about the other.
         *
         * Deliberately *before* anything is bought. An idea claimed and a
         * research pass run for a piece that should not have been drafted is
         * the money this exists to stop.
         */

        // One call per platform. Never one call producing all platforms.
        /**
         * §291. The shape is decided **before** the copy is written.
         *
         * It used to be chosen 230 lines later, after the draft — so every
         * caption was written and gated as a product demonstration whatever the
         * piece turned out to be. A quiz about the history of gluten had its
         * claims verified against a *recipe artifact*, failed 4 of 5, and was
         * abandoned three times running. The artifact was never going to
         * contain those claims; the check was a category error.
         *
         * The format is what the piece *is*, so nothing that depends on that
         * can be decided before it.
         */
        const chosenFormat = selectFormat({
          platform: account.platform,
          hasArtifact: Boolean(artifact),
          recentFormats: (await recentFormats(ctx, account.id)) as never,
          requested: (job.payload.postFormat as string | undefined) ?? (targetItem ? postFormatForTarget(targetItem, requestedTreatment) : null),
          canCite: true,
        });
        /**
         * §350. What kind of thing is being made, resolved once.
         *
         * Nothing asked this before. Media was decided by scattered conditions
         * — a carousel when the platform is Instagram *and* `carousel_6` is
         * enabled, a landscape render when the subtype says long-form — each a
         * local answer to a question nobody asked globally.
         *
         * So no stage could know what was being made. The voiceover stage could
         * not skip itself for a text post, because nothing told it there was no
         * video; it ran whenever its own conditions happened to pass. That is
         * how a voiceover came to be written from a caption.
         *
         * Resolved here, before anything is written, so every stage after this
         * can ask instead of infer.
         */
        const platformSupport = supportFromConstraints(
          account.platform,
          getAdapter(account.platform as never).constraints,
        );
        const resolvedType = resolvePostType({
          format: chosenFormat.format,
          platform: account.platform,
          available: postTypesForPlatform(platformSupport),
          requested: (job.payload.postType as PostTypeId | undefined) ?? (targetItem ? postTypeForTargetMedia(targetItem.format) : null),
        });



        if (!resolvedType) {
          /*
           * The format's own channel cannot be carried on this platform.
           * Refused *before the row is written*: a piece that cannot be
           * published is not a failed piece, it is a piece that should never
           * have been started, and a `failed` row for it would read as
           * something that broke.
           *
           * Substituting a different kind of piece is the alternative and is
           * worse — a quiz quietly becoming a transformation post is the
           * failure §304 exists to prevent.
           */
          ctx.log('no post type this platform can carry', {
            platform: account.platform,
            format: chosenFormat.format.id,
            channel: chosenFormat.format.channels[0],
          });
          continue;
        }

        /**
         * §453. The media the resolved post type actually needs.
         *
         * `chooseFormat` picks from a static preference list — Instagram's is
         * `['image', 'carousel', 'video']` — **before the post type is
         * resolved**, and nothing reconciled the two afterwards. So every
         * Instagram piece was recorded as an image: an operator asking for a
         * Short video got a `short_video` post type, a screenplay staged for
         * one, a 20.8-second Reels length band, a voiceover and a video render
         * — on a row that said `format: 'image'`.
         *
         * Measured: **all seven Instagram pieces in the database, every one of
         * them an image.** Instagram is the largest reach in this set and it
         * has never produced a video through the normal path.
         *
         * `PostType.requires.format` is the authority and says so in its own
         * doc comment: *"A value from the adapter's supportedFormats."* It is
         * derived from what the piece is, rather than guessed from what the
         * platform prefers, so it cannot disagree with the stages that ran.
         *
         * `chooseFormat` keeps its job — it is what the backlog check above
         * needs before a post type exists, and it is still the right answer for
         * a platform whose preference is its only signal.
         */
        const format = resolvedType.postType.requires.format;
        if (format !== guessedFormat) {
          ctx.log('media format resolved', {
            platform: account.platform,
            from: guessedFormat,
            to: format,
            because: `${resolvedType.postType.name} needs ${format}; the platform preference list guessed ${guessedFormat} before the post type was known.`,
          });
        }

        if (targetItem && format !== targetItem.format) {
          throw new PermanentJobFailure(
            `Target ${targetItem.id} is scheduled as ${targetItem.format}, but ${resolvedType.postType.id} resolved to ${format}.`,
            'A scheduled media shape is an operator/planner decision. Production may not mutate it on retry.',
          );
        }

        /**
         * §452. Per format, because a full video queue says nothing about text.
         *
         * Checked here rather than beside `chooseFormat`, which is where it
         * started: §453 established that the preference list's guess and the
         * resolved media can differ, and a backlog rule counting an Instagram
         * Reel against the image ceiling would be measuring the wrong queue.
         * Everything between here and there is pure, so nothing is bought in
         * the meantime.
         */
        const room = operatorAsked
          ? ({ draft: true, headroom: Number.POSITIVE_INFINITY } as const)
          : shouldDraftMore(format, backlog.get(format) ?? 0);
        if (!room.draft) {
          ctx.log('queue is already full of this format', {
            platform: account.platform,
            format,
            because: room.because,
          });
          continue;
        }

        /**
         * §345. The stages this production runs, and the ones it does not.
         *
         * Declared rather than implied, so an operator reading the log sees
         * what was skipped **and why** — "it did not happen" and "it was not
         * needed" look identical otherwise.
         */
        /*
         * §387. The brief is a stage, and it is this one — deciding what the
         * piece is for and what shape it takes. It had no `ctx.as` of its own,
         * so `completed` counted it done while it produced no attributed event
         * and the floor's first desk could never light.
         */
        /*
         * §401. Read once for the run: every writer in this job avoids the same
         * history, and re-reading it per platform would be the same query four
         * times for the same answer.
         */
        const said = await alreadySaid(ctx.pool, { productId });
        if (said.claims.length > 0) {
          ctx.log('avoiding what has been said', {
            because: `${said.claims.length} claims and ${said.openings.length} openings from the last 60 days`,
          });
        }

        const brief = openStage(ctx, 'brief');

        const production = planProduction({
          channel: resolvedType.postType.channel,
          media: resolvedType.postType.media,
          sourced: requiresCitation(chosenFormat.format),
          needsCapture: chosenFormat.format.needsCapture === true,
        });

        brief.log('production planned', {
          postType: resolvedType.postType.id,
          because: resolvedType.because,
          alternatives: resolvedType.alternatives,
          runs: production.stages.map((s) => s.stage),
          skips: production.skipped.map((s) => `${s.stage} — ${s.because}`),
        });

        /* What has actually completed, for `canStart` to gate against. */
        const completed: Stage[] = ['brief'];

        brief.log('post format chosen', {
          platform: account.platform,
          format: chosenFormat.format.id,
          because: chosenFormat.reason,
          alternatives: chosenFormat.alternatives,
        });

        /**
         * §370. The piece is written before the caption that describes it.
         *
         * `planProduction` has said since §345 that `caption` is the last
         * stage, and the code ran it fourth: `writeDraft` at line 983,
         * `writeToFormat` two hundred and fifty lines later. So the caption for
         * a quiz was written by a copywriter who had never seen the questions,
         * from an idea title and an angle — which is why captions read as
         * plausible descriptions of a piece that does not exist rather than as
         * an introduction to this one.
         *
         * Moving the format write up rather than moving the caption down: the
         * `content_items` insert needs a body, so the caption cannot simply be
         * deferred without restructuring the row's creation. The format write
         * depends on nothing computed between here and where it used to be, so
         * it can come first, and then the caption has the piece in front of it.
         */
        const written =
          chosenFormat.format.id !== 'transformation'
            ? await writeToFormat(
                /*
                  §367. Everything the writer and its researcher log lands in
                  their own lanes, without either module knowing there is such
                  a thing as a lane. `formatWriter` re-scopes to `research`
                  around the research call for the same reason.
                */
                openStage(ctx, 'write'),
                chosenFormat.format,
                {
                  subject:
                    (job.payload.subject as string | undefined)?.trim() ||
                    subjectForImage(artifact, idea.title) ||
                    idea.title,
                  audience: product.brief_summary ?? 'the people this product is for',
                  /* §520. So a claim is checked on this product's shelf, not a food one. */
                  productId,
                  platform: account.platform,
                  /*
                   * §401. What this account has already said.
                   *
                   * Research had a subject and no memory, so the same subject
                   * returned the same facts every time — gluten always came
                   * back as Beccari and 1728. `content_items.claims` has
                   * recorded every fact every piece used since the beginning
                   * and nothing had ever read it.
                   */
                  alreadySaid: said,
                },
                llmFor(),
              )
            : null;

        /**
         * §372. The piece is staged, once it is written.
         *
         * `writeScreenplay` has existed since §335 and ran only from a script,
         * so every screenplay this system produced was written by hand for a
         * preview and thrown away — and §371's mechanism for the directors to
         * honour one had nothing to honour.
         *
         * After the format writer, because a screenplay stages what was written
         * and a screenwriter given no slots invents its own content (§340) —
         * three quiz questions with no answers and no citations, bypassing every
         * gate the writing went through.
         *
         * Only for a moving channel. A caption has no scenes, which
         * `planProduction` already says, and `stagePiece` is not asked what a
         * still image should do with stage directions.
         */
        const staged =
          written && production.stages.some((stage) => stage.stage === 'screenplay')
            ? await stagePiece(
                openStage(ctx, 'screenplay'),
                {
                  productId,
                  format: chosenFormat.format,
                  channel: resolvedType.postType.channel,
                  /* §451. Where it is going, which decides its length and its shape. */
                  platform: account.platform,
                  /* §478. Whether a `footage` scene can be honoured. */
                  hasFootage: stockFootage !== null,
                  subject:
                    (job.payload.subject as string | undefined)?.trim() ||
                    subjectForImage(artifact, idea.title) ||
                    idea.title,
                  brandTokens: (product.brand_tokens ?? null) as Record<string, unknown> | null,
                  slots: written.draft.slots.map((slot) => ({
                    key: slot.key,
                    index: slot.index,
                    text: slot.text,
                  })),
                  /**
                   * §468. What the frame can actually point at.
                   *
                   * Nothing passed `locatable`, so it defaulted to `[]` — and
                   * the screenwriter's prompt turns an empty list into *"Nothing
                   * in the frame can be located, so this piece has no
                   * gestures."* Every screenplay this system has written was
                   * therefore told, explicitly, that marks were impossible.
                   *
                   * §446 then honoured "no gestures" exactly as designed, so
                   * three consecutive pieces drew none and it read as a
                   * cautious model. It was not: the whole gesture path was dead
                   * by omission, one argument up.
                   *
                   * For a narrative piece the frame is type over a photograph,
                   * and `markForBeat` matches a **phrase from the line** — so
                   * what the frame can locate is the words it is already
                   * drawing. The distinctive ones, because "the" is not
                   * something a viewer can be pointed at.
                   */
                  locatable: [
                    ...new Set(
                      written.draft.slots
                        .flatMap((slot) => slot.text.match(/[A-Za-z][A-Za-z'-]{4,}/g) ?? [])
                        .map((word) => word.toLowerCase())
                        .filter((word) => !MARK_STOPWORDS.has(word)),
                    ),
                  ].slice(0, 40),
                },
                llmFor(),
              )
            : null;
        if (staged) completed.push('screenplay');

        /*
         * §387/§370. `caption` is the last stage `planProduction` names and the
         * one that writes the words sitting under the piece. `writeDraft` takes
         * no context — it is a pure call into the model layer — so the stage is
         * opened here and its outcome logged, rather than left to produce
         * nothing and read as a stage that never ran.
         */
        const captionCtx = openStage(ctx, 'caption');

        /*
         * §419. What shape this caption takes, chosen before it is written.
         *
         * Fit from what the piece can honestly fill — a `list` needs items, a
         * `setup_turn` needs two halves that disagree, a `receipt` needs
         * something to cite — then recency against what this account has
         * written lately. `VARIETY_BY_POST_TYPE.md` §2.3 calls this the largest
         * gap and the least obvious, because nothing renders: every individual
         * caption is fine and the account still reads as automated.
         */
        /**
         * §444. One reading of the account, consulted by every chooser.
         *
         * Five recency mechanisms each rotated their own vocabulary in
         * ignorance of the other four and of anything but the immediately
         * previous piece — so five individually varied pieces could be
         * collectively monotonous, which is the original repetition complaint
         * one level up. Read once here and passed down; the choosers still
         * decide.
         */
        const continuity = await continuityFor(ctx.pool, { productId });
        if (continuity.overused.length > 0) {
          ctx.log('account continuity', {
            productId,
            overused: continuity.summary,
            axes: [...new Set(continuity.overused.map((r) => r.axis))],
          });
        }

        const recentShapes = await ctx.pool.query<{ caption_shape: string }>(
          `select caption_shape from content_items
            where product_id = $1 and caption_shape is not null
            order by created_at desc limit 10`,
          [productId],
        );
        /*
         * §523. How this account has been opening its captions.
         *
         * Read from the bodies rather than a stored classification: it works
         * on every row already in the table, and it cannot drift out of step
         * with a column something forgot to write — which is the shape of half
         * the gotchas in this repo. Scoped to the account, not the product,
         * because the run a reader sees is one feed.
         */
        const recentBodies = await ctx.pool.query<{ body: string }>(
          `select body from content_items
            where account_id = $1 and body <> ''
            order by created_at desc limit 8`,
          [account.id],
        );
        const opening = openingGuidance(recentBodies.rows.map((r) => r.body));
        if (opening.brief) {
          captionCtx.log('caption opening guidance', {
            avoid: ['label_colon', ...opening.overused],
            read: recentBodies.rows.length,
          });
        }

        const slotKeys = new Set((written?.draft.slots ?? []).map((s) => s.key));
        const captionShape = chooseCaptionShape({
          fit: {
            /* Repeating slots are the things a list would list. */
            itemCount: chosenFormat.format.slots
              .filter((s) => (s.repeats ?? 1) > 1)
              .reduce((n, s) => n + (s.repeats ?? 1), 0),
            /* A format with a correction or a second option has two halves. */
            hasTurn:
              slotKeys.has('correction') || slotKeys.has('turn') || slotKeys.has('option_b'),
            hasSource: requiresCitation(chosenFormat.format),
            asksQuestion: chosenFormat.format.slots.some(
              (s) => (s as { isQuestion?: boolean }).isQuestion === true,
            ),
          },
          /* §444. Widened with the account's shape, not only the last piece's. */
          recent: withContinuity(
            recentShapes.rows.map((r) => r.caption_shape),
            continuity,
            'caption_shape',
          ),
          /* §421. Ties spread across pieces briefed at once, which all read the
             same empty history because they overlap. */
          seed: job.id,
        });
        captionCtx.log('caption shape', {
          shape: captionShape.shape,
          because: captionShape.reason,
          alternatives: captionShape.alternatives,
          ...(continuity.overused.some((r) => r.axis === 'caption_shape')
            ? { continuity: continuity.summary }
            : {}),
        });

        const draftRequest = {
            captionShape: { shape: captionShape.shape, brief: captionShape.brief },
            /* §523. The first six words are what a reader judges. */
            captionOpening: opening.brief,
            platform: account.platform,
            format,
            category: idea.category,
            persona: account.persona,
            idea: { title: idea.title, angle: idea.angle },
            artifact,
            /*
             * §291. Only a product-grounded format makes claims about the
             * artifact. A quiz or a history is grounded in its own sources,
             * which §282 fetches and verifies separately.
             */
            verifyClaimsAgainstArtifact: chosenFormat.format.factuality === 'product',
            /*
             * §370. The piece, so the caption introduces this one rather than
             * describing a plausible version of it.
             */
            piece: written
              ? written.draft.slots.map((slot) => ({ key: slot.key, text: slot.text }))
              : null,
            voice: {
              displayName: voiceRow.display_name,
              description: voiceRow.description,
              doRules: voiceRow.do_rules,
              dontRules: copywriterDontRules(voiceRow.dont_rules, product.content_rules),
              examples: voiceRow.examples ?? [],
              antiExamples: voiceRow.anti_examples ?? [],
            },
            productBrief: product.brief_summary ?? product.brief_markdown ?? product.name,
            contentRules: {
              forbiddenClaims: product.content_rules?.forbidden_claims,
              bannedPhrases: product.content_rules?.banned_phrases,
            },
        } as const;

        const draft = await writeDraft(draftRequest, llmFor());

        /*
         * §549. The same post, written twice.
         *
         * `alreadySaid` hands the writer sixty days of claims and openings as a
         * brief, and the writer honoured it by paraphrasing: "Dairy-free ziti
         * browns fast:" became "Dairy-free ziti can brown fast." — same
         * subject, same fact, same 16 minutes — because nothing compared the
         * finished bodies. One rewrite, with the duplicate named, rather than a
         * refusal: the piece is researched and rendered by now, and the caption
         * is the cheapest part of it to redo.
         */
        const duplicate = findRepeatedPost(
          draft.body,
          recentBodies.rows.map((r) => r.body),
        );
        if (repeatsAPost(duplicate)) {
          captionCtx.log('caption repeats one already in the queue', {
            ideaId: idea.id,
            score: Number(duplicate.score.toFixed(2)),
            shared: duplicate.shared.slice(0, 8),
            because: duplicate.because,
          });
          const rewritten = await writeDraft(
            {
              ...draftRequest,
              regenNote:
                `${duplicate.because} The one it repeats reads: "${(duplicate.match ?? '').slice(0, 180)}" ` +
                'Write about a different part of this subject, or say the same thing from the other side.',
            },
            llmFor(),
          ).catch((err: Error) => {
            /* A failed rewrite keeps the original: a duplicate caption is worse
               than a fresh one and better than none. */
            captionCtx.log('rewrite of the duplicate failed, keeping the original', {
              ideaId: idea.id,
              because: err.message.slice(0, 160),
            });
            return null;
          });
          if (rewritten) {
            const after = findRepeatedPost(rewritten.body, recentBodies.rows.map((r) => r.body));
            captionCtx.log('caption rewritten to avoid the repeat', {
              ideaId: idea.id,
              was: Number(duplicate.score.toFixed(2)),
              now: Number(after.score.toFixed(2)),
            });
            Object.assign(draft, rewritten);
          }
        }

        captionCtx.log('caption written', {
          because: `${draft.body.length} characters for ${account.platform}`,
          hashtags: draft.hashtags.length,
          /* An overflow means the piece did not fit and a person must post it. */
          overflow: Boolean(draft.overflow),
          gates: (draft.qc?.gates ?? []).map((g) => `${g.gate}: ${g.status}`),
        });

        // Milestone 42 — where this post should send people, decided from the
        // artifact rather than defaulting to the homepage.
        const destination = resolveDestination({
          category: idea.category,
          destinations: product.destinations ?? {},
          artifact: artifact ? { raw: artifact.raw } : null,
        });

        /**
         * Which board this pin lands on, decided now rather than at publish.
         *
         * `board_id` is required by every API that publishes a pin. Leaving it
         * to publish time means an approved post failing at its slot, which is
         * the worst moment to discover that nobody has created a board.
         */
        const board =
          account.platform === 'pinterest'
            ? await routeToBoard(ctx, account.id, {
                hashtags: draft.hashtags,
                body: draft.body,
                title: draft.title ?? undefined,
                artifact: artifact?.raw,
              })
            : null;

        if (board && !board.boardId) {
          // Refused rather than queued: this post cannot publish, and a queue
          // full of items that cannot publish is worse than an empty one.
          ctx.log('pin has nowhere to go', { platform: account.platform, reason: board.reason });
          await notify(
            ctx,
            'connector_down',
            'warning',
            'A pin could not be filed',
            `${board.reason} No Pinterest drafts will be queued until this is fixed.`,
          );
          continue;
        }

        /*
         * §250. The subtype can be *asked for*, not only defaulted.
         *
         * `defaultSubtypeFor('youtube', ...)` returns `short`, which is the
         * right default and meant long-form was unreachable: no caller could
         * express "make this a long-form video", so §249's architecture sat
         * behind a condition that never fired. The Studio sets this when an
         * operator picks YouTube long-form.
         */
        const requestedSubtype = (job.payload.formatSubtype as string | undefined)?.trim();
        /*
         * A requested subtype only applies where the platform has it.
         *
         * The first production run asked for `long_form` and every account in
         * the run recorded it — including X, where "long form" is not a thing
         * that exists. The render was right (the aspect resolver already
         * refuses long-form off YouTube) and the stored subtype was a lie,
         * which is the kind that survives into a report.
         */
        const subtype =
          requestedSubtype && findFormatSpec(account.platform, requestedSubtype)
            ? requestedSubtype
            : defaultSubtypeFor(account.platform, format);
        if (requestedSubtype && requestedSubtype !== subtype) {
          ctx.log('requested subtype does not exist on this platform', {
            platform: account.platform,
            requested: requestedSubtype,
            using: subtype,
          });
        }

        /**
         * §250. How long this piece runs, decided once.
         *
         * The render's length follows the voiceover, and the voiceover was
         * always written to `VO_TARGET_SECONDS` — 22 seconds. So the first
         * long-form run planned a seven-minute structure and rendered a
         * 28-second video: the stretched-Short failure in reverse, and just as
         * wrong.
         *
         * A long-form target is a real number a person asked for; a
         * short-form one is the house length.
         */
        const runtimeSeconds =
          aspectForRender(account.platform, subtype) === '16:9'
            ? Math.max(
                LONG_FORM_MIN_SECONDS,
                Math.min(LONG_FORM_MAX_SECONDS, Number(job.payload.targetSeconds ?? 420)),
              )
            : VO_TARGET_SECONDS;

        const itemCategory = targetItem?.category ?? idea.category;
        const sharedValues = [
          idea.id,
          account.id,
          account.platform,
          account.persona,
          format,
          itemCategory,
          draft.body,
          draft.title ?? null,
          draft.altText ?? null,
          draft.hashtags,
          artifact?.raw ?? null,
          JSON.stringify(draft.claims),
          JSON.stringify(draft.qc),
          ['copy'],
          JSON.stringify({
            ...draft.generationMeta,
            ...(strategyDecisionId ? { strategyDecisionId } : {}),
            ...(preferredSignalId ? { preferredSignalId } : {}),
            ...(job.payload.autonomous === true ? { autonomous: true } : {}),
          }),
          destination.type,
          destination.url,
          destination.blockedBy
            ? `${destination.reason} ${destination.blockedBy}`
            : destination.reason,
          board?.boardId ?? null,
          board?.reason ?? null,
          draft.overflow ?? null,
          draft.overflow ? budgetFor(account.platform).overflowHome : null,
          subtype,
          staged ? JSON.stringify(staged.screenplay) : null,
          captionShape.shape,
        ];

        const inserted = targetItem
          ? await ctx.pool.query<{ id: string }>(
              `update content_items
                  set idea_id=$2, account_id=$3, platform=$4, persona=$5,
                      format=$6, category=$7, body=$8, title=$9, alt_text=$10,
                      hashtags=$11, product_artifact=$12, claims=$13::jsonb,
                      qc_results=$14::jsonb, ai_components=$15,
                      status='pending_approval',
                      generation_meta=coalesce(generation_meta,'{}'::jsonb) || $16::jsonb,
                      destination_type=$17, destination_url=$18, destination_reason=$19,
                      board_id=$20, board_reason=$21, overflow_body=$22,
                      overflow_home=$23, format_subtype=$24, screenplay=$25::jsonb,
                      caption_shape=$26
                where id=$1 and status='draft' and body=''
                returning id`,
              [targetItem.id, ...sharedValues],
            )
          : await ctx.pool.query<{ id: string }>(
              `insert into content_items
                 (product_id, idea_id, account_id, platform, persona, format, category,
                  body, title, alt_text, hashtags, product_artifact, claims, qc_results,
                  ai_components, status, generation_meta,
                  destination_type, destination_url, destination_reason,
                  board_id, board_reason, overflow_body, overflow_home,
                  format_subtype, screenplay, caption_shape)
               values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14::jsonb,$15,
                       'pending_approval',$16::jsonb,$17,$18,$19,$20,$21,$22,$23,$24,$25::jsonb,$26)
               returning id`,
              [productId, ...sharedValues],
            );

        const contentItemId = inserted.rows[0]?.id;
        if (!contentItemId) {
          ctx.log('targeted staged item changed before generation could fill it', {
            contentItemId: targetItem?.id ?? null,
          });
          continue;
        }
        insertedItemId = contentItemId;

        const autonomousScheduledRaw =
          typeof job.payload.scheduledAt === 'string' ? job.payload.scheduledAt : null;
        const autonomousScheduledAt = autonomousScheduledRaw
          ? new Date(autonomousScheduledRaw)
          : null;
        const autonomousSlotName =
          typeof job.payload.slotName === 'string' ? job.payload.slotName : null;
        if (
          autonomousScheduledAt &&
          !Number.isNaN(autonomousScheduledAt.getTime())
        ) {
          await ctx.pool.query(
            `update content_items
                set scheduled_at = $2,
                    slot_id = case
                      when $3::text is null then slot_id
                      else coalesce(
                        (select s.id from slots s
                          where s.product_id=$4 and s.platform=$5 and s.name=$3
                          limit 1),
                        slot_id
                      )
                    end
              where id=$1`,
            [
              contentItemId,
              autonomousScheduledAt,
              autonomousSlotName,
              productId,
              account.platform,
            ],
          );
          ctx.log('autonomous schedule attached to content item', {
            contentItemId,
            scheduledAt: autonomousScheduledAt,
            slot: autonomousSlotName,
          });
        }

        /*
         * CreativePackage v1 lineage for ordinary daily + Floor/manual work.
         *
         * The mature generator above is intentionally not replaced: it already
         * knows how to research, write, ground claims and choose formats. This
         * bridge records those decisions in the same package/brief/variant/
         * recipe model used by Launch and Campaigns, so downstream production,
         * review and learning stop depending on which entry point created the
         * piece.
         */
        const originKind = requestedConceptId || operatorAsked ? 'manual' : 'daily';
        const originRef = requestedConceptId
          ? `concept:${requestedConceptId}`
          : `idea:${idea.id}`;
        const v2Family =
          requestedConcept?.family ?? contentFamilyForCategory(idea.category);
        const baselineRequirements = baselineProductionRequirements(
          format as 'text' | 'image' | 'carousel' | 'video' | 'pin' | 'story',
          idea.category,
        );
        const qualityBar = baselineQualityBar(format);

        let v2ConceptId = requestedConcept?.id ?? null;
        if (!v2ConceptId) {
          const existingConcept = await ctx.pool.query<{ id: string }>(
            `select id from concepts
              where product_id=$1
                and (origin_ref=$2 or idea_id=$3)
                and status not in ('rejected','expired')
              order by (origin_ref=$2) desc, selected_at desc nulls last, created_at desc
              limit 1`,
            [productId, originRef, idea.id],
          );
          v2ConceptId = existingConcept.rows[0]?.id ?? null;
        }

        if (v2ConceptId) {
          await ctx.pool.query(
            `update concepts
                set package_version=1,
                    origin_kind=coalesce(origin_kind,$2),
                    origin_ref=coalesce(origin_ref,$3),
                    family=coalesce(family,$4),
                    audience_problem=coalesce(audience_problem,$5),
                    audience_awareness=coalesce(audience_awareness,'mixed'),
                    why_care_before_product=coalesce(why_care_before_product,$5),
                    payoff=coalesce(payoff,$6),
                    quality_bar=case when quality_bar='[]'::jsonb then $7::jsonb else quality_bar end,
                    production_requirements=case
                      when production_requirements='[]'::jsonb then $8::jsonb
                      else production_requirements
                    end,
                    status='selected',
                    selected_at=coalesce(selected_at,now()),
                    updated_at=now()
              where id=$1`,
            [
              v2ConceptId,
              originKind,
              originRef,
              v2Family,
              requestedConcept?.premise ?? idea.angle,
              'Deliver the useful/provable value promised by this idea before asking for action.',
              JSON.stringify(qualityBar),
              JSON.stringify(baselineRequirements),
            ],
          );
        } else {
          const packageRow = await upsertCreativePackageRecord(ctx.pool, {
            productId,
            originKind,
            originRef,
            family: v2Family,
            objective: requestedConcept?.objective ?? growthObjectiveForCategory(idea.category),
            title: requestedConcept?.title ?? idea.title,
            premise: requestedConcept?.premise ?? idea.angle,
            audience: requestedConcept?.audience ?? null,
            audienceProblem: requestedConcept?.premise ?? idea.angle,
            audienceAwareness: 'mixed',
            whyCareBeforeProduct: requestedConcept?.premise ?? idea.angle,
            payoff: 'Deliver the useful/provable value promised by this idea before asking for action.',
            storyStructure: requestedConcept?.story_structure ?? {},
            visualTreatment: requestedConcept?.visual_treatment ?? {},
            audioDirection: requestedConcept?.audio_direction ?? {},
            ctaDirection: {},
            qualityBar,
            productionRequirements: baselineRequirements,
            platformIntent: [account.platform],
            differentiation: requestedConcept?.premise ?? idea.angle,
            evidenceRequirements: requestedConcept?.evidence_requirements ?? [],
            retentionStrategy: requestedConcept?.retention_strategy ??
              'Earn the next beat with specificity, movement or useful information; no filler intro.',
            status: 'selected',
          });
          v2ConceptId = packageRow.id;
          await ctx.pool.query(
            `update concepts set idea_id=coalesce(idea_id,$2) where id=$1`,
            [v2ConceptId, idea.id],
          );
        }

        const v2Brief = await upsertCreativeBriefRecord(ctx.pool, {
          conceptId: v2ConceptId,
          productId,
          accountId: account.id,
          platform: account.platform,
          treatment: requestedTreatment ?? defaultTreatmentForCategory(idea.category),
          presentationMode: defaultPresentationModeForFormat(format),
          targetSeconds: defaultTargetSecondsForVariant(format),
          aspectRatio: defaultAspectRatioForVariant(account.platform, format),
          beats: [],
          visualDirection: requestedConcept?.visual_treatment ?? { language: 'unplanned' },
          audioDirection: requestedConcept?.audio_direction ?? { narration: 'unplanned' },
          captionDirection: {
            shape: captionShape.shape,
            opening: opening.brief,
            platform: account.platform,
          },
          evidence: [],
          rationale: requestedConcept
            ? 'Operator-selected CreativePackage controls this piece.'
            : `Daily idea selected: ${idea.title}`,
          format,
          subtype,
          hook: draft.body.split(/\n+/)[0]?.slice(0, 240) ?? null,
          captionBrief: idea.angle,
          titleBrief: draft.title ?? null,
          productionRequirements: baselineRequirements,
          qualityBar,
        });

        await ctx.pool.query(
          `update content_items
              set concept_id=$2,
                  brief_id=$3,
                  generation_meta=coalesce(generation_meta,'{}'::jsonb) || $4::jsonb
            where id=$1`,
          [
            contentItemId,
            v2ConceptId,
            v2Brief.id,
            JSON.stringify({
              production_v2: true,
              production_media_required: mediaRequiredForFormat(format),
              package_origin: originKind,
              package_origin_ref: originRef,
            }),
          ],
        );

        const v2Variant = await upsertPlatformVariantRecord(ctx.pool, {
          conceptId: v2ConceptId,
          briefId: v2Brief.id,
          contentItemId,
          platform: account.platform,
          aspectRatio: defaultAspectRatioForVariant(account.platform, format),
          targetSeconds: defaultTargetSecondsForVariant(format),
          pacing: format === 'video' ? 'fast' : 'measured',
          textDensity: format === 'video' ? 'sparse' : format === 'carousel' ? 'medium' : 'native',
          hookTreatment: 'native_hook_written',
          cta: 'native',
          audioTreatment: format === 'video' ? 'planned_later' : 'none',
          decision: 'produce',
          decisionReason: requestedConcept
            ? 'Operator selected this CreativePackage for production.'
            : 'Daily strategy selected this idea for this account.',
        });

        const routeMode = requestedConceptId || operatorAsked ? 'calibration' : 'production';
        const acceptedCalibrations =
          routeMode === 'production'
            ? await acceptedProductionCalibrations(ctx.pool, productId)
            : [];
        const calibratedCapabilities = acceptedCalibrations
          .filter(
            (row) =>
              PRODUCTION_PROVIDERS.includes(row.provider as ProductionProviderId) &&
              PRODUCTION_CAPABILITIES.includes(row.capability as ProductionCapability),
          )
          .map((row) => ({
            provider: row.provider as ProductionProviderId,
            capability: row.capability as ProductionCapability,
          }));
        const v2Route = routeProduction(baselineRequirements, {
          mode: routeMode,
          configuredProviders: configuredProductionProviders(process.env),
          calibratedCapabilities,
          costPreference: 'quality_first',
        });
        await ctx.pool.query(
          `update production_recipes set status='obsolete', updated_at=now()
            where brief_id=$1 and status='planned'`,
          [v2Brief.id],
        );
        const revisionRow = await ctx.pool.query<{ revision: number }>(
          `select coalesce(max(revision),0)::int + 1 as revision
             from production_recipes where brief_id=$1`,
          [v2Brief.id],
        );
        const v2Recipe = await insertProductionRecipeRecord(ctx.pool, {
          conceptId: v2ConceptId,
          briefId: v2Brief.id,
          platformVariantId: v2Variant.id,
          contentItemId,
          mode: routeMode,
          revision: revisionRow.rows[0]?.revision ?? 1,
          status: v2Route.ready ? 'planned' : 'failed',
          requirements: baselineRequirements,
          steps: v2Route.steps,
          refusals: v2Route.refusals,
          reasons: v2Route.reasons,
          // Visual media is always reviewed at artifact level even when every
          // production step itself is deterministic.
          humanReviewRequired: mediaRequiredForFormat(format) || v2Route.humanReviewRequired,
        });
        await ctx.pool.query(
          `update content_items set production_recipe_id=$2 where id=$1`,
          [contentItemId, v2Recipe.id],
        );

        /*
         * §562. The copy was consumed the moment this row existed.
         *
         * `markOutputConsumed` has been written, tested and called by nothing
         * outside its own tests since it was added — the tenth instance this
         * session of declared, typed, tested, unreached. It is also the one
         * that caps the whole registry: `implemented_exercised` requires a
         * consumed output, so **19 agents were reported `output.unconsumed`**
         * and most of the overclaims followed from it.
         *
         * Marked here rather than in a sweep at the end of the job, because
         * here is where it is *true*: this row holds the copywriter's body, and
         * a piece that exists is a piece whose copy was used. A blanket stamp
         * over every run in the job would say the same about a critic finding
         * that changed nothing, which is the overclaim this column exists to
         * prevent.
         */
        await markOutputConsumed(ctx.pool, {
          agentId: 'copywriter',
          triggerRef: job.id,
          consumer: 'content_items.body',
        }).catch(() => undefined);

        /*
         * §563. The screenplay is on the row the renderer reads, so it has been
         * consumed — but only if one was staged. A piece with no screenplay
         * (a carousel, a text post) must not credit an agent that did not run.
         */
        if (staged) {
          await markOutputConsumed(ctx.pool, {
            agentId: 'screenwriter',
            triggerRef: job.id,
            consumer: 'content_items.screenplay, read by the video render',
          }).catch(() => undefined);
        }
        /*
         * §481. What this piece was asked to be about, in the operator's (or
         * the idea's) words. The coherence gate reads it as the expectation
         * the frames are checked against — the one source of intent the
         * describer never saw. Hashtags used to stand in for it and became
         * compounds no frame could contain.
         */
        await ctx.pool.query(
          `update content_items
              set generation_meta = coalesce(generation_meta, '{}'::jsonb) || $2::jsonb
            where id = $1`,
          [
            contentItemId,
            JSON.stringify({
              subject:
                (job.payload.subject as string | undefined)?.trim() ||
                subjectForImage(artifact, idea.title) ||
                idea.title,
              /* §494. The job that paid for this piece, for `content_item_costs`. */
              jobId: job.id,
              ...(packageArtifactId ? { package_artifact_id: packageArtifactId } : {}),
              /*
               * §515. Recorded on the piece, not only in a log line, because
               * the operator reading the gallery is the one who needs to know
               * their subject went unmatched.
               */
              ...(subjectUnmatched ? { subject_unmatched: subjectUnmatched } : {}),
            }),
          ],
        );
        insertedItemId = contentItemId;

        /*
         * §449. What was repaired mechanically rather than argued about.
         *
         * Silent only when there was nothing to fix, which is the common case.
         */
        if (draft.repairs.length > 0) {
          captionCtx.log('copy repaired', {
            contentItemId,
            fixed: [...new Set(draft.repairs.map((r) => r.rule))],
            because: 'punctuation a platform mangles; not worth an attempt or a model call',
          });
        }

        /**
         * §439/§440. What length this was built to, and what it cost to get
         * there — recorded on the item so the Gallery can show it.
         *
         * A piece that is quietly three questions instead of five teaches an
         * operator nothing. "Cut question 5 and answer 5 — 47.2s against a 55s
         * ceiling on TikTok, target 32s" is a sentence a person can agree or
         * disagree with, which is the only kind of automated decision worth
         * making on someone's behalf.
         */
        /**
         * §475. Read the piece, now that both halves of it exist.
         *
         * After the caption and **before anything is rendered**, which is the
         * whole point: every defect this critic asks about is answerable from
         * the words, and asking here costs one call rather than a render.
         *
         * Never fatal. A critic that could fail a piece would be a model
         * marking a model's work, and a critic whose outage stops production is
         * worse than no critic. It observes; the operator decides.
         */
        if (written && written.draft.slots.length > 0) {
          const read = await readPiece(
            openStage(ctx, 'qc'),
            {
              format: chosenFormat.format.id,
              platform: account.platform,
              lines: written.draft.slots.map((slot) => ({ key: slot.key, text: slot.text })),
              caption: draft.body,
            },
            llmFor(),
          );
          if (read) {
            /*
             * §558. Act on it, rather than filing it.
             *
             * The verdict used to go into `generation_meta` and nowhere else,
             * so a piece flagged `text.reads_as_written_by_a_machine` reached
             * the approval queue unchanged and the critic was an opinion
             * nobody acted on. The findings name their slots — the type has
             * said so in a comment since it was written — so the lines they
             * name are rewritten and the rest left alone.
             *
             * Never a veto (§275): a revision that fails `checkDraft` is
             * dropped and the piece ships with its original lines and the
             * finding recorded against it.
             */
            let revisedSlots: string[] = [];
            if (read.findings.length > 0 && written) {
              const revision = await reviseFlaggedSlots(
                openStage(ctx, 'write'),
                chosenFormat.format,
                written.draft,
                read.findings,
                llmFor(),
              ).catch((err: Error) => {
                captionCtx.log('the revision could not be written', {
                  because: err.message.slice(0, 160),
                });
                return null;
              });

              if (revision) {
                written.draft = revision.draft;
                revisedSlots = revision.revised;
                /*
                 * §562. Consumed *because a line changed*, not because a
                 * finding was filed. A critic whose objection changed nothing
                 * has not had its output consumed, and saying otherwise is the
                 * overclaim this column exists to catch.
                 */
                await markOutputConsumed(ctx.pool, {
                  agentId: 'text-critic',
                  triggerRef: job.id,
                  consumer: `format slots rewritten: ${revision.revised.join(', ')}`,
                }).catch(() => undefined);
                captionCtx.log('lines the readers objected to were rewritten', {
                  contentItemId,
                  slots: revisedSlots,
                  because: read.findings.map((f) => `${f.persona}/${f.rule}`).join(', '),
                });
              }
            }

            await ctx.pool.query(
              `update content_items
                  set generation_meta = coalesce(generation_meta, '{}'::jsonb) || $2::jsonb
                where id = $1`,
              [
                contentItemId,
                JSON.stringify({
                  read: {
                    examined: read.examined,
                    summary: read.summary,
                    findings: read.findings,
                    /* What was done about it, so the record is not just the complaint. */
                    revised: revisedSlots,
                  },
                }),
              ],
            );
          }
        }

        if (written?.budget) {
          await ctx.pool.query(
            `update content_items
                set generation_meta = coalesce(generation_meta, '{}'::jsonb) || $2::jsonb
              where id = $1`,
            [
              contentItemId,
              JSON.stringify({
                length: {
                  platform: account.platform,
                  target: written.budget.band.targetSeconds,
                  ceiling: written.budget.band.ceilingSeconds,
                  floor: written.budget.band.floorSeconds,
                  because: written.budget.band.because,
                  predicted: written.budget.predictedSeconds,
                  meetsTarget: written.budget.meetsTarget,
                  pace: chosenFormat.format.pace,
                  reduced: written.budget.reduced,
                  ...(written.edit && written.edit.cut.length > 0
                    ? {
                        edited: {
                          before: written.edit.beforeSeconds,
                          after: written.edit.afterSeconds,
                          cut: written.edit.cut,
                          stillOver: written.edit.stillOver,
                        },
                      }
                    : {}),
                },
              }),
            ],
          );
        }

        // The published link points at Halyard's router, not at the destination,
        // so the device decision happens at click time and the click is counted.
        await ctx.pool.query('update content_items set link_url = $2 where id = $1', [
          contentItemId,
          routerUrlFor(publicBaseUrl(), contentItemId),
        ]);

        /**
         * §265. The type these cards are set in.
         *
         * The full Creative Director runs later and only inside the video
         * branch, so an image-only account — Instagram, whose carousel is the
         * most-rendered template in the system — never reached a direction at
         * all. Its cards were drawn in the brand fonts every time.
         *
         * Typography is chosen here from the same recency window the director
         * uses, so a feed rotates through systems instead of repeating one.
         * When a video *also* runs on this item the director's own choice is
         * authoritative for the video; the still card is a companion asset and
         * agreeing with it exactly matters less than not being identical to
         * yesterday's.
         */
        const recentType = await ctx.pool.query<{ typography: string }>(
          `select b.visual_direction ->> 'typography' as typography
             from creative_briefs b
            where b.account_id = $1
            order by b.created_at desc
            limit 6`,
          [account.id],
        );
        const cardType = renderTypography(
          selectTypography({
            /*
             * No language is decided yet on this path — the treatment is chosen
             * after the copy. Passing a language nothing declares makes
             * `selectTypography` consider every system rather than inventing a
             * default, which is exactly the behaviour wanted here.
             */
            visualLanguage: 'unset',
            recentSystemIds: recentType.rows.map((r) => r.typography).filter(Boolean),
          }).system,
        );

        /**
         * §268. A photograph of what is being talked about.
         *
         * Generated once per piece and shared by every card, so a six-slide
         * carousel costs one image rather than six. Illustration only — it
         * never appears in an evidential role, which is what
         * `EVIDENTIAL_ROLES` exists to police.
         *
         * The subject comes from the artifact's own headline, so a different
         * product attached to Halyard describes different things and gets
         * pictures of those. Nothing here knows what a recipe is.
         */
        /*
         * §281/§291. The shape is decided before the draft (see above) and
         * recorded here, once the row exists. Recency the selector cannot read
         * is recency it cannot honour.
         */
        await ctx.pool.query('update content_items set post_format = $2 where id = $1', [
          contentItemId,
          chosenFormat.format.id,
        ]);

        /**
         * §313. The format is written once, here, before anything uses it.
         *
         * It was written inside the carousel branch (§281) and again inside the
         * video branch (§304) — two model calls producing two different sets of
         * copy for one piece, and on an Instagram account both branches can
         * run. One piece, one draft.
         *
         * Hoisting it also fixes the picture. `subjectForImage` took the
         * *artifact's* headline, and the hero was generated before the format
         * had written anything — so a quiz about the history of gluten got a
         * photograph of whatever recipe happened to be adapted that morning.
         * The operator's words: the background "should always be something to
         * do with the content of the video". It could not be, because the
         * content did not exist yet.
         */
        /* §345. `write` is the stage the screenplay, assets and voice depend on. */
        /**
         * §313. What the picture is *of*, from what the piece actually says.
         *
         * A format's own opening line describes its subject far better than the
         * artifact headline does — "Bread was an accident" gets bread, where
         * the artifact headline would have got a gluten-free brownie. Falls
         * back to the artifact for `transformation`, which genuinely is about
         * the adapted recipe.
         */
        /**
         * §314. What to photograph, not what the piece says.
         *
         * `heroPrompt` writes `A photograph of ${subject}`, so a subject that
         * is a sentence produces "A photograph of Bread was an accident of wild
         * yeast" — which is not English and asks a generator to photograph a
         * proposition. The line is the right *source* and the wrong *shape*.
         *
         * Naming the physical thing a line is about is perception ("How well do
         * you know gluten?" is about bread and dough, not about knowledge), so
         * a model does it and `checkSubject` decides whether the answer can be
         * photographed at all. A refusal falls back to the artifact, which is
         * worse but is at least a noun.
         */
        /*
         * `transformation` is written from the locked product artifact rather
         * than through writeToFormat, so `written` is intentionally null. It
         * still has complete, evidence-backed content by this point.
         */
        if (written || chosenFormat.format.id === 'transformation') completed.push('write');

        /**
         * §345. Assets may not start before the content exists.
         *
         * Not defensive tidiness. Until §313 the hero was generated from an
         * unrelated artifact headline *because nothing required the content to
         * exist first* — a quiz about the history of gluten illustrated with
         * whatever recipe was adapted that morning. The gate is the rule that
         * made that impossible rather than merely fixed.
         */
        const assetsPlanned = production.stages.some((stage) => stage.stage === 'assets');
        const assetsGate = canStart('assets', completed);
        const shouldRunAssets = assetsPlanned && assetsGate.ok;
        const utilityPin =
          account.platform === 'pinterest' && requestedMediaMode === 'search_utility';
        if (assetsPlanned && !assetsGate.ok) {
          ctx.log('assets stage refused', { contentItemId, because: assetsGate.because });
        } else if (!assetsPlanned) {
          ctx.log('assets stage skipped', {
            contentItemId,
            because: 'The resolved post type has no media asset stage.',
          });
        }

        /*
         * A workflow skip is an execution boundary, not documentation.
         * Text-native posts must not call image generation just because the
         * legacy media lane sits later in this handler.
         */
        const assets = shouldRunAssets ? openStage(ctx, 'assets') : ctx;
        const formatLine = written ? subjectFromFormat(written.draft.slots) : null;
        let heroSubject = subjectForImage(artifact, idea.title);
        if (shouldRunAssets && !utilityPin && formatLine) {
          const verdict = await photographicSubject(
            { line: formatLine, productContext: product.brief_summary ?? undefined },
            llmFor(),
          ).catch(() => ({ subject: null, reason: 'the subject agent failed' }));
          assets.log('photographic subject', {
            contentItemId,
            from: formatLine,
            subject: verdict.subject,
            because: verdict.reason,
          });
          if (verdict.subject) heroSubject = verdict.subject;
        }
        /*
         * §402. How to shoot it, not only what to shoot.
         *
         * `visualLanguage: undefined` sat here, so `heroPrompt` fell to
         * DEFAULT_MOOD on every piece Halyard has ever made and two pieces on
         * one subject were the same photograph twice. Passing the language
         * would barely have helped — `MOOD_FOR_LANGUAGE` is keyed on a
         * different vocabulary and varies only the light. The shot varies
         * framing, light and surface, each rotated against what this product
         * actually shot recently.
         */
        /**
         * §444. The account's look, not only the last picture's.
         *
         * `chooseShot` picks the framing least recently *used*, which cannot
         * see three overhead flat-lays in the last eight if a macro detail sat
         * between two of them: the axis reads as varied and the grid does not.
         * `withContinuity` prepends anything over-represented, so the existing
         * rotation demotes it by the mechanism it already has.
         */
        const shot = chooseShot({
          format: chosenFormat.format.id,
          recent: withContinuity(
            await recentShots(ctx.pool, { productId }),
            continuity,
            'framing',
          ),
        });
        assets.log('shot chosen', {
          contentItemId,
          shot: shot.id,
          because: shot.reason,
          ...(continuity.overused.some((r) => r.axis === 'framing')
            ? { continuity: continuity.summary }
            : {}),
        });
        /*
         * §491. A refusal on account grounds (no credits, bad key) is a fact
         * about the run: fail the piece with the reason rather than retrying
         * into the same answer three times.
         */
        let hero: Awaited<ReturnType<typeof generateHeroImage>>;
        try {
          hero =
          shouldRunAssets && !utilityPin && heroSubject && imageClient
            ? await generateHeroImage(assets, imageClient, {
                subject: heroSubject,
                shot,
                productId,
                /*
                 * §351. From the post type's own canvas rather than from the
                 * platform. A carousel is 4:5 wherever it is posted, and a
                 * short video is 9:16 — including on Instagram, where the old
                 * platform test gave a Reel a carousel's aspect ratio.
                 */
                aspectRatio: resolvedType.postType.media === 'carousel' ? '4:5' : '9:16',
                contentItemId,
              })
            : null;
        } catch (err) {
          if (isProviderExhausted(err)) {
            const why = `The image provider refused on account grounds: ${err.message}. A person has to act (credits, key) before any piece can be illustrated.`;
            await disownPartialContentItem(ctx.pool, contentItemId, why);
            throw new PermanentJobFailure(why, 'the image provider refuses on account grounds, which no retry changes');
          }
          throw err;
        }
        if (hero) {
          await ctx.pool.query(
            `update content_items
                set attached_asset_ids = array_append(attached_asset_ids, $2),
                    ai_components = array_append(ai_components, 'image')
              where id = $1`,
            [contentItemId, hero.assetId],
          );

        }

        // Enqueue renders from the artifact, if it supports the template.
        /*
         * §435. A card about the artifact belongs only on a piece about the
         * artifact.
         *
         * Found by opening a finished piece in the Gallery and reading it. A
         * TikTok **quiz about baking soda** — "Same compound appears in
         * MedlinePlus medicine info and Britannica fire-extinguisher entries" —
         * carried a `chef_note_quote` card reading *"Dairy-free ricotta and
         * mozzarella keep the classic creamy, melty feel of baked ziti."* The
         * alt text underneath it described the quiz correctly. The card was
         * built from that run's artifact, which was a ziti recipe.
         *
         * This is §405 on a surface §405 did not reach. The same line §291 draws
         * for claim verification, §405 for the caption prompt and §413 for the
         * footage gate: a format whose factuality is not `product` is not about
         * the artifact, and nothing downstream may assume it is.
         *
         * **No card is the answer, not a different card.** The still templates
         * are artifact-shaped — a swap, a ratio, a quotable line from the
         * adaptation — and a quiz has none of those. Building one from the
         * piece's own slots would be inventing a shape; omitting it leaves the
         * video, which is what the piece actually is.
         */
        const stillIsAboutThisPiece = chosenFormat.format.factuality === 'product';
        if (shouldRunAssets && artifact && !stillIsAboutThisPiece) {
          ctx.log('no still for this piece', {
            contentItemId,
            format: chosenFormat.format.id,
            because:
              `a ${chosenFormat.format.id} is not about the artifact, and every still ` +
              `template draws the artifact`,
          });
        }

        if (shouldRunAssets && artifact && stillIsAboutThisPiece) {
          /*
           * §395. Four of these were built and unreachable.
           *
           * This named `transformation_diff_4x5` outright, so every
           * product-grounded still was the same card — and `chefNoteProps`,
           * `substitutionRatioProps` and `scalingMathProps` were exported code
           * nothing called. Declared, built, never reached: the shape this
           * codebase keeps finding.
           *
           * Every builder is offered; the ones that return null are artifacts
           * that cannot fill that card and are never chosen. Then recency picks
           * among what is left, so three stills in a week are three cards.
           */
          /*
           * §422. The whole still family, because the render rows carry the
           * actual template and this asked for the family name. It matched
           * nothing, so the chooser had no history and every still was the
           * first card in the list.
           */
          const stillRecency = await recentTreatments(ctx.pool, {
            productId,
            templateId: [
              'transformation_diff_4x5',
              'transformation_diff_1x1',
              'substitution_ratio',
              'chef_note_quote',
              'scaling_math',
            ],
          });
          const still = chooseStill({
            candidates: [
              { templateId: 'transformation_diff_4x5', props: transformationDiffProps(artifact) },
              { templateId: 'substitution_ratio', props: substitutionRatioProps(artifact) },
              { templateId: 'chef_note_quote', props: chefNoteProps(artifact) },
              /*
               * `scaling_math` needs the serving counts, which are on the raw
               * artifact rather than the normalised one — a scaling card
               * without them would render its arithmetic against nothing. No
               * servings means the artifact was not scaled, so the card is not
               * offered rather than filled with a guess.
               */
              { templateId: 'scaling_math', props: scalingServings(artifact)
                  ? scalingMathProps(artifact, scalingServings(artifact)!)
                  : null },
            ],
            enabled: enabledTemplates,
            recent: stillRecency,
          });

          if (still) {
            const render = await ctx.pool.query<{ id: string }>(
              /*
               * `treatment` is the template, recorded under a shared `still`
               * key so the recency read spans the family rather than each card
               * having a history of its own — which would let the four
               * alternate in lockstep and never actually vary.
               */
              `insert into renders (content_item_id, template_id, renderer, input_props, quality, treatment)
               values ($1, $2, 'satori', $3, 'final', $4) returning id`,
              [
                contentItemId,
                still.templateId,
                {
                  ...still.props,
                  alt_text: draft.altText,
                  typography: cardType,
                  /*
                   * §422. The hero photograph, when this still is standing on
                   * one. `render.ts` resolves the asset to a data URI, the same
                   * route a carousel slide's image takes.
                   */
                  ...(still.ground === 'photo' && hero ? { imageAssetId: hero.assetId } : {}),
                },
                /*
                 * §422. Template *and* ground, so the recency read can alternate
                 * cream and photograph as well as rotating the four cards.
                 */
                `${still.templateId}/${still.ground}`,
              ],
            );
            await ctx.enqueue('render', { renderId: render.rows[0]!.id }, { priority: 50 });
            ctx.log('still chosen', {
              contentItemId,
              template: still.templateId,
              ground: still.ground,
              because: still.reason,
              recent: stillRecency,
            });
          }

        }

        /*
         * §508. A carousel does not need an artifact.
         *
         * This block sat inside `if (artifact && stillIsAboutThisPiece)`,
         * which asks whether to draw a still card *of the product*. A
         * carousel built from a format's written slots needs neither.
         * `tips`, `myth_fact` and `comparison` all declare `carousel` in
         * the catalogue and all have slide builders, and none of them is
         * about the artifact — so the branch could never run for any of
         * them, and `carousel_6` had rendered exactly zero times since it
         * was written. Declared, typed, tested, unreachable.
         */
        /*
         * §351. Whether this piece *is* a carousel, not whether the platform
         * happens to be Instagram.
         *
         * The old condition was a platform test standing in for a media
         * question, so Threads and TikTok — both of which carry carousels —
         * could never receive one, and an Instagram Reel took the carousel
         * branch whenever the template was enabled. §349 made the question
         * answerable; this is where it gets asked.
         */
        /**
         * §536. A story, which had no way to become a picture.
         *
         * `story` is a real post type: it resolves, it writes, and it declares
         * `media: 'image'`. The only image path above is gated on
         * `stillIsAboutThisPiece` — `factuality === 'product'` — and neither
         * format on the story channel is about the artifact. So a poll wrote a
         * caption, queued no render, and produced an Instagram story with
         * nothing to show, which is not a story. The channel was selectable and
         * unpublishable.
         *
         * Built from the format's own slots rather than the artifact, exactly
         * as §281 established for the carousel: `question`, `option_a` and
         * `option_b` are what `poll` writes, and a `behind` story has a
         * statement and a note instead. The hero photograph is passed when the
         * piece has one, because §297 is explicit that a story wants immediacy
         * over production — a photograph is closer to that than a type card.
         */
        if (shouldRunAssets && resolvedType.postType.channel === 'story' && enabledTemplates.includes('story_card')) {
          const slotText = (key: string): string | null =>
            written?.draft.slots.find((sl) => sl.key === key)?.text?.trim() || null;

          const question = slotText('question') ?? slotText('statement') ?? draft.title ?? null;
          const optionA = slotText('option_a');
          const optionB = slotText('option_b');

          if (!question) {
            /* No question is not a thin story, it is no story. Said, not drawn. */
            ctx.log('story has no question to put on the card', {
              contentItemId,
              format: chosenFormat.format.id,
            });
          } else {
            const storyRender = await ctx.pool.query<{ id: string }>(
              `insert into renders (content_item_id, template_id, renderer, input_props, quality, treatment)
               values ($1, 'story_card', 'satori', $2, 'final', 'story') returning id`,
              [
                contentItemId,
                {
                  question,
                  /* Both sides or neither: one option is not a poll. */
                  ...(optionA && optionB ? { optionA, optionB } : {}),
                  ...(!optionA || !optionB ? { note: slotText('note') ?? slotText('detail') ?? undefined } : {}),
                  ...(hero ? { imageAssetId: hero.assetId } : {}),
                  alt_text: draft.altText,
                },
              ],
            );
            await ctx.enqueue('render', { renderId: storyRender.rows[0]!.id }, { priority: 50 });
            ctx.log('story card queued', {
              contentItemId,
              poll: Boolean(optionA && optionB),
              photographed: Boolean(hero),
            });
          }
        }

        /*
         * Pinterest is a designed utility surface, not a request for a raw
         * photograph. The renderer already has 2:3 Pin compositions; this
         * production path reaches them directly.
         */
        if (
          shouldRunAssets &&
          account.platform === 'pinterest' &&
          resolvedType.postType.requires.format === 'pin'
        ) {
          const pinSlots = written
            ? written.draft.slots.map((slot) => ({
                key: slot.key,
                index: slot.index,
                text: slot.text,
                citation: slot.citation ?? null,
              }))
            : artifact
              ? [
                  { key: 'title', index: 0, text: artifact.headline, citation: null },
                  ...artifact.highlights.slice(0, 4).map((highlight, index) => {
                    const text =
                      highlight.before && highlight.after
                        ? `${String(highlight.before)} → ${String(highlight.after)}${highlight.reason ? ` — ${String(highlight.reason)}` : ''}`
                        : String(highlight.text ?? highlight.note ?? highlight.reason ?? highlight.title ?? '');
                    return { key: 'tip', index, text, citation: null };
                  }),
                ].filter((slot) => slot.text.trim().length > 0)
              : [];
          const pinPlan = pinForFormat(
            written ? chosenFormat.format.id : 'tips',
            pinSlots,
            artifact?.headline ?? draft.title ?? idea.title,
          );
          if (!pinPlan) throw new Error(`${chosenFormat.format.id} is a Pin with no usable information to render.`);
          if (!enabledTemplates.includes(pinPlan.templateId)) {
            throw new Error(`Pin template ${pinPlan.templateId} is not enabled for ${productId}.`);
          }
          const pinRender = await ctx.pool.query<{ id: string }>(
            `insert into renders
               (content_item_id, template_id, renderer, input_props, quality, treatment)
             values ($1,$2,'satori',$3,'final',$4)
             returning id`,
            [contentItemId,pinPlan.templateId,{ ...pinPlan.props, alt_text: draft.altText },`pin/${pinPlan.templateId}`],
          );
          await ctx.enqueue('render', { renderId: pinRender.rows[0]!.id }, { priority: 50 });
          ctx.log('Pinterest utility render queued', {
            contentItemId,
            template: pinPlan.templateId,
            format: chosenFormat.format.id,
            generatedPhoto: Boolean(hero),
          });
        }

        /*
         * §563. The subjects that became pictures, marked once the pictures
         * exist.
         *
         * Placed at the end of the media work rather than beside the hero
         * attach, which is where it was first written: the hero lands early
         * and the beat photographs later, so marking there caught **1 of 7**
         * runs and left the rest looking unconsumed. `markOutputConsumed`
         * stamps every still-unconsumed run for the agent in this job, so one
         * call here covers all of them — and it stays truthful, because by
         * this line every image this piece will carry has been made and
         * attached.
         */
        if (shouldRunAssets && !utilityPin) {
          await markOutputConsumed(ctx.pool, {
            agentId: 'photographic-subject',
            triggerRef: job.id,
            consumer: 'images attached to the piece and staged into renders',
          }).catch(() => undefined);
        }

        if (
          shouldRunAssets &&
          resolvedType.postType.media === 'carousel' &&
          enabledTemplates.includes('carousel_6')
        ) {
          /**
           * §281. The deck comes from the format when the format has one.
           *
           * `transformation` keeps the artifact-driven path: it *is* the
           * product demonstration, `carouselProps` already builds it from the
           * artifact's own swaps and notes, and that path is proven. Every
           * other format is a structure the artifact cannot fill on its own,
           * so it is written to its slots and rendered from them.
           *
           * A format that cannot be filled refuses the whole piece rather
           * than falling back to the artifact deck. A quiz that quietly
           * becomes a transformation post is a worse outcome than no post: it
           * is the format system appearing to work while doing nothing.
           */
          /*
           * §508. The artifact deck is the fallback, not the starting point.
           *
           * This read `carouselProps(artifact)` first and overwrote it when a
           * format had written slots — harmless while the whole block sat
           * inside `if (artifact && …)` and unreachable without one. Out here
           * `artifact` is legitimately null for every format that is not
           * about the product, so the format's own deck is what gets built
           * and the artifact deck answers only when nothing was written.
           */
          let slides: ReturnType<typeof carouselProps> = artifact ? carouselProps(artifact) : [];
          if (written) {
            /* §313. The draft written once above, not a second call. */
            const built = slidesForFormat(
              chosenFormat.format.id,
              written.draft.slots.map((slot) => ({
                key: slot.key,
                index: slot.index,
                text: slot.text,
                citation: slot.citation ?? null,
              })),
            );
            if (built.length === 0) {
              /*
               * A catalogue entry with no renderer. Refused loudly rather
               * than silently substituted, because a plausible default is
               * how the gap would stay hidden.
               */
              throw new Error(
                `${chosenFormat.format.id} filled its slots and has no slide builder.`,
              );
            }
            slides = built as never;
            ctx.log('deck built from format', {
              contentItemId,
              format: chosenFormat.format.id,
              slides: built.length,
              attempts: written.attempts,
            });
          }
          if (slides.length === 0) {
            /*
             * §508. Neither a written deck nor an artifact one. Refused
             * loudly: a carousel post type that renders zero slides is the
             * silence this whole section exists to end.
             */
            throw new Error(
              `${chosenFormat.format.id} is a carousel post with neither written slots nor an artifact to build slides from.`,
            );
          }

          /*
           * §267. A composition per slide, not one for the deck.
           *
           * `usedLayouts` accumulates as the deck is built, so the recency
           * rule runs *within* the carousel as well as across the account:
           * six consecutive slides in one shape is the thing a viewer
           * actually notices, and it is what the first production carousel
           * did.
           */
          /**
           * §273. A real screenshot of the product, on the slide that
           * explains how it works.
           *
           * Captured, not generated — which is the whole point. A screenshot
           * is the only image in the deck that may evidence a claim about the
           * software, because `captured` is in `EVIDENTIAL_PROVENANCE` and
           * `generated` is not. The hero photograph sets the scene; this
           * shows the thing actually happening.
           *
           * Placed on the mechanism slide (`Why`) rather than the opener: the
           * first slide has to stop a scroll and a UI screenshot does not,
           * but by slide three or four a reader has asked "how" and a picture
           * of the answer is worth more than another sentence.
           */
          const shot = await pickProductShot(ctx, {
            productId,
            preferFlow: 'adapt_and_reveal',
          });
          const shotSlideIndex = slides.findIndex((s) => s.kicker === 'Why');

          /*
           * §395. Seeded with what recent decks drew, not empty.
           *
           * §267's comment above already claims this recency runs "across the
           * account" — and it never did, because the list started empty on
           * every deck. Slide one of every carousel drew the same layout. The
           * docstring described the behaviour somebody intended; this is the
           * line that makes it true.
           *
           * Third appearance of the same defect (§394 fixed the quiz and the
           * narrative). The rule was right in all three; nothing remembered
           * its answer in any of them.
           */
          const usedLayouts: CarouselLayout[] = (await recentTreatments(ctx.pool, {
            productId,
            templateId: 'carousel_6',
          })) as CarouselLayout[];
          for (const slide of slides) {
            const role: SlideRole =
              slide.index === 1
                ? 'hook'
                : slide.index === slides.length
                  ? 'close'
                  : slide.index === 2
                    ? 'problem'
                    : 'detail';
            /*
             * Only the opening slide gets the photograph. A carousel where
             * every card is the same picture is worse than one with a strong
             * opener and typographic support behind it.
             */
            const slideHasImage = Boolean(hero) && slide.index === 1;
            /*
             * A format pins the layouts that carry its meaning — a quiz
             * question must be the loud one and its answer the quiet one, or
             * the contrast that *is* the format is gone. Only an
             * artifact-driven deck leaves the choice open.
             */
            const pinned = (slide as { layout?: CarouselLayout }).layout;
            const { layout, reason } = pinned
              ? { layout: pinned, reason: `Pinned by the ${chosenFormat.format.id} format.` }
              : chooseLayout({
                  role,
                  visualLanguage: undefined,
                  bodyLineCount: slide.bodyLines.length,
                  /* §424. `lead_emphasis` sets the headline as a label, and a
                     long one wraps to two lines of small caps. */
                  headlineWords: slide.headline.trim().split(/\s+/).filter(Boolean).length,
                  recentLayouts: usedLayouts,
                  hasImage: slideHasImage,
                });
            usedLayouts.unshift(layout);
            ctx.log('carousel layout', { slide: slide.index, role, layout, because: reason });
            const render = await ctx.pool.query<{ id: string }>(
              /*
               * §395. `treatment` is the layout this slide drew, and it is
               * what lets the *next deck* look different. Recorded per slide
               * because a deck's variety is per slide; the recency read takes
               * the most recent regardless of which slide it came from, which
               * is right — a viewer scrolling does not know slide numbers.
               */
              `insert into renders (content_item_id, template_id, renderer, input_props, slide_index, quality, treatment)
               values ($1, 'carousel_6', 'satori', $2, $3, 'final', $4) returning id`,
              [
                contentItemId,
                {
                  ...slide,
                  typography: cardType,
                  layout,
                  ...(slideHasImage ? { imageAssetId: hero!.assetId } : {}),
                  ...(shot && shotSlideIndex >= 0 && slide.index - 1 === shotSlideIndex
                    ? {
                        screenshotAssetId: shot.assetId,
                        screenshotCaption: shot.caption ?? undefined,
                      }
                    : {}),
                },
                slide.index - 1,
                layout,
              ],
            );
            await ctx.enqueue('render', { renderId: render.rows[0]!.id }, { priority: 50 });
          }
        }

        /**
         * §433. A brief for a piece that is not a video.
         *
         * Both brief writers sit inside `if (needsVideo(format))`, so a
         * carousel, a still and a text post could never have one. Measured
         * rather than assumed: video 37 items and 10 briefs, image 5 and
         * **zero**, text 11 and **zero**.
         *
         * The consequence is not bookkeeping. The typography recency read walks
         * `creative_briefs.visual_direction ->> 'typography'`, so a deck drawn
         * in a system never recorded there cannot stop the next deck reusing
         * it; the caption shape has no second home; and `review_media`'s
         * creative gate reads the brief's language and typography and reports
         * them unmeasured for sixteen of fifty-three pieces.
         *
         * What a non-video brief does *not* carry is as important as what it
         * does. There are no beats and no `target_seconds`, because a carousel
         * has no runtime — writing a number there would invent one. Empty is
         * the honest value and `null` says so.
         */
        if (!needsVideo(format)) {
          const stillBrief = await upsertCreativeBriefRecord(ctx.pool, {
            conceptId: v2ConceptId,
            productId,
            accountId: account.id,
            platform: account.platform,
            treatment: chosenFormat.format.id,
            presentationMode: presentationFor(account.platform, subtype).mode,
            targetSeconds: null,
            aspectRatio: resolvedType.postType.media === 'carousel' ? '4:5' : '1:1',
            beats: [],
            visualDirection: {
              typography: cardType?.id ?? null,
              language: null,
              opening: null,
            },
            audioDirection: {},
            captionDirection: { shape: captionShape.shape },
            evidence: (written?.draft.slots ?? [])
              .map((slot) => slot.citation)
              .filter((citation): citation is string => Boolean(citation)),
            rationale: `${chosenFormat.format.name} as ${format} for ${account.platform}. ${chosenFormat.reason}`,
            format,
            subtype,
            hook: draft.body.split(/\n+/)[0]?.slice(0, 240) ?? null,
            captionBrief: idea.angle,
            titleBrief: draft.title ?? null,
            productionRequirements: baselineRequirements,
            qualityBar,
          });
          await ctx.pool.query(
            `update content_items set concept_id=$2, brief_id=$3 where id=$1`,
            [contentItemId, v2ConceptId, stillBrief.id],
          );
          ctx.log('brief recorded', {
            contentItemId,
            treatment: chosenFormat.format.id,
            media: format,
            typography: cardType?.id ?? null,
            shape: captionShape.shape,
          });
        }

        /**
         * Video: a voiceover script, a Remotion render, and a `tts` job.
         *
         * The render row is created here but **not enqueued**. Its length and
         * its audio both come from the mix, so rendering before the voiceover
         * exists would produce a silent video of the wrong duration — and the
         * queue would show it as finished. The `tts` handler enqueues the
         * render once the audio has landed.
         */
        if (needsVideo(format)) {
          /*
           * §222. The canvas, from the piece's own format rather than from
           * what the platform happens to permit. Everything but YouTube
           * long-form is 9:16, which is what every render before this was.
           */
          const renderAspect = aspectForRender(account.platform, subtype);

          /**
           * §304. The video comes from the format when the format has one.
           *
           * The carousel path has done this since §281 and the video path never
           * did — it went straight to `chooseVideoComposition`, which picks
           * from three compositions all derived from the product artifact. So
           * every Remotion render in production is a `TransformationDiff`, and
           * `quiz` — whose only channel is `short_video` — has never produced a
           * single piece despite having a catalogue entry, a writer, a question
           * planner (§300) and five treatments (§302).
           *
           * `transformation` keeps the artifact path for the same reason it
           * does in the deck: it *is* the product demonstration, and that path
           * is proven. Everything else is a structure the artifact cannot fill.
           *
           * A format with a video builder that cannot fill it refuses the piece
           * rather than falling back. A quiz that quietly becomes a
           * transformation post is the format system appearing to work while
           * doing nothing.
           */
          let composition: { id: string; props: Record<string, unknown> } | null = null;
          /*
           * §406. Whether the composition is drawing *the piece* or *the artifact*.
           *
           * Two things can supply a video: `videoForFormat`, which turns the
           * format's own filled slots into beats, and `chooseVideoComposition`,
           * which turns the artifact into an artifact-shaped card. They are
           * different stories and only one of them is on screen.
           */
          let compositionFromFormat = false;
          /* §394. What the composition will draw, recorded on the render row. */
          let treatments: string[] | undefined;
          let formatNarration: Array<{ atSeconds: number; text: string }> | null = null;
          if (written && VIDEO_FORMATS.includes(chosenFormat.format.id)) {
            /* §313. The draft written once above, not a second call. */
            /**
             * §441. The screenplay, finally directing something.
             *
             * §132 measured this exactly: of `move`, `weight`, `ground`,
             * `score`, `seconds` and `gestures`, not one field crossed into the
             * render. The screenwriter was given the whole piece at once
             * precisely because composition cannot be decided one dimension at
             * a time, and then a mechanical slot mapping decided every
             * dimension separately and shipped.
             *
             * The join is `slotKey`, which is the same `key:index` the writer,
             * the draft check and `expandSlots` already use — not a fuzzy match
             * on text, because the screenwriter is explicitly allowed to
             * shorten a line for the screen, so the two strings legitimately
             * differ in exactly the cases staging did the most work.
             *
             * Scenes with no key are skipped rather than guessed at. An
             * undirected beat renders as it did before, which is what makes
             * this safe to put on the only path that currently works.
             */
            const direction = Object.fromEntries(
              (staged?.screenplay.scenes ?? [])
                .filter((scene) => scene.slotKey)
                .map((scene) => [
                  scene.slotKey!,
                  {
                    seconds: scene.seconds,
                    move: scene.move,
                    weight: scene.weight,
                    ground: scene.ground,
                    groundSubject: scene.groundSubject,
                    /* §446. The phrases this scene earns a mark on, if any. */
                    gestures: scene.gestures.map((g) => g.target),
                  },
                ]),
            );
            if (Object.keys(direction).length > 0) {
              ctx.log('screenplay directs the render', {
                format: chosenFormat.format.id,
                scenes: Object.keys(direction).length,
                of: written.draft.slots.length,
                moves: [...new Set(Object.values(direction).map((d) => d.move))],
              });
            } else if (staged) {
              /*
               * A screenplay that staged nothing is worth saying out loud. It
               * is the §132 condition returning, and it is silent otherwise.
               */
              ctx.log('screenplay carries no slot keys, so it directs nothing', {
                format: chosenFormat.format.id,
                scenes: staged.screenplay.scenes.length,
              });
            }

            const built = videoForFormat(
              chosenFormat.format.id,
              written.draft.slots.map((slot) => ({
                key: slot.key,
                index: slot.index,
                text: slot.text,
                citation: slot.citation ?? null,
              })),
              direction,
            );
            if (!built) {
              throw new Error(
                `${chosenFormat.format.id} has a video builder and filled no usable slots. ` +
                  'Refused rather than rendered as a transformation, which would look like it worked.',
              );
            }
            /*
             * §222. Portrait only. A quiz is a `short_video` format and its
             * composition is registered 9:16; rendering it into a 16:9 slot
             * would produce a Short where a long-form video was asked for,
             * which is the mismatch `resolveVariant` exists to report.
             */
            if (renderAspect === '16:9') {
              ctx.log('format video is portrait-only', {
                format: chosenFormat.format.id,
                aspect: renderAspect,
              });
            } else if (enabledTemplates.includes(built.compositionId)) {
              /**
               * §318. A walkthrough gets the recording the operator asked for.
               *
               * `videoForFormat` cannot know what was captured — inventing a
               * `screenSrc` there would produce a composition confidently
               * referencing footage that does not exist. So the props it
               * returns are the words, and the footage is attached here, from
               * the capture run this piece was queued behind.
               *
               * No footage means no piece. Rendering a walkthrough with an
               * empty screen is a video of a drawn phone showing nothing,
               * which is worse than refusing: it looks like the product
               * failed to load.
               */
              let props = built.props;
              if (chosenFormat.format.needsCapture) {
                const flowId = String(job.payload.flowId ?? 'adapt_and_reveal');
                const { rows: footage } = await ctx.pool.query<{ tag: string }>(
                  `select t as tag
                     from assets a, unnest(a.tags) t
                    where 'capture_cut' = any(a.tags) and t like 'capture/%'
                      and t like '%' || $1 || '%'
                    order by a.created_at desc
                    limit 1`,
                  [flowId],
                );
                const file = footage[0]?.tag;
                if (!file) {
                  throw new Error(
                    `${chosenFormat.format.id} needs footage of ${flowId} and none is stored. ` +
                      'Run a capture for that flow first; a walkthrough with an empty screen ' +
                      'looks like the product failed to load.',
                  );
                }
                props = { ...props, screenSrc: file, flowId };
                ctx.log('walkthrough footage attached', { contentItemId, flowId, file });
              }
              /*
               * §358. An operator's look, passed to the composition. Absent
               * means `chooseQuizTemplate` runs, which varies the treatment
               * across a piece so two questions never look alike — the reason
               * auto is the default rather than a placeholder.
               */
              const look = (job.payload.options as Record<string, string> | undefined)?.template;

              /*
               * §394. The treatments, chosen here against real history.
               *
               * They used to be chosen inside the composition, which seeded its
               * recency list empty every time — so a quiz varied within itself
               * and two quizzes briefed the same way were identical. A React
               * component cannot know what the last piece drew; it runs in a
               * browser bundle with no database (§-gotcha-10). So the worker
               * reads `renders.treatment`, decides, and passes the decision
               * down.
               *
               * An operator's explicit look still wins: `forceTemplate` is a
               * decision somebody made, and variety never overrides that.
               */
              if (built.compositionId === 'Narrative' && !(look && look !== 'auto')) {
                /*
                 * §394. Nine of eleven formats render through `Narrative`, so
                 * its recency is most of what stops an account looking alike.
                 * Same defect as the quiz: `treatmentsForBeats` seeded its
                 * history empty, so two pieces briefed the same way opened on
                 * the same treatment every time.
                 */
                const beats = (props as { beats?: Array<{ role: string }> }).beats;
                if (beats?.length) {
                  const recent = await recentTreatments(ctx.pool, {
                    productId,
                    templateId: built.compositionId,
                  });
                  const chosen = treatmentsForBeats(
                    beats.map((b) => b.role) as never,
                    recent as never,
                  );
                  treatments = chosen;
                  props = { ...props, before: recent };
                  ctx.log('treatments chosen', {
                    contentItemId,
                    because: `${chosen[0]} opens it; ${recent.length} recent pieces considered`,
                    treatments: chosen,
                    recent,
                  });
                }
              }

              if (built.compositionId === 'Quiz' && !(look && look !== 'auto')) {
                const questions = (props as { questions?: Array<{ options?: string[] }> })
                  .questions;
                if (questions?.length) {
                  const recent = await recentTreatments(ctx.pool, {
                    productId,
                    templateId: built.compositionId,
                  });
                  const chosen = chooseQuizTreatments({
                    questions,
                    recent: recent as never,
                  });
                  treatments = chosen.treatments;
                  props = { ...props, treatments: chosen.treatments };
                  ctx.log('treatments chosen', {
                    contentItemId,
                    because: chosen.reasons[0] ?? 'no question to draw',
                    treatments: chosen.treatments,
                    recent,
                  });
                }
              }

              /*
               * §407. One photograph per beat, so the picture changes when the
               * words do.
               *
               * Here rather than in the assets stage because that runs before
               * the video exists, and a beat is the unit being photographed. The
               * piece's hero is still generated up there — it is the carousel's
               * image and this video's fallback for any beat whose photograph
               * did not come back.
               */
              /*
               * §415. A drawn mark on the word that lands, in the product's own
               * hand.
               *
               * The motif pack has existed since §284 and has never appeared in
               * a rendered frame: `<Annotations>` is rendered nowhere and the
               * annotation director's `kind`, stroke and wobble are discarded
               * where it does run. Decided here rather than in the composition,
               * for §394's reason — a React component runs in a browser bundle
               * and cannot read a brand.
               *
               * `emphasisWordFor` picks the last word that is not a stopword,
               * which is the word a line lands on. No such word means no mark,
               * which is the right answer rather than marking something
               * arbitrary.
               */
              if (built.compositionId === 'Narrative') {
                const motif = motifFor(resolveBrand(product.brand_tokens as never));
                const marked = ((props as { beats?: Array<Record<string, unknown>> }).beats ?? []).map(
                  (b) => {
                    /**
                     * §446. The screenplay decides which beats earn a mark.
                     *
                     * `markForBeat` marks the last non-stopword of every line,
                     * on every beat, which is exactly what a mark exists to
                     * avoid: the screenwriter's own brief says *"a gesture is
                     * earned, not decorative. Mark something only when the
                     * voice is referring to it… most scenes have none. Two
                     * marks at once point at neither."*
                     *
                     * Measured live: the screenplay called for gestures on one
                     * scene and the render circled a word on all four.
                     *
                     * Three states, and they are genuinely different:
                     *  · no screenplay staged this beat → the mechanical mark,
                     *    which is what every render did before and is right for
                     *    a piece with no screenplay;
                     *  · staged with a target → mark that phrase;
                     *  · staged with none → a clean line, on purpose.
                     */
                    const targets = b.markTargets as string[] | undefined;
                    if (b.markDirected === true) {
                      if (!targets || targets.length === 0) return b;
                      const mark = markForBeat(String(b.text ?? ''), motif, targets);
                      return mark ? { ...b, mark } : b;
                    }
                    const mark = markForBeat(String(b.text ?? ''), motif);
                    return mark ? { ...b, mark } : b;
                  },
                );
                props = { ...props, beats: marked };
                assets.log('marks drawn', {
                  contentItemId,
                  register: motif.register,
                  because: motif.reason,
                  marks: marked
                    .map((b) => (b as { mark?: { phrase: string; kind: string } }).mark)
                    .filter(Boolean)
                    .map((m) => `${m!.kind} on "${m!.phrase}"`),
                });
              }

              if (built.compositionId === 'Narrative') {
                /*
                 * §417. One photograph per *group*, not per beat.
                 *
                 * A long line arrives in two visual moments over one continuous
                 * piece of audio, and both show the same picture — it holds
                 * while the sentence completes. Photographing each part
                 * separately would cut the image mid-thought and buy a second
                 * generation to do it.
                 */
                const allBeats =
                  (props as { beats?: Array<Record<string, unknown>> }).beats ?? [];
                /**
                 * §444. A screenplay that turned every picture off has not
                 * made a decision.
                 *
                 * Measured on the first live run of §441: the screenwriter
                 * returned `ground: 'colour'` on all four scenes and the piece
                 * rendered with **zero photographs** — a stack of flat text
                 * cards, which is precisely what §407 fixed and what
                 * `coherence.entirely_static` and
                 * `retention.no_pattern_interrupt` both exist to refuse.
                 *
                 * A flat ground is punctuation. Punctuation everywhere is not
                 * emphasis, it is the absence of it, and it is far more likely
                 * to be the model taking the parser's default than a director
                 * calling for a wall of cards. So the direction is honoured
                 * where it is a *choice* and ignored where it is unanimous —
                 * the same reasoning that keeps the payoff held however the
                 * screenplay weights the beats.
                 */
                const flatRequests = allBeats.filter((b) => b.wantsFlatGround === true).length;
                const flatIsUnanimous = flatRequests > 0 && flatRequests === allBeats.length;
                if (flatIsUnanimous) {
                  ctx.log('every scene asked for a flat ground, so none did', {
                    beats: allBeats.length,
                    because:
                      'A piece with no picture on any beat fails the pattern-interrupt rule and reads as a slide deck. Treated as the screenplay declining to choose.',
                  });
                }

                /*
                 * §478. Footage first, for the beats the screenplay asked it
                 * on; then photographs for the rest. A beat that gets a clip is
                 * not photographed — the clip covers it, and the image would be
                 * a paid generation nobody sees. A beat that asked and got none
                 * falls through to the photograph path with the reason logged.
                 */
                const footageBeats = allBeats
                  .map((b, i) => ({ b, i }))
                  .filter(({ b }) => b.wantsFootage === true);
                let footageDeclined: string[] = [];
                if (stockFootage && footageBeats.length === 0) {
                  /*
                   * Perception, left to the model — but visible. A source that
                   * is never asked for is the §444 shape again, one layer up,
                   * and the only way to know the screenwriter is declining
                   * rather than never being offered is to see this line.
                   */
                  ctx.log('footage available and no scene asked for it', {
                    beats: allBeats.length,
                  });
                }
                if (footageBeats.length > 0) {
                  const footage = await footageForBeats(assets, stockFootage, llmFor(), {
                    productId,
                    contentItemId,
                    productName: product.name,
                    productContext: product.brief_summary ?? undefined,
                    pieceSubject: heroSubject ?? idea.title,
                    beats: footageBeats.map(({ b }) => ({
                      text: String(b.text ?? ''),
                      subject: (b.footageSubject as string | undefined) ?? null,
                      ...(typeof b.seconds === 'number' ? { seconds: b.seconds } : {}),
                    })),
                  });
                  for (const [k, { i }] of footageBeats.entries()) {
                    const got = footage[k];
                    if (got?.assetId) {
                      allBeats[i] = {
                        ...allBeats[i],
                        footageAssetId: got.assetId,
                        ...(got.seconds ? { backgroundVideoSeconds: got.seconds } : {}),
                      };
                    }
                  }
                  footageDeclined = footage.flatMap((f) => (f.assetId || !f.reason ? [] : [f.reason]));
                  ctx.log('footage resolved', {
                    asked: footageBeats.length,
                    got: footage.filter((f) => f.assetId).length,
                    declined: footageDeclined,
                  });
                }

                const groups: number[] = [];
                for (const [i, b] of allBeats.entries()) {
                  /* §478. Covered by a clip; no photograph needed. */
                  if (b.footageAssetId) continue;
                  /**
                   * §441. A scene that asked for a flat ground gets one.
                   *
                   * The screenwriter has been calling for `ground: 'colour'`
                   * since §335 and every beat got a photograph regardless,
                   * which is the difference between a direction being honoured
                   * and being overwritten by an image nobody asked for.
                   *
                   * It is usually asking for a breath: a flat card between two
                   * photographed beats is a pattern interrupt that costs
                   * nothing, and a piece that is photographs end to end has no
                   * punctuation. Skipping it also saves a generation.
                   */
                  if (b.wantsFlatGround === true && !flatIsUnanimous) continue;
                  const g = (b.photographGroup as number | undefined) ?? i;
                  if (!groups.includes(g)) groups.push(g);
                }
                if (flatRequests > 0 && !flatIsUnanimous) {
                  ctx.log('screenplay called for flat ground', {
                    beats: flatRequests,
                    photographed: groups.length,
                  });
                }
                const { photographs, providerExhausted } = await photographBeats(assets, imageClient, llmFor(), {
                  productId,
                  contentItemId,
                  format: chosenFormat.format.id,
                  fallbackSubject: heroSubject ?? idea.title,
                  productContext: product.brief_summary ?? undefined,
                  /* The first part of each group carries the line worth shooting. */
                  beats: groups.map((g) => ({
                    text: String(
                      allBeats.find((b) => ((b.photographGroup as number | undefined) ?? -1) === g)
                        ?.text ?? allBeats[g]?.text ?? '',
                    ),
                  })),
                });
                /*
                 * §491. A provider that cannot pay is not a fallback. The stills
                 * this piece is missing would be the hero image repeated — one
                 * photograph behind four text changes, §407's defect back as a
                 * default — and every piece after it gets the same refusal. Fail
                 * this one with the reason, and stop.
                 */
                if (providerExhausted) {
                  const why = `The image provider refused on account grounds after ${
                    photographs.filter((ph) => ph.assetId).length
                  } of ${photographs.length} beats: ${providerExhausted}. A person has to act (credits, key) before any piece can be photographed.`;
                  await disownPartialContentItem(ctx.pool, contentItemId, why);
                  throw new PermanentJobFailure(why, 'the image provider refuses on account grounds, which no retry changes');
                }

                if (photographs.some((ph) => ph.assetId)) {
                  props = {
                    ...props,
                    beats: allBeats.map((b, i) => {
                      const g = (b.photographGroup as number | undefined) ?? i;
                      const at = groups.indexOf(g);
                      const assetId = at === -1 ? null : (photographs[at]?.assetId ?? null);
                      return assetId ? { ...b, backgroundAssetId: assetId } : b;
                    }),
                  };
                }

                /*
                 * §478. What the frame does, recorded where the gallery reads
                 * it. A slideshow is three different problems with the same
                 * picture — a screenplay that chose flat, a key that is not
                 * set, a search that found nothing — and an operator should
                 * see which without reading worker logs.
                 */
                {
                  const finalBeats =
                    (props as { beats?: Array<Record<string, unknown>> }).beats ?? [];
                  const moving = finalBeats.filter((b) => b.footageAssetId).length;
                  const photographed = finalBeats.filter(
                    (b) => !b.footageAssetId && b.backgroundAssetId,
                  ).length;
                  await ctx.pool.query(
                    `update content_items
                        set generation_meta = coalesce(generation_meta, '{}'::jsonb) || $2::jsonb
                      where id = $1`,
                    [
                      contentItemId,
                      JSON.stringify({
                        grounds: {
                          beats: finalBeats.length,
                          asked: footageBeats.length,
                          footage: moving,
                          photographs: photographed,
                          flat: finalBeats.length - moving - photographed,
                          declined: footageDeclined,
                          source: stockFootage ? 'pexels' : null,
                        },
                      }),
                    ],
                  );
                }
              }

              /*
               * §426. The motion grammar and the opening, on format beats.
               *
               * `beatsForRender` applies both, and it takes a *creative plan* —
               * so a piece built by `videoForFormat` got neither. Confirmed on
               * a live render: the beats carried typography, emphasis, marks
               * and photographs, and `motion: MISSING`, `opening: MISSING`.
               *
               * That is two whole agents unreachable for the formats that make
               * most of the content: the story architect's seven opening
               * compositions and the motion director's six entrances, five
               * camera moves and four transitions. Declared, tested, and never
               * drawn on a quiz or a history.
               *
               * `motionFor` and `chooseOpening` are per-beat and per-hook
               * functions already — they need a role, an emphasis and a line,
               * all of which a format beat has. Only `beatsForRender`'s plan
               * shape was in the way.
               */
              if (built.compositionId === 'Narrative') {
                const language = DEFAULT_LANGUAGE;
                const beatsIn = (props as { beats?: Array<Record<string, unknown>> }).beats ?? [];

                const hookText = String(beatsIn[0]?.text ?? '');
                const opening = hookText
                  ? chooseOpening({
                      text: hookText,
                      visualLanguage: language,
                      /* Every beat carries a photograph since §407. */
                      hasMedia: Boolean(beatsIn[0]?.backgroundAssetId),
                      /* Never invented: a numeral or before-state the line does
                         not contain would fabricate evidence. */
                      numeral: null,
                      beforeState: null,
                      /*
                       * Read here rather than reusing the later query, which is
                       * declared further down the artifact path and would be a
                       * use-before-declaration on this one.
                       */
                      recent: (
                        await ctx.pool.query<{ opening: string }>(
                          `select cb.visual_direction ->> 'opening' as opening
                             from creative_briefs cb
                            where cb.product_id = $1
                              and cb.visual_direction ->> 'opening' is not null
                            order by cb.created_at desc limit 8`,
                          [productId],
                        )
                      ).rows.map((r) => r.opening),
                    })
                  : null;

                props = {
                  ...props,
                  beats: beatsIn.map((b, i) => ({
                    ...b,
                    motion: motionFor({
                      treatment: chosenFormat.format.id,
                      role: String(b.role ?? 'detail'),
                      emphasis: (b.emphasis as 'quick' | 'normal' | 'hold') ?? 'normal',
                      index: i,
                      total: beatsIn.length,
                      /*
                       * §427. A photographic ground is not footage.
                       *
                       * `motionFor` returns one calm motion for a media beat,
                       * and says why: "footage is the content, and animating
                       * type over a product demonstration competes with the
                       * thing the beat exists for". That is right for a screen
                       * recording, where the recording *is* the claim.
                       *
                       * §407 gave every beat a generated photograph, and
                       * passing that as `hasMedia` sent every beat down the
                       * branch — five beats, all `rise / push / crossfade`.
                       * Confirmed on a live render before changing it.
                       *
                       * A backdrop is not the subject. On these beats the words
                       * carry the piece and the picture is behind them, so the
                       * motion grammar should do its work. `media` is real
                       * captured footage; a background photograph is not it.
                       */
                      hasMedia: Boolean(b.media),
                      text: String(b.text ?? ''),
                      wordCount: String(b.text ?? '').trim().split(/\s+/).filter(Boolean).length,
                      language,
                    }),
                    ...(i === 0 && opening
                      ? {
                          opening: opening.composition,
                          ...(opening.holdWords ? { holdWords: opening.holdWords } : {}),
                        }
                      : {}),
                  })),
                };

                if (opening) {
                  ctx.log('opening composition', {
                    contentItemId,
                    composition: opening.composition,
                    because: opening.reason,
                  });
                }
              }

              composition = {
                id: built.compositionId,
                props: look && look !== 'auto' ? { ...props, forceTemplate: look } : props,
              };
              compositionFromFormat = true;
              /*
               * §306. The read comes from the same slots as the picture.
               *
               * Sending the caption to `writeVoScript` — the path every other
               * video takes — would have the narrator talking about something
               * other than what is on screen, because the caption is written
               * for a feed and this is a quiz. Worse than silence.
               *
               * Written here rather than in the voiceover stage below, which
               * runs `writeVoScript` unconditionally; `vo_lines` being present
               * is what tells `tts` to place the lines rather than read a
               * block of prose.
               */
              formatNarration = built.narration;
              ctx.log('video built from format', {
                contentItemId,
                format: chosenFormat.format.id,
                composition: built.compositionId,
                attempts: written.attempts,
              });
            } else {
              ctx.log('format composition not enabled for this account', {
                format: chosenFormat.format.id,
                composition: built.compositionId,
                enabled: enabledTemplates,
              });
            }
          }

          composition ??= chooseVideoComposition(artifact, enabledTemplates, renderAspect);
          if (!composition) {
            // No enabled Remotion template can carry this. Refused, not queued:
            // a video item with no render never becomes publishable.
            ctx.log('no video template available', {
              platform: account.platform,
              /* §222. Named, because "no template" reads very differently when
                 the piece needed a landscape one that is not enabled. */
              aspect: renderAspect,
              enabled: enabledTemplates,
            });
            await ctx.pool.query(
              `update content_items set status = 'failed',
                      generation_meta = generation_meta || $2::jsonb
                where id = $1`,
              [
                contentItemId,
                JSON.stringify({
                  failed_because: 'No enabled Remotion template could render this item.',
                }),
              ],
            );
            continue;
          }

          /**
           * The same content rules the caption is held to.
           *
           * They reached `writeDraft` and never `writeVoScript`, so a product's
           * forbidden-claims list governed what was written beside a video and
           * not what was said in it.
           */
          /*
           * §232. The voice direction, decided once here and read by both the
           * scriptwriter and the synthesiser.
           *
           * Computed in `generate` rather than in `tts` because the script has
           * to be *written* for the delivery — the API has no emphasis or
           * speed control, so pace lives in the sentences. Recorded on the
           * brief so `tts` uses the same decision rather than making a second
           * one from the same inputs.
           */
          /**
           * §345. A voice for a piece that has no video.
           *
           * `planProduction` skips `voice` for anything that is not moving, and
           * this is where that becomes real: a still or a text post ran the
           * voice stage whenever its own conditions happened to pass, spending
           * a synthesis on audio nothing would ever play.
           */
          /**
           * §358. The operator's choice, above the plan's.
           *
           * `planProduction` decides whether a *kind of piece* has a voice; an
           * operator deciding this one should not is a different question, and
           * a silent caption-led cut is a real style rather than a broken
           * video. An absent override means auto, which is the plan.
           */
          const overrides = (job.payload.options ?? {}) as Record<string, string>;
          const variationVoicePreference =
            requestedAudioMode === 'narrated'
              ? true
              : ['silent_captioned', 'natural_sound', 'text_only'].includes(
                    requestedAudioMode ?? '',
                  )
                ? false
                : null;
          const wantsVoice = shouldNarrateVideo({
            operatorVoice: overrides.voice ?? null,
            audioMode: requestedAudioMode,
            productionHasVoice: production.stages.some((stage) => stage.stage === 'voice'),
          });
          /*
           * §387. The sound booth. Opened whether or not a voice is wanted,
           * because "we decided this piece is silent" is the booth's work and
           * an operator watching the floor needs to see it happen — a desk that
           * never lights reads as a stage that never ran, which is the exact
           * confusion `planProduction`'s `skipped` list exists to remove.
           */
          const booth = openStage(ctx, 'voice');

          if (!wantsVoice) {
            booth.log('voice skipped', {
              contentItemId,
              because:
                overrides.voice === 'off'
                  ? 'the operator asked for a silent, caption-led cut'
                  : variationVoicePreference === false
                    ? `the CreativePackage selected ${requestedAudioMode}, so narration would violate the platform variant`
                    : (production.skipped.find((stage) => stage.stage === 'voice')?.because ??
                      'this production has no voice stage'),
            });
          }

          const voice = directVoice({
            platform: account.platform,
            /*
             * The visual language is not decided yet — the treatment is chosen
             * after the copy exists, because the copy is part of what a
             * treatment is judged against. So the voice is directed from what
             * *is* known here: the platform and the runtime. Passing a
             * language that has not been chosen would be inventing an input.
             */
            targetSeconds: runtimeSeconds,
          });

          /**
           * §251. A long script is written section by section.
           *
           * Asked for eleven hundred words in one call, the model wrote sixty
           * — a short-form script, because that is what a single "write a
           * voiceover" request looks like however large the word target says
           * it is. The first long-form run planned seven minutes and produced
           * a 372-character script.
           *
           * The sections already exist and each is a normal-sized writing
           * task with its own brief. They are written in order and stitched,
           * which also means each one can be told what it is *for* rather
           * than inferring it from position.
           */
          const longFormSections =
            artifact && aspectForRender(account.platform, subtype) === '16:9'
              ? planLongForm({
                  artifact,
                  targetSeconds: runtimeSeconds,
                  /*
                   * Whether footage exists is not known yet — the capture is
                   * resolved after the copy. It only affects which *shapes*
                   * are available, and the section briefs a writer needs are
                   * the same either way, so the structure here is planned
                   * without it and re-planned with it when the beats are built.
                   */
                  hasFootage: false,
                }).sections
              : null;

          /**
           * §351. Do not write a script that is already written.
           *
           * §306 made a format piece derive its narration from the same slots
           * the picture is built from, so the voice cannot say something the
           * screen does not show. `writeVoScript` still ran alongside it and
           * its output was discarded at the update below — a model call, its
           * cost, its retries and its QC, for a script nothing would ever read.
           *
           * Skipped rather than tidied away, because the reason matters: the
           * format's narration is *better*, not merely first. A script written
           * from the caption is two removes from the words on screen, which is
           * exactly the fault §350 traced.
           */
          if (wantsVoice) {
            const narrationAlreadyWritten = (formatNarration?.length ?? 0) > 0;
            if (narrationAlreadyWritten) {
            ctx.log('vo script skipped', {
              contentItemId,
              because:
                'the format built the narration from its own slots, so a script written from ' +
                'the caption would be discarded — and would say different words from the screen',
            });
          }

          const vo = narrationAlreadyWritten
            ? {
                script: joinSpoken(formatNarration!.map((line) => line.text)),
                costUsd: 0,
                qc: null as Awaited<ReturnType<typeof writeVoScript>>['qc'] | null,
                attempts: 0,
              }
            : longFormSections
            ? await (async () => {
                const parts: string[] = [];
                let cost = 0;
                let attempts = 0;
                let lastQc: Awaited<ReturnType<typeof writeVoScript>>['qc'] | null = null;
                for (const [i, section] of longFormSections.entries()) {
                  const part = await writeVoScript(
                    {
                      body: draft.body,
                      artifact,
                      targetSeconds: section.targetSeconds,
                      platform: account.platform,
                      contentRules: {
                        bannedPhrases: product.content_rules?.banned_phrases,
                        forbiddenClaims: product.content_rules?.forbidden_claims,
                      },
                      /* §525. What this account is about, so the narrator is
                         not told it writes cooking videos for a film product. */
                      subject: product.brief_summary ?? product.name,
                      deliveryNotes: voice.deliveryNotes,
                      section: {
                        title: section.title,
                        brief: section.brief,
                        index: i,
                        total: longFormSections.length,
                      },
                    },
                    llmFor(),
                  );
                  parts.push(part.script.trim());
                  cost += part.costUsd;
                  attempts += part.attempts;
                  lastQc = part.qc;
                }
                ctx.log('long-form script written in sections', {
                  sections: longFormSections.length,
                  words: parts.join(' ').split(/\s+/).filter(Boolean).length,
                  costUsd: Number(cost.toFixed(4)),
                });
                return { script: parts.join('\n\n'), costUsd: cost, qc: lastQc!, attempts };
              })()
            : await writeVoScript(
                {
                  body: draft.body,
                  artifact,
                  targetSeconds: runtimeSeconds,
                  platform: account.platform,
                  contentRules: {
                    bannedPhrases: product.content_rules?.banned_phrases,
                    forbiddenClaims: product.content_rules?.forbidden_claims,
                  },
                  /* §232. Pace and stress live in the sentences, because the
                     synthesis endpoint has neither. */
                  deliveryNotes: voice.deliveryNotes,
                  /* §525. What this account is about. */
                  subject: product.brief_summary ?? product.name,
                },
                llmFor(),
              );

          /*
           * §563. The script is consumed by the row that stores it: the tts
           * job reads `vo_script` from here and speaks exactly that. Marked
           * after the write below, so a failed update claims nothing.
           */
          await ctx.pool.query(
            `update content_items
                set vo_script = $2, vo_lines = $3, audio_mode = 'founder_cloned',
                    ai_components = array_append(ai_components, 'voiceover')
              where id = $1`,
            [
              contentItemId,
              /*
               * §306. When the format wrote the read, that is the script. The
               * prose version is kept as the plain text of the same lines so
               * every consumer that reads `vo_script` — the gates, the lexicon
               * check, the caption aligner — still has something true to read.
               */
              formatNarration ? joinSpoken(formatNarration.map((l) => l.text)) : vo.script,
              /*
               * §354. The artifact path still has no timed lines, and this is
               * where the attempt stopped.
               *
               * Placing lines on beats needs each beat's *duration*, and at
               * this point in the pipeline they do not have one:
               * `CreativeBeat` carries no seconds, and the allocation that
               * turns weights into times happens later, at render.
               *
               * Duplicating that allocation here would give two answers to one
               * question and let them drift — the exact fault this section
               * keeps removing. The real fix is to share the allocator, which
               * is a change to make deliberately rather than in passing.
               *
               * So the format path has timed lines and the artifact path does
               * not, and that is written down rather than papered over with
               * timings derived from nothing. `docs/NEXT_STEPS.md` carries it.
               */
              formatNarration ? JSON.stringify(formatNarration) : null,
            ],
          );

            await markOutputConsumed(ctx.pool, {
              agentId: 'vo-scriptwriter',
              triggerRef: job.id,
              consumer: 'content_items.vo_script, spoken by the tts job',
            }).catch(() => undefined);
          } else {
            await ctx.pool.query(
              `update content_items
                  set vo_script = null,
                      vo_lines = null,
                      audio_mode = 'text_only',
                      ai_components = array_remove(ai_components, 'voiceover'),
                      generation_meta = coalesce(generation_meta, '{}'::jsonb) || $2::jsonb
                where id = $1`,
              [
                contentItemId,
                JSON.stringify({
                  audio_intent: {
                    mode: requestedAudioMode ?? 'silent_captioned',
                    source: overrides.voice === 'off' ? 'operator_override' : 'creative_package',
                  },
                }),
              ],
            );
          }

          /**
           * §160. The creative plan, decided before anything renders.
           *
           * `chooseVideoComposition` has already said which template can carry
           * this artifact. This says how the story inside it is paced: which
           * change is held on, which are corroboration, and where the evidence
           * beat goes. The beats travel in `input_props`, so the render is
           * reproducible from the row without re-deriving anything.
           *
           * `null` when the artifact has no transformation, and that is not a
           * failure — the composition falls back to its own flat layout, which
           * is what it did before plans existed.
           */
          // `artifact` is non-null here: `chooseVideoComposition` returns null
          // without one, and that path returned above.
          /*
           * §163. Footage, if a capture actually produced any.
           *
           * The tag is written by the capture handler alongside the cut it
           * wrote into the render bundle. Queried rather than assumed: no row
           * means no footage means no demo beat, which is the honest outcome
           * and the one that keeps a render from pointing at a missing file.
           *
           * Bounded by age because a capture is evidence about a product that
           * changes. Footage of an interface two months of releases old is a
           * claim about a product that no longer looks like that.
           */
          const footage = await captureFootage(ctx, productId);
          if (footage) {
            ctx.log('planning on captured footage', {
              file: footage.file,
              ageDays: footage.ageDays,
            });
          }

          /**
           * §203. Choose a treatment; do not assume one.
           *
           * This called `planBeforeAfter` directly, so every video on every
           * account was a before/after — the nine declared creative types had
           * one implementation between them. `selectCreativePlan` runs every
           * planner, keeps the ones the artifact actually supports, and
           * subtracts recent use so a strong treatment does not become the
           * only treatment.
           *
           * The recency read is the account's own last few creative types,
           * which generation has recorded in `generation_meta.creative.type`
           * since §160 — so diversity needed a reader, not a column.
           */
          const recentTypes = artifact
            ? (
                await ctx.pool.query<{ type: string }>(
                  `select generation_meta -> 'creative' ->> 'type' as type
                     from content_items
                    where account_id = $1
                      and generation_meta -> 'creative' ->> 'type' is not null
                    order by created_at desc
                    limit 6`,
                  [account.id],
                )
              ).rows.map((r) => r.type as CreativeType)
            : [];

          /**
           * §204. What this account's own results have taught us.
           *
           * The consumption half of the learning loop, and the half that is
           * usually missing — a table of insights nobody reads is not
           * learning. Account scope only: a belief formed across accounts that
           * behave differently is not evidence about this one, and the account
           * cohort is where the specification says narrow evidence should
           * dominate.
           *
           * Stale and merely-`observed` beliefs are filtered inside
           * `selectCreativePlan` by `actionableInsights`, not here, so every
           * caller gets the same freshness rule.
           */
          const learned = artifact
            ? (
                await ctx.pool.query(
                  `select scope, platform, account_id, feature, feature_value,
                          cohort_mean, baseline_mean, lift, sample_size, baseline_size,
                          status, confidence, corroborations,
                          supporting_content_ids, contradicting_content_ids,
                          evidence_window_start, evidence_window_end,
                          observation, recommendation, review_after
                     from learned_insights
                    where scope = 'account' and account_id = $1
                      and product_id = $2 and family = $3
                      and feature = 'creative_type'`,
                  [account.id, productId, CREATIVE_LEARNING_FAMILY],
                )
              ).rows.map((r) => ({
                scope: r.scope,
                platform: r.platform,
                accountId: r.account_id,
                feature: r.feature,
                featureValue: r.feature_value,
                cohortMean: Number(r.cohort_mean),
                baselineMean: Number(r.baseline_mean),
                lift: Number(r.lift),
                sampleSize: r.sample_size,
                baselineSize: r.baseline_size,
                status: r.status,
                confidence: Number(r.confidence),
                corroborations: r.corroborations,
                evidence: {
                  supporting: r.supporting_content_ids ?? [],
                  contradicting: r.contradicting_content_ids ?? [],
                  windowStart: new Date(r.evidence_window_start ?? 0),
                  windowEnd: new Date(r.evidence_window_end ?? 0),
                },
                observation: r.observation,
                recommendation: r.recommendation,
                reviewAfter: new Date(r.review_after),
              }))
            : [];

          /**
           * §208. The account's own mix, as it was last measured.
           *
           * Read rather than recomputed: `build_account_intelligence` owns the
           * arithmetic, and a second implementation here would be a second
           * answer to the same question. Absent — a new account, or the job has
           * not run — means no portfolio pressure at all, which is the honest
           * state rather than a guessed one.
           */
          const portfolioRow = artifact
            ? (
                await ctx.pool.query<{
                  window_size: number;
                  slices: unknown;
                  findings: unknown;
                  gaps: unknown;
                  exploration_share: string | null;
                  summary: string;
                }>(
                  `select window_size, slices, findings, gaps, exploration_share, summary
                     from account_intelligence
                    where account_id = $1
                    order by observed_at desc
                    limit 1`,
                  [account.id],
                )
              ).rows[0]
            : undefined;

          const portfolio = portfolioRow
            ? {
                window: portfolioRow.window_size,
                slices: (portfolioRow.slices as never) ?? [],
                findings: (portfolioRow.findings as never) ?? [],
                gaps: (portfolioRow.gaps as never) ?? {},
                explorationShare: Number(portfolioRow.exploration_share ?? 0),
                summary: portfolioRow.summary,
              }
            : undefined;

          /**
           * §249. Long-form is a different architecture, not a longer short.
           *
           * Ask a short-form planner for eight minutes and the timing engine
           * stretches four beats to two minutes each — a slideshow with very
           * patient slides. A long-form piece has sections with intended
           * lengths, real chapter titles, and a body that dominates.
           *
           * Decided before `selectCreativePlan` because the two produce
           * different things: one returns beats, the other returns sections
           * that become beats.
           */
          const wantsLongForm = aspectForRender(account.platform, subtype) === '16:9';

          const longForm =
            wantsLongForm && artifact
              ? planLongForm({
                  artifact,
                  targetSeconds: runtimeSeconds,
                  hasFootage: Boolean(footage),
                  /* Shape recency comes from the briefs themselves, read
                     here rather than reusing the direction query below —
                     which has not run yet at this point. */
                  recentShapes: (
                    await ctx.pool.query<{ shape: string }>(
                      `select visual_direction ->> 'longFormShape' as shape
                         from creative_briefs
                        where account_id = $1
                          and visual_direction ->> 'longFormShape' is not null
                        order by created_at desc limit 4`,
                      [account.id],
                    )
                  ).rows.map((r) => r.shape),
                })
              : null;
          if (longForm) {
            ctx.log('long-form structure', {
              shape: longForm.shape,
              because: longForm.rationale,
              sections: longForm.sections.map((x) => `${x.title} (${x.targetSeconds}s)`),
              totalSeconds: longForm.totalSeconds,
            });
          }

          const selection = artifact
            ? selectCreativePlan(artifact, {
                platform: account.platform,
                format,
                targetSeconds: runtimeSeconds,
                recentTypes,
                insights: learned,
                ...(requestedTreatment
                  ? { preferredTypes: [requestedTreatment] }
                  : strategyDecision?.preferred_treatments?.length
                    ? { preferredTypes: strategyDecision.preferred_treatments as CreativeType[] }
                    : {}),
                ...(portfolio ? { portfolio } : {}),
                ...(footage ? { footage } : {}),
              })
            : null;
          /*
           * §249. A long-form structure replaces the short-form plan.
           *
           * Built as a `CreativePlan` so everything downstream — motion,
           * typography, the renderer, the QC gate — is unchanged. The
           * difference is entirely in the beats and their intended lengths.
           */
          const plan: CreativePlan | null = longForm
            ? {
                creativeType: creativeTypeForShape(longForm.shape) as CreativePlan['creativeType'],
                platform: account.platform,
                format,
                targetSeconds: longForm.totalSeconds,
                beats: longFormBeats(longForm, artifact!),
                /* Long-form sections that want footage play it full-bleed, so
                   captions sit over media; the rest fall back to a surface. */
                captionBackdrop: longForm.sections.some((x) => x.wantsFootage)
                  ? 'media'
                  : 'surface',
                evidence: longFormBeats(longForm, artifact!)
                  .map((b) => b.sourcePath)
                  .filter((v): v is string => Boolean(v)),
                rationale: longForm.rationale,
              }
            : (selection?.chosen ?? null);

          /**
           * §215. Record why this post exists.
           *
           * §210 built `decideStrategy` and `strategy_decisions` and wired
           * neither — the lineage table had no writer, which makes "why did
           * Halyard make this post" exactly as unanswerable as it was before.
           *
           * Written after the item so the row can point at it, and non-fatally:
           * a failure to record the reasoning must not lose a post that is
           * otherwise fine. The decision is a description of a choice already
           * made, not a gate on making it.
           */
          try {
            if (strategyDecisionId && strategyDecision) {
              await ctx.pool.query(
                `update strategy_decisions
                    set idea_id = coalesce(idea_id, $2),
                        content_item_id = coalesce(content_item_id, $3)
                  where id = $1 and product_id = $4 and account_id = $5`,
                [strategyDecisionId, idea.id, contentItemId, productId, account.id],
              );
              ctx.log('linked content to autonomous strategy decision', {
                strategyDecisionId,
                signalId: strategyDecision.signal_id,
                ideaId: idea.id,
                contentItemId,
              });
            } else {
              const decision = decideStrategy({
              opportunity: {
                id: idea.id,
                summary: idea.title,
                source: 'editorial',
                effectiveValue: 1,
              },
              account: {
                id: account.id,
                platform: account.platform,
                capabilityState: 'live',
                lastPublishedAt: null,
              },
              ...(portfolio ? { portfolio } : {}),
              insights: learned,
            });

            if (!isRefusal(decision)) {
              await ctx.pool.query(
                `insert into strategy_decisions
                   (product_id, account_id, platform, idea_id, content_item_id,
                    objective, creation_mode, why_now, audience, rationale,
                    preferred_treatments, avoid_treatments,
                    publish_earliest, publish_latest, timing_reason,
                    primary_metric, success_threshold, measurement_basis, review_after,
                    confidence, evidence)
                 values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)`,
                [
                  productId,
                  account.id,
                  account.platform,
                  idea.id,
                  contentItemId,
                  decision.objective,
                  decision.creationMode,
                  decision.whyNow,
                  decision.audience,
                  decision.rationale,
                  decision.preferredTreatments,
                  decision.avoidTreatments,
                  decision.timing.earliest,
                  decision.timing.latest,
                  decision.timing.reason,
                  decision.measurement.primaryMetric,
                  decision.measurement.successThreshold,
                  decision.measurement.basis,
                  decision.measurement.reviewAfter,
                  decision.confidence,
                  decision.evidence,
                ],
              );
            }
            }
          } catch (err) {
            ctx.log('could not record the strategy decision', {
              contentItemId,
              error: (err as Error).message,
            });
          }

          if (selection) {
            ctx.log('creative treatment chosen', {
              chosen: selection.chosen.creativeType,
              considered: selection.considered.map((c) => c.plan.creativeType),
              recent: recentTypes,
              // Zero here is the honest state for an account nobody has measured.
              learnedFrom: learned.length,
              portfolioWindow: portfolio?.window ?? 0,
            });
          } else if (artifact) {
            // No treatment fitted. Honest, and worth seeing: it means the
            // artifact carried nothing a planner recognised as a story.
            ctx.log('no creative treatment supported by this artifact', {
              highlights: artifact.highlights?.length ?? 0,
            });
          }

          /*
           * §226. Which type this piece is set in, and why.
           *
           * Recency comes from the account's own recent briefs rather than a
           * global window: two accounts should be allowed to use the same
           * system at the same time, and only repetition *within one feed* is
           * the thing a viewer notices.
           */
          /*
           * §228. The Creative Director, and everything that hangs off it.
           *
           * One decision — the visual language — read by typography, motion
           * and the music director, rather than five modules each guessing
           * from the treatment. That is what makes the choices cooperate: a
           * documentary bed under a fast-cut edit is the failure that happens
           * when each module derives its own answer.
           */
          const recentDirection = await ctx.pool.query<{ language: string; typography: string; opening: string }>(
            `select b.visual_direction ->> 'language' as language,
                    b.visual_direction ->> 'typography' as typography,
                    b.visual_direction ->> 'opening' as opening
               from creative_briefs b
              where b.account_id = $1
              order by b.created_at desc
              limit 6`,
            [account.id],
          );

          const direction = plan
            ? directCreative({
                platform: account.platform,
                treatment: plan.creativeType,
                targetSeconds: plan.targetSeconds,
                hasProductFootage: Boolean(footage),
                hasImagery: plan.beats.some((b) => Boolean(b.image)),
                recentLanguages: recentDirection.rows.map((r) => r.language).filter(Boolean),
                insights: learned,
              })
            : null;
          if (direction) {
            ctx.log('creative direction', {
              language: direction.language,
              because: direction.reason,
              considered: direction.considered.slice(0, 4),
            });
          }

          /*
           * §229. Which layout the first frame is.
           *
           * The one thing that survived every other variation: six typography
           * systems all still opened with the same kicker over the same
           * headline at the same height.
           */
          const hookBeat = plan?.beats.find((b) => b.role === 'hook');
          const hookText =
            (hookBeat?.content?.text as string | undefined) ?? draft.title ?? idea.title;
          const opening = plan
            ? chooseOpening({
                text: hookText,
                visualLanguage: direction?.language ?? DEFAULT_LANGUAGE,
                hasMedia: Boolean(hookBeat?.image || hookBeat?.media),
                /* Only a figure the artifact actually contains. */
                numeral: (hookBeat?.content?.numeral as string | undefined) ?? null,
                beforeState: (hookBeat?.content?.before as string | undefined) ?? null,
                recent: recentDirection.rows
                  .map((r) => (r as { opening?: string }).opening)
                  .filter((v): v is string => Boolean(v)),
              })
            : null;
          if (opening) {
            ctx.log('opening composition', {
              composition: opening.composition,
              because: opening.reason,
              unavailable: opening.unavailable.map((u) => `${u.composition}: ${u.because}`),
            });
          }

          const typography = plan
            ? selectTypography({
                visualLanguage: direction?.language ?? DEFAULT_LANGUAGE,
                recentSystemIds: recentDirection.rows.map((r) => r.typography).filter(Boolean),
              })
            : null;
          if (typography) {
            ctx.log('typography chosen', {
              system: typography.system.id,
              because: typography.reason,
              instead: typography.alternatives,
            });
          }

          const executionMediaMode =
            requestedMediaMode ??
            (format === 'video'
              ? plan?.beats.some((beat) => Boolean(beat.media))
                ? 'mixed_broll_capture'
                : 'motion_editorial'
              : null);

          await ctx.pool.query(
            /*
             * §394. `treatment` is what this render actually drew, and it is
             * the only reason the *next* piece can look different. §302's rule
             * was always right; nothing remembered its answer, so it was asked
             * with an empty history every time.
             *
             * The first treatment, not all of them: recency is about the look a
             * piece opens with, which is what a viewer scrolling a feed sees.
             */
            /*
             * §562. The written slots became a render, which is what consuming
             * them means. Marked after the insert, so a failed queue does not
             * claim the output was used.
             */
            `insert into renders (content_item_id, template_id, renderer, input_props, quality, treatment)
             values ($1, $2, 'remotion', $3, 'final', $4)`,
            [
              contentItemId,
              composition.id,
              {
                ...composition.props,
                alt_text: draft.altText,
                ...(executionMediaMode ? { mediaMode: executionMediaMode } : {}),
                /**
                 * §215. The visual register, chosen per platform.
                 *
                 * §211 built this and left it unwired — `presentationFor` was
                 * called only by the acceptance script, so every production
                 * render was still editorial and the whole change did nothing
                 * outside a test. A module with no caller is the same defect as
                 * a learning table nobody reads, pointed the other way.
                 */
                /*
                 * The same subtype resolver the copywriter uses, so the words
                 * and the frames are briefed for the same surface. A YouTube
                 * Short and a long-form upload are different registers, and
                 * `defaultSubtypeFor` is where that is decided once.
                 */
                presentation: {
                  ...presentationFor(account.platform, subtype),
                  /*
                   * §226. The typography system, resolved per piece.
                   *
                   * Every video before this set its headings in one serif and
                   * its body in one sans, because those were the only faces on
                   * disk. Motion varied, the register varied, the treatment
                   * varied — and every frame still opened in the same type, so
                   * none of that variation was visible. `typography` is chosen
                   * from what fits the visual language and is least recently
                   * used, so an account's feed stops looking like one video
                   * with different words in it.
                   */
                  ...(typography ? { typography: renderTypography(typography.system) } : {}),
                },
                /*
                 * §406. The artifact's beats may not overwrite the piece's.
                 *
                 * This spread sits after `...composition.props`, so `beats`
                 * from a creative plan won whenever a plan existed — and a plan
                 * exists whenever the connector returned an artifact, which for
                 * RecipeFix is always. So a `history` piece whose slots were
                 * written, verified against Britannica, staged into a
                 * screenplay and narrated as sourdough **rendered the artifact's
                 * before/after instead**: on screen, "Pressed tofu is not
                 * optional", under a photograph of a sourdough loaf, over a
                 * voiceover about ancient Egypt.
                 *
                 * Every format video was doing this. It is the reason format
                 * variety produced no visible variety — eleven formats, and the
                 * frames were always the artifact's five beats.
                 *
                 * A plan still drives an artifact-driven composition, which is
                 * what it was built for and where its beats are the subject.
                 */
                ...(plan && !compositionFromFormat
                  ? {
                      beats: beatsForRender(
                        plan,
                        presentationFor(account.platform, subtype).mode,
                        /* §228. The director's language, not the treatment's
                           default — otherwise eight of the thirteen are
                           reachable from nothing. */
                        direction?.language,
                        opening
                          ? {
                              composition: opening.composition,
                              ...(opening.holdWords ? { holdWords: opening.holdWords } : {}),
                            }
                          : undefined,
                      ),
                      captionBackdrop: plan.captionBackdrop,
                    }
                  : {}),
              },
              treatments?.[0] ?? null,
            ],
          );

          await markOutputConsumed(ctx.pool, {
            agentId: 'format-writer',
            triggerRef: job.id,
            consumer: 'renders.input_props',
          }).catch(() => undefined);

          if (plan) {
            // Recorded on the item, not only in the render row: the plan is a
            // decision about the post, and `evidence` is the provenance chain
            // behind what the frames show.
            await ctx.pool.query(
              `update content_items
                  set generation_meta = generation_meta || $2::jsonb
                where id = $1`,
              [
                contentItemId,
                JSON.stringify({
                  creative: {
                    type: plan.creativeType,
                    beats: plan.beats.length,
                    evidence: plan.evidence,
                    rationale: plan.rationale,
                    /*
                     * §203. What else the artifact supported, and what recency
                     * cost each one. "Why this treatment" is only answerable
                     * against the alternatives that lost.
                     */
                    considered: selection?.considered.map((c) => ({
                      type: c.plan.creativeType,
                      support: c.support,
                      penalty: Number(c.penalty.toFixed(2)),
                      /* §204, §208. Kept apart so "why this treatment" can name
                       * performance and portfolio as separate reasons. */
                      learned: c.learned,
                      portfolio: c.portfolio,
                      score: Number(c.score.toFixed(2)),
                    })),
                  },
                }),
              ],
            );

            /**
             * §225. The brief as a row, and the item pointing at it.
             *
             * §218 built `concepts`, `creative_briefs` and `platform_variants`
             * and wired none of them: production held zero briefs, and
             * `content_items.brief_id` had no writer at all. So §221's audio
             * direction and §223's chapters — both of which read the brief —
             * were correct code joined to an empty table. Three systems, one
             * missing insert.
             *
             * The plan *is* the brief. It already carries the treatment, the
             * beats, the runtime and the register; writing it down is not a
             * derivation, it is a record of a decision that was made.
             */
            const brief = await upsertCreativeBriefRecord(ctx.pool, {
              conceptId: v2ConceptId,
              productId,
              accountId: account.id,
              platform: account.platform,
              treatment: plan.creativeType,
              presentationMode: presentationFor(
                account.platform,
                defaultSubtypeFor(account.platform, format),
              ).mode,
              targetSeconds: plan.targetSeconds,
              aspectRatio: renderAspect,
              beats: beatsForRender(
                plan,
                presentationFor(account.platform, defaultSubtypeFor(account.platform, format)).mode,
              ),
              visualDirection: {
                language: direction?.language ?? LANGUAGE_FOR_TREATMENT[plan.creativeType] ?? null,
                languageReason: direction?.reason ?? null,
                languageConsidered: direction?.considered.slice(0, 5) ?? null,
                typography: typography?.system.id ?? null,
                typographyReason: typography?.reason ?? null,
                opening: opening?.composition ?? null,
                openingReason: opening?.reason ?? null,
                longFormShape: longForm?.shape ?? null,
                longFormRationale: longForm?.rationale ?? null,
                longFormSections: longForm?.sections.map((x) => x.title) ?? null,
              },
              audioDirection: {
                captionBackdrop: plan.captionBackdrop,
                mode: wantsVoice ? 'narrated' : (requestedAudioMode ?? 'silent_captioned'),
                ...(wantsVoice
                  ? {
                      voiceEnergy: voice.energy,
                      voiceStability: voice.stability,
                      voiceSimilarityBoost: voice.similarityBoost,
                      voiceReason: voice.reason,
                      deliveryNotes: voice.deliveryNotes,
                    }
                  : {
                      voiceReason:
                        overrides.voice === 'off'
                          ? 'operator requested no narration'
                          : 'CreativePackage selected a non-narrated audio mode',
                    }),
              },
              captionDirection: {
                overflowHome: budgetFor(account.platform).overflowHome,
                shape: captionShape.shape,
                opening: opening?.composition ?? null,
              },
              evidence: plan.evidence,
              rationale: plan.rationale,
              format,
              subtype,
              hook: hookText,
              captionBrief: idea.angle,
              titleBrief: draft.title ?? null,
              productionRequirements: baselineRequirements,
              qualityBar,
            });
            await ctx.pool.query(
              `update content_items set concept_id=$2, brief_id=$3 where id=$1`,
              [contentItemId, v2ConceptId, brief.id],
            );

            // The provider recipe was staged before the detailed treatment was
            // known. Enrich the same recipe with the chosen creative decision
            // rather than writing a second parallel plan.
            await ctx.pool.query(
              `update production_recipes
                  set provider_versions = provider_versions || $2::jsonb,
                      updated_at = now()
                where id = $1`,
              [
                v2Recipe.id,
                JSON.stringify({
                  creativeType: plan.creativeType,
                  visualLanguage: direction?.language ?? null,
                  presentationMode: presentationFor(
                    account.platform,
                    defaultSubtypeFor(account.platform, format),
                  ).mode,
                }),
              ],
            );

            /**
             * §231. What this concept should become on every other surface.
             *
             * `platform_variants` has had columns for pacing, text density,
             * hook treatment, CTA and audio treatment since §218 and no writer
             * at all — the only per-platform difference a render actually had
             * was the caption budget. A TikTok, a Reel and a Short got the
             * same file with different words underneath.
             *
             * Written as a *plan*, not as queued work. The decision — reuse,
             * remix, make an original, or skip entirely — is a record an
             * operator can read and disagree with before anything is built,
             * and `skip` is the one that makes the others honest.
             */
            const connected = await ctx.pool.query<{ platform: string; unsupported: string[] }>(
              `select platform,
                      coalesce(array(select unnest(array['text','image','video','carousel'])
                                     except select unnest(supported_formats)), '{}') as unsupported
                 from social_accounts
                /* Every connected account, whatever its capability state. A
                   variant plan is a plan; whether the account can publish is
                   the approval boundary's question, not the director's. */
                where product_id = $1`,
              [productId],
            );
            const variants = planVariants({
              primaryPlatform: account.platform,
              platforms: connected.rows.map((r) => r.platform),
              treatment: plan.creativeType,
              voiceCarriesMeaning: needsVideo(format),
              needsFootage: plan.beats.some((b) => Boolean(b.media)),
              hasFootage: Boolean(footage),
              unsupported: Object.fromEntries(
                connected.rows.map((r) => [r.platform, r.unsupported ?? []]),
              ),
            });
            for (const variant of variants) {
              await upsertPlatformVariantRecord(ctx.pool, {
                conceptId: v2ConceptId,
                briefId: brief.id,
                contentItemId: variant.platform === account.platform ? contentItemId : null,
                platform: variant.platform,
                aspectRatio: variant.aspectRatio,
                targetSeconds: variant.targetSeconds,
                pacing: variant.pacing,
                textDensity: variant.textDensity,
                hookTreatment: variant.hookTreatment,
                cta: variant.cta,
                audioTreatment: variant.audioTreatment,
                decision: variant.decision,
                decisionReason: variant.decisionReason,
              });
            }
            ctx.log('platform variants planned', {
              contentItemId,
              plan: variants.map((v) => `${v.platform}:${v.decision}`),
            });

            /**
             * §224. A thumbnail, for the one format that lives or dies by one.
             *
             * Long-form only: a Short is discovered by autoplay and never shows
             * a custom thumbnail in the feed it appears in, so rendering one
             * would be work nobody ever sees.
             *
             * The text comes from what the concept already said and is refused
             * rather than truncated — a headline stopped mid-thought reads as a
             * bug. A refusal is logged and the item continues: a long-form
             * video with YouTube's auto-generated thumbnail is worse than one
             * with a good custom thumbnail and better than no video.
             */
            if (renderAspect === '16:9' && enabledTemplates.includes('youtube_thumbnail')) {
              const line = thumbnailTextFrom({ hook: draft.title, title: idea.title });
              if (line.text === null) {
                ctx.log('no thumbnail text', { contentItemId, reason: line.reason });
              } else {
                const thumb = await ctx.pool.query<{ id: string }>(
                  `insert into renders (content_item_id, template_id, renderer, input_props, quality)
                   values ($1, 'youtube_thumbnail', 'satori', $2, 'final') returning id`,
                  [
                    contentItemId,
                    {
                      overlayText: line.text,
                      fontSizePx: thumbnailFontSize(line.text),
                      alt_text: `Thumbnail: ${line.text}`,
                      /*
                       * §534. The picture the piece already has.
                       *
                       * The template has always accepted one and nothing ever
                       * passed it, so every thumbnail queued here was dark type
                       * on a cream card with half the frame empty — at 210px
                       * wide in a feed, against thumbnails built to be clicked.
                       * The hero image is generated for this piece anyway and
                       * the slide builder two hundred lines up already inlines
                       * it exactly this way.
                       */
                      ...(hero ? { imageAssetId: hero.assetId } : {}),
                    },
                  ],
                );
                await ctx.enqueue('render', { renderId: thumb.rows[0]!.id }, { priority: 50 });
                ctx.log('thumbnail queued', { contentItemId, text: line.text, from: line.source });
              }
            }
          }

          /**
           * §432. A brief for a piece that had no plan.
           *
           * `creative_briefs` is written inside `if (plan)`, and a plan comes
           * only from an artifact — six rows against forty-four content items.
           * Everything that reads the brief therefore took a default for the
           * formats that make most of the content:
           *
           *  · `tts` reads `target_seconds` and got 30 for every piece (§428
           *    patched that at the read; this fixes it at the source).
           *  · The typography recency reads `visual_direction ->> 'typography'`
           *    across recent briefs, and saw six.
           *  · The opening recency reads `visual_direction ->> 'opening'`, same.
           *  · `review_media`'s creative gate reads the brief's language,
           *    typography and opening, and reported them unmeasured.
           *
           * The decisions all exist by this point — the format, the beats, the
           * typography, the opening, the caption shape. Writing them down is a
           * record, not a derivation, which is the same argument §225 made for
           * the plan.
           */
          if (!plan && composition && compositionFromFormat) {
            const briefBeats =
              (composition.props as { beats?: Array<{ seconds?: number; opening?: string }> })
                .beats ?? [];
            const seconds = briefBeats.reduce((total, b) => total + (Number(b.seconds) || 0), 0);
            const formatBrief = await upsertCreativeBriefRecord(ctx.pool, {
              conceptId: v2ConceptId,
              productId,
              accountId: account.id,
              platform: account.platform,
              treatment: chosenFormat.format.id,
              presentationMode: presentationFor(account.platform, subtype).mode,
              targetSeconds: seconds > 0 ? Math.round(seconds) : null,
              aspectRatio: renderAspect,
              beats: briefBeats,
              visualDirection: {
                language: DEFAULT_LANGUAGE,
                typography: typography?.system.id ?? null,
                opening: briefBeats[0]?.opening ?? null,
              },
              audioDirection: {
                mode: wantsVoice ? 'narrated' : (requestedAudioMode ?? 'silent_captioned'),
              },
              captionDirection: { shape: captionShape.shape },
              evidence: (written?.draft.slots ?? [])
                .map((slot) => slot.citation)
                .filter((citation): citation is string => Boolean(citation)),
              rationale: `${chosenFormat.format.name} for ${account.platform}. ${chosenFormat.reason}`,
              format,
              subtype,
              hook: draft.body.split(/\n+/)[0]?.slice(0, 240) ?? null,
              captionBrief: idea.angle,
              titleBrief: draft.title ?? null,
              productionRequirements: baselineRequirements,
              qualityBar,
            });
            await ctx.pool.query(
              `update content_items set concept_id=$2, brief_id=$3 where id=$1`,
              [contentItemId, v2ConceptId, formatBrief.id],
            );
            ctx.log('brief recorded', {
              contentItemId,
              treatment: chosenFormat.format.id,
              targetSeconds: seconds > 0 ? Math.round(seconds) : null,
              typography: typography?.system.id ?? null,
              opening: briefBeats[0]?.opening ?? null,
            });
          }

          if (wantsVoice) {
            await ctx.enqueue(
              'tts',
              { contentItemId },
              { dedupeKey: `tts:${contentItemId}`, priority: 45 },
            );
          } else {
            const { rows: silentRenders } = await ctx.pool.query<{ id: string }>(
              `select id from renders
                where content_item_id = $1
                  and renderer = 'remotion'
                  and quality = 'final'
                  and status = 'queued'
                order by created_at desc`,
              [contentItemId],
            );
            for (const render of silentRenders) {
              await ctx.enqueue(
                'render',
                { renderId: render.id },
                { dedupeKey: `render:${render.id}`, priority: 50 },
              );
            }
            ctx.log('silent video released directly to render', {
              contentItemId,
              audioMode: requestedAudioMode ?? 'silent_captioned',
              renders: silentRenders.length,
            });
          }
        }

        /**
         * The hook stage — generate variants, score them, apply the best.
         *
         * `surfaceBestVariants` had no caller. Generation only ever *recorded*
         * a hook after the fact, by classifying whatever first line the
         * copywriter happened to write, so the half of the system that chooses
         * a better opening never ran. The module calls itself "the loop that
         * compounds"; it was recording its results and never acting on them.
         */
        const hookStage = await runHookStage(
          ctx,
          {
            contentItemId,
            productId,
            platform: account.platform,
            category: idea.category,
            format,
            body: draft.body,
            brandNames: [product.name],
          },
          llmFor(),
        );

        if (hookStage.applied) {
          /**
           * §143. Re-gate the rewritten post, and store the result that
           * describes it. The first live run made the exposure concrete: the
           * copy gate had already warned at 267 of 280 characters, so any hook
           * longer than the sentence it replaced took the post past X's
           * ceiling with `qc_results` still reading "passed".
           */
          const hooked = regateHookedBody({
            body: draft.body,
            hook: hookStage.applied.textHook,
            platform: account.platform,
            hashtags: draft.hashtags,
            bannedPhrases: product.content_rules?.banned_phrases,
            forbiddenClaims: product.content_rules?.forbidden_claims,
            claims: draft.claims,
            artifact: artifact?.raw,
          });

          /*
           * §387. The gate is a stage and the critic owns it. `qc` was the last
           * of the seven declared-and-never-opened stages: gates ran, results
           * were stored, and not one attributed event said so — so the floor's
           * quality desk could never light and a refusal at the gate was
           * invisible in the run.
           */
          const gate = openStage(ctx, 'qc');

          if (hooked) {
            await ctx.pool.query(
              'update content_items set body = $2, qc_results = $3 where id = $1',
              [contentItemId, hooked.body, JSON.stringify(hooked.qc)],
            );
            gate.log('re-gated after the hook was applied', {
              contentItemId,
              because: 'a hook longer than the sentence it replaced can pass the platform ceiling',
              gates: (hooked.qc.gates ?? []).map((g) => `${g.gate}: ${g.status}`),
            });
          } else {
            // Never queued with an unpublishable opening. The copywriter's
            // version is already in the row, and it passed.
            gate.log('hook rejected by QC, keeping the copywriter opening', {
              contentItemId,
              because: 'the rewritten opening did not pass the gates the original had passed',
              platform: account.platform,
            });
          }

          /**
           * §212. The hook reaches the frames, not just the caption.
           *
           * The hook stage produces genuinely good openings — "One teaspoon.
           * Nothing else moved.", "Halving a recipe isn't math" — and until now
           * they only ever rewrote `content_items.body`. The *video* opened on
           * whatever the planner had put in the hook beat, which is the
           * artifact headline: "5 things — Sally's Artisan Bread, gluten-free".
           *
           * So the best line the system wrote was in the caption, and the most
           * valuable frame in the piece — the one that is also the thumbnail —
           * showed a title. Two halves of one decision, disconnected.
           *
           * Patched here rather than by re-planning because the plan's
           * *structure* is right and only its opening words were a placeholder.
           * Safe at this point in the flow: the video render is enqueued later
           * by `tts`, so the row being edited has not been drawn yet.
           */
          await ctx.pool.query(
            `update renders
                set input_props = jsonb_set(
                      input_props,
                      '{beats,0,content,text}',
                      to_jsonb($2::text),
                      true
                    )
              where content_item_id = $1
                and status = 'queued'
                and input_props -> 'beats' -> 0 ->> 'role' = 'hook'`,
            [contentItemId, hookStage.applied.textHook],
          );
        }

        if (draft.hookPattern) {
          // `hook_type` is NOT NULL as of migration 0012 and this insert never
          // supplied it, so every hook a draft produced was lost to a
          // constraint violation — inside a try that treats the failure as a
          // failed draft. Classified here from the pattern itself, which is
          // what /hooks groups by.
          await ctx.pool.query(
            `insert into hooks
               (product_id, pattern, pattern_template, hook_type, layer, platform, category, source, uses)
             values ($1,$2,$3,$4,'text',$5,$6,'approved_post',1)
             on conflict do nothing`,
            [
              productId,
              draft.hookPattern,
              extractHookPattern(draft.hookPattern).template,
              classifyHookType(draft.hookPattern),
              account.platform,
              idea.category,
            ],
          );
        }

        ctx.log('drafted', { contentItemId, platform: account.platform, attempts: draft.attempts });

      } catch (err) {
        if (err instanceof DraftRejectedError) {
          /*
           * The gate did its job. The row it left behind is the problem: the
           * copy insert happens ~240 lines before the voiceover is written, so
           * a script this rejects leaves an approvable video with no audio and
           * no render. §258.
           */
          /**
           * §262. Say which gate refused, not merely that one did.
           *
           * `DraftRejectedError` has carried `lastQc` since it was written and
           * nothing has ever read it, so a rejection reached the operator as
           * "rejected by QC after 3 attempts" with no way to find out why. The
           * copywriter's own comment calls that "the failure recorded somewhere
           * nobody reads"; it was in fact recorded nowhere.
           *
           * Three consecutive attempts failing the same rule is the signal
           * worth having — it means the brief and the gate disagree, which no
           * number of retries will settle.
           */
          /**
           * §454. Which rule, not merely which gate.
           *
           * §262 made this say *"copy: failed (1 violation)"* instead of
           * "rejected by QC", which was the right direction and stopped one
           * step short. Three pieces have now been lost to "1 violation" with
           * no way to tell which one — and three consecutive attempts failing
           * the *same* rule is the signal worth having, because it means the
           * brief and the gate disagree and no further retry settles it.
           *
           * The copy gate carries its violations in `detail`; the summary is a
           * count. Naming them costs nothing and is the difference between
           * "captions sometimes fail" and a fixable fact.
           */
          const namedViolations = err.lastQc.gates
            .filter((g) => g.status === 'failed' && g.gate === 'copy')
            .flatMap((g) => {
              const detail = g.detail as { errors?: Array<{ rule: string; message: string }> } | null;
              return (detail?.errors ?? []).map((v) => `${v.rule} — ${v.message}`);
            });
          const refusedBy = err.lastQc.gates
            .filter((g) => g.status === 'failed')
            .map((g) => `${g.gate}: ${g.summary}`);
          const why = refusedBy.length
            ? `The voiceover was rejected by QC after ${err.attempts} attempts (${refusedBy.join('; ')}), so no video was built.`
            : `The voiceover was rejected by QC after ${err.attempts} attempts, so no video was built.`;

          await disownPartialItem(why);
          ctx.log('draft rejected by QC', {
            platform: account.platform,
            idea: idea.id,
            attempts: err.attempts,
            refusedBy: refusedBy.length ? refusedBy : ['no gate reported failed'],
            /* §454. The rules themselves, so a repeat failure is diagnosable. */
            ...(namedViolations.length > 0 ? { rules: namedViolations } : {}),
            disowned: insertedItemId ?? 'nothing inserted yet',
          });
          continue;
        }
        /**
         * §290. A format that could not be filled fails this piece, not the job.
         *
         * `FormatRejectedError` was reaching the generic rethrow, which fails
         * the whole `generate` job and retries it — so one unfillable quiz took
         * down the drafts for every other account in the run, and the retry
         * asked for the same impossible thing again.
         *
         * It is a fact about *this* piece: the shape asked for something the
         * writer could not produce with a source it could verify. The item is
         * disowned with the reason, the account loop continues, and the reason
         * survives on the row instead of only in a log line.
         */
        if (err instanceof FormatRejectedError) {
          await disownPartialItem(err.message);
          /*
           * §507. Tell the operator, because there may be no row to tell them.
           *
           * `disownPartialItem` marks the content item failed with the reason —
           * and the refusal usually happens *before* the item is inserted, so
           * there is nothing to mark. The first carousel ever sent from the
           * Floor ended exactly there: the citation rule refused three drafts,
           * correctly, and the operator saw no piece, no failure and no
           * explanation. A run that spends a research pass and three writing
           * attempts and then says nothing is indistinguishable from a broken
           * button.
           *
           * Deduped per idea and format so a retried subject does not stack.
           */
          const firstError = err.problems.find((p) => p.severity === 'error');
          await ctx.pool
            .query(
              `insert into notifications (kind, severity, title, body, dedupe_key)
               values ('generation_refused', 'warning', $1, $2, $3)
               on conflict (dedupe_key) do nothing`,
              [
                `${err.formatId} could not be filled for ${account.platform}`,
                `"${idea.title}" was refused after ${err.attempts} ` +
                  `${err.attempts === 1 ? 'attempt' : 'attempts'}. ` +
                  `${firstError?.message ?? 'No error was recorded, which is itself a gap.'} ` +
                  'Nothing was drafted, which is the format system refusing to publish something it ' +
                  'could not stand behind. A different subject, or one with a citable source, is the fix.',
                `format_refused:${idea.id}:${err.formatId}`,
              ],
            )
            .catch(() => undefined);
          ctx.log('format could not be filled, piece abandoned', {
            platform: account.platform,
            idea: idea.id,
            attempts: err.attempts,
            refusedBy: err.problems
              .filter((p) => p.severity === 'error')
              .map((p) => `${p.rule}${p.slot ? ` (${p.slot})` : ''}`),
            /*
             * §369. The reason, in a sentence. `refusedBy` names the rules,
             * which is what a developer needs; `because` says what actually
             * went wrong, which is what the account of the piece shows an
             * operator.
             */
            because:
              `The format was refused after ${err.attempts} ` +
              `${err.attempts === 1 ? 'attempt' : 'attempts'}. ` +
              (err.problems.find((p) => p.severity === 'error')?.message ??
                'No error was recorded, which is itself a gap.'),
          });
          continue;
        }

        if (err instanceof NoUsableFormatError) {
          /**
           * One account's capabilities are unknown. That is a fact about that
           * account, not a reason to abandon the other five.
           *
           * This used to rethrow, and the first live generation run showed what
           * that costs: an Instagram account with an empty `supported_formats`
           * failed the whole job before the loop reached `x`, which was the one
           * account that could have produced a publishable draft. With
           * `maxAttempts: 2` the job then dead-letters, so a single
           * unreconnected account stops daily generation for the product
           * entirely — and the error names Instagram, so nothing points at the
           * drafts that never happened elsewhere.
           *
           * The guard itself is unchanged: nothing is generated for an account
           * whose capabilities are unknown, because a format guess is how
           * TikTok ended up with image drafts it could not publish.
           */
          await disownPartialItem(`No usable format for this account: ${err.message}`);
          ctx.log('account cannot take any format Halyard produces, skipping it', {
            platform: account.platform,
            idea: idea.id,
            reason: err.message,
          });
          continue;
        }
        /*
         * Rethrown, so the job fails and retries — but the row is disowned
         * first. A retry inserts a fresh one, and without this the queue
         * accumulates a no-media item per attempt.
         */
        await disownPartialItem(`Generation threw before the piece was finished: ${(err as Error).message}`);
        throw err;
      }
    }

    await ctx.pool.query(`update ideas set status = 'used' where id = $1`, [idea.id]);
  }
}

/**
 * Turn recent signals into proposed ideas, with provenance.
 *
 * Returns how many were written, so the caller can tell "the model proposed
 * nothing usable" from "there was nothing to propose from" — those look
 * identical in an empty table and only one of them is worth investigating.
 *
 * Signals are marked `consumed_at` whether or not they produced a usable idea.
 * A signal that has been in front of the model once should not queue up behind
 * every future run; if it deserves another look, it will recur and
 * `collect_watch_terms` will raise it again, which is the whole point of
 * measuring recurrence over thirty days.
 */
export async function proposeFromSignals(
  ctx: HandlerContext,
  product: { id: string; name: string; brief_summary: string | null; brief_markdown: string | null },
  llm: LlmClient,
  options: { onlySignalIds?: string[] } = {},
): Promise<number> {
  /**
   * Claimed, not merely read.
   *
   * `generate` is not worker-scheduled — it runs from the web cron and from
   * `regenerateItem` — so two runs for one product can overlap. A plain
   * `select … where consumed_at is null` lets both read the same signals and
   * both send them to the model: the same evidence paid for twice, which is the
   * defect §87 closed for *retries* and left open for *concurrency*.
   *
   * The update is the select. Postgres evaluates the `where` and writes the row
   * atomically, so a second run in flight sees them already consumed and takes
   * none — the same claim-by-writing the job poller uses.
   *
   * Released again if the model call fails, below. Claiming without releasing
   * would drain every signal on the first run while there are no LLM credits,
   * and they would be gone when credits arrive.
   */
  /**
   * Candidates first, ranked second. §206.
   *
   * Deliberately reads more than it needs — staleness is decided by the curve,
   * and a fixed SQL limit would truncate before the curve got a look. Sixty is
   * generous against a table that holds a few dozen live signals per product.
   */
  const { rows: candidates } = await ctx.pool.query<{
    id: string;
    source: string;
    relevance: string | null;
    observed_at: string;
    expires_at: string | null;
    confidence: string | null;
    velocity: string | null;
    platform: string | null;
  }>(
    `select id, source, relevance, coalesce(observed_at, created_at) as observed_at,
            expires_at, confidence, velocity, platform
       from signals
      where product_id = $1 and consumed_at is null
        and ($2::uuid[] is null or id = any($2::uuid[]))
      order by coalesce(observed_at, created_at) desc
      limit 60`,
    [product.id, options.onlySignalIds?.length ? options.onlySignalIds : null],
  );

  const ranked = rankSignals(
    candidates.map((c) => ({
      id: c.id,
      source: c.source,
      relevance: c.relevance === null ? null : Number(c.relevance),
      observedAt: new Date(c.observed_at),
      expiresAt: c.expires_at ? new Date(c.expires_at) : null,
      confidence: c.confidence === null ? null : Number(c.confidence),
      velocity: c.velocity === null ? null : Number(c.velocity),
      platform: c.platform,
    })),
    new Date(),
    20,
  );

  const chosenSignalIds = ranked.map((r) => r.id);

  if (candidates.length > 0 && chosenSignalIds.length === 0) {
    /*
     * Every candidate had decayed. Worth saying out loud: it means discovery
     * has stopped supplying anything current, which reads identically to "no
     * signals" unless someone says so.
     */
    ctx.log('every unconsumed signal is stale', { productId: product.id, candidates: candidates.length });
    // Zero ideas proposed, and no model call — the same shape as "no signals".
    return 0;
  }

  const { rows: signals } = await ctx.pool.query<{
    id: string;
    source: string;
    summary: string;
  }>(
    /*
     * §206. Ranked by present worth, not by relevance alone.
     *
     * This ordered by `relevance desc, created_at desc`, and relevance being
     * the primary key of that sort meant a six-month-old trend at 0.9 beat
     * today's at 0.7 forever. The decay curve lives in
     * `discovery/freshness.ts` because a half-life per source is a judgement
     * about the world rather than a SQL expression, and it is the same function
     * the UI ranks with.
     *
     * So: read the candidates, rank them in code, consume the winners by id.
     * The `skip locked` claim is preserved — two workers still cannot take the
     * same signal — and the extra round trip buys one authoritative
     * implementation of staleness instead of two that drift.
     */
    `update signals set consumed_at = now()
      where product_id = $1
        and id = any($2::uuid[])
        and consumed_at is null
      returning id, source, summary`,
    [product.id, chosenSignalIds],
  );

  /**
   * No signal, no proposal — and no model call.
   *
   * `generate` runs daily per product, and the branch that reaches here is "no
   * proposed ideas", which is the *normal* state of an idle product. Proposing
   * from mix state alone would spend a strategy-model call on every empty run
   * forever, to reason about a content mix with no new observation behind it.
   * That is the cost shape §78 was written about.
   *
   * A signal is the evidence that something is worth writing about. Without
   * one, this returns having spent nothing, and the caller logs that it could
   * not propose — which is different from having proposed badly.
   */
  if (signals.length === 0) return 0;

  const { rows: recent } = await ctx.pool.query<{ title: string }>(
    `select title from ideas
      where product_id = $1 and created_at > now() - interval '60 days'
      order by created_at desc limit 60`,
    [product.id],
  );

  const { rows: voiceRows } = await ctx.pool.query<{
    description: string | null;
    mix_targets: Record<string, number>;
  }>(`select description, mix_targets from brand_voices where product_id = $1 limit 1`, [
    product.id,
  ]);

  const mix = await ctx.pool.query<{ category: string; share: string }>(
    'select * from content_mix_actual($1, $2, 21)',
    [product.id, 'brand'],
  );
  const mixActual = Object.fromEntries(mix.rows.map((r) => [r.category, Number(r.share)]));

  const release = async (): Promise<void> => {
    await ctx.pool.query(`update signals set consumed_at = null where id = any($1)`, [
      signals.map((s) => s.id),
    ]);
  };

  let result: Awaited<ReturnType<typeof proposeIdeas>>;
  try {
    result = await proposeIdeas(
    {
      productBrief: product.brief_summary ?? product.brief_markdown ?? product.name,
      voiceSummary: voiceRows[0]?.description ?? '',
      signals,
      recentTitles: recent.map((r) => r.title),
      /**
       * Empty until something has published and been scored. Stated rather than
       * faked: `performance_scores` is empty by design (nothing has published),
       * and inventing a "top performer" would put a fabricated claim into the
       * prompt that writes the next sixty days of content.
       */
      topPerformers: [],
      /**
       * The product's own targets, from `brand_voices.mix_targets` — the same
       * row `scoreIdeas` reads further down. A constant here would be a second
       * opinion about the content mix, and the prompt tells the model to weight
       * under-served pillars heavily, so a wrong one steers everything.
       */
      mixTargets: voiceRows[0]?.mix_targets ?? {},
      mixActual,
      seasonalWindow: [],
    },
      llm,
    );
  } catch (err) {
    /**
     * The call did not complete, so nothing was paid for and the evidence is
     * still worth using. Released rather than consumed — otherwise the first
     * run against a provider with no credits would silently drain every signal,
     * and they would be gone by the time credits arrived.
     */
    await release();
    throw err;
  }

  /**
   * Nothing to consume here — the signals were claimed at read time.
   *
   * Two failures are being defended against, and they want opposite things.
   * A **retry** must not resend the same evidence (§87), so consumption cannot
   * wait until after persistence. A **concurrent run** must not read the same
   * evidence, so it cannot wait until after the model call either. Claiming in
   * the select satisfies both, and the catch above releases the claim when the
   * call never completed — which is the only case where the evidence is still
   * worth having.
   *
   * If persistence fails from here the proposals are lost and the signals stay
   * consumed. That trade is deliberate: a question that genuinely matters
   * recurs and `collect_watch_terms` raises it again, which is what measuring
   * recurrence over thirty days is for. A spent credit does not come back.
   */
  for (const rejection of result.rejected) {
    ctx.log('idea proposal rejected', { title: rejection.title, reason: rejection.reason });
  }

  /*
   * §403. Embed the batch before storing it, so `noveltyScore` has an input.
   *
   * `scoreIdeas` weights novelty at 0.20 and reads `ideas.embedding`; nothing
   * had ever written that column, so every idea took the unmeasured branch and
   * "have we already done this topic" was never asked. One call for the whole
   * batch — the endpoint takes an array, and per-idea calls would be the same
   * tokens at several times the latency.
   *
   * A failure here stores the ideas without embeddings. That is the honest
   * unmeasured path `noveltyScore` already handles, and it is the reason this
   * needs no fallback that invents a vector: a made-up embedding would rank
   * ideas against noise while looking exactly like a measurement.
   */
  let embeddings: number[][] | null = null;
  if (result.proposals.length > 0) {
    try {
      embeddings = await new OpenAIEmbeddingClient().embed(result.proposals.map(ideaText));
    } catch (err) {
      ctx.log('ideas stored without embeddings, novelty will read unmeasured', {
        productId: product.id,
        reason: (err as Error).message,
      });
    }
  }

  let written = 0;
  for (const [index, proposal] of result.proposals.entries()) {
    const inserted = await ctx.pool.query<{ id: string }>(
      `insert into ideas
         (product_id, title, angle, category, rationale, source_signals, status, embedding)
       values ($1, $2, $3, $4, $5, $6, 'proposed', $7)
       on conflict do nothing
       returning id`,
      [
        product.id,
        proposal.title,
        proposal.angle,
        proposal.category,
        proposal.rationale || null,
        proposal.sourceSignalIds,
        embeddings?.[index] ? JSON.stringify(embeddings[index]) : null,
      ],
    );
    written += inserted.rows.length;
  }

  ctx.log('proposed ideas from signals', {
    productId: product.id,
    signals: signals.length,
    proposed: result.proposals.length,
    rejected: result.rejected.length,
    written,
    promptVersion: result.promptVersion,
  });

  return written;
}

/**
 * The origin published links are built from.
 *
 * `HALYARD_PUBLIC_URL` was read in exactly one place and defined in none — not
 * `.env.example`, not the deployment config, not the docs. So in production it
 * is unset, and the old `?? 'http://localhost:3200'` meant every generated item
 * carried a localhost link into a real post. Nothing downstream would have
 * caught it: no QC gate reads `link_url`.
 *
 * Failing the whole generation job is deliberate. The alternative — dropping
 * the link and publishing anyway — changes what goes out, and that is the
 * operator's call, not this handler's. A permanent failure names the variable,
 * stops before anything is drafted, and costs nothing.
 */
function publicBaseUrl(): string {
  const configured = publishableBaseUrl(process.env.HALYARD_PUBLIC_URL);
  if (configured) return configured;
  if (process.env.NODE_ENV === 'production') {
    throw new PermanentJobFailure(
      'HALYARD_PUBLIC_URL is not set to a publicly reachable URL. Published links are built ' +
        'from it, so generating now would attach a link no reader can open. Set it on the ' +
        'worker to the deployed web origin (for example https://halyard.example.com).',
      'HALYARD_PUBLIC_URL is unset or local, which no retry changes',
    );
  }
  return 'http://localhost:3200';
}

/**
 * The copywriter's DO NOT list: the brand voice's own rules, plus every rule
 * the operator accepted from a rejection cluster.
 *
 * `acceptCluster` writes those into `products.content_rules.operator_rules`
 * and, until this existed, nothing read them. Accepting a pattern moved a row's
 * status, wrote an audit entry, and changed no output — so the loop appeared to
 * close while the copywriter carried on making the same mistake.
 *
 * Merged rather than replaced, and de-duplicated because an operator can accept
 * a rule that a brand voice already states; the prompt is worse for saying the
 * same thing twice. Order is preserved with the voice first, which is the one
 * the operator wrote deliberately rather than accepted in passing.
 */
export function copywriterDontRules(
  voiceDontRules: string[],
  contentRules: { operator_rules?: string[] } | null | undefined,
): string[] {
  const merged = [...voiceDontRules, ...(contentRules?.operator_rules ?? [])];
  const seen = new Set<string>();
  return merged.filter((rule) => {
    const key = rule.trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
