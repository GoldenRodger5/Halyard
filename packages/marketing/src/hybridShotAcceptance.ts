/**
 * Independent acceptance of the GENERATED SHOTS of a hybrid proof, bound by full sha256.
 *
 * Why this exists. `hybridSubject()` binds only the concept, the script and the animatic the preproduction reviewer watched.
 * After that gate, `makeHybridNote` / `makeHybridOnion` load the selected paid clips, trims, tracks, plates and narration
 * takes straight from disk, and `selection.json` is the PRODUCER's selection ("Not acceptance"). So a take swapped, re-trimmed
 * or re-voiced after review reached the render under a review that never saw it. This is an integrity gap, not a claim anyone
 * cheated.
 *
 * This is one stage in a chain of four that stay distinct, and nothing here stands in for any other:
 *   1. preproduction review (concept / storyboard / sampled animatic frames)  - `productionReviewIntake`, unchanged
 *   2. generated-shot acceptance (THIS FILE): the exact takes, trims, derived media, narration, final shot plan, renderer and product
 *   3. final creative review of the exported bytes (`final_media`, five-dimension rubric >= 8.5)  - `@halyard/core/productionReview`
 *   4. human publication approval                                                                 - never produced by code
 * The producer can COMPUTE the binding (`hybridShotBinding`, so a reviewer can be shown exactly what to look at) but no code
 * path here writes an `accept` verdict: acceptance is a file somebody else authored, and a producer re-run cannot mint one.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { type ProductionReview } from '@halyard/core/productionReview';
import { LEGACY_HYBRID_OUTPUTS, requireIndependentReviewReceipt, type IndependentReviewReceipt, type LegacyHybridOutput } from '@halyard/core/production/reviewReceipt';
import { PRODUCTION_MODELS, type GenerationMode, type ModelCapability } from '@halyard/core/production/models';
import { shotMediaFromGeneration, type ShotGeneratedMedia } from './productionReviewIntake.js';
import type { GenerationRecord } from './generationJobs.js';
import type { BrandId } from './brandKit.js';

/** The RecipeFix product mark (recipe-fix/src/assets/recipefix-icon.svg), pinned by hash. It is RecipeFix's: no other brand's binding may carry it. */
export const RECIPEFIX_ICON_SHA256 = 'dd6e01b59ead1f547cf958fecebc07fc6a823a76d7f96cad85257dd9fc0422dc';

export const SHOT_ACCEPTANCE_SCOPE = 'generated_shots_and_final_plan' as const;
const HEX64 = /^[a-f0-9]{64}$/;
const sha = (b: Buffer | string): string => createHash('sha256').update(b).digest('hex');
export const shaOfFile = (file: string): string => sha(readFileSync(file));
export const shaOfJson = (value: unknown): string => sha(JSON.stringify(value));

/** A file that feeds the film, hashed at full length. `id` is the role (a shot, a narration line, a plate), never a path. */
export interface BoundFile { id: string; sha256: string }
/**
 * What a generation record must prove before its output may feed a shot: the exact model entry, id and version that ran, the
 * capability and mode it ran in, the product it was made for, that it was a production (not calibration or draft) job, the bytes
 * it produced, and that it was accepted and SETTLED. All of it is bound, so a reviewer's acceptance names this generation and no other.
 */
