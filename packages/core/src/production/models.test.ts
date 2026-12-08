import { describe, expect, it } from 'vitest';
import { modelAvailability, PRODUCTION_MODELS, selectProductionModel, type ProductionModelEntry } from './models.js';

const env = { MK_OPENAI_API_KEY: 'x', ELEVENLABS_API_KEY: 'x' } as NodeJS.ProcessEnv;
const base = { capability: 'image_generation', mode: 't2i', remainingBudgetUsd: 5, units: 1, env } as const;

describe('capability-level model routing', () => {
  it('seeds the named models, unavailable ones present with available:false, from key presence only', () => {
    const table = modelAvailability(env);
    const byModel = (modelId: string) => table.filter((m) => m.modelId === modelId).map((m) => m.available);
    expect(byModel('gpt-image-2.6-sunburst')).toEqual([true]);
    expect(byModel('gpt-image-2.6-flare')).toEqual([true]);
    expect(byModel('eleven_v4')).toEqual([true]);
    expect(byModel('omni-1.2-flash')).toEqual([false]);
    expect(byModel('kling-4.0')).toEqual([false, false]);
    expect(byModel('seedance-2.5')).toEqual([false]);
    expect(byModel('gemini-video-understanding')).toEqual([false]);
    expect(modelAvailability({ GEMINI_API_KEY: '  ' }).find((m) => m.modelId === 'omni-1.2-flash')!.available).toBe(false);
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
    const ok = selectProductionModel({ ...base, purpose: 'production', models: calibrated, quotes: { 'openai-image-flare': 0.05 } });
    expect(ok.selection).toMatchObject({ model: { id: 'openai-image-flare' }, humanReviewRequired: false });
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
