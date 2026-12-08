/**
 * Art-direction images: character sheets, style frames and storyboard keyframes for the
 * creative studio, optionally guided by reference images (the edits endpoint).
 *
 * Deliberately separate from `generatedPhoto` in studio.ts. That function is the
 * truth-critical path (candid ingredient stills for RecipeFix, no hands, no cooked dish)
 * and keeps its restriction. This one makes illustration and design exploration, which is
 * never presented as real food, a real result or a real app screen.
 *
 * Spend goes through the same shared Ledger and the same key rule (marketingOpenAIKey):
 *  - the ledger's hard cap is checked before every call;
 *  - a caller-supplied `stopAtTotalUsd` is a lower, run-scoped ceiling on the SAME ledger
 *    total (spent so far + this estimate), so one lane cannot eat another's budget;
 *  - the recorded cost is computed from the response's `usage` tokens at the list price,
 *    and falls back to the estimate (said so in `basis`) when usage is missing;
 *  - an HTTP error is not charged by the provider and is not ledgered; the caller records it.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { sha256 } from './assets.js';
import { Ledger } from './ledger.js';
import { marketingOpenAIKey } from './openaiKey.js';

/** USD per 1M tokens, OpenAI pricing page (developers.openai.com/api/docs/pricing), read 2026-12-08. */
export const ART_IMAGE_PRICES = {
  'gpt-image-2.6-sunburst': { textIn: 5, imageIn: 8, imageOut: 30 },
  'gpt-image-2.6-flare': { textIn: 5, imageIn: 8, imageOut: 30 },
} as const;
export type ArtImageModel = keyof typeof ART_IMAGE_PRICES;

export interface ImageUsage {
  input_tokens?: number;
  output_tokens?: number;
  input_tokens_details?: { text_tokens?: number; image_tokens?: number };
}

/** Cost of one call from its usage block; null when the block cannot price it. */
export function usageUsd(model: ArtImageModel, u: ImageUsage | undefined): number | null {
  if (!u || typeof u.output_tokens !== 'number') return null;
  const p = ART_IMAGE_PRICES[model];
  const text = u.input_tokens_details?.text_tokens ?? (u.input_tokens_details?.image_tokens === undefined ? u.input_tokens ?? 0 : 0);
  const img = u.input_tokens_details?.image_tokens ?? 0;
  return (text * p.textIn + img * p.imageIn + u.output_tokens * p.imageOut) / 1e6;
}

export interface ArtImageRequest {
  run: string;
  purpose: string;
  model: ArtImageModel;
  prompt: string;
  /** Reference images (PNG/JPEG paths). Present → edits endpoint; absent → generations. */
  refs?: string[];
  size: '1024x1024' | '1024x1536' | '1536x1024';
  quality: 'low' | 'medium' | 'high';
  outFile: string;
  /** High estimate checked against both ceilings before the call. */
  estimateUsd: number;
  /** Refuse if ledger total + estimate would exceed this (a run-scoped ceiling below the cap). */
  stopAtTotalUsd: number;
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
}

export class RunCeilingError extends Error {
  constructor(spent: number, est: number, stop: number) {
    super(`Run ceiling: ledger $${spent.toFixed(4)} + estimate $${est.toFixed(4)} would exceed $${stop.toFixed(2)}. Nothing was called.`);
    this.name = 'RunCeilingError';
  }
}

export async function artImage(ledger: Ledger, req: ArtImageRequest, fetchImpl: typeof fetch = fetch): Promise<ArtImageResult> {
  const spent = ledger.spent();
  if (spent + req.estimateUsd > req.stopAtTotalUsd) throw new RunCeilingError(spent, req.estimateUsd, req.stopAtTotalUsd);
  ledger.assertCanSpend(req.estimateUsd);
  const apiKey = marketingOpenAIKey();
  const refs = (req.refs ?? []).map((f) => ({ file: f, bytes: readFileSync(f) }));

  let r: Response;
  if (refs.length) {
    const form = new FormData();
    form.set('model', req.model);
    form.set('prompt', req.prompt);
    form.set('size', req.size);
    form.set('quality', req.quality);
    form.set('n', '1');
    for (const ref of refs) {
      const type = ref.file.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
      form.append('image[]', new Blob([new Uint8Array(ref.bytes)], { type }), path.basename(ref.file));
    }
    r = await fetchImpl('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { authorization: `Bearer ${apiKey}` }, body: form });
  } else {
    r = await fetchImpl('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model: req.model, prompt: req.prompt, size: req.size, quality: req.quality, n: 1 }),
    });
  }
  if (!r.ok) throw new Error(`OpenAI images ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const j = (await r.json()) as { data: Array<{ b64_json?: string }>; usage?: ImageUsage };
  const b64 = j.data?.[0]?.b64_json;
  const priced = usageUsd(req.model, j.usage);
  const actualUsd = priced ?? req.estimateUsd;
  const basis = priced === null ? `estimate (no usage returned), ${req.quality} ${req.size}` : `usage tokens x list price 2026-12-08, ${req.quality} ${req.size}`;
  // Charged once the provider answered 200, so ledger it before anything else can fail.
  const entry = ledger.record({
    run: req.run,
    provider: 'openai',
    model: req.model,
    purpose: `art image: ${req.purpose}`,
    units: { images: 1, inputTokens: j.usage?.input_tokens ?? 0, outputTokens: j.usage?.output_tokens ?? 0, refs: refs.length },
    usd: actualUsd,
    basis,
  });
  if (!b64) throw new Error('OpenAI images: 200 without image data (ledgered)');
  const bytes = Buffer.from(b64, 'base64');
  mkdirSync(path.dirname(req.outFile), { recursive: true });
  writeFileSync(req.outFile, bytes);
  return {
    file: req.outFile,
    sha256: sha256(bytes),
    model: req.model,
    usage: j.usage ?? null,
    estimateUsd: req.estimateUsd,
    actualUsd,
    basis,
    at: entry.at,
    refs: refs.map((x) => ({ file: x.file, sha256: sha256(x.bytes) })),
  };
}
