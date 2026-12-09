import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { modelAvailability, PRODUCTION_MODELS, routeProductionWithModels, selectProductionModel, type ProductionModelEntry } from './models.js';

const env = { MK_OPENAI_API_KEY: 'x', ELEVENLABS_API_KEY: 'x' } as NodeJS.ProcessEnv;
const base = { capability: 'image_generation', mode: 't2i', remainingBudgetUsd: 5, units: 1, env } as const;

describe('capability-level model routing', () => {
  it('seeds the named models, unavailable ones present with available:false, from key presence only', () => {
    const table = modelAvailability(env);
    const byModel = (modelId: string) => table.filter((m) => m.modelId === modelId).map((m) => m.available);
    expect(byModel('gpt-image-2.6-sunburst')).toEqual([true]);
    expect(byModel('gpt-image-2.6-flare')).toEqual([true]);
    expect(byModel('eleven_v4')).toEqual([true]);
    expect(byModel('gemini-omni-1.2-flash')).toEqual([false, false]);
    expect(byModel('kling-4.0')).toEqual([false, false]);
    expect(byModel('seedance-2.5')).toEqual([false]);
    expect(byModel('gemini-3.8-flash')).toEqual([false]);
    expect(modelAvailability({ GEMINI_API_KEY: '  ' }).find((m) => m.modelId === 'gemini-omni-1.2-flash')!.available).toBe(false);
    for (const m of PRODUCTION_MODELS) {
      expect(m.price.priceSource.length).toBeGreaterThan(0);
      expect(m.price.priceDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('refuses uncalibrated models for production but allows them for calibration with human review', () => {
    const production = selectProductionModel({ ...base, purpose: 'production', quotes: { 'openai-image-sunburst': 0.2 } });
    expect(production.selection).toBeNull();
    expect(production.refusals.find((r) => r.id === 'openai-image-sunburst')!.reason).toMatch(/calibration/);
    const calibration = selectProductionModel({ ...base, purpose: 'calibration', quotes: { 'openai-image-sunburst': 0.2 } });
    expect(calibration.selection).toMatchObject({ model: { id: 'openai-image-sunburst' }, estimateUsd: 0.2, humanReviewRequired: true });
    const calibrated: ProductionModelEntry[] = PRODUCTION_MODELS.map((m) => (m.id === 'openai-image-flare' ? { ...m, calibrationEvidence: 'docs/calibration/flare.json' } : m));
    const ok = selectProductionModel({ ...base, purpose: 'production', models: calibrated, quotes: { 'openai-image-flare': 0.05 }, calibrationAccepted: () => true });
    expect(ok.selection).toMatchObject({ model: { id: 'openai-image-flare' }, humanReviewRequired: false });
  });

  it('treats calibration evidence as production evidence only after a human accepted the receipt', () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'mk-calib-'));
    try {
      const receipt = path.join(dir, 'flare.receipt.json');
      const calibrated: ProductionModelEntry[] = PRODUCTION_MODELS.map((m) => (m.id === 'openai-image-flare' ? { ...m, calibrationEvidence: receipt } : m));
      const pick = () => selectProductionModel({ ...base, purpose: 'production', models: calibrated, quotes: { 'openai-image-flare': 0.05 } });
      // A path to nothing, a PENDING review and a REJECTED review all keep the model out of production.
      expect(pick().selection).toBeNull();
      for (const humanReview of ['PENDING: needs a look', 'REJECTED: brush pops in', 'accepted, sort of']) {
        writeFileSync(receipt, JSON.stringify({ humanReview }));
        expect(pick().selection).toBeNull();
        expect(pick().refusals.find((r) => r.id === 'openai-image-flare')!.reason).toMatch(/human/);
      }
      writeFileSync(receipt, JSON.stringify({ humanReview: 'ACCEPTED 2026-12-08 by owner: identity holds' }));
      expect(pick().selection).toMatchObject({ model: { id: 'openai-image-flare' } });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('respects remaining reservable budget, price availability, duration and configured credentials', () => {
    expect(selectProductionModel({ ...base, purpose: 'calibration' }).selection).toBeNull();
    const poor = selectProductionModel({ ...base, purpose: 'calibration', remainingBudgetUsd: 0.1, quotes: { 'openai-image-sunburst': 0.2, 'openai-image-flare': 0.05 } });
    expect(poor.selection!.model.id).toBe('openai-image-flare');
    expect(poor.refusals[0]).toMatchObject({ id: 'openai-image-sunburst', reason: expect.stringMatching(/exceeds reservable/) });
    const video = selectProductionModel({ capability: 'video_generation', mode: 'i2v', purpose: 'calibration', remainingBudgetUsd: 10, units: 5, seconds: 5, env: { RUNWAYML_API_SECRET: 'x' } });
    expect(video.selection).toMatchObject({ model: { id: 'runway-seedance-2.5-1080p' } });
    expect(video.selection!.estimateUsd).toBeCloseTo(3.4);
    expect(video.refusals.find((r) => r.id === 'google-omni-1.2-flash-1080p')!.reason).toMatch(/not configured/);
    const long = selectProductionModel({ capability: 'video_generation', mode: 'i2v', purpose: 'calibration', remainingBudgetUsd: 100, units: 12, seconds: 12, env: { RUNWAYML_API_SECRET: 'x' } });
    expect(long.selection).toBeNull();
  });
});

describe('router selection through the model table', () => {
  const env = { GEMINI_API_KEY: 'x', ELEVENLABS_API_KEY: 'x' } as NodeJS.ProcessEnv;
  const req = (id: string, capability: 'synthetic_narration' | 'generated_broll') => ({ id, capability, required: true });

  it('attaches the exact calibrated model, adapter and estimate to each generative step', () => {
    const recipe = routeProductionWithModels([req('vo', 'synthetic_narration'), req('pip', 'generated_broll')],
      { mode: 'calibration', configuredProviders: ['elevenlabs', 'higgsfield'] },
      { remainingBudgetUsd: 5, env, perRequirement: { vo: { mode: 'tts', units: 0.2 }, pip: { capability: 'video_generation', mode: 'i2v', units: 5, seconds: 5, aspectRatio: '9:16', referenceCount: 1 } } });
    expect(recipe.steps.find((s) => s.requirementId === 'vo')!.model).toMatchObject({ id: 'elevenlabs-v4-voice', adapter: 'elevenlabs-tts' });
    const pip = recipe.steps.find((s) => s.requirementId === 'pip')!.model!;
    expect(pip).toMatchObject({ id: 'google-omni-1.2-flash-720p', modelId: 'gemini-omni-1.2-flash', adapter: 'gemini-omni' });
    expect(pip.estimateUsd).toBeCloseTo(5 * 0.0695);
  });

  it('turns a step no eligible model can pay for into a refusal, so the recipe is not ready', () => {
    const recipe = routeProductionWithModels([req('pip', 'generated_broll')], { mode: 'calibration', configuredProviders: ['higgsfield'] },
      { remainingBudgetUsd: 0.1, env, perRequirement: { pip: { capability: 'video_generation', mode: 'i2v', units: 5, seconds: 5, aspectRatio: '9:16' } } });
    expect(recipe.ready).toBe(false);
    expect(recipe.steps).toHaveLength(0);
    expect(recipe.refusals[0]!.reason).toMatch(/exceeds reservable/);
  });
});