export interface BoundGeneration extends ShotGeneratedMedia {
  modelEntryId: string; modelVersion: string; capability: ModelCapability; mode: GenerationMode; brand: string; purpose: 'production';
  promptSha256: string; settledUsd: number;
}
export interface BoundTake extends BoundFile {
  /** The accepted, settled generation that made the bytes. Absent only for a historical exception (see HISTORICAL_UNRECORDED_BYTES). */
  generation?: BoundGeneration;
}
export interface HybridShotBinding {
  schema: 1;
  proof: 'a1' | 'b1';
  /** The preproduction chain this acceptance sits after: must equal the independent preproduction review's own artifacts. */
  preproduction: { concept: string; storyboard: string; animatic: string };
  /** Selected generated takes (A1: the paid clips) or recorded takes (B1: nothing generated as video; the narration lives in `narration`). */
  takes: BoundTake[];
  /** Where each take is cut: a source window in seconds. A different window is a different shot. */
  trims: Array<{ id: string; window: [number, number] }>;
  /** Narration: the take chosen for each line, where it sits on the film clock and how long it runs. */
  narration: Array<BoundFile & { take: string; at: number; seconds: number; generation?: BoundGeneration }>;
  /** Everything else the render reads from disk: boards, plates, overlays, tracks, the bridge clip, the product mark. */
  derived: BoundFile[];
  /** sha256 of the canonical final shot plan (every layer, the end card and the length). */
  plan: string;
  /** sha256 of the renderer source: the same plan rendered by other code is a different film. */
  renderer: string;
  product: { brand: BrandId; markSha256: string | null; line: string | null };
}

export interface HybridShotAcceptance {
  schema: 1;
  kind: 'hybrid_generated_shot_acceptance';
  proof: 'a1' | 'b1';
  scope: typeof SHOT_ACCEPTANCE_SCOPE;
  /** Structured, independent, scoped: reviewer kind, actor/run provenance, decision enum, time, full hashes. Never produced by code here. */
  receipt: IndependentReviewReceipt;
  binding: HybridShotBinding;
}

/**
 * Generated bytes that existed BEFORE generation records did (the A1 paid clips, the B1 keyframes and the six B1 narration takes),
 * pinned by full sha256. They are the only bytes that may be bound without an accepted, settled generation record; any other take
 * or narration take without one is refused. This is an exact exception for finished history, not a pattern: it never grows by itself.
 */
export const HISTORICAL_UNRECORDED_BYTES: ReadonlySet<string> = new Set([
  '17e0c9bea989a28b8a2ae91362ef6c7d3894086b0f9f1754e6caf01f0852a58a', '3c8a0e19607d33f84037457c9f8e112558db8a77fa3d96cc407a03d4b09ccef4', 'd84b57a8395376b61eaf55cb802aadd2d1933f29f27e59087f025dc8afbfbd09',
  '3cae55e4272b04decac401abc592094693aa4a46a3d11e10c11f5bcd2ea5ae46', 'a1302dee1d19ef84a65cabc794e25a3ff878b2426b75f1cb13cb7d8ffddf2e37',
  'e36f805d0760e5c6e87610577141cc86571fb8b5388b88bb8c8edacc59bdb354', 'a8dc9153a9a24d0d0fb8d673aea0eb0299b8641dac0be794d628118d9318901b', '543dd84150f2915fc8f4402a83c6676e08b85268ed8740d8cf6950c00d693fc7',
  'a1becf186289175d16a9b762d2b1be5cceccbf71faa5db83c6bace9c2b2efbdf', 'f8d114542aa44023147863cb021fe927c60c2ba0e8a820272b289d9202526c8a', '003c93cbf418c5afaa3c544e8e492f2a407b8f30ce059a22728866b4dda3436d',
]);
/** What may be bound without a generation record, and which legacy renders may be reproduced. Production code never passes anything but the defaults. */
export interface HybridTrust { historicalBytes: ReadonlySet<string>; legacy: readonly LegacyHybridOutput[] }
export const DEFAULT_HYBRID_TRUST: HybridTrust = { historicalBytes: HISTORICAL_UNRECORDED_BYTES, legacy: LEGACY_HYBRID_OUTPUTS };

/** The inputs a producer gathers; hashing and ordering happen here so both proofs bind the same way. */
export interface HybridShotInputs {
  proof: 'a1' | 'b1';
  /** The product this proof is for. Required: nothing here may default to a brand. */
  brand: BrandId;
  preproduction: { concept: string; storyboard: string; animatic: string };
  takes: Array<{ id: string; file: string; capability: ModelCapability }>;
  trims: Array<{ id: string; window: [number, number] }>;
  narration: Array<{ id: string; take: string; file: string; at: number; seconds: number }>;
  derived: Array<{ id: string; file: string }>;
  plan: unknown;
  rendererFile: string;
  markFile?: string;
  brandLine?: string;
  generations?: Record<string, GenerationRecord>;
}

