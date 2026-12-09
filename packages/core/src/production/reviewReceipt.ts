/**
 * Structured evidence for the hybrid approval chain. Three things live here, and none of them is an owner publication grant:
 *
 *  1. `IndependentReviewReceipt`: what a reviewer other than the producer must hand over before a NEW production asset is
 *     accepted (full hashes, reviewer kind, actor/run provenance, decision enum, time, scope). It is a record somebody else
 *     authored. Nothing here can sign it, mint it, or promote a producer's note into one, and it never invents a person.
 *  2. `ModelAcceptance`: the owner's decision that ONE model, version and mode, on ONE calibration asset, may run unattended.
 *     This is the only place a model becomes production-eligible, and it is verified with an HMAC under its own domain, so a
 *     string in a receipt (the old `humanReview` prefix) cannot do it.
 *  3. The historical legacy table: candidates cut from the producer's own `selection.json` before shot acceptance existed.
 *     They stay as archived bytes and are refused. Only A1 v2 and B1 v5 (inputs still pinned) may qualify, and only with an independent
 *     receipt over those inputs and the exact final file; A1 v1 and B1 v1-v4 never.
 *
 * The owner HMAC publication approval (publicationApproval.ts) is a separate, later decision and is not touched here.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { approvalSignatureMatches, signApprovalDomain } from '../publicationApproval.js';

const HEX64 = /^[a-f0-9]{64}$/;
export const isFullSha256 = (v: unknown): v is string => typeof v === 'string' && HEX64.test(v);

// ─── 1. independent review receipt ──────────────────────────────────────────

export const REVIEW_DECISIONS = ['accept', 'revise', 'hold', 'reject'] as const;
export type ReviewDecision = (typeof REVIEW_DECISIONS)[number];
/** What kind of reviewer wrote it. Declared by the receipt and checked against the producer; never inferred, never defaulted. */
export const REVIEWER_KINDS = ['independent_agent', 'independent_human'] as const;
export type ReviewerKind = (typeof REVIEWER_KINDS)[number];

export interface IndependentReviewReceipt {
  schema: 1;
  kind: 'independent_review_receipt';
  /** What was reviewed: exactly this scope, never a neighbouring stage's. */
  scope: string;
  /** The exact subject: a full sha256 of the canonical binding the reviewer was shown. */
  subject: { kind: string; sha256: string };
  decision: ReviewDecision;
  at: string;
  reviewer: { kind: ReviewerKind; id: string };
  /** Who/what actually ran the review: the actor and its run (session) id. Not a signature; a pointer a person can follow. */
  provenance: { actor: string; runId: string };
  /** Every bound file the reviewer says it examined, by role and FULL hash. Must cover what is being accepted. */
  examined: Array<{ id: string; sha256: string }>;
  findings: string[];
}

export interface ReviewReceiptExpectation {
  scope: string;
  subject: { kind: string; sha256: string };
  /** The producer of the work; the reviewer must be somebody else. */
  producerId: string;
  /** Everything the receipt must say it examined (id and full hash). */
  examined: ReadonlyArray<{ id: string; sha256: string }>;
  /** The receipt may not predate the stage it sits after, nor lie in the future. */
  notBefore?: number;
  now?: number;
}

export function independentReviewReceiptProblems(input: unknown, expect: ReviewReceiptExpectation): string[] {
  const p: string[] = [];
  if (!input || typeof input !== 'object') return ['the independent review receipt is missing'];
  const r = input as Partial<IndependentReviewReceipt>;
  if (r.schema !== 1 || r.kind !== 'independent_review_receipt') return ['it is not an independent review receipt (a preproduction, final-media or free-text review cannot stand in for it)'];
  if (r.scope !== expect.scope) p.push(`scope must be ${expect.scope}`);
  if (r.subject?.kind !== expect.subject.kind || !isFullSha256(r.subject?.sha256)) p.push('the subject must name its kind and a full 64-character sha256');
  else if (r.subject.sha256 !== expect.subject.sha256) p.push('the subject hash is not the exact binding under review (the bytes, plan or product changed)');
  if (!REVIEW_DECISIONS.includes(r.decision as ReviewDecision)) p.push(`decision must be one of ${REVIEW_DECISIONS.join(', ')}`);
  else if (r.decision !== 'accept') p.push(`the decision is ${r.decision}, not accept`);
  const at = Date.parse(String(r.at));
  const now = expect.now ?? Date.now();
  if (!Number.isFinite(at) || at > now + 30_000 || (expect.notBefore !== undefined && at < expect.notBefore)) p.push('the receipt time is missing, in the future, or before the stage it sits after');
  if (!REVIEWER_KINDS.includes(r.reviewer?.kind as ReviewerKind)) p.push(`reviewer kind must be one of ${REVIEWER_KINDS.join(', ')}`);
  const id = typeof r.reviewer?.id === 'string' ? r.reviewer.id.trim() : '';
  if (!id) p.push('reviewer id is missing');
  else if (id.toLowerCase() === expect.producerId.trim().toLowerCase()) p.push('a shot cannot be accepted by its producer');
  const actor = typeof r.provenance?.actor === 'string' ? r.provenance.actor.trim() : '';
  if (!actor || !r.provenance?.runId?.trim?.()) p.push('actor and run provenance are required (who ran the review, in which run)');
  else if (actor.toLowerCase() !== id.toLowerCase()) p.push('the provenance actor must be the reviewer named on the receipt');
  const examined = Array.isArray(r.examined) ? r.examined : [];
  if (examined.some((e) => !e || typeof e.id !== 'string' || !isFullSha256(e.sha256))) p.push('every examined file needs a role and a full 64-character sha256');
  else {
    const seen = new Map(examined.map((e) => [e.id, e.sha256]));
    for (const want of expect.examined) {
      if (!seen.has(want.id)) p.push(`it does not say it examined "${want.id}"`);
      else if (seen.get(want.id) !== want.sha256) p.push(`it examined different bytes for "${want.id}"`);
    }
  }
  if (!Array.isArray(r.findings) || !r.findings.length || r.findings.some((f) => typeof f !== 'string' || !f.trim())) p.push('it needs concrete findings');
  return p;
}

