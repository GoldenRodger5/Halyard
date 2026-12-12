import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { signModelAcceptance } from './reviewReceipt.js';
import { modelAvailability, PRODUCTION_MODELS, receiptAccepted, routeProductionWithModels, selectProductionModel, type ProductionModelEntry } from './models.js';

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

  it('treats calibration evidence as production evidence only after the OWNER signed this exact model, version, mode and asset', () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'mk-calib-'));
    try {
      const key = 'owner-fixture-approval-key-at-least-32-bytes';
      const flare = PRODUCTION_MODELS.find((m) => m.id === 'openai-image-flare')!;
      const receipt = path.join(dir, 'flare.receipt.json'), asset = path.join(dir, 'flare.png');
      writeFileSync(asset, 'calibration pixels');
      const assetSha = createHash('sha256').update('calibration pixels').digest('hex');
      const calibrated: ProductionModelEntry[] = PRODUCTION_MODELS.map((m) => (m.id === 'openai-image-flare' ? { ...m, calibrationEvidence: receipt } : m));
      const pick = (e: NodeJS.ProcessEnv = { ...env, HALYARD_PUBLICATION_APPROVAL_KEY: key }) => selectProductionModel({ ...base, env: e, purpose: 'production', models: calibrated, quotes: { 'openai-image-flare': 0.05 } });
      // the receipt as the calibration run writes it, plus (optionally) a decision the owner authored
      const write = (accept?: Partial<Record<string, unknown>> | null, receiptEdit: Record<string, unknown> = {}) => {
        const owner = { schema: 1, kind: 'model_calibration_acceptance', modelEntryId: flare.id, modelId: flare.modelId, version: flare.version, capability: flare.capability, mode: 't2i', asset: { sha256: assetSha }, decision: 'accepted', scope: 'unattended_production', reviewer: { kind: 'owner', id: 'owner-1' }, at: '2026-12-09T05:00:00Z', ...(accept ?? {}) };
        const signed = signModelAcceptance(owner as never, key);
        writeFileSync(receipt, JSON.stringify({ modelEntryId: flare.id, model: flare.modelId, version: flare.version, request: { mode: 't2i' }, output: { file: asset, sha256: assetSha }, humanReview: 'PENDING: needs a look', ...(accept === null ? {} : { modelAcceptance: { ...signed, ...(accept && 'signature' in accept ? { signature: accept.signature } : {}) } }), ...receiptEdit }));
      };
      // a path to nothing keeps the model to calibration
      expect(pick().selection).toBeNull();
      // a free-text note, even one that starts "ACCEPTED", is a comment and not a decision (the old prefix test passed this)
      for (const humanReview of ['ACCEPTED 2026-12-08 by owner: identity holds', 'ACCEPTED', 'PENDING: needs a look', 'REJECTED: brush pops in']) {
        write(null, { humanReview });
        expect(pick().selection).toBeNull();
        expect(pick().refusals.find((r) => r.id === 'openai-image-flare')!.reason).toMatch(/signed structured decision/);
      }
      // each field of the decision is checked against the model asked for
      for (const edit of [{ decision: 'rejected' }, { decision: 'pending' }, { scope: 'calibration' }, { mode: 'i2i' }, { version: '2.5' }, { modelId: 'gpt-image-2.6-sunburst' }, { modelEntryId: 'openai-image-sunburst' }, { capability: 'speech' }, { reviewer: { kind: 'agent', id: 'agent-1' } }, { asset: { sha256: 'a'.repeat(64) } }, { asset: { sha256: assetSha.slice(0, 8) } }]) {
        write(edit);
        expect(pick().selection, JSON.stringify(edit)).toBeNull();
      }
      // a decision for a different model/mode than the receipt is about, and bytes that are not the accepted bytes
      write({}, { model: 'another-model' }); expect(pick().selection).toBeNull();
      write({}, { request: { mode: 'i2i' } }); expect(pick().selection).toBeNull();
      write(); writeFileSync(asset, 'swapped pixels'); expect(pick().selection).toBeNull(); writeFileSync(asset, 'calibration pixels');
      // a forged or edited signature, the wrong key, or no key at all
      write({ signature: 'b'.repeat(64) }); expect(pick().selection).toBeNull();
      write(); expect(pick({ ...env, HALYARD_PUBLICATION_APPROVAL_KEY: 'a-different-owner-key-at-least-32-bytes!!' }).selection).toBeNull();
      expect(pick(env).selection).toBeNull();
      // only the owner's complete, signed, exact decision opens production
      write();
      expect(pick().selection).toMatchObject({ model: { id: 'openai-image-flare' }, humanReviewRequired: false });
      // and it is for that mode alone
      expect(selectProductionModel({ ...base, mode: 'i2i', env: { ...env, HALYARD_PUBLICATION_APPROVAL_KEY: key }, purpose: 'production', models: calibrated, quotes: { 'openai-image-flare': 0.05 } }).selection).toBeNull();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('no shipped model is production-eligible: every real calibration receipt is still pending the owner', () => {
    const withEvidence = PRODUCTION_MODELS.filter((m) => m.calibrationEvidence);
    expect(withEvidence.map((m) => m.id).sort()).toEqual(['elevenlabs-v4-voice', 'google-gemini-3.8-flash-tts', 'google-omni-1.2-flash-720p', 'google-video-understanding']);
    for (const m of PRODUCTION_MODELS) {
      for (const mode of m.modes) expect(receiptAccepted(m.calibrationEvidence ?? '/nonexistent', { model: m, mode }, { HALYARD_PUBLICATION_APPROVAL_KEY: 'owner-fixture-approval-key-at-least-32-bytes' })).toBe(false);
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