/** The accepted, settled generation behind `bytes`, checked against the model table and the product. Throws; never returns a partial answer. */
export function boundGeneration(rec: GenerationRecord, bytes: string, brand: BrandId, capability: ModelCapability, what: string): BoundGeneration {
  const media = shotMediaFromGeneration(rec); // throws unless accepted and settled, with media and provenance
  if (media.sha256 !== bytes) throw new Error(`${what} is not the accepted generation's bytes (${media.generationKey}).`);
  const r = rec.request, prov = rec.provenance!;
  if (r.brand !== brand) throw new Error(`${what}: the generation was made for ${r.brand}, not ${brand}.`);
  if (r.purpose !== 'production') throw new Error(`${what}: a ${r.purpose} generation cannot feed a production shot.`);
  const entry = PRODUCTION_MODELS.find((m) => m.id === r.modelEntryId);
  if (!entry) throw new Error(`${what}: model entry "${r.modelEntryId}" is not in the production model table.`);
  if (entry.capability !== capability) throw new Error(`${what}: ${entry.id} is ${entry.capability}, but this shot needs ${capability}.`);
  if (!entry.modes.includes(r.mode)) throw new Error(`${what}: ${entry.id} does not offer mode ${r.mode}.`);
  if (entry.modelId !== r.modelId || entry.version !== r.modelVersion || prov.modelId !== r.modelId || prov.modelVersion !== r.modelVersion) throw new Error(`${what}: the record's model and version are not ${entry.modelId} ${entry.version}.`);
  if (!rec.settlement) throw new Error(`${what}: the generation is not settled.`);
  return { ...media, modelEntryId: entry.id, modelVersion: r.modelVersion, capability, mode: r.mode, brand, purpose: 'production', promptSha256: prov.promptSha256, settledUsd: rec.settlement.actualUsd };
}

export function hybridShotBinding(i: HybridShotInputs, recipefixMarkSha256: string = RECIPEFIX_ICON_SHA256, trust: HybridTrust = DEFAULT_HYBRID_TRUST): HybridShotBinding {
  if (!i.brand) throw new Error('A hybrid shot binding needs a product (brand); refusing to default to any.');
  const mark = i.markFile ? shaOfFile(i.markFile) : null;
  if (i.brand !== 'recipefix' && mark === recipefixMarkSha256) throw new Error(`The ${i.brand} binding carries the RecipeFix mark.`);
  const byId = <T extends { id: string }>(xs: T[]): T[] => [...xs].sort((a, b) => a.id.localeCompare(b.id));
  /** A generated file is bound to its accepted, settled generation, or it is one of the pinned historical exceptions. Nothing else. */
  const generated = (id: string, bytes: string, capability: ModelCapability): BoundGeneration | undefined => {
    const rec = i.generations?.[id];
    if (rec) return boundGeneration(rec, bytes, i.brand, capability, `Take ${id}`);
    if (!trust.historicalBytes.has(bytes)) throw new Error(`Take ${id} has no accepted, settled generation record, and its bytes (${bytes.slice(0, 12)}) are not one of the pinned historical exceptions; a new paid take must be recorded and accepted before it is bound.`);
    return undefined;
  };
  const takes = byId(i.takes).map((t): BoundTake => {
    const bytes = shaOfFile(t.file), generation = generated(t.id, bytes, t.capability);
    return generation ? { id: t.id, sha256: bytes, generation } : { id: t.id, sha256: bytes };
  });
  return {
    schema: 1, proof: i.proof, preproduction: i.preproduction, takes,
    trims: byId(i.trims).map((t) => ({ id: t.id, window: [t.window[0], t.window[1]] })),
    narration: i.narration.map((n) => { const bytes = shaOfFile(n.file), generation = generated(n.id, bytes, 'speech'); return { id: n.id, take: n.take, sha256: bytes, at: n.at, seconds: n.seconds, ...(generation ? { generation } : {}) }; }),
    derived: byId(i.derived).map((d) => ({ id: d.id, sha256: shaOfFile(d.file) })),
    plan: shaOfJson(i.plan), renderer: shaOfFile(i.rendererFile),
    product: { brand: i.brand, markSha256: mark, line: i.brandLine ?? null },
  };
}

