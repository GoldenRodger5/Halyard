/**
 * Art-direction images: character sheets, style frames and storyboard keyframes for the
 * creative studio, optionally guided by reference images (the edits endpoint).
 *
 * Deliberately separate from `generatedPhoto` in studio.ts. That function is the
 * truth-critical path (candid ingredient stills for RecipeFix, no hands, no cooked dish)
 * and keeps its restriction. This one makes illustration and design exploration, which is
 * never presented as real food, a real result or a real app screen.
 *
 * Spend goes through the generation lifecycle (generationJobs.ts) on the shared Ledger:
 *  - a caller-supplied `stopAtTotalUsd` is a lower, run-scoped ceiling on the SAME ledger
 *    total (spent + open reservations + this estimate), checked before anything is reserved;
 *  - the estimate is RESERVED under the ledger lock before the call (the ledger's hard cap);
 *  - the answer is persisted before the job is marked dispatched, then verified (sha256,
 *    PNG dimensions against the size) and provenanced;
 *  - the charge settles at the response's `usage` tokens x list price, even above the
 *    estimate, and falls back to the estimate (said so) when usage is missing;
 *  - an HTTP error carries no output and no charge: the reservation is released;
 *  - an identical request (same brand, model, prompt, refs, size, quality) returns the stored
 *    image without a new call; `attempt` makes a deliberate re-roll.
 */
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { sha256 } from './assets.js';
import { generateAndSettle, generationKey, GenerationStore } from './generationJobs.js';
import type { Ledger } from './ledger.js';
import { openAIImageAdapter, RIGHTS, syncAnswerMeta, type ArtImageModel, type ImageUsage } from './providerAdapters.js';

export { ART_IMAGE_PRICES, usageUsd, type ArtImageModel, type ImageUsage } from './providerAdapters.js';

export interface ArtImageRequest {
  run: string;
  /** Brand the image is for; part of the reuse key, so brands never share an output. */
  brand: string;
  purpose: string;
  model: ArtImageModel;
  prompt: string;
  /** Reference images (PNG/JPEG paths). Present → edits endpoint; absent → generations. */
  refs?: string[];
  size: '1024x1024' | '1024x1536' | '1536x1024';
  quality: 'low' | 'medium' | 'high';
  outFile: string;
  /** High estimate reserved before the call. */
  estimateUsd: number;
  /** Refuse if ledger total + open reservations + estimate would exceed this (a run-scoped ceiling below the cap). */
  stopAtTotalUsd: number;
  /** Bump to re-roll an identical request deliberately. */
  attempt?: number;
  /** Job store; defaults to `_generations` beside the ledger file. */
  storeDir?: string;
}

export interface ArtImageResult {
  file: string;
  sha256: string;
  model: ArtImageModel;
  usage: ImageUsage | null;
  estimateUsd: number;
  actualUsd: number;
  basis: string;
  at: string;
  refs: Array<{ file: string; sha256: string }>;
  generationKey: string;
  reused: boolean;
}

export class RunCeilingError extends Error {
  constructor(spent: number, est: number, stop: number) {
    super(`Run ceiling: ledger $${spent.toFixed(4)} + estimate $${est.toFixed(4)} would exceed $${stop.toFixed(2)}. Nothing was called.`);
    this.name = 'RunCeilingError';
  }
}

const ASPECT = { '1024x1024': '1:1', '1024x1536': '2:3', '1536x1024': '3:2' } as const;

export async function artImage(ledger: Ledger, req: ArtImageRequest, fetchImpl: typeof fetch = fetch): Promise<ArtImageResult> {
  const committed = ledger.spent() + ledger.reserved();
  if (committed + req.estimateUsd > req.stopAtTotalUsd) throw new RunCeilingError(committed, req.estimateUsd, req.stopAtTotalUsd);
  const store = new GenerationStore(req.storeDir ?? path.join(path.dirname(ledger.file), '_generations'));
  const refs = (req.refs ?? []).map((f) => ({ ...store.putReference(f), file: f }));
  const request = {
    brand: req.brand, modelEntryId: req.model === 'gpt-image-2.6-flare' ? 'openai-image-flare' : 'openai-image-sunburst', provider: 'openai-images',
    modelId: req.model, modelVersion: req.model.replace(/^gpt-image-/, ''), mode: refs.length ? 'reference' as const : 't2i' as const, prompt: req.prompt,
    references: refs.map((r) => ({ sha256: r.sha256, mime: r.mime })), aspectRatio: ASPECT[req.size],
    params: { size: req.size, quality: req.quality, ...(req.attempt ? { attempt: req.attempt } : {}) }, purpose: 'draft' as const,
  };
  const deps = { store, ledger, adapter: openAIImageAdapter({ store, fetchImpl }), commercialRights: RIGHTS.openai, run: req.run };
  const prior = store.read(generationKey(request));
  const existed = Boolean(prior && prior.state !== 'released');
  const record = await generateAndSettle(deps, request, req.estimateUsd);
  mkdirSync(path.dirname(req.outFile), { recursive: true });
  copyFileSync(record.media.file, req.outFile);
  const s = record.settlement;
  return {
    file: req.outFile,
    sha256: sha256(readFileSync(req.outFile)),
    model: req.model,
    usage: (syncAnswerMeta(store, record.key)?.usage as ImageUsage | null | undefined) ?? null,
    estimateUsd: s.estimateUsd,
    actualUsd: s.actualUsd,
    basis: s.source === 'provider' ? `usage tokens x list price 2026-12-08, ${req.quality} ${req.size}` : `estimate (no usage returned), ${req.quality} ${req.size}`,
    at: record.history.at(-1)!.at,
    refs: refs.map((x) => ({ file: x.file, sha256: x.sha256 })),
    generationKey: record.key,
    reused: existed,
  };
}