export function requireIndependentReviewReceipt(input: unknown, expect: ReviewReceiptExpectation): IndependentReviewReceipt {
  const problems = independentReviewReceiptProblems(input, expect);
  if (problems.length) throw new Error(`Independent shot acceptance required: ${problems.join('; ')}`);
  return input as IndependentReviewReceipt;
}

// ─── 2. model acceptance (unattended production) ─────────────────────────────

export const MODEL_ACCEPTANCE_DOMAIN = 'model-calibration-acceptance-v1';
export const MODEL_ACCEPTANCE_SCOPE = 'unattended_production' as const;
export interface ModelAcceptance {
  schema: 1;
  kind: 'model_calibration_acceptance';
  modelEntryId: string;
  modelId: string;
  version: string;
  capability: string;
  mode: string;
  /** The calibration output the owner looked at or listened to, by full hash. */
  asset: { sha256: string };
  decision: 'accepted' | 'rejected';
  scope: typeof MODEL_ACCEPTANCE_SCOPE;
  reviewer: { kind: 'owner'; id: string };
  at: string;
  signature: string;
}
export interface ModelAcceptanceExpectation { modelEntryId: string; modelId: string; version: string; capability: string; mode: string }

/** Called only by the owner's own tooling, with the owner's key. No code path in this repo calls it to accept a model. */
export function signModelAcceptance(value: Omit<ModelAcceptance, 'signature'>, key: string | undefined): ModelAcceptance {
  return { ...value, signature: signApprovalDomain(MODEL_ACCEPTANCE_DOMAIN, value, key) };
}

/** Why a calibration receipt does NOT make this model, in this mode, production-eligible. An empty list is the only yes. */
export function modelAcceptanceProblems(receiptFile: string, expect: ModelAcceptanceExpectation, key: string | undefined): string[] {
  let receipt: { modelAcceptance?: unknown; modelEntryId?: unknown; model?: unknown; version?: unknown; request?: { mode?: unknown }; output?: { file?: unknown; sha256?: unknown } };
  try { receipt = JSON.parse(readFileSync(receiptFile, 'utf8')); } catch { return ['the calibration receipt is missing or unreadable']; }
  const a = receipt.modelAcceptance as Partial<ModelAcceptance> | undefined;
  if (!a || typeof a !== 'object') return ['the receipt has no structured owner acceptance (a "humanReview" note is a comment, not a decision)'];
  const p: string[] = [];
  if (a.schema !== 1 || a.kind !== 'model_calibration_acceptance') p.push('it is not a model calibration acceptance');
  if (a.decision !== 'accepted') p.push(`the owner's decision is ${String(a.decision)}, not accepted`);
  if (a.scope !== MODEL_ACCEPTANCE_SCOPE) p.push(`scope must be ${MODEL_ACCEPTANCE_SCOPE}`);
  if (a.reviewer?.kind !== 'owner' || typeof a.reviewer.id !== 'string' || !a.reviewer.id.trim()) p.push('the reviewer must be the owner, by id');
  if (!Number.isFinite(Date.parse(String(a.at)))) p.push('the decision has no valid time');
  for (const k of ['modelEntryId', 'modelId', 'version', 'capability', 'mode'] as const) if (a[k] !== expect[k]) p.push(`it accepts ${k} "${String(a[k])}", not "${expect[k]}"`);
  // the receipt itself must be about this exact model entry, version and mode, and the accepted asset must be that receipt's own output
  if (receipt.modelEntryId !== expect.modelEntryId || receipt.model !== expect.modelId || receipt.version !== expect.version || receipt.request?.mode !== expect.mode) p.push('the calibration receipt is for a different model, version or mode');
  if (!isFullSha256(a.asset?.sha256) || a.asset.sha256 !== receipt.output?.sha256) p.push('the accepted asset is not the receipt\'s own output (full sha256)');
  else {
    try { if (createHash('sha256').update(readFileSync(String(receipt.output?.file))).digest('hex') !== a.asset.sha256) p.push('the calibration output on disk is not the accepted bytes'); }
    catch { p.push('the accepted calibration output is not on disk'); }
  }
  try {
    const { signature, ...value } = a as ModelAcceptance;
    if (!approvalSignatureMatches(signature, signApprovalDomain(MODEL_ACCEPTANCE_DOMAIN, value, key))) p.push('the owner signature does not verify');
  } catch (error) { p.push(`the owner signature cannot be checked (${(error as Error).message})`); }
  return p;
}