const fail = (why: string): never => { throw new Error(`Independent shot acceptance required: ${why}`); };

/** The first difference between two ordered lists of bound files, named, so a refusal says WHICH take or plate moved. */
function diffFiles(what: string, accepted: ReadonlyArray<{ id: string; sha256: string }>, current: ReadonlyArray<{ id: string; sha256: string }>): void {
  const ids = (xs: ReadonlyArray<{ id: string }>): string => xs.map((x) => x.id).join(',');
  if (ids(accepted) !== ids(current)) fail(`the ${what} set changed after review (accepted: ${ids(accepted)}; now: ${ids(current)})`);
  for (const [k, c] of current.entries()) if (accepted[k]!.sha256 !== c.sha256) fail(`${what} "${c.id}" bytes changed after review`);
}

/** What the reviewer's receipt must say it examined: every bound file, by role and full hash, and the generation behind each generated one. */
export function examinedFiles(b: HybridShotBinding): Array<{ id: string; sha256: string }> {
  return [
    { id: 'concept', sha256: b.preproduction.concept }, { id: 'storyboard', sha256: b.preproduction.storyboard }, { id: 'animatic', sha256: b.preproduction.animatic },
    ...b.takes.map((t) => ({ id: `take:${t.id}`, sha256: t.sha256 })), ...b.narration.map((n) => ({ id: `narration:${n.id}`, sha256: n.sha256 })),
    ...b.derived.map((d) => ({ id: `derived:${d.id}`, sha256: d.sha256 })),
    { id: 'plan', sha256: b.plan }, { id: 'renderer', sha256: b.renderer },
  ];
}
/** The exact subject a receipt is about: the whole canonical binding, so the product, trims, plan and generations are all in it. */
export const bindingSubject = (b: HybridShotBinding) => ({ kind: 'hybrid_shot_binding', sha256: shaOfJson(b) });

/**
 * Refuses unless `file` is an independent reviewer's structured `accept` of EXACTLY the current bytes. `preproduction` is the review
 * the gate just verified; the acceptance must sit after it and name the same concept and storyboard hashes. The reviewer is a
 * structured receipt (kind, actor/run provenance, decision enum, time, scope, full hashes), never a string anyone can type.
 */
