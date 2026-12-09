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
import { requireProductionReview, type ProductionReview } from '@halyard/core/productionReview';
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
export interface BoundTake extends BoundFile {
  /** The accepted, settled generation that made the bytes, when a generation record exists (new proofs); historical proofs have none. */
  generation?: ShotGeneratedMedia;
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
  narration: Array<BoundFile & { take: string; at: number; seconds: number }>;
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
  reviewer: string;
  at: string;
  verdict: 'accept' | 'revise' | 'hold';
  scope: typeof SHOT_ACCEPTANCE_SCOPE;
  findings: string[];
  binding: HybridShotBinding;
}

/** The inputs a producer gathers; hashing and ordering happen here so both proofs bind the same way. */
export interface HybridShotInputs {
  proof: 'a1' | 'b1';
  /** The product this proof is for. Required: nothing here may default to a brand. */
  brand: BrandId;
  preproduction: { concept: string; storyboard: string; animatic: string };
  takes: Array<{ id: string; file: string }>;
  trims: Array<{ id: string; window: [number, number] }>;
  narration: Array<{ id: string; take: string; file: string; at: number; seconds: number }>;
  derived: Array<{ id: string; file: string }>;
  plan: unknown;
  rendererFile: string;
  markFile?: string;
  brandLine?: string;
  generations?: Record<string, GenerationRecord>;
}

export function hybridShotBinding(i: HybridShotInputs, recipefixMarkSha256: string = RECIPEFIX_ICON_SHA256): HybridShotBinding {
  if (!i.brand) throw new Error('A hybrid shot binding needs a product (brand); refusing to default to any.');
  const mark = i.markFile ? shaOfFile(i.markFile) : null;
  if (i.brand !== 'recipefix' && mark === recipefixMarkSha256) throw new Error(`The ${i.brand} binding carries the RecipeFix mark.`);
  const byId = <T extends { id: string }>(xs: T[]): T[] => [...xs].sort((a, b) => a.id.localeCompare(b.id));
  const takes = byId(i.takes).map((t): BoundTake => {
    const bytes = shaOfFile(t.file);
    const rec = i.generations?.[t.id];
    if (!rec) return { id: t.id, sha256: bytes };
    const generation = shotMediaFromGeneration(rec); // throws unless the record is an accepted, settled generation
    if (generation.sha256 !== bytes) throw new Error(`Take ${t.id} is not the accepted generation's bytes (${generation.generationKey}).`);
    return { id: t.id, sha256: bytes, generation };
  });
  return {
    schema: 1, proof: i.proof, preproduction: i.preproduction, takes,
    trims: byId(i.trims).map((t) => ({ id: t.id, window: [t.window[0], t.window[1]] })),
    narration: i.narration.map((n) => ({ id: n.id, take: n.take, sha256: shaOfFile(n.file), at: n.at, seconds: n.seconds })),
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

/**
 * Refuses unless `file` is an independent reviewer's `accept` of EXACTLY the current bytes. `preproduction` is the review the
 * gate just verified; the acceptance must sit after it and name the same concept and storyboard hashes.
 */
export function requireHybridShotAcceptance(file: string | undefined, current: HybridShotBinding, preproduction: ProductionReview, now = Date.now()): HybridShotAcceptance {
  if (!file) return fail('a full export needs --shot-acceptance <json>: an independent reviewer\'s decision on the exact selected takes, trims, narration, derived media and final shot plan. selection.json is the producer\'s own selection, not acceptance.');
  let a: HybridShotAcceptance;
  try { a = JSON.parse(readFileSync(file, 'utf8')) as HybridShotAcceptance; } catch { return fail(`${file} is not readable JSON`); }
  if (!a || a.schema !== 1 || a.kind !== 'hybrid_generated_shot_acceptance') return fail('this is not a generated-shot acceptance (a preproduction or final-media review cannot stand in for it)');
  if (a.scope !== SHOT_ACCEPTANCE_SCOPE) fail(`scope must be ${SHOT_ACCEPTANCE_SCOPE}`);
  if (a.proof !== current.proof || a.binding?.proof !== current.proof) fail(`it belongs to ${a.proof}, not ${current.proof}`);
  if (typeof a.reviewer !== 'string' || !a.reviewer.trim() || a.reviewer.trim().toLowerCase() === preproduction.producer.trim().toLowerCase()) fail('a shot cannot be accepted by its producer');
  const at = Date.parse(a.at);
  const after = Math.max(...preproduction.reviews.map((r) => Date.parse(r.at)));
  if (!Number.isFinite(at) || at > now + 30_000 || at < after) fail('the acceptance is dated before the preproduction review it sits after, or in the future');
  if (a.verdict !== 'accept') fail(`the shots remain ${a.verdict ?? 'unreviewed'}`);
  if (!Array.isArray(a.findings) || !a.findings.length || a.findings.some((f) => typeof f !== 'string' || !f.trim())) fail('it needs concrete findings');
  const b = a.binding;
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
  if (JSON.stringify((b.narration ?? []).map(({ id, take, sha256, at: n, seconds }) => ({ id, take, sha256, n, seconds }))) !== JSON.stringify(current.narration.map(({ id, take, sha256, at: n, seconds }) => ({ id, take, sha256, n, seconds })))) fail('the narration selection, its bytes or its timing changed after review');
  diffFiles('derived media', b.derived, current.derived);
  if (b.plan !== current.plan) fail('the final shot plan changed after review');
  if (b.renderer !== current.renderer) fail('the renderer source changed after review');
  if (JSON.stringify(b.product) !== JSON.stringify(current.product)) fail('the product identity (brand, mark or line) changed after review');
  return a;
}

/** What a receipt records for a render that had no shot acceptance, so a reader can never mistake it for one. */
export const LEGACY_SHOT_SELECTION = { status: 'legacy_producer_selection', note: 'Rendered from the producer\'s selection.json before generated-shot acceptance existed. Not independently accepted; candidate only, never a final.' } as const;