// ─── 3. historical legacy candidates ─────────────────────────────────────────

export interface LegacyHybridOutput {
  proof: 'a1' | 'b1';
  /** The `--candidate` suffix the artefact was rendered under; null: the pre-candidate `-final` name. */
  candidate: string | null;
  /** The archived bytes, full sha256. They are never overwritten and never accepted. */
  outputSha256: string;
  /**
   * sha256 of the generated takes, trims, narration, derived media and product that produced it (`legacyInputsSha256`), pinned only
   * where those inputs are still on disk unchanged (verified against file times); null: superseded, archive only, not re-renderable.
   */
  inputsSha256: string | null;
}
/** Immutable. Adding a row is the only way a new legacy re-render could ever be allowed, and it is a reviewed code change. */
export const LEGACY_HYBRID_OUTPUTS: readonly LegacyHybridOutput[] = Object.freeze([
  { proof: 'a1', candidate: null, outputSha256: 'd9068c5a7d292dddb492861a6341d83c37b07a423fd2d4a770bbd54a3c3ab02a', inputsSha256: null },
  { proof: 'a1', candidate: 'v2-candidate', outputSha256: '245339482f80fe8820a2023e5fd618d5d9d411c3437f1ba8bb9a7830fafbf432', inputsSha256: '1f683bc9e2d3a8d4d09b52b369c04090553020382ec1caaeaedb156da7b90df4' },
  { proof: 'b1', candidate: null, outputSha256: '58b7261fdff5c08079f6739620090d3b5d12e8587099c6443ca721cc40d095ee', inputsSha256: null },
  { proof: 'b1', candidate: 'v2-candidate', outputSha256: 'c99c7d9d2b6151cd3a2ebc93b2a72a1c37891b52ae24e2305c0d30aaf9bc6cbb', inputsSha256: null },
  { proof: 'b1', candidate: 'v3-candidate', outputSha256: '6d1cde1e46b81a3bd439f33c516450eff6548e706be424794273ecdd7efb8771', inputsSha256: null },
  { proof: 'b1', candidate: 'v4-candidate', outputSha256: 'b40e1d231e324f90aa12eeadb530acc03f7280e254d6a7ccc152188ae89784a3', inputsSha256: null },
  { proof: 'b1', candidate: 'v5-candidate', outputSha256: '78a7d7780c65bc097cd7d77e01c0e66fc4d5d8864389c04f6ac463e7cee0a127', inputsSha256: '9ab2a0e916009d2fc42fead3cab3046aa7f85ce7ca6b33422326b8c5c79c7962' },
].map((e) => Object.freeze(e) as LegacyHybridOutput));

/** The scope an independent receipt must carry to lift the refusal of ONE pinned archived render. Distinct from shot acceptance: it accepts no new shot. */
export const LEGACY_HISTORICAL_SCOPE = 'legacy_hybrid_historical_bytes' as const;
export const LEGACY_HISTORICAL_SUBJECT_KIND = 'legacy_hybrid_historical_binding' as const;

/**
 * What an independent reviewer was shown for an archived render: the exact final file, the pinned inputs that produced it
 * (`inputsSha256` covers takes, trims, narration, derived media and product: the row's own pin) and the plan and renderer the
 * reviewer examined. Plan and renderer moved after the historical renders, so the table cannot pin them; the receipt binds them.
 */