export function requireHybridShotAcceptance(file: string | undefined, current: HybridShotBinding, preproduction: ProductionReview, now = Date.now()): HybridShotAcceptance {
  if (!file) return fail('a full export needs --shot-acceptance <json>: an independent reviewer\'s decision on the exact selected takes, trims, narration, derived media and final shot plan. selection.json is the producer\'s own selection, not acceptance.');
  let a: HybridShotAcceptance;
  try { a = JSON.parse(readFileSync(file, 'utf8')) as HybridShotAcceptance; } catch { return fail(`${file} is not readable JSON`); }
  if (!a || a.schema !== 1 || a.kind !== 'hybrid_generated_shot_acceptance') return fail('this is not a generated-shot acceptance (a preproduction or final-media review cannot stand in for it)');
  if (a.scope !== SHOT_ACCEPTANCE_SCOPE) fail(`scope must be ${SHOT_ACCEPTANCE_SCOPE}`);
  if (a.proof !== current.proof || a.binding?.proof !== current.proof) fail(`it belongs to ${a.proof}, not ${current.proof}`);
  const b = a.binding;
  if (!b || typeof b !== 'object') return fail('it carries no binding');
  // full-length hashes only: an 8-character prefix is a label, not a binding
  const hashes = [b.preproduction?.concept, b.preproduction?.storyboard, b.preproduction?.animatic, b.plan, b.renderer, ...(b.takes ?? []).map((t) => t.sha256), ...(b.narration ?? []).map((n) => n.sha256), ...(b.derived ?? []).map((d) => d.sha256)];
  if (hashes.some((h) => typeof h !== 'string' || !HEX64.test(h))) fail('every bound hash must be a full 64-character sha256');
  if (b.preproduction.concept !== preproduction.artifacts.concept || b.preproduction.storyboard !== preproduction.artifacts.storyboard) fail('it was not written against the preproduction review that passed the gate');
  if (b.preproduction.concept !== current.preproduction.concept || b.preproduction.storyboard !== current.preproduction.storyboard) fail('the script, direction or source files changed after review');
  if (b.preproduction.animatic !== current.preproduction.animatic) fail('the animatic changed after review');
  diffFiles('selected take', b.takes, current.takes);
  for (const [k, t] of current.takes.entries()) {
    const was = b.takes[k]!.generation, now2 = t.generation;
    if (JSON.stringify(was ?? null) !== JSON.stringify(now2 ?? null)) fail(`take "${t.id}" is not the generation that was accepted`);
  }
  if (JSON.stringify(b.trims) !== JSON.stringify(current.trims)) fail('a trim changed after review');
  if (JSON.stringify(b.narration ?? []) !== JSON.stringify(current.narration)) fail('the narration selection, its bytes, its generation or its timing changed after review');
  diffFiles('derived media', b.derived, current.derived);
  if (b.plan !== current.plan) fail('the final shot plan changed after review');
  if (b.renderer !== current.renderer) fail('the renderer source changed after review');
  if (JSON.stringify(b.product) !== JSON.stringify(current.product)) fail('the product identity (brand, mark or line) changed after review');
  // last, so a changed byte is named as a changed byte before the receipt is judged: independent of the producer, structured, scoped to THIS binding, examined every bound file
  const after = Math.max(...preproduction.reviews.map((r) => Date.parse(r.at)));
  requireIndependentReviewReceipt(a.receipt, { scope: SHOT_ACCEPTANCE_SCOPE, subject: bindingSubject(current), producerId: preproduction.producer, examined: examinedFiles(current), notBefore: after, now });
  return a;
}

/** What a receipt records for a render that had no shot acceptance, so a reader can never mistake it for one. */
export const LEGACY_SHOT_SELECTION = { status: 'legacy_producer_selection', note: 'Rendered from the producer\'s selection.json before generated-shot acceptance existed. Not independently accepted; candidate only, never a final.' } as const;

/** sha256 of what a legacy render is cut from: takes, trims, narration, derived media and product. Not the plan or renderer: those moved after the historical renders. */
export const legacyInputsSha256 = (b: HybridShotBinding): string => shaOfJson({ takes: b.takes, trims: b.trims, narration: b.narration, derived: b.derived, product: b.product });

/**
 * The legacy path is no longer "any suffix". It renders only a KNOWN historical candidate (an exact row of the immutable table) and
 * only from the inputs that produced it (pinned by hash). A superseded candidate (inputs gone) is archive-only. Anything else, a
 * new suffix, a changed take, or a row with no pinned inputs, must go through independent shot acceptance.
 */
export function requireLegacyHistoricalCandidate(proof: 'a1' | 'b1', candidate: string, binding: HybridShotBinding, table: readonly LegacyHybridOutput[] = LEGACY_HYBRID_OUTPUTS): LegacyHybridOutput {
  const row = table.find((e) => e.proof === proof && e.candidate === candidate);
  if (!row) throw new Error(`Legacy shot selection is closed to new work: "${proof}-${candidate}" is not a known historical candidate. Render new work through --shot-acceptance.`);
  if (!row.inputsSha256) throw new Error(`Legacy candidate ${proof}-${candidate} is archive-only: the inputs that produced it were superseded, so it cannot be reproduced. Its archived bytes (${row.outputSha256.slice(0, 12)}) stay untouched.`);
  if (legacyInputsSha256(binding) !== row.inputsSha256) throw new Error(`Legacy candidate ${proof}-${candidate} can only be reproduced from the exact inputs that produced it (takes, trims, narration, derived media, product); they changed.`);
  return row;
}