export interface LegacyHistoricalBinding {
  proof: 'a1' | 'b1';
  candidate: string;
  outputSha256: string;
  inputsSha256: string;
  planSha256: string;
  rendererSha256: string;
}
export interface LegacyHistoricalEvidence {
  binding: LegacyHistoricalBinding;
  /** The independent review receipt. Written by a reviewer; nothing in this repo mints one. */
  receipt: unknown;
  /** Who produced the archived render; the reviewer must be somebody else. */
  producerId: string;
}
const BINDING_KEYS = ['proof', 'candidate', 'outputSha256', 'inputsSha256', 'planSha256', 'rendererSha256'] as const;
/** Canonical subject hash: fixed key order, so the same binding always hashes the same. */
export const legacyHistoricalSubjectSha256 = (b: LegacyHistoricalBinding): string =>
  createHash('sha256').update(JSON.stringify(BINDING_KEYS.map((k) => [k, b[k]]))).digest('hex');
export const legacyHistoricalExamined = (b: LegacyHistoricalBinding): Array<{ id: string; sha256: string }> => [
  { id: 'final', sha256: b.outputSha256 },
  { id: 'inputs', sha256: b.inputsSha256 },
  { id: 'plan', sha256: b.planSha256 },
  { id: 'renderer', sha256: b.rendererSha256 },
];

function legacyEvidenceProblems(row: LegacyHybridOutput, evidence: readonly LegacyHistoricalEvidence[] | undefined, now?: number): string[] {
  const label = `${row.proof.toUpperCase()}-${row.candidate ?? 'final'}`;
  if (!row.inputsSha256) return [`${label} is archive-only: the inputs that produced it were superseded, so no receipt can qualify it.`];
  const mine = (evidence ?? []).filter((e) => e?.binding?.proof === row.proof && e.binding.candidate === row.candidate);
  if (!mine.length) return [`${label} (${row.outputSha256.slice(0, 12)}) can qualify only with an independent_review_receipt over the pinned historical inputs that produced it (takes, trims, narration, derived media, plan, renderer) and the exact final file; none was supplied.`];
  const why: string[] = [];
  for (const e of mine) {
    const b = e.binding, p: string[] = [];
    for (const k of ['outputSha256', 'inputsSha256', 'planSha256', 'rendererSha256'] as const) if (!isFullSha256(b[k])) p.push(`${k} must be a full sha256`);
    if (b.outputSha256 !== row.outputSha256) p.push('the bound final file is not these archived bytes');
    if (b.inputsSha256 !== row.inputsSha256) p.push('the bound inputs are not the pinned historical inputs that produced this render');
    if (!p.length) p.push(...independentReviewReceiptProblems(e.receipt, { scope: LEGACY_HISTORICAL_SCOPE, subject: { kind: LEGACY_HISTORICAL_SUBJECT_KIND, sha256: legacyHistoricalSubjectSha256(b) }, producerId: e.producerId ?? '', examined: legacyHistoricalExamined(b), now }));
    if (!p.length) return [];
    why.push(...p);
  }
  return [`${label} receipt does not hold: ${why.join('; ')}.`];
}

/**
 * Qualification and the generated-production review call this with the exact media they were handed. A legacy candidate is a
 * producer-selected render nobody independently accepted: it is refused unconditionally, EXCEPT that an archived render whose
 * producing inputs are still pinned in the table (A1 v2, B1 v5) qualifies when an independent receipt binds those inputs and the
 * exact final file. Every other legacy hash stays refused whatever else is attached to it.
 */
export function legacyHybridMediaProblems(media: ReadonlyArray<{ sha256?: unknown }> | undefined, evidence?: readonly LegacyHistoricalEvidence[], now?: number): string[] {
  const hits = (media ?? []).flatMap((m) => LEGACY_HYBRID_OUTPUTS.filter((e) => e.outputSha256 === m?.sha256));
  return hits.flatMap((e) => {
    const cannot = `Media is the legacy producer-selected hybrid render ${e.proof.toUpperCase()}${e.candidate ? `-${e.candidate}` : '-final'} (${e.outputSha256.slice(0, 12)}). It was never independently accepted and cannot qualify or be published; a new render needs a new independent shot acceptance.`;
    const problems = legacyEvidenceProblems(e, evidence, now);
    return problems.length ? [e.inputsSha256 ? `${cannot} ${problems.join(' ')}` : cannot] : [];
  });
}
/** Where the downstream gates look for a legacy receipt: `disclosures.legacyHistoricalReceipts` on the snapshot being qualified. */
export const legacyEvidenceOf = (disclosures: unknown): LegacyHistoricalEvidence[] => {
  const v = (disclosures as { legacyHistoricalReceipts?: unknown } | null | undefined)?.legacyHistoricalReceipts;
  return Array.isArray(v) ? (v as LegacyHistoricalEvidence[]) : [];
};
